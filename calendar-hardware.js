import * as THREE from 'three';
import {layout} from './calendar-layout.js';

const railHeight=1.615;
const railDepth=.145;
const starX=-.39;
const starDepth=-.010;

export function mountCalendarHardware(rig, hardware, environment) {
 const polished=new THREE.MeshStandardMaterial({
  color:0xa2a6a8,metalness:1,roughness:.18,envMap:environment,envMapIntensity:1.65,
 });
 const brushed=new THREE.MeshStandardMaterial({
  color:0x858986,metalness:1,roughness:.32,envMap:environment,envMapIntensity:1.48,
 });
 const brass=new THREE.MeshStandardMaterial({
  color:0xc9a26c,metalness:.96,roughness:.22,envMap:environment,envMapIntensity:1.62,
 });

 const rail=hardware.getObjectByName('rail');
 const railBounds=new THREE.Box3().setFromObject(rail);
 rail.scale.x*=(layout.railRight-layout.railLeft)/(railBounds.max.x-railBounds.min.x);
 rail.position.set((layout.railLeft+layout.railRight)/2,rail.position.y+.064,railDepth);
 rail.material=polished;
 rail.castShadow=true;
 rig.add(rail);
 const bounds=new THREE.Box3().setFromObject(rail);
 const caps=new THREE.SphereGeometry(.023,16,12);
 for(const x of [bounds.min.x,bounds.max.x]){
  const cap=new THREE.Mesh(caps,brass);
  cap.scale.x=.8;
  cap.position.set(x,railHeight,railDepth);
  rig.add(cap);
 }

 const clipPositions=[layout.leftClip,layout.rightClip];
 for(const [i,name] of ['clip-left','clip-right'].entries()){
  const clip=hardware.getObjectByName(name);
  clip.position.set(clipPositions[i],clip.position.y+.035,.163);
  clip.scale.y*=1.12;
  clip.traverse(part=>{
   if(!part.isMesh)return;
   part.material=part.parent?.name==='clip-jaw'?brushed:polished;
   part.castShadow=true;
   part.receiveShadow=true;
  });
  rig.add(clip);
 }

 // The suspension cables continue upward to the edge of the scene.
 for(const [x,bottom] of [[clipPositions[0],1.654],[(layout.railLeft+layout.railRight)/2,bounds.max.y-.006],[clipPositions[1],1.654]]){
  const top=3.35;
  const thread=new THREE.Mesh(new THREE.CylinderGeometry(.0027,.0027,top-bottom,8),brushed);
  thread.name='suspension-thread';
  thread.position.set(x,(top+bottom)/2,.134);
  rig.add(thread);
 }

 const loopRadius=.053;
 const loop=new THREE.TorusGeometry(loopRadius,.0055,10,32);
 const archiveLoop=new THREE.Mesh(loop,polished);
 archiveLoop.position.set(1.87,1.511,.127);
 archiveLoop.scale.y=2.05;
 archiveLoop.rotation.y=Math.PI/2;
 rig.add(archiveLoop);
 const starLoop=new THREE.Mesh(loop,brass);
 starLoop.position.set(starX,railHeight,(railDepth+starDepth)/2);
 starLoop.rotation.y=Math.PI/2;
 starLoop.scale.x=(railDepth-starDepth)/(loopRadius*2);
 rig.add(starLoop);
}

export function mountStarGarland(rig) {
 const chain=new THREE.Group();
 chain.name='star-garland';
 chain.position.set(starX,railHeight,starDepth);
 rig.add(chain);

 const outline=new THREE.Shape();
 const points=8;
 for(let i=0;i<points*2;i++){
  const a=Math.PI/2+i*Math.PI/points;
  const radius=i%2===0?.134:.052;
  const x=Math.cos(a)*radius,y=Math.sin(a)*radius;
  if(i===0)outline.moveTo(x,y);
  else outline.lineTo(x,y);
 }
 outline.closePath();

 const cutPaper=new THREE.ExtrudeGeometry(outline,{depth:.008,bevelEnabled:false});
 cutPaper.translate(0,0,-.004);
 const sun=new THREE.MeshStandardMaterial({color:0xbda55c,metalness:.96,roughness:.30});
 const lemon=new THREE.MeshStandardMaterial({color:0xe2cd65,metalness:.95,roughness:.26});
 const count=12, spacing=.297, topStar=.19;
 const threadLength=topStar+(count-1)*spacing;
 const thread=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,threadLength,8),sun);
 thread.position.y=-threadLength/2;
 chain.add(thread);

 for(let i=0;i<count;i++){
  const star=new THREE.Mesh(cutPaper,i%3===2?sun:lemon);
  star.position.set(0,-topStar-i*spacing,0);
  star.rotation.y=Math.sin(i*.92)*.25;
  star.rotation.z=Math.sin(i*1.2)*.11;
  star.scale.setScalar(i===count-1?1.14:.90+(i%3)*.06);
  star.castShadow=true;
  star.receiveShadow=true;
  chain.add(star);
 }
 return chain;
}
