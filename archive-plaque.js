import * as THREE from 'three';
import {surfaceGrain} from './surface-materials.js';
import {archiveMetalArtwork} from './reference-finishes.js';

const clamp=THREE.MathUtils.clamp;

// Trace the supplied artwork's silhouette, including its punched hanging hole.
// The photo reference supplies the material direction; no photographic backdrop
// is baked into this solid model.
export function plaqueShape(mask,width,height) {
 const cols=192,rows=Math.round(cols*height/width),edges=new Map();
 const filled=(x,y)=>{
  if(x<0||y<0||x>=cols||y>=rows)return false;
  const px=Math.min(mask.width-1,Math.floor((x+.5)/cols*mask.width));
  const py=Math.min(mask.height-1,Math.floor((y+.5)/rows*mask.height));
  return mask.data[(py*mask.width+px)*4+3]>=115;
 };
 const key=(x,y)=>`${x},${y}`;
 const add=(x,y,xx,yy)=>{const k=key(x,y);if(!edges.has(k))edges.set(k,[]);edges.get(k).push([xx,yy]);};
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  if(!filled(x,y))continue;
  if(!filled(x,y-1))add(x,y,x+1,y);
  if(!filled(x+1,y))add(x+1,y,x+1,y+1);
  if(!filled(x,y+1))add(x+1,y+1,x,y+1);
  if(!filled(x-1,y))add(x,y+1,x,y);
 }
 const loops=[];
 while(edges.size){
  const start=edges.keys().next().value;let current=start,points=[],closed=false;
  for(let n=0;n<cols*rows*4;n++){
   points.push(current.split(',').map(Number));
   const options=edges.get(current);if(!options?.length)break;
   const next=options.pop();if(!options.length)edges.delete(current);
   current=key(...next);if(current===start){closed=true;break;}
  }
  if(!closed||points.length<4)continue;
  points=points.filter((p,i,all)=>{
   const a=all[(i+all.length-1)%all.length],b=all[(i+1)%all.length];
   return (p[0]-a[0])*(b[1]-p[1])!==(p[1]-a[1])*(b[0]-p[0]);
  }).map(([x,y])=>new THREE.Vector2((x/cols-.5)*width,-y/rows*height));
  const area=THREE.ShapeUtils.area(points);if(Math.abs(area)>width*height*.00025)loops.push({points,area});
 }
 loops.sort((a,b)=>Math.abs(b.area)-Math.abs(a.area));
 const fallback=[new THREE.Vector2(-width/2,0),new THREE.Vector2(width/2,0),new THREE.Vector2(width/2,-height),new THREE.Vector2(-width/2,-height)];
 const shape=new THREE.Shape(loops[0]?.points??fallback);
 for(const loop of loops.slice(1))if(Math.sign(loop.area)!==Math.sign(loops[0].area))shape.holes.push(new THREE.Path(loop.points));
 return shape;
}

export function silverInk(artwork) {
 const c=document.createElement('canvas');c.width=artwork.naturalWidth;c.height=artwork.naturalHeight;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(artwork,0,0);
 const pixels=ctx.getImageData(0,0,c.width,c.height);
 for(let i=0;i<pixels.data.length;i+=4){
  const r=pixels.data[i],g=pixels.data[i+1],b=pixels.data[i+2],y=Math.floor(i/4/c.width)/c.height;
  const white=clamp((Math.min(r,g,b)-170)/60,0,1)*(1-clamp((Math.max(r,g,b)-Math.min(r,g,b)-30)/80,0,1));
  const pink=clamp((Math.min(r,b)-g-12)/55,0,1);
  pixels.data[i+3]*=y<.49?white:pink;
  pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=255;
 }
 ctx.putImageData(pixels,0,0);
 const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
 return texture;
}

