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
