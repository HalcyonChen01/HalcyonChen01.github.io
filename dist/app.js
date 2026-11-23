import * as THREE from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.module.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';
import {writePaperShape} from './paper-motion.js';

const $=s=>document.querySelector(s),stage=$('#stage');
const panels={about:`<h2>Hello, I'm Peiyu.</h2><p>我是陈沛妤，一名具有数字媒体背景的视觉设计师，专注于三维视觉、动态内容与 AR / XR 体验。</p><p>曾参与 Rokid AR 熊猫馆、Vision Pro AR 大象谷等项目，将三维内容带入真实空间。</p><p>欢迎交流全职工作与项目合作。<br><a href="mailto:PeiyuHalcyonChen@outlook.com">PeiyuHalcyonChen@outlook.com</a></p><p class="muted">此版本为首页交互小样，纸面采用临时视觉设计。</p>`,works:`<h2>Selected works</h2><p class="muted">首页交互小样 · 项目详情将在下一阶段展开。</p><div class="work-list"><article><h3>Sonder</h3><p>通过宗教符号与神话元素的重组，探索女性力量与未来愿景的虚拟人创作。</p><span class="tag">3D / Virtual human</span></article><article><h3>AR Panda House</h3><p>面向 Rokid AR 眼镜的熊猫互动体验，参与三维视觉与动态内容制作。</p><span class="tag">Rokid / AR</span></article><article><h3>AR Elephant Valley</h3><p>面向 Vision Pro 的空间体验，参与场景、灯光与三维内容制作。</p><span class="tag">Vision Pro / MR</span></article><article><h3>WOMI</h3><p>一只住在蛋壳里的蜜袋鼯，用创作表达情绪，学习接纳自己。</p><span class="tag">Character / IP design</span></article></div>`};
document.querySelectorAll('[data-panel]').forEach(el=>el.addEventListener('click',()=>openPanel(el.dataset.panel)));
function openPanel(name){$('#panel-body').innerHTML=panels[name];$('#info').showModal();}
$('.close').onclick=()=>$('#info').close();
$('#info').addEventListener('click',e=>{if(e.target===$('#info')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});

const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer,scene,camera,model,calendarRig,calendarScene,calendarCamera,ready=false,active=0,tween=null,drag=null,pointerOver=false;
const pages=[],raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
const colors={paper:0xe8dfc9,olive:0x777c52,pink:0xb1748d,metal:0x686b60,ink:0x3c4034};
const paperTex=(kind)=>{
 const c=document.createElement('canvas');c.width=1024;c.height=1400;const x=c.getContext('2d');
 x.fillStyle=kind===0?'#e9e2d1':kind===1?'#a3ac85':'#d4c7b6';x.fillRect(0,0,1024,1400);
 let seed=12;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<55000;i++){x.fillStyle=rnd()>.5?'rgba(72,55,24,.045)':'rgba(255,255,255,.14)';x.fillRect(rnd()*1024,rnd()*1400,rnd()*2+.5,rnd()*3+.5);}
 x.strokeStyle='#584f3e';x.lineWidth=2;x.strokeRect(43,42,938,1316);
 const text=(t,px,py,size=28,f='Georgia',color='#34362e')=>{x.fillStyle=color;x.font=`${size}px ${f}`;x.fillText(t,px,py);};
 const line=(y)=>{x.beginPath();x.moveTo(67,y);x.lineTo(958,y);x.stroke();};
 if(kind===0){
  text('THE CREATIVE CALENDAR',67,115,44);text('PEIYU CHEN',67,168,23,'Arial');text('2026',831,168,27,'Georgia');line(194);
  text('05',72,337,146);text('MAY',620,326,102);text('A collection of things I make.',74,395,26);line(429);
  x.fillStyle='#beb0c6';x.fillRect(68,470,260,652);
  text('FIELD NOTES',89,514,21,'Arial');text('3D / MOTION',89,548,20,'Arial');
  x.strokeStyle='#595263';x.lineWidth=1.2;
  for(let i=-5;i<=5;i++){x.beginPath();x.ellipse(197,730,98,Math.sqrt(1-i*i/36)*112,Math.PI/2,0,Math.PI*2);x.stroke();x.beginPath();x.ellipse(197,730,Math.max(10,98*Math.sqrt(1-i*i/36)),Math.abs(i)*17+9,0,0,Math.PI*2);x.stroke();}
  text('Ideas take',89,947,28);text('shape here.',89,984,28);text('Look a little',89,1054,23,'Georgia','#66546b');text('closer.',89,1086,23,'Georgia','#66546b');
  const days=['S','M','T','W','T','F','S'];days.forEach((d,i)=>text(d,375+i*79,507,23,'Arial'));
  for(let d=1;d<=31;d++){const p=d+4,col=p%7,row=Math.floor(p/7);text(String(d).padStart(2,'0'),367+col*79,589+row*96,30);}
  x.strokeStyle='#855973';x.lineWidth=4;x.beginPath();x.ellipse(383+4*79,589+2*96-9,31,39,-.15,0,Math.PI*2);x.stroke();
  x.save();x.translate(699,1120);x.rotate(-.07);x.fillStyle='#a8b47b';x.fillRect(-100,-100,294,155);text('Selected works',-83,-39,29);text('a little experiment',-83,7,20);x.restore();
  line(1223);text('3D VISUALS   /   IMMERSIVE EXPERIENCES',70,1270,22,'Arial');text('Turn a page. Find something new.',70,1320,27);star(x,884,911,77,'#b57391');text('FLIP',851,921,24,'Arial','#fff4e9');
 }else if(kind===1){
  text('A NOTE ABOUT',70,121,48);text('the maker.',70,206,79);line(255);text('PEIYU',65,410,156);text('CHEN',65,565,156);
  x.save();x.translate(540,785);x.rotate(-.12);x.fillStyle='#e9dfce';x.fillRect(-360,-140,720,310);x.strokeStyle='#8b826c';x.strokeRect(-344,-122,688,278);text('Visual designer',-311,-52,49);text('& 3D artist',-311,21,49);text('Curiosity is where it begins.',-311,108,27);x.restore();
  text('Imagining spaces.',75,1050,38);text('Making things move.',75,1110,38);line(1174);text('ABOUT / CONTACT',75,1235,28,'Arial');text('Always a work in progress.',75,1300,30);star(x,844,546,90,'#ab6a85');
 }else{text('COLLECTED',70,180,92);text('MOMENTS',70,290,92);line(340);for(let y=410;y<1190;y+=60)text('dream / play / make / repeat',70,y,29);text('Peiyu Chen / 2026',70,1310,32);}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
};
function star(x,cx,cy,r,color){x.beginPath();for(let i=0;i<24;i++){const a=i*Math.PI/12,rr=i%2?r*.53:r;x.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}x.closePath();x.fillStyle=color;x.fill();}

