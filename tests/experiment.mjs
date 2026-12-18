import { createRequire } from "node:module";
import assert from "node:assert/strict";
import http from "node:http";
import { setupLive } from "../server/live.js";
const serverRequire = createRequire(
  new URL("../server/package.json", import.meta.url),
);
const { io } = createRequire(
  new URL("../client/package.json", import.meta.url),
)("socket.io-client");
import {setTimeout as wait} from "node:timers/promises";
const real=global.fetch;
process.env.OPENROUTER_API_KEY="test-only";
const rows=[];
for(const shareTranslations of [false,true]){
  const app=serverRequire("express")();
  app.use(serverRequire("express").json());
  const server=http.createServer(app), sockets=new (serverRequire("socket.io").Server)(server);
  setupLive(app,sockets,{shareTranslations});
  await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
  const base="http://127.0.0.1:"+server.address().port;
  const post=(path,data)=>real(base+"/api/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
  let calls=0,fail=false;
  global.fetch=async(url,opts)=>{
    assert.equal(url,"https://openrouter.ai/api/v1/chat/completions");
    calls++;
    await wait(80);
    if(fail)return new Response("",{status:503});
    const msg=JSON.parse(opts.body).messages;
    return Response.json({choices:[{message:{content:msg[0].content.split(" into ")[1].split(".")[0]+"|"+JSON.parse(msg[1].content).text}}]});
  };
  const clients=[];
  async function room(n){
    const id=i=>({name:"User"+i,email:"guest"+i+"@example.org",member:"m"+i,secret:"x".repeat(32)+i});
    const {code,token}=await (await post("live",{...id(0),title:"Benchmark",mode:"Classroom"})).json();
    for(let i=0;i<=n;i++){
      const socket=io(base,{forceNew:true});
      clients.push(socket);
      const ack=await socket.timeout(3000).emitWithAck("enter",{code,...id(i),token:i?null:token});
      assert.ok(ack.state);
    }
    return (i,text,language="Tamil")=>post("intelligence",{...id(i),code,kind:"translate",text,language});
  }
  try{
    const a=await room(7), b=await room(1);
    for(const scenario of ["identical","unique","mixed","glossary"]){
      for(const n of [1,2,4,7]){
        for(let repeat=1;repeat<=10;repeat++){
          const start=performance.now(),previous=calls;
          await Promise.all(Array.from({length:n},async(_,i)=>{
            const text=scenario==="glossary"?"Hello":"Lab sample "+(scenario==="unique"?i:0);
            const target=scenario==="mixed"&&i%2?"Japanese":"Tamil";
            const res=await a(i+1,text,target);
            assert.equal(res.status,200);
            assert.equal((await res.json()).answer,scenario==="glossary"?"வணக்கம்":target+"|"+text);
          }));
          rows.push([shareTranslations?"shared":"baseline",scenario,n,repeat,calls-previous,(performance.now()-start).toFixed(2)]);
        }
      }
    }
    const saved=calls;
    await Promise.all([a(1,"Private"),b(1,"Private")]);
    assert.equal(calls-saved,2);
    fail=true;
    for(const res of await Promise.all([a(1,"Retry"),a(2,"Retry")]))assert.equal(res.status,502);
    fail=false;
    assert.equal((await a(1,"Retry")).status,200);
    assert.equal((await a(1,"Retry")).status,200);
    assert.equal(calls-saved,shareTranslations?5:6);
    assert.equal((await a(1,"","Tamil")).status,400);
  }finally{clients.forEach(c=>c.close());sockets.close();server.close();global.fetch=real}
}
console.log("mode,scenario,listeners,repeat,provider_attempts,batch_ms");
for(const row of rows)console.log(row.join(","));
