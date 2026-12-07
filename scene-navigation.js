import * as THREE from 'three';

const ease=t=>t*t*(3-2*t);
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

export function flightPose(object,camera){
 const bounds=localObjectBounds(object),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
 const distance=5.3,height=2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*distance;
 const scale=Math.min(height*.64/Math.max(size.y,.01),height*camera.aspect*.58/Math.max(size.x,.01),2.8);
 const quaternion=camera.getWorldQuaternion(new THREE.Quaternion());
 const position=camera.getWorldPosition(new THREE.Vector3()).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(distance));
 position.sub(center.multiplyScalar(scale).applyQuaternion(quaternion));
 return {position,quaternion,scale:new THREE.Vector3(scale,scale,scale)};
}

export function createSceneNavigation({scene,camera,renderer,frame,getPage,reducedMotion}){
 const focus=new THREE.Scene();focus.environment=scene.environment;focus.environmentIntensity=scene.environmentIntensity;focus.environmentRotation.copy(scene.environmentRotation);
 for(const light of scene.children.filter(o=>o.isLight)){const copy=light.clone();copy.castShadow=false;focus.add(copy);}
 // This screen-space curtain fades the surroundings while the actual 3D clone
 // stays sharp above it. Geometry and materials of the source stay untouched.
 const curtain=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({color:0xe7e9e3,opacity:0,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));
 curtain.frustumCulled=false;
 const backdrop=new THREE.Scene();backdrop.add(curtain);
 const backdropCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,2);backdropCamera.position.z=1;backdropCamera.updateMatrixWorld();
 let active=null,segment=null,generation=0,last=null;
 const pose=o=>({position:o.position.clone(),quaternion:o.quaternion.clone(),scale:o.scale.clone()});
 const apply=(object,a,b,t)=>{object.position.copy(a.position).lerp(b.position,t);object.quaternion.copy(a.quaternion).slerp(b.quaternion,t);object.scale.copy(a.scale).lerp(b.scale,t);};
 function clear(){
  if(segment){segment.resolve(false);segment=null;}
  if(active){active.source.visible=active.visible;focus.remove(active.copy);active.copy.traverse(o=>{if(o.isInstancedMesh)o.dispose();});active=null;}
  frame.classList.remove('is-home-flying');
 }
 function cancel(){generation++;clear();}
 function install(record){
  const copy=record.copy.clone(true);focus.add(copy);record.source.visible=false;
  active={...record,copy};frame.classList.add('is-home-flying');return copy;
 }
 const animate=(object,from,to,duration,shadeFrom,shadeTo)=>new Promise(resolve=>{segment={object,from,to,duration,shadeFrom,shadeTo,resolve,start:null};});
 return {
  get active(){return !!active;},get lastPage(){return last?.id;},cancel,
  advance(now){
   if(!segment)return;
   const a=segment;if(a.start===null)a.start=now;
   const t=Math.min(1,Math.max(0,(now-a.start)/a.duration)),e=ease(t);
   apply(a.object,a.from,a.to,e);curtain.material.opacity=a.shadeFrom+(a.shadeTo-a.shadeFrom)*e;
   if(t===1){segment=null;a.resolve(true);}
  },
  render(){
   if(!active)return;
   const autoClear=renderer.autoClear;renderer.autoClear=false;
   renderer.clearDepth();renderer.render(backdrop,backdropCamera);
   renderer.clearDepth();renderer.render(focus,camera);renderer.autoClear=autoClear;
  },
  async run(key,commit){
   cancel();const current=generation;
   if(reducedMotion()){commit();return true;}
   if(key==='home'){
    if(!last){commit();return true;}
    scene.updateMatrixWorld(true);last.source.matrixWorld.decompose(last.from.position,last.from.quaternion,last.from.scale);
    last.target=flightPose(last.copy,camera);
    const copy=install(last);apply(copy,last.target,last.target,1);curtain.material.opacity=1;
    commit();
    if(!await animate(copy,last.target,last.from,560,1,0)||current!==generation)return false;
    clear();return true;
   }
   const page=getPage(key);if(!page?.mesh.visible){commit();return true;}
   scene.updateMatrixWorld(true);const source=page.mesh,copy=source.clone(true);
   source.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale);copy.visible=true;
   const from=pose(copy),target=flightPose(copy,camera),record={id:page.id,source,copy,visible:source.visible,from,target};
   const model=install(record),lift={...from,position:from.position.clone().add(new THREE.Vector3(0,.01,.055))};
   curtain.material.opacity=0;
   if(!await animate(model,from,lift,100,0,.04)||current!==generation)return false;
   if(!await animate(model,lift,target,480,.04,1)||current!==generation)return false;
   last=record;commit();clear();return true;
  },
 };
}
