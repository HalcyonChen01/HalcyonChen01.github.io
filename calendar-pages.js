import * as THREE from 'three';
import {writePaperShape} from './paper-motion.js';
import {loadAnimatedPaper} from './animated-paper.js';
import {paperMaterial,reverseMaterial} from './surface-materials.js';
import {createArchivePlaque} from './archive-plaque.js';
import {receiptArtwork,removeReceiptMatte} from './receipt-artwork.js';
import {createAboutLayers} from './about-layers.js';
import {raisedGrid,mountPaperThickness} from './material-relief.js';
import {layout,oilFilmPanel} from './calendar-layout.js';

export const sections = [
 {id:'about', x:-.82, top:1.46, height:1.33, depth:.185, back:0xe3d7be, bend:.95, sway:.025, artwork:'about-metal.png',backArtwork:'about-paper.png',cutout:true,style:'about-pair'},
 {id:'works-index', label:'Interactive Experience', x:.73, top:1.43, width:1.87, depth:.101, back:0xd2ced0, bend:.84, sway:.015, artwork:'interactive-blue.webp',relief:true,style:'source-print'},
 {id:'works-final', label:'3D / Motion', x:.73, top:1.43, width:2.10, depth:.025, back:0xd4e1eb, bend:.84, sway:.015, artwork:'motion-silver.webp', style:'source-paper'},
 {id:'contact', x:layout.contactX, top:layout.contactTop, width:.83, maxHeight:layout.contactTop-layout.panelBottom-.14, depth:.11, back:0xe2d6c0, bend:1.55, sway:-.05, artwork:'contact-long.webp',style:'source-paper'},
 {id:'works', label:'Projects', x:1.87, top:1.425, width:.50, depth:.075, back:0xd7c5a8, bend:1.45, sway:.095, artwork:'projects-blue.webp',cutout:true,style:'receipt'},
 {id:'archive', label:'Archive', x:.00, top:1.57, width:.88, depth:.36, back:0xe5eaec, angle:.16, bend:.18, sway:.012, artwork:'archive-calendar.webp', cutout:true},
];

export const projects = [
 {name:'Into the Thangka', field:'Unreal Engine 5', detail:'将热贡唐卡的三界图像结构转化为可探索空间。在双人团队中负责三维资产制作与 UE5 开发。'},
 {name:'AR Panda House', field:'Rokid AR', detail:'为 Rokid 眼镜打造风格化熊猫的三维视觉与动态内容，结合手势和语音交互。'},
 {name:'AR Elephant Valley', field:'Vision Pro', detail:'参与 Vision Pro 空间体验设计，负责三维视觉、动态内容与场景氛围。'},
 {name:'Goldfish', field:'Motion', detail:'以废土乐园为背景，讲述追寻自由与希望的故事。'},
 {name:'Sonder', field:'Virtual Human', detail:'重组宗教符号与神话元素，用虚拟人物探索女性力量、未来想象和神性的重构。'},
 {name:'Alp', field:'Interactive Installation', detail:'从山神意象出发，用沉浸式装置探讨神性、自我和身体之间的关系。'},
 {name:'Female Same-Sex Hatred', field:'3D Animation', detail:'探讨女性之间爱恨交织、欣赏与嫉妒并存的复杂情感，以三章 3D 动画呈现其成因与和解的可能。'},
 {name:'Farewell Letter', field:'Unity Interactive Novel', detail:'女孩与承载外婆意识的机器人穿越未来堡垒，在一段旅程中读懂外婆留下的告别信。'},
 {name:'Macau Light Festival', field:'Urban AR', detail:'为澳门光影节制作融入节庆现场的 AR 视觉与动态内容。'},
 {name:'Shanhai Chaochuang', field:'Mobile AR', detail:'为山海潮创的潮玩 UV-R 打造手机 AR 体验：扫描实体手办唤醒角色，或把它召唤到房间里，并收集隐藏的龙年限定款。'},
 {name:'Under the Window', field:'Code Lab', detail:'放学后的荒废教室：一个可以实时互动的像素风场景，放出金鱼、接住纸飞机，唤起教室从前的样子。'},
 {name:'After Nature', field:'VR Game', detail:'以 Sebald 的诗集为文本，在三个 VR 场景中探索人类与非人类生命之间的符号对话与共生。'},
 // Hidden while WOMI is being reworked. Remove the // to show it again.
 // {name:'WOMI', field:'Character & IP', detail:'住在蛋壳里的蜜袋鼯，用壳上的图案表达情绪，慢慢学会接纳自己。'},
];

