// Each navigation owns its animations. A newer request cancels the older commit.
export function latestNavigation(){
 let generation=0,cleanup=()=>{};
 return {
  cancel(){generation++;cleanup();cleanup=()=>{};},
  begin(dispose){this.cancel();const current=generation;cleanup=dispose;return ()=>current===generation;}
 };
}

export function createPaperTransition({dialog,host,homeTransition,cancelHomeTransition}){
 const navigation=latestNavigation();
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 return {
  cancel(){navigation.cancel();cancelHomeTransition?.();},
  async run(key,commit){
   const animations=[];
   const current=navigation.begin(()=>{animations.forEach(a=>a.cancel());cancelHomeTransition?.();document.body.classList.remove('is-page-turning');});
   // Only entering/leaving the installation moves a physical object.
   // Reader navigation stays short and does not replay a paper entrance.
   if(key==='home'||!dialog.open){
    const result=homeTransition?.(key,commit);if(result)return result;
   }
   if(reduced()){commit();return true;}
   const animate=async(frames,duration)=>{
    const a=host.animate(frames,{duration,easing:'ease-out',fill:'forwards'});animations.push(a);
    try{await a.finished;}catch{}return current();
   };
   if(dialog.open&&!await animate([{opacity:1},{opacity:0}],100))return false;
   commit();
   if(!await animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],200))return false;
   animations.forEach(a=>a.cancel());return true;
  }
 };
}
