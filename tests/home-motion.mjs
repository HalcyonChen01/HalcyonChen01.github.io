import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createHomeClock,updateHomeHover} from '../dist/home-motion.js';
import {sections} from '../dist/calendar-pages.js';
import {createSceneNavigation,entryPageKey,flightPose} from '../dist/scene-navigation.js';

// Restore the original per-sheet hover, including rapid enter/leave and reduce.
const clock=createHomeClock();clock.advance(.016);const before=clock.time;for(let i=0;i<12000;i++)clock.advance(.05,true);assert.equal(clock.time,before);clock.advance(.016);assert.equal(clock.time,before+16);
for(const config of sections){
 const page={...config,mesh:new THREE.Object3D(),restAngle:.1,hover:0};let curl=0;
 if(config.id==='about'){page.bend=0;page.sway=0;}
 const deform=(p,progress,c)=>{curl=c;p.mesh.rotation.x=0;};
 for(let i=0;i<120;i++){
  const target=i<40||i>=65?1:0;
  let expected=page.hover+(target-page.hover)*(1-Math.exp(-13/60));if(Math.abs(target-expected)<.001)expected=target;
  updateHomeHover(page,target,1/60,deform);assert.equal(page.hover,expected);
  assert.ok(Math.abs(curl-page.bend*page.hover)<1e-10);
  assert.ok(Math.abs(page.mesh.rotation.z-(page.restAngle+page.sway*page.hover))<1e-10);
  assert.equal(page.mesh.rotation.x,0,'No added hover tilt');
 }
 updateHomeHover(page,0,.016,deform,true);assert.equal(page.hover,0);assert.equal(curl,0);
}
assert.equal(entryPageKey('works','ar'),'project-keychain');assert.equal(entryPageKey('works','interactive'),'works-index');assert.equal(entryPageKey('works','motion'),'works-final');assert.equal(entryPageKey('archive','ar'),'archive');

// Real 3D hierarchy and instancing, no renderer/browser required for state tests.
const scene=new THREE.Scene(),rig=new THREE.Group();rig.rotation.y=.26;scene.add(rig);
const root=new THREE.Group();root.position.set(-.8,1.4,.18);rig.add(root);
const material=new THREE.MeshPhysicalMaterial({metalness:1});
const board=new THREE.Mesh(new THREE.BoxGeometry(.9,1.3,.014),material);board.position.y=-.65;root.add(board);
const second=board.clone();second.rotation.z=-.2;second.position.z=-.02;root.add(second);
const pins=new THREE.InstancedMesh(new THREE.SphereGeometry(.03),material,2);pins.setMatrixAt(1,new THREE.Matrix4().makeTranslation(.2,-.1,0));root.add(pins);
const page={id:'about',mesh:root};
const camera=new THREE.PerspectiveCamera(38,16/9,.1,50);camera.position.set(.17,-.038,7);camera.updateMatrixWorld();
const classes=new Set(),frame={classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}};
const renderer={autoClear:true,clearDepth(){},render(){}};let reduced=false;
const nav=createSceneNavigation({scene,camera,renderer,frame,getPage:()=>page,reducedMotion:()=>reduced});
const original={position:root.position.clone(),quaternion:root.quaternion.clone(),scale:root.scale.clone(),vertices:new Float32Array(board.geometry.attributes.position.array)};
const commits=[];const entering=nav.run('about',()=>commits.push('about'));
assert.equal(root.visible,false);assert.ok(nav.active);
let time=0;
const drive=async count=>{for(let i=0;i<count;i++){nav.advance(time);nav.render();time+=16;await Promise.resolve();}};
await drive(60);assert.equal(await entering,true);assert.deepEqual(commits,['about']);assert.equal(root.visible,true);assert.equal(nav.active,false);
const returned=nav.run('home',()=>commits.push('home'));await drive(50);assert.equal(await returned,true);assert.equal(root.visible,true);
assert.deepEqual(root.position,original.position);assert.deepEqual(root.quaternion.toArray(),original.quaternion.toArray());assert.deepEqual(root.scale,original.scale);assert.deepEqual(board.geometry.attributes.position.array,original.vertices);assert.equal(board.material,material);
const cancelled=nav.run('about',()=>commits.push('wrong'));await drive(5);nav.cancel();assert.equal(await cancelled,false);assert.equal(root.visible,true);assert.ok(!commits.includes('wrong'));assert.equal(classes.size,0);
reduced=true;assert.equal(await nav.run('about',()=>commits.push('reduced')),true);assert.equal(nav.active,false);
// The final board fits the centre in both portrait and landscape viewports.
for(const aspect of [390/844,1,16/9]){camera.aspect=aspect;camera.updateProjectionMatrix();const pose=flightPose(root,camera);const copy=root.clone();copy.position.copy(pose.position);copy.quaternion.copy(pose.quaternion);copy.scale.copy(pose.scale);const box=new THREE.Box3().setFromObject(copy);for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y]){const point=new THREE.Vector3(x,y,box.max.z).project(camera);assert.ok(Math.abs(point.x)<.95&&Math.abs(point.y)<.95);}}
console.log('PASS: restored original sheet hover, rapid enter/leave, reduced motion, paused wind clock, real 3D enter/return, cancellation, preserved pose/material/geometry and mobile fit.');
