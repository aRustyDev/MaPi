// Local HTTPS bridge. Run only after starting the loopback Wrangler proxy.
import { createServer } from 'node:https';
import { request as httpRequest } from 'node:http';
import { readFile } from 'node:fs/promises';
const [keyPath,certPath]=process.argv.slice(2);
if(!keyPath || !certPath || process.argv.length!==4) throw Error('usage: node synthetic-https-relay.mjs <key-file> <cert-file>');
const origin='https://localhost:18476';
const server=createServer({key:await readFile(keyPath),cert:await readFile(certPath)},(req,res)=>{
  if(req.headers.host!=='localhost:18476' || !/^\/(?!\/)[^\x00-\x20#\\]*$/.test(req.url)) {res.writeHead(400).end();return;}
  const headers={...req.headers,host:'127.0.0.1:18788'};
  const upstream=httpRequest({host:'127.0.0.1',port:18788,path:req.url,method:req.method,headers},response=>{res.writeHead(response.statusCode,response.headers);response.pipe(res);});
  upstream.on('error',()=>{if(!res.headersSent)res.writeHead(503);res.end();});
  req.on('error',()=>upstream.destroy());req.pipe(upstream);
});
server.listen(18476,'127.0.0.1',()=>console.log('Synthetic HTTPS relay ready on '+origin));
