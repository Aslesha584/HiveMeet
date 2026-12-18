import {notes as baseline} from "./baseline.mjs";
import {notes} from "../server/notes.js";
const record=[
 ["Anu","The robotics workshop will be in Lab 4."],
 ["Isha","We scheduled the workshop for Tuesday."],
 ["Dev","The materials budget is 800 rupees."],
 ["Maya","I will submit the slides by Wednesday."],
 ["Surya","The design review will take place in the auditorium."],
 ["Arun","The prototype launch is on Monday."],
 ["Zara","The lab closes at noon."]
].map(([name,text],i)=>({name,text,time:10000*i}));
const questions=[
 ["Where is the workshop?",0],["When is the workshop?",1],
 ["How much is the materials budget?",2],["Who will submit the presentation?",3],
 ["Where is the design review?",4],["When is the prototype release?",5],
 ["What time does the lab close?",6],["What is the workshop cost?",-1],
 ["Where is the launch?",-1],["When is the design review?",-1],
 ["What is the budget for slides?",-1],["Who will give the keynote?",-1],
 ["How much is the workshop fee?",-1],["Which day is the workshop?",1],
 ["When is the seminar?",-1],["Where will the demo happen?",-1]
];
const results=questions.map(([query,expected])=>{
 function match(fn){
  const first=fn(record,"ask",query).split("\n")[1];
  return first?record.findIndex(t=>first.endsWith(t.text)):-1;
 }
 return {query,expected,before:match(baseline),after:match(notes)};
});
console.log(JSON.stringify({record,results,correct:["before","after"].map(k=>results.filter(x=>x[k]===x.expected).length)},null,2));
