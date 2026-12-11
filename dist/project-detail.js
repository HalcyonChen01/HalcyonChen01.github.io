const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// One image inside a gallery row: links to the full-size file, swaps animated media for a still poster under reduced motion.
function mediaImage(p,url,captions=p.captions){
 const size=p.imageSizes?.[url],poster=p.animatedImages?.[url],number=p.images.indexOf(url)+1,caption=captions?.[url];
 const label=caption??(poster?'animated film':'project image '+number);
 const tag=`<img src="${escape(url)}" alt="${escape(p.name)} — ${escape(label)}" ${size?`width="${size[0]}" height="${size[1]}"`:''} loading="lazy" decoding="async">`;
 return `<a href="${escape(url)}" target="_blank" rel="noopener" aria-label="Open ${escape(p.name)} ${escape(label)} at full size">${poster?`<picture><source media="(prefers-reduced-motion: reduce)" srcset="${escape(poster)}">${tag}</picture>`:tag}</a>${caption?`<figcaption>${escape(caption)}</figcaption>`:''}`;
}

function rowsHTML(p,rows,reveal=true,captions=p.captions){
 const attr=reveal?' data-scroll-reveal':'';
 return rows.map(row=>{
  if(row.length===1){const url=row[0],size=p.imageSizes?.[url],width=p.imageWidths?.[url]??(size?Math.min(size[0],size[1]>size[0]?960:1280):null);return `<figure${attr}${width?` style="--image-width:${width}px"`:''}>${mediaImage(p,url,captions)}</figure>`;}
  const columns=row.map(url=>{const size=p.imageSizes?.[url];return `${size?size[0]/size[1]:1}fr`;}).join(' ');
  return `<div class="story-media-row"${attr} style="--media-columns:${columns}">${row.map(url=>`<figure>${mediaImage(p,url,captions)}</figure>`).join('')}</div>`;
 }).join('');
}

export function galleryHTML(p){return rowsHTML(p,p.galleryRows??p.images.map(url=>[url]));}
export const sonderGalleryHTML=galleryHTML;

// Click-to-load film (YouTube or Vimeo): nothing is requested from the video host until the visitor presses play.
const filmSource=f=>f.vimeo?{embed:`https://player.vimeo.com/video/${encodeURIComponent(f.vimeo)}?autoplay=1&dnt=1`,url:`https://vimeo.com/${f.vimeo}`,label:'Watch on Vimeo ↗'}
 :f.vimeoShowcase?{embed:`https://vimeo.com/showcase/${encodeURIComponent(f.vimeoShowcase)}/embed?autoplay=1&dnt=1`,url:`https://vimeo.com/showcase/${f.vimeoShowcase}`,label:'Watch on Vimeo ↗'}
 :f.youtubePlaylist?{embed:`https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(f.youtubePlaylist)}&autoplay=1&rel=0&playsinline=1`,url:`https://www.youtube.com/playlist?list=${f.youtubePlaylist}`,label:'Watch on YouTube ↗'}
 :{embed:`https://www.youtube-nocookie.com/embed/${encodeURIComponent(f.youtube)}?autoplay=1&rel=0&playsinline=1`,url:`https://youtu.be/${f.youtube}`,label:'Watch on YouTube ↗'};
function filmHTML(p){
 const f=p.film;if(!f)return '';
 const src=filmSource(f);
 return `<figure class="story-film" data-scroll-reveal>
  <div class="story-film-frame"><button type="button" class="story-film-play" data-film-play="${escape(src.embed)}" data-film-title="${escape(f.title??p.name)}" aria-label="Play ${escape(f.title??p.name)} film">${f.poster?`<img src="${escape(f.poster)}" alt="" loading="lazy" decoding="async">`:''}<span class="story-film-icon" aria-hidden="true"></span></button></div>
  <figcaption><span>${escape(f.caption??'Film')}</span><a href="${escape(src.url)}" target="_blank" rel="noopener noreferrer">${src.label}</a></figcaption>
 </figure>`;
}

