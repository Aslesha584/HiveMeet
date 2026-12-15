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
