import {guidedQuestions,meetingAnswer,guidedSources} from "../server/notes.js";
import {speakerTranscript,speakerTurns} from "../server/guided.js";
import {performance} from "node:perf_hooks";
import {writeFileSync} from "node:fs";
import {cpus,platform,release} from "node:os";
const meeting=(mode,rows,extra={})=>({mode,started:1000,transcript:rows.map(([member,name,text],i)=>({id:"n"+i,member,name,text,time:1000+i*2000,voice:true})),...extra});
const team=meeting("Team",[
 ["a","Asha","The frontend is completed. The backend has an error."],
 ["b","Bala","We agreed to conduct the demo on Friday. I will prepare the report."],
 ["a","Asha","The budget is 5000 rupees."],
 ["c","Chen","What about testing?"],
 ["b","Bala","Testing is pending."]]);
const classRecord=meeting("Classroom",[["a","Teacher","Submit the assignment on Monday."],["b","Student","I will submit my report."]]);
const interview=meeting("Interview",[["a","Panel","Explain REST APIs?"],["b","Candidate","REST APIs expose resources through HTTP."]]);
const negative=meeting("Team",[["a","Sam","We did not approve the budget. I will not submit the report."]]);
const repeat=meeting("Team",[["a","Asha","Hello."],["b","Bala","Yes."],["a","Asha","Hello."]]);
const poll=meeting("Team",[],{polls:[{text:"Continue?",options:["Yes","No"],votes:{a:"Yes",b:"No",c:"Yes"}}]});
const cases=[
 {name:"Team decision",r:team,q:"Which decisions were recorded?",required:["Bala:","Friday"],forbidden:["5000"]},
 {name:"Team action",r:team,q:"What actions and assignments were recorded?",required:["Bala:","prepare the report"],forbidden:["5000"]},
 {name:"Date",r:team,q:"What dates and deadlines were recorded?",required:["Friday"],forbidden:["5000"]},
 {name:"Budget",r:team,q:"What budget or cost information was mentioned?",required:["Asha:","5000 rupees"],forbidden:["Friday"]},
 {name:"Status",r:team,q:"What progress or status was mentioned?",required:["frontend is completed","Testing is pending"],forbidden:["5000"]},
 {name:"Issue",r:team,q:"What issues or concerns were mentioned?",required:["backend has an error"],forbidden:["5000"]},
 {name:"Question raised",r:team,q:"What questions were raised?",required:["Chen:","What about testing?"],forbidden:["5000"]},
 {name:"Speaker",r:team,q:"What did participant Bala say?",required:["prepare the report","Testing is pending"],forbidden:["5000","Asha:"]},
 {name:"Classroom",r:classRecord,q:"What classroom assignments or assessments were mentioned?",required:["Teacher:","assignment on Monday"],forbidden:["budget"]},
 {name:"Interview",r:interview,q:"What interview questions and replies were recorded?",required:["Panel:","Candidate:","REST APIs expose resources"],forbidden:["budget"]},
 {name:"Poll-only",r:poll,q:"What were the recorded poll results?",required:["Yes (2)","No (1)"],forbidden:["Asha:"]},
 {name:"Negated decision",r:negative,q:"Which decisions were recorded?",absent:true,required:["No matching"],forbidden:["Possible decisions\n-"]},
 {name:"Negated action",r:negative,q:"What actions and assignments were recorded?",absent:true,required:["No matching"],forbidden:["Possible actions\n-"]},
 {name:"Absent budget",r:interview,q:"What budget or cost information was mentioned?",absent:true,required:["No matching"],forbidden:["rupees"]},
 {name:"No transcript",r:{mode:"Team",transcript:[]},q:"What did everyone say?",absent:true,required:["No matching"],forbidden:["Speaker-wise conversation\n-"]},
 {name:"Repeated speaker turns",r:repeat,q:"What did everyone say?",required:["Asha: Hello.","Bala: Yes."],forbidden:["UTC"]},
];
const results=cases.map(({name,r,q,required,forbidden,absent=false})=>{
 const buttons=guidedQuestions(r);
 const begin=performance.now();const answer=meetingAnswer(r,"ask",q);const elapsed=performance.now()-begin;
 const offered=buttons.includes(q), sourceRows=guidedSources(r,q)||[];
 const match=required.every(t=>answer.includes(t))&&forbidden.every(t=>!answer.includes(t));
 const sourceIdsValid=sourceRows.every(t=>r.transcript.some(src=>src.id===t.id));
 return {name,question:q,expectedOffered:!absent,offered,expectedTokens:required,forbiddenTokens:forbidden,answer,sourceIdsValid,correct:offered===!absent&&match&&sourceIdsValid,latencyMs:+elapsed.toFixed(3)};
});
const latency=[];
for(let i=0;i<100;i++){const c=cases[i%cases.length];const start=performance.now();meetingAnswer(c.r,"ask",c.q);latency.push(performance.now()-start)}
latency.sort((a,b)=>a-b);
const corpus=[team,classRecord,interview,negative,repeat,poll];
const rows=corpus.reduce((n,r)=>n+r.transcript.length,0);
const kept=corpus.reduce((n,r)=>n+speakerTurns(r).flatMap(t=>t.rows).length,0);
const tp=results.filter(x=>x.expectedOffered&&x.offered).length,fp=results.filter(x=>!x.expectedOffered&&x.offered).length,fn=results.filter(x=>x.expectedOffered&&!x.offered).length;
const result={scope:"Developer-authored synthetic text cases; no real speech or human participants; not independent validation",environment:{node:process.version,os:platform(),release:release(),cpu:cpus()[0]?.model},results,questionOfferPrecision:tp/(tp+fp),questionOfferRecall:tp/(tp+fn),answerChecksPassed:results.filter(x=>x.correct).length,answerChecksTotal:results.length,transcriptRowsRetained:kept,transcriptRowsInput:rows,localAnswerFunctionLatencyMs:{runs:100,median:+latency[Math.floor(latency.length/2)].toFixed(3),p95:+latency[Math.ceil(latency.length*.95)-1].toFixed(3),scope:"In-process text only, excludes STT, browser, network and PDF"},exampleTranscript:speakerTranscript(team)};
writeFileSync(new URL("synthetic-results.json",import.meta.url),JSON.stringify(result,null,2)+"\n");
console.log(JSON.stringify({...result,results:results.map(({name,correct})=>({name,correct}))},null,2));
if(results.some(x=>!x.correct)||kept!==rows)process.exitCode=1;
