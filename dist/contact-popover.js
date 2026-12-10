// Contact opens a small card with the email address instead of jumping straight to the mail app.
// The mailto href stays on every link, so it still works without this script.
let card=null,anchor=null,point=null,openedAt=0;

function close(){if(!card)return;card.remove();anchor?.setAttribute('aria-expanded','false');card=anchor=point=null;}

function place(){
 if(!card||!anchor)return;
 const w=card.offsetWidth,h=card.offsetHeight;
 // Opened from the 3D Contact paper: sit beside the click point instead of under the nav link.
 const r=point?{left:point.x,right:point.x+w/2,top:point.y,bottom:point.y}:anchor.getBoundingClientRect();
 let left=Math.min(window.innerWidth-w-16,Math.max(16,r.right-w));
 let top=r.bottom+12;if(top+h>window.innerHeight-16)top=Math.max(16,r.top-h-12);
 card.style.left=left+'px';card.style.top=top+'px';
}

export function openContact(link,at=null){
 const email=link.getAttribute('href').slice(7);
 if(card&&anchor===link&&!at){close();return;}
 close();anchor=link;point=at;openedAt=performance.now();link.setAttribute('aria-expanded','true');
 card=document.createElement('div');card.className='contact-card';card.setAttribute('role','dialog');card.setAttribute('aria-label','Contact');
 card.innerHTML=`<span class="contact-card-label">Email</span><a class="contact-card-mail" href="mailto:${email}">${email}</a><button type="button" class="contact-card-copy">Copy</button>`;
 (link.closest('dialog')||document.body).append(card);place();
 card.querySelector('.contact-card-copy').addEventListener('click',event=>{
  const button=event.currentTarget;
  navigator.clipboard?.writeText(email).then(()=>{button.textContent='Copied';setTimeout(()=>{if(button.isConnected)button.textContent='Copy';},1600);}).catch(()=>getSelection().selectAllChildren(card.querySelector('.contact-card-mail')));
 });
 card.querySelector('.contact-card-mail').focus({preventScroll:true});
}

export function mountContactPopover(){
 document.addEventListener('click',event=>{
  const link=event.target.closest?.('a[href^="mailto:"]');
  if(link&&!link.closest('.contact-card')&&link.textContent.trim()==='Contact'){event.preventDefault();openContact(link);return;}
  // The click that ends the tap which opened the card must not close it again.
  if(card&&!card.contains(event.target)&&performance.now()-openedAt>400)close();
 },true);
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&card){event.preventDefault();event.stopPropagation();const a=anchor;close();a?.focus();}},true);
 addEventListener('resize',place);addEventListener('scroll',place,true);
}
