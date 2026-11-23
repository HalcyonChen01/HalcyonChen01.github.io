import * as THREE from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.module.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';
import {archive, buildCalendar, deformSheet, projects, sections} from './calendar-pages.js';

const $ = selector => document.querySelector(selector);
const stage = $('#stage');
const dialog = $('#info');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const defaultYaw = THREE.MathUtils.degToRad(28);
const yawLimits = [THREE.MathUtils.degToRad(-43), THREE.MathUtils.degToRad(48)];
const email = 'PeiyuHalcyonChen@outlook.com';
const panels = {
 about: '<h2>Info · Peiyu Chen</h2><p>我是陈沛妤，专注三维视觉、动效和 AR / XR 体验。我的工作涵盖三维场景、灯光、动画与实时交互。</p><p>数字媒体背景，曾参与威尼斯双年展 AR 装置、Rokid AR 熊猫馆和 Vision Pro 空间体验。</p>',
 works: collection('Project', projects),
 contact: `<h2>Contact</h2><p>欢迎联系三维视觉、动效或 AR / XR 的工作与合作。</p><p><a href="mailto:${email}">${email}</a></p><button class="copy-email" type="button">复制邮箱</button><span class="copy-status" role="status"></span>`,
 archive: collection('Archive', archive),
};

let renderer, scene, camera, model, calendarRig, calendarScene, calendarCamera;
let pages = [], selected = 'works', removed = [], tween = null, drag = null, hovered = null;
let targetYaw = defaultYaw, targetPitch = 0, previousTime = 0;
let ready = false, compact = false;

function collection(title, items) {
 return `<h2>${title}</h2><div class="work-list">${items.map(item =>
  `<article><h3>${item.name}</h3><p>${item.detail}</p><span class="tag">${item.field}</span></article>`
 ).join('')}</div>`;
}

function openPanel(name) {
 selectPaper(name);
 $('#panel-body').innerHTML = panels[name];
 dialog.showModal();
 const copy = $('.copy-email');
 if(copy)copy.onclick = async () => {
  try {
   await navigator.clipboard.writeText(email);
   $('.copy-status').textContent = '已复制';
  } catch {
   $('.copy-status').textContent = '请选中并复制上方邮箱';
  }
 };
}

document.querySelectorAll('[data-panel]').forEach(button =>
 button.addEventListener('click', () => openPanel(button.dataset.panel)));
$('.close').onclick = () => dialog.close();
dialog.addEventListener('click', event => {
 if(event.target !== dialog)return;
 const rect = dialog.getBoundingClientRect();
 if(event.clientX < rect.left || event.clientX > rect.right ||
    event.clientY < rect.top || event.clientY > rect.bottom)dialog.close();
});

async function boot(){try{
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 stage.appendChild(renderer.domElement);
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
 calendarRig=new THREE.Group();
 calendarRig.name='portfolio-calendar';
 calendarRig.rotation.y=defaultYaw;
 calendarScene.add(calendarRig);
 renderer.autoClear=false;
 const oldCalendarParts=model.children.filter(o=>o.name==='扫描'||/^夹子|^huan/.test(o.name)||o.name==='calender'||o.name==='细分曲面1_1');
 oldCalendarParts.forEach(part=>{part.visible=false;});
 pages=buildCalendar(calendarRig);
 // Small printed inserts dress the original blank hanging props.
 for(const [px,py,rz,words,bg] of [[-2.91,.83,-.12,['PEIYU','ARCHIVE','2026'],'#a2ac8a'],[2.67,.88,.4,['IDEAS','IN MOTION','KEEP CREATING'],'#c6a9b8']]){
  const c=document.createElement('canvas');c.width=384;c.height=512;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,384,512);ctx.fillStyle='#343b32';ctx.fillRect(22,30,340,160);ctx.fillStyle='#eee7d7';ctx.font='36px Georgia';ctx.fillText(words[0],42,99);ctx.font='25px Arial';ctx.fillText(words[1],42,150);ctx.fillStyle='#343b32';ctx.font='21px Arial';ctx.fillText(words[2],30,271);for(let i=0;i<42;i++)ctx.fillRect(30+i*7,330,2+(i%3),80);ctx.font='18px Georgia';ctx.fillText('A little collection.',30,468);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const label=new THREE.Mesh(new THREE.PlaneGeometry(.53,.72),new THREE.MeshStandardMaterial({map:tex,roughness:.8,side:THREE.DoubleSide}));label.position.set(px,py,.43);label.rotation.z=rz;label.castShadow=true;scene.add(label);
 }
 ready=true;
 $('#loading').remove();
 sync();
 resize();
 const canvas=renderer.domElement;
 canvas.tabIndex=0;
 canvas.setAttribute('aria-label','三维作品集日历。拖动或用方向键旋转视角，Home 恢复视角。');
 canvas.addEventListener('pointerdown',down);
 canvas.addEventListener('pointermove',move);
 canvas.addEventListener('pointerup',up);
 canvas.addEventListener('pointercancel',cancel);
 canvas.addEventListener('lostpointercapture',cancel);
 canvas.addEventListener('pointerleave',()=>{
  hovered=null;
  if(!drag)canvas.style.cursor='grab';
 });
 canvas.addEventListener('keydown',keys);
 new ResizeObserver(resize).observe(stage);
 renderer.setAnimationLoop(tick);
}catch(error){
 console.error(error);
 $('#loading')?.remove();
 $('#error').hidden=false;
}}