export class PlaqueDynamics {
 constructor(page,depth) {
  this.page=page;this.depth=depth;this.angles=new THREE.Vector2();this.velocity=new THREE.Vector2();this.target=new THREE.Vector2();this.dragging=false;this.pointerId=null;this.contacts=0;this.time=0;
  this.plane=new THREE.Plane();this.grab=new THREE.Vector3();this.startPoint=new THREE.Vector3();this.startAngles=new THREE.Vector2();
 }
 apply(){
  const p=this.page;
  p.mesh.rotation.set(-p.progress*Math.PI*.90-p.curl*.12+this.angles.x,0,p.restAngle+p.sway*p.hover+this.angles.y);
 }
 start(event,raycaster,camera){
  const center=this.page.mesh.localToWorld(new THREE.Vector3(0,-this.page.height/2,0));
  this.plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()),center);
  if(!raycaster.ray.intersectPlane(this.plane,this.startPoint))return false;
  this.startAngles.copy(this.angles);this.target.copy(this.angles);this.dragging=true;this.pointerId=event.pointerId;return true;
 }
 move(event,raycaster){
  if(event.pointerId!==this.pointerId||!raycaster.ray.intersectPlane(this.plane,this.grab))return;
  const delta=this.grab.clone().sub(this.startPoint);
  this.target.set(clamp(this.startAngles.x-delta.y*.4,-.20,.22),clamp(this.startAngles.y+delta.x*.65,-.36,.36));
 }
 end(event){if(event&&event.pointerId!==this.pointerId)return;this.dragging=false;this.pointerId=null;this.target.set(0,0);}
 reset(){this.end();this.angles.set(0,0);this.velocity.set(0,0);this.apply();}
 update(dt,keychain,reducedMotion=false){
  const h=Math.min(.05,Math.max(0,dt)),steps=Math.max(1,Math.ceil(h/(1/120))),step=h/steps;
  this.time+=h;
  if(!this.dragging){const hover=reducedMotion?0:(this.page.hover??0);this.target.set(Math.sin(this.time*1.45)*.034*hover,Math.sin(this.time*1.8)*.16*hover);}
  for(let n=0;n<steps;n++){
   const stiffness=this.dragging?55:16,damping=this.dragging?12:5.8;
   for(const axis of ['x','y']){
    this.velocity[axis]+=((this.target[axis]-this.angles[axis])*stiffness-this.velocity[axis]*damping)*step;
    this.angles[axis]+=this.velocity[axis]*step;
   }
   this.angles.x=clamp(this.angles.x,-.20,.24);this.angles.y=clamp(this.angles.y,-.40,.40);
   // A rear contact plane keeps the solid plaque in front of the paper stack.
   const clearance=this.page.origin.z-.215-this.depth/2;
   const rearReach=Math.sin(Math.max(0,this.angles.x))*this.page.height;
   if(rearReach>clearance){this.angles.x=Math.asin(Math.max(0,clearance)/this.page.height);this.velocity.x=-Math.abs(this.velocity.x)*.14;this.contacts++;}
  }
  if(reducedMotion&&!this.dragging){this.angles.set(0,0);this.velocity.set(0,0);}
  this.apply();
  if(keychain?.root.visible)this.collide(keychain);
 }
 collide(keychain){
  const {page}=this,plaque=page.mesh;
  plaque.updateWorldMatrix(true,false);keychain.root.updateWorldMatrix(true,false);
  for(const body of keychain.physics.bodies){
   if(!body.weight)continue;
   const local=plaque.worldToLocal(keychain.root.localToWorld(body.position.clone()));
   const near=new THREE.Vector3(clamp(local.x,-page.width/2,page.width/2),clamp(local.y,-page.height,0),clamp(local.z,-this.depth/2,this.depth/2));
   // Honour holes and the cut silhouette even though the contact proxy is a box.
   const uv=new THREE.Vector2(near.x/page.width+.5,1+near.y/page.height);
   if(!page.contains(uv))continue;
   const delta=local.clone().sub(near),distance=delta.length(),radius=body.radius*.78;
   if(distance>=radius)continue;
   if(distance<1e-7)delta.set(0,0,local.z<0?-1:1);else delta.divideScalar(distance);
   const amount=Math.min(.022,(radius-distance)*.24);
   const worldNormal=delta.clone().transformDirection(plaque.matrixWorld);
   if(body!==keychain.physics.dragged){
    const correction=keychain.root.worldToLocal(plaque.localToWorld(local.clone().addScaledVector(delta,amount))).sub(body.position);
    body.position.add(correction);body.previous.addScaledVector(correction,.82);
   }
   // Contact response is deliberately soft and clamped to prevent jitter.
   const localNormal=worldNormal.transformDirection(plaque.parent.matrixWorld.clone().invert());
   this.velocity.x=clamp(this.velocity.x-localNormal.z*amount*1.4,-.65,.65);
   this.velocity.y=clamp(this.velocity.y-localNormal.x*amount*2,-.85,.85);
   this.contacts++;
  }
 }
}