export const archive = [
 {name:'SIGGRAPH Asia 2026', field:'Poster · Into the Thangka', detail:'《Into the Thangka》入选 SIGGRAPH Asia 2026 海报展。'},
 {name:'World Civilisations Laboratory Consortium', field:'Exhibition · Into the Thangka', detail:'《Into the Thangka》在世界文明实验室联盟年会展出。'},
 {name:'Flowers of Abundance AR', field:'AR · Exhibition', detail:'为数字艺术家 Luobi 的参展作品《丰饶之花》开发 4 款 AR 互动内容。'},
 {name:'Rokid Open Day 2024', field:'AR glasses · Event', detail:'为 Rokid Open Day 2024 制作大空间 AR 时空传送门。'},
 {name:'Tianmuli AR Guide', field:'Mobile AR · Wayfinding', detail:'为杭州天目里设计 AR 导览动画与路线指引内容。'},
 {name:'OMG Heartbeat Park', field:'Mobile AR · Theme park', detail:'为 OMG 心跳乐园制作沉浸式 AR 体验。'},
 {name:'Christmas Portal “Ō”, Melbourne', field:'City AR · Christmas', detail:'以墨尔本 Hosier Lane 涂鸦街为背景的圣诞 AR 传送门。'},
 {name:'ADM Asia Design Management Forum', field:'Visual identity · AR', detail:'亚洲设计管理论坛暨生活创新展的邀请函与整体视觉。'},
 {name:'Qixi Naked-Eye 3D Claw Machine', field:'Naked-eye 3D · Campaign', detail:'七夕限定裸眼 3D 虚拟娃娃机，双城三屏联动。'},
 {name:'Virtual Human #002 Aura', field:'Virtual human · 3D', detail:'虚拟人 002 Aura 的 ID 小卡发布。'},
];

export async function loadPaperArtwork() {
 const loader=new THREE.ImageLoader();
 const entries=await Promise.all(sections.filter(section=>section.artwork).map(async section=>{
  const url=new URL('./assets/paper/'+section.artwork,import.meta.url);
  let image=section.animated?await loadAnimatedPaper(url.href):await loader.loadAsync(url.href);
  if(section.style==='receipt')image=receiptArtwork(image);
  if(section.style==='about-pair'){
   const back=await loader.loadAsync(new URL('./assets/paper/'+section.backArtwork,import.meta.url).href);
   return [section.id,{front:image,back:cutoutArtwork(back)}];
  }
  if(section.id==='archive')image.metalReference=await loader.loadAsync(new URL('./assets/paper/archive-metal-reference.webp',import.meta.url).href);
  return [section.id,image];
 }));
 const artwork=Object.fromEntries(entries);
 artwork.backing=await loader.loadAsync(new URL('./assets/paper/backing-patina.webp',import.meta.url).href);
 return artwork;
}

function cutoutArtwork(image) {
 const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
 const pixels=ctx.getImageData(0,0,c.width,c.height);removeReceiptMatte(pixels.data,c.width,c.height);ctx.putImageData(pixels,0,0);
 c.naturalWidth=c.width;c.naturalHeight=c.height;return c;
}

function print(config) {
 const canvas=document.createElement('canvas');
 canvas.width=Math.round(config.width*440);
 canvas.height=Math.round(config.height*440);
 const ctx=canvas.getContext('2d');
 ctx.scale(440,440);
 const {width:w,height:h}=config;
 ctx.fillStyle=config.paper;
 ctx.fillRect(0,0,w,h);
 let seed=1061;
 const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 for(let i=0;i<w*h*9300;i++){
  ctx.fillStyle=i%3?'#59432414':'#ffffff42';
  ctx.fillRect(random()*w,random()*h,.001+random()*.005,.001+random()*.003);
 }
 const rule=(x,y,to,color)=>{
  ctx.strokeStyle=color;
  ctx.lineWidth=.003;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(to,y);ctx.stroke();
 };
  ctx.strokeStyle='#a36b3777';
  ctx.lineWidth=.013;
  for(let radius=.09;radius<.57;radius+=.066){
   ctx.beginPath();
   ctx.ellipse(w*.53,h*.78,radius,radius*.54,-.22,0,Math.PI*2);
   ctx.stroke();
  }
  rule(.06,.085,w-.06,'#6d492a');
  rule(.06,h-.077,w-.06,'#6d492a');
 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.anisotropy=4;
 return texture;
}

