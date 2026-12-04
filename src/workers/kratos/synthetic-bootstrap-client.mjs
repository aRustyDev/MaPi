// Read the token from stdin; never accept it on the command line.
let token='';
for await (const chunk of process.stdin) {token+=chunk; if(token.length>514) throw Error('invalid token length');}
token=token.replace(/\r?\n$/,'');
if(token.length<32 || token.length>512) throw Error('invalid token length');
const response=await fetch('http://127.0.0.1:18789/initialize',{method:'POST',headers:{authorization:token}});
if(response.status!==204) throw Error('synthetic bootstrap failed');
console.log('Synthetic scope initialized.');
