// Transparent bubbles and ribbons that float over the Project index, and around the About page
// together with the home page's own spheres and stars.
// The page itself cannot be read by WebGL, so the visible background, covers and text are
// redrawn into an off-screen picture at their live positions; each bubble bends that picture.
import * as THREE from 'three';
import {ribbonGeometry} from './environment-accents.js';
import {aboutPlan,createAboutSolids} from './about-floaters.js';

const SKY=[1280,720],clamp=(v,a,b)=>Math.min(Math.max(v,a),b),smooth=(now,to,dt,speed)=>now+(to-now)*(1-Math.exp(-dt*speed));
const quadVertex='varying vec2 vUv;void main(){vUv=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

const skyFragment=`varying vec2 vUv;uniform sampler2D map;uniform vec2 size;uniform float shift;
float stop(float t){return t<.34?mix(.55,.40,t/.34):t<.52?mix(.40,.50,(t-.34)/.18):t<.74?mix(.50,.35,(t-.52)/.22):mix(.35,.45,(t-.74)/.26);}
void main(){vec2 p=vUv*size,box=vec2(size.x,size.y*1.65);float s=max(box.x/${SKY[0]}.,box.y/${SKY[1]}.);vec2 im=vec2(${SKY[0]}.,${SKY[1]}.)*s;
 vec2 o=(box-im)*vec2(.62,.5)-vec2(0.,shift*.3939*box.y);vec3 c=texture2D(map,(p-o)/im).rgb;
 vec2 d=vec2(sin(radians(115.)),-cos(radians(115.)));float len=abs(size.x*d.x)+abs(size.y*d.y);float t=clamp(dot(p-size*.5,d)/len+.5,0.,1.);
 gl_FragColor=vec4(mix(c,vec3(1.),stop(t)),1.);}`;
const quadFragment='varying vec2 vUv;uniform sampler2D map;uniform vec4 crop;uniform float opacity;void main(){vec4 c=texture2D(map,crop.xy+vUv*crop.zw);gl_FragColor=vec4(c.rgb,c.a*opacity);}';

const bubbleFragment=`varying vec2 vUv;uniform sampler2D page;uniform vec2 view,centre;uniform float radius,time,seed,wobble,clear,pop,fade;
vec3 film(float t){return .5+.5*cos(6.28318*(t+vec3(0.,.33,.67)));}
vec3 look(vec2 q){return texture2D(page,clamp(vec2(q.x/view.x,1.-q.y/view.y),.001,.999)).rgb;}
void main(){
 vec2 p=(vUv*2.-1.)*1.12;float a=atan(p.y,p.x);
 float edge=1.+(.012+wobble*.07)*sin(a*2.+time*1.7+seed)+(.007+wobble*.035)*sin(a*3.-time*2.3+seed*2.);
 float r=length(p)/edge,aa=1.6/radius;float inside=1.-smoothstep(1.-aa,1.+aa*.2,r);if(inside<=0.)discard;
 r=min(r,1.);vec2 n=p/edge;float z=sqrt(max(0.,1.-r*r)),rim=pow(r,9.);
 // Thick-water lens: the middle magnifies, the rim folds the opposite side back in.
 float body=.80+.14*r*r;vec2 base=centre+n*radius*body;vec2 fold=n*radius;
 vec3 c=vec3(look(base-fold*rim*1.05).r,look(base-fold*rim*1.16).g,look(base-fold*rim*1.28).b);
 float fres=pow(1.-z,2.4);
 vec3 tint=film(r*1.15+n.y*.28+sin(time*.35+n.x*2.4+seed)*.16+seed*.13);
 // Mixed, not added, so a bubble over white cloud keeps its coloured edge.
 vec3 colour=mix(c*.985,tint*.62+.30,fres*.46);
 // Window light high on the left, its soft echo low on the right.
 vec2 h=(n-vec2(-.46,-.54))*mat2(.76,.65,-.65,.76);float spark=exp(-(h.x*h.x*16.+h.y*h.y*80.));
 vec2 e=n-vec2(.50,.56);float echo=exp(-dot(e,e)*26.)*.42;float crescent=smoothstep(.80,.95,r)*(1.-smoothstep(.96,1.,r))*smoothstep(.1,.9,dot(normalize(n+1e-4),normalize(vec2(.6,.8))));
 float light=spark*.95+echo+crescent*.38;colour+=light;
 // "clear" lets a playing cover show through untouched, leaving only the film.
 float filmAlpha=clamp(fres*.62+light,0.,1.);vec3 filmOnly=clamp(tint*.6+.45+light*.5,0.,1.);
 float alpha=mix(1.,filmAlpha,clear)*inside*fade*(1.-pop);colour=mix(colour,filmOnly,clear);
 gl_FragColor=vec4(clamp(colour,0.,1.)*alpha,alpha);}`;

