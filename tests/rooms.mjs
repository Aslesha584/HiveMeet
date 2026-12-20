import { createRequire } from "node:module";
import assert from "node:assert/strict";
import http from "node:http";
import { setupLive } from "../server/live.js";
const serverRequire = createRequire(
  new URL("../server/package.json", import.meta.url),
);
const { io } = createRequire(
  new URL("../client/package.json", import.meta.url),
)("socket.io-client");
const express = serverRequire("express"),
  app = express();
app.use(express.json());
const server = http.createServer(app);
const sockets = new (serverRequire("socket.io").Server)(server);
setupLive(app, sockets);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = "http://127.0.0.1:" + server.address().port;
const post = async (path, data) =>
  fetch(base + "/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
const clients = [];
const credentials = (i) => ({
  name: "User" + i,
  email: "user" + i + "@example.org",
  member: "m" + i,
  secret: "s".repeat(32) + i,
});
try {
  const { code, token } = await (
    await post("live", { ...credentials(0), title: "QA", mode: "Classroom" })
  ).json();
  for (let i = 0; i < 9; i++) {
    const s = io(base, { forceNew: true });
    clients.push(s);
    const ack = await s
      .timeout(4000)
      .emitWithAck("enter", {
        code,
        ...credentials(i),
        token: i === 0 ? token : null,
      });
    if (i < 8) assert.equal(ack.peers.length, i);
    else assert.match(ack.error, /full/);
  }
  const act = (i, type, text = "", extra = {}) =>
    clients[i].timeout(3000).emitWithAck("event", { type, text, ...extra });
  const view = async () =>
    (await fetch(base + "/api/live/" + code + "?token=" + token)).json();
  await act(1, "end");
  await act(1, "task", "fake");
  await act(1, "poll", "fake", { options: ["a", "b"] });
  const state = await view();
  assert.equal(state.ended, null);
  assert.equal(state.tasks.length + state.polls.length, 0);
  await act(0, "poll", "Check", { options: ["A", "B"] });
  const id = (await view()).polls[0].id;
  for (let i = 0; i < 8; i++) await act(i, "vote", "A", { id });
  await act(1, "vote", "B", { id });
  await act(0, "closePoll", "", { id });
  await act(1, "vote", "A", { id });
  const votes = (await view()).polls[0].votes;
  assert.equal(Object.keys(votes).length, 8);
  assert.equal(votes.m1, "B");
  const ask = (text, extra = {}) =>
    post("intelligence", {
      code,
      ...credentials(1),
      kind: "translate",
      text,
      language: "Japanese",
      ...extra,
    });
  assert.equal((await ask("வணக்கம்", { secret: "invalid" })).status, 403);
  assert.equal((await ask("Hello")).status,400);
  await act(1,"topic","Not allowed",{due:2});
  assert.equal((await view()).agenda.length,0);
  await act(0,"topic","Planning",{due:2});await act(0,"topic","Budget",{due:5});
  const topics=(await view()).agenda;
  await act(1,"startTopic","",{id:topics[0].id});
  assert.equal((await view()).agenda[0].start,null);
  for(const t of topics)await act(0,"startTopic","",{id:t.id});
  assert.equal((await view()).agenda.filter(a=>a.start).length,1);
  await act(0, "transcript", "We agreed to launch Friday.");
  const real = global.fetch;
  process.env.OPENROUTER_API_KEY = "mock";
  global.fetch = async (url, opts) => {
    if (!url.startsWith("https://openrouter.ai/")) return real(url, opts);
    const data = JSON.parse(JSON.parse(opts.body).messages[1].content);
    const content = data.transcript.length
      ? JSON.stringify({ answer: "Friday", sources: [data.transcript[0].id] })
      : "テスト";
    return Response.json({ choices: [{ message: { content } }] });
  };
  const ref={id:(await view()).transcript[0].id};
  await act(1,"confirmDecision","",ref);
  assert.equal((await view()).decisions.length,0);
  for(let i=0;i<2;i++)await act(0,"confirmDecision","",ref);
  const logged=(await view()).decisions;
  assert.equal(logged.length,1);
  await act(1,"undoDecision","",{id:logged[0].id});
  assert.equal((await view()).decisions.length,1);
  assert.match(
    (await (await ask("Launch?", { kind: "ask" })).json()).answer,
    /Transcript evidence.*User0.*Friday/s,
  );
  global.fetch = real;
  await act(0, "end");
  assert.ok((await view()).people.every((p) => !p.online));
  console.log(
    "8 socket clients, ninth rejected, guest restrictions, closed votes, agenda timing, decision permissions, simulated provider citations and end-for-all passed",
  );
} finally {
  clients.forEach((s) => s.close());
  sockets.close();
  server.close();
}
