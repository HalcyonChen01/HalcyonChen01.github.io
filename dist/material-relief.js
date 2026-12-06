import * as THREE from 'three';

const clamp=THREE.MathUtils.clamp;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};

// The component masks follow the existing exploded-view photograph. Their
// bevels create actual raised surfaces; the source image adds fine detail.
const components=[
 [.282,.143,.579,.348,.020],[.689,.155,.875,.371,.018],
 [.289,.371,.592,.468,.014],[.328,.473,.569,.499,.006],
 [.284,.504,.624,.628,.017],[.166,.556,.266,.625,.015],
 [.665,.525,.825,.600,.014],[.206,.628,.312,.706,.014],
 [.365,.641,.610,.675,.012],[.654,.632,.784,.720,.012],
 [.304,.693,.577,.761,.014],[.206,.767,.744,.918,.022],
 [.170,.140,.238,.190,.015],[.186,.204,.235,.279,.015],
 [.610,.185,.635,.230,.012],[.603,.256,.642,.302,.013],
];
export function componentHeight(u,v) {
 let height=0;
 for(const [x0,y0,x1,y1,h] of components){
  const edge=Math.min(u-x0,x1-u,v-y0,y1-v);
  height=Math.max(height,smooth(0,.009,edge)*h);
 }
 return height;
}

export function normalPixels(heights,width,height,strength=2) {
 const pixels=new Uint8Array(width*height*4);
 const sample=(x,y)=>heights[clamp(y,0,height-1)*width+clamp(x,0,width-1)];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const dx=(sample(x+1,y)-sample(x-1,y))*strength;
  const dy=(sample(x,y+1)-sample(x,y-1))*strength;
  const length=Math.hypot(dx,dy,1),i=(y*width+x)*4;
  pixels[i]=Math.round((-dx/length*.5+.5)*255);
  pixels[i+1]=Math.round((dy/length*.5+.5)*255);
  pixels[i+2]=Math.round((1/length*.5+.5)*255);pixels[i+3]=255;
 }
 return pixels;
}

export function reliefTexture(image,{alpha=false,size=512,strength=4}={}) {
 const width=Math.min(size,image.naturalWidth||image.width),height=Math.max(1,Math.round(width*(image.naturalHeight||image.height)/(image.naturalWidth||image.width)));
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0,width,height);
 const data=context.getImageData(0,0,width,height).data,heights=new Float32Array(width*height);
 for(let i=0;i<heights.length;i++)heights[i]=alpha?data[i*4+3]/255:(data[i*4]*.2126+data[i*4+1]*.7152+data[i*4+2]*.0722)/255;
 const texture=new THREE.DataTexture(normalPixels(heights,width,height,strength),width,height,THREE.RGBAFormat);
 // DataTexture has a lower-left origin; the sampled source canvas has top-left.
 texture.flipY=true;texture.needsUpdate=true;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearFilter;
 return {normalMap:texture,heights,width,height};
}

export function raisedGrid(artwork,nx,ny) {
 const detail=reliefTexture(artwork,{size:512,strength:3}),heights=new Float32Array((nx+1)*(ny+1));
 for(let row=0;row<=ny;row++)for(let col=0;col<=nx;col++){
  const u=col/nx,v=row/ny,x=Math.min(detail.width-1,Math.round(u*(detail.width-1))),y=Math.min(detail.height-1,Math.round(v*(detail.height-1)));
  heights[row*(nx+1)+col]=componentHeight(u,v)+(detail.heights[y*detail.width+x]-.5)*.0012;
 }
 return {...detail,vertexHeights:heights};
}

export function mountPaperThickness(sheet,reverse,thickness=.014) {
 const front=sheet.mesh.geometry;
 reverse.geometry=front.clone();
 const perimeter=[];
 for(let c=0;c<=sheet.nx;c++)perimeter.push(c);
 for(let r=1;r<=sheet.ny;r++)perimeter.push(r*(sheet.nx+1)+sheet.nx);
 for(let c=sheet.nx-1;c>=0;c--)perimeter.push(sheet.ny*(sheet.nx+1)+c);
 for(let r=sheet.ny-1;r>0;r--)perimeter.push(r*(sheet.nx+1));
 const edgeGeometry=new THREE.BufferGeometry(),edgePositions=new Float32Array(perimeter.length*18);
 edgeGeometry.setAttribute('position',new THREE.BufferAttribute(edgePositions,3));
 const edge=new THREE.Mesh(edgeGeometry,new THREE.MeshStandardMaterial({color:0xb9bec0,roughness:.62,transparent:true,opacity:.75,side:THREE.DoubleSide}));
 edge.name='interactive-paper-thickness';sheet.mesh.add(edge);
 sheet.syncThickness=()=>{
  const p=front.attributes.position.array,n=front.attributes.normal.array,b=reverse.geometry.attributes.position.array;
  for(let i=0;i<p.length;i++)b[i]=p[i]-n[i]*thickness;
  reverse.geometry.attributes.position.needsUpdate=true;reverse.geometry.computeVertexNormals();reverse.geometry.computeBoundingSphere();
  let k=0;
  for(let j=0;j<perimeter.length;j++){
   const a=perimeter[j]*3,c=perimeter[(j+1)%perimeter.length]*3;
   for(const [array,index]of [[p,a],[b,a],[p,c],[p,c],[b,a],[b,c]])for(let q=0;q<3;q++)edgePositions[k++]=array[index+q];
  }
  edgeGeometry.attributes.position.needsUpdate=true;edgeGeometry.computeVertexNormals();edgeGeometry.computeBoundingSphere();
 };
 sheet.syncThickness();
}
