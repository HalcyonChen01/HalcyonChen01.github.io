import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
import {plaqueShape,PlaqueDynamics} from '../dist/archive-plaque.js';
import {removeReceiptMatte} from '../dist/receipt-artwork.js';
import {KeychainPhysics} from '../dist/keychain-physics.js';
const fixture=JSON.parse(fs.readFileSync(new URL('./archive-outline.json',import.meta.url),'utf8'));
const bits=Buffer.from(fixture.bits,'base64'),data=new Uint8ClampedArray(fixture.width*fixture.height*4);
for(let i=0;i<fixture.width*fixture.height;i++)data[i*4+3]=(bits[i>>3]>>(i%8))&1?255:0;
const mask={...fixture,data};
const w=.88,h=w*1144/1375,depth=.028,shape=plaqueShape(mask,w,h);
assert.ok(shape.holes.length>=1,'The hanging hole must remain a real opening');
const solid=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:2,bevelSize:.003,bevelThickness:.003});solid.translate(0,0,-depth/2);solid.computeBoundingBox();
assert.ok([...solid.attributes.position.array].every(Number.isFinite));
assert.ok(solid.boundingBox.max.z-solid.boundingBox.min.z>.03);
assert.ok(solid.attributes.position.count/3<50000);
// A ray through the original hanging hole must pass through the entire solid.
const hole=shape.holes[0].getPoints(),center=hole.reduce((s,p)=>s.add(p),new THREE.Vector2()).divideScalar(hole.length);
const body=new THREE.Mesh(solid,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));body.updateMatrixWorld(true);
assert.equal(new THREE.Raycaster(new THREE.Vector3(center.x,center.y,1),new THREE.Vector3(0,0,-1)).intersectObject(body).length,0);
assert.ok(new THREE.Raycaster(new THREE.Vector3(0,-h/2,1),new THREE.Vector3(0,0,-1)).intersectObject(body).length>0);
const rig=new THREE.Group(),mesh=new THREE.Mesh(solid);mesh.position.set(0,1.57,.36);rig.add(mesh);
const page={mesh,width:w,height:h,origin:mesh.position.clone(),restAngle:.16,sway:.012,progress:0,curl:0,hover:0,contains:()=>true};
const plaque=new PlaqueDynamics(page,depth),keyRoot=new THREE.Group();rig.add(keyRoot);
const physics=new KeychainPhysics(),key={root:keyRoot,physics};
rig.updateMatrixWorld(true);
const initial=mesh.localToWorld(new THREE.Vector3(0,-h*.6,.02));
const pendant=physics.add(initial,.10);const z=pendant.position.z;
plaque.collide(key);assert.ok(plaque.contacts>0);assert.ok(pendant.position.z>z);
plaque.angles.set(.24,.4);plaque.velocity.set(.6,-.8);
for(let i=0;i<2400;i++)plaque.update(1/60,key);
assert.ok(plaque.angles.length()<.001);assert.ok(plaque.velocity.length()<.001);
assert.ok(pendant.position.toArray().every(Number.isFinite));
// Genuine pointer-ray dragging feeds a bounded pendulum target.
const camera=new THREE.PerspectiveCamera(38,1,.1,50);camera.position.set(0,1.2,7);camera.lookAt(0,1.2,0);camera.updateMatrixWorld();
const ray=new THREE.Raycaster(camera.position,new THREE.Vector3(0,1.2,.36).sub(camera.position).normalize());
assert.equal(plaque.start({pointerId:3},ray,camera),true);
ray.ray.direction.copy(new THREE.Vector3(.6,1.2,.36).sub(camera.position).normalize());plaque.move({pointerId:3},ray);
for(let i=0;i<60;i++)plaque.update(1/60,null);
assert.ok(plaque.angles.y>.1&&plaque.angles.y<=.4);
plaque.end({pointerId:3});plaque.reset();assert.equal(plaque.dragging,false);assert.equal(plaque.angles.length(),0);
plaque.angles.set(.1,.1);plaque.update(.016,null,true);assert.equal(plaque.angles.length(),0);
// The receipt matte remover preserves black ink inside the white sheet.
const receipt=new Uint8ClampedArray(7*7*4);
for(let y=0;y<7;y++)for(let x=0;x<7;x++){const i=(y*7+x)*4;receipt[i+3]=255;if(x>0&&x<6&&y>0&&y<6)receipt[i]=receipt[i+1]=receipt[i+2]=255;}
receipt[(3*7+3)*4]=receipt[(3*7+3)*4+1]=receipt[(3*7+3)*4+2]=0;
removeReceiptMatte(receipt,7,7);assert.equal(receipt[3],0);assert.equal(receipt[(3*7+3)*4+3],255);assert.equal(receipt[(2*7+3)*4+3],255);
// Exercise the app's real gesture arbitration for the new solid page.
const app=fs.readFileSync(new URL('../dist/app.js',import.meta.url),'utf8'),calls=[];
const acrylic={...page,corner:1,rigid:{dragging:false,pointerId:null,start(e){this.dragging=true;this.pointerId=e.pointerId;},move(){calls.push('rigid');},end(){this.dragging=false;this.pointerId=null;}}};
acrylic.deform=(p,c=0)=>{acrylic.progress=p;acrylic.curl=c;};
const scope={ready:true,drag:null,tween:null,hovered:null,keychainPage:{},projectKeychain:{dragging:false},raycaster:{},calendarCamera:{},hit:()=>({p:acrylic,corner:1}),setPointerRay(){},selected:'archive',renderer:{domElement:{style:{},setPointerCapture(){}}},stage:{clientHeight:720},deformPage:(p,n,c=0)=>p.deform(n,c),openPaper:()=>calls.push('open'),turn:t=>calls.push(t),animate:()=>calls.push('settle')};
const g=vm.runInNewContext(app.slice(app.indexOf('function down('),app.indexOf('function keys('))+'\n({down,move,up,cancel})',scope);
const e=(x,y,id=7)=>({clientX:x,clientY:y,button:0,pointerId:id,buttons:1,pointerType:'mouse'});
for(const [x,y,expected]of [[100,10,'flip'],[100,300,'tear'],[250,150,'rigid'],[100,150,'open']]){
 calls.length=0;acrylic.deform(0);g.down(e(100,150));g.move(e(x,y));g.up(e(x,y));assert.deepEqual(calls,[expected]);assert.equal(scope.drag,null);assert.equal(acrylic.rigid.dragging,false);
}
g.down(e(100,150));g.move(e(250,150));g.cancel(e(250,150));assert.equal(scope.drag,null);assert.equal(acrylic.rigid.dragging,false);
console.log(`PASS: archive solid (${solid.attributes.position.count/3} triangles), real hole raycast, soft contact response, 40-second settling, bounded pointer drag, reduced motion, receipt ink preservation, solid flip/tear/tap/cancel.`);