// Live real-time scene (Code Lab): nothing is downloaded until the visitor presses play.
function demoHTML(p){
 const d=p.demo;if(!d)return '';
 return `<figure class="story-film story-demo" data-scroll-reveal>
  <div class="story-film-frame"><button type="button" class="story-film-play" data-demo-play="${escape(d.src)}" data-film-title="${escape(p.name)}" aria-label="Play the ${escape(p.name)} live scene">${d.poster?`<img src="${escape(d.poster)}" alt="" loading="lazy" decoding="async">`:''}<span class="story-film-icon" aria-hidden="true"></span><span class="story-demo-label">Play the live scene${d.size?` · ${escape(d.size)}`:''}</span></button></div>
  <figcaption><span>${escape(d.caption??'Live scene')}</span><a href="${escape(d.src)}" target="_blank" rel="noopener">Open full screen ↗</a></figcaption>
 </figure>`;
}

// Narrative chapters: a short heading block followed by full-width stills and loops.
function chaptersHTML(p){
 if(!p.chapters?.length)return '';
 return p.chapters.map((c,i)=>`<section class="story-chapter" aria-labelledby="chapter-${i+1}">
  <div class="story-chapter-head" data-scroll-reveal><p class="eyebrow">${escape(c.eyebrow??'Chapter '+String(i+1).padStart(2,'0'))}</p><h3 id="chapter-${i+1}">${escape(c.title)}</h3>${c.text?`<p>${escape(c.text)}</p>`:''}</div>
  ${rowsHTML(p,c.rows,true,{...p.captions,...c.captions})}
 </section>`).join('');
}

// Interaction system: a row of control glyphs (drawn here, not taken from artwork) and the step-by-step loop of play.
const glyphs={
 click:'<rect x="15" y="6" width="18" height="30" rx="9"/><path d="M24 6v11M15 17h18"/><path class="glyph-accent" d="M24 7.5a7.5 7.5 0 0 0-7.5 7.5v2H24z"/><path d="M10 42h28"/>',
 drag:'<path d="M6 24h36M13 17l-7 7 7 7M35 17l7 7-7 7"/><circle class="glyph-accent" cx="24" cy="24" r="4"/>',
 dialogue:'<path d="M7 10h34v22H22l-9 8v-8H7z"/><path class="glyph-accent" d="M14 18h20M14 24h13"/>',
 enter:'<path d="M26 7h14v34H26"/><path d="M6 24h24M22 16l8 8-8 8"/><path class="glyph-accent" d="M40 7v34"/>',
 explore:'<circle cx="24" cy="24" r="17"/><path class="glyph-accent" d="M24 11l5 13-5 13-5-13z"/>',
 ray:'<path d="M7 41l7-7"/><rect x="5" y="30" width="9" height="13" rx="3" transform="rotate(45 9.5 36.5)"/><path class="glyph-accent" d="M17 31L39 9"/><circle class="glyph-accent" cx="40" cy="8" r="3"/>',
 grab:'<path d="M15 25V14a3 3 0 0 1 6 0v9M21 22V11a3 3 0 0 1 6 0v11M27 22V13a3 3 0 0 1 6 0v11M33 24v-4a3 3 0 0 1 6 0v9c0 8-5 13-12 13h-3c-5 0-9-3-11-8l-3-7a3 3 0 0 1 5-3l3 4"/><path class="glyph-accent" d="M5 12a11 11 0 0 1 9-7"/>',
 eye:'<path d="M4 24c5-9 12-14 20-14s15 5 20 14c-5 9-12 14-20 14S9 33 4 24z"/><circle class="glyph-accent" cx="24" cy="24" r="6"/>',
 pinch:'<path d="M18 40v-9l-6-8a3 3 0 0 1 5-3l3 4V10a3 3 0 0 1 6 0v12"/><path d="M26 22h4a8 8 0 0 1 8 8v2c0 5-4 8-9 8H18"/><circle class="glyph-accent" cx="34" cy="12" r="4"/><path class="glyph-accent" d="M26 12h4"/>',
 palm:'<path d="M6 33c6-2 12-3 18-3s12 1 18 3"/><path d="M6 33l3 7c5-2 10-3 15-3s10 1 15 3l3-7"/><rect class="glyph-accent" x="15" y="6" width="18" height="18" rx="2"/>'
};
function interactionHTML(p){
 const it=p.interaction;if(!it)return '';
 return `<section class="story-interaction" aria-labelledby="interaction-title">
  <div class="story-interaction-head" data-scroll-reveal><p class="eyebrow">${escape(it.eyebrow??'Interaction')}</p><h3 id="interaction-title">${escape(it.title)}</h3>${it.intro?`<p>${escape(it.intro)}</p>`:''}</div>
  ${it.controls?.length?`<ul class="story-controls" data-scroll-reveal aria-label="Controls" style="--control-columns:${Math.min(it.controls.length,4)}">${it.controls.map(c=>`<li><svg viewBox="0 0 48 48" aria-hidden="true">${glyphs[c.icon]??''}</svg><b>${escape(c.verb)}</b><span>${escape(c.text)}</span></li>`).join('')}</ul>`:''}
  <ol class="story-flow" style="--flow-columns:${it.steps.length===3?3:2}">${it.steps.map((s,i)=>`<li class="story-flow-step" data-scroll-reveal><figure>${mediaImage(p,s.media,{...p.captions,[s.media]:undefined})}</figure><div><span class="story-step-index">${String(i+1).padStart(2,'0')}</span><h4>${escape(s.title)}</h4><p>${escape(s.text)}</p></div></li>`).join('')}</ol>
 </section>`;
}

