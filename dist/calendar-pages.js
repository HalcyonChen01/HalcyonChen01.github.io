import * as THREE from 'three';
import {writePaperShape} from './paper-motion.js';

export const sections = [
 {id:'about', x:-.82, top:1.46, width:1.42, height:1.33, depth:.185, paper:'#f2ebd8', back:0xe3d7be, bend:.95, sway:.025, artwork:'ABOUT_3D.jpg'},
 {id:'works', x:.77, top:1.46, width:1.76, height:2.49, depth:.175, paper:'#f3ebd8', back:0xe1d6c3, bend:.82, sway:-.02, artwork:'project_3D_1.jpg', translucent:true},
 {id:'contact', x:-.97, top:1.46, width:.83, height:2.65, depth:.11, paper:'#eee6d5', back:0xe2d6c0, bend:1.55, sway:-.05, artwork:'contact-01.jpg'},
 {id:'archive', label:'Archive', x:1.87, top:1.40, width:.50, height:1.64, depth:.075, paper:'#ae422c', ink:'#fff1d7', back:0x883721, bend:1.45, sway:.095},
];

export const projects = [
 {name:'Sonder', field:'Virtual Human', detail:'重组宗教符号与神话元素，用虚拟人物探索女性力量、未来想象和神性的重构。'},
 {name:'AR Panda House', field:'Rokid AR', detail:'为 Rokid 眼镜打造风格化熊猫的三维视觉与动态内容，结合手势和语音交互。'},
 {name:'AR Elephant Valley', field:'Vision Pro', detail:'参与 Vision Pro 空间体验设计，负责三维视觉、动态内容与场景氛围。'},
 {name:'Into the Thangka', field:'Unreal Engine 5', detail:'将热贡唐卡的三界图像结构转化为可探索空间。在双人团队中负责三维资产制作与 UE5 开发。'},
 {name:'WOMI', field:'Character & IP', detail:'住在蛋壳里的蜜袋鼯，用壳上的图案表达情绪，慢慢学会接纳自己。'},
];

export const archive = [
 {name:'Alp', field:'Interactive Installation', detail:'从山神意象出发，用沉浸式装置探讨神性、自我和身体之间的关系。'},
 {name:'Goldfish', field:'Motion', detail:'以废土乐园为背景，讲述追寻自由与希望的故事。'},
 {name:'Macau Light Festival', field:'Urban AR', detail:'为澳门光影节制作融入节庆现场的 AR 视觉与动态内容。'},
 {name:'ADM AR Portal', field:'AR & Visual Design', detail:'把亚洲设计管理论坛的平面视觉延伸至动态 AR 内容。'},
];

export async function loadPaperArtwork() {
 const loader=new THREE.ImageLoader();
 const entries=await Promise.all(sections.filter(section=>section.artwork).map(async section=>{
  const url=new URL('./assets/paper/'+section.artwork,import.meta.url);
  return [section.id,await loader.loadAsync(url.href)];
 }));
 return Object.fromEntries(entries);
}

