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
import {tagged} from "../server/notes.js";
import fs from "node:fs";
const fixtures=JSON.parse(fs.readFileSync(new URL("./intelligence-fixtures.json",import.meta.url)));
for(const [text,action,decision] of fixtures){
  assert.equal(tagged([{text}],"action").length,Number(action),text);
  assert.equal(tagged([{text}],"decision").length,Number(decision),text);
}
console.log(fixtures.length,"synthetic action/decision fixtures passed. Development checks only.");
const real=global.fetch;
for(const localOnly of [false,true]){
let calls=0;
process.env.OPENROUTER_API_KEY="mock";
const express = serverRequire("express"),
  app = express();
app.use(express.json());
const server = http.createServer(app);
const sockets = new (serverRequire("socket.io").Server)(server);
setupLive(app, sockets,{localOnly});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = "http://127.0.0.1:" + server.address().port;
const post = async (path, data) =>
  fetch(base + "/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
const clients = [];
const credentials = (i) => ({
  name: "User" + i,
  email: "user" + i + "@example.org",
  member: "m" + i,
  secret: "s".repeat(32) + i,
});
try {
  const { code, token } = await (
    await post("live", { ...credentials(0), title: "QA", mode: "Classroom" })
  ).json();

  for(let i=0;i<3;i++){
    const s=io(base); clients.push(s);
    const ack=await s.timeout(4000).emitWithAck("enter",{code,...credentials(i),token:i===0?token:null});
    assert.ok(!ack.error);
    if(i<2)await s.timeout(4000).emitWithAck("event",{type:"transcript",text:i?"I will send the report by Thursday.":"When is the report due?"});
    await new Promise(resolve=>setTimeout(resolve,15));
  }
  global.fetch=async(url,options)=>{
    if(url.startsWith(base+"/"))return real(url,options);
    assert.equal(url,"https://openrouter.ai/api/v1/chat/completions");
    calls++;
    return Response.json({choices:[{message:{content:"simulated upstream response"}}]});
  };
  const observed={};
  for(const kind of ["ask","summary","poll","tasks","catchup","interview","memory"]){
    const question="When is the report due?";
    const before=calls;
    const r=await post("intelligence",{code,...credentials(kind==="catchup"?2:0),kind,text:kind==="memory"?JSON.stringify({question,meetings:[{title:"fake",transcript:[{text:"The report is due on Sunday."}]}]}):question});
    assert.equal(r.status,200);
    const d=await r.json();
    observed[kind]=calls-before;
    assert.equal(observed[kind],Number(!localOnly&&kind!=="memory"));
    if(localOnly){
      assert.ok(d.local);
      assert.match(d.answer,/Thursday/);
      assert.doesNotMatch(d.answer,/Sunday/);
      if(kind==="ask") assert.equal(d.sources[0].name,"User1");
      if(kind==="tasks")assert.equal(d.suggestions[0].owner,"User1");
    }
  }
  console.log(localOnly?"Local-only":"Simulated provider configuration",observed,"attempts:",calls);
}finally{global.fetch=real;clients.forEach(s=>s.close());sockets.close();server.close()}
}
