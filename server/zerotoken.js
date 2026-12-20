// Selected ZeroToken engine functions, revision 026e7ad. No network or storage.
const object = (x) =>
  !!x &&
  typeof x === "object" &&
  !Array.isArray(x) &&
  Object.getPrototypeOf(x) === Object.prototype;
const str = (x, n) =>
  typeof x === "string" && x.length <= n && x.trim().length > 0;
const own = Object.hasOwn;
const words = (x) =>
  x
    .normalize("NFC")
    .toLowerCase()
    .match(/[\p{L}\p{N}\p{M}]+/gu) || [];
const unique = (x) => [...new Set(x)];
function check(ok, reason = "invalid_input") {
  if (!ok) throw new Error(reason);
}
function abstain(reason) {
  throw Object.assign(new Error(reason), { abstain: true });
}
function keys(x, allowed, reason = "invalid_config") {
  check(object(x) && Object.keys(x).every((k) => allowed.includes(k)), reason);
}
function retrieve(input, c) {
  keys(input, ["query", "documents"], "invalid_input");
  keys(c, ["k"]);
  const { k = 3 } = c;
  check(Number.isInteger(k) && k >= 1 && k <= 10, "invalid_k");
  const { query, documents } = input;
  check(str(query, 256) && Array.isArray(documents) && documents.length <= 64);
  const terms = unique(words(query)),
    seen = new Set(),
    df = new Map();
  const n = documents.length;
  let chars = 0,
    totalLength = 0;
  const docs = documents.map((doc) => {
    keys(doc, ["id", "text"], "invalid_document");
    check(
      str(doc.id, 64) && str(doc.text, 8192) && !seen.has(doc.id),
      "invalid_document",
    );
    seen.add(doc.id);
    chars += doc.text.length;
    check(chars <= 64000, "corpus_too_large");
    const tokens = words(doc.text);
    const tf = new Map();
    for (const w of tokens) tf.set(w, 1 + (tf.get(w) || 0));
    for (const w of tf.keys()) df.set(w, 1 + (df.get(w) || 0));
    totalLength += tokens.length;
    return { doc, tf, length: tokens.length };
  });
  const avg = totalLength / n;
  const ranked = docs
    .map(({ doc, tf, length }) => {
      let score = 0,
        first;
      for (const w of terms) {
        const f = tf.get(w);
        if (!f) continue;
        first ??= w;
        const freq = df.get(w);
        score +=
          (Math.log(1 + (n - freq + 0.5) / (freq + 0.5)) * f * 2.2) /
          (f + 1.2 * (0.25 + (0.75 * length) / avg));
      }
      return { doc, score, first };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score);
  if (!ranked.length) abstain("no_match");
  return ranked.slice(0, k).map(({ doc: { id, text }, first }) => {
    const start = Math.max(
      0,
      Math.min(text.length - 160, text.toLowerCase().indexOf(first) - 40),
    );
    return { id, snippet: text.slice(start, start + 160) };
  });
}
const list=(x,n=100)=>Array.isArray(x)&&x.length>0&&x.length<=n;
const labels=(x,n=32)=>list(x,n)&&x.every(v=>str(v,64))&&unique(x).length===x.length;
const fieldName=x=>str(x,64)&&/^[A-Za-z][A-Za-z0-9_]*$/.test(x)&&!["constructor","prototype"].includes(x);
const pair=x=>Array.isArray(x)&&x.length===2;
const positive=x=>Number.isSafeInteger(x)&&x>0;
function quote(input,c){
 keys(c,[]);
 keys(input,["text","quote"],"invalid_input");
 check(str(input.text,32000)&&str(input.quote,4096));
 const start=input.text.indexOf(input.quote);
 if(start<0) abstain("missing_quote");
 if(input.text.indexOf(input.quote,start+1)>=0) abstain("ambiguous_quote");
 return {start,end:start+input.quote.length};
}
function digest(input,c){
 keys(c,["kinds"]);
 check(labels(c.kinds),"invalid_config");
 check(Array.isArray(input)&&input.length<=256&&input.every(t=>pair(t)&&str(t[0],64)&&str(t[1],2048)));
 const rows=input.map(([kind,text],source)=>({source,text,kind})).filter(t=>c.kinds.includes(t.kind));
 if(!rows.length) abstain("no_tagged_events");
 return rows;
}

export {retrieve,quote,digest};
