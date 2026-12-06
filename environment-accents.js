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

export function ribbonGeometry(length,width,phase=0){
 const positions=[],colors=[],indices=[],segments=72;
 const stops=[new THREE.Color('#7bcfce'),new THREE.Color('#e0e7d3'),new THREE.Color('#db8faf'),new THREE.Color('#779cdb')];
 for(let i=0;i<=segments;i++){
  const t=i/segments,a=t*Math.PI*3+phase;
  const center=new THREE.Vector3((t-.5)*length,Math.sin(a)*.14+Math.cos(t*Math.PI)*.08,Math.cos(a)*.13);
  const across=new THREE.Vector3(0,Math.cos(a*.6),Math.sin(a*.6)).multiplyScalar(width*(.3+.7*Math.sin(Math.PI*t))*.5);
  const c=stops[Math.min(2,Math.floor(t*3))].clone().lerp(stops[Math.min(3,Math.floor(t*3)+1)],(t*3)%1);
  for(const side of [-1,1]){positions.push(...center.clone().addScaledVector(across,side).toArray());colors.push(...c.toArray());}
  if(i<segments){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
 g.userData.rest=new Float32Array(g.attributes.position.array);return g;
}

export function mountEnvironmentAccents(group,ornaments){
 const material=new THREE.MeshPhysicalMaterial({vertexColors:true,metalness:.44,roughness:.28,clearcoat:.8,clearcoatRoughness:.22,iridescence:.55,iridescenceIOR:1.3,side:THREE.DoubleSide,envMapIntensity:.72});
 const ribbons=[[-2.25,.91,-.7,1.05,.034,-.28],[2.85,.73,-.6,1.16,.041,.7],[-2.55,-1.49,-.4,.79,.030,-.55]].map(([x,y,z,length,width,angle],i)=>{
  const ribbon=new THREE.Mesh(ribbonGeometry(length,width,i*.9),material);ribbon.name=`wind-ribbon-${i+1}`;
  ribbon.position.set(x,y,z);ribbon.rotation.z=angle;ribbon.userData.origin=ribbon.position.clone();ribbon.userData.angle=angle;group.add(ribbon);return ribbon;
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
