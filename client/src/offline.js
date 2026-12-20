import reader from './offline-reader.js?raw';
export function downloadArchive(state){
 const speakers=new Map(); const entry=({name,text,time,voice,member})=>{if(!speakers.has(member))speakers.set(member,speakers.size);return {name,text,time,voice,speakerIndex:speakers.get(member)}};
 const record={polls:(state.polls||[]).map(({text,options,votes})=>({text,options,votes:Object.values(votes)})),agenda:(state.agenda||[]).map(({text,done})=>({text,done})),questions:(state.questions||[]).map(entry),title:state.title,mode:state.mode,started:state.started,lines:state.transcript.map(entry),decisions:(state.decisions||[]).map(entry),tasks:state.tasks.map(({text,owner,due,done})=>({text,owner,due,done}))};
 const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
 <title>HiveMeet · Offline Nectra</title>
 <style>*{box-sizing:border-box}body{font:17px/1.55 system-ui;background:#faf7ee;color:#192636;max-width:850px;padding:20px;margin:auto;overflow-wrap:anywhere}header{border-bottom:4px solid #edaa29;padding:16px 0;font-weight:bold}h1{line-height:1.14}section{border-radius:20px;padding:22px;background:#1b2736;color:white}form{display:flex;gap:10px;flex-wrap:wrap}input,button{padding:12px;border:none;border-radius:10px;font:inherit}input{flex:1;min-width:0}button{cursor:pointer;background:#ffd16a;color:#162331;font-weight:bold}#result{white-space:pre-wrap;line-height:1.8}summary{cursor:pointer;font-weight:700}p{border-bottom:1px solid #ddd9d1;padding-bottom:9px}small{display:block;margin-top:15px}</style>
 <header>HiveMeet　/　Offline Nectra</header><h1 id="title"></h1><p id="when"></p>
 <section><div id="guide-questions"></div><details><summary>Advanced search</summary><form id="search"><input id="question" aria-label="Question" maxlength="500" placeholder="What was agreed?" required><button>Ask Nectra</button></form></details><small>Choose a question or search the saved conversation.</small><div id="result" role="status"></div></section>
 <h2>Speaker-wise transcript</h2><div id="overview" style="white-space:pre-wrap"></div><h2>Confirmed decisions</h2><div id="decisions"></div><h2>Tasks</h2><div id="actions"></div>
 
 <small>Private meeting copy. Anyone who opens this file can read its contents.</small>
 <script type="application/json" id="record">${JSON.stringify(record).replaceAll("<","\\u003c")}</script><script>${reader}</script></html>`;
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([html],{type:"text/html;charset=utf-8"}));a.download="HiveMeet-Offline-Nectra.html";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