function processHTML(p){
 const pr=p.process;if(!pr)return '';
 return `<section class="story-process" aria-labelledby="process-title">
  <div class="story-process-head" data-scroll-reveal><p class="eyebrow">${escape(pr.eyebrow??'Process')}</p><h3 id="process-title">${escape(pr.title)}</h3>${pr.intro?`<p>${escape(pr.intro)}</p>`:''}</div>
  <ol class="story-steps">${pr.steps.map((s,i)=>`<li class="story-step" data-scroll-reveal>
   <div class="story-step-text"><span class="story-step-index">${String(i+1).padStart(2,'0')}</span><h4>${escape(s.title)}</h4>${s.tools?`<p class="story-step-tools">${escape(s.tools)}</p>`:''}<p>${escape(s.text)}</p></div>
   <div class="story-step-media">${rowsHTML(p,s.rows,false,{...p.captions,...s.captions})}</div>
  </li>`).join('')}</ol>
 </section>`;
}

// Closing list of exhibitions and screenings: each entry is {event, detail}.
function exhibitionsHTML(p){
 if(!p.exhibitions?.length)return '';
 return `<section class="story-exhibitions" aria-labelledby="exhibitions-title" data-scroll-reveal>
  <p class="eyebrow">Exhibitions</p><h3 id="exhibitions-title">Shown at</h3>
  <ul>${p.exhibitions.map(x=>`<li><span>${escape(x.year??'')}</span><b>${escape(x.event)}</b>${x.detail?`<em>${escape(x.detail)}</em>`:''}</li>`).join('')}</ul>
 </section>`;
}

export function projectDetailHTML(project,category){
 const p=project,software=p.software??[],videos=p.videos??[],about=p.about??[p.detail];
 return `<article class="project-detail project-story" data-project-id="${escape(p.id)}">
  <section class="story-banner" aria-label="${escape(p.name)} banner"><img src="${escape(p.banner??p.cover)}" alt="${escape(p.name)} — project visual" fetchpriority="high" decoding="async"><h2 id="reader-title" tabindex="-1">${escape(p.name)}${p.subtitle?`<span class="story-subtitle">${escape(p.subtitle)}</span>`:''}</h2></section>
  <div class="story-content">
   <div class="story-overview">
    <section class="story-about"><h3>About</h3>${about.map(text=>`<p>${escape(text)}</p>`).join('')}</section>
    <section class="story-facts">${software.length?`<div><h3>Software</h3><p>${software.map(escape).join('<br>')}</p></div>`:''}<div><h3>Category</h3><p>${escape(category)}</p></div></section>
    ${p.contribution||p.links.length?`<section class="story-credits">${p.contribution?`<div><h3>Role</h3><p>${escape(p.contribution)}</p></div>`:''}${p.links.length?`<div><h3>Links</h3>${p.links.map((url,i)=>`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(p.linkLabels?.[i]??'Watch project film'+(p.links.length>1?' '+(i+1):''))}</a>`).join('')}</div>`:''}</section>`:''}
   </div>
   <div class="story-media">${demoHTML(p)}${filmHTML(p)}${p.galleryRows?galleryHTML(p):p.images.map((url,i)=>`<figure data-scroll-reveal><a href="${escape(url)}" target="_blank" rel="noopener" aria-label="Open ${escape(p.name)} image ${i+1} at full size"><img src="${escape(url)}" alt="${escape(p.name)} — project image ${i+1}" ${p.imageSizes?.[url]?`width="${p.imageSizes[url][0]}" height="${p.imageSizes[url][1]}"`:""} loading="lazy" decoding="async"></a></figure>`).join('')}${interactionHTML(p)}${chaptersHTML(p)}${videos.map((video,i)=>`<figure data-scroll-reveal><video controls playsinline preload="metadata"${video.poster?` poster="${escape(video.poster)}"`:''} aria-label="${escape(p.name)} — project video ${i+1}"><source src="${escape(video.src)}">Your browser does not support this video.</video></figure>`).join('')}${processHTML(p)}${exhibitionsHTML(p)}</div>
   <div class="reader-end"><button data-reader-back>Back to Project</button></div>
  </div>
 </article>`;
}

