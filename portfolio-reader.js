import {createPaperTransition} from './page-transition.js';
import {prepareAboutEntrance} from './about-motion.js';
import {projectDetailHTML,mountProjectReveals} from './project-detail.js';
import {projectMedia} from './project-media.js';
import {entryPageKey} from './scene-navigation.js';
import {collectionPath,projectPath,resolvePortfolioRoute} from './portfolio-routes.js';

const categories={all:'All work',ar:'AR / XR',interactive:'Interactive',motion:'3D / Motion'};
const archiveKinds={all:'All',studio:'Studio work',award:'Awards'};
const projectCategories={all:'All',ar:'XR / Spatial',interactive:'Games / Interactive',motion:'3D / Motion','code-lab':'Code Lab'};
const identity={
 'Sonder':['sonder','motion','Character & visual development'],
 'AR Panda House':['panda','ar','Rokid AR · Concept, 3D modelling, lighting & animation'],
 'AR Elephant Valley':['elephant','ar','Vision Pro · Concept, 3D art & animation'],
 'Into the Thangka':['thangka','interactive','3D assets · Unreal Engine 5 development'],
 'WOMI':['womi','motion','Character & IP design'],
 'Alp':['alp','interactive','Interactive installation · Motion'],
 'Farewell Letter':['farewell-letter','interactive','Interactive novel · Unity'],
 'Under the Window':['under-the-window','code-lab','Real-time pixel scene · Three.js'],
 'After Nature':['after-nature','interactive','VR game · Unreal Engine'],
 'Goldfish':['goldfish','motion','3D visual · Motion'],
 'Female Same-Sex Hatred':['female-same-sex-hatred','motion','3D animation · Installation'],
 'Macau Light Festival':['macau','ar','Mobile AR · Concept, 3D modelling & animation'],
 'Shanhai Chaochuang':['uvr','ar','Mobile AR · Concept, 3D modelling, rigging & animation'],
 'SIGGRAPH Asia 2026':['award-siggraph','interactive','3D assets & Unreal Engine 5 development (two-person team)'],
 'World Civilisations Laboratory Consortium':['award-wclc','interactive','3D assets & Unreal Engine 5 development (two-person team)'],
 'Flowers of Abundance AR':['abundance','ar','Visual concept, spatial narrative, 3D, motion & asset production'],
 'Rokid Open Day 2024':['rokid-open-day','ar','AR design'],
 'Tianmuli AR Guide':['tianmuli','ar','3D design & AR motion'],
 'OMG Heartbeat Park':['omg','ar','AR design'],
 'Christmas Portal “Ō”, Melbourne':['melbourne','ar','Concept, scene design, 3D, motion & compositing'],
 'ADM Asia Design Management Forum':['adm','ar','3D design, visual style, layout & collateral'],
 'Qixi Naked-Eye 3D Claw Machine':['qixi','motion','Concept, 3D, animation & compositing (Unreal Engine)'],
 'Virtual Human #002 Aura':['aura','motion','Character design, modelling, rendering & animation'],
};
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Short, light loops played over a cover on hover. They are only requested on the first hover.
const coverLoops=new Set(['thangka','panda','elephant','goldfish','sonder','alp','farewell-letter','under-the-window','after-nature','female-same-sex-hatred','macau','uvr']);
// Editorial rhythm: one full-width lead, then wide/narrow pairs that alternate sides. A leftover card closes full width.
export const cardSpan=(i,count)=>i===0||(i===count-1&&i%2===1)?'full':[1,0].includes(i%4)?'wide':'narrow';
const projectCardHTML=(p,i,count,label)=>`<a class="project-card is-${cardSpan(i,count)}" style="--i:${i}" href="${projectPath(p.id)}" data-project="${p.id}" aria-label="View ${escape(p.name)}"${coverLoops.has(p.id)?` data-loop="./assets/projects/${p.id}/cover-loop.webp"`:''}><span class="project-cover visual-${p.id}"><img src="${p.cover}" alt="${escape(p.name)} — original project artwork" ${i?'loading="lazy" ':''}decoding="async"></span><span class="project-caption"><strong>${escape(p.name)}</strong><span>${escape(label)}</span></span></a>`;
const byDate=(a,b)=>String(b.date??b.year??'').localeCompare(String(a.date??a.year??''));
const awardsHTML=items=>items.length?`<div class="award-grid">${[...items].sort(byDate).map((p,i)=>`<a class="award-card" style="--i:${i}" href="${projectPath(p.related)}" data-project="${p.related}"><span class="award-photo"><img src="${escape(p.cover)}" alt="${escape(p.field)}" decoding="async"></span><span class="award-copy"><span class="award-meta">${escape(p.year)} · ${escape(p.field)}</span><strong>${escape(p.name)}</strong><span class="award-summary">${escape(p.summary)}</span><span class="award-role">${escape(p.contribution)}</span><span class="award-more">View project →</span></span></a>`).join('')}</div>`:'';
const archiveListHTML=items=>`<div class="archive-list">${[...items].sort(byDate).map((p,i)=>`<article class="archive-row" style="--i:${i}">
 <button type="button" class="archive-toggle" aria-expanded="false" aria-controls="archive-${p.id}" data-archive-row${p.preview??p.cover?` data-preview="${escape(p.preview??p.cover)}"`:''}><span class="archive-year">${escape(p.year??'')}</span><span class="archive-name">${escape(p.name)}</span><span class="archive-type">${escape(p.field)}</span>${p.preview??p.cover?`<img class="archive-thumb" src="${escape(p.preview??p.cover)}" alt="" loading="lazy" decoding="async">`:''}<span class="archive-plus" aria-hidden="true"></span></button>
 <div class="archive-panel" id="archive-${p.id}" inert><div class="archive-panel-inner"><div class="archive-copy">${p.summary?`<p>${escape(p.summary)}</p>`:''}${p.contribution?`<dl><dt>Role</dt><dd>${escape(p.contribution)}</dd></dl>`:''}${(p.links??[]).map((url,j)=>`<a class="archive-link" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(p.linkLabels?.[j]??'Watch on YouTube')} ↗</a>`).join('')}${p.related?`<a class="archive-link" href="${projectPath(p.related)}" data-project="${p.related}">View project →</a>`:''}</div>
 <div class="archive-media">${(p.archiveImages??p.images).slice(0,3).map(url=>`<figure><img src="${escape(url)}" alt="${escape(p.name)}" loading="lazy" decoding="async"></figure>`).join('')}</div></div></div>
