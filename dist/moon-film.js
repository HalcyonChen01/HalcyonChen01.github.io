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
function photoMap(image,box) {
 const canvas=document.createElement('canvas');canvas.width=image.naturalWidth||image.width;canvas.height=image.naturalHeight||image.height;
 const context=canvas.getContext('2d');context.filter='saturate(1.38) contrast(1.06)';context.drawImage(image,0,0);
 const [x,y,w,h]=box,map=new THREE.CanvasTexture(canvas);
 const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;
 map.repeat.set(w/iw,h/ih);map.offset.set(x/iw,1-(y+h)/ih);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;map.needsUpdate=true;return map;
}
function filmFrameTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const ctx=canvas.getContext('2d');
 const gradient=ctx.createLinearGradient(0,0,512,512);
 if(gradient?.addColorStop){for(const [p,c]of [[0,'#66d8ef'],[.18,'#2a71af'],[.43,'#8261a4'],[.69,'#af568c'],[.88,'#d5a14f'],[1,'#6fd9e6']])gradient.addColorStop(p,c);ctx.fillStyle=gradient;}
 else ctx.fillStyle='#8261a4';
 ctx.fillRect(0,0,512,512);const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;return map;
}
function filmText(back=false){
 const c=document.createElement('canvas');c.width=c.height=768;const ctx=c.getContext('2d');
 ctx.fillStyle=back?'#e2cd98':'#25292d';ctx.textAlign='left';ctx.font='24px monospace';
 if(back){ctx.fillText('19A     20     20A',45,735);}
 else{ctx.fillText('PROJECT ARCHIVE',48,68);ctx.fillText('MOON SERIES',48,99);ctx.font='21px monospace';ctx.fillText('000327',510,120);ctx.save();ctx.translate(721,280);ctx.rotate(Math.PI/2);ctx.fillText('MOON-01',0,0);ctx.restore();}
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;return map;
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
  const mat=new THREE.MeshPhysicalMaterial({color:isBack?0xada0b4:0xe0dacb,metalness:isBack?.32:.16,roughness:.29,clearcoat:1,clearcoatRoughness:.12,iridescence:isBack?.65:.08,transmission:isBack?.12:.04,thickness:.014});
  if(isBack){
   const uv=geometry.attributes.uv,p=geometry.attributes.position;
   for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/w+.5);
   uv.needsUpdate=true;
  }
  modelMesh(layer,geometry,isBack?[new THREE.MeshBasicMaterial({map:filmFrameTexture(),toneMapped:false}),mat]:mat);
  const map=photoMap(image,isBack?[585,638,355,305]:[226,430,385,345]);
  const photo=new THREE.MeshBasicMaterial({map,toneMapped:false});
  modelMesh(layer,new THREE.PlaneGeometry(w*.74,w*.67),photo,0,-.015,.012);
  modelMesh(layer,new THREE.PlaneGeometry(w*.98,w*.98),new THREE.MeshStandardMaterial({map:filmText(isBack),transparent:true,alphaTest:.03,depthWrite:false,roughness:.5}),0,0,.016);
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
