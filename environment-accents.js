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
 const double={side:THREE.DoubleSide};
 const materials=[
  new THREE.MeshPhysicalMaterial({...double,vertexColors:true,metalness:.62,roughness:.23,clearcoat:.8,iridescence:.55,envMapIntensity:.72}),
  new THREE.MeshPhysicalMaterial({...double,color:0xa6dcd8,roughness:.20,metalness:0,transmission:.25,transparent:true,opacity:.82,depthWrite:false,thickness:.008,clearcoat:1,iridescence:.65}),
  new THREE.MeshPhysicalMaterial({...double,color:0xe1bd69,roughness:.24,metalness:.88,clearcoat:.45,envMapIntensity:.70}),
  new THREE.MeshStandardMaterial({...double,color:0x273b40,roughness:.64,metalness:.18}),
 ];
 ['iridescent-foil','transparent-film','brushed-gold','graphite-thread'].forEach((name,i)=>materials[i].name=name);
 return materials;
}

export function mountEnvironmentAccents(group,ornaments){
 const materials=ribbonMaterials();
 const placements=[
  [-2.02,.95,-.7,.62,.023,-.28,'coil',0],
  [2.62,.73,-.6,.62,.023,.90,'coil',0],
  [-1.95,-1.14,-.4,.62,.021,-.55,'loop',1],
  [2.65,1.12,-.65,.48,.019,-.70,'arc',2],
  [2.15,-.74,-.5,.60,.014,1.05,'coil',3],
  [-2.08,.10,-.6,.65,.022,1.16,'arc',2],
  [-1.80,-.24,-.55,.58,.012,1.35,'coil',3],
 ];
 const ribbons=placements.map(([x,y,z,length,width,angle,kind,material],i)=>{
  const ribbon=new THREE.Mesh(ribbonGeometry(length,width,i*.9,kind),materials[material]);ribbon.name=`wind-ribbon-${i+1}`;
  ribbon.position.set(x,y,z);ribbon.rotation.z=angle;ribbon.userData.origin=ribbon.position.clone();ribbon.userData.angle=angle;ribbon.userData.shape=kind;ribbon.userData.touch={hover:0,target:0,wave:0,spin:0,spinVel:0};group.add(ribbon);return ribbon;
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
 let lastFrame=-1,lastNow=0;
 function update(now,reduce=false){
  const t=reduce?0:now*.001,frame=reduce?-2:Math.floor(now/50);
  // Pointer response: hover makes a ribbon flutter harder, a tap sends a wave down it and a springy twist.
  const dt=Math.min(.05,Math.max(0,(now-lastNow)/1000));lastNow=now;
  let touched=false;
  for(const ribbon of ribbons){
   const k=ribbon.userData.touch;
   if(reduce){k.hover=k.wave=k.spin=k.spinVel=0;continue;}
   k.hover+=(k.target-k.hover)*(1-Math.exp(-6*dt));
   k.wave=Math.max(0,k.wave-dt*.9);
   k.spinVel+=(-k.spin*38-k.spinVel*5.5)*dt;k.spin+=k.spinVel*dt;
   if(k.hover>.002||k.wave>0||Math.abs(k.spin)>.001)touched=true;
  }
  if(frame!==lastFrame||touched){
   lastFrame=frame;
   for(const [i,ribbon]of ribbons.entries()){
    const p=ribbon.geometry.attributes.position,rest=ribbon.geometry.userData.rest,k=ribbon.userData.touch;
    const gain=1+k.hover*2.2,wave=k.wave,front=1-wave;
    for(let j=0;j<p.count;j++){
     const u=Math.floor(j/2)/(p.count/2-1),envelope=Math.sin(Math.PI*u);
     const pulse=wave>0?Math.exp(-Math.pow((u-front)*7,2))*wave*.09:0;
     p.setXYZ(j,rest[j*3],rest[j*3+1]+(reduce?0:Math.sin(t*(.72+k.hover*1.6)+u*4+i)*.022*envelope*gain+pulse*Math.sin(u*18-t*9)),rest[j*3+2]+(reduce?0:Math.cos(t*(.54+k.hover*1.4)+u*5+i)*.028*envelope*gain+pulse));
    }
    p.needsUpdate=true;ribbon.geometry.computeVertexNormals();ribbon.geometry.computeBoundingSphere();
    ribbon.position.copy(ribbon.userData.origin);ribbon.rotation.z=ribbon.userData.angle+(reduce?0:Math.sin(t*.35+i)*.055+k.spin);
    if(!reduce)ribbon.position.y+=Math.sin(t*.42+i*2)*.025+k.hover*.03;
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
 const ray=new THREE.Vector3(),mid=new THREE.Vector3();
 // Nearest ribbon whose centre line passes within reach of the pointer ray.
 function hit(raycaster,reach=.1){
  let best=null;
  for(const [i,ribbon]of ribbons.entries()){
   const p=ribbon.geometry.attributes.position;ribbon.updateMatrixWorld();
   for(let j=0;j<p.count;j+=4){
    mid.fromBufferAttribute(p,j).add(ray.fromBufferAttribute(p,j+1)).multiplyScalar(.5).applyMatrix4(ribbon.matrixWorld);
    const d=raycaster.ray.distanceSqToPoint(mid);
    if(d<reach*reach){const distance=raycaster.ray.origin.distanceTo(mid);if(!best||distance<best.distance)best={kind:'ribbon',index:i,distance};}
   }
  }
  return best;
 }
 function hover(index){for(const [i,ribbon]of ribbons.entries())ribbon.userData.touch.target=i===index?1:0;}
 function poke(index){const k=ribbons[index]?.userData.touch;if(!k)return;k.wave=1;k.spinVel+=(index%2?-1:1)*2.4;}
 update(0,true);return {ribbons,glints,halos,update,hit,hover,poke};
}
