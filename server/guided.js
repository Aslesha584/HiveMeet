// Evidence-based meeting minutes and selectable questions. No external model.
export function speakerTurns(record){
  const clean=s=>String(s??"").trim().replace(/\s+/gu," ");
  const input=(record.transcript||record.lines||[]).filter(t=>clean(t.text));
  const entries=input.map((t,i)=>({t,i})).sort((a,b)=>(Number.isFinite(a.t.time)&&Number.isFinite(b.t.time)?a.t.time-b.t.time:0)||a.i-b.i);
  const person=t=>t.member!=null?"member:"+t.member:Number.isInteger(t.speakerIndex)&&t.speakerIndex>=0?"index:"+t.speakerIndex:"name:"+clean(t.name).toLowerCase();
  const labels=new Map(),used=new Set(), turns=[];
  for(const {t} of entries){
    const key=person(t);
    if(!labels.has(key)){
      const base=clean(t.name)||"Participant";let label=base,n=1;
      while(used.has(label.toLowerCase()))label=base+" ("+(++n)+")";
      used.add(label.toLowerCase());labels.set(key,label);
    }
    const name=labels.get(key), previous=turns.at(-1);
    if(previous?.key===key){previous.text+=" "+clean(t.text);previous.rows.push(t)}
    else turns.push({key,name,text:clean(t.text),rows:[t]});
  }
  return turns;
}
export function speakerTranscript(record){
  const turns=speakerTurns(record);
  return turns.length?turns.map(t=>t.name+": "+t.text).join("\n\n"):"No spoken or typed notes were saved.";
}

