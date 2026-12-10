import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// Resolve dist next to this file, so `npm run dev` works from any working directory.
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'dist');
const port=Number(process.env.PORT)||4173;
const host=process.env.HOST||'127.0.0.1';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.svg':'image/svg+xml','.mp4':'video/mp4','.webm':'video/webm','.glb':'model/gltf-binary'};
if(!fs.existsSync(path.join(root,'index.html'))){console.error(`Missing ${path.join(root,'index.html')}`);process.exit(1);}
const server=http.createServer((req,res)=>{
 let p;
 try{
  p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  if(fs.statSync(p).isDirectory())p=path.join(p,'index.html');
  if(!fs.statSync(p).isFile())throw new Error('Not a file');
 }catch{res.writeHead(404).end('Not found');return;}
 res.setHeader('Content-Type',types[path.extname(p).toLowerCase()]||'application/octet-stream');
 res.setHeader('Cache-Control','no-cache');fs.createReadStream(p).pipe(res);
});
server.on('error',err=>{
 if(err.code==='EADDRINUSE')console.error(`Port ${port} is already in use. Stop the other server or run with PORT=<other port>.`);
 else console.error(err);
 process.exit(1);
});
server.listen(port,host,()=>console.log(`Local: http://${host==='0.0.0.0'?'127.0.0.1':host}:${port}`));
