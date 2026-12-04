// Consume one complete Tail event per input line from an existing private
// transport. No provider access, raw output or event files are created here.
import {lstat,readFile} from 'node:fs/promises';
import {isAbsolute} from 'node:path';
import {StringDecoder} from 'node:string_decoder';
import {createBrowserTimingReducer} from './qualification-browser-timing.mjs';
try {
  if(process.argv.length!==3 || !isAbsolute(process.argv[2]))throw Error();
  const stat=await lstat(process.argv[2]);
  if(!stat.isFile() || stat.isSymbolicLink() || stat.size>4096 || (stat.mode&0o077)!==0 || (process.getuid && stat.uid!==process.getuid()))throw Error();
  const reducer=createBrowserTimingReducer(JSON.parse(await readFile(process.argv[2],'utf8'))),decoder=new StringDecoder('utf8');let pending='';
  const consume=line=>{if(!line || Buffer.byteLength(line)>262144)throw Error();reducer.push(JSON.parse(line));};
  for await(const chunk of process.stdin) {
    pending+=decoder.write(chunk);
    let index;while((index=pending.indexOf('\n'))!==-1){const line=pending.slice(0,index);pending=pending.slice(index+1);consume(line);}
    if(Buffer.byteLength(pending)>262144)throw Error();
  }
  pending+=decoder.end();if(pending)consume(pending);
  process.stdout.write(JSON.stringify(reducer.result())+'\n');
} catch {console.error('Browser timing reduction failed.');process.exitCode=1;}
