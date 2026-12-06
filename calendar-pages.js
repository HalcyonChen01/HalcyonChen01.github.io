import * as THREE from 'three';
import {writePaperShape} from './paper-motion.js';
import {loadAnimatedPaper} from './animated-paper.js';
import {paperMaterial,reverseMaterial} from './surface-materials.js';
import {createArchivePlaque} from './archive-plaque.js';
import {receiptArtwork,removeReceiptMatte} from './receipt-artwork.js';
import {createAboutLayers} from './about-layers.js';
import {raisedGrid,mountPaperThickness} from './material-relief.js';

export const sections = [
 {id:'about', x:-.82, top:1.46, height:1.33, depth:.185, back:0xe3d7be, bend:.95, sway:.025, artwork:'about-metal.png',backArtwork:'about-paper.png',cutout:true,style:'about-pair'},
 {id:'works-index', label:'Interactive Experience', x:.73, top:1.43, width:1.87, depth:.101, back:0xd2ced0, bend:.84, sway:.015, artwork:'interactive-experience.webp',relief:true},
 {id:'works-final', label:'3D / Motion', x:.73, top:1.43, width:2.10, depth:.025, back:0xd4e1eb, bend:.84, sway:.015, artwork:'project-final.gif', animated:true},
 {id:'contact', x:-.97, top:.18, width:.83, depth:.11, back:0xe2d6c0, bend:1.55, sway:-.05, artwork:'contact-silver.webp',style:'source-paper'},
 {id:'works', label:'Projects', x:1.87, top:1.40, width:.50, depth:.075, back:0xd7c5a8, bend:1.45, sway:.095, artwork:'projects-receipt.png',cutout:true,style:'receipt'},
 {id:'archive', label:'Archive', x:.00, top:1.57, width:.88, depth:.36, back:0xe5eaec, angle:.16, bend:.18, sway:.012, artwork:'archive-calendar.webp', cutout:true},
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
  let image=section.animated?await loadAnimatedPaper(url.href):await loader.loadAsync(url.href);
  if(section.style==='receipt')image=receiptArtwork(image);
  if(section.style==='about-pair'){
   const back=await loader.loadAsync(new URL('./assets/paper/'+section.backArtwork,import.meta.url).href);
   return [section.id,{front:image,back:cutoutArtwork(back)}];
  }
  return [section.id,image];
 }));
 return Object.fromEntries(entries);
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
 const w=config.width??config.height*aspect;
 const h=config.height??w/aspect;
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

function mountBackingBoard(rig) {
 const grain=document.createElement('canvas');
 grain.width=512;
 grain.height=512;
 const ctx=grain.getContext('2d');
 ctx.fillStyle='#9b9b9b';
 ctx.fillRect(0,0,grain.width,grain.height);
 let seed=2819;
 const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 for(let i=0;i<16000;i++){
  ctx.fillStyle=i%2?'#e8e8e875':'#56565666';
  ctx.fillRect(random()*512,random()*512,.6+random()*3.0,.45+random());
 }
 const bumpMap=new THREE.CanvasTexture(grain);
 bumpMap.anisotropy=4;
 const face=new THREE.MeshStandardMaterial({color:0xb9b6aa,roughness:.94,bumpMap,bumpScale:.006});
 const edge=new THREE.MeshStandardMaterial({color:0x959184,roughness:.90});
 const board=new THREE.Mesh(new THREE.BoxGeometry(3.24,3.04,.040),[edge,edge,edge,edge,face,face]);
 board.name='calendar-backing-board';
 board.position.set(.065,-.048,-.100);
 board.castShadow=true;
 board.receiveShadow=true;
 rig.add(board);
}

export function buildCalendar(rig, artwork) {
 mountBackingBoard(rig);
 return sections.map(config=>config.id==='archive'?createArchivePlaque(rig,config,artwork[config.id]):config.id==='about'?createAboutLayers(rig,config,artwork.about,createSheet,deformSheet):createSheet(rig,config,artwork[config.id]));
}
