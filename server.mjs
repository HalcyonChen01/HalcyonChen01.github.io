import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve('dist');
http.createServer((req,res)=>{
 let p;
 try{
  p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  if(fs.statSync(p).isDirectory())p=path.join(p,'index.html');
  if(!fs.statSync(p).isFile())throw new Error('Not a file');
 }catch{res.writeHead(404).end('Not found');return;}
 const ext=path.extname(p);
 res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary'})[ext]||'application/octet-stream');
 res.setHeader('Cache-Control','no-cache');fs.createReadStream(p).pipe(res);
}).listen(4173,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4173'));
