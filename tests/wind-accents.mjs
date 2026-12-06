import assert from 'node:assert/strict';
import * as THREE from 'three';
import {mountEnvironmentAccents} from '../dist/environment-accents.js';
import {mountStarGarland} from '../dist/calendar-hardware.js';
import {PlaqueDynamics} from '../dist/archive-plaque.js';
const group=new THREE.Group(),ornaments=Array.from({length:7},(_,i)=>{const o=new THREE.Object3D();o.position.set(i*.1,i*.2,0);o.scale.setScalar(.1);return o;});
const accents=mountEnvironmentAccents(group,ornaments);assert.equal(accents.ribbons.length,7);assert.equal(accents.glints.length,4);assert.equal(accents.halos.length,2);
assert.ok(accents.ribbons.every(r=>['coil','loop','arc'].includes(r.userData.shape)));
assert.equal(new Set(accents.ribbons.map(r=>r.material.name)).size,4);
assert.ok(accents.ribbons.some(r=>r.material.transmission>0));assert.ok(!accents.ribbons.some(r=>r.material.map));assert.ok(accents.ribbons.some(r=>r.material.metalness>.8));
for(let frame=0;frame<600;frame++)accents.update(frame*50,false);
for(const ribbon of accents.ribbons){const p=ribbon.geometry.attributes.position,rest=ribbon.geometry.userData.rest;let max=0;for(let i=0;i<p.array.length;i++){assert.ok(Number.isFinite(p.array[i]));max=Math.max(max,Math.abs(p.array[i]-rest[i]));}assert.ok(max>.005&&max<.03);assert.ok(ribbon.position.distanceTo(ribbon.userData.origin)<.03);}
accents.update(0,true);for(const ribbon of accents.ribbons)assert.deepEqual(ribbon.geometry.attributes.position.array,ribbon.geometry.userData.rest);
const rig=new THREE.Group(),chain=mountStarGarland(rig),thread=chain.children[0],stars=chain.children.slice(1),rest=new Float32Array(thread.geometry.attributes.position.array);
assert.equal(stars.length,12);for(const star of stars)assert.equal(star.material,thread.material,'Thread and every star share one nonreflective blue material');
for(let i=0;i<600;i++)chain.updateWind(i*50,false);
assert.ok([...thread.geometry.attributes.position.array].every(Number.isFinite));
for(const star of stars){assert.ok(Math.abs(star.position.x)<.023&&Math.abs(star.position.z)<.015);}
chain.updateWind(0,true);assert.deepEqual(thread.geometry.attributes.position.array,rest);for(const star of stars){assert.equal(star.position.x,0);assert.equal(star.position.z,0);}
const page={mesh:new THREE.Group(),origin:new THREE.Vector3(0,1.57,.36),width:.88,height:.73,restAngle:.16,sway:.012,hover:1,progress:0,curl:0};
const plaque=new PlaqueDynamics(page,.028);let amplitude=0;
for(let i=0;i<720;i++){plaque.update(1/60,null);amplitude=Math.max(amplitude,Math.abs(plaque.angles.y));}
assert.ok(amplitude>.10&&amplitude<.20,'Archive has a larger, bounded hover swing');
page.hover=0;for(let i=0;i<360;i++)plaque.update(1/60,null);assert.ok(plaque.angles.length()<.001);
page.hover=1;plaque.update(.05,null,true);assert.equal(plaque.angles.length(),0);
console.log('PASS: seven bounded curled ribbons/four materials, four local glints/two small glows, one shared blue star-chain material, connected chain wind, larger Archive hover swing and reduced-motion settling.');
