import * as THREE from 'three';
import {createSceneBlur} from './scene-blur.js';

export const HOME_TRANSITION_MS=1500;
export const SOLID_PAPER_AT_MS=500;

const ease=t=>t*t*t*(t*(t*6-15)+10);
export const entryPageKey=(scope,category='all')=>scope==='works'&&category!=='all'?({ar:'project-keychain',interactive:'works-index',motion:'works-final'}[category]??scope):scope;

// Bounds in the selected root's own coordinates. Instanced chains are included.
export function localObjectBounds(root){
 root.updateWorldMatrix(true,true);
 const inverse=root.matrixWorld.clone().invert(),box=new THREE.Box3();
 root.traverse(part=>{
  if(!part.isMesh)return;
  if(part.isInstancedMesh&&!part.boundingBox)part.computeBoundingBox();
  if(!part.geometry.boundingBox)part.geometry.computeBoundingBox();
  const bounds=part.isInstancedMesh?part.boundingBox:part.geometry.boundingBox;
  if(bounds)box.union(bounds.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,part.matrixWorld)));
 });
 return box;
}

export function flightPose(object,camera,sizeFactor=1){
 const bounds=localObjectBounds(object),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
 const distance=5.3,height=2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*distance;
 const scale=sizeFactor*Math.min(height*.64/Math.max(size.y,.01),height*camera.aspect*.58/Math.max(size.x,.01),2.8);
 const quaternion=camera.getWorldQuaternion(new THREE.Quaternion());
 const position=camera.getWorldPosition(new THREE.Vector3()).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(distance));
 position.sub(center.multiplyScalar(scale).applyQuaternion(quaternion));
 return {position,quaternion,scale:new THREE.Vector3(scale,scale,scale)};
}

// Bend isolated flight geometry in sheet coordinates; never deform source meshes.
export function createFlightBend(root){
 const bounds=localObjectBounds(root),center=bounds.getCenter(new THREE.Vector3()),width=Math.max(.01,bounds.max.x-bounds.min.x);
 root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert(),items=[];
 root.traverse(object=>{
  if(!object.isMesh||object.isInstancedMesh)return;
  const geometry=object.geometry.clone(),toRoot=new THREE.Matrix4().multiplyMatrices(inverse,object.matrixWorld),fromRoot=toRoot.clone().invert();
  object.geometry=geometry;object.frustumCulled=false;
  items.push({geometry,base:new Float32Array(geometry.attributes.position.array),toRoot,fromRoot});
 });
 const point=new THREE.Vector3();
 return {
  update(amount){for(const {geometry,base,toRoot,fromRoot} of items){
   const positions=geometry.attributes.position;
   if(Math.abs(amount)<=.00001){positions.array.set(base);positions.needsUpdate=true;geometry.computeVertexNormals();continue;}
   for(let i=0;i<positions.count;i++){
    point.fromArray(base,i*3).applyMatrix4(toRoot);
    if(Math.abs(amount)>.00001){const x=point.x-center.x,theta=x/width*amount;point.x=center.x+Math.sin(theta)*width/amount;point.z+=(1-Math.cos(theta))*width/amount;}
    point.applyMatrix4(fromRoot);positions.setXYZ(i,point.x,point.y,point.z);
   }
   positions.needsUpdate=true;geometry.computeVertexNormals();
  }},
  dispose(){for(const {geometry} of items)geometry.dispose();}
 };
}

