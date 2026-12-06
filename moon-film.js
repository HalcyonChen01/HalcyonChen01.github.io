import * as THREE from 'three';
import {reliefTexture} from './material-relief.js';

function rounded(w,h,r) {
 const s=new THREE.Shape();s.moveTo(-w/2+r,-h/2);
 s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);
 s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);
 s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);
 s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return s;
}
function modelMesh(parent,geometry,material,x=0,y=0,z=0){
 const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
// Flatten the photographed film faces into UV textures while retaining the
// supplied grain, moon imagery and printed lettering. The hidden region of the
// rear film is filled from a visible blue resin patch, never from the front card.
const frontCorners=[[176,251],[779,279],[712,902],[96,839]];
const backCorners=[[338,619],[994,502],[1095,1097],[421,1154]];
function filmReferenceTexture(image,isBack) {
 const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;
 const source=document.createElement('canvas');source.width=iw;source.height=ih;
 const sourceContext=source.getContext('2d',{willReadFrequently:true});sourceContext.drawImage(image,0,0);
 const original=sourceContext.getImageData(0,0,iw,ih).data;
 const c=document.createElement('canvas');c.width=c.height=640;
 const ctx=c.getContext('2d'),pixels=ctx.getImageData(0,0,640,640),points=isBack?backCorners:frontCorners;
 const covered=(x,y)=>{
  let inside=false;
  for(let i=0,j=frontCorners.length-1;i<frontCorners.length;j=i++){
   const a=frontCorners[i],b=frontCorners[j];
   if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
 };
 for(let y=0;y<640;y++)for(let x=0;x<640;x++){
  const u=x/639,v=y/639;
  let sx=(1-u)*(1-v)*points[0][0]+u*(1-v)*points[1][0]+u*v*points[2][0]+(1-u)*v*points[3][0];
  let sy=(1-u)*(1-v)*points[0][1]+u*(1-v)*points[1][1]+u*v*points[2][1]+(1-u)*v*points[3][1];
  if(isBack&&covered(sx,sy)){sx=940+(x*13%55);sy=760+(y*7%85);}
  const a=(Math.min(ih-1,Math.max(0,Math.round(sy/1280*ih)))*iw+Math.min(iw-1,Math.max(0,Math.round(sx/1280*iw))))*4,b=(y*640+x)*4;
  pixels.data[b]=original[a];pixels.data[b+1]=original[a+1];pixels.data[b+2]=original[a+2];pixels.data[b+3]=255;
 }
 ctx.putImageData(pixels,0,0);const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return map;
}
export function createMoonFilm(image,chrome) {
 const group=new THREE.Group();group.name='double-moon-film';
 const front=new THREE.Group(),back=new THREE.Group();
 back.position.set(.045,-.085,-.025);back.rotation.z=.14;
 front.position.set(-.045,.045,.022);front.rotation.z=-.10;group.add(back,front);
 for(const [layer,isBack,w]of [[back,true,.55],[front,false,.53]]){
  const shape=rounded(w,w,.035);
  if(isBack){
   for(const y of [-w*.39,w*.39])for(let i=0;i<6;i++){
    const hole=new THREE.Path(),x=-w*.38+i*w*.152,r=.011;
    hole.absellipse(x,y,r,.017,0,Math.PI*2,false);shape.holes.push(hole);
   }
  }else{const hole=new THREE.Path();hole.absarc(w*.355,w*.355,.023,0,Math.PI*2,false);shape.holes.push(hole);}
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:.014,bevelEnabled:true,bevelSize:.006,bevelThickness:.004,bevelSegments:3,curveSegments:12});geometry.translate(0,0,-.007);
  const mat=new THREE.MeshPhysicalMaterial({color:isBack?0x2366a4:0xe0dacb,metalness:isBack?.32:.16,roughness:.29,clearcoat:1,clearcoatRoughness:.12,iridescence:isBack?.25:.08,transmission:isBack?.12:.04,thickness:.014});
  const uv=geometry.attributes.uv,p=geometry.attributes.position;
  for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/w+.5);
  uv.needsUpdate=true;
  const map=filmReferenceTexture(image,isBack);
  modelMesh(layer,geometry,[new THREE.MeshBasicMaterial({map,toneMapped:false}),mat]);
  if(!isBack)modelMesh(layer,new THREE.TorusGeometry(.025,.005,8,32),chrome,w*.355,w*.355,.012);
 }
 return group;
}

export function arBadgeTexture(){
 const c=document.createElement('canvas');c.width=1024;c.height=620;const ctx=c.getContext('2d');
 ctx.fillStyle='#d7dfed';ctx.strokeStyle='#bac7de';ctx.lineWidth=20;ctx.lineJoin='round';ctx.textAlign='center';
 ctx.font='bold italic 136px "Segoe Script","Brush Script MT",cursive';
 for(const [text,y]of [['Augmented',240],['Reality',440]]){ctx.strokeText(text,512,y,930);ctx.fillText(text,512,y,930);}
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 return {map,normalMap:reliefTexture(c,{alpha:true,size:768,strength:9}).normalMap};
}
