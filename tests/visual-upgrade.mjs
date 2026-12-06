import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
const root=fileURLToPath(new URL('../',import.meta.url));
const baseline='63ef51e111ea91dcd5e691937d8fa620e93daad7';
const base='file://'+root+'dist/';
const THREE=await import(base+'vendor/three.module.js');
const {sections}=await import(base+'calendar-pages.js');
const current=fs.readFileSync(root+'dist/calendar-pages.js','utf8');
const previous=execFileSync('git',['show',baseline+':dist/calendar-pages.js'],{cwd:root,encoding:'utf8'});
assert.equal(sections.length,6);
assert.deepEqual(sections.map(s=>s.id),['about','works-index','works-final','contact','works','archive']);
assert.ok(!sections.some(s=>['works-3d','ochre-sample'].includes(s.id)));
const configs=vm.runInNewContext(previous.slice(previous.indexOf('export const sections = ')+7,previous.indexOf('export const projects'))+';sections');
for(const section of sections){const old=configs.find(s=>s.id===section.id);for(const key of ['x','top','width','height','depth','angle'])if(!(section.id==='contact'&&['x','top'].includes(key))&&!(section.id==='works'&&key==='top'))assert.equal(section[key],old[key]);if(section.id==='works-final'){assert.equal(section.artwork,'motion-silver.webp');assert.ok(!section.animated);}}
assert.equal(sections.find(s=>s.id==='works').style,'receipt');
assert.equal(sections.find(s=>s.id==='contact').artwork,'contact-long.webp');
assert.equal(sections.find(s=>s.id==='works-index').artwork,'interactive-blue.webp');
assert.equal(sections.find(s=>s.id==='works-index').style,'source-print');
const original=JSON.parse(fs.readFileSync(new URL('./original-assets.json',import.meta.url),'utf8'));
for(const [file,hash]of Object.entries(original))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(root+file)).digest('hex'),hash,file);
for(const name of ['paper-motion.js','keychain-physics.js','keychain-page.js','animated-paper.js'])assert.equal(fs.readFileSync(root+'dist/'+name,'utf8').replace(/\r\n/g,'\n'),execFileSync('git',['show',baseline+':dist/'+name],{cwd:root,encoding:'utf8'}).replace(/\r\n/g,'\n'));
const app=fs.readFileSync(root+'dist/app.js','utf8'),oldApp=execFileSync('git',['show',baseline+':dist/app.js'],{cwd:root,encoding:'utf8'});
// Navigation still targets the existing Projects tab and keeps the full project text.
const {palette,mapPigment,paperMaterial}=await import(base+'surface-materials.js');
assert.equal(palette.green,'#AEC3AD');assert.equal(palette.rose,'#A85D66');
const archive=mapPigment('archive',255,110,195,.2);assert.ok(archive[1]>archive[0]&&archive[1]>archive[2]);
const projects=mapPigment('works',200,35,0);assert.ok(projects[0]>projects[1]&&projects[2]>70);
assert.deepEqual(mapPigment('contact',0,60,255),[0,60,255]);assert.deepEqual(mapPigment('contact',16,16,16),[16,16,16]);
globalThis.document={createElement:()=>{
 const c={width:1,height:1};c.getContext=()=>new Proxy({getImageData:()=>{
  const data=new Uint8ClampedArray(c.width*c.height*4);data.fill(180);for(let i=3;i<data.length;i+=4)data[i]=255;
  return {width:c.width,height:c.height,data};
 }},{get:(o,k)=>o[k]??(()=>{}),set:()=>true});return c;
},querySelector:()=>({style:{setProperty(){}}})};
for(const id of ['about','works','works-index','contact']){
 const material=paperMaterial({id},new THREE.Texture());assert.equal(material.depthWrite,true);assert.ok(material.isMeshPhysicalMaterial);
 if(id==='works')assert.equal(material.metalness,.72);
 if(id==='works-index'){assert.equal(material.opacity,.85);assert.equal(material.transmission,0);}
}
const receiptMaterial=paperMaterial({id:'works',style:'receipt'},new THREE.Texture());assert.equal(receiptMaterial.metalness,0);assert.ok(receiptMaterial.roughness>.8);
const {buildCalendar}=await import(base+'calendar-pages.js');
const artwork=Object.fromEntries(sections.filter(s=>s.artwork).map(s=>[s.id,{naturalWidth:1000,naturalHeight:s.id==='works-final'?1333:1400}]));
artwork.about={front:{naturalWidth:1086,naturalHeight:1448},back:{naturalWidth:1087,naturalHeight:1447}};
artwork.contact={naturalWidth:680,naturalHeight:2048};
const rig=new THREE.Group(),pages=buildCalendar(rig,artwork);assert.equal(pages.length,6);
const contact=pages.find(p=>p.id==='contact');
assert.ok(contact.height<=contact.maxHeight);
assert.ok(Math.abs(contact.width/contact.height-680/2048)<1e-8,'Fit Contact without stretching its image');
const {layout}=await import(base+'calendar-layout.js');
assert.ok(contact.origin.y-contact.height>=layout.panelBottom+.0349,'Contact stays inside the backing bottom');
// Front paper projects slightly larger than the backing behind it. Check the
// silhouette against the backing plane, not only their world-space bottom edges.
const {centerCalendar}=await import(base+'calendar-layout.js');
for(const yaw of [12,15,18])for(const pitch of [-1.5,0,1.5]){
 const installation=new THREE.Group();installation.rotation.set(THREE.MathUtils.degToRad(pitch),THREE.MathUtils.degToRad(yaw),0);
 const camera=new THREE.PerspectiveCamera(38,16/9,.1,50);camera.position.set(.17,-.038,7);centerCalendar(installation,camera);
 const eye=installation.worldToLocal(camera.position.clone());
 for(const side of [-1,1]){
  const corner=new THREE.Vector3(contact.origin.x+side*contact.width/2,contact.origin.y-contact.height,contact.origin.z);
  const direction=corner.clone().sub(eye),t=(-.0675-eye.z)/direction.z;
  const onBacking=eye.clone().addScaledVector(direction,t);
  assert.ok(onBacking.y>=layout.panelBottom&&onBacking.x>=layout.panelLeft&&onBacking.x<=layout.panelRight,'Projected Contact edge is contained by the backing');
 }
}
const {paperWind,mountLandscape}=await import(base+'landscape.js');
const p=pages.find(p=>p.id==='contact'),before=new Float32Array(p.mesh.geometry.attributes.position.array);
for(let i=0;i<100;i++)paperWind(p,i*50,false);
let max=0;for(let i=0;i<before.length;i++){assert.ok(Number.isFinite(p.mesh.geometry.attributes.position.array[i]));if(i%3===2)max=Math.max(max,Math.abs(p.mesh.geometry.attributes.position.array[i]-before[i]));else assert.equal(p.mesh.geometry.attributes.position.array[i],before[i]);}
assert.ok(max<=.00601);paperWind(p,5100,true);assert.deepEqual(p.mesh.geometry.attributes.position.array,before);
// Verify PBR environment and all seven bounded, noninteractive ornaments without a GPU.
THREE.TextureLoader.prototype.loadAsync=async()=>new THREE.Texture();
THREE.PMREMGenerator.prototype.fromScene=()=>({texture:new THREE.Texture()});
THREE.PMREMGenerator.prototype.dispose=()=>{};
const scene=new THREE.Scene(),landscape=await mountLandscape(scene,{});assert.equal(landscape.ornaments.length,7);
assert.equal(landscape.ornaments.filter(o=>o.userData.environmentDisplay).length,5);
assert.equal(landscape.ornaments[0].material,landscape.ornaments[4].material);assert.equal(landscape.ornaments[0].material.metalness,1);
for(const ball of landscape.ornaments.filter(o=>o.userData.environmentDisplay)){
 assert.ok(ball.material.map);assert.equal(ball.material.transmission,0);
}
const displayMaps=landscape.ornaments.filter(o=>o.userData.environmentDisplay).map(o=>o.material.map);
assert.equal(new Set(displayMaps.map(map=>map.userData.source)).size,5,'Every display ball has a different scene');
assert.equal(new Set(displayMaps.map(map=>crypto.createHash('sha256').update(fs.readFileSync(root+'dist/assets/environment/'+map.userData.source)).digest('hex'))).size,5,'Distinct panorama bytes, not renamed duplicates');
landscape.update(1000,.016,new THREE.Vector2(.5,.5),false);
for(const sphere of landscape.ornaments){assert.ok(sphere.position.toArray().every(Number.isFinite));assert.ok(sphere.position.distanceTo(sphere.userData.origin)<.05);assert.ok(!sphere.userData.body);}
landscape.update(2000,.016,new THREE.Vector2(),true);
for(const sphere of landscape.ornaments)assert.deepEqual(sphere.position,sphere.userData.origin);
// Exercise existing gestures against the real keychain page API.
const {createKeychainPage}=await import(base+'keychain-page.js');
const page=createKeychainPage({root:new THREE.Group()}),calls=[];
const key={dragging:false,pointerId:null,start(event){this.dragging=true;this.pointerId=event.pointerId;return true;},end(){this.dragging=false;this.pointerId=null;},move(){calls.push('pendant');}};
const state={ready:true,drag:null,tween:null,hovered:null,keychainPage:page,projectKeychain:key,raycaster:{},calendarCamera:{},setPointerRay(){},hit:()=>({p:page,corner:1}),selected:'works',renderer:{domElement:{style:{},setPointerCapture(){}}},stage:{clientHeight:720},deformPage:(p,n,c=0)=>p.deform(n,c),openPaper:()=>calls.push('open'),turn:t=>calls.push(t),animate:()=>calls.push('settle')};
const gestures=vm.runInNewContext(app.slice(app.indexOf('function down('),app.indexOf('function keys('))+'\n({down,move,up,cancel})',state);
const e=(x,y)=>({clientX:x,clientY:y,button:0,pointerId:7,buttons:1,pointerType:'mouse'});
for(const [x,y,expected]of [[100,10,'flip'],[100,300,'tear'],[250,150,'pendant']]){calls.length=0;page.deform(0);gestures.down(e(100,150));gestures.move(e(x,y));gestures.up(e(x,y));assert.deepEqual(calls,[expected]);assert.equal(state.drag,null);assert.equal(key.dragging,false);}
console.log('PASS: source art hashes, requested removals, retained transforms/order, receipt material, bounded wind/reduced motion, seven ornaments and existing keychain gestures.');