function resize() {
 if(!renderer || !calendarCamera)return;
 const w=stage.clientWidth, h=stage.clientHeight;
 const aspect=w/Math.max(1,h);
 compact=innerWidth<650;
 const propView=compact?5.1:4.15;
 camera.left=-propView*aspect/2;
 camera.right=propView*aspect/2;
 camera.top=propView/2;
 camera.bottom=-propView/2;
 camera.updateProjectionMatrix();

 const view=compact?Math.max(4.8,6.1/aspect):Math.max(4.2,4.75/aspect);
 calendarCamera.aspect=aspect;
 calendarCamera.fov=THREE.MathUtils.radToDeg(2*Math.atan(view/12));
 calendarCamera.position.set(compact?.24:.04,compact?.33:.46,6);
 calendarCamera.lookAt(calendarCamera.position.x,calendarCamera.position.y-.07,0);
 calendarCamera.updateProjectionMatrix();
 renderer.setSize(w,h);
}

function selectPaper(id) {
 selected=id;
 $('#paper-select').value=id;
 sync();
}

function currentPaper() {
 return pages.find(p=>p.id===selected && p.mesh.visible);
}

function sync() {
 const available=ready && !tween && !!currentPaper();
 $('#flip').disabled=!available;
 $('#tear').disabled=!available;
 $('#previous').disabled=!ready || !removed.length || !!tween;
 $('#reset').disabled=!ready;
 $('#paper-select').disabled=!ready;
 $('#paper-select').value=selected;
}

function animate(p, to, type, finish=()=>{}) {
 hovered=null;
 p.hover=0;
 tween={p,from:p.progress,to,type,finish,start:performance.now(),duration:reducedMotion.matches?1:type==='tear'?870:1250};
 sync();
}

function turn(type, p=currentPaper()) {
 if(!ready || tween || !p?.mesh.visible)return;
 animate(p,1,type,()=>{
  p.mesh.visible=false;
  removed.push(p);
  const next=pages.find(sheet=>sheet.mesh.visible);
  if(next)selectPaper(next.id);
 });
}

function restoreSheet(p) {
 p.mesh.visible=true;
 p.mesh.position.copy(p.origin);
 p.mesh.rotation.set(0,0,0);
 p.hover=0;
 deformSheet(p,0);
}

function reset() {
 if(!ready)return;
 if(drag && renderer.domElement.hasPointerCapture(drag.pointerId))
  renderer.domElement.releasePointerCapture(drag.pointerId);
 tween=drag=hovered=null;
 removed=[];
 pages.forEach(restoreSheet);
 targetYaw=defaultYaw;
 targetPitch=0;
 renderer.domElement.style.cursor='grab';
 selectPaper('works');
}

$('#paper-select').onchange=e=>selectPaper(e.target.value);
$('#flip').onclick=()=>turn('flip');
$('#tear').onclick=()=>turn('tear');
$('#reset').onclick=reset;
$('#previous').onclick=()=>{
 if(tween || !removed.length)return;
 const p=removed.pop();
 restoreSheet(p);
 selectPaper(p.id);
 deformSheet(p,.88);
 animate(p,0,'flip');
};
$('#open-paper').onclick=()=>openPanel(selected);

function hit(event) {
 const rect=renderer.domElement.getBoundingClientRect();
 pointer.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
 raycaster.setFromCamera(pointer,calendarCamera);
 const visible=pages.filter(p=>p.mesh.visible && p!==tween?.p);
 const contact=raycaster.intersectObjects(visible.map(p=>p.mesh),true)[0];
 if(!contact)return null;
 const p=visible.find(p=>p.mesh===contact.object || p.mesh===contact.object.parent);
 return {p, corner:contact.uv?.x<.5?-1:1};
}

function down(event) {
 if(!ready || event.button!==0 || drag)return;
 const contact=hit(event);
 hovered=null;
 drag={
  pointerId:event.pointerId,x:event.clientX,y:event.clientY,dy:0,
  page:contact?.p,corner:contact?.corner,mode:null,
  yaw:targetYaw,pitch:targetPitch,
 };
 renderer.domElement.setPointerCapture(event.pointerId);
 renderer.domElement.style.cursor='grabbing';
}

