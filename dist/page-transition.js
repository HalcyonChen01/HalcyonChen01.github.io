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
   const animations=[];let previewing=false;
   const clearPreview=()=>{if(!previewing)return;previewing=false;dialog.style.removeProperty('transform');dialog.classList.remove('is-page-previewing');};
   const current=navigation.begin(()=>{animations.forEach(a=>a.cancel());clearPreview();cancelHomeTransition?.();document.body.classList.remove('is-page-turning');});
   // Only entering/leaving the installation moves a physical object.
   // Reader navigation stays short and does not replay a paper entrance.
   if(key==='home'||!dialog.open){
    const enter=key!=='home'&&!dialog.open&&!reduced();
    const reveal=async()=>{
     if(!enter){commit();return;}
     previewing=true;
     dialog.classList.add('is-page-previewing');
     dialog.style.transform='none';
     commit();
     // The real curved sheet already fills the view. Dissolve into its destination.
     const animation=dialog.animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out',fill:'forwards'});
     animations.push(animation);
     try{await animation.finished;}catch{}
     if(current()){animation.cancel();clearPreview();}
    };
    const result=homeTransition?.(key,reveal);if(result)return result;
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
