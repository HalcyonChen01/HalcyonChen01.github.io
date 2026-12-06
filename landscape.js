import * as THREE from 'three';
import {mountEnvironmentAccents} from './environment-accents.js';

export const probeSources=['probe-forest.png','probe-lake.png','probe-city.png','probe-coast.png','alpine-meadow.webp'];

export async function mountLandscape(scene,renderer) {
 const photo=await new THREE.TextureLoader().loadAsync(new URL('./assets/environment/alpine-meadow.webp',import.meta.url).href);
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
 const probeTextures=await Promise.all(probeSources.map(async source=>{
  const map=await new THREE.TextureLoader().loadAsync(new URL('./assets/environment/'+source,import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;map.mapping=THREE.UVMapping;map.anisotropy=4;
  map.wrapS=source==='alpine-meadow.webp'?THREE.MirroredRepeatWrapping:THREE.RepeatWrapping;
  map.repeat.x=source==='alpine-meadow.webp'?2:1;map.userData.source=source;return map;
 }));
 photo.dispose();sky.traverse(o=>{if(o.isMesh)o.geometry.dispose();});cloud.dispose();pmrem.dispose();

 const group=new THREE.Group();group.name='landscape-objects';scene.add(group);
 const mirror=new THREE.MeshPhysicalMaterial({color:0xe5eaee,metalness:1,roughness:.19,envMapIntensity:.80,clearcoat:.25});
 // Environment-preview balls retain visible sky/land detail instead of tinted glass.
 const materials=[mirror,...probeTextures.map(map=>new THREE.MeshPhysicalMaterial({map,color:0xf4f7fa,roughness:.13,metalness:.08,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.52}))];
 // Outside the paper silhouette; these never enter the interaction hit list.
 const placements=[[-1.85,.84,-.4,.12,0],[-1.77,-.50,-.8,.075,3],[-1.88,-.90,-.4,.15,1],[2.46,1.10,-1.2,.10,2],[2.32,.05,-.3,.14,0],[2.13,-1.15,-.2,.075,4],[2.08,-1.45,-.35,.10,5]];
 const geometry=new THREE.SphereGeometry(1,32,24);
 const ornaments=placements.map(([x,y,z,r,m],i)=>{
  const sphere=new THREE.Mesh(geometry,materials[m]);sphere.name=`floating-sphere-${i+1}`;
  sphere.position.set(x,y,z);sphere.scale.setScalar(r);sphere.userData.origin=sphere.position.clone();sphere.userData.environmentDisplay=m!==0;
  group.add(sphere);return sphere;
 });
 const accents=mountEnvironmentAccents(group,ornaments);
 let px=0,py=0;
 const frame=document.querySelector('.frame');
 return {group,ornaments,accents,update(now,dt,pointer,reduce,paused=false){
  const t=reduce?0:now*.001;
  for(const [i,s]of ornaments.entries()){
   s.position.copy(s.userData.origin);
   if(s.userData.environmentDisplay)s.rotation.set(reduce?0:Math.sin(t*.18+i)*.05,(reduce?0:t*.045)+i*.43,0);
   if(!reduce){s.position.y+=Math.sin(t*.31+i*1.72)*.038;s.position.x+=Math.sin(t*.19+i)*.016;}
  }
  accents.update(now,reduce);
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
