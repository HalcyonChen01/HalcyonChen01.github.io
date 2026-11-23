import fs from 'node:fs/promises';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup, prune, meshopt} from '@gltf-transform/functions';
import {MeshoptEncoder} from 'meshoptimizer';
await fs.mkdir('dist/vendor', {recursive:true});
await fs.mkdir('dist/vendor/utils', {recursive:true});
for(const [a,b] of [['build/three.module.js','three.module.js'],['build/three.core.js','three.core.js'],['examples/jsm/loaders/GLTFLoader.js','GLTFLoader.js'],['examples/jsm/utils/BufferGeometryUtils.js','utils/BufferGeometryUtils.js'],['examples/jsm/environments/RoomEnvironment.js','RoomEnvironment.js'],['examples/jsm/libs/meshopt_decoder.module.js','meshopt_decoder.module.js']]){
 let src=await fs.readFile('node_modules/three/'+a,'utf8');
 if(b==='GLTFLoader.js')src=src.replace('../utils/BufferGeometryUtils.js','./utils/BufferGeometryUtils.js');
 await fs.writeFile('dist/vendor/'+b,src);
}
await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const doc=await io.read('../assets/calendar-v3.glb');
await doc.transform(dedup(),prune(),meshopt({encoder:MeshoptEncoder,level:'medium'}));
await io.write('dist/assets/calendar.glb',doc);
console.log('Optimized asset bytes:',(await fs.stat('dist/assets/calendar.glb')).size);
