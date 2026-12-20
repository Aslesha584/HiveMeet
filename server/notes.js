import {guidedQuestionList,guidedMatch,guidedFormat,meetingMinutes} from "./guided.js";
import {excerpts,timeCue} from "./retrieval.js";
import { concept } from "./phrases.js";
const words = (s) => [
  ...new Set(
    (s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []).filter(
      (w) =>
        ![
          "what",
          "how",
          "is",
          "a",
          "the",
          "did",
          "do",
          "we",
          "can",
          "please",
          "to",
          "for",
          "of",
          "was",
          "in",
          "our",
          "are",
          "about",
        ].includes(w),
    ),
  ),
];
export function similar(a, b) {
  if (concept(a) && concept(b)) return concept(a) === concept(b);
  const x = words(a),
    y = words(b);
  return (
    a.toLowerCase() === b.toLowerCase() ||
    (x.length > 0 &&
      x.filter((w) => y.includes(w)).length / Math.max(x.length, y.length) >=
        0.65)
  );
}
import {digest,quote as verify,retrieve} from "./zerotoken.js";
const quoted = t=>t.name+" · "+new Date(t.time).toISOString().slice(11,19)+" UTC — "+t.text;
// A browser can finalize the subject and its date as separate results.
function dateRows(lines){
  const rows=[];
  lines.forEach((t,i)=>{
    if(!timeCue.test(t.text))return;
    const prev=lines[i-1];
    const paired=prev&&prev.voice&&t.voice&&prev.name===t.name&&prev.member===t.member&&prev.speakerIndex===t.speakerIndex&&
      t.time>=prev.time&&t.time-prev.time<9000&&!timeCue.test(prev.text)&&
      /(?:\b(?:on|by|at|for|is|until|before|due|date|from|to)|:)\s*$/i.test(prev.text);
    rows.push(paired?[prev,t]:[t]);
  });
  return rows;
}
export function evidence(lines,query){
  if(/^(?:(?:what|which|list|show|tell me|give me|find)\s+)?(?:(?:are|were|was|me|the|all|our|important|key|any|meeting)\s+)*(?:dates?|times?)(?: (?:and times?|mentioned|were mentioned|did we discuss|in the meeting|did we mention|were discussed))*[?.! ]*$/i.test(query.trim())){
    return [...new Set(dateRows(lines).flat())];
  }
  if(/\b(?:when|what date|which day|what time)\b/i.test(query)){
    const pairs=dateRows(lines).filter(row=>row.length===2);
    const combined=pairs.map(([a,b])=>({...a,text:a.text+" "+b.text}));
    const matches=excerpts([...lines,...combined],query,words);
    if(matches.some(({t})=>combined.includes(t)))return [...new Set(matches.flatMap(({t})=>pairs[combined.indexOf(t)]||[t]))];
  }
  if(!query.trim())return [];
  const hits=excerpts(lines,query,words).map(h=>h.t);
  if(!hits.length)return [];
  // Rerank only eligible candidates. Date, location and actor filters stay in force.
  const docs=hits.map((t,i)=>({id:String(i),text:t.name+" "+t.text}));
  let order=[];
  try{order=retrieve({documents:docs,query:query.slice(0,256)},{k:5}).map(r=>Number(r.id))}
  catch(e){if(!e.abstain)throw e}
  return [...new Set([...order,...hits.map((_,i)=>i)])].map(i=>hits[i]).filter(t=>{
    const original=lines.find(line=>line===t);
    if(!original)return false;
    return verify({text:original.text,quote:t.text},{}).start===0;
  });
}
export function tagged(lines,kind){
 const matches=[];
 for(let i=0;i<lines.length;i+=256){
   const page=lines.slice(i,i+256);
   const input=page.map(t=>{
    const yes=!t.text.startsWith("[Unverified]")&&t.text.split(/(?<=[.!?？])\s+/u).some(sentence=>{
      if(/[?？]/u.test(sentence)||/\b(?:not|never|no longer|rejected|cancelled|canceled|undecided|tentative|maybe|might|if|unless|pending|proposed|without)\b|n['’]t\b/i.test(sentence))return false;
      if(kind==="decision")return /\b(decided|agreed|approved|confirmed|selected)\b/i.test(sentence);
      return /\b(?:will|shall|must|need to|needs to|action item|todo|assigned to)\s*[:—-]?\s+\w/i.test(sentence)&&!/^\s*(will|shall|must|who|what|when|how)\b/i.test(sentence);
    });
    return [yes?kind:"other",t.text.slice(0,2048).trim()||"empty"];
   });
   try{for(const row of digest(input,{kinds:[kind]}))matches.push(page[row.source])}
   catch(e){if(!e.abstain)throw e}
 }
 return matches;
}
export function notes(lines,kind,text="",sources){
  const quote=quoted;
  if(!lines.length)return "No notes saved for this period.";
  if(kind==="ask"||kind==="memory"){
    const hits=sources||evidence(lines,text);
    return hits.length?"Matching notes\n"+hits.map(quote).join("\n"):"No matching evidence found. Try a specific keyword.";
  }
  const tasks=tagged(lines,"action");
  if(kind==="tasks")return JSON.stringify(tasks.slice(-15).map(quote));
  if (kind === "interview")
    return (
      lines
        .flatMap((t, i) =>
          /[?？]|^(why|how|explain|describe|tell me|what)\b/i.test(t.text)
            ? [
                "Question: " +
                  quote(t) +
                  "\nNext response: " +
                  (lines[i + 1] && lines[i + 1].member !== t.member
                    ? quote(lines[i + 1])
                    : "No immediate reply recorded"),
              ]
            : [],
        )
        .join("\n\n") || "No explicit questions recorded."
    );
  const decisions=tagged(lines,"decision");
  if (kind === "poll")
    return JSON.stringify({
      question:
        "Do you agree with this proposal? " +
        (decisions.at(-1) || lines.at(-1)).text.slice(0, 240),
      options: ["Yes", "No", "Needs discussion"],
    });
  return [
    ["Discussion highlights", lines.slice(-5)],
    ["Possible decisions", decisions],
    ["Possible actions", tasks],
    ["Questions", lines.filter((t) => /[?？]/.test(t.text))],
  ]
    .map(
      ([label, list]) =>
        label +
        "\n" +
        (list.slice(-8).map(quote).join("\n") || "None identified"),
    )
    .join("\n\n");
}

// The same evidence rules run in the room, the hosted archive and the offline file.
export function meetingAnswer(record,kind="summary",query="",sources){
  const {transcript:lines=[],polls=[],agenda=[],tasks=[],decisions=[],questions=[]}=record;
  const groups=[
    ["Confirmed decisions",decisions.map(quoted),/\b(decisions?|agreed|decided|approve[ds]?)\b/i],
    ["Tasks",tasks.map(t=>[t.text,t.owner,t.due,t.done?"Done":"Open"].filter(Boolean).join(" · ")),/\b(tasks?|actions?|assigned|to.do)\b/i],
    ["Poll results",polls.map(p=>p.text+" — "+p.options.map(o=>o+" ("+Object.values(p.votes||{}).filter(v=>v===o).length+")").join(", ")),/\b(polls?|votes?|voting)\b/i],
    ["Agenda",agenda.map(a=>a.text+(a.done?" · Completed":" · Planned")),/\bagenda\b/i],
    ["Questions",questions.map(quoted),/\bquestions?\b/i]
  ];
  const format=([title,items])=>items.length?title+"\n"+items.join("\n"):"";
  const overview=kind==="summary"||/^(?:summary|summari[sz]e(?: the meeting)?|recap|what (?:was discussed|did we discuss|happened)(?: (?:today|in (?:this|the) meeting))?)[?.! ]*$/i.test(query.trim());
  if(overview)return meetingMinutes(record,dateRows,tagged);
  const guided=guidedMatch(record,query,dateRows,tagged);
  if(guided)return guidedFormat(guided)||"No matching information was recorded for this meeting.";
  const hits=sources||evidence(lines,query);
  if(/^(?:what were the |list |show |what |which )?(?:dates?|times?)\b/i.test(query.trim())&&!hits.length&&tasks.some(t=>t.due))
    return "Task deadlines\n"+tasks.filter(t=>t.due).map(t=>t.text+" · "+t.due).join("\n");
  const generalDecision=/^(?:what (?:was|did we|have we) (?:agreed|agree|decide|decided|approved|confirmed)(?: on)?|(?:list |show |what were |what are )?(?:the |our )?(?:confirmed )?decisions?(?: were made)?)[?.! ]*$/i.test(query.trim());
  const specificActor=/^who\s+(?:approved|confirmed|decided|agreed|selected)\b/i.test(query.trim());
  if(specificActor)return hits.length?notes(lines,"ask",query,hits):"No matching evidence found. Try a specific keyword.";
  if(generalDecision){
    const possible=tagged(lines,"decision").filter(t=>!decisions.some(d=>d.text===t.text));
    return [format(groups[0]),format(["Possible decisions",possible.map(quoted)])].filter(Boolean).join("\n\n")||"No matching evidence found. No affirmative decision was recorded.";
  }
  const selected=groups.map(([name,items,re])=>format([name,name!=="Confirmed decisions"&&re.test(query)?items:items.filter(text=>words(query).some(w=>w.length>=4&&words(text).includes(w)&&!["when","where","which","will","from","were","have"].includes(w)))]));

  if(groups[1][2].test(query)&&!tasks.length)selected.push(format(["Possible actions",tagged(lines,"action").map(quoted)]));
  if(hits.length)selected.push(notes(lines,"ask",query,hits));
  return selected.filter(Boolean).join("\n\n")||(lines.length?"No matching evidence found. Try a specific keyword.":"No matching activity or saved notes. Check the microphone or add a shared note during the meeting.");
}

export const guidedQuestions=record=>guidedQuestionList(record,dateRows,tagged);
export function guidedSources(record,query){const rows=guidedMatch(record,query,dateRows,tagged);return rows? [...new Map(rows.flatMap(s=>s.rows).filter(t=>t.id&&(record.transcript||[]).some(original=>original.id===t.id)).map(t=>[t.id,t])).values()]:null;}
