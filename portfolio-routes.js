export const collectionPath=(scope='works',category='all')=>`${scope==='archive'?'/archive':'/projects'}${category==='all'?'':'/'+category}`;
export const projectPath=id=>'/projects/'+encodeURIComponent(id);

export function resolvePortfolioRoute(path,records){
 const parts=path.split('/').filter(Boolean);
 if(!parts.length)return {type:'home'};
 if(parts.length===1&&parts[0]==='contact')return {type:'home'};
 if(parts.length===1&&parts[0]==='about')return {type:'info',name:parts[0]};
 if(!['projects','archive'].includes(parts[0]))return null;
 const scope=parts[0]==='archive'?'archive':'works';
 if(parts.length===1)return {type:'collection',scope,category:'all'};
 if(parts.length!==2)return null;
 if((scope==='works'&&['ar','interactive','motion','code-lab'].includes(parts[1]))||(scope==='archive'&&['studio','award'].includes(parts[1])))return {type:'collection',scope,category:parts[1]};
 const project=records.find(p=>p.id===parts[1]);
 return parts[0]==='projects'&&project?.scope==='works'?{type:'detail',id:project.id,scope:project.scope}:null;
}

export function portfolioPaths(records){
 return ['/','/about',...['works','archive'].flatMap(scope=>(scope==='works'?[...new Set(['all',...records.filter(p=>p.scope===scope).map(p=>p.category),'code-lab'])]:['all',...new Set(records.filter(p=>p.scope===scope).map(p=>p.kind).filter(Boolean))]).map(category=>collectionPath(scope,category))),...records.filter(p=>p.scope==='works').map(p=>projectPath(p.id))];
}
