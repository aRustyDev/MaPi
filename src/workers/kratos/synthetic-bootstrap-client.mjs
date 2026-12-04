// Read the token from stdin; never accept it on the command line or log it.
try {
  let token='';
  for await (const chunk of process.stdin) { token+=chunk; if(token.length>514) throw Error(); }
  token=token.replace(/\r?\n$/,'');
  // This deliberately supports only header-safe base64url-style tokens.
  if(!/^[A-Za-z0-9_-]{32,512}$/.test(token)) throw Error();
  const response=await fetch('http://127.0.0.1:18789/initialize',{method:'POST',headers:{authorization:token}});
  if(response.status!==204) throw Error();
  console.log('Synthetic scope initialized.');
} catch {
  console.error('Synthetic bootstrap failed.');
  process.exitCode=1;
}
