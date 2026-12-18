import {notes} from "../server/notes.js";
const record=[
 ["Mira","I will send the report by Thursday."],
 ["Arun","We agreed to launch the project on Friday."],
 ["Kavi","Please bring a projector to the seminar."],
 ["Leela","The review starts at noon."],
 ["Ravi","I will prepare the slides by Monday."],
 ["Nila","We selected the library for rehearsal."]
].map(([name,text],i)=>({name,text,time:i*10000}));
const tests=[
 ["Who will send the report?",0],
 ["When is the launch?",1],
 ["What should we bring to the seminar?",2],
 ["When is the review?",3],
 ["Who will prepare the slides?",4],
 ["Where is rehearsal?",5],
 ["When is the document due?",0],
 ["Which day is the release?",1],
 ["Who is preparing the presentation?",4],
 ["What is the budget?",-1],
 ["What is the report budget?",-1],
 ["Where is the seminar?",-1]
];
const cases=tests.map(([question,expected])=>{
 const reply=notes(record,"ask",question);
 const first=reply.split("\n")[1];
 const actual=first ? record.findIndex(x=>first.endsWith(x.text)):-1;
 return {question,expected,actual,pass:actual===expected};
});
console.log(JSON.stringify({record,cases,correct:cases.filter(x=>x.pass).length,total:cases.length},null,2));
