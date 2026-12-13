// Motion and interaction for the Project index, and the sky behind both Project and Archive. Everything here is additive: without it the page is still a plain list of links.
const ease='cubic-bezier(.2,.65,.3,1)';
const clamp=(v,a,b)=>Math.min(Math.max(v,a),b);

export function createProjectMotion({dialog,host}) {
 const hoverable=matchMedia('(hover:hover) and (pointer:fine)'),calm=matchMedia('(prefers-reduced-motion: reduce)'),wide=matchMedia('(min-width:651px)');
 let root=null,grid=null,cursor=null,observer=null;
 let frame=0,hot=null,loopTimer=0,scrollQueued=false,filterRun=0;
 const pointer={x:0,y:0},soft={x:0,y:0};
 // Frosted glass over the home page's landscape. One fixed layer behind the page; only its picture moves, from sky to meadow.
 const sky=document.createElement('div');sky.className='project-sky';sky.setAttribute('aria-hidden','true');sky.append(document.createElement('i'));dialog.prepend(sky);
 const veil=document.createElement('div');veil.className='project-veil';veil.setAttribute('aria-hidden','true');sky.after(veil);
 // Archive: the home page's own grass and stones stand in front; the list passes behind them and they rise towards the end.
 const meadow=document.createElement('div');meadow.className='archive-meadow';meadow.setAttribute('aria-hidden','true');meadow.append(document.createElement('i'));veil.after(meadow);
 dialog.addEventListener('pointermove',event=>{if(event.pointerType!=='touch'&&!calm.matches&&dialog.classList.contains('has-meadow'))meadow.style.setProperty('--mx',(event.clientX/innerWidth-.5).toFixed(3));},{passive:true});
 let bubbles=null;
 // Bubbles are an extra: if WebGL is missing, the page simply goes without them.
 const floatBubbles=kind=>{const page=root;import('./project-bubbles.js').then(({createProjectBubbles})=>{if(root!==page||!page)return;bubbles??=createProjectBubbles({dialog,calm});bubbles.start(page,()=>({hot}),kind);}).catch(error=>console.warn('Project bubbles are off:',error.message));};
 const cards=()=>grid?[...grid.children]:[];
 const visible=()=>cards().filter(card=>!card.hidden);

 // --- scroll: each picture drifts inside its frame
 function layout(){
  visible().forEach((card,i)=>{card.style.setProperty('--i',i%2);card.classList.toggle('is-right',i%2===1);});
 }
 function onScroll(){
  if(scrollQueued||!dialog.classList.contains('has-sky'))return;scrollQueued=true;
  requestAnimationFrame(()=>{
   scrollQueued=false;if(!dialog.classList.contains('has-sky'))return;
   dialog.classList.toggle('is-scrolled',dialog.scrollTop>24);
   sky.style.setProperty('--sky',calm.matches?0:clamp(dialog.scrollTop/Math.max(dialog.scrollHeight-dialog.clientHeight,1),0,1).toFixed(4));
   if(!grid&&!root)meadow.style.setProperty('--rise',clamp(dialog.scrollTop/Math.max(dialog.scrollHeight-dialog.clientHeight,1),0,1).toFixed(4));
   if(calm.matches||!grid)return;
   const h=dialog.clientHeight;
   const shifts=visible().map(card=>{const r=card.firstElementChild.getBoundingClientRect();return r.bottom<-80||r.top>h+80?null:[card,clamp(((r.top+r.height/2)/h-.5)*2,-1,1)];});
   shifts.forEach(item=>item&&item[0].style.setProperty('--p',item[1].toFixed(3)));
  });
 }

 // --- looping cover, requested only after the pointer rests on a project
 function stopLoop(){
  clearTimeout(loopTimer);
  root?.querySelectorAll('.cover-loop').forEach(layer=>{layer.classList.remove('is-playing');setTimeout(()=>layer.remove(),400);});
 }
 function startLoop(card,frameEl){
  stopLoop();if(!card.dataset.loop||calm.matches||navigator.connection?.saveData)return;
  loopTimer=setTimeout(()=>{
   const layer=new Image();layer.className='cover-loop';layer.alt='';layer.dataset.of=card.dataset.project;
   layer.onload=()=>{if(hot===card)layer.classList.add('is-playing');};
   layer.onerror=()=>layer.remove();
   frameEl.append(layer);layer.src=card.dataset.loop;
  },160);
 }

 // --- pointer: tilt + "View" label
 function setHot(card){
  if(card===hot)return;
  if(hot){hot.classList.remove('is-hot');['--rx','--ry'].forEach(k=>hot.style.removeProperty(k));}
  const entering=!hot;hot=card;stopLoop();
  grid?.classList.toggle('has-hot',!!card);
  cursor?.classList.toggle('is-visible',!!card);
  if(!card)return;
  card.classList.add('is-hot');
  if(entering){soft.x=pointer.x;soft.y=pointer.y;}
  startLoop(card,card.querySelector('.project-cover'));
  if(!frame)frame=requestAnimationFrame(tick);
 }
 function tick(){
  frame=0;if(!hot||!root)return;
  const dx=pointer.x-soft.x,dy=pointer.y-soft.y,k=calm.matches?1:.16;
  soft.x+=dx*k;soft.y+=dy*k;
  cursor.style.translate=`${soft.x}px ${soft.y}px`;
  frame=requestAnimationFrame(tick);
 }
 host.addEventListener('pointermove',event=>{
  if(!grid||event.pointerType==='touch'||!hoverable.matches)return;
  pointer.x=event.clientX;pointer.y=event.clientY;
  const card=event.target.closest?.('.project-card')??null;setHot(card);
  if(card&&!calm.matches){
   const r=card.getBoundingClientRect();
   card.style.setProperty('--ry',`${(((event.clientX-r.left)/r.width-.5)*5).toFixed(2)}deg`);
   card.style.setProperty('--rx',`${((.5-(event.clientY-r.top)/r.height)*5).toFixed(2)}deg`);
  }
 });
 host.addEventListener('pointerleave',()=>setHot(null));
 dialog.addEventListener('scroll',()=>{
  onScroll();
  // The page moved under a resting pointer: follow whatever is there now.
  if(hot)setHot(document.elementFromPoint(pointer.x,pointer.y)?.closest('.project-card')??null);
 },{passive:true});
 addEventListener('resize',onScroll);

 // --- changes of filter: kept cards glide to their new place, new ones fade in
 async function rearrange(change){
  const run=++filterRun;setHot(null);
  if(calm.matches){change();layout();onScroll();return;}
  const before=new Map(visible().map(card=>[card,card.getBoundingClientRect()]));
  change();layout();revealAll();
  const h=dialog.clientHeight;
  const moves=visible().map((card,i)=>[card,i,card.getBoundingClientRect(),before.get(card)]);
  if(run!==filterRun)return;
  for(const [card,i,now,old] of moves){
   card.getAnimations().forEach(a=>{if(a.id==='arrange')a.cancel();});
   if(now.top>h&&(!old||old.top>h))continue;
   const near=old&&old.top<h*1.5&&old.bottom>-h*.5;
   const from=near?{transform:`translate(${old.left-now.left}px,${old.top-now.top}px)`,opacity:1}:{transform:'translateY(36px)',opacity:0};
   card.animate([from,{transform:'none',opacity:1}],{id:'arrange',duration:near?700:560,delay:near?0:Math.min(i,6)*45,easing:ease,fill:'backwards'});
  }
  onScroll();
 }
 const matches=(card,category)=>category==='all'||card.dataset.category===category;
 function filter(category){
  if(!grid)return false;
  root.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===category)));
  rearrange(()=>cards().forEach(card=>{card.hidden=!matches(card,category);}));
  return true;
 }
 function revealAll(){observer?.disconnect();cards().forEach(card=>card.classList.remove('is-waiting'));}

 // Same size as .story-banner, so the picture lands exactly on it.
 const bannerHeight=()=>wide.matches?Math.min(clamp(innerWidth*.58,300,720),innerHeight):Math.min(innerHeight*.62,640);
 // --- opening a project: its cover grows to fill the page while the project loads behind it
 async function open(card,navigate){
  const cover=card?.querySelector('.project-cover'),r=cover?.getBoundingClientRect();
  if(!r?.width||calm.matches)return navigate();
  const source=[...cover.querySelectorAll('.cover-loop.is-playing')].pop()??cover.querySelector('img');
  const ghost=document.createElement('div');ghost.className='cover-ghost';ghost.setAttribute('aria-hidden','true');
  const img=new Image();img.alt='';img.src=source.src;img.style.objectPosition=getComputedStyle(source).objectPosition;ghost.append(img);

  dialog.append(ghost);setHot(null);
  try{
   const grow=ghost.animate([{left:`${r.left}px`,top:`${r.top}px`,width:`${r.width}px`,height:`${r.height}px`},{left:0,top:0,width:`${dialog.clientWidth}px`,height:`${bannerHeight()}px`}],{duration:620,easing:'cubic-bezier(.6,.05,.2,1)',fill:'forwards'});
   const [done]=await Promise.all([navigate(),grow.finished.catch(()=>{})]);
   await ghost.animate([{opacity:1},{opacity:0}],{duration:380,easing:'ease-out',fill:'forwards'}).finished.catch(()=>{});
   return done;
  }finally{ghost.remove();}
 }

 function unmount(){bubbles?.stop();dialog.classList.remove('has-sky','is-scrolled','has-meadow');setHot(null);cancelAnimationFrame(frame);frame=0;filterRun++;observer?.disconnect();observer=null;root=grid=cursor=null;}
 function mount(category){
  unmount();root=host.querySelector('.reader-projects');grid=root?.querySelector('.project-grid')??null;
  if(!root)return;
  dialog.classList.add('has-sky');
  if(!grid){root=null;dialog.classList.add('has-meadow');onScroll();return;}
  cards().forEach(card=>{card.hidden=!matches(card,category);});
  cursor=Object.assign(document.createElement('span'),{className:'cursor-view',textContent:'View'});
  cursor.setAttribute('aria-hidden','true');root.append(cursor);
  layout();onScroll();floatBubbles();
  if(calm.matches||!('IntersectionObserver'in window))return;
  // Entrances wait until a card is actually on screen.
  cards().forEach(card=>card.classList.add('is-waiting'));
  observer=new IntersectionObserver(entries=>entries.forEach(e=>{
   if(!e.isIntersecting&&e.boundingClientRect.top>0)return;
   if(!e.target.hidden){e.target.classList.remove('is-waiting');observer?.unobserve(e.target);}
  }),{root:dialog,rootMargin:'0px 0px -6% 0px'});
  cards().forEach(card=>observer.observe(card));
 }
 // About: the same sky, with the floating things arranged around the portrait and text.
 function mountAbout(){
  unmount();root=host.querySelector('.reader-about');if(!root)return;
  dialog.classList.add('has-sky');onScroll();floatBubbles('about');
 }
 return {mount,mountAbout,unmount,filter,open};
}
