// Each navigation owns its animations. A newer request cancels the older commit.
export function latestNavigation(){
 let generation=0,cleanup=()=>{};
 return {
  cancel(){generation++;cleanup();cleanup=()=>{};},
  begin(dispose){this.cancel();const current=generation;cleanup=dispose;return ()=>current===generation;}
 };
}

export function createPaperTransition({dialog,host,paperSource}){
 const navigation=latestNavigation();
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const visibleSource=()=>{
  const images=[...host.querySelectorAll('.about-portrait img,.info-art img,.detail-hero img,.project-cover img')];
  return images.find(img=>{const r=img.getBoundingClientRect();return r.bottom>100&&r.top<innerHeight&&r.width>0;});
 };
 function sourceData(source){
  if(!source)return null;
  return source.tagName==='IMG'?{src:source.currentSrc||source.src,rect:source.getBoundingClientRect()}:source;
 }
 return {
  cancel:()=>navigation.cancel(),
  async run(key,commit,source){
   let layer,entrance;const animations=[];
   const current=navigation.begin(()=>{animations.forEach(a=>a.cancel());entrance?.cancel();layer?.remove();document.body.classList.remove('is-page-turning');});
   if(reduced()){commit();return true;}
   const data=sourceData(source|| (dialog.open?visibleSource():paperSource?.(key)));
   const fallback={about:'./assets/paper/about-metal.png',contact:'./assets/paper/contact-long.webp',archive:'./assets/paper/archive-metal-reference.webp',works:'./assets/paper/projects-blue.webp'};
   layer=document.createElement('div');layer.className='paper-flight-layer';layer.setAttribute('aria-hidden','true');layer.setAttribute('popover','manual');
   const paper=document.createElement('img');paper.alt='';paper.src=data?.src||fallback[key]||fallback.works;layer.append(paper);document.body.append(layer);
   const topLayer=()=>{if(layer.showPopover){if(layer.matches(':popover-open'))layer.hidePopover();layer.showPopover();}else (dialog.open?dialog:document.body).append(layer);};
   topLayer();document.body.classList.add('is-page-turning');
   const width=Math.min(innerWidth*.5,380),height=Math.min(innerHeight*.68,550);
   paper.style.width=width+'px';paper.style.height=height+'px';
   const rect=data?.rect;
   const dx=rect?rect.left+rect.width/2-innerWidth/2:innerWidth*.33;
   const dy=rect?rect.top+rect.height/2-innerHeight/2:innerHeight*.38;
   const scale=rect?Math.min(1.7,Math.max(.18,Math.min(rect.width/width,rect.height/height))):.42;
   const animate=async(element,frames,options)=>{const a=element.animate(frames,options);animations.push(a);try{await a.finished;}catch{}return current();};
   if(!await animate(paper,[{transform:`translate(${dx}px,${dy}px) perspective(1000px) rotateY(-24deg) rotateZ(-9deg) scale(${scale})`,opacity:.4},{transform:'translate(0,0) perspective(1000px) rotateY(0) rotateZ(0) scale(1)',opacity:1}],{duration:520,easing:'cubic-bezier(.22,.7,.18,1)',fill:'forwards'}))return false;
   commit();topLayer();
   entrance=host.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,easing:'ease-out'});
   entrance.finished.catch(()=>{});
   if(!await animate(paper,[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.1) translateY(-10px)'}],{duration:220,easing:'ease-out',fill:'forwards'}))return false;
   layer.remove();document.body.classList.remove('is-page-turning');return true;
  }
 };
}
