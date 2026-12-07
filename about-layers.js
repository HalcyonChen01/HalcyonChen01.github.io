import * as THREE from 'three';
import {layout} from './calendar-layout.js';
import {settle} from './home-motion.js';
import {badgeWalls} from './baked-metal.js';

export function createAboutLayers(rig,config,artwork,createSheet,deformSheet) {
 const root=new THREE.Group();root.name='about';root.position.set(config.x,config.top,config.depth);rig.add(root);
 const h=config.height,w=h*artwork.front.naturalWidth/artwork.front.naturalHeight*layout.aboutScaleX;
 const common={...config,x:0,top:0,width:w,height:h,bend:0,sway:0,cutout:true};
 const back=createSheet(root,{...common,id:'about-paper-layer',depth:-.009,style:'source-paper',artwork:'about-paper.png'},artwork.back);
 const front=createSheet(root,{...common,id:'about-metal-layer',depth:.009,style:'source-metal',artwork:'about-metal.png'},artwork.front);
 const page={...config,mesh:root,width:w,height:h,origin:root.position.clone(),restAngle:config.angle??0,corner:1,progress:0,curl:0,hover:0,bend:0,sway:0,split:0,layers:[front,back]};
 root.userData.faceMaterial=front.mesh.material;
 for(const [layer,image] of [[front,artwork.front],[back,artwork.back]]){
  const hinge=new THREE.Group();hinge.name=layer.id+'-top-pin';hinge.position.y=-h*.104;root.add(hinge);
  hinge.add(layer.mesh);layer.mesh.position.y=h*.104;layer.hinge=hinge;
  const positions=layer.mesh.geometry.attributes.position;positions.array.set(layer.base);positions.needsUpdate=true;
  layer.mesh.geometry.computeVertexNormals();layer.mesh.geometry.computeBoundingSphere();
  const thickness=.012,wallGeometry=badgeWalls(image,w,h,thickness);wallGeometry.translate(0,-h/2,-thickness/2);
  const wall=new THREE.Mesh(wallGeometry,new THREE.MeshStandardMaterial({color:layer===front?0x7b8183:0xa7a9a4,metalness:layer===front?.65:.02,roughness:.68,side:THREE.DoubleSide}));
  wall.name='about-rigid-edge';wall.castShadow=true;layer.mesh.add(wall);
  const reverse=layer.mesh.children.find(o=>o.material?.side===THREE.BackSide);if(reverse)reverse.position.z=-thickness;
  layer.mesh.traverse(part=>{part.userData.pageId='about';part.userData.aboutLayer=layer.id;});
 }
 const place=()=>{
  // Both boards swing about the centre of the original upper eyelet.
  front.mesh.position.x=back.mesh.position.x=0;
  front.hinge.rotation.z=page.split*.20;back.hinge.rotation.z=-page.split*.20;
  front.mesh.rotation.y=back.mesh.rotation.y=0;
 };
 page.gather=()=>{page.split=0;page.splitVelocity=0;place();};
 page.deform=(progress,curl=0)=>{
  page.progress=progress;page.curl=curl;
  if(progress>0||Math.abs(curl)>.001)page.gather();
  root.rotation.x=-progress*Math.PI*.90-curl*.12;
  // Rigid rotation only: neither board's vertices can curl or ripple.
  for(const layer of page.layers){layer.progress=progress;layer.curl=curl;}
 };
 page.updateLayers=(dt,active,reduce)=>{
  const target=active||page.progress>0||reduce?0:page.hover;
  const next=settle(page.split,page.splitVelocity??0,target,dt,target?10:8);
  page.split=reduce?0:next.value;page.splitVelocity=reduce?0:next.velocity;
  if(Math.abs(page.split-target)<.001)page.split=target;
  place();
 };
 page.containsHit=(uv,object)=>{
  const layer=page.layers.find(l=>l.id===object?.userData.aboutLayer);
  if(!layer||!uv)return false;
  const {mask}=layer;
  const x=THREE.MathUtils.clamp(Math.floor(uv.x*mask.width),0,mask.width-1),y=THREE.MathUtils.clamp(Math.floor((1-uv.y)*mask.height),0,mask.height-1);
  return mask.data[(y*mask.width+x)*4+3]>=115;
 };
 page.deform(0);return page;
}
