import * as THREE from 'three';
import {reliefTexture} from './material-relief.js';

export const layout=Object.freeze({
 aboutScaleX:1.13,aboutX:-.82,contactX:-.82,contactTop:.31,
 panelLeft:-1.29,panelRight:1.78,panelTop:1.472,panelBottom:-1.568,
 railLeft:-1.31,railRight:1.98,leftClip:-.82,rightClip:1.51,
});
export const framingPoints=Object.freeze([
 [layout.panelLeft,layout.panelTop,-.10],[layout.panelLeft,layout.panelBottom,-.10],
 [layout.panelRight,layout.panelTop,-.10],[layout.panelRight,layout.panelBottom,-.10],
 [layout.panelLeft,1.46,.185],[layout.railLeft,1.64,.145],[layout.railRight,1.64,.145],
 [2.12,1.40,.075],[2.12,.45,.075],[-.39,-1.997,-.01],
 [.60,1.67,.678],[1.20,1.67,.678],
 [layout.contactX-.415,layout.contactTop-.83*2048/680,.11],[layout.contactX+.415,layout.contactTop-.83*2048/680,.11],
]);

// Use stable installation bounds, not whichever pages happen to remain visible.
// The same center is retained when pages turn, disappear, or a pendant is dragged.
export function centerCalendar(rig,camera) {
 rig.updateMatrixWorld(true);
 const points=framingPoints.map(p=>rig.localToWorld(new THREE.Vector3(...p)));
 let cx=camera.position.x,cy=camera.position.y;
 for(let i=0;i<6;i++){
  let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
  for(const p of points){const d=camera.position.z-p.z;left=Math.min(left,(p.x-cx)/d);right=Math.max(right,(p.x-cx)/d);bottom=Math.min(bottom,(p.y-cy)/d);top=Math.max(top,(p.y-cy)/d);}
  cx+=(left+right)*(camera.position.z-.3)/2;cy+=(bottom+top)*(camera.position.z-.3)/2;
 }
 camera.position.x=cx;camera.position.y=cy;camera.lookAt(cx,cy,0);camera.updateMatrixWorld();
 return new THREE.Vector2(cx,cy);
}

export function oilFilmPanel(artwork=null) {
 const width=layout.panelRight-layout.panelLeft,height=layout.panelTop-layout.panelBottom;
 const depth=.065,geometry=new THREE.BoxGeometry(width,height,depth,36,36,1),positions=geometry.attributes.position;
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),y=positions.getY(i);
  // A thick, nearly flat substrate with restrained surface unevenness.
  positions.setZ(i,positions.getZ(i)+.0015*Math.sin(x*3.4+y*.7)*Math.sin(y*2.2));
 }
 geometry.computeVertexNormals();
 const size=128,pixels=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,v=Math.round(128+60*Math.sin(x*.025+y*.015)+40*Math.cos(y*.035-x*.01));
  pixels[i]=pixels[i+1]=pixels[i+2]=v;pixels[i+3]=255;
 }
 const thicknessMap=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);thicknessMap.needsUpdate=true;thicknessMap.minFilter=thicknessMap.magFilter=THREE.LinearFilter;
 const map=artwork?new THREE.Texture(artwork):null;
 if(map){map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;map.needsUpdate=true;}
 const normalMap=artwork?reliefTexture(artwork,{size:512,strength:5}).normalMap:null;
 const material=new THREE.MeshPhysicalMaterial({map,normalMap,normalScale:new THREE.Vector2(.24,.24),color:0xd9e5eb,metalness:.16,roughness:.36,transparent:true,opacity:.68,transmission:.46,thickness:depth,ior:1.44,iridescence:.35,iridescenceIOR:1.5,iridescenceThicknessRange:[100,430],iridescenceThicknessMap:thicknessMap,clearcoat:.38,clearcoatRoughness:.28,envMapIntensity:.72,depthWrite:false});
 const panel=new THREE.Mesh(geometry,material);panel.name='calendar-backing-board';panel.position.set((layout.panelLeft+layout.panelRight)/2,(layout.panelTop+layout.panelBottom)/2,-.100);
 panel.castShadow=false;panel.receiveShadow=false;return panel;
}
