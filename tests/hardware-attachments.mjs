import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from '../dist/vendor/GLTFLoader.js';
import {mountCalendarHardware,boundsInRig} from '../dist/calendar-hardware.js';

// Parse the actual production clip model. A transparent upper margin reproduces
// the About artwork's visible edge; no approximate proxy clip is used here.
const bytes=fs.readFileSync(new URL('../dist/assets/calendar-hardware.glb',import.meta.url));
for(const yaw of [0,12,18]){
 const hardware=await new Promise((resolve,reject)=>new GLTFLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'',resolve,reject));
 const rig=new THREE.Group();rig.rotation.y=THREE.MathUtils.degToRad(yaw);
 const width=64,height=86,data=new Uint8Array(width*height*4);
 for(let y=5;y<height;y++)for(let x=0;x<width;x++)data[(y*width+x)*4+3]=255;
 const pages=[
  {id:'about',origin:new THREE.Vector3(-.82,1.46,.185),width:1.13,height:1.33,layers:[{mask:{width,height,data},mesh:{position:{z:.009}}}]},
  {id:'works-index',origin:new THREE.Vector3(.73,1.43,.101)},
  {id:'works',origin:new THREE.Vector3(1.87,1.425,.075),width:.5,height:.5*1915/821,mask:{width,height,data}},
 ];
 mountCalendarHardware(rig,hardware.scene,null,pages);
 for(const [i,name]of ['clip-left','clip-right'].entries()){
  const clip=rig.getObjectByName(name),jaw=clip.getObjectByName(i?'clip-jaw_1':'clip-jaw');
  const {top,paperDepth,pinY}=clip.userData.sheetAttachment;
  const box=boundsInRig(jaw,rig);
  assert.ok(Math.abs(box.min.y-(top-.024))<1e-6,'Jaw overlaps the visible paper edge');
  const leaves=jaw.children.map(o=>boundsInRig(o,rig)).sort((a,b)=>a.min.z-b.min.z);
  assert.ok(Math.abs((leaves[0].max.z+leaves[1].min.z)/2-paperDepth)<1e-6,'Paper sits between the two jaws');
  const pin=boundsInRig(clip.children.find(p=>p!==jaw),rig);
  assert.ok(Math.abs((pin.min.y+pin.max.y)/2-pinY)<1e-6,'Upper pin remains at the rail while the jaw extends');
 }
 assert.equal(rig.children.filter(p=>p.name==='clip-rail-link').length,2);
 const binding=rig.getObjectByName('project-binding-ring'),b=boundsInRig(binding,rig),attachment=binding.userData.paperAttachment;
 assert.ok(b.min.y<attachment.top-.012&&b.min.y>attachment.top-.025,'Ring overlaps the visible receipt edge by 12–25 mm');
 assert.ok(Math.abs(b.max.y-1.615)<.006,'Ring remains on the rail');
}
console.log('PASS: actual GLB clip jaws overlap both paper edges, pinch at each face depth, and retain upper rail anchors at three installation rotations.');
