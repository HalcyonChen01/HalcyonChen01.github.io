import * as THREE from 'three';

const clamp=THREE.MathUtils.clamp;

// Keep the supplied lettering alpha exactly. Bake the chrome light/dark bands
// into its colour so text stays legible at every environment reflection angle.
export function bakedChrome(source,{bevel=4}={}) {
 const c=document.createElement('canvas');c.width=source.naturalWidth||source.width;c.height=source.naturalHeight||source.height;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0,c.width,c.height);
 const pixels=ctx.getImageData(0,0,c.width,c.height),a=pixels.data,w=c.width,h=c.height;
 const distance=new Float32Array(w*h);
 for(let i=0;i<distance.length;i++)distance[i]=a[i*4+3]>30?10000:0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;if(!distance[i])continue;
  if(x)distance[i]=Math.min(distance[i],distance[i-1]+1);
  if(y)distance[i]=Math.min(distance[i],distance[i-w]+1);
  if(x&&y)distance[i]=Math.min(distance[i],distance[i-w-1]+1.414);
 }
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){
  const i=y*w+x;if(!distance[i])continue;
  if(x<w-1)distance[i]=Math.min(distance[i],distance[i+1]+1);
  if(y<h-1)distance[i]=Math.min(distance[i],distance[i+w]+1);
  if(x<w-1&&y<h-1)distance[i]=Math.min(distance[i],distance[i+w+1]+1.414);
 }
 const stops=[[0,88],[.13,228],[.22,250],[.29,104],[.36,64],[.49,184],[.59,244],[.68,119],[.80,202],[.92,246],[1,88]];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;if(!a[i*4+3])continue;
  const dy=(distance[Math.min(h-1,y+1)*w+x]-distance[Math.max(0,y-1)*w+x]);
  const t=((y/h*2.2+x/w*.10+dy*.025)%1+1)%1;
  let light=180;
  for(let j=1;j<stops.length;j++)if(t<=stops[j][0]){const [p,v]=stops[j-1],[q,u]=stops[j];light=v+(u-v)*(t-p)/(q-p);break;}
  const edge=clamp(distance[i]/bevel,0,1);
  light=light*(.64+.36*edge)+(1-edge)*18;
  a[i*4]=clamp(light*.96,0,255);a[i*4+1]=clamp(light,0,255);a[i*4+2]=clamp(light*1.035,0,255);
 }
 ctx.putImageData(pixels,0,0);
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return map;
}

// One front, one back and continuous cutout walls avoid the striped silhouette
// made by stacking repeated PNG faces through the thickness.
export function badgeWalls(image,width,height,depth=.026) {
 const c=document.createElement('canvas');c.width=384;c.height=Math.max(1,Math.round(384*height/width));
 const ctx=c.getContext('2d');ctx.drawImage(image,0,0,c.width,c.height);const mask=ctx.getImageData(0,0,c.width,c.height);
 const filled=(x,y)=>x>=0&&y>=0&&x<c.width&&y<c.height&&mask.data[(y*c.width+x)*4+3]>70;
 const positions=[];
 const quad=(x,y,xx,yy)=>{
  const a=[(x/c.width-.5)*width,(.5-y/c.height)*height],b=[(xx/c.width-.5)*width,(.5-yy/c.height)*height];
  for(const [p,z]of [[a,-depth/2],[a,depth/2],[b,depth/2],[a,-depth/2],[b,depth/2],[b,-depth/2]])positions.push(p[0],p[1],z);
 };
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(filled(x,y)){
  if(!filled(x,y-1))quad(x,y,x+1,y);if(!filled(x+1,y))quad(x+1,y,x+1,y+1);
  if(!filled(x,y+1))quad(x+1,y+1,x,y+1);if(!filled(x-1,y))quad(x,y+1,x,y);
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();return geometry;
}
