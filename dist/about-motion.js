// Scoped to About: other reader pages never mount this controller.
export function prepareAboutEntrance(section){
 if(!section)return null;
 const heading=section.querySelector('h2'),copy=section.querySelector('.about-copy'),photo=section.querySelector('.about-portrait');
 const title=heading.textContent;heading.setAttribute('aria-label',title);
 const letters=Array.from(title,character=>{const span=document.createElement('span');span.className='about-letter';span.textContent=character;span.setAttribute('aria-hidden','true');return span;});
 heading.replaceChildren(...letters);
 const introduction=document.createElement('div');introduction.className='about-introduction';
 for(const child of [...copy.children])if(child!==heading)introduction.append(child);
 copy.append(introduction);section.classList.add('about-enter-pending');
 let played=false,disposed=false;const animations=[];
 const cleanup=()=>{section.classList.remove('about-enter-pending','about-is-entering');for(const animation of animations)animation.cancel();};
 return {
  cancel(){disposed=true;cleanup();},
  play(){
   if(played||disposed)return;played=true;
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){cleanup();return;}
   section.classList.remove('about-enter-pending');section.classList.add('about-is-entering');
   letters.forEach((letter,index)=>animations.push(letter.animate([{opacity:0},{opacity:1}],{duration:1,delay:index*48,fill:'both'})));
   const delay=letters.length*48+100;
   animations.push(introduction.animate([{maskPosition:'100% 0',opacity:0},{maskPosition:'0% 0',opacity:1}],{delay,duration:850,easing:'ease-out',fill:'both'}));
   animations.push(photo.animate([{maskPosition:'0 100%',opacity:0},{maskPosition:'0 0%',opacity:1}],{delay,duration:950,easing:'ease-out',fill:'both'}));
   Promise.all(animations.map(animation=>animation.finished.catch(()=>{}))).then(()=>{if(!disposed)cleanup();});
  }
 };
}