function print(config, artwork) {
 const canvas=document.createElement('canvas');
 canvas.width=Math.round(config.width*440);
 canvas.height=Math.round(config.height*440);
 const ctx=canvas.getContext('2d');
 ctx.scale(440,440);
 const {width:w,height:h,ink,id}=config;
 const label=(value,x,y,size,face='Georgia',color=ink)=>{
  ctx.fillStyle=color;
  ctx.font=`${size}px ${face}`;
  ctx.fillText(value,x,y);
 };
 const rule=(x,y,to,color=ink)=>{
  ctx.strokeStyle=color;
  ctx.lineWidth=.003;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(to,y);ctx.stroke();
 };
 ctx.globalAlpha=config.translucent?.68:1;
 ctx.fillStyle=config.paper;
 ctx.fillRect(0,0,w,h);
 ctx.globalAlpha=1;
 let seed=1061;
 const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 for(let i=0;i<w*h*9300;i++){
  ctx.fillStyle=i%3?'#59432414':'#ffffff42';
  ctx.fillRect(random()*w,random()*h,.001+random()*.005,.001+random()*.003);
 }

 if(artwork){
  const margin=.025;
  // The sheet begins at the binding, but its upper portion sits behind About.
  const top=id==='contact'?1.39:margin;
  const availableHeight=h-top-margin;
  const scale=Math.min((w-2*margin)/artwork.naturalWidth,availableHeight/artwork.naturalHeight);
  const width=artwork.naturalWidth*scale;
  const height=artwork.naturalHeight*scale;
  const left=(w-width)/2;
  const y=top+(availableHeight-height)/2;
  ctx.imageSmoothingQuality='high';
  if(config.translucent){
   ctx.clearRect(left,y,width,height);
   ctx.globalAlpha=.94;
  }
  ctx.drawImage(artwork,left,y,width,height);
  ctx.globalAlpha=1;
 }else if(id==='archive'){
  ctx.strokeStyle='#762e1e';ctx.lineWidth=.009;ctx.strokeRect(.055,.085,w-.11,h-.17);
  ctx.save();ctx.translate(.303,.30);ctx.rotate(Math.PI/2);
  label('Archive',0,0,.185);
  ctx.restore();
  ctx.save();
  ctx.translate(w*.5,h-.20);
  ctx.rotate(-.15);
  ctx.beginPath();
  for(let i=0;i<24;i++){
   const angle=i*Math.PI/12;
   const radius=i%2===0?.116:.075;
   const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius;
   if(i===0)ctx.moveTo(x,y);
   else ctx.lineTo(x,y);
  }
  ctx.closePath();
  ctx.fillStyle='#e3a599';
  ctx.fill();
  ctx.restore();
 }else if(id==='date-slip'){
  label('APRIL',.16,.43,.096,'Georgia');
  rule(.13,.48,w-.11,'#656b50');
  const firstDay=2; // April 2026 starts on Wednesday in a Monday-first grid.
  for(let date=1;date<=30;date++){
   const cell=firstDay+date-1;
   const x=.134+cell%7*.049;
   const y=.585+Math.floor(cell/7)*.098;
   label(String(date),x,y,.033,'Arial');
  }
  ctx.strokeStyle='#a05b44';
  ctx.lineWidth=.008;
  ctx.beginPath();
  ctx.ellipse(.30,.764,.056,.037,-.12,0,Math.PI*2);
  ctx.stroke();
  rule(.13,1.12,w-.11,'#656b50');
 }else if(id==='woodcut'){
  ctx.fillStyle='#365549';
  for(let y=.08;y<h;y+=.079)for(let x=.024;x<w;x+=.045){
   ctx.beginPath();
   ctx.moveTo(x,y);
   ctx.lineTo(x+.039,y);
   ctx.lineTo(x+.020,y+.057);
   ctx.closePath();
   ctx.fill();
  }
 }else if(id==='ochre-sample'){
  ctx.strokeStyle='#a36b3777';
  ctx.lineWidth=.013;
  for(let radius=.09;radius<.57;radius+=.066){
   ctx.beginPath();
   ctx.ellipse(w*.53,h*.78,radius,radius*.54,-.22,0,Math.PI*2);
   ctx.stroke();
  }
  rule(.06,.085,w-.06,'#6d492a');
  rule(.06,h-.077,w-.06,'#6d492a');
 }else if(id==='paper-tape'){
  ctx.fillStyle='#b57e361b';
  for(let x=.012;x<w;x+=.017)ctx.fillRect(x,0,.004,h);
 }else if(id==='ledger'){
  ctx.strokeStyle='#52607052';
  ctx.lineWidth=.012;
  for(let i=-h;i<w;i+=.105){
   ctx.beginPath();
   ctx.moveTo(i,0);
   ctx.lineTo(i+h*.46,h*.50);
   ctx.lineTo(i,h);
   ctx.stroke();
  }
 }else if(id==='backing'){
  ctx.strokeStyle='#695c484a';ctx.lineWidth=.004;ctx.strokeRect(.055,.08,w-.11,h-.16);
  label('PEIYU CHEN',.15,h-.115,.064,'Arial','#76634b');
 }
 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.anisotropy=4;
 return texture;
}

function createSheet(rig, config, artwork) {
 const nx=24, ny=58;
 const {width:w,height:h}=config;
 const base=[], uv=[], indices=[];
 for(let row=0;row<=ny;row++){
  const t=row/ny;
  for(let col=0;col<=nx;col++){
   const u=col/nx;
   const roundEnd=Math.max(0,t-.94)/.06;
   const scallop=config.id==='contact'?.012*(1+Math.cos(t*Math.PI*24)):0;
   const edge=scallop+roundEnd*(config.id==='archive'?.05:.012);
   base.push((u-.5)*(w-2*edge),-t*h,0);
   uv.push(u,1-t);
  }
 }
 for(let row=0;row<ny;row++)for(let col=0;col<nx;col++){
  const a=row*(nx+1)+col;
  indices.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(base,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geometry.setIndex(indices);

 const material=new THREE.MeshStandardMaterial({
  map:print(config,artwork),roughness:.95,side:THREE.FrontSide,
  transparent:!!config.translucent,depthWrite:!config.translucent,shadowSide:THREE.DoubleSide,
 });
 const mesh=new THREE.Mesh(geometry,material);
 mesh.name=config.id;
 mesh.position.set(config.x,config.top,config.depth);
 mesh.castShadow=!config.translucent;
 mesh.receiveShadow=true;
 mesh.renderOrder=config.translucent?3:0;
 rig.add(mesh);
 const reverse=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
  color:config.back,roughness:.98,side:THREE.BackSide,
  transparent:!!config.translucent,opacity:config.translucent?.68:1,depthWrite:!config.translucent,
 }));
 reverse.renderOrder=mesh.renderOrder;reverse.receiveShadow=true;mesh.add(reverse);
 const sheet={...config,mesh,base:new Float32Array(base),nx,ny,origin:mesh.position.clone(),corner:1,progress:0,hover:0};
 deformSheet(sheet,0);
 return sheet;
}