export function createSceneNavigation({scene,camera,renderer,frame,getPage,reducedMotion,calendar=scene.getObjectByName('portfolio-calendar'),getDestinationColor=()=> '#e7e9e3'}){
 const focus=new THREE.Scene();focus.environment=scene.environment;focus.environmentIntensity=scene.environmentIntensity;focus.environmentRotation.copy(scene.environmentRotation);
 for(const light of scene.children.filter(o=>o.isLight)){const copy=light.clone();copy.castShadow=false;focus.add(copy);}
 const blur=renderer.isWebGLRenderer?createSceneBlur(renderer):null;
 let active=null,segment=null,generation=0,last=null;
 const pose=o=>({position:o.position.clone(),quaternion:o.quaternion.clone(),scale:o.scale.clone()});
 const apply=(object,a,b,t)=>{object.position.copy(a.position).lerp(b.position,t);object.quaternion.copy(a.quaternion).slerp(b.quaternion,t);object.scale.copy(a.scale).lerp(b.scale,t);};
 function clear(){
  if(segment){segment.resolve(false);segment=null;}
  if(active){
   active.bend?.dispose();active.solidMaterial?.dispose();
   if(active.cameraPose){camera.position.copy(active.cameraPose.position);camera.quaternion.copy(active.cameraPose.quaternion);camera.updateMatrixWorld();}
   if(calendar&&active.calendarPosition)calendar.position.copy(active.calendarPosition);
   active.source.visible=active.visible;focus.remove(active.copy);
   active.copy.traverse(o=>{if(o.isInstancedMesh)o.dispose();});active=null;
  }
  frame.classList.remove('is-home-flying');
  frame.style?.removeProperty('--home-foreground-opacity');
 }
 function cancel(){generation++;clear();}
 function install(record){
  const copy=record.copy.clone(true);focus.add(copy);record.source.visible=false;
  active={...record,copy};frame.classList.add('is-home-flying');return copy;
 }
 function prepareFlight(record){
  const model=install(record);active.bend=createFlightBend(model);active.cameraPose=pose(camera);
  active.hinges=[];active.materials=[];
  model.traverse(object=>{
   if(record.hingeAngles?.has(object.name))active.hinges.push({object,angle:record.hingeAngles.get(object.name)});
   if(object.isMesh||object.isSprite)active.materials.push({object,material:object.material,instanceColor:object.instanceColor});
  });
  return model;
 }
 const animate=(object,from,to,duration,update=()=>{})=>new Promise(resolve=>{segment={object,from,to,duration,update,resolve,start:null};});
 return {
  get active(){return !!active;},get lastPage(){return last?.id;},cancel,
  advance(now){
   if(!segment)return;
   const a=segment;if(a.start===null)a.start=now;
   const t=Math.min(1,Math.max(0,(now-a.start)/a.duration)),e=ease(t);
   apply(a.object,a.from,a.to,e);a.update(t,e);
   if(segment===a&&t===1){segment=null;a.resolve(true);}
  },
  render(){
   if(!active)return;
   if(active.blurRadius>0)blur?.render(scene,camera,active.blurRadius,active.sceneOpacity??1);
   const autoClear=renderer.autoClear;renderer.autoClear=false;
   renderer.clearDepth();renderer.render(focus,camera);renderer.autoClear=autoClear;
  },
  async run(key,commit){
   cancel();const current=generation;
   if(reducedMotion()){commit();return true;}
   if(key==='home'){
    if(!last){commit();return true;}
    if(!last.sample){commit();return true;}
    const model=prepareFlight(last),flight=active;
    last.sample(flight,1);commit();
    if(!await animate(model,last.from,last.from,HOME_TRANSITION_MS,t=>last.sample(flight,1-t))||current!==generation)return false;
    clear();return true;
   }
   const page=getPage(key);if(!page?.mesh.visible){commit();return true;}
   scene.updateMatrixWorld(true);const source=page.mesh,copy=source.clone(true);
   source.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale);copy.visible=true;
   const from=pose(copy),target=flightPose(copy,camera),record={id:page.id,source,copy,visible:source.visible,from,target};
   const height=2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*5.3,width=height*camera.aspect;
   const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));

   record.hingeAngles=new Map();
   if(page.gather){
    copy.traverse(object=>{if(object.name.endsWith('-top-pin'))record.hingeAngles.set(object.name,object.rotation.z);});
    page.hover=0;page.gather();
   }
   const model=prepareFlight(record),flight=active;
   const center=localObjectBounds(record.copy).getCenter(new THREE.Vector3()),size=localObjectBounds(record.copy).getSize(new THREE.Vector3());
   const startCenter=center.clone().multiply(from.scale).applyQuaternion(from.quaternion).add(from.position);
   const cameraStart=camera.position.clone(),travel=width*.92,nearDistance=2.6;
   const forward=camera.getWorldDirection(new THREE.Vector3()),up=new THREE.Vector3(0,1,0).applyQuaternion(target.quaternion);
   const initialDepth=startCenter.clone().sub(cameraStart).dot(forward);
   // Cover screen corners at the final in-plane 45 degree tilt, not just its bounds.
   const diagonal=Math.SQRT1_2;
   const cover=1.12*Math.max((width+height)*diagonal/Math.max(size.x,.01),(width+height)*diagonal/Math.max(size.y,.01));
   const finalScale=Math.max(cover*1.25*nearDistance/5.3,from.scale.x*1.1);
   const rightTurn=target.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),THREE.MathUtils.degToRad(-70)));
   const leftTurn=target.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),THREE.MathUtils.degToRad(45)));
   const endCenter=cameraStart.clone().addScaledVector(forward,nearDistance).addScaledVector(right,travel);
   const farCenter=cameraStart.clone().addScaledVector(forward,initialDepth+3.2).addScaledVector(right,travel*.57).addScaledVector(up,height*.18);
   const path=new THREE.CatmullRomCurve3([startCenter,farCenter,endCenter],false,'centripetal');
   let previewPromise;
   const preview=()=>{if(previewPromise)return;last=record;previewPromise=Promise.resolve(commit());};
   record.sample=(flight,t)=>{
    const model=flight.copy;
    const drift=ease(t),follow=Math.max(0,drift-.12*Math.sin(Math.PI*t));
    camera.position.copy(cameraStart).addScaledVector(right,travel*follow);camera.updateMatrixWorld();
    const zoom=Math.max(0,(t-.48)/.52);
    const scale=from.scale.x*Math.pow(finalScale/from.scale.x,zoom*zoom);
    model.scale.setScalar(scale);
    if(t<=.45)model.quaternion.copy(from.quaternion).slerp(rightTurn,ease(t/.45));
    else model.quaternion.copy(rightTurn).slerp(leftTurn,ease(Math.min(1,(t-.45)/.43)));
    const flex=Math.pow(Math.sin(Math.PI*t),1.3);
    const pathCenter=path.getPoint(drift);
    model.position.copy(pathCenter).sub(center.clone().multiply(model.scale).applyQuaternion(model.quaternion));
    for(const hinge of flight.hinges)hinge.object.rotation.z=hinge.angle*(1-ease(Math.min(1,t/.2)));
    flight.bend.update(1.75*flex);
    if(!flight.solidMaterial&&t*HOME_TRANSITION_MS>=SOLID_PAPER_AT_MS){
     // Only the flight copy changes: remove print, metallic lighting and cutout maps.
     flight.solidMaterial=new THREE.MeshBasicMaterial({color:getDestinationColor(key),side:THREE.DoubleSide,toneMapped:false});
     for(const item of flight.materials){item.object.material=flight.solidMaterial;if(item.object.isInstancedMesh)item.object.instanceColor=null;}
    }else if(flight.solidMaterial&&t*HOME_TRANSITION_MS<SOLID_PAPER_AT_MS){
     for(const item of flight.materials){item.object.material=item.material;if(item.object.isInstancedMesh)item.object.instanceColor=item.instanceColor;}
     flight.solidMaterial.dispose();flight.solidMaterial=null;
    }
    const dissolve=ease(Math.min(1,t/.58));
    flight.blurRadius=10*ease(Math.min(1,t/.4));
    flight.sceneOpacity=1-dissolve;
    frame.style?.setProperty('--home-foreground-opacity',String(1-ease(Math.min(1,t/.08))));
   };
   if(!await animate(model,from,from,HOME_TRANSITION_MS,t=>{record.sample(flight,t);if(t>=.8)preview();})||current!==generation)return false;
   await previewPromise;
   if(current!==generation)return false;
   clear();return true;
  },
 };
}
