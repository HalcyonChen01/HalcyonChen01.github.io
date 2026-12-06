import * as THREE from 'three';
import {layout} from './calendar-layout.js';

export function createAboutLayers(rig,config,artwork,createSheet,deformSheet) {
 const root=new THREE.Group();root.name='about';root.position.set(config.x,config.top,config.depth);rig.add(root);
 const h=config.height,w=h*artwork.front.naturalWidth/artwork.front.naturalHeight*layout.aboutScaleX;
 const common={...config,x:0,top:0,width:w,height:h,bend:0,sway:0,cutout:true};
 const back=createSheet(root,{...common,id:'about-paper-layer',depth:-.009,style:'source-paper',artwork:'about-paper.png'},artwork.back);
 const front=createSheet(root,{...common,id:'about-metal-layer',depth:.009,style:'source-metal',artwork:'about-metal.png'},artwork.front);
 const page={...config,mesh:root,width:h*(config.layoutAspect??1873/2048),height:h,origin:root.position.clone(),restAngle:config.angle??0,corner:1,progress:0,curl:0,hover:0,bend:0,split:0,layers:[front,back]};
 root.userData.faceMaterial=front.mesh.material;
 for(const layer of page.layers)layer.mesh.traverse(part=>{
  part.userData.pageId='about';part.userData.aboutLayer=layer.id;
 });
 const place=()=>{
  front.mesh.position.x=page.split*.18;back.mesh.position.x=-page.split*.18;
  front.mesh.rotation.y=-page.split*.035;back.mesh.rotation.y=page.split*.035;
 };
 page.gather=()=>{page.split=0;place();};
 page.deform=(progress,curl=0)=>{
  page.progress=progress;page.curl=curl;
  if(progress>0||Math.abs(curl)>.001)page.gather();
  for(const layer of page.layers){layer.corner=page.corner;deformSheet(layer,progress,curl);}
 };
 page.updateLayers=(dt,active,reduce)=>{
  const target=active||page.progress>0||reduce?0:page.hover;
  page.split+=(target-page.split)*(reduce?1:1-Math.exp(-12*dt));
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
