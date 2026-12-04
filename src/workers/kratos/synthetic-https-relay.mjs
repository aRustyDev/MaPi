// Local HTTPS bridge. Run only after starting the loopback Wrangler proxy.
import { createServer } from 'node:https';
import { request as httpRequest } from 'node:http';
import { readFile } from 'node:fs/promises';
import { stageALane } from './stage-a-lanes.mjs';

const [keyPath, certPath, laneName] = process.argv.slice(2);
const lane = stageALane(laneName);
if (!keyPath || !certPath || process.argv.length > 5) throw Error('usage: node synthetic-https-relay.mjs <key-file> <cert-file> [primary|secondary]');
const origin = new URL(lane.scope.origin);
const server=createServer({key:await readFile(keyPath),cert:await readFile(certPath)},(req,res)=>{
  if(req.headers.host !== origin.host || !/^\/(?!\/)[^\x00-\x20#\\]*$/.test(req.url)) {res.writeHead(400).end();return;}
  const headers={...req.headers,host:'127.0.0.1:' + lane.ports.browser};
  const upstream=httpRequest({host:'127.0.0.1',port:lane.ports.browser,path:req.url,method:req.method,headers},response=>{res.writeHead(response.statusCode,response.headers);response.pipe(res);});
  upstream.on('error',()=>{if(!res.headersSent)res.writeHead(503);res.end();});
  req.on('error',()=>upstream.destroy());req.pipe(upstream);
});
server.listen(Number(origin.port), '127.0.0.1', () => console.log('Synthetic HTTPS relay ready on ' + origin.origin));
