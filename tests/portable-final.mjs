import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const port=5198, base="http://127.0.0.1:"+port;
const server=spawn(process.execPath,["server/hivemeet.cjs",String(port)],{env:{...process.env,HIVEMEET_BROWSER_ONLY:"1"},stdio:["ignore","pipe","pipe"]});
const clients=[];
const post=async(path,data)=>{
 const res=await fetch(base+"/api/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
 assert.equal(res.status,200,path);return res.json()
};
const creds=i=>({name:"User"+i,email:"user"+i+"@example.org",member:"member"+i,secret:"s".repeat(32)+i});
async function socket(){
 const ws=new WebSocket("ws://127.0.0.1:"+port+"/socket.io/?EIO=4&transport=websocket");
 clients.push(ws);
 let next=0;const pending=new Map();
 await new Promise((resolve,reject)=>{
  const watch=setTimeout(()=>reject(Error("socket connect timeout")),5000);
  ws.addEventListener("error",reject,{once:true});
  ws.addEventListener("message",({data})=>{
   if(data.startsWith("0"))ws.send("40");
   else if(data.startsWith("40")){clearTimeout(watch);resolve()}
   else if(data==="2")ws.send("3");
   else if(data.startsWith("43")){
    const match=data.match(/^43(\d+)(.*)$/);if(match&&pending.has(+match[1])){const f=pending.get(+match[1]);pending.delete(+match[1]);f(JSON.parse(match[2])[0])}
   }
  });
 });
 return {event:(name,payload)=>new Promise((resolve,reject)=>{const id=++next;const timeout=setTimeout(()=>reject(Error("event timeout "+name)),5000);pending.set(id,v=>{clearTimeout(timeout);resolve(v)});ws.send("42"+id+JSON.stringify([name,payload]))})};
}
try{
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("startup timeout")),7000);server.stdout.on("data",d=>{if(String(d).includes("127.0.0.1")){clearTimeout(timer);resolve()}});server.once("exit",reject)});
 assert.match(await (await fetch(base)).text(),/HiveMeet/);
 const ownerKey="owner-key-"+"a".repeat(36);
 const c=await post("live",{...creds(0),title:"Final test",mode:"Team",ownerKey});
 const view=()=>fetch(base+"/api/live/"+c.code+"?token="+c.token).then(r=>r.json());
 const host=await socket(),guest=await socket();
 assert.ok(!(await host.event("enter",{...creds(0),code:c.code,token:c.token})).error);
 await host.event("event",{type:"transcript",text:"We agreed to release on Friday. Priya will prepare the documentation."});
 await new Promise(r=>setTimeout(r,25));
 assert.ok(!(await guest.event("enter",{...creds(1),code:c.code})).error);
 const act=(s,type,text="",extra={})=>s.event("event",{type,text,...extra});
 assert.equal((await view()).people.length,2);
 await act(guest,"end");
 assert.equal((await view()).ended,null);
 await act(guest,"transcript","The budget is 5000 rupees. What is the testing status?");
 await act(host,"topic","Release planning",{due:5});
 await act(host,"poll","Release Friday?",{options:["Yes","No"]});
 let v=await view();
 assert.ok(v.guidedQuestions.includes("What budget or cost information was mentioned?"));
 assert.ok(v.guidedQuestions.includes("Which decisions were recorded?"));
 assert.ok(v.guidedQuestions.includes("What actions and assignments were recorded?"));
 await act(guest,"vote","Yes",{id:v.polls[0].id});
 const ask=(text,kind="ask")=>post("intelligence",{...creds(0),code:c.code,kind,text});
 const canCatchUp=(state,member)=>state.people.some(p=>p.id===member&&state.transcript.some(t=>t.time<p.first));
 assert.ok(canCatchUp(v,creds(1).member));assert.ok(!canCatchUp(v,creds(0).member));
 const missed=await post("intelligence",{...creds(1),code:c.code,kind:"catchup",text:""});
 assert.match(missed.answer,/Friday/);assert.doesNotMatch(missed.answer,/5000/);
 const suggestedPoll=JSON.parse((await ask("","poll")).answer);
 assert.ok(suggestedPoll.question&&suggestedPoll.options.length>=2);
 const suggestedTasks=await ask("","tasks");assert.ok(suggestedTasks.suggestions.some(t=>t.text.includes("Priya")));

 let reply=await ask("What actions and assignments were recorded?");
 assert.match(reply.answer,/Priya will prepare/);assert.ok(reply.sources.length);assert.match(reply.answer,/User0: Priya/);assert.ok(Number.isFinite(reply.sources[0].time));assert.doesNotMatch(reply.answer,/\+00:00:/);
 assert.doesNotMatch(reply.answer,/budget/);
 assert.match((await ask("What budget or cost information was mentioned?")).answer,/5000/);
 assert.match((await ask("What were the recorded poll results?")).answer,/Yes \(1\)/);
 assert.match((await ask("Who approved the invoice?")).answer,/No matching/);
 const summary=(await ask("","summary")).answer;
 for(const value of ["Friday","Priya","5000","testing status","Release planning"])assert.ok(summary.includes(value),value);
 await act(guest,"question","What is Google?");
 await act(guest,"question","What is Google?");
 await act(guest,"question","What is C++?");
 v=await view();
 assert.equal(v.questions.find(q=>q.text==="What is Google?").count,2);
 const answered=v.questions.find(q=>q.text==="What is C++?");
 await act(host,"answer","A programming language.",{id:answered.id});
 v=await view();
 assert.equal(v.questions.find(q=>q.id===answered.id).answered,true);
 await act(host,"end");v=await view();assert.ok(v.ended);assert.ok(v.share);
 const archive=await fetch(base+"/api/archive/"+v.share).then(r=>r.json());
 assert.ok(archive.guidedQuestions.includes("What budget or cost information was mentioned?"));
 assert.equal(archive.questions.find(q=>q.text==="What is Google?").count,2);
 assert.equal(archive.questions.find(q=>q.text==="What is Google?").answered,false);
 assert.equal(archive.questions.find(q=>q.text==="What is C++?").reply,"A programming language.");
 assert.match((await post("archive/"+v.share+"/ask",{question:"What budget or cost information was mentioned?"})).answer,/5000/);
 assert.match(archive.highlights,/Meeting minutes/);
 assert.match(archive.conversation,/User0: We agreed/);
 assert.match(archive.conversation,/User1: The budget/);
 assert.equal(v.conversation,archive.conversation);
 assert.doesNotMatch(archive.conversation,/UTC|\+00:00:/);
 assert.ok(archive.guidedQuestions.includes("What did participant User1 say?"));
 const bySpeaker=(await post("archive/"+v.share+"/ask",{question:"What did participant User1 say?"})).answer;
 assert.match(bySpeaker,/5000/);assert.doesNotMatch(bySpeaker,/Priya/);
 assert.ok(v.people.every(p=>!p.online));
 // Dashboard memory is usable without creating or entering an active meeting.
 const historyAsk=async(key,question)=>fetch(base+"/api/owner-history/ask",{method:"POST",headers:{"Content-Type":"application/json",Authorization:key},body:JSON.stringify({question})});
 const hr=await historyAsk(ownerKey,"budget");assert.equal(hr.status,200);
 const historyReply=await hr.json();assert.match(historyReply.answer,/Final test \/ User1/);assert.match(historyReply.answer,/5000/);
 assert.equal((await historyAsk("short","budget")).status,403);
 assert.equal((await historyAsk(ownerKey,"")).status,400);
 const other=await historyAsk("other-owner-"+"b".repeat(36),"budget");assert.equal(other.status,200);assert.doesNotMatch((await other.json()).answer,/5000|Final test/);

 // Exercise the actual shipped offline bundle with a minimal DOM.
 const nodes=new Map(); const element=()=>({textContent:"",value:"",style:{},children:[],append(e){this.children.push(e)},before(e){this.beforeNode=e}});
 for(const id of ["title","when","decisions","actions","overview","search","question","result","record","guide-questions"])nodes.set(id,element());
 nodes.get("record").textContent=JSON.stringify({...archive,lines:archive.transcript});
 runInNewContext(readFileSync("client/src/offline-reader.js","utf8"),{document:{getElementById:id=>nodes.get(id),createElement:element}});
 assert.match(nodes.get("overview").textContent,/User0: We agreed/);assert.doesNotMatch(nodes.get("overview").textContent,/UTC|\+00:00:/);
 const budget=nodes.get("guide-questions").children[0].children.find(b=>b.textContent.includes("budget"));
 assert.ok(budget);budget.onclick();assert.match(nodes.get("result").textContent,/5000/);
 console.log("PASS: portable startup, two clients, guest permission, live notes, agenda, poll and vote, dynamic questions, speaker-only answers and internal timestamps, end-for-all, archive, catch-up, suggestions, dashboard history isolation and offline question click.");
}finally{
 for(const ws of clients)ws.close();server.kill();
}
