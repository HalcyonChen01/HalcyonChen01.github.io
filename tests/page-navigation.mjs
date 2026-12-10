import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createPaperTransition} from '../dist/page-transition.js';
import {aboutParagraphs,aboutSocialLinks} from '../dist/about-content.js';

// Exercise real navigation sequencing with a controllable animation clock.
const pending=[],layers=[],classes=new Set();let reduce=false;
class Element{
 constructor(tag){this.tagName=tag.toUpperCase();this.style={};this.children=[];}
 setAttribute(){} append(child){this.children.push(child);} remove(){this.removed=true;}
 showPopover(){this.open=true;} hidePopover(){this.open=false;} matches(){return this.open;}
 animate(){let resolve,reject;const finished=new Promise((yes,no)=>{resolve=yes;reject=no;});const animation={finished,finish:resolve,cancel:()=>reject(new Error('cancelled'))};pending.push(animation);return animation;}
}
globalThis.matchMedia=()=>({matches:reduce});globalThis.innerWidth=1440;globalThis.innerHeight=900;
globalThis.document={body:{append:layer=>layers.push(layer),classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}},createElement:tag=>new Element(tag)};
const host=new Element('div');host.querySelectorAll=()=>[];
const dialog={open:true};const committed=[];
const transition=createPaperTransition({dialog,host});
const a=transition.run('about',()=>committed.push('about'));
const b=transition.run('archive',()=>committed.push('archive'));
assert.equal(await a,false);assert.deepEqual(committed,[]);
pending[1].finish();await Promise.resolve();await Promise.resolve();
assert.deepEqual(committed,['archive']);
pending.at(-1).finish();assert.equal(await b,true);
assert.equal(classes.has('is-page-turning'),false);assert.ok(layers.every(l=>l.removed));
const c=transition.run('contact',()=>committed.push('contact'));transition.cancel();
assert.equal(await c,false);assert.deepEqual(committed,['archive']);
reduce=true;const before=layers.length;
assert.equal(await transition.run('about',()=>committed.push('about')),true);
assert.equal(layers.length,before);assert.deepEqual(committed,['archive','about']);

assert.equal(aboutParagraphs.length,3);
for(const url of ['https://www.instagram.com/halcyonchen_/','https://www.linkedin.com/in/halcyonchen'])assert.ok(aboutSocialLinks.includes(`href="${url}"`));
const root=new URL('../dist/',import.meta.url);
const html=fs.readFileSync(new URL('index.html',root),'utf8');
assert.ok(!html.includes('class="close"'));
for(const path of ['/about','/projects','/archive','/contact']){
 const entry=fs.readFileSync(new URL('.'+path+'/index.html',root),'utf8');
 assert.ok(entry.includes('href="mailto:PeiyuHalcyonChen@outlook.com"'));
 assert.ok(entry.includes('>Contact</a>'));
 assert.ok(!entry.includes('>PeiyuHalcyonChen@outlook.com</a>'));
 assert.ok(!entry.includes('data-reader-page="contact"'));
 for(const key of ['about','works','archive'])assert.ok(entry.includes(`data-reader-page="${key}"`));
}
console.log('PASS: latest reader navigation wins, interrupted fades never commit, cleanup, reduced-motion skip, three shared route links and direct email contact, and exact social destinations.');

// The destination stays in preview until zoom finishes, with cleanup on cancel.
reduce=false;
const circleDialog=new Element('dialog');circleDialog.open=false;
const circleClasses=new Set();circleDialog.classList={add:c=>circleClasses.add(c),remove:c=>circleClasses.delete(c)};
circleDialog.style.removeProperty=()=>{delete circleDialog.style.transform;};
const circleTransition=createPaperTransition({dialog:circleDialog,host,homeTransition:async(key,commit)=>{await commit();return true;}});
let circleCommits=0;
const circleRun=circleTransition.run('about',()=>{circleCommits++;circleDialog.open=true;});
assert.equal(circleCommits,1);assert.equal(circleDialog.style.transform,'none');
assert.ok(circleClasses.has('is-page-previewing'));
pending.at(-1).finish();await circleRun;
assert.equal(circleDialog.style.transform,undefined);assert.equal(circleClasses.size,0);
circleDialog.open=false;const interruptedCircle=circleTransition.run('contact',()=>{circleCommits++;circleDialog.open=true;});
circleTransition.cancel();await interruptedCircle;assert.equal(circleCommits,2);
assert.equal(circleDialog.style.transform,undefined);assert.equal(circleClasses.size,0);
reduce=true;circleDialog.open=false;const animationCount=pending.length;
await circleTransition.run('about',()=>{circleDialog.open=true;});assert.equal(pending.length,animationCount);
console.log('PASS: destination preview, completed/cancelled transform cleanup and reduced-motion bypass.');
