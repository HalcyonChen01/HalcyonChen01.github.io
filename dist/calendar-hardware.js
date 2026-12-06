import * as THREE from 'three';
import {layout} from './calendar-layout.js';

const railHeight=1.615;
const railDepth=.145;
const starX=-.39;
const starDepth=-.010;

export function boundsInRig(object,rig){
 rig.updateMatrixWorld(true);
 const inverse=rig.matrixWorld.clone().invert(),box=new THREE.Box3();
 object.traverse(part=>{if(!part.isMesh)return;part.geometry.computeBoundingBox();box.union(part.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,part.matrixWorld)));});
 return box;
}

export function visibleSheetTop(page,x) {
 if(!page)return null;
 const mask=page.layers?.[0]?.mask??page.mask;
 if(!mask)return page.origin.y;
 const column=THREE.MathUtils.clamp(Math.round(((x-page.origin.x)/page.width+.5)*(mask.width-1)),0,mask.width-1);
 for(let row=0;row<mask.height;row++)if(mask.data[(row*mask.width+column)*4+3]>=115)return page.origin.y-row/mask.height*page.height;
 return page.origin.y;
}

export function mountCalendarHardware(rig, hardware, environment, pages=[]) {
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
 const bounds=boundsInRig(rail,rig);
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
  rig.updateMatrixWorld(true);
  const page=pages.find(p=>p.id===(i===0?'about':'works-index'));
  if(!page)continue;
  const jaw=clip.getObjectByName(i===0?'clip-jaw':'clip-jaw_1');
  const pin=clip.children.find(p=>p!==jaw);
  const pinBox=boundsInRig(pin,rig),pinY=(pinBox.min.y+pinBox.max.y)/2;
  const jawBox=boundsInRig(jaw,rig),top=visibleSheetTop(page,clipPositions[i]);
  const targetBottom=top-.024;
  clip.scale.y*=(pinY-targetBottom)/(pinY-jawBox.min.y);
  rig.updateMatrixWorld(true);
  const movedPin=boundsInRig(pin,rig);
  clip.position.y+=pinY-(movedPin.min.y+movedPin.max.y)/2;
  rig.updateMatrixWorld(true);
  const leaves=jaw.children.map(o=>boundsInRig(o,rig)).sort((a,b)=>a.min.z-b.min.z);
  const pinch=(leaves[0].max.z+leaves[leaves.length-1].min.z)/2;
  const paperDepth=page.origin.z+(page.layers?.[0]?.mesh.position.z??0);
  clip.position.z+=paperDepth-pinch;
  clip.userData.sheetAttachment={pageId:page.id,top,paperDepth,pinY};
  // A small oval joins the existing upper pin to the rail in depth.
  const pinZ=(pinBox.min.z+pinBox.max.z)/2+paperDepth-pinch;
  const bridge=new THREE.Mesh(new THREE.TorusGeometry(.031,.005,8,28),polished);
  bridge.name='clip-rail-link';bridge.rotation.y=Math.PI/2;
  bridge.scale.x=Math.max(1,Math.abs(pinZ-.133)/.052);
  bridge.position.set(clipPositions[i],pinY,(pinZ+.133)/2);
  rig.add(bridge);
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
 const project=pages.find(p=>p.id==='works');
 const paperTop=project?visibleSheetTop(project,project.origin.x):1.409;
 const paperZ=project?.origin.z??.075,bottom=paperTop-.018;
 const ringPoints=[];
 for(let i=0;i<64;i++){
  const a=i/64*Math.PI*2,s=Math.sin(a);
  ringPoints.push(new THREE.Vector3(project?.origin.x??1.87,(railHeight+bottom)/2+(railHeight-bottom)/2*s,(.133+paperZ)/2+(.133-paperZ)/2*s+.032*Math.cos(a)));
 }
 const projectRing=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ringPoints,true),64,.0055,8,true),polished);
 projectRing.name='project-binding-ring';projectRing.userData.paperAttachment={top:paperTop,depth:paperZ};
 rig.add(projectRing);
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
 const sun=new THREE.MeshBasicMaterial({color:0x203bba,toneMapped:false});
 const lemon=sun;
 const count=12, spacing=.297, topStar=.19;
 const threadLength=topStar+(count-1)*spacing;
 const thread=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,threadLength,8,48),sun);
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
 const rest=new Float32Array(thread.geometry.attributes.position.array),stars=chain.children.filter(o=>o!==thread);
 const starRotations=stars.map(o=>o.rotation.clone());let windFrame=-1;
 chain.updateWind=(now,reduce=false)=>{
  const frame=reduce?-2:Math.floor(now/50);if(frame===windFrame)return;windFrame=frame;
  const time=now*.001;
  const offset=t=>new THREE.Vector2(reduce?0:Math.sin(time*.65+t*3.3)*.022*t*t,reduce?0:Math.cos(time*.51+t*2.8)*.014*t*t);
  const positions=thread.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
   const t=(threadLength/2-rest[i*3+1])/threadLength,o=offset(t);
   positions.setXYZ(i,rest[i*3]+o.x,rest[i*3+1],rest[i*3+2]+o.y);
  }
  positions.needsUpdate=true;thread.geometry.computeVertexNormals();thread.geometry.computeBoundingSphere();
  for(const [i,star]of stars.entries()){
   const t=(topStar+i*spacing)/threadLength,o=offset(t);
   star.position.x=o.x;star.position.z=o.y;star.rotation.z=starRotations[i].z+(reduce?0:Math.sin(time*.65+t*3.3)*.02*t);
  }
 };
 return chain;
}
