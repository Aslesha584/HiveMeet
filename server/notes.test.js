import test from "node:test";
import assert from "node:assert/strict";
import { similar, notes } from "./notes.js";
const lines = [
  { member: "a", time: 0, name: "Ana", text: "What is the deadline?" },
  {
    member: "b",
    time: 1000,
    name: "Ravi",
    text: "We agreed on Friday. I will send the report.",
  },
];
test("Tamil question grouping", () => {
  assert.ok(similar("எப்போது தொடங்கும்?", "எப்போது தொடங்கும்"));
  assert.ok(!similar("எப்போது தொடங்கும்?", "உங்கள் பெயர் என்ன?"));
});
test("evidence and missing information", () => {
  assert.match(notes(lines, "ask", "deadline"), /Ana · 00:00:00/);
  assert.match(notes(lines, "ask", "budget"), /No matching/);
});
test("interview pairs", () =>
  assert.match(notes(lines, "interview"), /Next response: Ravi/));
test("action review", () =>
  assert.equal(JSON.parse(notes(lines, "tasks")).length, 1));
test("poll draft", () =>
  assert.equal(JSON.parse(notes(lines, "poll")).options.length, 3));

import { phrase } from "./phrases.js";
test("Cross-language classroom questions", () => {
  assert.ok(
    similar("When is the report due?", "அறிக்கையை எப்போது சமர்ப்பிக்க வேண்டும்?"),
  );
  assert.ok(similar("締め切りはいつですか？", "What is the deadline?"));
  assert.ok(!similar("When is the deadline?", "When does it start?"));
});
test("Offline interpretation and explicit missing coverage", () => {
  assert.equal(phrase("வணக்கம்", "Japanese"), "こんにちは");
  assert.equal(phrase("こんにちは", "Tamil"), "வணக்கம்");
  assert.equal(phrase("unlisted", "Tamil"), undefined);
});
test("Separate report and launch evidence", () => {
  const record = [
    { name: "Arun", time: 0, text: "We agreed to launch on Friday." },
    { name: "Mira", time: 1500, text: "I will send the report by Thursday." },
  ];
  const result = notes(
    record,
    "ask",
    "Who promised to send the report and when is it due?",
  );
  assert.match(result, /Mira · 00:00:01 UTC/);
  assert.doesNotMatch(result, /Friday/);
});