export function meetingSections(record, dateRows, tagged) {
  const {transcript=[], decisions=[], tasks=[], polls=[], agenda=[], questions=[]}=record;
  const clean=s=>String(s||"").trim().replace(/\s+/gu," ");
  const unique=rows=>{const seen=new Set();return rows.filter(r=>{const k=r.name+"|"+clean(r.text).toLowerCase();if(seen.has(k))return false;seen.add(k);return !!clean(r.text)})};
  const ordered=unique([...transcript].sort((a,b)=>a.time-b.time));
  // Times remain in source rows for evidence; guided answers show only speakers.
  const stamp=t=>(t.name||"Participant")+": "+clean(t.text);
  const parts=ordered.flatMap(t=>clean(t.text).split(/(?<=[.!?？])\s+(?=[\p{L}\p{N}])/u).filter(Boolean).map(text=>({...t,text,original:t})));
  const dated=dateRows(transcript);
  const possibleDecisions=tagged(parts,"decision").filter(t=>!decisions.some(d=>clean(d.text)===clean(t.original.text)||clean(d.text)===t.text));
  const possibleActions=tagged(parts,"action").filter(t=>!tasks.some(d=>clean(d.text)===clean(t.original.text)||clean(d.text)===t.text));
  const spokenQuestions=parts.filter(t=>/[?？]$/.test(t.text)||/^(?:who|what|when|where|why|how|can we|should we)\b/i.test(t.text));
  const budgets=parts.filter(t=>/\b(?:budget|costs?|price|fees?|rupees?|dollars?|inr|usd)\b|[₹$]/i.test(t.text));
  const highlights=ordered.filter(t=>!/^\s*(?:hi|hello|okay|ok|thanks|thank you|yes|no)[.! ]*$/i.test(t.text));
  const sources=rows=>rows.map(t=>t.original||t);
  const entry=(title,question,items,rows=[])=>({title,question,items,rows:sources(rows)});
  const dateItems=dated.map(row=>row.length===2
    ? stamp({...row[0],text:clean(row[0].text)+" "+clean(row[1].text)})
    : stamp(row[0]));
  const conversation=speakerTurns(record);
  const sections=[
    entry("Speaker-wise conversation","What did everyone say?",conversation.map(t=>t.name+": "+t.text),conversation.flatMap(t=>t.rows)),
    entry("Discussion highlights","What were the discussion highlights?",highlights.map(stamp),highlights),
    entry("Confirmed decisions","Which decisions were recorded?",decisions.map(stamp),decisions),
    entry("Possible decisions","Which decisions were recorded?",possibleDecisions.map(stamp),possibleDecisions),
    entry("Assigned tasks","What actions and assignments were recorded?",tasks.map(t=>clean(t.text)+" | Owner: "+(t.owner||"Not specified")+" | Due: "+(t.due||"Not specified")+" | "+(t.done?"Done":"Open")),[]),
    entry("Possible actions","What actions and assignments were recorded?",possibleActions.map(stamp),possibleActions),
    entry("Dates and times mentioned","What dates and deadlines were recorded?",dateItems,dated.flat()),
    entry("Task deadlines","What dates and deadlines were recorded?",tasks.filter(t=>t.due).map(t=>clean(t.text)+" — "+t.due)),
    entry("Questions raised","What questions were raised?",questions.map(t=>stamp(t)+(t.reply?" | Reply: "+clean(t.reply):t.answered?" | Answered live":" | Awaiting review")),questions),
    entry("Open questions (review required)","What questions were raised?",spokenQuestions.filter(t=>!questions.some(q=>clean(q.text)===t.text)).map(stamp),spokenQuestions),
    entry("Budget and costs mentioned","What budget or cost information was mentioned?",budgets.map(stamp),budgets),
    entry("Poll results","What were the recorded poll results?",polls.map(p=>clean(p.text)+" — "+p.options.map(o=>o+" ("+Object.values(p.votes||{}).filter(v=>v===o).length+")").join(", "))),
    entry("Agenda progress","What is the agenda progress?",agenda.map(a=>clean(a.text)+" | "+(a.done?"Completed":"Planned"))),
    entry("Progress and status mentions","What progress or status was mentioned?",parts.filter(t=>/\b(?:completed|finished|in progress|pending|implemented|working on|status|remaining|progress)\b/i.test(t.text)).map(stamp),parts.filter(t=>/\b(?:completed|finished|in progress|pending|implemented|working on|status|remaining|progress)\b/i.test(t.text))),
    entry("Issues and concerns mentioned","What issues or concerns were mentioned?",parts.filter(t=>/\b(?:issue|issues|problem|problems|error|errors|blocker|blocked|concern|concerns|failed|failure|bug|bugs)\b/i.test(t.text)).map(stamp),parts.filter(t=>/\b(?:issue|issues|problem|problems|error|errors|blocker|blocked|concern|concerns|failed|failure|bug|bugs)\b/i.test(t.text)))
  ];
  if(record.mode==="Classroom"){
    const assignments=parts.filter(t=>/\b(?:assignment|homework|submission|submit|exam|test)\b/i.test(t.text));
    sections.push(entry("Classroom assignments and assessment mentions","What classroom assignments or assessments were mentioned?",assignments.map(stamp),assignments));
  }
  if(record.mode==="Interview"){
    const exchanges=ordered.flatMap((t,i)=>{
      if(!/[?？]|^(?:why|how|explain|describe|tell me|what)\b/i.test(t.text))return [];
      const next=ordered[i+1];const other=next&&(next.member!==t.member||next.speakerIndex!==t.speakerIndex||next.name!==t.name);
      return [{items:["Question: "+stamp(t),other?"Next recorded reply: "+stamp(next):"No immediate reply from another speaker was recorded."],rows:other?[t,next]:[t]}];
    });
    sections.push(entry("Interview questions and next replies","What interview questions and replies were recorded?",exchanges.flatMap(e=>e.items),exchanges.flatMap(e=>e.rows)));
  }
  const bySpeaker=new Map();
  for(const turn of conversation){
    if(!bySpeaker.has(turn.key))bySpeaker.set(turn.key,{name:turn.name,turns:[]});
    bySpeaker.get(turn.key).turns.push(turn);
  }
  for(const {name,turns} of bySpeaker.values()){
    sections.push(entry("Statements by "+name,"What did participant "+name+" say?",turns.map(t=>t.name+": "+t.text),turns.flatMap(t=>t.rows)));
  }
  return sections;
}
export function guidedQuestionList(record,dateRows,tagged){
  return [...new Set(meetingSections(record,dateRows,tagged).filter(s=>s.items.length&&s.title!=="Discussion highlights").map(s=>s.question))];
}
export function guidedMatch(record,query,dateRows,tagged){
  const key=String(query||"").trim().toLowerCase();
  const matches=meetingSections(record,dateRows,tagged).filter(s=>s.question.toLowerCase()===key);
  return matches.length?matches:null;
}
export function guidedFormat(sections){
  return sections.filter(s=>s.items.length).map(s=>s.title+"\n"+s.items.map(item=>"- "+item).join("\n")).join("\n\n");
}
export function meetingMinutes(record,dateRows,tagged){
  const sections=meetingSections(record,dateRows,tagged);
  const n=(record.transcript||[]).length;
  const count=title=>sections.find(s=>s.title===title)?.items.length||0;
  const overview=n? "The meeting contains "+n+" saved transcript "+(n===1?"entry":"entries")+". "+(
    count("Confirmed decisions")||count("Possible decisions")||count("Assigned tasks")||count("Possible actions")
      ? "Recorded outcomes include "+count("Confirmed decisions")+" confirmed decision(s), "+count("Possible decisions")+" possible decision(s), "+count("Assigned tasks")+" assigned task(s) and "+count("Possible actions")+" possible action(s)."
      : "No explicit decisions or commitments were identified by the local rules."
  )+" Review the original transcript before relying on extracted details.":"No spoken or typed notes were saved. Only recorded meeting activity is available.";
  return ["Meeting minutes",overview,guidedFormat(sections.filter(s=>s.title!=="Speaker-wise conversation"&&!s.title.startsWith("Statements by ")))||"No substantive meeting activity was recorded.","Review possible decisions and actions against the original notes before sharing."].join("\n\n");
}