function move(event) {
 if(!ready)return;
 const canvas=renderer.domElement;
 if(!drag){
  hovered=event.pointerType==='mouse'?hit(event)?.p:null;
  canvas.style.cursor=hovered?'pointer':'grab';
  return;
 }
 if(drag.pointerId!==event.pointerId)return;
 const dx=event.clientX-drag.x, dy=event.clientY-drag.y;
 drag.dy=dy;
 if(!drag.mode && Math.hypot(dx,dy)>8){
  drag.mode=drag.page && !tween && !event.shiftKey && Math.abs(dy)>Math.abs(dx)*1.12?'paper':'view';
  if(drag.mode==='paper'){
   selectPaper(drag.page.id);
   drag.page.corner=drag.corner;
   drag.page.hover=0;
   drag.page.mesh.rotation.set(0,0,0);
  }
 }
 if(drag.mode==='view'){
  targetYaw=THREE.MathUtils.clamp(drag.yaw+dx*.006,...yawLimits);
  targetPitch=THREE.MathUtils.clamp(drag.pitch+dy*.004,-.27,.27);
 }else if(drag.mode==='paper'){
  const p=drag.page;
  if(dy<0)deformSheet(p,Math.min(.85,-dy/(stage.clientHeight*.44)));
  else deformSheet(p,0,Math.min(.8,dy/115));
 }
}

function up(event) {
 if(!drag || drag.pointerId!==event.pointerId)return;
 const {page,mode,dy,corner}=drag;
 drag=null;
 renderer.domElement.style.cursor='grab';
 if(!mode && page){
  page.corner=corner;
  openPanel(page.id);
 }else if(mode==='paper'){
  if(dy>55)turn('tear',page);
  else if(page.progress>.16)turn('flip',page);
  else animate(page,0,'flip');
 }else if(mode==='view' && event.pointerType==='mouse'){
  hovered=hit(event)?.p;
  if(hovered)renderer.domElement.style.cursor='pointer';
 }
}

function cancel(event) {
 if(!drag || drag.pointerId!==event.pointerId)return;
 const {page,mode}=drag;
 drag=null;
 renderer.domElement.style.cursor='grab';
 if(mode==='paper')animate(page,0,'flip');
}

function keys(event) {
 const angles={
  ArrowLeft:[-.11,0],ArrowRight:[.11,0],
  ArrowUp:[0,-.08],ArrowDown:[0,.08],
 };
 const angle=angles[event.key];
 if(!angle && event.key!=='Home')return;
 event.preventDefault();
 targetYaw=angle?THREE.MathUtils.clamp(targetYaw+angle[0],...yawLimits):defaultYaw;
 targetPitch=angle?THREE.MathUtils.clamp(targetPitch+angle[1],-.27,.27):0;
}

function tick(now) {
 const dt=Math.min(.05,(now-(previousTime||now))/1000);
 previousTime=now;
 const damping=reducedMotion.matches?1:1-Math.exp(-13*dt);
 calendarRig.rotation.y+=(targetYaw-calendarRig.rotation.y)*damping;
 calendarRig.rotation.x+=(targetPitch-calendarRig.rotation.x)*damping;
 if(compact){
  calendarCamera.position.x=.24-calendarRig.rotation.y*.28;
  calendarCamera.lookAt(calendarCamera.position.x,calendarCamera.position.y-.07,0);
  calendarCamera.updateMatrixWorld();
 }
 for(const p of pages){
  if(!p.mesh.visible || tween?.p===p || (drag?.mode==='paper' && drag.page===p))continue;
  const target=hovered===p && !drag && !dialog.open && !reducedMotion.matches?1:0;
  if(p.hover===target)continue;
  p.hover+= (target-p.hover)*damping;
  if(Math.abs(target-p.hover)<.001)p.hover=target;
  p.mesh.rotation.z=p.sway*p.hover;
  deformSheet(p,0,p.bend*p.hover);
 }
 if(tween){
  const a=tween, p=a.p;
  const t=Math.min(1,(now-a.start)/a.duration);
  const eased=t*t*(3-2*t);
  p.mesh.rotation.z*=1-damping;
  if(a.type==='tear'){
   deformSheet(p,.08*Math.sin(eased*Math.PI),.45+eased*.35);
   p.mesh.position.y=p.origin.y-eased*5;
   p.mesh.position.x=p.origin.x+eased*.6;
   p.mesh.position.z=p.origin.z+Math.sin(eased*Math.PI)*.45;
   p.mesh.rotation.z=-eased*.40;
   p.mesh.rotation.x=eased*.32;
  }else{
   deformSheet(p,a.from+(a.to-a.from)*eased);
  }
  if(t===1){
   tween=null;
   if(a.to===0)restoreSheet(p);
   a.finish();
   sync();
  }
 }
 renderer.clear();
 renderer.render(scene,camera);
 renderer.clearDepth();
 renderer.render(calendarScene,calendarCamera);
}
boot();