function createSheet(rig, config, artwork) {
 const nx=config.relief?96:24, ny=config.relief?132:58;
 const aspect=artwork?artwork.naturalWidth/artwork.naturalHeight:null;
 const naturalW=config.width??config.height*aspect;
 const naturalH=config.height??naturalW/aspect;
 const fit=config.maxHeight?Math.min(1,config.maxHeight/naturalH):1;
 const w=naturalW*fit,h=naturalH*fit;
 const base=[], uv=[], indices=[];
 for(let row=0;row<=ny;row++){
  const t=row/ny;
  for(let col=0;col<=nx;col++){
   const u=col/nx;
   const roundEnd=Math.max(0,t-.94)/.06;
   const edge=artwork?0:roundEnd*.012;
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

 const map=artwork?new THREE.Texture(artwork):print(config);
 if(artwork){
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  map.needsUpdate=true;
 }
 const material=paperMaterial(config,map);
 const mesh=new THREE.Mesh(geometry,material);
 const restAngle=config.angle??0;
 mesh.name=config.id;
 mesh.position.set(config.x,config.top,config.depth);
 mesh.rotation.z=restAngle;
 mesh.castShadow=!config.translucent;
 mesh.receiveShadow=true;
 mesh.renderOrder=config.translucent?3:0;
 rig.add(mesh);
 let backMap=null, mask=null;
 if(config.cutout){
  const back=document.createElement('canvas');
  back.width=512;back.height=Math.round(back.width/aspect);
  const ctx=back.getContext('2d');
  ctx.drawImage(artwork,0,0,back.width,back.height);
  mask=ctx.getImageData(0,0,back.width,back.height);
  ctx.globalCompositeOperation='source-in';
  ctx.fillStyle='#ffffff';
  ctx.fillRect(0,0,back.width,back.height);
  backMap=new THREE.CanvasTexture(back);
  backMap.colorSpace=THREE.SRGBColorSpace;
  mesh.customDepthMaterial=new THREE.MeshDepthMaterial({
   depthPacking:THREE.RGBADepthPacking,map,alphaTest:material.alphaTest,
  });
 }
 const reverse=new THREE.Mesh(geometry,reverseMaterial(config,backMap));
 reverse.renderOrder=mesh.renderOrder;reverse.receiveShadow=true;mesh.add(reverse);
 const sheet={...config,width:w,height:h,mesh,mask,restAngle,base:new Float32Array(base),nx,ny,origin:mesh.position.clone(),corner:1,progress:0,hover:0};
 if(config.relief){const relief=raisedGrid(artwork,nx,ny);sheet.vertexHeights=relief.vertexHeights;material.normalMap=relief.normalMap;material.normalScale.set(.48,.48);material.needsUpdate=true;}
 deformSheet(sheet,0);
 if(config.relief)mountPaperThickness(sheet,reverse,.014);
 return sheet;
}

export function hasPaperAt(sheet,uv,object) {
 if(sheet.containsHit)return sheet.containsHit(uv,object);
 if(sheet.contains)return sheet.contains(uv);
 if(!sheet.mask)return true;
 const {width,height,data}=sheet.mask;
 const x=Math.min(width-1,Math.max(0,Math.floor(uv.x*width)));
 const y=Math.min(height-1,Math.max(0,Math.floor((1-uv.y)*height)));
 return data[(y*width+x)*4+3]>=Math.ceil(sheet.mesh.material.alphaTest*255);
}

export function deformSheet(sheet,progress,curl=0){
 const {geometry}=sheet.mesh;
 const positions=geometry.attributes.position;
 writePaperShape(positions.array,sheet.base,sheet.nx,sheet.ny,sheet.height,progress,curl,sheet.corner);
 positions.needsUpdate=true;
 geometry.computeVertexNormals();
 if(sheet.vertexHeights){
  const normal=geometry.attributes.normal.array;
  for(let i=0;i<sheet.vertexHeights.length;i++)for(let k=0;k<3;k++)positions.array[i*3+k]+=normal[i*3+k]*sheet.vertexHeights[i];
  geometry.computeVertexNormals();
 }
 geometry.computeBoundingSphere();
 sheet.syncThickness?.();
 sheet.progress=progress;
 sheet.curl=curl;
}

function mountBackingBoard(rig,artwork) {rig.add(oilFilmPanel(artwork));}

export function buildCalendar(rig, artwork) {
 mountBackingBoard(rig,artwork.backing);
 return sections.map(config=>config.id==='archive'?createArchivePlaque(rig,config,artwork[config.id]):config.id==='about'?createAboutLayers(rig,config,artwork.about,createSheet,deformSheet):createSheet(rig,config,artwork[config.id]));
}
