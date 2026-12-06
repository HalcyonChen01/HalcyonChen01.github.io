import * as THREE from 'three';

// Pigment and substrate changes only: source art, UVs and alpha stay intact.
export const palette = Object.freeze({blue:'#203BBA',cream:'#E2CD65',pearl:'#DFDCD0',green:'#AEC3AD',rose:'#A85D66'});
const rgbCache=new Map();
const rgb=hex=>{
 if(!rgbCache.has(hex))rgbCache.set(hex,hex.match(/[a-f\d]{2}/gi).map(n=>parseInt(n,16)));
 return rgbCache.get(hex);
};
const mix=(a,b,t)=>a+(b-a)*THREE.MathUtils.clamp(t,0,1);
const clamp=THREE.MathUtils.clamp;
let fiber,brushed;
export function surfaceGrain(kind='fiber') {
 if(kind==='brushed' && brushed)return brushed;
 if(kind!=='brushed' && fiber)return fiber;
 const c=document.createElement('canvas');c.width=c.height=512;
 const ctx=c.getContext('2d');
 let seed=2191;
 const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 ctx.fillStyle='#808080';ctx.fillRect(0,0,512,512);
 for(let i=0;i<18000;i++){
  const v=Math.round(95+random()*65);ctx.fillStyle=`rgb(${v},${v},${v})`;
  ctx.fillRect(random()*512,random()*512,kind==='brushed'?8+random()*70:.5+random()*4,kind==='brushed'?.4:.5+random());
 }
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;
 if(kind==='brushed')brushed=t;else fiber=t;
 return t;
}

export function mapPigment(id,r,g,b,y=0) {
 const l=.2126*r+.7152*g+.0722*b;
 let out=[r,g,b];
 const dye=(hex,amount,shade=1)=>{
  if(amount<=0)return;
  const target=rgb(hex);out=out.map((v,k)=>mix(v,target[k]*shade,amount));
 };
 if(id==='about'){
  const blue=clamp((b-r-12)/55,0,1)*clamp((b-g+5)/35,0,1);
  const yellow=clamp((Math.min(r,g)-b-22)/60,0,1);
  dye(palette.blue,blue,clamp(.72+l/350,.72,1.18));
  dye(palette.cream,yellow,clamp(.65+l/600,.7,1.08));
  if(r>165 && g>155 && b>130 && Math.max(r,g,b)-Math.min(r,g,b)<65)dye(palette.pearl,.62,clamp(l/225,.7,1.12));
 }else if(id==='archive'){
  const pink=clamp((Math.min(r,b)-g-12)/55,0,1);
  dye(y<.49?palette.green:'#637F6B',pink,clamp(.88+l/1500,.86,1.06));
  if(Math.max(r,g,b)-Math.min(r,g,b)<28 && l>180)dye(y<.49?'#EEF0EF':'#DFE3DC',.88,clamp(l/245,.8,1.04));
 }else if(id==='works'){
  const red=clamp((r-Math.max(g,b)-10)/65,0,1);
  const silver=rgb('#D1D8DD').map(v=>v*clamp(.80+l/1250,.8,1.01));
  out=out.map((v,k)=>mix(v,silver[k],(1-red)*.94));
  dye(palette.rose,red,clamp(.84+l/950,.8,1.1));
 }else if(id==='contact'){
  const blue=clamp((b-r-10)/60,0,1);
  const substrate=clamp((l-90)/105,0,1);
  dye(palette.pearl,(1-blue)*.83*substrate,clamp(.84+l/1500,.84,1.02));
 }else if(id==='works-index'){
  // The original exploded-view illustration supplies its own relief.
  out=[mix(r,l*.98+3,.97),mix(g,l*.99+4,.97),mix(b,l+5,.97)];
 }else{
  // Keep the portraits and moving artwork recognisable, with a quieter ink cast.
  out=[mix(r,l,.10),mix(g,l,.10),mix(b,l,.10)];
 }
 return out.map(v=>clamp(Math.round(v),0,255));
}