function makePage(kind,w,h,left,top,z){
 const nx=40,ny=80,verts=[],uv=[],indices=[],base=[];
 for(let j=0;j<=ny;j++){const t=j/ny;for(let i=0;i<=nx;i++){const u=i/nx;let edge=0;
  if(kind===0)edge=t>.88?(t-.88)/.12*.12:0;
  else edge=.035*(.5+.5*Math.sin(t*Math.PI*22));
  const px=(u-.5)*(w-2*edge),py=-t*h;
  verts.push(px,py,0);uv.push(u,1-t);base.push(px,py,0);
 }}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;indices.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 const mat=new THREE.MeshStandardMaterial({map:paperTex(kind),roughness:.96,metalness:0,side:THREE.FrontSide,shadowSide:THREE.DoubleSide});
 const mesh=new THREE.Mesh(geo,mat);mesh.position.set(left,top,z);mesh.castShadow=true;mesh.receiveShadow=true;mesh.name='interactive-page-'+kind;calendarRig.add(mesh);
 const reverse=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:kind===0?0xe4dbc8:0xc0c5a3,roughness:.98,side:THREE.BackSide}));
 reverse.name='paper-reverse';reverse.receiveShadow=true;mesh.add(reverse);
 const rimIndices=[];
 for(let i=0;i<=nx;i++)rimIndices.push(i);
 for(let j=1;j<=ny;j++)rimIndices.push(j*(nx+1)+nx);
 for(let i=nx-1;i>=0;i--)rimIndices.push(ny*(nx+1)+i);
 for(let j=ny-1;j>0;j--)rimIndices.push(j*(nx+1));
 const rimGeo=new THREE.BufferGeometry();rimGeo.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(rimIndices.length*3),3));
 const rim=new THREE.LineLoop(rimGeo,new THREE.LineBasicMaterial({color:0x95896d,transparent:true,opacity:.36}));mesh.add(rim);
 const p={mesh,base:new Float32Array(base),w,h,nx,ny,rim,rimIndices,corner:1,origin:mesh.position.clone(),progress:0,kind};pages.push(p);deform(p,0);return p;
}
function deform(p,v,curl=0){const a=p.mesh.geometry.attributes.position;
 writePaperShape(a.array,p.base,p.nx,p.ny,p.h,v,curl,p.corner);
 a.needsUpdate=true;p.mesh.geometry.computeVertexNormals();p.mesh.geometry.computeBoundingSphere();
 const edge=p.rim.geometry.attributes.position;
 p.rimIndices.forEach((index,i)=>edge.setXYZ(i,a.getX(index),a.getY(index),a.getZ(index)));
 edge.needsUpdate=true;p.rim.geometry.computeBoundingSphere();p.progress=v;
}