// Draws the words of one element exactly where the browser put them.
function drawText(el,ratio){
 const box=el.getBoundingClientRect();if(!box.width||!box.height)return null;
 const canvas=document.createElement('canvas'),pad=4;canvas.width=Math.ceil((box.width+pad*2)*ratio);canvas.height=Math.ceil((box.height+pad*2)*ratio);
 const c=canvas.getContext('2d');c.scale(ratio,ratio);c.translate(pad,pad);
 const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),range=document.createRange();
 for(let node=walker.nextNode();node;node=walker.nextNode()){
  const s=getComputedStyle(node.parentElement);c.font=`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;c.letterSpacing=s.letterSpacing==='normal'?'0px':s.letterSpacing;c.fillStyle=s.color;
  for(const word of node.data.matchAll(/\S+/g)){
   range.setStart(node,word.index);range.setEnd(node,word.index+word[0].length);const r=range.getClientRects()[0];if(!r)continue;
   const text=s.textTransform==='uppercase'?word[0].toUpperCase():word[0];
   c.fillText(text,r.left-box.left,r.top-box.top+c.measureText(text).fontBoundingBoxAscent);
  }
 }
 const style=getComputedStyle(el),line=parseFloat(style.borderBottomWidth);
 if(line){c.fillStyle=style.borderBottomColor;c.fillRect(0,box.height-line,box.width,line);}
 return {canvas,pad,width:box.width,height:box.height};
}

export function createProjectBubbles({dialog,calm}){
 const canvas=document.createElement('canvas');canvas.className='project-bubbles';canvas.setAttribute('aria-hidden','true');
 const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,premultipliedAlpha:true});
 renderer.toneMapping=THREE.NoToneMapping;renderer.autoClear=false;renderer.setClearColor(0,0);
 dialog.append(canvas);
 const page=new THREE.WebGLRenderTarget(2,2,{depthBuffer:true,samples:0});
 const camera=new THREE.OrthographicCamera(0,1,1,0,-1500,1500);
 const copy=new THREE.Scene(),ribbonScene=new THREE.Scene(),front=new THREE.Scene(),plane=new THREE.PlaneGeometry(1,1);
 const loader=new THREE.TextureLoader();
 const plain=t=>{t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;};
 const quad=(material,order)=>{const m=new THREE.Mesh(plane,material);m.renderOrder=order;m.frustumCulled=false;copy.add(m);return m;};
 const quadMaterial=()=>new THREE.ShaderMaterial({vertexShader:quadVertex,fragmentShader:quadFragment,transparent:true,depthTest:false,depthWrite:false,uniforms:{map:{value:null},crop:{value:new THREE.Vector4(0,0,1,1)},opacity:{value:1}}});
 const skyMaterial=new THREE.ShaderMaterial({vertexShader:quadVertex,fragmentShader:skyFragment,depthTest:false,depthWrite:false,uniforms:{map:{value:null},size:{value:new THREE.Vector2()},shift:{value:0}}});
 const skyQuad=quad(skyMaterial,0);
 loader.load('./assets/environment/frosted-meadow.webp',t=>{skyMaterial.uniforms.map.value=plain(t);});

 // --- ribbons: the calendar's own curls, lit by the same landscape
 const pmrem=new THREE.PMREMGenerator(renderer),lightbox=new THREE.Scene();
 loader.load('./assets/environment/frosted-meadow.webp',t=>{t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;lightbox.background=t;
  const lamp=new THREE.MeshBasicMaterial({color:new THREE.Color(3.2,3.2,3.3),side:THREE.DoubleSide});for(const [x,y,z,w,h]of [[-3,4,5,4,3],[4,1,5,2,5],[0,6,-2,6,2]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),lamp);m.position.set(x,y,z);m.lookAt(0,0,0);lightbox.add(m);}
  ribbonScene.environment=pmrem.fromScene(lightbox,.03).texture;pmrem.dispose();t.dispose();});
 ribbonScene.add(new THREE.HemisphereLight(0xffffff,0x9fb08a,1.1));const sun=new THREE.DirectionalLight(0xfff5e2,1.7);sun.position.set(-300,700,900);ribbonScene.add(sun);
 const own=m=>{m.side=THREE.DoubleSide;m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor=sRGBTransferOETF(gl_FragColor);');};return m;};
 const foils=[own(new THREE.MeshPhysicalMaterial({vertexColors:true,metalness:.45,roughness:.24,clearcoat:.8,iridescence:.6})),own(new THREE.MeshPhysicalMaterial({color:0x2a4ad8,metalness:.35,roughness:.28,clearcoat:.9})),own(new THREE.MeshPhysicalMaterial({color:0xe6c476,metalness:.85,roughness:.24}))];
 // [x share of width, y share of page height, size, curl, foil, angle]
 const ribbonPlan=[[.035,.16,145,'coil',0,1.1],[.968,.62,135,'coil',1,-.9]];
 const ribbons=ribbonPlan.map(([x,y,size,kind,foil,angle],i)=>{const m=new THREE.Mesh(ribbonGeometry(1,.052,i*.9,kind),foils[foil]);m.frustumCulled=false;ribbonScene.add(m);return {m,x,y,size,angle,i,ox:0,oy:0,vx:0,vy:0,spin:0,sv:0};});
 aboutPlan.ribbons.forEach(({size,kind,foil,angle,...place},i)=>{const m=new THREE.Mesh(ribbonGeometry(1,.052,i*1.3+.6,kind),foils[foil]);m.frustumCulled=false;m.visible=false;ribbonScene.add(m);ribbons.push({m,size,angle,i:i+5,place,vx:0,vy:0,spin:0,sv:0});});

 const bubbles=[];
 // Five bubbles for the whole page, top to bottom: [share of width, share of page height, size].
 const bubblePlan=[[.86,.05,.82],[.40,.27,.56],[.66,.5,.72],[.14,.71,.46],[.82,.92,.64]];
 const home=b=>({x:W*b.plan[0],y:pageHeight*(b.i===0&&W<=900?.13:b.plan[1])});
 function makeBubble(i){
  const material=new THREE.ShaderMaterial({vertexShader:quadVertex,fragmentShader:bubbleFragment,transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor,
   uniforms:{page:{value:page.texture},view:{value:new THREE.Vector2()},centre:{value:new THREE.Vector2()},radius:{value:1},time:{value:0},seed:{value:i*1.73},wobble:{value:0},clear:{value:0},pop:{value:0},fade:{value:0}}});
  const m=new THREE.Mesh(plane,material);m.renderOrder=i;m.frustumCulled=false;front.add(m);
  return {m,u:material.uniforms,i,plan:bubblePlan[i],x:0,y:0,top:0,vx:0,vy:0,wobble:0,clear:0,pop:-1,hush:0};
 }

 let mode='project',W=1,H=1,pageHeight=1,root=null,grid=null,raf=0,last=0,age=0,scroll=0,state=()=>({}),texts=new Map(),covers=new Map(),ratio=1;
 const pointer={x:-1e4,y:-1e4,vx:0,vy:0,t:0};
 function resize(){
  W=innerWidth;H=innerHeight;ratio=Math.min(devicePixelRatio,W<650?1.5:1.75);renderer.setPixelRatio(ratio);renderer.setSize(W,H,false);
  const size=renderer.getDrawingBufferSize(new THREE.Vector2());page.setSize(size.x,size.y);
  camera.right=W;camera.top=H;camera.updateProjectionMatrix();forgetText();
  while(bubbles.length<bubblePlan.length)bubbles.push(makeBubble(bubbles.length));
  bubbles.forEach(b=>{b.r=(W<650?44:72)*b.plan[2];b.x=clamp(b.x,0,W);});
 }
 function forgetText(){texts.forEach(t=>{copy.remove(t.q);t.q.material.uniforms.map.value?.dispose();t.q.material.dispose();});texts=new Map();}
 const place=(m,left,top,w,h)=>{m.position.set(left+w/2,H-top-h/2,0);m.scale.set(w,h,1);};
 const near=r=>r.width&&r.bottom>-40&&r.top<H+40;

 function drawPage(dt){
  skyMaterial.uniforms.size.value.set(W,H);skyMaterial.uniforms.shift.value=calm.matches?0:clamp(dialog.scrollTop/Math.max(dialog.scrollHeight-dialog.clientHeight,1),0,1);place(skyQuad,0,0,W,H);
  const {hot}=state(),seen=new Set(),words=new Set(),boxes=[];
  for(const card of grid.children){
   if(card.hidden||card.classList.contains('is-waiting'))continue;
   const cover=card.firstElementChild,r=cover.getBoundingClientRect(),id=card.dataset.project;
   let c=covers.get(id);const dim=hot&&hot!==card?.42:1;
   if(c)c.o=smooth(c.o,dim,dt,7);
   if(near(r)){
    if(!c)c=loadCover(id,cover.querySelector('img'),dim);
    if(c.ready){
     const box=r.width/r.height,sx=(c.aspect>box?box/c.aspect:1)/1.09,sy=(c.aspect>box?1:c.aspect/box)/1.09,p=parseFloat(card.style.getPropertyValue('--p'))||0;
     c.q.material.uniforms.crop.value.set((1-sx)/2,(1-sy)/2+p*.036*sy,sx,sy);c.q.material.uniforms.opacity.value=c.o;place(c.q,r.left,r.top,r.width,r.height);seen.add(c);
     boxes.push({r,live:hot===card&&!!cover.querySelector('.is-playing')});
    }
   }
   words.add([card.lastElementChild,c]);
  }
  root.querySelectorAll('.reader-heading h2,.reader-line,.reader-tools button').forEach(el=>words.add([el,null]));
  placeWords(words);covers.forEach(c=>{c.q.visible=seen.has(c);});
  return boxes;
 }
 function loadCover(id,img,o=1){
  const c={q:quad(quadMaterial(),1),o,ready:false};covers.set(id,c);
  img.decode().then(()=>createImageBitmap(img,{resizeWidth:Math.min(1200,img.naturalWidth),resizeQuality:'high'})).then(bmp=>{const t=plain(new THREE.Texture(bmp));c.q.material.uniforms.map.value=t;c.aspect=img.naturalWidth/img.naturalHeight;c.ready=true;}).catch(()=>covers.delete(id));
  return c;
 }
 function placeWords(words){
  const shown=new Set();
  for(const [el,c]of words){
   const r=el.getBoundingClientRect();if(!near(r))continue;
   let t=texts.get(el);
   if(t&&(Math.abs(t.w-r.width)>1||Math.abs(t.h-r.height)>1)){copy.remove(t.q);t.q.material.uniforms.map.value.dispose();t.q.material.dispose();texts.delete(el);t=null;}
   if(!t){const d=drawText(el,ratio);if(!d)continue;t={q:quad(quadMaterial(),2),w:d.width,h:d.height,pad:d.pad};t.q.material.uniforms.map.value=plain(new THREE.CanvasTexture(d.canvas));texts.set(el,t);}
   t.q.material.uniforms.opacity.value=c?c.o:1;place(t.q,r.left-t.pad,r.top-t.pad,r.width+t.pad*2,r.height+t.pad*2);shown.add(t);
  }
  texts.forEach(t=>{t.q.visible=shown.has(t);});
 }

 // --- About: the portrait and the words, redrawn for the bubbles; everything floats around them
 let frameBox=null,solids=null;
 function pictureBox(img){const r=img.getBoundingClientRect(),a=img.naturalWidth/img.naturalHeight||r.width/r.height,w=Math.min(r.width,r.height*a),h=w/a;return {left:r.left+(r.width-w)/2,right:r.left+(r.width+w)/2,top:r.top+(r.height-h)/2,bottom:r.top+(r.height+h)/2,width:w,height:h};}
 function drawAbout(){
  skyMaterial.uniforms.size.value.set(W,H);skyMaterial.uniforms.shift.value=calm.matches?0:clamp(scroll/Math.max(pageHeight-H,1),0,1);place(skyQuad,0,0,W,H);
  const img=root.querySelector('.about-portrait img'),photo=pictureBox(img),cover=covers.get('about-portrait')??loadCover('about-portrait',img);
  covers.forEach(c=>{c.q.visible=c===cover&&c.ready;});
  if(cover.ready){cover.q.material.uniforms.crop.value.set(0,0,1,1);cover.q.material.uniforms.opacity.value=1;place(cover.q,photo.left,photo.top,photo.width,photo.height);}
  placeWords([...root.querySelectorAll('.about-copy h2,.about-copy p,.about-socials a')].map(el=>[el,null]));
  const copyBox=root.querySelector('.about-copy').getBoundingClientRect(),title=root.querySelector('.about-copy h2'),last=title.lastElementChild??title,t=title.getBoundingClientRect(),intro=root.querySelector('.about-introduction')??root.querySelector('.about-copy');
  const i=intro.getBoundingClientRect();
  // The name and the text: only things marked "over" may touch these.
  const nameRight=last.getBoundingClientRect().right;
  frameBox={photo,copy:{left:copyBox.left,right:copyBox.right,top:copyBox.top,bottom:copyBox.bottom,width:copyBox.width,height:copyBox.height,nameRight},keep:[{left:t.left,right:nameRight,top:t.top,bottom:t.bottom},{left:i.left,right:i.right,top:i.top,bottom:i.bottom}]};
 }
 const aboutHome=o=>{const at=(W<=760?o.small:o.wide)?.(frameBox.photo,frameBox.copy,W,H);return at&&{x:at[0],y:at[1]+scroll};};
 // One set of rules for every floating thing on About: hang near its place, sway, give way to the pointer, stay off the words.
 function drift(b,r,t,dt){
  const at=aboutHome(b.place);if(!at){b.off=true;return;}
  if(b.off!==false||Math.abs(at.x-(b.hx??at.x))>60||Math.abs(at.y-(b.hy??at.y))>60){b.off=false;b.x=at.x;b.top=at.y;b.vx=b.vy=0;}
  b.hx=at.x;b.hy=at.y;
  if(!calm.matches){
   const s=b.i*1.7,dx=b.x-pointer.x,dy=b.top-scroll-pointer.y,d=Math.hypot(dx,dy)||1,reach=r+80;
   b.vx+=((at.x+Math.sin(t*.31+s)*9-b.x)*3.2)*dt;b.vy+=((at.y+Math.sin(t*.43+s*1.4)*13-b.top)*3.2)*dt;
   if(d<reach){const f=1-d/reach;b.vx+=(dx/d*620+pointer.vx*.9)*f*dt;b.vy+=(dy/d*620+pointer.vy*.9)*f*dt;b.wobble=Math.min(1,(b.wobble??0)+f*dt*5);}
   const k=Math.exp(-dt*1.9);b.vx*=k;b.vy*=k;b.x+=b.vx*dt;b.top+=b.vy*dt;
  }
  if(!b.place.over)for(const q of frameBox.keep){
   const gap=r+10,y=b.top-scroll,out=[q.left-gap-b.x,q.right+gap-b.x,q.top-gap-y,q.bottom+gap-y];
   if(out[0]>=0||out[1]<=0||out[2]>=0||out[3]<=0)continue;
   const n=out.reduce((m,v,i)=>Math.abs(v)<Math.abs(out[m])?i:m,0);if(n<2){b.x+=out[n];b.vx=0;}else{b.top+=out[n];b.vy=0;}
  }
  b.y=b.top-scroll;
 }

 function moveRibbons(t,dt,moved){
  for(const r of ribbons){
   r.m.visible=(r.place!==undefined)===(mode==='about');if(!r.m.visible)continue;
   if(mode==='about'){
    const size=r.size*(W<=760?.7:1);drift(r,size*.42,t,dt);r.m.visible=!r.off;if(r.off)continue;
    const still=calm.matches;r.spin+=(r.sv+r.vx*.0016)*dt;r.sv*=Math.exp(-dt*1.2);
    r.m.position.set(r.x,H-r.y,-400);r.m.scale.setScalar(size);r.m.rotation.set((still?.3:Math.sin(t*.5+r.i)*.35)+r.spin,still?.2:Math.sin(t*.37+r.i*2)*.4,r.angle+(still?0:Math.sin(t*.6+r.i)*.08));continue;
   }
   const size=r.size*(W<650?.62:1);
   let y=r.y*pageHeight-scroll;r.m.visible=y>-size*2&&y<H+size*2;
   const still=calm.matches,sx=still?0:Math.sin(t*.32+r.i*1.9)*14,sy=still?0:Math.cos(t*.41+r.i)*12;
   const x=r.x*W+sx+r.ox;y+=sy+r.oy;
   const dx=x-pointer.x,dy=y-pointer.y,d=Math.hypot(dx,dy),reach=size*.75;
   if(!still&&d<reach){const f=(1-d/reach);r.vx+=(dx/(d||1)*260+pointer.vx*.9)*f*dt*3;r.vy+=(dy/(d||1)*260+pointer.vy*.9)*f*dt*3;r.sv+=(pointer.vx-pointer.vy)*f*dt*.012;}
   r.sv+=moved*.00045;r.vx+=-r.ox*9*dt;r.vy+=-r.oy*9*dt;const k=Math.exp(-dt*2.6);r.vx*=k;r.vy*=k;r.sv*=Math.exp(-dt*1.5);r.ox+=r.vx*dt;r.oy+=r.vy*dt;r.spin+=r.sv*dt*6;
   r.m.position.set(x,H-y,-400);r.m.scale.setScalar(size);r.m.rotation.set((still?.3:Math.sin(t*.5+r.i)*.35)+r.spin,still?.2:Math.sin(t*.37+r.i*2)*.4,r.angle+(still?0:Math.sin(t*.6+r.i)*.08));
  }
 }

 function moveBubbles(t,dt,moved,boxes){
  let words=null;
  for(const el of root.querySelectorAll('.reader-heading h2,.reader-line,.reader-filters')){const q=el.getBoundingClientRect();if(q.bottom<0)continue;words=words?{left:Math.min(words.left,q.left),right:Math.max(words.right,q.right),top:Math.min(words.top,q.top),bottom:Math.max(words.bottom,q.bottom)}:{left:q.left,right:q.right,top:q.top,bottom:q.bottom};}
  // On narrow screens there is no room beside the words, so bubbles wait below them.
  const narrow=words&&words.left<90;
  for(const b of bubbles){
   if(b.pop>=1){b.m.visible=false;continue;}
   b.y=b.top-scroll;
   const still=calm.matches;
   if(mode==='about'){b.place=aboutPlan.bubbles[b.i];b.r=b.place.r*(W<=760?.72:1);drift(b,b.r,t,dt);if(b.off){b.m.visible=false;continue;}}
   else if(!still){
    // Float around a fixed place on the page. Scrolling only passes by; it never brings in new ones.
    const at=home(b);
    b.vx+=((at.x+Math.sin(t*.17+b.i*2.1)*W*.07-b.x)*.22+Math.sin(t*.7+b.i*3.1)*5)*dt;b.vy+=((at.y+Math.sin(t*.23+b.i*1.7)*70-b.top)*.22+Math.cos(t*.6+b.i*2.3)*5)*dt;
    const dx=b.x-pointer.x,dy=b.y-pointer.y,d=Math.hypot(dx,dy)||1,reach=b.r+70;
    if(d<reach){const f=1-d/reach;b.vx+=(dx/d*520+pointer.vx*1.1)*f*dt;b.vy+=(dy/d*520+pointer.vy*1.1)*f*dt;b.wobble=Math.min(1,b.wobble+f*dt*5);}
    for(const o of bubbles){if(o===b||o.pop>=0)continue;const ex=b.x-o.x,ey=b.top-o.top,e=Math.hypot(ex,ey)||1,gap=b.r+o.r+14;if(e<gap){b.vx+=ex/e*(gap-e)*dt*5;b.vy+=ey/e*(gap-e)*dt*5;}}
    // Leave the heading and filters readable: drift around them, never across.
    if(words&&!narrow&&b.y>words.top-b.r&&b.y<words.bottom+b.r){const side=b.x<W/2?-1:1,limit=side<0?words.left-b.r-18:words.right+b.r+18,off=(b.x-limit)*side;if(off<0)b.vx+=side*Math.min(-off,160)*dt*9;}
    b.vx*=Math.exp(-dt*.9);b.vy*=Math.exp(-dt*.9);b.x+=b.vx*dt;b.top+=b.vy*dt;b.y=b.top-scroll;
   }
   b.wobble=smooth(Math.min(1,b.wobble+Math.abs(moved)*.0012),0,dt,1.3);
   if(b.pop>=0)b.pop+=dt/.24;
   const over=boxes.some(({r,live})=>live&&b.x>r.left-b.r&&b.x<r.right+b.r&&b.y>r.top-b.r&&b.y<r.bottom+b.r);
   b.clear=smooth(b.clear,over?1:0,dt,over?12:4);
   const burst=clamp(b.pop,0,1),size=b.r*(1+burst*.28);
   b.u.view.value.set(W,H);b.u.centre.value.set(b.x,b.y);b.u.radius.value=size;b.u.time.value=still?0:t;b.u.wobble.value=b.wobble+burst;b.u.clear.value=b.clear;b.u.pop.value=burst;b.hush=smooth(b.hush??0,narrow&&b.y-b.r<words.bottom&&b.y+b.r>words.top?1:0,dt,5);b.u.fade.value=clamp((age-.9-b.i*.12)/.9,0,1)*(1-b.hush);
   b.m.visible=b.y>-b.r*1.5&&b.y<H+b.r*1.5;place(b.m,b.x-size*1.12,b.y-size*1.12,size*2.24,size*2.24);
  }
 }

 function tick(now){
  raf=0;if(!root?.isConnected)return;
  const dt=Math.min((now-last)/1000||.016,.05);last=now;age+=dt;
  const moved=dialog.scrollTop-scroll;scroll=dialog.scrollTop;pageHeight=dialog.scrollHeight;
  if(skyMaterial.uniforms.map.value){
   const jump=Math.abs(moved)>H*1.5?0:moved;
   const boxes=mode==='about'?(drawAbout(),[]):drawPage(dt);
   solids?.show(mode==='about');if(mode==='about'){for(const o of solids.items){drift(o,o.r*(W<=760?.72:1),age,dt);}solids.update(age,dt,H,W<=760?.72:1,calm.matches);}
   moveRibbons(age,dt,jump);moveBubbles(age,dt,jump,boxes);
   pointer.vx*=Math.exp(-dt*9);pointer.vy*=Math.exp(-dt*9);
   const tie=clamp((age-.5)/.8,0,1);canvas.style.opacity=tie;
   renderer.setRenderTarget(page);renderer.clear();renderer.render(copy,camera);renderer.clearDepth();renderer.render(ribbonScene,camera);
   renderer.setRenderTarget(null);renderer.clear();renderer.render(ribbonScene,camera);renderer.clearDepth();renderer.render(front,camera);
  }
  raf=requestAnimationFrame(tick);
 }
 const onMove=event=>{if(event.pointerType==='touch')return;const now=performance.now(),dt=Math.max((now-pointer.t)/1000,.008);if(dt<.2){pointer.vx=clamp((event.clientX-pointer.x)/dt,-1400,1400);pointer.vy=clamp((event.clientY-pointer.y)/dt,-1400,1400);}pointer.x=event.clientX;pointer.y=event.clientY;pointer.t=now;};
 const onLeave=()=>{pointer.x=pointer.y=-1e4;pointer.vx=pointer.vy=0;};
 // Tapping a bubble pops it for good (until the page is opened again); a link underneath still works.
 const onDown=event=>{if(calm.matches)return;const b=bubbles.findLast(b=>b.pop<0&&Math.hypot(b.x-event.clientX,b.y-event.clientY)<b.r);if(b){b.pop=0;return;}
  // A tapped sphere or star spins and bobs away.
  if(mode==='about'){const o=solids?.items.find(o=>!o.off&&Math.hypot(o.x-event.clientX,o.y-event.clientY)<o.r*1.1);if(o){o.sv+=7;o.vy-=190;o.vx+=(o.x-event.clientX)*5;}}};
 function start(nextRoot,getState,kind='project'){
  stop();mode=kind;root=nextRoot;
  if(mode==='about'){solids??=createAboutSolids({renderer,scene:ribbonScene,own});[...solids.items,...ribbons].forEach(o=>{o.off=undefined;});}
  grid=root.querySelector('.project-grid');state=getState;age=mode==='about'?-.6:0;last=performance.now();scroll=dialog.scrollTop;canvas.hidden=false;canvas.style.opacity=0;pageHeight=dialog.scrollHeight;resize();
  bubbles.forEach(b=>{const at=home(b);b.off=undefined;Object.assign(b,{x:at.x,top:at.y,vx:0,vy:0,wobble:0,clear:0,pop:-1,hush:0});});
  document.fonts?.ready.then(forgetText);
  dialog.addEventListener('pointermove',onMove);dialog.addEventListener('pointerleave',onLeave);dialog.addEventListener('pointerdown',onDown);addEventListener('resize',resize);
  raf=requestAnimationFrame(tick);
 }
 function stop(){
  cancelAnimationFrame(raf);raf=0;root=grid=null;canvas.hidden=true;forgetText();
  dialog.removeEventListener('pointermove',onMove);dialog.removeEventListener('pointerleave',onLeave);dialog.removeEventListener('pointerdown',onDown);removeEventListener('resize',resize);
 }
 return {start,stop,bubbles};
}
