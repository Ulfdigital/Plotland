// Lokaler Testserver: liefert die Dateien aus und ruft die API-Funktionen wie Vercel auf (Arbeitsspeicher statt Datenbank).
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
const port=+process.env.PORT||8790;
if(process.env.DEV_SEED){const {seed}=await import('./seed.js');await seed();}
http.createServer(async(req,res)=>{const u=new URL(req.url,'http://x');
 if(u.pathname.startsWith('/api/')){const mod=await import(path.join(root,u.pathname+'.js'));let body='';for await(const c of req)body+=c;
  const r={method:req.method,headers:req.headers,query:Object.fromEntries(u.searchParams),body:body?JSON.parse(body):{}};
  const out={code:200,status(c){this.code=c;return this},setHeader(k,v){res.setHeader(k,v)},json(o){res.writeHead(this.code,{'content-type':'application/json'});res.end(JSON.stringify(o))},end(b){res.writeHead(this.code);res.end(b)}};
  return mod.default(r,out);}
 let f=u.pathname==='/'||u.pathname.startsWith('/p/')?'/index.html':u.pathname;f=path.join(root,f);if(!f.startsWith(root))return res.writeHead(403).end();
 fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});res.end(d)});
}).listen(port,()=>console.log('Plotland lokal auf http://localhost:'+port));
