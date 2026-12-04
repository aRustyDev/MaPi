// Synthetic local experiment only. Never deploy.
import { TalosProject as Runtime } from '../../workers/talos/runtime.mjs';
export class TalosProject extends Runtime {
  calls=0;
  snapshot(){
    if (!this.reactor) return {linearBytes:0,calls:this.calls,heap:null};
    const packed = this.reactor.mapi_profile_heap();
    const ptr=Number(packed >> 32n), len=Number(packed & 0xffffffffn);
    if (len !== 56) throw Error('Invalid heap snapshot');
    const view=new DataView(this.memory(),ptr,len), values=[];
    for(let i=0;i<7;i++) values.push(Number(view.getBigUint64(i*8,true)));
    return {linearBytes:this.memory().byteLength,calls:this.calls,heap:Object.fromEntries(['heapAlloc','heapSys','heapInuse','heapIdle','heapReleased','nextGC','numGC'].map((key,i)=>[key,values[i]]))};
  }
  boot(){this.initialize();return this.snapshot();}
  retire(){this.reactor=undefined;this.memory=undefined;}
  async exercise(op,input,recycle){
    let response;
    if(op==='issue')response=await this.handleAuthorizedIssue(input,'synthetic-admin');
    else if(op==='verify')response=await this.verifyMachine(input);
    else if(op==='rotate')response=await this.handleAuthorizedRotation(input,'synthetic-admin');
    else if(op==='revoke')response=await this.handleAuthorizedRevoke(input,'synthetic-admin');
    else throw Error('Invalid operation');
    this.calls++;
    if(recycle && this.calls%recycle===0)this.retire();
    return response;
  }
}
export default {async fetch(request,env){
  try {
    if(request.method!=='POST'||env.LOCAL_PROFILE!=='1')return new Response(null,{status:404});
    const input=await request.json();if(![0,1].includes(input.project))return new Response(null,{status:400});
    const project=['proj_a','proj_b'][input.project],object=env.PROJECTS.getByName(project);
    if(input.op==='snapshot')return Response.json(await object.snapshot());
    if(input.op==='boot')return Response.json(await object.boot());
    if(!Number.isSafeInteger(input.recycle)||input.recycle<0||input.recycle>1000)return new Response(null,{status:400});
    return Response.json(await object.exercise(input.op,{...input.input,project},input.recycle));
  }catch{return new Response(null,{status:500});}
}};
