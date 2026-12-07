import * as THREE from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {mountLandscape,paperWind} from './landscape.js';
import {archive, buildCalendar, deformSheet, hasPaperAt, loadPaperArtwork, projects} from './calendar-pages.js';
import {mountCalendarHardware, mountStarGarland} from './calendar-hardware.js';
import {mountProjectKeychain} from './project-keychain.js';
import {createKeychainPage, syncKeychainVisibility} from './keychain-page.js';
import {updateAnimatedPaper} from './animated-paper.js';
import {centerCalendar} from './calendar-layout.js';
import {createPortfolioReader} from './portfolio-reader.js';
import {aboutContent} from './about-content.js';

const $ = selector => document.querySelector(selector);
const stage = $('#stage');
const dialog = $('#info');
const resetButton = $('#reset-calendar');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const defaultYaw = THREE.MathUtils.degToRad(15);
const yawParallax = THREE.MathUtils.degToRad(3);
const pitchParallax = THREE.MathUtils.degToRad(1.5);
const email = 'PeiyuHalcyonChen@outlook.com';
const panels = {
 about: aboutContent,
 works: collection('Project', projects),
 contact: `<h2>Contact</h2><p>欢迎联系三维视觉、动效或 AR / XR 的工作与合作。</p><p><a href="mailto:${email}">${email}</a></p><button class="copy-email" type="button">复制邮箱</button><span class="copy-status" role="status"></span>`,
 archive: collection('Archive', archive),
};

const reader=createPortfolioReader({dialog,host:$('#panel-body'),panels,projects,archive,onContact:()=>openPanel('contact'),paperSource:key=>paperTransitionSource(key)});
const captionTitle=$('#scene-title'),captionField=$('#scene-field');
const captions={about:['About Me','Interdisciplinary designer'],works:['Projects','A selection of work'],'works-index':['Interactive Experience','Real-time worlds & spatial interaction'],'works-final':['3D / Motion','Characters, images & moving worlds'],contact:['Contact','Let’s make something together'],archive:['Archive','Past explorations'],'project-keychain':['Augmented Reality','Spatial experiences & digital objects']};
let captionId=null;
function updateCaption(page){
 const id=page?.id??null;if(id===captionId)return;captionId=id;
 const [title,field]=captions[id]??['Personal archive.','3D · Motion · Interactive experiences'];
 captionTitle.textContent=title;captionField.textContent=field;
}

let renderer, calendarRig, calendarScene, calendarCamera, starGarland, projectKeychain;
let keychainPage,landscape,archivePlaque;
let pages = [], selected = 'project-keychain', tween = null, drag = null, hovered = null;
let targetYaw = defaultYaw, targetPitch = 0, previousTime = 0;
let ready = false;

function collection(title, items) {
 return `<h2>${title}</h2><div class="work-list">${items.map(item =>
  `<article><h3>${item.name}</h3><p>${item.detail}</p><span class="tag">${item.field}</span></article>`
 ).join('')}</div>`;
}

function paperTransitionSource(key) {
 const id=key==='works'?'works':key;
 const page=pages.find(p=>p.id===id);
 if(!ready||!page||!renderer)return null;
 const image=page.preview||page.layers?.[0]?.mesh.material.map?.image||page.mesh.material.map?.image;
 const src=typeof image==='string'?image:image?.toDataURL?.()||image?.currentSrc||image?.src;
 if(!src)return null;
 calendarScene.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(page.mesh),canvas=renderer.domElement.getBoundingClientRect();
 const points=[];
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
  const p=new THREE.Vector3(x,y,z).project(calendarCamera);points.push({x:canvas.left+(p.x+1)*canvas.width/2,y:canvas.top+(1-p.y)*canvas.height/2});
 }
 const left=Math.min(...points.map(p=>p.x)),top=Math.min(...points.map(p=>p.y));
 return {src,rect:{left,top,width:Math.max(...points.map(p=>p.x))-left,height:Math.max(...points.map(p=>p.y))-top}};
}

function openPanel(name,category='all') {
 selected=name;
 if(name==='works'||name==='archive')reader.collection(name,category);
 else reader.info(name);
}

