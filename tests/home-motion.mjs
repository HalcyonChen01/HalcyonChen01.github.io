import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createHomeClock,updateHomeHover} from '../dist/home-motion.js';
import {sections} from '../dist/calendar-pages.js';
import {createSceneNavigation,entryPageKey,flightPose,createFlightBend,localObjectBounds,HOME_TRANSITION_MS,SOLID_PAPER_AT_MS} from '../dist/scene-navigation.js';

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
await drive(150);assert.equal(await entering,true);assert.deepEqual(commits,['about']);assert.equal(root.visible,true);assert.equal(nav.active,false);
const returned=nav.run('home',()=>commits.push('home'));await drive(110);assert.equal(await returned,true);assert.equal(root.visible,true);
assert.deepEqual(root.position,original.position);assert.deepEqual(root.quaternion.toArray(),original.quaternion.toArray());assert.deepEqual(root.scale,original.scale);assert.deepEqual(board.geometry.attributes.position.array,original.vertices);assert.equal(board.material,material);
const cancelled=nav.run('about',()=>commits.push('wrong'));await drive(5);nav.cancel();assert.equal(await cancelled,false);assert.equal(root.visible,true);assert.ok(!commits.includes('wrong'));assert.equal(classes.size,0);
reduced=true;assert.equal(await nav.run('about',()=>commits.push('reduced')),true);assert.equal(nav.active,false);
// The final board fits the centre in both portrait and landscape viewports.
for(const aspect of [390/844,1,16/9]){camera.aspect=aspect;camera.updateProjectionMatrix();const pose=flightPose(root,camera);const copy=root.clone();copy.position.copy(pose.position);copy.quaternion.copy(pose.quaternion);copy.scale.copy(pose.scale);const box=new THREE.Box3().setFromObject(copy);for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y]){const point=new THREE.Vector3(x,y,box.max.z).project(camera);assert.ok(Math.abs(point.x)<.95&&Math.abs(point.y)<.95);}}
console.log('PASS: restored original sheet hover, rapid enter/leave, reduced motion, paused wind clock, real 3D enter/return, cancellation, preserved pose/material/geometry and mobile fit.');

// Leftward selection, rightward calendar fade, unchanged background and cleanup.
rig.name='portfolio-calendar';
const initialRig=rig.position.clone(),initialCamera=camera.position.clone(),sourceMaterial=board.material;
const background=new THREE.Mesh(new THREE.BoxGeometry(),material);background.name='landscape-test';scene.add(background);
let flyingBoard;
const directional=createSceneNavigation({scene,camera,frame,getPage:()=>page,reducedMotion:()=>false,renderer:{autoClear:true,clearDepth(){},render(layer){if(layer!==scene)flyingBoard=layer.children.find(child=>child.isGroup);}}});
let previewReady,previewStarted=false;
const entry=directional.run('about',()=>{previewStarted=true;return new Promise(resolve=>{previewReady=resolve;});});
directional.advance(0);directional.render();const initialX=flyingBoard.position.x;
directional.advance(600);directional.render();
assert.ok(camera.position.x>initialCamera.x,'Camera follows paper right');
assert.deepEqual(rig.position,initialRig,'Calendar stays in world space');
assert.equal(board.material,sourceMaterial,'Source materials retain original brightness');
assert.equal(background.material,material);assert.equal(background.position.x,0);
assert.equal(previewStarted,false,'Selection moves before preview');
directional.advance(2200);directional.render();
assert.ok(flyingBoard.position.x>initialX,'Paper flies right');assert.ok(previewStarted);
assert.equal(directional.active,true,'Calendar stays hidden through preview zoom');
previewReady();assert.equal(await entry,true);assert.deepEqual(camera.position,initialCamera);
assert.deepEqual(rig.position,initialRig);assert.equal(board.material,sourceMaterial);assert.equal(root.visible,true);
const interrupted=directional.run('about',()=>assert.fail('Cancelled flight committed'));
directional.advance(2300);directional.advance(2600);directional.cancel();assert.equal(await interrupted,false);assert.deepEqual(camera.position,initialCamera);
assert.deepEqual(rig.position,initialRig);assert.equal(board.material,sourceMaterial);assert.equal(root.visible,true);
console.log('PASS: rightward flight, camera tracking, calendar fade, source preservation and cancel restoration.');

const sheet=new THREE.Group(),sheetGeometry=new THREE.PlaneGeometry(1,1.4,24,32),sheetMesh=new THREE.Mesh(sheetGeometry,material);sheet.add(sheetMesh);
const originalVertices=new Float32Array(sheetGeometry.attributes.position.array);
const bend=createFlightBend(sheet);bend.update(1.7);
assert.notEqual(sheetMesh.geometry,sheetGeometry);assert.deepEqual(sheetGeometry.attributes.position.array,originalVertices);
let maximumZ=0;for(let i=0;i<sheetMesh.geometry.attributes.position.count;i++)maximumZ=Math.max(maximumZ,sheetMesh.geometry.attributes.position.getZ(i));assert.ok(maximumZ>.15,'Real mesh bends in depth');
bend.update(0);assert.deepEqual(sheetMesh.geometry.attributes.position.array,originalVertices);bend.dispose();
console.log('PASS: curved flight geometry is isolated, measurably bent and returns flat.');

