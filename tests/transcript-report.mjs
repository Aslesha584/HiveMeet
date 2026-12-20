import {readFileSync,readdirSync} from "node:fs";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
const filename=readdirSync("client/dist/assets").find(f=>/^index-.*\.js$/.test(f));
const bundle=readFileSync("client/dist/assets/"+filename,"utf8");
const start=bundle.indexOf("function Gt({state:");
const end=bundle.indexOf("// Literal, case-insensitive transcript search",start);
assert.ok(start>=0&&end>start);
const docs=[];
class PDFSink{
 constructor(){this.lines=[];docs.push(this)}
 setFillColor(){} rect(){} setFontSize(){} setTextColor(){} addPage(){} addImage(){}
 text(s){this.lines.push(String(s))}
 splitTextToSize(s){return [s]}
 save(name){this.filename=name}
}
const context={
 v:{useState:()=>["",()=>{}]},
 L:{jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props}),Fragment:"Fragment"},
 document:{fonts:{load:async()=>{}}},
 Lt:async()=>({jsPDF:PDFSink}),fetch:async()=>{throw Error("Logo skipped by mock")},
 kt:"mock",Ht:t=>new Date(t).toISOString(),Wt:t=>String(t),Date,Math
};
const Reports=runInNewContext("("+bundle.slice(start,end)+")",context);
const state={title:"Demo",started:1000,ended:0,mode:"Team",code:"ABC",people:[{name:"Asha",first:1000,left:3000,duration:2000},{name:"Bala",first:2000,left:3000,duration:1000}],conversation:"Asha: Hello.\n\nBala: The report is due Monday.\n\nAsha: Thank you.",transcript:[{name:"Asha",time:1000,text:"Hello."},{name:"Bala",time:2000,text:"The report is due Monday."}]};
const tree=Reports({state,session:{}});
const transcript=tree.props.children.find(x=>x?.props?.children==="Download meeting transcript");
const attendance=tree.props.children.find(x=>x?.props?.children==="Download attendance PDF");
assert.ok(transcript&&attendance);
await transcript.props.onClick();
await attendance.props.onClick();
assert.equal(docs[0].filename,"HiveMeet-transcript.pdf");
const result=docs[0].lines.join("\n");
assert.match(result,/Asha: Hello\.[\s\S]*Bala: The report is due Monday\.[\s\S]*Asha: Thank you\./);
assert.doesNotMatch(result,/UTC|Joined|Timestamped notes|Meeting summary/);
assert.equal(docs[1].filename,"HiveMeet-attendance.pdf");
assert.match(docs[1].lines.join("\n"),/Joined/);
console.log("PASS: shipped report click handlers call the mocked PDF writer with speaker-only transcript, and attendance retains timing. This is not a browser-rendered PDF test.");
