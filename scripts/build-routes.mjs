import fs from 'node:fs';
import {makeProjectRecords} from '../dist/portfolio-reader.js';
import {projects,archive} from '../dist/calendar-pages.js';
import {portfolioPaths,resolvePortfolioRoute} from '../dist/portfolio-routes.js';
const root=new URL('../dist/',import.meta.url),html=fs.readFileSync(new URL('index.html',root),'utf8');
const records=makeProjectRecords(projects,archive);
for(const route of portfolioPaths(records).filter(p=>p!=='/')){
 const target=new URL('.'+route+'/',root),resolved=resolvePortfolioRoute(route,records);
 const title=resolved.type==='detail'?records.find(p=>p.id===resolved.id).name:route.split('/').filter(Boolean).join(' / ');
 fs.mkdirSync(target,{recursive:true});
 fs.writeFileSync(new URL('index.html',target),html.replace(/<title>[^<]*<\/title>/,`<title>${title} — Peiyu Chen</title>`));
}
console.log(`Built ${portfolioPaths(records).length-1} directly loadable portfolio pages.`);
