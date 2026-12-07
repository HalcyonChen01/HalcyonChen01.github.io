import {createPaperTransition} from './page-transition.js';
import {projectMedia} from './project-media.js';
import {entryPageKey} from './scene-navigation.js';
import {collectionPath,projectPath,resolvePortfolioRoute} from './portfolio-routes.js';

const categories={all:'All work',ar:'AR / XR',interactive:'Interactive',motion:'3D / Motion'};
const identity={
 'Sonder':['sonder','motion','Character & visual development'],
 'AR Panda House':['panda','ar','3D modelling · Lighting · Animation'],
 'AR Elephant Valley':['elephant','ar','Spatial visuals · 3D content'],
 'Into the Thangka':['thangka','interactive','3D assets · Unreal Engine 5 development'],
 'WOMI':['womi','motion','Character & IP design'],
 'Alp':['alp','motion','Interactive installation · Motion'],
 'Goldfish':['goldfish','motion','3D visual · Motion'],
 'Macau Light Festival':['macau','ar','3D content · Lighting · Animation'],
 'ADM AR Portal':['adm','ar','AR visual content'],
};
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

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
 const homeTitle='Peiyu Chen — A little collection';let restoring=false;
 const routeTo=path=>{
  if(!restoring&&(location.pathname.replace(/\/$/,'')||'/')!==path)history.pushState({portfolio:true},'',path);
  const route=resolvePortfolioRoute(path,records);
  const label=route?.type==='info'?(route.name==='about'?'About':'Contact'):route?.type==='collection'?(route.category==='all'?(route.scope==='archive'?'Archive':'Projects'):categories[route.category]):host.querySelector('h2')?.textContent??'Portfolio';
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
  const pool=records.filter(p=>p.scope===state.scope),items=pool.filter(p=>state.category==='all'||p.category===state.category);
  return `<section class="reader-index">
   <div class="reader-heading"><div><p class="eyebrow">${state.scope==='archive'?'PAST EXPLORATIONS':'SELECTED PROJECTS'}</p><h2 id="reader-title" tabindex="-1">${state.scope==='archive'?'Archive.':'Works.'}</h2></div><p class="reader-intro">Art, objects &<br>spatial experiences.</p></div>
   <div class="reader-tools"><div class="reader-filters" aria-label="Project categories">${Object.entries(categories).filter(([key])=>key==='all'||pool.some(p=>p.category===key)).map(([key,label])=>`<button data-filter="${key}" aria-pressed="${state.category===key}">${label}</button>`).join('')}</div><button class="scope-switch" data-scope="${state.scope==='archive'?'works':'archive'}">${state.scope==='archive'?'Selected works':'View archive'}</button></div>
   <div class="project-grid">${items.map(p=>`<a class="project-card" href="${projectPath(p.id)}" data-project="${p.id}" aria-label="View ${escape(p.name)}"><span class="project-cover visual-${p.id}"><img src="${p.cover}" alt="${escape(p.name)} — original project artwork" loading="lazy" decoding="async"></span><span class="project-caption"><strong>${escape(p.name)}</strong><span>${escape(p.field)}</span></span></a>`).join('')}</div>
   <div class="reader-end"><span>PEIYU CHEN</span><button data-reader-contact>Get in touch</button></div></section>`;
 };
 function renderCollection(scope='works',category='all') {
  state.scope=scope;state.category=category;state.detail=null;
  host.innerHTML=collectionHTML();show();routeTo(collectionPath(scope,category));
 }
 function renderDetail(id) {
  const p=records.find(p=>p.id===id);if(!p)return;
  state.scroll=dialog.scrollTop;state.detail=id;
  host.innerHTML=`<article class="project-detail"><div class="reader-topline"><button class="reader-back" data-reader-back>Back to ${state.scope==='archive'?'archive':'works'}</button><span>${escape(p.field)}</span></div>
   <div class="detail-heading"><p class="eyebrow">${categories[p.category]} / ${p.scope==='archive'?'ARCHIVE':'SELECTED WORK'}</p><h2 id="reader-title" tabindex="-1">${escape(p.name)}</h2></div>
   <div class="detail-hero"><figure class="visual-${p.id}"><img src="${p.cover}" alt="${escape(p.name)} — project visual" decoding="async"></figure><div class="detail-intro"><p class="project-description">${escape(p.detail)}</p><dl><dt>Practice</dt><dd>${escape(p.contribution)}</dd><dt>Format</dt><dd>${escape(p.field)}</dd></dl>${p.links.map(url=>`<a class="film-link" href="${escape(url)}" target="_blank" rel="noopener noreferrer">Watch project film <span>Original portfolio link</span></a>`).join('')}</div></div>
   <div class="gallery-heading"><h3>Project studies</h3><p>Visual development & process</p></div>
   <div class="project-gallery">${p.images.map((image,i)=>`<figure><a href="${image}" target="_blank" rel="noopener" aria-label="Open ${escape(p.name)} study at full size"><img src="${image}" alt="${escape(p.name)} — portfolio study ${i+1}" loading="lazy" decoding="async"></a></figure>`).join('')}</div>
   <div class="reader-end"><button data-reader-back>Back to ${state.scope==='archive'?'archive':'works'}</button></div></article>`;
  show();routeTo(projectPath(id));focusHeading();
 }
 function renderInfo(name) {
  host.innerHTML=name==='about'
   ?`<section class="reader-info reader-about"><div class="about-layout"><figure class="about-portrait"><img src="./assets/about/halcyon-portrait.webp" alt="Halcyon Chen in a cobblestone street, wearing a paper bag over her head" decoding="async"></figure><div class="about-copy">${panels[name]}</div></div></section>`
   :`<section class="reader-info"><div class="info-layout"><div class="info-copy">${panels[name]}</div><figure class="info-art"><img src="./assets/paper/contact-long.webp" alt="Contact artwork"></figure></div></section>`;
  const heading=host.querySelector('h2');heading.id='reader-title';heading.tabIndex=-1;
  show();routeTo('/'+name);
 }
  function collection(scope='works',category='all') {return transition.run(entryPageKey(scope,category),()=>renderCollection(scope,category));}
 function detail(id,source) {return transition.run(state.scope,()=>renderDetail(id),source);}
 function info(name) {return transition.run(name,()=>renderInfo(name));}
 function home(){return transition.run('home',()=>{if(dialog.open)dialog.close();document.querySelector('.frame').classList.remove('is-reading');routeTo('/');});}
 dialog.addEventListener('click',event=>{
  const link=event.target.closest('[data-reader-page],[data-reader-home]');
  if(!link||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  if(link.hasAttribute('data-reader-home')){home();return;}
  const key=link.dataset.readerPage;
  if(key==='works'||key==='archive')collection(key);else info(key);
 });
 dialog.addEventListener('cancel',event=>{event.preventDefault();home();});
 host.addEventListener('click',event=>{
  const button=event.target.closest('button,a');if(!button)return;
  if(event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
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
  if(route.type==='home'){if(event&&dialog.open){restoring=false;home();return;}if(dialog.open)dialog.close();document.querySelector('.frame').classList.remove('is-reading');document.title=homeTitle;}
  else if(route.type==='info')renderInfo(route.name);
  else if(route.type==='collection')renderCollection(route.scope,route.category);
  else {state.scope=route.scope;state.category='all';renderDetail(route.id);}
  restoring=false;
 };
 window.addEventListener('popstate',restoreRoute);restoreRoute();
 return {collection,detail,info,records};
}