async function boot(){try{
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 stage.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-label','拖动纸页向上翻动；也可使用下方翻页按钮');renderer.domElement.setAttribute('role','img');
 scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-4.5,4.5,2.6,-2.6,.1,50);camera.position.set(.25,.6,12);camera.lookAt(.25,.45,0);
 const pmrem=new THREE.PMREMGenerator(renderer),env=new RoomEnvironment();scene.environment=pmrem.fromScene(env,.04).texture;env.dispose();pmrem.dispose();scene.environmentIntensity=.35;
 scene.add(new THREE.HemisphereLight(0xfff8e5,0x746958,.8));
 const key=new THREE.DirectionalLight(0xfff4de,1.8);key.position.set(-3,6,8);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.camera.left=-6;key.shadow.camera.right=6;key.shadow.camera.top=6;key.shadow.camera.bottom=-5;key.shadow.normalBias=.035;key.shadow.bias=-.0003;key.shadow.radius=5;scene.add(key);
 const fill=new THREE.DirectionalLight(0xe6e8f3,.35);fill.position.set(5,1,3);scene.add(fill);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({color:0x625a47,opacity:.2}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.95;floor.receiveShadow=true;scene.add(floor);
 const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);const gltf=await loader.loadAsync('./assets/calendar.glb');model=gltf.scene;scene.add(model);
 const mats={metal:new THREE.MeshStandardMaterial({color:0x5a5d53,roughness:.38,metalness:.8}),paper:new THREE.MeshStandardMaterial({color:0xbcb08e,roughness:1,side:THREE.DoubleSide}),olive:new THREE.MeshStandardMaterial({color:0x727e55,roughness:.58,metalness:.12}),pink:new THREE.MeshStandardMaterial({color:0xc49aa4,roughness:.45}),plastic:new THREE.MeshPhysicalMaterial({color:0xf0e7d4,metalness:.1,roughness:.2,iridescence:.9,iridescenceIOR:1.45,clearcoat:1}),black:new THREE.MeshStandardMaterial({color:0x4c5048,roughness:.5,metalness:.25})};
 model.traverse(o=>{if(!o.isMesh)return;let names=[];for(let n=o;n;n=n.parent)names.push(n.name);let path=names.join('/');o.castShadow=true;o.receiveShadow=true;
  if(/^(1|6|womi|about|alp)$/.test(o.name)){o.visible=false;return;}
  o.material=mats.plastic;if(/夹子|huan|扫描|管道/.test(path))o.material=mats.metal;
  if(/calender/.test(path))o.material=mats.paper;
  if(/磁带/.test(path))o.material=mats.black;
  if(/cd/.test(path))o.material=mats.plastic;
  if(/sticker|球体|细分曲面_2|细分曲面\.2/.test(path))o.material=mats.pink;
  if(/挤压/.test(o.name)&&!/磁带/.test(path))o.material=mats.olive;
 });
 // Rotate only the calendar assembly. All surrounding props stay in place.
 calendarScene=new THREE.Scene();calendarScene.environment=scene.environment;calendarScene.environmentIntensity=scene.environmentIntensity;
 scene.children.filter(o=>o.isLight).forEach(o=>calendarScene.add(o.clone()));
 calendarCamera=new THREE.PerspectiveCamera(38,1,.1,50);calendarCamera.position.set(.25,.525,6);calendarCamera.lookAt(.25,.45,0);
 calendarRig=new THREE.Group();calendarRig.name='calendar-right-35deg';calendarScene.add(calendarRig);
 renderer.autoClear=false;
 const calendarParts=model.children.filter(o=>o.name==='扫描'||/^夹子|^huan/.test(o.name)||o.name==='calender'||o.name==='细分曲面1_1');
 model.updateMatrixWorld(true);calendarParts.forEach(o=>calendarRig.attach(o));
 const under=new THREE.Mesh(new THREE.PlaneGeometry(2.75,2.9),new THREE.MeshStandardMaterial({map:paperTex(2),roughness:1,side:THREE.DoubleSide}));under.position.set(.02,-.09,.115);under.rotation.z=-.02;under.castShadow=true;under.receiveShadow=true;calendarRig.add(under);
 makePage(0,2.42,2.76,-.05,1.38,.31);
 makePage(1,1.89,2.98,.40,1.38,.22);
 // Small printed inserts dress the original blank hanging props.
 for(const [px,py,rz,words,bg] of [[-2.91,.83,-.12,['PEIYU','ARCHIVE','2026'],'#a2ac8a'],[2.67,.88,.4,['IDEAS','IN MOTION','KEEP CREATING'],'#c6a9b8']]){
  const c=document.createElement('canvas');c.width=384;c.height=512;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,384,512);ctx.fillStyle='#343b32';ctx.fillRect(22,30,340,160);ctx.fillStyle='#eee7d7';ctx.font='36px Georgia';ctx.fillText(words[0],42,99);ctx.font='25px Arial';ctx.fillText(words[1],42,150);ctx.fillStyle='#343b32';ctx.font='21px Arial';ctx.fillText(words[2],30,271);for(let i=0;i<42;i++)ctx.fillRect(30+i*7,330,2+(i%3),80);ctx.font='18px Georgia';ctx.fillText('A little collection.',30,468);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const label=new THREE.Mesh(new THREE.PlaneGeometry(.53,.72),new THREE.MeshStandardMaterial({map:tex,roughness:.8,side:THREE.DoubleSide}));label.position.set(px,py,.43);label.rotation.z=rz;label.castShadow=true;scene.add(label);
 }
 // Long hanging threads keep the desk sculpture visually anchored.
 for(const x of [-1.06,1.2]){const g=new THREE.CylinderGeometry(.004,.004,3.7,6);const m=new THREE.Mesh(g,mats.metal);m.position.set(x,3.2,0);calendarRig.add(m);}
 calendarRig.rotation.y=THREE.MathUtils.degToRad(35);
 ready=true;$('#loading').style.opacity=0;setTimeout(()=>$('#loading').remove(),450);sync();resize();
 const canvas=renderer.domElement;
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('pointerleave',()=>{pointerOver=false;if(!drag)canvas.style.cursor='default';});
 new ResizeObserver(resize).observe(stage);renderer.setAnimationLoop(tick);window.__calendar={getState:()=>({ready,active,pages:pages.map(p=>({visible:p.mesh.visible,progress:p.progress})),animating:!!tween,modelLoaded:!!model,triangles:renderer.info.render.triangles}),flip:()=>turn('flip'),reset};
}catch(e){console.error(e);$('#loading')?.remove();$('#error').hidden=false;}}
function resize(){if(!renderer)return;const w=stage.clientWidth,h=stage.clientHeight,aspect=w/h;const view=innerWidth<650?5.1:4.15;camera.left=-view*aspect/2;camera.right=view*aspect/2;camera.top=view/2;camera.bottom=-view/2;camera.updateProjectionMatrix();calendarCamera.aspect=aspect;calendarCamera.fov=THREE.MathUtils.radToDeg(2*Math.atan(view/12));calendarCamera.updateProjectionMatrix();renderer.setSize(w,h);}
function sync(){const end=active>=pages.length;$('#flip').disabled=!ready||end||!!tween;$('#tear').disabled=!ready||end||!!tween;$('#previous').disabled=!ready||active===0||!!tween;$('#reset').disabled=!ready;$('#page-count').textContent=end?'已翻完':(active+1)+' / 2';$('#hint').textContent=end?'纸页翻完了，可以回看或重新开始':active===0?'向上拖动翻页 · 向下拖动撕离':'第二张：波浪边纸页 · 点击纸面查看介绍';}
function animate(p,to,type,complete){tween={p,from:p.progress,to,type,start:performance.now(),duration:reduce?1:(type==='tear'?900:1500),complete};sync();}
function turn(type){if(!ready||tween||active>=pages.length)return;animate(pages[active],1,type,()=>{pages[active].mesh.visible=false;active++;sync();});}
function reset(){if(!ready)return;tween=null;drag=null;active=0;pages.forEach(p=>{p.mesh.visible=true;p.mesh.position.copy(p.origin);p.mesh.rotation.set(0,0,0);deform(p,0);});sync();}
$('#flip').onclick=()=>turn('flip');$('#tear').onclick=()=>turn('tear');$('#reset').onclick=reset;
$('#previous').onclick=()=>{if(active<1||tween)return;active--;const p=pages[active];p.mesh.visible=true;p.mesh.position.copy(p.origin);p.mesh.rotation.set(0,0,0);deform(p,.86);animate(p,0,'flip',sync);};
function hit(e){if(active>=pages.length)return false;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,calendarCamera);return raycaster.intersectObject(pages[active].mesh,true).find(h=>h.object.isMesh);}
function down(e){if(!ready||tween)return;const contact=hit(e);if(!contact)return;const p=pages[active];p.corner=contact.uv&&contact.uv.x<.5?-1:1;drag={x:e.clientX,y:e.clientY,dy:0,moved:false};renderer.domElement.setPointerCapture(e.pointerId);renderer.domElement.style.cursor='grabbing';}
function move(e){if(!ready||tween)return;if(drag){drag.dy=e.clientY-drag.y;drag.moved ||= Math.hypot(e.clientX-drag.x,drag.dy)>8;const p=pages[active];if(drag.dy<0)deform(p,Math.min(.82,-drag.dy/(stage.clientHeight*.5)));else{deform(p,0,Math.min(.65,drag.dy/200));p.mesh.position.y=p.origin.y-Math.min(.18,drag.dy/650);}}else{pointerOver=!!hit(e);renderer.domElement.style.cursor=pointerOver?'grab':'default';}}
function up(e){if(!drag)return;const d=drag;drag=null;renderer.domElement.style.cursor='grab';const p=pages[active];p.mesh.position.copy(p.origin);if(!d.moved){deform(p,0);openPanel(active===0?'works':'about');return;}if(d.dy>65){turn('tear');return;}if(p.progress>.17){turn('flip');return;}animate(p,0,'flip',sync);}
function cancel(){if(!drag)return;drag=null;const p=pages[active];p.mesh.position.copy(p.origin);animate(p,0,'flip',sync);}
function tick(now){if(tween){const a=tween,t=Math.min(1,(now-a.start)/a.duration),e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
 if(a.type==='tear'){deform(a.p,.08*Math.sin(e*Math.PI),e*.6);a.p.mesh.position.y=a.p.origin.y-e*6;a.p.mesh.position.x=a.p.origin.x+e*1.3;a.p.mesh.position.z=a.p.origin.z+Math.sin(e*Math.PI)*.7;a.p.mesh.rotation.z=-e*.48;a.p.mesh.rotation.x=e*.35;}else deform(a.p,a.from+(a.to-a.from)*e);
 if(t===1){tween=null;a.complete();}}
 renderer.clear();renderer.render(scene,camera);renderer.clearDepth();renderer.render(calendarScene,calendarCamera);
}
boot();
