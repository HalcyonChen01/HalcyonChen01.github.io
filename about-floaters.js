// What floats around the About page, and where. Places are measured from the portrait (p) and the text block (c),
// so the arrangement follows the layout; "small" is the one-column layout, and things without it stay away there.
// "over" may rest lightly on the words; everything else is kept off them.
import * as THREE from 'three';

const side=(c,W)=>Math.min(c.right+Math.max((W-c.right)/2,34),W-6);
export const aboutPlan={
 solids:[
  {shape:'lake',r:46,wide:p=>[p.left-8,p.bottom-34],small:p=>[p.right-4,p.bottom-18]},
  {shape:'mirror',r:25,over:true,wide:(p,c)=>[c.left-20,c.top+c.height*.425],small:(p)=>[p.left+6,p.top+46]},
  {shape:'coast',r:27,wide:(p,c,W)=>[side(c,W)+6,c.bottom-64]},
  {shape:'blue-star',r:34,wide:p=>[p.left-62,p.top+74],small:(p,c,W)=>[W-26,p.top+30]},
  {shape:'blue-star',r:21,over:true,wide:(p,c)=>[c.right-20,c.top+c.height*.335],small:(p,c)=>[c.right-4,c.top+c.height*.66]},
  {shape:'chrome-star',r:38,wide:(p,c)=>[c.right-76,c.top+26],small:(p,c,W)=>[W-44,c.top+26]},
 ],
 ribbons:[
  {kind:'coil',foil:0,size:130,angle:1.1,wide:p=>[p.left-84,p.top+270],small:p=>[p.left+4,p.bottom-60]},
  {kind:'coil',foil:1,size:120,angle:-.35,over:true,wide:(p,c)=>[c.left+c.width*.42,c.top+c.height*.895]},
  {kind:'arc',foil:2,size:120,angle:-.9,wide:(p,c,W)=>[side(c,W)+4,c.top+360]},
 ],
 bubbles:[
  {r:38,wide:p=>[p.left+p.width*.2,p.top-6],small:p=>[p.left+p.width*.3,p.top+10]},
  {r:30,wide:p=>[p.right-30,p.bottom-6],small:p=>[p.left+p.width*.62,p.bottom-6]},
  {r:36,over:true,wide:(p,c)=>[c.right-74,c.top+c.height*.575],small:(p,c)=>[c.right-62,c.top+c.height*.46]},
  {r:30,over:true,wide:(p,c)=>[c.nameRight-14,c.top+38]},
  {r:22,wide:p=>[p.left-88,p.top+420]},
 ],
};

function blueStar(){
 const outline=new THREE.Shape();
 for(let i=0;i<16;i++){const a=Math.PI/2+i*Math.PI/8,r=i%2?.39:1;outline[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}
 outline.closePath();const g=new THREE.ExtrudeGeometry(outline,{depth:.14,bevelEnabled:true,bevelSize:.025,bevelThickness:.03,bevelSegments:2});g.translate(0,0,-.07);return g;
}
function wireStar(){
 const points=[];for(let i=0;i<=10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.46:1;points.push(new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,0).multiplyScalar(.89));}
 return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,false,'centripetal',.1),140,.11,12,false);
}

// The calendar page's own pieces: scenery spheres, mirror sphere, blue paper star and the keychain's silver star.
export function createAboutSolids({renderer,scene,own}){
 const url=name=>new URL('./assets/environment/'+name,import.meta.url).href,loader=new THREE.TextureLoader();
 const mirror=own(new THREE.MeshPhysicalMaterial({color:0xe5eaee,metalness:1,roughness:.22,clearcoat:0})),chrome=own(new THREE.MeshStandardMaterial({color:0xdde6f4,metalness:1,roughness:.16,envMapIntensity:1.25}));
 const scenery=file=>{const map=loader.load(url(file));map.colorSpace=THREE.SRGBColorSpace;map.wrapS=THREE.RepeatWrapping;map.anisotropy=4;return own(new THREE.MeshPhysicalMaterial({map,color:0xf4f7fa,roughness:.13,metalness:.08,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.52}));};
 const blue=own(new THREE.MeshPhysicalMaterial({color:0x203bba,roughness:.42,metalness:.1,clearcoat:.5}));
 loader.load(url('alpine-meadow.webp'),photo=>{
  photo.colorSpace=THREE.SRGBColorSpace;photo.mapping=THREE.EquirectangularReflectionMapping;
  const room=new THREE.Scene(),lamp=new THREE.MeshBasicMaterial({color:new THREE.Color(2.8,2.9,3),side:THREE.DoubleSide});room.background=photo;room.backgroundIntensity=.5;
  for(const [x,y,z,w,h]of [[.3,1.6,7,4,2.6],[-3,4,6,5,3],[5,2,3,3,4],[0,6,-3,5,2],[-5,-1,3,2,4]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),lamp);m.position.set(x,y,z);m.lookAt(0,0,0);room.add(m);}
  const pmrem=new THREE.PMREMGenerator(renderer),map=pmrem.fromScene(room,.02).texture;pmrem.dispose();photo.dispose();
  [mirror,chrome].forEach(m=>{m.envMap=map;m.needsUpdate=true;});
 });
 const ball=new THREE.SphereGeometry(1,48,32),flat=blueStar(),wire=wireStar();
 const looks={mirror:[ball,mirror],lake:[ball,scenery('probe-lake.png')],coast:[ball,scenery('probe-coast.png')],'blue-star':[flat,blue],'chrome-star':[wire,chrome]};
 const items=aboutPlan.solids.map(({shape,r,...place},i)=>{const m=new THREE.Mesh(...looks[shape]);m.frustumCulled=false;scene.add(m);return {m,shape,r,place,i:i+9,x:0,y:0,top:0,vx:0,vy:0,spin:0,sv:0};});
 return {items,
  show(on){items.forEach(o=>{o.m.visible=on&&!o.off;});},
  update(t,dt,H,scale,still){
   for(const o of items){
    o.m.visible=!o.off;if(o.off)continue;
    o.sv*=Math.exp(-dt*1.5);o.spin+=(o.sv+o.vx*.004)*dt;
    const s=still?0:t,round=!o.shape.endsWith('star');
    o.m.position.set(o.x,H-o.y,-200);o.m.scale.setScalar(o.r*scale);
    if(round)o.m.rotation.set(Math.sin(s*.18+o.i)*.08,s*.12+o.i+o.spin,0);
    else o.m.rotation.set(Math.sin(s*.4+o.i)*.22,Math.sin(s*.33+o.i*2)*.5+o.spin,Math.sin(s*.27+o.i)*.16);
   }
  }};
}