function openPaper(page) {
 if(page===keychainPage){openPanel('works','ar');selected=page.id;return;}
 if(page.id==='works-index'){openPanel('works','interactive');selected=page.id;return;}
 if(page.id==='works-final'){openPanel('works','motion');selected=page.id;return;}
 if(panels[page.id]){
  openPanel(page.id);
  return;
 }

 selected=page.id;
 const title=document.createElement('h2');
 title.textContent=page.label;
 const preview=document.createElement('img');
 preview.className='paper-preview';
 preview.alt=page.label;
 preview.src=page.artwork
  ? new URL('./assets/paper/'+page.artwork,import.meta.url).href
  : page.mesh.material.map.image.toDataURL();
 $('#panel-body').replaceChildren(title,preview);
 dialog.showModal();
}

document.querySelectorAll('[data-panel]').forEach(button =>
 button.addEventListener('click', event => {if(event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();openPanel(button.dataset.panel);}));
document.querySelectorAll('[data-sheet]').forEach(link=>{
 link.addEventListener('click',event=>{
  if(event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  if(!ready){event.preventDefault();openPanel('works');return;}
  const page=pages.find(item=>item.id===link.dataset.sheet);
  if(!page)return;
  const capturedPointer=drag?.pointerId??projectKeychain.pointerId;
  if(capturedPointer!==null && capturedPointer!==undefined && renderer.domElement.hasPointerCapture(capturedPointer))renderer.domElement.releasePointerCapture(capturedPointer);
  if(tween){restoreSheet(tween.p);tween=null;}
  if(drag){restoreSheet(drag.page);drag=null;}
  projectKeychain.end();
  restoreSheet(page);
  page.focusPulse=1;
  selected=page.id;
  hovered=null;
  renderer.domElement.focus({preventScroll:true});
  openPanel('works');
 });
});

resetButton.addEventListener('click',reset);
dialog.addEventListener('click', event => {
 if(event.target !== dialog)return;
 const rect = dialog.getBoundingClientRect();
 if(event.clientX < rect.left || event.clientX > rect.right ||
    event.clientY < rect.top || event.clientY > rect.bottom)dialog.close();
});

async function boot(){try{
 const [artwork,hardware]=await Promise.all([
  loadPaperArtwork(),
  new GLTFLoader().loadAsync(new URL('./assets/calendar-hardware.glb',import.meta.url).href),
 ]);
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.94;
 stage.appendChild(renderer.domElement);
 calendarScene=new THREE.Scene();
 landscape=await mountLandscape(calendarScene,renderer);

 calendarScene.add(new THREE.HemisphereLight(0xecf2ff,0x77805c,.85));
 const key=new THREE.DirectionalLight(0xfff7e7,1.65);
 key.position.set(-3,6,8);
 key.castShadow=true;
 key.shadow.mapSize.set(2048,2048);
 key.shadow.camera.left=-6;
 key.shadow.camera.right=6;
 key.shadow.camera.top=6;
 key.shadow.camera.bottom=-5;
 key.shadow.normalBias=.012;
 key.shadow.bias=-.0001;
 key.shadow.radius=5;
 calendarScene.add(key);
 const fill=new THREE.DirectionalLight(0xc4daff,.52);
 fill.position.set(5,1,3);
 calendarScene.add(fill);
 const studioFloor=new THREE.Mesh(
  new THREE.PlaneGeometry(80,80),
  new THREE.ShadowMaterial({color:0x3b4930,opacity:.12,depthWrite:false})
 );
 studioFloor.rotation.x=-Math.PI/2;
 studioFloor.position.y=-2.14;
 studioFloor.receiveShadow=true;
 studioFloor.renderOrder=-1;
 calendarScene.add(studioFloor);
 calendarCamera=new THREE.PerspectiveCamera(38,1,.1,50);
 calendarRig=new THREE.Group();
 calendarRig.name='portfolio-calendar';
 calendarRig.rotation.y=defaultYaw;
 calendarScene.add(calendarRig);
 pages=buildCalendar(calendarRig,artwork);
 archivePlaque=pages.find(page=>page.id==='archive');
 mountCalendarHardware(calendarRig,hardware.scene,calendarScene.environment,pages);
 starGarland=mountStarGarland(calendarRig);
 projectKeychain=await mountProjectKeychain(calendarRig);
 keychainPage=createKeychainPage(projectKeychain);
 pages.splice(pages.findIndex(page=>page.id==='works-index'),0,keychainPage);
 syncKeychainVisibility(keychainPage);
 ready=true;
 document.querySelector('.frame').classList.add('scene-ready');
 $('#loading').remove();
 resize();
 const canvas=renderer.domElement;
 canvas.tabIndex=0;
 canvas.setAttribute('aria-label','三维作品集日历。向上拖动翻页，向下拖动撕页。也可用上下方向键操作，按 Home 恢复纸页。Project 钥匙扣与 Archive 亚克力牌可横向拖动并碰撞摆动。');
 canvas.addEventListener('pointerdown',down);
 canvas.addEventListener('pointermove',move);
 canvas.addEventListener('pointerup',up);
 canvas.addEventListener('pointercancel',cancel);
 canvas.addEventListener('lostpointercapture',cancel);
 canvas.addEventListener('pointerleave',()=>{
  hovered=null;updateCaption(null);
  if(!drag){
   targetYaw=defaultYaw;
   targetPitch=0;
   canvas.style.cursor='';
  }
 });
 canvas.addEventListener('keydown',keys);
 new ResizeObserver(resize).observe(stage);
 renderer.setAnimationLoop(tick);
 resetButton.disabled=false;


}catch(error){
 console.error(error);
 $('#loading')?.remove();
 $('#error').hidden=false;
}}

function resize() {
 if(!renderer || !calendarCamera)return;
 const w=stage.clientWidth, h=stage.clientHeight;
 const aspect=w/Math.max(1,h);
 // The broad view fills the height; narrower screens fit the full paper width.
 const view=Math.max(4.55,4.45/aspect);
 const distance=7;
 calendarCamera.aspect=aspect;
 calendarCamera.fov=THREE.MathUtils.radToDeg(2*Math.atan(view/(2*distance)));
 calendarCamera.position.set(.17,-.038,distance);
 calendarCamera.lookAt(calendarCamera.position.x,calendarCamera.position.y,0);
 calendarCamera.updateMatrixWorld();
 calendarCamera.updateProjectionMatrix();
 centerCalendar(calendarRig,calendarCamera);
 renderer.setSize(w,h);
}

function deformPage(page,progress,curl=0) {
 if(page.deform)page.deform(progress,curl);
 else deformSheet(page,progress,curl);
}

function currentPaper() {
 return pages.find(p=>p.id===selected && p.mesh.visible) ?? pages.find(p=>p.mesh.visible);
}

function animate(p, to, type) {
 hovered=null;
 p.hover=0;
 tween={p,from:p.progress,fromCurl:p.curl,to,type,start:performance.now(),duration:reducedMotion.matches?1:type==='tear'?870:1250};
}

function turn(type, p=currentPaper()) {
 if(!ready || tween || !p?.mesh.visible)return;
 animate(p,1,type);
}

function restoreSheet(p) {
 p.mesh.visible=true;
 p.mesh.position.copy(p.origin);
 p.mesh.rotation.set(0,0,p.restAngle);
 p.hover=0;
 p.focusPulse=0;
 (p.mesh.userData.faceMaterial??p.mesh.material)?.emissive?.setRGB(0,0,0);
 p.corner=1;
 p.rigid?.reset();
 p.gather?.();
 deformPage(p,0);
}

function reset() {
 if(!ready)return;
 const pointerId=drag?.pointerId??projectKeychain.pointerId;
 tween=drag=hovered=null;
 if(pointerId!==undefined && renderer.domElement.hasPointerCapture(pointerId))
  renderer.domElement.releasePointerCapture(pointerId);
 pages.forEach(restoreSheet);
 projectKeychain.reset();
 syncKeychainVisibility(keychainPage);
 targetYaw=defaultYaw;
 targetPitch=0;
 renderer.domElement.style.cursor='';
 selected='project-keychain';updateCaption(null);
}

function setPointerRay(event) {
 const rect=renderer.domElement.getBoundingClientRect();
 pointer.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
 raycaster.setFromCamera(pointer,calendarCamera);
}

function hit(event) {
 setPointerRay(event);
 const keyHit=projectKeychain.hit(raycaster);
 let closest=null;
 const visible=pages.filter(page=>page!==keychainPage && page.mesh.visible && page!==tween?.p);
 for(const contact of raycaster.intersectObjects(visible.map(page=>page.mesh),true)){
  const page=visible.find(page=>page.mesh===contact.object || page.mesh===contact.object.parent || contact.object.userData.pageId===page.id);
  const uv=page?.hitUv? page.hitUv(contact.point):contact.uv;
  if(page && uv && hasPaperAt(page,uv,contact.object)){
   closest={p:page,corner:uv.x<.5?-1:1,distance:contact.distance};break;
  }
 }
 if(keyHit && (!closest || keyHit.distance<closest.distance))return {p:keychainPage,corner:1};
 return closest;
}

function down(event) {
 if(!ready || event.button!==0 || drag || tween || projectKeychain.dragging)return;
 const contact=hit(event);
 if(!contact)return;
 if(contact.p===keychainPage)projectKeychain.start(event,raycaster,calendarCamera);
 contact.p.rigid?.start(event,raycaster,calendarCamera);
 contact.p.gather?.();
 hovered=null;
 drag={
  pointerId:event.pointerId,x:event.clientX,y:event.clientY,dy:0,
  page:contact.p,corner:contact.corner,moved:false,lifting:false,
 };
 renderer.domElement.setPointerCapture(event.pointerId);
 renderer.domElement.style.cursor='grabbing';
}

function move(event) {
 if(!ready)return;
 const canvas=renderer.domElement;
 if(drag?.page.rigid?.dragging){
  if(event.pointerId!==drag.pointerId)return;
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(!drag.rigidDrag && Math.abs(dy)>8 && Math.abs(dy)>Math.abs(dx))drag.page.rigid.end(event);
  else {
   if(Math.abs(dx)>8)drag.rigidDrag=true;
   if(drag.rigidDrag){drag.moved=true;setPointerRay(event);drag.page.rigid.move(event,raycaster);}
   return;
  }
 }
 if(projectKeychain.dragging && drag){
  if(event.pointerId!==drag.pointerId)return;
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(!drag.pendantDrag && Math.abs(dy)>8 && Math.abs(dy)>Math.abs(dx)){
   projectKeychain.end(event);
  }else{
   if(Math.abs(dx)>8)drag.pendantDrag=true;
   if(drag.pendantDrag){
    drag.moved=true;
    setPointerRay(event);
    projectKeychain.move(event,raycaster);
   }
   return;
  }
 }
 if(!drag){
  if(tween || event.pointerType!=='mouse' || event.buttons!==0)return;
  hovered=hit(event)?.p;
  updateCaption(hovered);
  targetYaw=defaultYaw+pointer.x*yawParallax;
  targetPitch=-pointer.y*pitchParallax;
  canvas.style.cursor=hovered?'grab':'';
  return;
 }
 if(drag.pointerId!==event.pointerId)return;
 const dx=event.clientX-drag.x, dy=event.clientY-drag.y;
 drag.dy=dy;
 drag.moved ||= Math.hypot(dx,dy)>8;
 const p=drag.page;
 if(!drag.lifting && Math.abs(dy)>8 && Math.abs(dy)>Math.abs(dx)){
  drag.lifting=true;
  selected=p.id;
  p.corner=drag.corner;
  p.hover=0;
  p.mesh.rotation.z=p.restAngle;
 }
 if(drag.lifting){
  if(dy<0)deformPage(p,Math.min(.85,-dy/(stage.clientHeight*.44)));
  else deformPage(p,0,Math.min(.8,dy/115));
 }
}

function up(event) {
 if(drag?.page.rigid?.dragging){
  if(event.pointerId!==drag.pointerId)return;
  const page=drag.page,tapped=!drag.moved;
  page.rigid.end(event);drag=null;renderer.domElement.style.cursor='';
  if(tapped)openPaper(page);
  return;
 }
 if(projectKeychain.dragging){
  if(event.pointerId!==projectKeychain.pointerId)return;
  const tapped=drag && !drag.moved;
  projectKeychain.end(event);drag=null;renderer.domElement.style.cursor='';
  if(tapped)openPaper(keychainPage);
  return;
 }
 if(!drag || drag.pointerId!==event.pointerId)return;
 const {page,moved,lifting,dy,corner}=drag;
 drag=null;
 renderer.domElement.style.cursor='';
 if(!moved){
  page.corner=corner;
  openPaper(page);
 }else if(lifting){
  if(dy>55)turn('tear',page);
  else if(page.progress>.16)turn('flip',page);
  else animate(page,0,'flip');
 }
}

function cancel(event) {
 if(drag?.page.rigid?.dragging){
  if(event.pointerId!==drag.pointerId)return;
  drag.page.rigid.end(event);drag=null;renderer.domElement.style.cursor='';return;
 }
 if(projectKeychain.dragging){
  if(event.pointerId!==projectKeychain.pointerId)return;
  projectKeychain.end(event);drag=null;renderer.domElement.style.cursor='';return;
 }
 if(!drag || drag.pointerId!==event.pointerId)return;
 const {page,lifting}=drag;
 drag=null;
 renderer.domElement.style.cursor='';
 if(lifting)animate(page,0,'flip');
}

function keys(event) {
 if(!['ArrowUp','ArrowDown','Home'].includes(event.key))return;
 event.preventDefault();
 if(event.key==='Home')reset();
 else if(!drag && !projectKeychain.dragging && !event.repeat)turn(event.key==='ArrowUp'?'flip':'tear');
}

function tick(now) {
 const dt=Math.min(.05,(now-(previousTime||now))/1000);
 previousTime=now;
 const damping=reducedMotion.matches?1:1-Math.exp(-13*dt);
 if(!drag && !projectKeychain.dragging && !tween && !dialog.open){
  const yaw=reducedMotion.matches?defaultYaw:targetYaw;
  const pitch=reducedMotion.matches?0:targetPitch;
  calendarRig.rotation.y+=(yaw-calendarRig.rotation.y)*damping;
  calendarRig.rotation.x+=(pitch-calendarRig.rotation.x)*damping;
 }
 const swing=reducedMotion.matches?0:Math.sin(now*.00165)*.018+(defaultYaw-calendarRig.rotation.y)*.4;
 starGarland.rotation.z+=(swing-starGarland.rotation.z)*damping*.45;
 starGarland.updateWind(now,reducedMotion.matches);
 for(const p of pages){
  if(p.focusPulse>0){
   p.focusPulse=Math.max(0,p.focusPulse-dt);
   (p.mesh.userData.faceMaterial??p.mesh.material)?.emissive?.setRGB(.16*p.focusPulse,.07*p.focusPulse,0);
  }
  if(!p.mesh.visible || tween?.p===p || (drag?.lifting && drag.page===p))continue;
  const target=hovered===p && !drag && !dialog.open && !reducedMotion.matches?1:0;
  if(p.hover===target)continue;
  p.hover+= (target-p.hover)*damping;
  if(Math.abs(target-p.hover)<.001)p.hover=target;
  p.mesh.rotation.z=p.restAngle+p.sway*p.hover;
  deformPage(p,0,p.bend*p.hover);
 }
 if(tween){
  const a=tween, p=a.p;
  const t=Math.min(1,(now-a.start)/a.duration);
  const eased=t*t*(3-2*t);
  p.mesh.rotation.z+=(p.restAngle-p.mesh.rotation.z)*damping;
  if(a.type==='tear'){
   deformPage(p,.08*Math.sin(eased*Math.PI),a.fromCurl*(1-eased)+eased*.8);
   p.mesh.position.y=p.origin.y-eased*5;
   p.mesh.position.x=p.origin.x+eased*.6;
   p.mesh.position.z=p.origin.z+Math.sin(eased*Math.PI)*.45;
   p.mesh.rotation.z=p.restAngle-eased*.40;
   p.mesh.rotation.x=eased*.32;
  }else{
   deformPage(p,a.from+(a.to-a.from)*eased,a.fromCurl*(1-eased));
  }
  if(t===1){
   tween=null;
   if(a.to===0)restoreSheet(p);
   else {
    if(p===keychainPage)p.progress=1;
    p.mesh.visible=false;
    if(p===keychainPage)selected='works-index';
   }
  }
 }
 syncKeychainVisibility(keychainPage);
 if(!dialog.open && keychainPage.mesh.visible && tween?.p!==keychainPage && !(drag?.lifting && drag.page===keychainPage))projectKeychain.update(dt,drag?0:keychainPage.hover,reducedMotion.matches);
 if(!dialog.open && archivePlaque.mesh.visible && tween?.p!==archivePlaque && !(drag?.lifting && drag.page===archivePlaque)){
  const keychainContact=keychainPage.mesh.visible && tween?.p!==keychainPage && !(drag?.lifting && drag.page===keychainPage);
  archivePlaque.rigid.update(dt,keychainContact?projectKeychain:null,reducedMotion.matches);
  projectKeychain.sync();
 }
 updateAnimatedPaper(pages,now,reducedMotion.matches);
 // A bounded idle ripple; active curl/flip/drag always has priority.
 for(const p of pages){
  if(!p.deform && p.progress===0 && p.hover===0 && tween?.p!==p && drag?.page!==p)paperWind(p,now,reducedMotion.matches);
 }
 for(const p of pages)if(p.mesh.visible)p.updateLayers?.(dt,drag?.page===p||tween?.p===p||dialog.open,reducedMotion.matches);
 landscape.update(now,dt,pointer,reducedMotion.matches,!!drag||!!tween||dialog.open);
 centerCalendar(calendarRig,calendarCamera);
 renderer.render(calendarScene,calendarCamera);
}
boot();
