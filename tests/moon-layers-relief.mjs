import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildCalendar,deformSheet,sections,hasPaperAt} from '../dist/calendar-pages.js';
import {componentHeight,normalPixels} from '../dist/material-relief.js';

// A canvas fixture returns a real-sized patterned pixel buffer, with a central
// alpha opening. Geometry, normals and cutout selection can be tested without GPU.
globalThis.document={createElement:()=>{
 const canvas={width:1,height:1};
 canvas.getContext=()=>new Proxy({getImageData:()=>{
  const {width:w,height:h}=canvas,data=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4,v=150+Math.round(60*Math.sin(x*.08)*Math.cos(y*.05));
   data[i]=data[i+1]=data[i+2]=v;data[i+3]=Math.hypot(x/w-.5,y/h-.5)<.035?0:255;
  }
  return {width:w,height:h,data};
 }},{get:(o,k)=>o[k]??(()=>{}),set:()=>true});return canvas;
}};
const art=Object.fromEntries(sections.map(s=>[s.id,{naturalWidth:256,naturalHeight:342}]));
art.about={front:{naturalWidth:256,naturalHeight:342},back:{naturalWidth:256,naturalHeight:342}};
const rig=new THREE.Group(),pages=buildCalendar(rig,art),about=pages.find(p=>p.id==='about'),paper=pages.find(p=>p.id==='works-index');
assert.equal(pages.length,6);assert.equal(about.layers.length,2);assert.ok(!pages.includes(about.layers[0]));
const [metal,fiber]=about.layers;assert.ok(metal.mesh.material.metalness>.6);assert.ok(fiber.mesh.material.roughness>.8);
about.hover=1;for(let i=0;i<150;i++)about.updateLayers(1/60,false,false);
assert.equal(metal.mesh.position.x,0);assert.equal(fiber.mesh.position.x,0);
assert.ok(metal.hinge.rotation.z>.19&&metal.hinge.rotation.z<.21);assert.ok(fiber.hinge.rotation.z<-.19&&fiber.hinge.rotation.z>-.21);
// Both top-centre pins remain fixed as the lower edges swing apart.
for(const layer of about.layers){
 layer.mesh.updateMatrix();layer.hinge.updateMatrix();
 const pin=new THREE.Vector3(0,-about.height*.104,0).applyMatrix4(layer.mesh.matrix).applyMatrix4(layer.hinge.matrix);
 assert.ok(Math.abs(pin.x)<1e-8);assert.ok(Math.abs(pin.y+about.height*.104)<1e-8);assert.ok(layer.mesh.getObjectByName('about-rigid-edge'));
}
const rigidVertices=about.layers.map(l=>new Float32Array(l.mesh.geometry.attributes.position.array));
about.gather();assert.equal(about.split,0);assert.ok(Math.abs(metal.mesh.position.x)<1e-8);assert.ok(Math.abs(fiber.mesh.position.x)<1e-8);
about.hover=1;about.updateLayers(.5,false,false);about.deform(.6,.1);
assert.equal(about.split,0);assert.equal(metal.progress,.6);assert.equal(fiber.progress,.6);assert.equal(metal.curl,.1);assert.equal(fiber.curl,.1);
assert.ok([...metal.mesh.geometry.attributes.position.array,...fiber.mesh.geometry.attributes.position.array].every(Number.isFinite));
assert.ok(Math.abs(about.mesh.rotation.x+.6*Math.PI*.90+.1*.12)<1e-8);
for(let i=0;i<2;i++)assert.deepEqual(about.layers[i].mesh.geometry.attributes.position.array,rigidVertices[i]);
for(const layer of about.layers)for(let i=2;i<layer.mesh.geometry.attributes.position.array.length;i+=3)assert.equal(layer.mesh.geometry.attributes.position.array[i],0);
about.deform(0);about.updateLayers(.5,false,true);assert.equal(about.split,0);
assert.equal(hasPaperAt(about,new THREE.Vector2(.5,.5),metal.mesh),false);
assert.equal(hasPaperAt(about,new THREE.Vector2(.1,.1),fiber.mesh),true);
rig.updateMatrixWorld(true);const before=metal.mesh.getWorldPosition(new THREE.Vector3());about.mesh.position.x+=.3;rig.updateMatrixWorld(true);
assert.ok(Math.abs(metal.mesh.getWorldPosition(new THREE.Vector3()).x-before.x-.3)<1e-6);
// The device illustration is actual raised geometry plus a normal texture.
assert.ok(componentHeight(.43,.24)>.018);assert.equal(componentHeight(.08,.42),0);
assert.ok(Math.max(...paper.vertexHeights)>.019);assert.equal(paper.mesh.material.opacity,.85);assert.ok(paper.mesh.material.normalMap.isDataTexture);
assert.ok(paper.mesh.getObjectByName('interactive-paper-thickness'));
for(const progress of [0,.2,.5,.9,1,0]){
 deformSheet(paper,progress,.15);
 paper.mesh.traverse(o=>{if(o.geometry)assert.ok([...o.geometry.attributes.position.array].every(Number.isFinite));});
}
const reverse=paper.mesh.children.find(m=>m.material.side===THREE.BackSide),frontP=paper.mesh.geometry.attributes.position.array,backP=reverse.geometry.attributes.position.array;
for(const i of [0,100,1000])assert.ok(Math.abs(Math.hypot(frontP[i*3]-backP[i*3],frontP[i*3+1]-backP[i*3+1],frontP[i*3+2]-backP[i*3+2])-.014)<1e-5);
const normal=normalPixels(new Float32Array([0,0,1,0,0,1,0,0,1]),3,3,4);
assert.notEqual(normal[(1*3+1)*4],128);assert.equal(normal[(1*3+1)*4+3],255);
// Exercise the retained PBD system with the new two-film pendant and bead loop.
THREE.ImageLoader.prototype.loadAsync=async()=>({naturalWidth:1254,naturalHeight:1254,width:1254,height:1254});
const {mountProjectKeychain}=await import('../dist/project-keychain.js'),key=await mountProjectKeychain(new THREE.Group());
assert.ok(key.root.getObjectByName('double-moon-film'));assert.ok(key.root.getObjectByName('silver-bead-13'));
let bakedText=0,triangles=0;
key.root.traverse(o=>{if(!o.isMesh)return;assert.ok([...o.geometry.attributes.position.array].every(Number.isFinite));triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;if(['AR-baked-chrome-front','showcase-baked-silver-print'].includes(o.name)&&o.material.isMeshBasicMaterial&&o.material.map)bakedText++;});
assert.equal(bakedText,2);assert.ok(triangles<70000);
for(let i=0;i<2400;i++)key.update(1/60);
for(const b of key.physics.bodies)assert.ok(b.position.toArray().every(Number.isFinite));
for(const {a,b,length}of key.physics.links)assert.ok(Math.abs(a.position.distanceTo(b.position)-length)<.04);
// Tethers terminate at the real jump rings, including while a pendant is pulled.
const checkAttachments=()=>{
 key.sync();
 for(const {a,b,model,attachment,mesh}of key.attachments){
  const expected=attachment.clone().applyQuaternion(model.quaternion).add(b.position);
  assert.ok(mesh.userData.endpoints[0].distanceTo(a.position)<1e-8);
  assert.ok(mesh.userData.endpoints[1].distanceTo(expected)<1e-8);
  assert.ok(a.position.distanceTo(key.root.getObjectByName('keychain-master-ring').position)<.09);
 }
 const film=key.root.getObjectByName('double-moon-film'),mount=film.getObjectByName('bead-loop-mount');
 const expected=mount.position.clone().applyQuaternion(film.quaternion).add(film.position);
 const wire=key.root.getObjectByName('bead-loop-wire'),matrix=new THREE.Matrix4();
 wire.getMatrixAt(0,matrix);
 assert.ok(new THREE.Vector3(0,-.5,0).applyMatrix4(matrix).distanceTo(expected)<1e-6);
 wire.getMatrixAt(wire.count-1,matrix);
 assert.ok(new THREE.Vector3(0,.5,0).applyMatrix4(matrix).distanceTo(expected)<1e-6);
};
checkAttachments();
for(const link of key.attachments){
 key.physics.dragged=link.b;link.b.position.x+=.14;link.b.position.z+=.10;
 for(let i=0;i<30;i++)key.update(1/60);
 checkAttachments();key.physics.dragged=null;
}
key.reset();assert.equal(key.dragging,false);
const span=()=>{const x=key.attachments.map(p=>p.b.position.x);return Math.max(...x)-Math.min(...x);};
for(let i=0;i<240;i++)key.update(1/60,0);
const gathered=span();
for(let i=0;i<240;i++)key.update(1/60,1);
assert.ok(key.hoverSpread>.99);assert.ok(span()>gathered+.15,'Hover visibly fans the pendants apart');checkAttachments();
for(let i=0;i<1200;i++)key.update(1/60,1);
for(const {a,b,length}of key.physics.links)assert.ok(Math.abs(a.position.distanceTo(b.position)-length)<.04,'Hover retains stable tethers');
for(let i=0;i<180;i++)key.update(1/60,1,true);
assert.ok(key.hoverSpread<.001,'Reduced motion gathers the pendants');key.reset();
console.log(`PASS: one About object/two cutout layers, top-pin swing and gather, rigid planar geometry, shared flip/drag, 85% opaque raised relief with .014 thickness, computed normals, reflective text, ${Math.round(triangles)}-triangle film/bead model and 40-second physics stability.`);
