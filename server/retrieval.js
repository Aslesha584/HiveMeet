// Classroom vocabulary only. Keep original excerpts intact for human verification.
const aliases = new Map();
for (const group of [
  "launch release rollout", "slides presentation deck", "report document",
  "prepare preparing prepared", "close closes closing", "start starts begin begins",
  "send sent sending", "budget cost price fee", "deadline due deadlines", "submit submitting submitted submission submissions", "review reviews reviewing",
]) {
  const keys = group.split(" ");
  for (const k of keys) aliases.set(k,keys[0]);
}
const canonical = w => aliases.get(w) || w;
const filler = new Set("who when where which much how does did day time date it and promised said should he she i we they will would are be was were has have had please at on in by from about my our need must".split(" "));
export const timeCue = /\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow|yesterday|noon|midnight|morning|evening|afternoon|tonight|next (?:week|month|year)|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|\d{1,2}(?:st|nd|rd|th)|\d{1,2}\.\d{1,2}\.\d{2,4}|january|february|march|april|may(?=\s+(?:the\s+)?\d)|(?<=\d\s)may|(?<=\d(?:st|nd|rd|th)\s)may|(?<=\d(?:st|nd|rd|th)\s+of\s)may|(?<=\bin\s)may|june|july|august|september|october|november|december|\d{1,2}(?::\d{2}|\s*(?:am|pm))|\d{1,4}[-/]\d{1,2})\b/i;
const placeCue = /\b(?:room|hall|auditorium|library|lab|laboratory|campus|theatre|office|online|zoom|cafeteria|studio|building|block)\b/i;
const moneyCue = /\b(?:budget|costs?|price|fees?|rupees?|dollars?|inr|usd)\b|[₹$]/i;
export function excerpts(lines,query,words) {
  const tokens=words(query);
  // For a direct English actor question, a collective or passive report
  // does not identify an individual. Keep speaker-lookup questions separate.
  const actor = query.trim().match(/^who\s+(?:(?:will|has|is|did)\s+)?([a-z]+)\b/i);
  const action = actor && /^(cancelled|canceled|send|sent|sending|prepare|preparing|prepared|submit|submitted|bought|give|gave|booked|approved|scheduled|moved)$/i.test(actor[1])
    ? canonical(actor[1].toLowerCase()) : null;
  const requiresTime=/\b(?:when|which day|what (?:time|date|day))\b/i.test(query);
  const requiresPlace=/\b(?:where|which (?:room|building))\b/i.test(query);
  const requiresMoney=/\b(?:costs?|budget|price|fees?|how much)\b/i.test(query);
  const terms=tokens.filter(w=>!filler.has(w));
  const topics=terms.filter(w=>!(requiresMoney && canonical(w)==="budget") &&
    !(requiresTime && canonical(w)==="deadline" && terms.length>1));
  const ranked=lines.map(t=>{
    const body=t.text;
    if(action){
      const identifiesActor = body.split(/[.!?;]+/).some(sentence=>{
        const parts=sentence.trim().match(/[\p{L}\p{M}]+/gu)||[];
        if(parts.length<2 || /^(we|they|it|the|a|an|he|she|you|our|someone|everyone|who|nobody)$/i.test(parts[0]))return false;
        if(!/^i$/i.test(parts[0]) && !/^\p{Lu}/u.test(parts[0]))return false;
        const i=/^(will|has|is|did|am|have)$/i.test(parts[1])?2:1;
        const objects=topics.filter(w=>canonical(w)!==action);
        return canonical(parts[i]?.toLowerCase())===action &&
          (!objects.length||objects.some(w=>words(sentence).map(canonical).includes(canonical(w))));
      });
      if(!identifiesActor)return null;
    }
    if (requiresTime && !timeCue.test(body)) return null;
    if (requiresTime && /\b(cancelled|canceled|scrapped|called off|no longer|postponed)\b/i.test(body)
        && !/\b(cancelled|canceled|scrapped|called off|postponed)\b/i.test(query)) return null;
    if (requiresPlace) {
      // Require a location relation. A room mentioned as the subject is insufficient.
      const relation = /\b(?:in|at|inside|outside|near|beside|behind|selected|reserved|booked|to)\s+(?:the\s+)?([\p{L}\p{N}-]+)/gu;
      const namedPlace = [...body.matchAll(relation)].some(m =>
        placeCue.test(m[1]) || (/^\p{Lu}/u.test(m[1]) && !timeCue.test(m[1])));
      if (!namedPlace && !/\b(online|venue is|via zoom)\b/i.test(body)) return null;
    }
    if (requiresMoney && !moneyCue.test(body)) return null;
    const raw=new Set(words(t.name+" "+body));
    const keys=new Set([...raw].map(canonical));
    const matches=w=>keys.has(canonical(w));
    if (topics.length && !topics.some(matches)) return null;
    const score=terms.reduce((n,w)=>n+(raw.has(w)?3:matches(w)?2:0),0);
    if(requiresTime&&topics.some(w=>canonical(w)==="submit")&&!keys.has("submit"))return null;
    return score?{t,score,coverage:topics.filter(matches).length}:null;
  }).filter(Boolean).sort((a,b)=>b.coverage-a.coverage||b.score-a.score);
  return ranked.filter(h=>!requiresTime||h.coverage===ranked[0].coverage).slice(0,5);
}