export function pigmentMap(config,map) {
 if(config.animated || !config.artwork || ['receipt','source-paper','source-metal','source-print'].includes(config.style))return map;
 const source=map.image,c=document.createElement('canvas');
 c.width=source.naturalWidth||source.width;c.height=source.naturalHeight||source.height;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0);
 const pixels=ctx.getImageData(0,0,c.width,c.height);
 for(let i=0;i<pixels.data.length;i+=4){
  const color=mapPigment(config.id,pixels.data[i],pixels.data[i+1],pixels.data[i+2],Math.floor(i/4/c.width)/c.height);
  pixels.data[i]=color[0];pixels.data[i+1]=color[1];pixels.data[i+2]=color[2];
  if(config.id==='works-index'){
   const x=(i/4)%c.width,y=Math.floor(i/4/c.width);
   const edge=Math.min(x,c.width-1-x,y,c.height-1-y);
   pixels.data[i+3]*=mix(.65,1,edge/8);
  }
 }
 ctx.putImageData(pixels,0,0);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 return t;
}

export function paperMaterial(config,sourceMap) {
 const map=pigmentMap(config,sourceMap),grain=surfaceGrain();
 const profile={roughness:.80,metalness:.03,bumpMap:grain,bumpScale:.002,clearcoat:.04};
 if(config.id==='about')Object.assign(profile,{roughness:.88,bumpScale:.004});
 if(config.id==='archive')Object.assign(profile,{roughness:.56,metalness:.17,clearcoat:.38,clearcoatRoughness:.45,transparent:true,opacity:.94,transmission:.04,thickness:.018,ior:1.36,bumpScale:.0008});
 if(config.id==='contact')Object.assign(profile,{roughness:.86,transparent:true,opacity:.89,bumpScale:.0015});
 if(config.id==='works')Object.assign(profile,config.style==='receipt'?{roughness:.91,metalness:0,clearcoat:0,bumpMap:grain,bumpScale:.0025}:{roughness:.32,metalness:.72,clearcoat:.3,bumpMap:surfaceGrain('brushed'),bumpScale:.002});
 if(config.id==='works-index')Object.assign(profile,{color:0xf0f1ee,roughness:.82,metalness:.01,envMapIntensity:.18,clearcoat:.08,clearcoatRoughness:.45,transparent:true,opacity:.85,transmission:0,thickness:.014,ior:1.45,bumpScale:.001});
 if(config.id==='works-final')Object.assign(profile,{roughness:.61,metalness:.12,clearcoat:.14});
 if(config.style==='source-metal')Object.assign(profile,{metalness:.70,roughness:.68,envMapIntensity:.42,clearcoat:.12,bumpMap:sourceMap,bumpScale:.0015});
 if(config.style==='source-paper')Object.assign(profile,{metalness:.06,roughness:.86,transparent:false,opacity:1,bumpScale:.0015});
 return new THREE.MeshPhysicalMaterial({map,side:THREE.FrontSide,shadowSide:THREE.DoubleSide,alphaTest:config.cutout?.45:0,depthWrite:true,...profile});
}

export function reverseMaterial(config,map) {
 const colors={about:0xdfdcd0,archive:0xaec3ad,contact:0xdfdcd0,works:0xbcc5ce,'works-index':0xbfd6e1,'works-3d':0xc9c8ba,'works-final':0xc5d0d5};
 return new THREE.MeshPhysicalMaterial({color:config.id==='works-index'?0xd4d7d5:config.style==='receipt'?0xe9e9e3:colors[config.id]??config.back,map,alphaTest:config.cutout?.45:0,roughness:config.style==='receipt'?.91:config.id==='works'?.34:.78,metalness:config.style==='receipt'?0:config.id==='works'?.65:.04,side:THREE.BackSide,bumpMap:surfaceGrain(),bumpScale:.002,transparent:config.id==='works-index'||(['archive','contact'].includes(config.id)&&config.style!=='source-paper'),opacity:config.id==='works-index'?.85:config.style==='source-paper'?1:config.id==='contact'?.87:.94,depthWrite:true});
}
