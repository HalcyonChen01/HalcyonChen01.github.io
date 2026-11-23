import * as THREE from 'three';
import {writePaperShape} from './paper-motion.js';

export const sections = [
 {id:'about', label:'Info', x:-.82, top:1.46, width:1.42, height:1.33, depth:.185, paper:'#eee0ba', ink:'#41372b', back:0xddc9a4, bend:.95, sway:.025},
 {id:'works', label:'Project', x:.77, top:1.46, width:1.76, height:2.49, depth:.175, paper:'#f3ebd8', ink:'#2b3026', back:0xdcd2bd, bend:.82, sway:-.02, translucent:true},
 {id:'contact', label:'Contact', x:-.97, top:1.46, width:.83, height:2.65, depth:.11, paper:'#c4c8a0', ink:'#353b2a', back:0xb1b68d, bend:1.55, sway:-.05},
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

function print(config) {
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

 if(id==='about'){
  rule(.12,.18,w-.12);
  label('PEIYU CHEN',.12,.32,.075,'Arial');
  label('Info',.09,.79,.52);
  rule(.12,.89,w-.12);
  label('Visual designer',.12,1.075,.108);
  label('& 3D artist',.12,1.205,.108);
  // A small offset-ink flower, printed like a maker's stamp.
  ctx.save();ctx.translate(1.14,.63);ctx.rotate(-.15);
  ctx.strokeStyle='#a86551';ctx.lineWidth=.011;
  for(let i=0;i<6;i++){ctx.beginPath();ctx.ellipse(0,-.074,.037,.081,0,0,Math.PI*2);ctx.stroke();ctx.rotate(Math.PI/3);}
  ctx.restore();
 }else if(id==='works'){
  rule(.14,.18,w-.14);
  label('SELECTED WORK',.14,.325,.074,'Arial');
  label('Project',.105,.92,.435);
  label('3D / AR / IMMERSIVE',.14,1.11,.07,'Arial');
  rule(.14,1.232,w-.14);
  projects.forEach(({name},i)=>{
   const y=1.418+i*.176;
   label(name,.15,y,.101);
   rule(.14,y+.057,w-.14,'#565c415a');
  });
  label('OPEN INDEX',.14,2.355,.068,'Arial');
 }else if(id==='contact'){
  rule(.085,1.49,w-.085);
  label('Contact',.074,1.78,.181);
  label('Open to',.09,1.99,.086);
  label('collaboration.',.09,2.105,.082);
  rule(.085,2.225,w-.085);
  label('SAY HELLO',.09,2.42,.066,'Arial');
 }else if(id==='archive'){
  ctx.strokeStyle='#762e1e';ctx.lineWidth=.009;ctx.strokeRect(.055,.085,w-.11,h-.17);
  ctx.save();ctx.translate(.303,.30);ctx.rotate(Math.PI/2);
  label('Archive',0,0,.185);
  ctx.restore();
  rule(.13,h-.27,w-.13,'#f0cfaa');
 }else if(id==='ledger'){
  for(let y=.25;y<h-.12;y+=.11)rule(.09,y,w-.09,'#6e715741');
  ctx.fillStyle='#7f896655';ctx.fillRect(.15,.46,w-.3,.57);
  label('PORTFOLIO INDEX',.15,h-.15,.079,'Arial');
 }else if(id==='backing'){
  ctx.strokeStyle='#695c484a';ctx.lineWidth=.004;ctx.strokeRect(.055,.08,w-.11,h-.16);
  label('PEIYU CHEN',.15,h-.115,.064,'Arial','#76634b');
 }
 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.anisotropy=4;
 return texture;
}

function createSheet(rig, config) {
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
  map:print(config),roughness:.95,side:THREE.FrontSide,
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

export function buildCalendar(rig) {
 createSheet(rig,{id:'backing',x:.045,top:1.53,width:3.20,height:3.05,depth:-.115,paper:'#c9b392',ink:'#554735',back:0xaf9879});
 createSheet(rig,{id:'ledger',x:.66,top:1.48,width:1.90,height:2.84,depth:.011,paper:'#c8c9a9',ink:'#53583d',back:0xb8ba94});
 createSheet(rig,{id:'backing',x:-.84,top:1.48,width:1.00,height:2.96,depth:-.005,paper:'#dfcba9',ink:'#594936',back:0xb9a583});
 const pages=sections.map(config=>createSheet(rig,config));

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
 for(const x of [-1.14,1.18]){
  const thread=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,1.52,8),metal);
  thread.position.set(x,2.38,.011);
  rig.add(thread);
 }
 return pages;
}
