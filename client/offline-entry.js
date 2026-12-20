import {speakerTranscript} from "../server/guided.js";
import {meetingAnswer,guidedQuestions} from "../server/notes.js";
const $=id=>document.getElementById(id);
const data=JSON.parse($("record").textContent);
$("title").textContent=data.title;
$("when").textContent=new Date(data.started).toLocaleString()+" · "+data.lines.length+" saved notes";
const list=(id,values)=>{
 for(const text of values){
  const row=document.createElement("p");
  row.textContent=text;
  $(id).append(row)
 }
 if(!values.length)$(id).textContent="None recorded.";
};
const stamp=t=>t.name+": "+t.text;
list("decisions",data.decisions.map(stamp));
list("actions",data.tasks.map(t=>(t.done?"Done":"Pending")+" · "+t.owner+" · "+(t.due||"No date")+" — "+t.text));
data.transcript=data.lines; $("overview").textContent=speakerTranscript(data);
$("search").onsubmit=e=>{
 e.preventDefault();
 const q=$("question").value.trim();
 $("result").textContent=q?meetingAnswer(data,"ask",q):"Enter a question."
};

const choices=document.createElement("div");choices.style.cssText="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0";if($("guide-questions"))$("guide-questions").append(choices);else $("search").before(choices);
for(const q of guidedQuestions(data)){const b=document.createElement("button");b.type="button";b.textContent=q;b.onclick=()=>{$("question").value=q;$("result").textContent=meetingAnswer(data,"ask",q)};choices.append(b)}
