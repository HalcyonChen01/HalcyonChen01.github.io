import * as THREE from 'three';

export async function mountLandscape(scene,renderer) {
 const photo=await new THREE.TextureLoader().loadAsync(new URL('./assets/environment/cloud-meadow.webp',import.meta.url).href);
 photo.colorSpace=THREE.SRGBColorSpace;
 photo.mapping=THREE.EquirectangularReflectionMapping;
 const pmrem=new THREE.PMREMGenerator(renderer);
 // Broad bright cloud reflections keep silver readable against the blue sky.
 // These are environment-only light fields, never extra scene decorations.
 const sky=new THREE.Scene();sky.background=photo;sky.backgroundIntensity=.55;
 const cloud=new THREE.MeshBasicMaterial({color:new THREE.Color(2.8,2.9,3.0),toneMapped:false,side:THREE.DoubleSide});
 for(const [x,y,z,w,h]of [[.3,1,7,5,5],[-3,4,6,5,3],[5,2,3,3,4],[0,6,-3,5,2]]){
  const light=new THREE.Mesh(new THREE.PlaneGeometry(w,h),cloud);light.position.set(x,y,z);light.lookAt(0,0,0);sky.add(light);
 }
 const environment=pmrem.fromScene(sky,.10);
 scene.environment=environment.texture;
 scene.environmentIntensity=.70;
 scene.environmentRotation.y=.45;
 photo.dispose();sky.traverse(o=>{if(o.isMesh)o.geometry.dispose();});cloud.dispose();pmrem.dispose();

 const group=new THREE.Group();group.name='landscape-objects';scene.add(group);
 const mirror=new THREE.MeshPhysicalMaterial({color:0xe5eaee,metalness:1,roughness:.075,envMapIntensity:1.35,clearcoat:.65});
 const glass=color=>new THREE.MeshPhysicalMaterial({color,roughness:.075,metalness:.08,transmission:.22,thickness:.3,ior:1.46,clearcoat:1,transparent:true,opacity:.66,envMapIntensity:1.3});
 const materials=[mirror,glass(0xaec3ad),glass(0xc19152),glass(0x92b3d9),glass(0xa85d66)];
 // Outside the paper silhouette; these never enter the interaction hit list.
 const placements=[[-2.35,.95,0,.20,0],[-2.12,-.60,.7,.10,3],[-2.58,-1.65,-.15,.30,1],[2.64,1.28,-.7,.15,2],[2.67,.05,.35,.22,0],[2.33,-1.40,.5,.12,4],[.20,-2.00,.05,.16,3]];
 const geometry=new THREE.SphereGeometry(1,32,24);
 const ornaments=placements.map(([x,y,z,r,m],i)=>{
  const sphere=new THREE.Mesh(geometry,materials[m]);sphere.name=`floating-sphere-${i+1}`;
  sphere.position.set(x,y,z);sphere.scale.setScalar(r);sphere.userData.origin=sphere.position.clone();
  group.add(sphere);return sphere;
 });
 let px=0,py=0;
 const frame=document.querySelector('.frame');
 return {group,ornaments,update(now,dt,pointer,reduce,paused=false){
  const t=reduce?0:now*.001;
  for(const [i,s]of ornaments.entries()){
   s.position.copy(s.userData.origin);
   if(!reduce){s.position.y+=Math.sin(t*.31+i*1.72)*.038;s.position.x+=Math.sin(t*.19+i)*.016;}
  }
  const ease=1-Math.exp(-3*dt);
  px+=((reduce||paused?0:-pointer.x*5)-px)*ease;
  py+=((reduce||paused?0:pointer.y*3)-py)*ease;
  frame.style.setProperty('--landscape-x',`${px.toFixed(2)}px`);
  frame.style.setProperty('--landscape-y',`${py.toFixed(2)}px`);
 }};
}

export function paperWind(sheet,now,reduce) {
 if(sheet.deform || sheet.progress!==0 || !sheet.mesh.visible)return;
 // Reapply from the rest surface, so the wind never accumulates or changes bounds.
 const positions=sheet.mesh.geometry.attributes.position;
 if(!sheet.windRest)sheet.windRest=new Float32Array(positions.array);
 const frame=reduce?-1:Math.floor(now/50);
 if(sheet.windFrame===frame)return;
 sheet.windFrame=frame;
 const phase=now*.00065+sheet.origin.x*1.3;
 for(let row=0;row<=sheet.ny;row++){
  const t=row/sheet.ny;
  for(let col=0;col<=sheet.nx;col++){
   const i=row*(sheet.nx+1)+col;
   positions.array[i*3+2]=sheet.windRest[i*3+2]+(reduce?0:Math.sin(phase+t*3.1+col/sheet.nx)*.006*t*t);
  }
 }
 positions.needsUpdate=true;
 sheet.mesh.geometry.computeVertexNormals();
 sheet.mesh.geometry.computeBoundingSphere();
 sheet.syncThickness?.();
}