</article>`).join('')}</div><figure class="archive-preview" aria-hidden="true"><img alt=""></figure>`;

export function makeProjectRecords(projects,archive) {
 return [...projects.map(p=>({...p,scope:'works'})),...archive.map(p=>({...p,scope:'archive'}))].map(p=>{
  const [id,category,contribution]=identity[p.name];
  return {...p,id,category,contribution,...projectMedia[id]};
 });
}

export function createPortfolioReader({dialog,host,panels,projects,archive,onContact,homeTransition,cancelHomeTransition}) {
 const records=makeProjectRecords(projects,archive);
 const state={scope:'works',category:'all',scroll:0,detail:null};
 const transition=createPaperTransition({dialog,host,homeTransition,cancelHomeTransition});
 const homeTitle='Peiyu Chen — A little collection';let restoring=false,aboutEntrance=null,stopReveals=null;
 const stopContent=()=>{aboutEntrance?.cancel();aboutEntrance=null;stopReveals?.();stopReveals=null;};
 const routeTo=path=>{
  if(!restoring&&(location.pathname.replace(/\/$/,'')||'/')!==path)history.pushState({portfolio:true},'',path);
  const route=resolvePortfolioRoute(path,records);
  const label=route?.type==='info'?(route.name==='about'?'About':'Contact'):route?.type==='collection'?(route.category==='all'?(route.scope==='archive'?'Archive':'Projects'):(route.scope==='works'?projectCategories:archiveKinds)[route.category]):host.querySelector('h2')?.firstChild?.textContent??'Portfolio';
  dialog.querySelectorAll('[data-reader-page]').forEach(link=>{const active=link.dataset.readerPage===(route?.type==='info'?route.name:route?.scope);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
  document.title=path==='/'?homeTitle:`${label} — Peiyu Chen`;
 };
 const show=()=>{
  document.querySelector('.frame').classList.add('is-reading');
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
 };
 const focusHeading=()=>host.querySelector('h2')?.focus({preventScroll:true});
 const collectionHTML=()=>{
  const pool=records.filter(p=>p.scope===state.scope),items=pool.filter(p=>state.category==='all'||(state.scope==='works'?p.category:p.kind)===state.category);
  const isProject=state.scope==='works',labels=isProject?projectCategories:archiveKinds;
  return `<section class="reader-index reader-projects${isProject?'':' reader-archive'}">
   <div class="reader-heading reader-heading-index"><h2 id="reader-title" tabindex="-1">${isProject?'Project':'Archive'}</h2><img class="reader-ornament is-${isProject?'ribbon':'sphere'}" src="./assets/ornaments/${isProject?'ribbon':'sphere'}.webp" alt="" aria-hidden="true"><p class="reader-line">${isProject?'Selected work in XR, interactive and 3D motion.':'Studio work and awards.'}</p></div>
   <div class="reader-tools"><div class="reader-filters" aria-label="Project categories">${Object.entries(labels).filter(([key])=>isProject||key==='all'||pool.some(p=>p.kind===key)).map(([key,label])=>`<button data-filter="${key}" aria-pressed="${state.category===key}">${label}</button>`).join('')}</div></div>
   ${isProject?`<div class="project-grid">${items.map((p,i)=>projectCardHTML(p,i,items.length,labels[p.category])).join('')}</div>`:awardsHTML(items.filter(p=>p.kind==='award'))+(items.some(p=>p.kind!=='award')?archiveListHTML(items.filter(p=>p.kind!=='award')):'')}
   ${isProject&&!items.length?'<p class="project-empty" role="status">No projects yet.</p>':''}
   <div class="reader-end"><span>PEIYU CHEN</span><a href="mailto:PeiyuHalcyonChen@outlook.com" title="PeiyuHalcyonChen@outlook.com">Contact</a></div></section>`;
 };
 function renderCollection(scope='works',category='all') {
  stopContent();
  state.scope=scope;state.category=category;state.detail=null;
  host.innerHTML=collectionHTML();show();routeTo(collectionPath(scope,category));
 }
 function renderDetail(id) {
  stopContent();
  const p=records.find(p=>p.id===id);if(!p)return;
  state.scroll=dialog.scrollTop;state.detail=id;
  host.innerHTML=p.scope==='works'?projectDetailHTML(p,projectCategories[p.category]):`<article class="project-detail"><div class="reader-topline"><button class="reader-back" data-reader-back>Back to ${state.scope==='archive'?'archive':'works'}</button><span>${escape(p.field)}</span></div>
   <div class="detail-heading"><p class="eyebrow">${categories[p.category]} / ${p.scope==='archive'?'ARCHIVE':'SELECTED WORK'}</p><h2 id="reader-title" tabindex="-1">${escape(p.name)}</h2></div>
   <div class="detail-hero"><figure class="visual-${p.id}"><img src="${p.cover}" alt="${escape(p.name)} — project visual" decoding="async"></figure><div class="detail-intro"><p class="project-description">${escape(p.detail)}</p><dl><dt>Practice</dt><dd>${escape(p.contribution)}</dd><dt>Format</dt><dd>${escape(p.field)}</dd></dl>${p.links.map(url=>`<a class="film-link" href="${escape(url)}" target="_blank" rel="noopener noreferrer">Watch project film <span>Original portfolio link</span></a>`).join('')}</div></div>
   <div class="gallery-heading"><h3>Project studies</h3><p>Visual development & process</p></div>
   <div class="project-gallery">${p.images.map((image,i)=>`<figure><a href="${image}" target="_blank" rel="noopener" aria-label="Open ${escape(p.name)} study at full size"><img src="${image}" alt="${escape(p.name)} — portfolio study ${i+1}" loading="lazy" decoding="async"></a></figure>`).join('')}</div>
   <div class="reader-end"><button data-reader-back>Back to ${state.scope==='archive'?'archive':'works'}</button></div></article>`;
  show();routeTo(projectPath(id));focusHeading();
  if(p.scope==='works')stopReveals=mountProjectReveals(host.querySelector('.project-story'),dialog);
 }
 function renderInfo(name) {
  stopContent();
  host.innerHTML=`<section class="reader-info reader-about"><div class="about-layout"><figure class="about-portrait"><img src="./assets/about/halcyon-portrait.webp" alt="Halcyon Chen in a cobblestone street, wearing a paper bag over her head" decoding="async"></figure><div class="about-copy">${panels[name]}</div></div></section>`;
  const heading=host.querySelector('h2');heading.id='reader-title';heading.tabIndex=-1;
  if(name==='about')aboutEntrance=prepareAboutEntrance(host.querySelector('.reader-about'));
  show();routeTo('/'+name);
 }
  function collection(scope='works',category='all') {return transition.run(entryPageKey(scope,category),()=>renderCollection(scope,category));}
 function detail(id,source) {return transition.run(state.scope,()=>renderDetail(id),source);}
 function info(name) {if(name==='contact'){onContact();return Promise.resolve(true);}return transition.run(name,()=>renderInfo(name)).then(done=>{if(done&&name==='about')aboutEntrance?.play();return done;});}
 function home(){return transition.run('home',()=>{stopContent();if(dialog.open)dialog.close();document.querySelector('.frame').classList.remove('is-reading');routeTo('/');});}
 dialog.addEventListener('click',event=>{
  const link=event.target.closest('[data-reader-page],[data-reader-home]');
  if(!link||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  if(link.hasAttribute('data-reader-home')){home();return;}
  const key=link.dataset.readerPage;
  if(key==='works'||key==='archive')collection(key);else info(key);
 });

 const hoverable=matchMedia('(hover:hover) and (pointer:fine)'),calm=matchMedia('(prefers-reduced-motion: reduce)');
 let loopCard=null,loopTimer=0;
 function stopLoop(){
  clearTimeout(loopTimer);const layer=loopCard?.querySelector('.cover-loop');loopCard=null;
  if(layer){layer.classList.remove('is-playing');setTimeout(()=>layer.remove(),400);}
 }
 function startLoop(card){
  if(card===loopCard)return;stopLoop();
  if(!card?.dataset.loop||calm.matches||navigator.connection?.saveData)return;
  loopCard=card;
  // A short pause, so sweeping the pointer across the page downloads nothing.
  loopTimer=setTimeout(()=>{
   const layer=new Image();layer.className='cover-loop';layer.alt='';
   layer.onload=()=>{if(loopCard===card)requestAnimationFrame(()=>layer.classList.add('is-playing'));};
   layer.onerror=()=>layer.remove();
   layer.src=card.dataset.loop;card.querySelector('.project-cover').append(layer);
  },140);
 }
 host.addEventListener('pointerover',event=>{if(hoverable.matches&&event.pointerType!=='touch')startLoop(event.target.closest?.('.project-card')??null);});
 host.addEventListener('pointerleave',stopLoop);
 function toggleArchiveRow(button){
  const open=button.getAttribute('aria-expanded')!=='true';
  host.querySelectorAll('.archive-toggle[aria-expanded="true"]').forEach(other=>{if(other!==button){other.setAttribute('aria-expanded','false');other.closest('.archive-row').classList.remove('is-open');other.nextElementSibling?.setAttribute('inert','');}});
  button.setAttribute('aria-expanded',String(open));button.closest('.archive-row').classList.toggle('is-open',open);
  const panel=button.closest('.archive-row').querySelector('.archive-panel');if(open)panel.removeAttribute('inert');else panel.setAttribute('inert','');
  host.querySelector('.archive-preview')?.classList.remove('is-visible');
 }
 host.addEventListener('pointerover',event=>{
  const row=event.target.closest?.('.archive-toggle');const preview=host.querySelector('.archive-preview');
  if(!preview||!hoverable.matches)return;
  if(!row||!row.dataset.preview||row.getAttribute('aria-expanded')==='true'){preview.classList.remove('is-visible');return;}
  const img=preview.querySelector('img');if(img.getAttribute('src')!==row.dataset.preview)img.src=row.dataset.preview;
  preview.classList.add('is-visible');
 });
 host.addEventListener('pointermove',event=>{const preview=host.querySelector('.archive-preview.is-visible');if(!preview)return;const name=event.target.closest?.('.archive-toggle')?.querySelector('.archive-name');const edge=name?name.getBoundingClientRect().right+48:0;const x=Math.min(Math.max(event.clientX+48,edge),innerWidth-preview.offsetWidth-24);preview.style.translate=`${x}px ${event.clientY-preview.offsetHeight/2}px`;});
 host.addEventListener('pointerleave',()=>host.querySelector('.archive-preview')?.classList.remove('is-visible'));
 dialog.addEventListener('cancel',event=>{event.preventDefault();home();});
 host.addEventListener('click',event=>{
  const button=event.target.closest('button,a');if(!button)return;
  if(event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  if(button.hasAttribute('data-archive-row')){toggleArchiveRow(button);return;}
  if(button.matches('[data-project]'))event.preventDefault();
  if(button.dataset.project){detail(button.dataset.project,button.querySelector("img"));return;}
  if(button.dataset.filter){collection(state.scope,button.dataset.filter).then(done=>{if(done)host.querySelector(`[data-filter="${state.category}"]`)?.focus({preventScroll:true});});return;}
  if(button.dataset.scope){collection(button.dataset.scope);return;}
  if(button.hasAttribute('data-reader-back')){const scroll=state.scroll;collection(state.scope,state.category).then(done=>{if(!done)return;dialog.scrollTop=scroll;host.querySelector('[data-project]')?.focus({preventScroll:true});});return;}
  if(button.hasAttribute('data-reader-contact'))onContact();
  if(button.classList.contains('copy-email')){
   const address=host.querySelector('a[href^="mailto:"]')?.href.slice(7);
   if(address)navigator.clipboard.writeText(address).then(()=>host.querySelector('.copy-status').textContent='已复制').catch(()=>host.querySelector('.copy-status').textContent='请选中并复制上方邮箱');
  }
 });
 dialog.addEventListener('close',()=>{if(dialog.open)return;document.querySelector('.frame').classList.remove('is-reading');routeTo('/');});
 const restoreRoute=event=>{
  transition.cancel();
  const route=resolvePortfolioRoute(location.pathname,records);if(!route)return;
  restoring=true;
  if(route.type==='home'){if(location.pathname.replace(/\/$/,'')==='/contact')history.replaceState({portfolio:true},'','/');if(event&&dialog.open){restoring=false;home();return;}if(dialog.open)dialog.close();document.querySelector('.frame').classList.remove('is-reading');document.title=homeTitle;}
  else if(route.type==='info'){renderInfo(route.name);if(route.name==='about')aboutEntrance?.play();}
  else if(route.type==='collection')renderCollection(route.scope,route.category);
  else {state.scope=route.scope;state.category='all';renderDetail(route.id);}
  restoring=false;
 };
 window.addEventListener('popstate',restoreRoute);restoreRoute();
 return {collection,detail,info,records};
}