test("Collective and passive statements do not assign an individual actor",()=>{
 const ask=text=>notes([{name:"Ana",time:0,text}],"ask","Who cancelled the meeting?");
 for(const text of ["We cancelled the meeting.","The meeting was cancelled.","They cancelled the meeting.","The meeting moved to Monday.","I did not cancel the meeting."]){
  assert.match(ask(text),/No matching/);
 }
 assert.match(ask("I cancelled the meeting."),/Ana ·/);
 assert.match(ask("Ravi cancelled the meeting."),/Ravi cancelled/);
 assert.match(notes([{name:"Ana",time:0,text:"We cancelled the meeting."}],"ask","Who said we cancelled the meeting?"),/Ana ·/);
});
import {meetingAnswer} from "./notes.js";
test("Poll-only meeting answers without speech or voter IDs",()=>{
 const r={polls:[{text:"Move to Monday?",options:["Yes","No"],votes:{privateID:"Yes",other:"Yes"}}]};
 for(const result of [meetingAnswer(r),meetingAnswer(r,"ask","What were the poll results?")]){
  assert.match(result,/Yes \(2\), No \(0\)/);assert.doesNotMatch(result,/privateID/);
 }
 assert.match(meetingAnswer(r,"ask","Who approved the budget?"),/No matching/);
});
test("Overview, decisions and assignments are available without a language model",()=>{
 const r={transcript:[{text:"We agreed to launch Friday.",name:"Sam",time:10000}],tasks:[{text:"Send slides",owner:"Mo",due:"Thursday"}]};
 assert.match(meetingAnswer(r,"ask","What was agreed?"),/Friday/);
 assert.match(meetingAnswer(r,"ask","What did we discuss?"),/launch Friday/);
 assert.match(meetingAnswer(r,"ask","Who will send the slides?"),/Mo/);
});
test("All date mentions survive a long meeting, including split dates",()=>{
 const transcript=["Hello","Report is due on","the 23rd of December","Next call 02/01/2027","Saturday","Thursday","8:15 pm","12 Jan","25.01.2027","31st March","Closing remarks"].map((text,i)=>({text,voice:true,time:i*3000,name:"Sam",member:"s"}));
 for(const answer of [meetingAnswer({transcript}),meetingAnswer({transcript},"ask","What dates were mentioned?")]){
  for(const row of transcript.slice(1,-1))assert.ok(answer.includes(row.text),row.text);
 }
 assert.match(meetingAnswer({transcript},"ask","When is the report due?"),/23rd/);
 transcript[2].member="other";
 assert.doesNotMatch(meetingAnswer({transcript},"ask","When is the report due?"),/23rd/);
});
const project={transcript:["We have decided to submit the project on December 25. Priya will prepare the documentation.","The project review is on Friday.","We may need a projector.","The budget is 4000 rupees."].map((text,i)=>({name:"Mira",time:i*1000,text}))};
test("Submission date and review date stay distinct",()=>{
 for(const q of ["When is the project submission?","When is the submission?"]){
  const answer=meetingAnswer(project,"ask",q);
  assert.match(answer,/December 25/);assert.doesNotMatch(answer,/Friday/);
 }
 assert.doesNotMatch(meetingAnswer(project,"ask","When is the project review?"),/December/);
});
test("Date lookup distinguishes a modal verb from the month of May",()=>{
 const result=meetingAnswer({transcript:[...project.transcript,{name:"Sam",time:5000,text:"Meet on 15 May."}]},"ask","What dates were mentioned?");
 assert.match(result,/15 May/);assert.match(result,/December 25/);assert.doesNotMatch(result,/projector/);
});
test("Evidence for a named task and no unsupported invoice approval",()=>{
 assert.match(meetingAnswer(project,"ask","Who will prepare the documentation?"),/Priya/);
 assert.match(meetingAnswer(project,"ask","Who approved the invoice?"),/No matching/);
 assert.equal(meetingAnswer(project,"ask","What was decided?").split("December 25").length,2);
});
test('Complete minutes retain middle discussion, dates, actions and questions',()=>{
 const transcript=Array.from({length:18},(_,i)=>({name:'Sam',time:i*1000,text:`Topic ${i}: We will complete component ${i}.`}));
 transcript.push({name:'Sam',time:20000,text:'When should we review the budget?'},{name:'Sam',time:21000,text:'The demo is on December 25.'});
 const result=meetingAnswer({transcript});
 for(const t of transcript)assert.ok(result.includes(t.text),t.text);
 assert.match(result,/Open questions/);
});
import {guidedQuestions,guidedSources} from "./notes.js";
test("Guided questions follow the meeting content and do not invent categories",()=>{
 const r={started:0,transcript:[{id:"a",name:"Sam",time:2000,text:"The review starts on Friday. Priya will send the report."}]};
 const list=guidedQuestions(r);
 assert.ok(list.includes("What dates and deadlines were recorded?"));
 assert.ok(list.includes("What actions and assignments were recorded?"));
 assert.ok(!list.some(q=>q.includes("budget")));
 const answer=meetingAnswer(r,"ask","What actions and assignments were recorded?");
 assert.match(answer,/Priya will send the report\./);
 assert.doesNotMatch(answer,/review starts/);
 assert.match(answer,/Sam: Priya/);
 assert.doesNotMatch(answer,/\+00:00:02/);
 assert.equal(guidedSources(r,"What actions and assignments were recorded?")[0].time,2000);
 assert.equal(guidedSources(r,"What actions and assignments were recorded?")[0].id,"a");
 assert.match(meetingAnswer(r,"ask","What budget or cost information was mentioned?"),/No matching/);
});
test("Questions, votes and assignments can be explored without spoken notes",()=>{
 const r={questions:[{name:"Mira",time:1000,text:"How do we proceed?",reply:"Discuss Tuesday."}],tasks:[{text:"Review",owner:"Ravi",due:"Monday"}],polls:[{text:"Proceed?",options:["Yes","No"],votes:{private:"Yes"}}]};
 assert.ok(guidedQuestions(r).includes("What questions were raised?"));
 assert.match(meetingAnswer(r,"ask","What questions were raised?"),/Discuss Tuesday/);
 assert.match(meetingAnswer(r,"ask","What were the recorded poll results?"),/Yes \(1\)/);
 assert.doesNotMatch(meetingAnswer(r,"ask","What were the recorded poll results?"),/private/);
 assert.match(meetingAnswer(r,"ask","What dates and deadlines were recorded?"),/Monday/);
});
test("Negated commitments are not classified as actions or decisions",()=>{
 const r={transcript:[{name:"Sam",time:0,text:"We did not approve the budget. I will not send the report."}]};
 const list=guidedQuestions(r);
 assert.ok(!list.includes("Which decisions were recorded?"));
 assert.ok(!list.includes("What actions and assignments were recorded?"));
 assert.ok(list.includes("What budget or cost information was mentioned?"));
});
test("Classroom and interview questions depend on meeting mode and content",()=>{
 const transcript=[{name:"Panel",member:"a",time:1000,text:"Explain the database?"},{name:"Candidate",member:"b",time:2000,text:"A database stores structured information."}];
 const r={mode:"Interview",transcript};
 assert.ok(guidedQuestions(r).includes("What interview questions and replies were recorded?"));
 assert.match(meetingAnswer(r,"ask","What interview questions and replies were recorded?"),/Next recorded reply.*database stores/);
 assert.ok(!guidedQuestions({...r,mode:"Team"}).includes("What interview questions and replies were recorded?"));
 const classroom={mode:"Classroom",transcript:[{name:"Teacher",time:1000,text:"Submit the assignment on Monday."}]};
 assert.ok(guidedQuestions(classroom).includes("What classroom assignments or assessments were mentioned?"));
});
import {speakerTranscript,speakerTurns} from "./guided.js";
test("Turn-by-turn transcript retains repetitions, names and order without added timestamps",()=>{
 const transcript=[
 {id:"a",member:"1",name:"Asha",time:5000,text:"Hello."},
 {id:"b",member:"1",name:"Asha",time:6000,text:"We need to review."},
 {id:"c",member:"2",name:"Bala",time:7000,text:"Yes."},
 {id:"d",member:"1",name:"Asha",time:8000,text:"Hello."},
 {id:"e",member:"3",name:"Chandra",time:9000,text:"I agree."}
 ];
 assert.equal(speakerTranscript({transcript}),"Asha: Hello. We need to review.\n\nBala: Yes.\n\nAsha: Hello.\n\nChandra: I agree.");
 assert.equal(speakerTurns({transcript}).flatMap(t=>t.rows).length,5);
 assert.doesNotMatch(speakerTranscript({transcript}),/UTC|\+00:00/);
});
test("Speaker-specific guided answers distinguish duplicate display names",()=>{
 const r={transcript:[
 {id:"1",member:"one",name:"Ravi",time:1000,text:"Ship on Monday."},
 {id:"2",member:"two",name:"Ravi",time:2000,text:"Budget is 100 rupees."}
 ]};
 assert.match(speakerTranscript(r),/Ravi \(2\): Budget/);
 assert.ok(guidedQuestions(r).includes("What did participant Ravi (2) say?"));
 const answer=meetingAnswer(r,"ask","What did participant Ravi (2) say?");
 assert.match(answer,/100 rupees/);
 assert.doesNotMatch(answer,/Monday/);
 assert.equal(guidedSources(r,"What did participant Ravi (2) say?")[0].id,"2");
});
test("New meeting has no irrelevant guided buttons; issue and progress adapt to content",()=>{
 assert.deepEqual(guidedQuestions({transcript:[]}),[]);
 const r={transcript:[{member:"a",name:"A",time:5,text:"Frontend completed. Backend error remains."}]};
 assert.ok(guidedQuestions(r).includes("What progress or status was mentioned?"));
 assert.ok(guidedQuestions(r).includes("What issues or concerns were mentioned?"));
 assert.ok(!guidedQuestions(r).includes("What dates and deadlines were recorded?"));
 assert.doesNotMatch(meetingAnswer(r,"ask","What issues or concerns were mentioned?"),/Frontend completed/);
});
