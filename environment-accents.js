import * as THREE from 'three';

function lightTexture(cross=false){
 const size=96,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x-size/2)/(size/2),v=(y-size/2)/(size/2),r=Math.hypot(u,v),i=(y*size+x)*4;
  const halo=Math.exp(-r*r*(cross?22:8))*(1-THREE.MathUtils.smoothstep(r,.55,1));
  const rays=cross?Math.max(Math.exp(-Math.abs(u)*110-Math.abs(v)*4),Math.exp(-Math.abs(v)*110-Math.abs(u)*4))*.8:0;
  data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(Math.min(1,halo+rays)*255);
 }
 const texture=new THREE.DataTexture(data,size,size);texture.needsUpdate=true;texture.magFilter=texture.minFilter=THREE.LinearFilter;return texture;
}

export function ribbonGeometry(length,width,phase=0,kind='flutter'){
 const positions=[],colors=[],uv=[],indices=[],segments=96;
 const stops=[new THREE.Color('#7bcfce'),new THREE.Color('#e0e7d3'),new THREE.Color('#db8faf'),new THREE.Color('#779cdb')];
 const point=t=>{
  const x=(t-.5)*length,a=t*Math.PI*6+phase;
  if(kind==='coil')return new THREE.Vector3(x,Math.sin(a)*.11,Math.cos(a)*.11);
  if(kind==='loop')return new THREE.Vector3(x*.45+Math.sin(t*Math.PI*2)*length*.26,Math.cos(t*Math.PI*2)*.17,Math.sin(t*Math.PI*4)*.05);
  if(kind==='arc')return new THREE.Vector3(x,Math.sin(t*Math.PI)*.22,Math.sin(t*Math.PI*2+phase)*.06);
  if(kind==='zigzag')return new THREE.Vector3(x,Math.asin(Math.sin(t*Math.PI*6))*.055,Math.cos(t*Math.PI*3)*.035);
  if(kind==='streamer')return new THREE.Vector3(x,Math.sin(t*Math.PI*1.3+phase)*.055,Math.sin(t*Math.PI*2)*.12);
  return new THREE.Vector3(x,Math.sin(t*Math.PI*3+phase)*.14+Math.cos(t*Math.PI)*.08,Math.cos(t*Math.PI*3+phase)*.13);
 };
 for(let i=0;i<=segments;i++){
  const t=i/segments,center=point(t),tangent=point(Math.min(1,t+.001)).sub(point(Math.max(0,t-.001))).normalize();
  const normal=new THREE.Vector3().crossVectors(new THREE.Vector3(0,0,1),tangent).normalize(),binormal=new THREE.Vector3().crossVectors(tangent,normal);
  const twist=kind==='coil'?t*Math.PI*.75:Math.sin(t*Math.PI*2+phase)*.75;
  const across=normal.multiplyScalar(Math.cos(twist)).addScaledVector(binormal,Math.sin(twist)).multiplyScalar(width*(.55+.45*Math.sin(Math.PI*t))*.5);
  const ct=Math.min(2.99999,t*3),ci=Math.floor(ct),c=stops[ci].clone().lerp(stops[ci+1],ct-ci);
  for(const side of [-1,1]){positions.push(...center.clone().addScaledVector(across,side).toArray());colors.push(...c.toArray());uv.push(t,(side+1)/2);}
  if(i<segments){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 g.userData.rest=new Float32Array(g.attributes.position.array);g.userData.kind=kind;return g;
}

function ribbonMaterials(){
 const pixels=new Uint8Array(64*8*4);
 for(let y=0;y<8;y++)for(let x=0;x<64;x++){
  const i=(y*64+x)*4,white=(Math.floor(x/8)+Math.floor(y/4))%2===0;
  pixels[i]=white?239:30;pixels[i+1]=white?239:39;pixels[i+2]=white?228:48;pixels[i+3]=255;
 }
 const checks=new THREE.DataTexture(pixels,64,8);checks.needsUpdate=true;checks.colorSpace=THREE.SRGBColorSpace;checks.magFilter=THREE.NearestFilter;checks.wrapS=THREE.RepeatWrapping;checks.repeat.x=2;
 const double={side:THREE.DoubleSide};
 const materials=[
  new THREE.MeshPhysicalMaterial({...double,vertexColors:true,metalness:.44,roughness:.28,clearcoat:.8,iridescence:.55,envMapIntensity:.72}),
  new THREE.MeshStandardMaterial({...double,color:0xd88a9b,roughness:.42,metalness:.16}),
  new THREE.MeshPhysicalMaterial({...double,color:0xa6dcd8,roughness:.20,metalness:0,transmission:.25,transparent:true,opacity:.82,depthWrite:false,thickness:.008,clearcoat:1,iridescence:.65}),
  new THREE.MeshStandardMaterial({...double,color:0x3869cd,roughness:.83,metalness:0}),
  new THREE.MeshStandardMaterial({...double,map:checks,roughness:.62,metalness:.06}),
  new THREE.MeshPhysicalMaterial({...double,color:0xe1bd69,roughness:.24,metalness:.88,clearcoat:.45,envMapIntensity:.70}),
  new THREE.MeshStandardMaterial({...double,color:0x273b40,roughness:.72,metalness:.08}),
 ];
 ['iridescent-foil','rose-satin','transparent-film','cobalt-paper','checker-paper','brushed-gold','graphite-thread'].forEach((name,i)=>materials[i].name=name);
 return materials;
}

export function mountEnvironmentAccents(group,ornaments){
 const materials=ribbonMaterials();
 const placements=[
  [-2.25,.91,-.7,1.05,.032,-.28,'coil',0],
  [2.85,.73,-.6,1.16,.047,.7,'flutter',1],
  [-2.55,-1.10,-.4,.79,.027,-.55,'loop',2],
  [3.32,1.10,-.65,.65,.034,-.65,'zigzag',3],
  [2.95,-.75,-.5,.78,.056,-.35,'streamer',4],
  [-3.24,.05,-.6,.86,.026,1.1,'arc',5],
  [-2.03,-.22,-.55,.71,.016,1.35,'coil',6],
 ];
 const ribbons=placements.map(([x,y,z,length,width,angle,kind,material],i)=>{
  const ribbon=new THREE.Mesh(ribbonGeometry(length,width,i*.9,kind),materials[material]);ribbon.name=`wind-ribbon-${i+1}`;
  ribbon.position.set(x,y,z);ribbon.rotation.z=angle;ribbon.userData.origin=ribbon.position.clone();ribbon.userData.angle=angle;ribbon.userData.shape=kind;group.add(ribbon);return ribbon;
 });
 const starMap=lightTexture(true),haloMap=lightTexture();
 const glints=[0,4,2,5].map((ball,i)=>{
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:starMap,color:i%2?0xe3efff:0xfff9e3,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  sprite.name=`local-glint-${i+1}`;sprite.scale.setScalar(i<2?.14:.09);sprite.userData.ball=ball;group.add(sprite);return sprite;
 });
 const halos=[0,4].map(ball=>{
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:haloMap,color:0xc6e9ff,transparent:true,opacity:.09,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  sprite.name='local-reflection-glow';sprite.scale.setScalar(.34);sprite.userData.ball=ball;group.add(sprite);return sprite;
 });
 let lastFrame=-1;
 function update(now,reduce=false){
  const t=reduce?0:now*.001,frame=reduce?-2:Math.floor(now/50);
  if(frame!==lastFrame){
   lastFrame=frame;
   for(const [i,ribbon]of ribbons.entries()){
    const p=ribbon.geometry.attributes.position,rest=ribbon.geometry.userData.rest;
    for(let j=0;j<p.count;j++){
     const u=Math.floor(j/2)/(p.count/2-1),envelope=Math.sin(Math.PI*u);
     p.setXYZ(j,rest[j*3],rest[j*3+1]+(reduce?0:Math.sin(t*.72+u*4+i)*.022*envelope),rest[j*3+2]+(reduce?0:Math.cos(t*.54+u*5+i)*.028*envelope));
    }
    p.needsUpdate=true;ribbon.geometry.computeVertexNormals();ribbon.geometry.computeBoundingSphere();
    ribbon.position.copy(ribbon.userData.origin);ribbon.rotation.z=ribbon.userData.angle+(reduce?0:Math.sin(t*.35+i)*.055);
    if(!reduce)ribbon.position.y+=Math.sin(t*.42+i*2)*.025;
   }
  }
  for(const [i,sprite]of glints.entries()){
   const ball=ornaments[sprite.userData.ball];sprite.position.copy(ball.position).add(new THREE.Vector3(-ball.scale.x*.3,ball.scale.x*.42,ball.scale.x*.85));
   // Isolated slow glints, not a screen-wide bloom or flashing overlay.
   sprite.material.opacity=reduce?.23:.08+Math.pow(Math.max(0,Math.sin(t*.62+i*1.9)),12)*.58;
   sprite.material.rotation=reduce?0:Math.sin(t*.22+i)*.1;
  }
  for(const sprite of halos){sprite.position.copy(ornaments[sprite.userData.ball].position);sprite.material.opacity=reduce?.07:.07+.025*Math.sin(t*.5+sprite.userData.ball);}
 }
 update(0,true);return {ribbons,glints,halos,update};
}
