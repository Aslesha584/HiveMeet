import { concept } from "../server/phrases.js";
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
export function notes(lines, kind, text = "") {
  const quote = (t) =>
    t.name +
    " · " +
    new Date(t.time).toISOString().slice(11, 19) +
    " UTC — " +
    t.text;
  if (!lines.length) return "No transcript available for this period.";
  const tasks = lines.filter((t) =>
    /\b(will|shall|must|action item|todo|assigned|need to|by tomorrow)\b/i.test(
      t.text,
    ),
  );
  if (kind === "tasks") return JSON.stringify(tasks.map(quote).slice(-15));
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
  if (kind === "ask" || kind === "memory") {
    const q = words(text).filter(
      (w) =>
        !["who", "when", "where", "it", "and", "promised", "said"].includes(w),
    );
    const hits = lines
      .map((t) => ({
        t,
        n: q.filter((w) => words(t.name + " " + t.text).includes(w)).length,
      }))
      .filter((x) => x.n)
      .sort((a, b) => b.n - a.n)
      .slice(0, 5);
    return hits.length
      ? "Matching transcript excerpts\n" +
          hits.map((x) => quote(x.t)).join("\n")
      : "No matching evidence found. Try a specific keyword.";
  }
  const decisions = lines.filter((t) =>
    /\b(decided|agreed|approved|confirmed|selected)\b/i.test(t.text),
  );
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
