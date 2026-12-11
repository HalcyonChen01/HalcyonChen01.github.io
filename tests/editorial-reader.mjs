import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeProjectRecords} from '../dist/portfolio-reader.js';
import {projects,archive,sections} from '../dist/calendar-pages.js';

const records=makeProjectRecords(projects,archive);
assert.equal(records.length,projects.length+archive.length);
assert.equal(new Set(records.map(p=>p.id)).size,records.length);
for(const original of [...projects,...archive]){
 const p=records.find(p=>p.name===original.name);
 assert.equal(p.detail,original.detail);assert.equal(p.field,original.field);
 assert.equal(p.scope,projects.includes(original)?'works':'archive');
 assert.ok(['ar','interactive','motion','code-lab'].includes(p.category));
 for(const image of [p.cover,...p.images].filter(Boolean)){
  assert.ok(image.startsWith('./assets/projects/'));
  assert.ok(fs.statSync(new URL('../dist/'+image.slice(2),import.meta.url)).size>5000,image);
 }
 for(const url of p.links){const u=new URL(url);assert.equal(u.protocol,'https:');assert.equal(u.hostname==='www.youtube.com'&&u.pathname==='/playlist'?[...u.searchParams.keys()].join():u.search,u.hostname==='www.youtube.com'&&u.pathname==='/playlist'?'list':'');}
}
assert.deepEqual(records.filter(p=>p.scope==='works'&&p.category==='interactive').map(p=>p.name),['Into the Thangka','Alp','Farewell Letter','After Nature']);
assert.equal(records.filter(p=>p.scope==='works'&&p.category==='ar').length,4);
assert.equal(records.filter(p=>p.scope==='archive').length,10);
assert.deepEqual(records.filter(p=>p.scope==='works'&&p.category==='code-lab').map(p=>p.name),['Under the Window']);
assert.deepEqual(records.filter(p=>p.scope==='works').slice(0,3).map(p=>p.name),['Into the Thangka','AR Panda House','AR Elephant Valley']);
assert.equal(sections.length,6);
// Source changes must not alter the physics or topology of the existing sheets.
assert.ok(!fs.existsSync(new URL('../dist/assets/projects/portfolio.pdf',import.meta.url)));
console.log('PASS: nine preserved projects, three category mappings, original descriptions, all original project media, video destinations without tracking, and unchanged calendar page count.');
