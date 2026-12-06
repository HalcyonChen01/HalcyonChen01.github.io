import assert from 'node:assert/strict';
import * as THREE from 'three';
import {layout,framingPoints,centerCalendar,oilFilmPanel} from '../dist/calendar-layout.js';
import {sections} from '../dist/calendar-pages.js';
import {bakedChrome,badgeWalls} from '../dist/baked-metal.js';

const about=sections.find(p=>p.id==='about'),contact=sections.find(p=>p.id==='contact');
assert.equal(contact.x,about.x);assert.ok(contact.top>about.top-about.height);assert.ok(contact.depth<about.depth);assert.equal(layout.aboutScaleX,1.13);
const panel=oilFilmPanel();assert.equal(panel.material.map,null);assert.equal(panel.children.length,0);assert.ok(panel.material.transparent&&panel.material.transmission>.3&&panel.material.opacity<.8);assert.equal(panel.material.thickness,.065);
panel.geometry.computeBoundingBox();
assert.ok(Math.abs(panel.geometry.boundingBox.min.x+panel.position.x-layout.panelLeft)<1e-6);
assert.ok(Math.abs(panel.geometry.boundingBox.max.x+panel.position.x-layout.panelRight)<1e-6);
assert.ok(panel.geometry.boundingBox.max.z-panel.geometry.boundingBox.min.z>.064);
assert.ok([...panel.geometry.attributes.position.array].every(Number.isFinite));
// Center the actual stable silhouette points at every tested size and tilt.
for(const [w,h]of [[390,844],[768,1024],[1440,900],[1920,1080]])for(const yaw of [12,15,18])for(const pitch of [-1.5,0,1.5]){
 const rig=new THREE.Group();rig.rotation.set(THREE.MathUtils.degToRad(pitch),THREE.MathUtils.degToRad(yaw),0);
 const camera=new THREE.PerspectiveCamera(38,w/h,.1,50);camera.position.set(.17,-.038,7);camera.updateProjectionMatrix();
 centerCalendar(rig,camera);
 const points=framingPoints.map(p=>rig.localToWorld(new THREE.Vector3(...p)).project(camera));
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 assert.ok(Math.abs(Math.min(...xs)+Math.max(...xs))<1e-5);
 assert.ok(Math.abs(Math.min(...ys)+Math.max(...ys))<1e-5);
 const origin=camera.position.clone();
 const child=new THREE.Group();child.position.set(8,-5,3);rig.add(child);child.visible=false;centerCalendar(rig,camera);
 assert.ok(camera.position.distanceTo(origin)<1e-6,'Hidden or dragged pages cannot shift the installation center');
}
// Baking keeps the original glyph alpha, including its transparent letter hole.
let output;const width=32,height=24,input=new Uint8ClampedArray(width*height*4);
for(let y=4;y<20;y++)for(let x=4;x<28;x++)if(!(x>12&&x<19&&y>9&&y<16)){const i=(y*width+x)*4;input[i]=input[i+1]=input[i+2]=255;input[i+3]=255;}
globalThis.document={createElement:()=>({width,height,getContext:()=>({drawImage(){},getImageData:()=>({width,height,data:new Uint8ClampedArray(input)}),putImageData:p=>output=p.data})})};
const map=bakedChrome({width,height});assert.ok(map.isCanvasTexture);
for(let i=3;i<input.length;i+=4)assert.equal(output[i],input[i]);
const values=new Set();for(let i=0;i<output.length;i+=4)if(output[i+3])values.add(output[i]);assert.ok(values.size>20);
const walls=badgeWalls({width,height},.88,.44);assert.ok(walls.attributes.position.count>0);assert.ok([...walls.attributes.position.array].every(Number.isFinite));
const patinaImage={width,height,naturalWidth:width,naturalHeight:height};
const patina=oilFilmPanel(patinaImage);assert.equal(patina.material.map.image,patinaImage);assert.ok(patina.material.normalMap.isDataTexture);assert.ok(patina.material.transparent);assert.equal(patina.material.opacity,.68);
console.log('PASS: aligned overlap, 13% wider About, 5.4x thicker translucent textured backing with normals, stable perspective centering across 36 size/tilt cases, alpha-preserving chrome bake and continuous badge walls.');