export function mountProjectReveals(section,scrollRoot){
 const media=[...section.querySelectorAll('[data-scroll-reveal]')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let observer;
 const showAll=()=>{section.classList.remove('story-reveals-ready');observer?.disconnect();};
 if(!reduced.matches&&typeof IntersectionObserver!=='undefined'){
  observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}}},{root:scrollRoot,rootMargin:'0px 0px -32px 0px',threshold:0});
  section.classList.add('story-reveals-ready');media.forEach(item=>observer.observe(item));
 }
 // Entrance motion and a gentle banner parallax, both off under reduced motion.
 let frame=0;
 const banner=section.querySelector('.story-banner');
 const parallax=()=>{frame=0;if(!banner)return;const shift=Math.min(scrollRoot.scrollTop,banner.offsetHeight)*.32;section.style.setProperty('--banner-shift',shift.toFixed(1)+'px');};
 const onScroll=()=>{if(!frame)frame=requestAnimationFrame(parallax);};
 if(!reduced.matches){section.classList.add('story-motion');scrollRoot.addEventListener('scroll',onScroll,{passive:true});}
 const stopMotion=()=>{section.classList.remove('story-motion');section.style.removeProperty('--banner-shift');scrollRoot.removeEventListener('scroll',onScroll);cancelAnimationFrame(frame);frame=0;};
 const onReduce=()=>{if(reduced.matches){showAll();stopMotion();}};reduced.addEventListener?.('change',onReduce);
 const onFilm=event=>{
  const demo=event.target.closest?.('[data-demo-play]');
  if(demo){
   // Same-origin scene only; the home calendar stops rendering while it runs.
   const src=new URL(demo.dataset.demoPlay,document.baseURI);if(src.origin!==location.origin)return;
   const frame=document.createElement('iframe');frame.src=src.href;frame.title=`${demo.dataset.filmTitle} — live scene`;frame.allow='fullscreen';
   demo.replaceWith(frame);document.querySelector('.frame')?.classList.add('is-demo-playing');frame.closest('figure')?.scrollIntoView({block:'center',behavior:'smooth'});frame.focus({preventScroll:true});return;
  }
  const button=event.target.closest?.('[data-film-play]');if(!button)return;
  const frame=document.createElement('iframe');
  const src=new URL(button.dataset.filmPlay);if(!['www.youtube-nocookie.com','vimeo.com','player.vimeo.com'].includes(src.hostname))return;
  frame.src=src.href;
  frame.title=`${button.dataset.filmTitle} — film`;frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
  button.replaceWith(frame);frame.focus();
 };
 section.addEventListener('click',onFilm);
 return ()=>{showAll();stopMotion();reduced.removeEventListener?.('change',onReduce);section.removeEventListener('click',onFilm);section.querySelectorAll('video').forEach(video=>video.pause());section.querySelectorAll('.story-film iframe').forEach(frame=>frame.remove());document.querySelector('.frame')?.classList.remove('is-demo-playing');};
}