export function createArchivePlaque(rig,config,artwork) {
 const width=config.width,height=width*artwork.naturalHeight/artwork.naturalWidth,depth=.028;
 const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*height/width);
 const ctx=c.getContext('2d');ctx.drawImage(artwork,0,0,c.width,c.height);const mask=ctx.getImageData(0,0,c.width,c.height);
 const shape=plaqueShape(mask,width,height);
 const geometry=new THREE.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:true,bevelSegments:2,bevelSize:.003,bevelThickness:.003,curveSegments:8});geometry.translate(0,0,-depth/2);
 const material=new THREE.MeshPhysicalMaterial({color:0xbfc9cc,roughness:.27,metalness:.88,transmission:0,thickness:depth,ior:1.46,clearcoat:.9,clearcoatRoughness:.15,transparent:false,opacity:1,depthWrite:true,envMapIntensity:1.2,bumpMap:surfaceGrain(),bumpScale:.0002});
 const edge=new THREE.MeshPhysicalMaterial({color:0xdce6e9,metalness:1,roughness:.20,transmission:0,thickness:depth,ior:1.46,clearcoat:1,transparent:true,opacity:.78});
 const mesh=new THREE.Mesh(geometry,[material,edge]);mesh.name='archive';mesh.position.set(config.x,config.top,config.depth);mesh.rotation.z=config.angle??0;mesh.receiveShadow=true;rig.add(mesh);
 const inkMap=new THREE.CanvasTexture(archiveMetalArtwork(artwork));inkMap.colorSpace=THREE.SRGBColorSpace;inkMap.anisotropy=4;
 const ink=new THREE.MeshBasicMaterial({map:inkMap,toneMapped:false,transparent:true,alphaTest:.06,depthWrite:false,side:THREE.DoubleSide});
 const label=new THREE.Mesh(new THREE.PlaneGeometry(width,height),ink);label.name='archive-silver-print';label.position.set(0,-height/2,depth/2+.0035);mesh.add(label);
 // ExtrudeGeometry generates its own UVs. Ray selection uses the original
 // silhouette in plaque-local coordinates rather than those construction UVs.
 const page={...config,width,height,depthThickness:depth,mesh,mask,restAngle:config.angle??0,origin:mesh.position.clone(),corner:1,progress:0,curl:0,hover:0,preview:label.material.map.image};
 page.contains=uv=>{
  if(uv.x<0||uv.x>1||uv.y<0||uv.y>1)return false;
  const x=clamp(Math.floor(uv.x*mask.width),0,mask.width-1),y=clamp(Math.floor((1-uv.y)*mask.height),0,mask.height-1);
  return mask.data[(y*mask.width+x)*4+3]>=115;
 };
 page.rigid=new PlaqueDynamics(page,depth);
 page.deform=(progress,curl=0)=>{page.progress=progress;page.curl=curl;page.rigid.apply();};
 page.hitUv=point=>{const local=mesh.worldToLocal(point.clone());return new THREE.Vector2(local.x/width+.5,1+local.y/height);};
 mesh.userData.solidArchive=true;
 // Match the scalar material convention used by navigation and restore.
 mesh.userData.faceMaterial=material;
 return page;
}