// Exact right/left rotation stages, synchronized decoration fade and restoration.
const environment=new THREE.Group();environment.name='landscape-objects';scene.add(environment);
const ball=new THREE.Mesh(new THREE.SphereGeometry(.1),material),glint=new THREE.Sprite(new THREE.SpriteMaterial({opacity:.2}));environment.add(ball,glint);
let turningPaper;
const staged=createSceneNavigation({scene,camera,frame,getPage:()=>page,reducedMotion:()=>false,renderer:{autoClear:true,clearDepth(){},render(layer){if(layer!==scene)turningPaper=layer.children.find(child=>child.isGroup);}}});
const restCenter=localObjectBounds(root).getCenter(new THREE.Vector3());
const depth=()=>restCenter.clone().multiply(turningPaper.scale).applyQuaternion(turningPaper.quaternion).add(turningPaper.position).sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3()));
const movement=staged.run('about',()=>{});staged.advance(0);staged.render();const startDepth=depth();staged.advance(675);staged.render();
assert.ok(depth()>startDepth+2,'Paper first retreats away from the camera');
const yaw=degrees=>camera.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),THREE.MathUtils.degToRad(degrees)));
assert.ok(turningPaper.quaternion.angleTo(yaw(-70))<.0001,'Clockwise in-plane 70 degree arrival');
assert.equal(ball.material,material);assert.equal(glint.material.opacity,.2);
const small=turningPaper.scale.x;staged.advance(1320);staged.render();assert.ok(turningPaper.quaternion.angleTo(yaw(45))<.0001,'Counterclockwise in-plane 45 degree enlargement');assert.ok(turningPaper.scale.x>small);assert.ok(depth()<startDepth,'Paper approaches closer than its original position');
staged.advance(1500);await movement;assert.equal(ball.material,material);assert.equal(glint.material.opacity,.2);
console.log('PASS: screen-plane clockwise/counterclockwise rotation, far-to-near curved flight and decoration restoration.');

// Exact material handoff: original artwork through 499 ms, destination colour at 500 ms.
assert.equal(HOME_TRANSITION_MS,1500);assert.equal(SOLID_PAPER_AT_MS,500);
let solidRoot;const colour='#c7d8e9';
const solidNav=createSceneNavigation({scene,camera,frame,getPage:()=>page,getDestinationColor:()=>colour,reducedMotion:()=>false,renderer:{autoClear:true,clearDepth(){},render(layer){if(layer!==scene)solidRoot=layer.children.find(child=>child.isGroup);}}});
let solidCommits=0;const solidEntry=solidNav.run('about',()=>{solidCommits++;});solidNav.advance(0);solidNav.advance(499);solidNav.render();
assert.equal(solidRoot.children[0].material,material);solidNav.advance(500);solidNav.render();
solidRoot.traverse(object=>{if(object.isMesh){assert.ok(object.material.isMeshBasicMaterial);assert.equal(object.material.color.getHexString(),colour.slice(1));assert.equal(object.material.map,null);assert.equal(object.material.toneMapped,false);}});
assert.equal(solidCommits,0);solidNav.advance(1199);assert.equal(solidCommits,0);solidNav.advance(1200);assert.equal(solidCommits,1);solidNav.advance(1500);assert.equal(await solidEntry,true);
assert.equal(board.material,material);assert.deepEqual(board.geometry.attributes.position.array,original.vertices);
console.log('PASS: 1500 ms timeline, exact 500 ms solid destination colour, 1200 ms reveal and unchanged source artwork.');

// Enter and Home use the same trajectory sampled in opposite directions.
let replayRoot;const replay=createSceneNavigation({scene,camera,frame,getPage:()=>page,reducedMotion:()=>false,renderer:{autoClear:true,clearDepth(){},render(layer){if(layer!==scene)replayRoot=layer.children.find(child=>child.isGroup);}}});
const capture=()=>[...replayRoot.position.toArray(),...replayRoot.quaternion.toArray(),...replayRoot.scale.toArray(),...camera.position.toArray(),...replayRoot.children[0].geometry.attributes.position.array.slice(0,12),replayRoot.children[0].material.isMeshBasicMaterial?1:0];
const frames=[];const forwardRun=replay.run('about',()=>{});
for(let t=0;t<=1500;t+=300){replay.advance(t);replay.render();frames.push(capture());await Promise.resolve();}
await forwardRun;const backwardRun=replay.run('home',()=>{});
for(let t=0;t<=1500;t+=300){replay.advance(2000+t);replay.render();const actual=capture(),expected=frames[5-t/300];assert.equal(actual.length,expected.length);actual.forEach((value,i)=>assert.ok(Math.abs(value-expected[i])<.00001,'Home retraces exact paper/camera/material sample'));await Promise.resolve();}
await backwardRun;assert.equal(root.visible,true);assert.deepEqual(camera.position,initialCamera);
console.log('PASS: Home exactly reverses forward geometry, pose, camera and artwork-to-solid timing.');
