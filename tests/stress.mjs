import {notes} from "../server/notes.js";
const record=[
 ["Anu","We cancelled the meeting on Monday."],
 ["Mira","The meeting has moved to Wednesday."],
 ["Dev","We meet in Chennai."],
 ["Isha","The deadline for the paper is 14 June."],
 ["Maya","The lab needs a new projector."],
 ["Maya","I bought paper for the printer yesterday."],
 ["Raj","The review starts at 10:15."]
].map(([name,text],i)=>({name,text,time:10000*i}));
const cases=[
 ["When is the meeting now?",1],
 ["Where do we meet?",2],
 ["What is the deadline for the paper?",3],
 ["Where is the projector?",-1],
 ["What time is the review?",6],
 ["Who bought paper?",5],
 ["Where is the printer?",-1],
 ["Who cancelled the meeting?",-1]
].map(([query,expected])=>{
 const first=notes(record,"ask",query).split("\n")[1];
 const actual=first?record.findIndex(t=>first.endsWith(t.text)):-1;
 return {query,expected,actual,pass:actual===expected};
});
console.log(JSON.stringify({record,cases,correct:cases.filter(x=>x.pass).length,total:cases.length},null,2));
