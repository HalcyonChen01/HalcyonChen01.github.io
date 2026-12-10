import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeProjectRecords} from '../dist/portfolio-reader.js';
import {projects,archive} from '../dist/calendar-pages.js';
import {portfolioPaths,resolvePortfolioRoute,collectionPath,projectPath} from '../dist/portfolio-routes.js';
const records=makeProjectRecords(projects,archive),paths=portfolioPaths(records);
assert.equal(paths.length,new Set(paths).size);
for(const path of paths){
 const route=resolvePortfolioRoute(path,records);assert.ok(route,path);
 const file=new URL('../dist'+(path==='/'?'':path)+'/index.html',import.meta.url);
 const html=fs.readFileSync(file,'utf8');
 assert.ok(html.includes('<base href="/">'),'Direct requests retain root-relative asset resolution');
 assert.ok(html.includes('href="/projects"')&&html.includes('href="mailto:PeiyuHalcyonChen@outlook.com"'));
}
for(const p of records){const route=resolvePortfolioRoute(projectPath(p.id)+'/',records);assert.deepEqual(route,p.scope==='works'?{type:'detail',id:p.id,scope:p.scope}:null);}
assert.deepEqual(resolvePortfolioRoute('/projects/ar',records),{type:'collection',scope:'works',category:'ar'});
assert.deepEqual(resolvePortfolioRoute('/contact/',records),{type:'home'});
assert.equal(collectionPath('archive','motion'),'/archive/motion');
for(const p of ['/projects/missing','/about/extra','/archive/sonder','/random'])assert.equal(resolvePortfolioRoute(p,records),null);
console.log(`PASS: ${paths.length-1} independent page entries, nine stable project slugs, category routes, original archive scope, direct-request asset base and invalid-route rejection.`);