export function deformSheet(sheet,progress,curl=0){
 const {geometry}=sheet.mesh;
 const positions=geometry.attributes.position;
 writePaperShape(positions.array,sheet.base,sheet.nx,sheet.ny,sheet.height,progress,curl,sheet.corner);
 positions.needsUpdate=true;
 geometry.computeVertexNormals();
 geometry.computeBoundingSphere();
 sheet.progress=progress;
 sheet.curl=curl;
}

export function buildCalendar(rig, artwork={}) {
 createSheet(rig,{id:'backing',x:.045,top:1.53,width:3.20,height:3.05,depth:-.115,paper:'#c9b392',ink:'#554735',back:0xaf9879});
 createSheet(rig,{id:'ledger',x:.66,top:1.48,width:1.90,height:2.96,depth:.011,paper:'#c4c9c3',back:0xb8bab5});
 createSheet(rig,{id:'backing',x:-.84,top:1.48,width:1.00,height:2.96,depth:-.005,paper:'#dfcba9',ink:'#594936',back:0xb9a583});
 const collage=[
  {id:'woodcut',x:-.96,top:.30,width:1.12,height:1.72,depth:.034,paper:'#a8b39b',back:0x98a68d,angle:-.025},
  {id:'date-slip',x:-.36,top:.37,width:.58,height:1.50,depth:.062,paper:'#e0dfc4',ink:'#343a2e',back:0xc3c4a9,angle:.038},
  {id:'ochre-sample',x:1.21,top:-.89,width:.76,height:.54,depth:.043,paper:'#d29457',back:0xb78151,angle:.052},
  {id:'paper-tape',x:-1.33,top:-1.21,width:.38,height:.09,depth:.084,paper:'#e2b55d',back:0xd8b880,angle:.18},
  {id:'paper-tape',x:.52,top:-1.15,width:.43,height:.105,depth:.063,paper:'#dfaa4a',back:0xd1ac73,angle:-.14},
 ];
 for(const piece of collage)createSheet(rig,piece).mesh.rotation.z=piece.angle;
 const pages=sections.map(config=>createSheet(rig,config,artwork[config.id]));

 const tabMount=new THREE.Mesh(
  new THREE.BoxGeometry(.31,.28,.018),
  new THREE.MeshStandardMaterial({color:0x9c4c31,roughness:.97})
 );
 tabMount.position.set(1.64,1.18,-.04);
 rig.add(tabMount);

 const metal=new THREE.MeshStandardMaterial({color:0x625c4f,metalness:.82,roughness:.32});
 const bar=new THREE.Mesh(new THREE.CylinderGeometry(.023,.023,3.30,16),metal);
 bar.rotation.z=Math.PI/2;
 bar.position.set(.04,1.625,.01);
 rig.add(bar);
 for(const x of [-1.27,-.45,.40,1.18]){
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.112,.014,12,40),metal);
  ring.rotation.y=Math.PI/2;
  ring.position.set(x,1.515,.085);
  ring.castShadow=true;
  rig.add(ring);
 }
 const springMetal=new THREE.MeshStandardMaterial({color:0x887954,metalness:.76,roughness:.34});
 const clampBody=new THREE.BoxGeometry(.164,.13,.055);
 const clampPlate=new THREE.BoxGeometry(.183,.028,.067);
 for(const x of [-1.44,1.51]){
  const clamp=new THREE.Mesh(clampBody,metal);
  clamp.position.set(x,1.535,.213);
  clamp.rotation.z=x<0?-.08:.06;
  clamp.castShadow=true;
  const lip=new THREE.Mesh(clampPlate,springMetal);
  lip.position.y=-.057;
  clamp.add(lip);
  const hinge=new THREE.Mesh(new THREE.TorusGeometry(.046,.010,10,24),springMetal);
  hinge.rotation.y=Math.PI/2;
  hinge.position.set(x,1.615,.057);
  rig.add(clamp,hinge);
 }
 return pages;
}
