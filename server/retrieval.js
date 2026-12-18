// Classroom vocabulary only. Keep original excerpts intact for human verification.
const aliases = new Map();
for (const group of [
  "launch release rollout", "slides presentation deck", "report document",
  "prepare preparing prepared", "close closes closing", "start starts begin begins",
  "send sent sending", "budget cost price fee", "deadline due",
]) {
  const keys = group.split(" ");
  for (const k of keys) aliases.set(k,keys[0]);
}
const canonical = w => aliases.get(w) || w;
const filler = new Set("who when where which much how does did day time date it and promised said should he she i we they will would are be was were has have had please at on in by from about my our need must".split(" "));
const timeCue = /\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow|yesterday|noon|midnight|morning|evening|afternoon|tonight|next (?:week|month|year)|january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}(?::\d{2}|\s*(?:am|pm))|\d{1,4}[-/]\d{1,2})\b/i;
const placeCue = /\b(?:room|hall|auditorium|library|lab|laboratory|campus|theatre|office|online|zoom|cafeteria|studio|building|block)\b/i;
const moneyCue = /\b(?:budget|costs?|price|fees?|rupees?|dollars?|inr|usd)\b|[₹$]/i;
export function excerpts(lines,query,words) {
  const tokens=words(query);
  const requiresTime=/\b(?:when|which day|what (?:time|date|day))\b/i.test(query);
  const requiresPlace=/\b(?:where|which (?:room|building))\b/i.test(query);
  const requiresMoney=/\b(?:costs?|budget|price|fees?|how much)\b/i.test(query);
  const terms=tokens.filter(w=>!filler.has(w));
  const topics=terms.filter(w=>!(requiresMoney && canonical(w)==="budget") &&
    !(requiresTime && canonical(w)==="deadline" && terms.length>1));
  return lines.map(t=>{
    const body=t.text;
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
    return score?{t,score}:null;
  }).filter(Boolean).sort((a,b)=>b.score-a.score).slice(0,5);
}
