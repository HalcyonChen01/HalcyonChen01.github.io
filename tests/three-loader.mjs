const root=new URL('../dist/',import.meta.url).href;
export async function resolve(s,c,next){
 if(s==='three')return {url:root+'vendor/three.module.js',shortCircuit:true};
 if(c.parentURL?.startsWith('data:')&&s.startsWith('./'))return {url:new URL(s,root).href,shortCircuit:true};
 return next(s,c);
}
