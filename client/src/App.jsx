import {speakerTranscript} from "../../server/guided.js";
import {capturePassage} from "./passage";
import { downloadArchive } from "./offline";
import { localRelay } from "./relay";
import "@fontsource/noto-sans-tamil/400.css";
import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";

import "./demo.css";
import logo from "./assets/logo/hive.png";
const api = import.meta.env.VITE_API_URL || "";
const hostedDemo=import.meta.env.VITE_HOSTED_DEMO==="1";
const post = async (path, data) => {
  const r = await fetch(api + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const d = await r.json();
  if (!r.ok) throw Error(d.error || "Request failed");
  return d;
};
const ownerKey = () => {
  let k = localStorage.getItem("hiveOwnerKey");
  if (!k) {
    k = crypto.randomUUID();
    localStorage.setItem("hiveOwnerKey", k);
  }
  return k;
};
const LANGUAGES = {
  English: "en-IN", "English (US)": "en-US",
  Tamil: "ta-IN",
  Japanese: "ja-JP",
  Hindi: "hi-IN",
  Telugu: "te-IN",
  Malayalam: "ml-IN",
  Kannada: "kn-IN",
  Korean: "ko-KR",
  Chinese: "zh-CN",
  French: "fr-FR",
  German: "de-DE",
  Spanish: "es-ES",
  Arabic: "ar-SA",
  Bengali: "bn-IN",
  Portuguese: "pt-BR",
};
const time = (t) => new Date(t).toLocaleTimeString();
function Video({ stream, muted = false, name, mirror = false, off = false }) {
  const ref=useRef();
  const [blocked,setBlocked]=useState(false);
  function play(){
    const el=ref.current;
    if(!el||!el.srcObject)return;
    el.play().then(()=>setBlocked(false)).catch(()=>{if(el.srcObject===stream&&!muted)setBlocked(true)});
  }
  useEffect(()=>{
    const el=ref.current;
    el.muted=muted;
    el.srcObject=stream;
    setBlocked(false);
    play();
    return ()=>{el.srcObject=null};
  },[stream,muted]);
  return (
    <div className="tile">
      <video
        ref={ref}
        autoPlay
        playsInline
        muted={muted}
        style={{
          transform: mirror ? "scaleX(-1)" : "none",
          visibility: off ? "hidden" : "visible",
        }}
      />
      {(off || !stream) && (
        <div className="avatar">{name.slice(0, 1).toUpperCase()}</div>
      )}
      <span>{name}</span>
      {blocked&&<button className="unblock" onClick={play}>Play audio · {name}</button>}
    </div>
  );
}
const elapsed=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(x=>String(x).padStart(2,"0")).join(":");
function Reports({state,session}){
  const [status,setStatus]=useState("");
  async function savePDF(attendance){
    setStatus("Preparing PDF…");
    try{await report(attendance);setStatus("Download requested. Check your Downloads folder.")}
    catch{setStatus("Could not create the PDF. Retry or open the archive and choose Print / Save PDF.")}
  }
  function csv() {
    const quote = (x) =>
      '"' +
      String(x)
        .replace(/"/g, '""')
        .replace(/^[=+@-]/, "'$&") +
      '"';
    const rows = [
      ["Name", "Joined", "Left", "Duration minutes"],
      ...state.people.map((p) => [
        p.name,
        new Date(p.first).toISOString(), p.left ? new Date(p.left).toISOString() : "Online",
        Math.round(
          (p.duration +
            (p.online
              ? Math.max(0, (state.ended || Date.now()) - p.joined)
              : 0)) /
            600,
        )/100,
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob([rows.map((r) => r.map(quote).join(",")).join("\n")], {
        type: "text/csv",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "attendance.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  async function report(attendanceOnly = false) {
    await document.fonts.load('35px "Noto Sans Tamil"', "தமிழ்");
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();
    let y = 36;
    const header = () => {
      doc.setFillColor(245, 185, 66);
      doc.rect(0, 0, 210, 5, "F");
      doc.setFontSize(19);
      doc.setTextColor(40, 40, 40);
      doc.text(
        "HiveMeet | " + (attendanceOnly ? "Attendance" : "Meeting transcript"),
        15,
        17,
      );
      doc.setFontSize(10);
      doc.text(
        new Date(state.started).toLocaleDateString("en-GB") +
          " | " +
          state.mode +
          " | " +
          state.code,
        15,
        25,
      );
    };
    header();
    try {
      const blob = await (await fetch(logo)).blob();
      const stamp = await createImageBitmap(blob, {
        resizeWidth: 160,
        resizeHeight: 160,
        resizeQuality: "high",
      });
      const mark = document.createElement("canvas");
      mark.width = mark.height = 160;
      mark.getContext("2d").drawImage(stamp, 0, 0);
      stamp.close();
      doc.addImage(
        mark.toDataURL("image/png"),
        "PNG",
        180,
        8,
        16,
        16,
        undefined,
        "FAST",
      );
    } catch {}
    const line = (text) => {
      doc.setFontSize(10);
      for (const row of String(text).split("\n")) {
        if (/[^\x00-\xff]/.test(row)) {
          const canvas = document.createElement("canvas");
          canvas.width = 1800;
          canvas.height = 65;
          const ctx = canvas.getContext("2d");
          ctx.font = '35px Arial, "Noto Sans Tamil", Latha, sans-serif';
          const draw = (value) => {
            if (y > 276) {
              doc.addPage();
              header();
              y = 36;
            }
            ctx.fillStyle = "white";
            ctx.fillRect(0, 0, 1800, 65);
            ctx.fillStyle = "#25251f";
            ctx.fillText(value, 0, 45, 1798);
            doc.addImage(
              canvas.toDataURL("image/png"),
              "PNG",
              15,
              y - 4,
              180,
              6.5,
              undefined,
              "FAST",
            );
            y += 7;
          };
          let pending = "";
          for (const { segment } of new Intl.Segmenter(undefined, {
            granularity: "word",
          }).segment(row)) {
            if (ctx.measureText(pending + segment).width > 1798 && pending) {
              draw(pending);
              pending = "";
            }
            pending += segment;
          }
          if (pending) draw(pending);
          continue;
        }
        for (const l of doc.splitTextToSize(row, 180)) {
          if (y > 278) {
            doc.addPage();
            header();
            y = 36;
          }
          doc.text(l, 15, y);
          y += 5;
        }
      }
    };
    const heading = (t) => {
      if (y > 260) {
        doc.addPage();
        header();
        y = 36;
      }
      y += 4;
      doc.setFillColor(255, 243, 214);
      doc.rect(15, y - 4, 180, 8, "F");
      doc.setFontSize(12);
      doc.text(t, 17, y + 1);
      y += 11;
    };
    line(state.title);
    if(attendanceOnly){
      heading("Attendance");
      for (const p of state.people) line(`${p.name} | Joined ${time(p.first)} | Left ${p.left ? time(p.left) : "Online"} | ${Math.round((p.duration + (p.online ? Math.max(0, (state.ended || Date.now()) - p.joined) : 0)) / 1000)} sec`);
    }else{
      heading("Participants");
      line(state.people.map(p=>p.name).join(", ")||"No participants recorded.");
      heading("Speaker-wise conversation");
      line(state.conversation||speakerTranscript(state));
      if(state.missedPassages)line("Some audio could not be transcribed. Review the source notes before sharing.");
    }
    doc.save(
      attendanceOnly ? "HiveMeet-attendance.pdf" : "HiveMeet-transcript.pdf",
    );
  }

  return <div className="downloads">
    <button onClick={()=>savePDF(false)}>Download meeting transcript</button>
    <button onClick={()=>savePDF(true)}>Download attendance PDF</button>
    <button onClick={csv}>Download attendance CSV</button>
    {state.ended&&<><button onClick={()=>downloadArchive(state)}>Save offline Nectra</button>
    <small>Reopen this HTML file after closing HiveMeet. Anyone with the file can read the meeting notes, decisions and tasks. Keep it private.</small></>}
    <small role="status">{status}</small>
  </div>
}
// Literal, case-insensitive transcript search; render highlighted text as React children.
function transcriptPattern(query) {
  return new RegExp("(" + query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "giu");
}
function questionCount(count) {
  return count === 1 ? "Asked once" : count === 2 ? "Asked twice" : "Asked " + count + " times";
}
function TranscriptSearch({transcript}) {
  const [draft,setDraft]=useState(""),[query,setQuery]=useState("");
  const pattern=query?transcriptPattern(query):null;
  const matches=pattern?transcript.filter(t=>t.name.search(pattern)!==-1||t.text.search(pattern)!==-1):[];
  const highlight=text=>pattern?text.split(pattern).map((part,i)=>i%2?<mark key={i}>{part}</mark>:part):text;
  return <div className="transcript-search">
    <h3>Search transcript</h3>
    <form onSubmit={e=>{e.preventDefault();setQuery(draft.trim())}}>
      <input type="search" aria-label="Search transcript" placeholder="Search by keyword or speaker" value={draft} onChange={e=>{setDraft(e.target.value);if(!e.target.value.trim())setQuery("")}}/>
      <button type="submit">Search</button>
    </form>
    {query&&<div className="transcript-results">
      <p role="status">{matches.length?matches.length+(matches.length===1?" matching entry":" matching entries"):"No matching transcript entries"} for “{query}”.</p>
      {matches.map((t,i)=><p key={i}><strong>{highlight(t.name)}:</strong> {highlight(t.text)}</p>)}
    </div>}
  </div>
}
function ArchivePage({ share }) {
  const [reports,setReports]=useState(null),[question,setQuestion]=useState(""),[reply,setReply]=useState("");
  useEffect(()=>{
    const key=localStorage.getItem("hiveOwnerKey");
    if(key)fetch(api+"/api/reports/"+encodeURIComponent(share),{headers:{Authorization:key}}).then(r=>r.ok?r.json():null).then(setReports).catch(()=>{});
  },[share]);
  async function ask(e,chosen=question){
    e?.preventDefault();
    setReply("Searching the meeting notes…");
    try{setReply((await post("/api/archive/"+encodeURIComponent(share)+"/ask",{question:chosen})).answer)}
    catch{setReply("Could not reach this archive. Check that HiveMeet is still running.")}
  }
  const [data, S] = useState(null),
    [error, E] = useState("");
  useEffect(() => {
    fetch(api + "/api/archive/" + encodeURIComponent(share))
      .then((r) => {
        if (!r.ok) throw Error("Archive unavailable");
        return r.json();
      })
      .then(S)
      .catch((e) => E(e.message));
  }, [share]);
  return (
    <main className="welcome archive">
      <img className="brand-logo" src={logo} alt="HiveMeet" />
      <h1>HiveMeet · Smart Link</h1>
      {error ||
        (!data ? (
          "Loading…"
        ) : (
          <section>
            <h2>{data.title}</h2>
            <p>
              {data.mode} · {new Date(data.started).toLocaleString()} ·{" "}
              {Math.ceil((data.ended - data.started) / 60000)} min
            </p>
            {reports&&<Reports state={reports}/>}
            <form className="archive-ask" onSubmit={ask}>
              <h3>Ask Nectra</h3>
              <p>{data.transcript.length?"Choose a question or search the saved conversation.":"No speech saved. Ask about recorded activity such as polls or tasks."}</p>
              <div className="guided-questions">{(data.guidedQuestions||[]).map(q=><button type="button" key={q} onClick={()=>{setQuestion(q);ask(null,q)}}>{q}</button>)}</div>
              <details className="advanced-search"><summary>Advanced search</summary>
              <input aria-label="Meeting question" placeholder="When is the report due?" value={question} maxLength={500} onChange={e=>setQuestion(e.target.value)}/>
              <button disabled={!question.trim()}>Ask Nectra</button>
              </details>
              <pre aria-live="polite">{reply}</pre>
            </form>
            <button onClick={() => window.print()}>Print / Save PDF</button>
            <a href="/">Dashboard</a>
            <details open>
              <summary>Speaker-wise transcript</summary>
              <pre>{data.conversation||speakerTranscript(data)}</pre>
            </details>
            {data.interview && (
              <details>
                <summary>Interview questions and replies</summary>
                <pre>{data.interview}</pre>
              </details>
            )}
            <TranscriptSearch key={share} transcript={data.transcript}/>
            <h3>Questions</h3>
            {data.questions.map((q, index) => (
              <div className="archive-question" key={index}>
                <p>{q.text}</p>
                <small>{questionCount(q.count)} · <span className={q.answered?"question-answered":"question-unanswered"}>{q.answered?"Answered":"Unanswered"}</span></small>
                {q.reply&&<p>Host: {q.reply}</p>}
              </div>
            ))}
            <FollowUp state={data}/>
            <h3>Tasks</h3>
            {data.tasks.map((t, index) => (
              <p key={index}>
                {t.done ? "✓" : "○"} {t.text}
              </p>
            ))}
            <h3>Polls</h3>
            {data.polls.map((t, index) => (
              <p key={index}>
                {t.text}:{" "}
                {t.options
                  .map(
                    (o) =>
                      o +
                      " (" +
                      Object.values(t.votes).filter((v) => v === o).length +
                      ")",
                  )
                  .join(", ")}
              </p>
            ))}
            <h3>Meeting notes</h3>
            {data.transcript
              .map((t, index) => (
                <p key={index}>
                  {t.name}: {t.text}
                </p>
              ))}
          </section>
        ))}
    </main>
  );
}
export default function App() {
  const share = new URLSearchParams(location.search).get("archive");
  return share ? <ArchivePage share={share} /> : <Home />;
}
function HistorySearch({available}) {
  const [question,setQuestion]=useState(""),[reply,setReply]=useState(""),[busy,setBusy]=useState(false);
  async function ask(e){
    e.preventDefault();if(busy||!question.trim())return;
    setBusy(true);setReply("");
    try{
      const r=await fetch(api+"/api/owner-history/ask",{method:"POST",headers:{"Content-Type":"application/json",Authorization:ownerKey()},body:JSON.stringify({question:question.trim()})});
      if(!r.ok)throw Error("History search unavailable. Reload meeting history.");
      setReply((await r.json()).answer);
    }catch(e){setReply(e.message)}finally{setBusy(false)}
  }
  return <form className="archive-ask history-search" onSubmit={ask}>
    <h3>Ask across meetings</h3><p>Search saved notes from completed meetings you hosted.</p>
    <input aria-label="Question across meetings" value={question} maxLength={500} placeholder="Search earlier meetings" onChange={e=>setQuestion(e.target.value)}/>
    <button disabled={!available||busy||!question.trim()}>Ask across meetings</button>
    <pre aria-live="polite">{busy?"Searching…":reply}</pre>
  </form>;
}
function Home() {
  const guestDemo = new URLSearchParams(location.search).get("practice")==="guest";
  const [name, N] = useState(guestDemo ? "Demo guest" : localStorage.getItem("name") || ""),
    [email, E] = useState(guestDemo ? "guest@example.org" : localStorage.getItem("email") || ""),
    [code, C] = useState(
      new URLSearchParams(location.search).get("join") || "",
    ),
    [title, T] = useState("Project discussion"),
    [mode, M] = useState("Team"),
    [session, S] = useState(null),
    [error, X] = useState(""),
    [page, P] = useState(
      code ? "profile" : name && email ? "dashboard" : "landing",
    ),
    [history, SH] = useState([]);
  const [status, setStatus] = useState(null);
  useEffect(() => {
    fetch(api + "/api/status")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(false));
  }, []);
  async function demo() {
    try {
      const name="Demo host", email="host@example.org";
      const room=await post("/api/live",{name,email,title:"Sample classroom",mode:"Classroom",ownerKey:ownerKey()});
      S({...room,name,email,ownerKey:ownerKey(),member:crypto.randomUUID(),secret:crypto.randomUUID(),demo:true});
    } catch { X("Could not start the demo. Keep the server window open and retry."); }
  }
  async function start(create) {
    try {
      X("");
      if (create && !title.trim()) throw Error("Enter a meeting title");
      if (!name.trim() || !/^\S+@\S+\.\S+$/.test(email))
        throw Error("Enter name and valid email");
      if (!create && !code.trim()) throw Error("Enter a meeting code");
      if (!guestDemo) localStorage.setItem("name", name);
      if (!guestDemo) localStorage.setItem("email", email);
      const d = create
        ? await post("/api/live", {
            name,
            email,
            title,
            mode,
            ownerKey: ownerKey(),
          })
        : {
            code: code.trim().split("join=").pop().split("&")[0].toLowerCase(),
            ownerKey: ownerKey(),
          };
      const key = "room:" + d.code;
      const saved = JSON.parse(sessionStorage.getItem(key) || "null");
      const credentials =
        !create && saved?.email === email
          ? saved
          : {
              email,
              token: d.token,
              member: crypto.randomUUID(),
              secret: crypto.randomUUID(),
            };
      sessionStorage.setItem(key, JSON.stringify(credentials));
      S({ ...d, ...credentials, name, email, guestDemo, ownerKey: guestDemo ? crypto.randomUUID() : ownerKey() });
    } catch (e) {
      X(e.message);
    }
  }
  async function historyLoad() {
    P("history");
    try {
      const r = await fetch(api + "/api/owner-history", {
        headers: { Authorization: ownerKey() },
      });
      if (!r.ok) throw Error("History unavailable");
      SH(await r.json());
    } catch (e) {
      X(e.message);
    }
  }
  if (session)
    return (
      <Room
        session={session}
        exit={() => {
          window.history.replaceState({}, "", "/");
          C("");
          S(null);
          P("dashboard");
        }}
      />
    );
  if (page === "landing")
    return (
      <main className="front">
        <nav>
          <div className="brand">
            <img src={logo} alt="" />
            HiveMeet
          </div>
          <button onClick={() => P("profile")}>Set up profile</button>
        </nav>
        <section>
          <div>
            <p className="eyebrow">CLASSROOMS &amp; PROJECT TEAMS</p>
            <h1>
              What did we
              <br />
              agree on?
            </h1>
            <p>
              Run a meeting, follow the discussion in your language and check
              decisions against the speaker’s exact words.
            </p>
            <button onClick={() => P("profile")}>Get Started</button>
            <p className="auto-disclosure">Unmuted speech becomes shared notes. English uses local processing when available. Browser fallback and other languages may process audio online. Mute to pause.</p>
            <button className="guided" onClick={demo}>Try classroom demo</button><small style={{display:"block",marginTop:10}}>Two sample notes. Media uses the local relay in this demo.</small>
            {error && <p role="alert">{error}</p>}
          </div>
          <div className="example">
            <img src={logo} alt="" />
            <small>NECTRA / EXAMPLE</small>
            <h2>When is the report due?</h2>
            <p>By Thursday. Friday is the launch.</p>
            <blockquote>
              “I will send the final report by Thursday.”
              <br />
              <small>Mira · 10:31:56 AM</small>
            </blockquote>
          </div>
        </section>
        <footer id="tour">
          <div>
            <b>HiveAlert</b>
            <p>Hear who leaves while you present.</p>
          </div>
          <div>
            <b>Meeting agenda</b>
            <p>Time each topic and confirm decisions together.</p>
          </div>
          <div>
            <b>Nectra</b>
            <p>Check a decision and assign the next task.</p>
          </div>
        </footer>
      </main>
    );
  if (page === "profile")
    return (
      <main className="profile-screen">
        <section>
          <img className="brand-logo" src={logo} alt="HiveMeet" />
          <h1>Welcome to HiveMeet</h1>
          <p>Set up your meeting profile</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!guestDemo) localStorage.setItem("name", name);
              if (!guestDemo) localStorage.setItem("email", email);
              if (code && location.search.includes("join=")) start(false);
              else P("dashboard");
            }}
          >
            <input
              required
              placeholder="Your name"
              value={name}
              onChange={(e) => N(e.target.value)}
            />
            <input
              required
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => E(e.target.value)}
            />
            {code&&<p className="auto-disclosure">Unmuted speech becomes shared notes. English uses local processing when available. Browser fallback and other languages may process audio online. Mute to pause.</p>}
            {guestDemo && <p>Practice guest with local media relay. Microphone starts muted.</p>}<button>Continue</button>
          </form>
          <small>Demo profile — no password authentication</small>
          <p role="alert">{error}</p>
        </section>
      </main>
    );
  return (
    <main className="dashboard-shell">
      <aside className="dash-nav">
        <div className="brand">
          <img src={logo} alt="HiveMeet" /> HiveMeet
        </div>
        {[
          ["dashboard", "Home"],
          ["create", "Start meeting"],
          ["join", "Join meeting"],
          ["history", "Meeting history"],
          ["profile", "Profile"],
        ].map(([id, label]) => (
          <button
            key={id}
            className={page === id ? "selected" : ""}
            onClick={() => (id === "history" ? historyLoad() : P(id))}
          >
            {label}
          </button>
        ))}
        <button
          onClick={() => {
            if (
              !window.confirm(
                "Signing out clears access to your meeting history on this browser. Save important Smart Links first. Continue?",
              )
            )
              return;
            localStorage.removeItem("hiveOwnerKey");
            Object.keys(sessionStorage)
              .filter((k) => k.startsWith("room:"))
              .forEach((k) => sessionStorage.removeItem(k));
            SH([]);
            localStorage.removeItem("name");
            localStorage.removeItem("email");
            N("");
            E("");
            P("landing");
          }}
        >
          Sign out
        </button>
      </aside>
      <section className="dash-main">
        <h2>Welcome, {name}</h2>{hostedDemo&&<p className="hosted-notice">Hosted demonstration · Use test names and non-sensitive notes. Browser speech may use an external recognition service; meeting records are temporary. Download reports before closing.</p>}
        <p>
          {status === null
            ? "Checking services…"
            : status === false
              ? "Server unavailable"
              : (status.ai ? "OpenRouter configured" : "Local meeting tools") +
                " · " +
                (status.persistent
                  ? "MongoDB connected"
                  : "Temporary history — cleared on server restart")}
        </p>
        {page === "dashboard" && (
          <>
            <div className="dash-hero">
              <p className="eyebrow">YOUR MEETING SPACE</p>
              <h1>Ready to meet?</h1>
              <p>Start a room or join with a meeting code.</p>
              <button
                onClick={() => {
                  T("Project discussion");
                  M("Team");
                  P("create");
                }}
              >
                Start Instant Meeting
              </button>
              <button onClick={() => P("join")}>Join a meeting</button>
              <img src={logo} alt="" />
            </div>
            <div className="dash-cards">
              {[
                [
                  "Classroom",
                  "Group questions and check understanding.",
                  "Class review",
                ],
                [
                  "Team",
                  "Turn a project discussion into assigned tasks.",
                  "Project discussion",
                ],
                [
                  "Interview",
                  "Review questions alongside the replies.",
                  "Interview",
                ],
                [
                  "Meeting history",
                  "Revisit notes, decisions and reports.",
                  "",
                ],
              ].map(([t, d, title]) => (
                <article key={t}>
                  <h2>{t}</h2>
                  <p>{d}</p>
                  <button
                    onClick={() => {
                      if (!title) return historyLoad();
                      T(title);
                      M(t);
                      P("create");
                    }}
                  >
                    {title ? "Set up " + t.toLowerCase() : "View history"} →
                  </button>
                </article>
              ))}
            </div>
          </>
        )}
        {page === "create" && (
          <section className="dash-form">
            <h2>Create meeting</h2>
            <label>
              Meeting title
              <input
                maxLength={120}
                value={title}
                onChange={(e) => T(e.target.value)}
              />
            </label>
            <label>
              Meeting mode
              <select value={mode} onChange={(e) => M(e.target.value)}>
                {["Team", "Classroom", "Interview"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <p className="auto-disclosure">Unmuted speech becomes shared notes. English uses local processing when available. Browser fallback and other languages may process audio online. Mute to pause.</p>
            <button onClick={() => start(true)}>Create meeting</button>
          </section>
        )}
        {page === "join" && (
          <section className="dash-form">
            <h2>Join meeting</h2>
            <input
              placeholder="Meeting code or invite URL"
              value={code}
              onChange={(e) => C(e.target.value)}
            />
            <p className="auto-disclosure">Unmuted speech becomes shared notes. English uses local processing when available. Browser fallback and other languages may process audio online. Mute to pause.</p>
            <button onClick={() => start(false)}>Join meeting</button>
          </section>
        )}
        {page === "history" && (
          <section className="dash-form">
            <h2>Meeting history</h2>
            <button onClick={historyLoad}>Load meeting history</button>
            <HistorySearch available={history.length>0}/>
            {history.length ? (
              history.map((h) => (
                <article key={h.code}>
                  <b>{h.title}</b> · {h.mode} ·{" "}
                  {new Date(h.ended).toLocaleString()}{" "}
                  <a href={"/?archive=" + h.share}>Open archive</a>
                </article>
              ))
            ) : (
              <p>No completed meetings found.</p>
            )}
          </section>
        )}
        <p role="alert">{error}</p>
      </section>
    </main>
  );
}
function Clock({ start, end }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (end) return;
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [end]);
  const sec = Math.max(0, Math.floor(((end || now) - start) / 1000));
  return (
    <time title="Meeting duration">
      {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, "0")}
    </time>
  );
}
function MicLevel({stream,enabled}){
  const meter=useRef(null);
  const [signal,setSignal]=useState("Checking mic");
  useEffect(()=>{
    const mic=stream?.getAudioTracks()[0];
    if(!mic||!enabled)return;
    let ctx,interval;
    try{
      ctx=new AudioContext();
      const analyzer=ctx.createAnalyser();
      ctx.createMediaStreamSource(new MediaStream([mic])).connect(analyzer);
      const values=new Float32Array(analyzer.fftSize);
      let last=0;
      interval=setInterval(()=>{
        analyzer.getFloatTimeDomainData(values);
        const peak=values.reduce((m,n)=>Math.max(m,Math.abs(n)),0);
        if(meter.current)meter.current.value=Math.min(1,peak*4);
        if(peak>.007)last=Date.now();
        setSignal(mic.readyState==="ended"?"Mic disconnected":ctx.state!=="running"?"Click to activate mic meter":Date.now()-last<900?"Mic active":"Mic quiet");
      },120)
    }catch{setSignal("Meter unavailable")}
    const wake=()=>{if(ctx?.state==="suspended")ctx.resume().catch(()=>{})};
    window.addEventListener("pointerdown",wake);
    return ()=>{window.removeEventListener("pointerdown",wake);clearInterval(interval);ctx?.close().catch(()=>{})}
  },[stream,enabled]);
  const active=stream?.getAudioTracks().length>0;
  return <span className="meter">{!active?"Mic unavailable":enabled?signal:"Mic muted"} <meter key={String(enabled)} ref={meter} aria-label="Microphone level" min="0" max="1" defaultValue={0}/></span>
}
function TopicTimer({topic}){
  const [now,tick]=useState(Date.now);
  useEffect(()=>{if(!topic.start)return; tick(Date.now());const timer=setInterval(()=>tick(Date.now()),500);return()=>clearInterval(timer)},[topic.start]);
  const left=topic.minutes*60000-topic.spent-(topic.start?Math.max(0,now-topic.start):0);
  return <span className={left<=0?"late":"topic-clock"}>{elapsed(Math.abs(left))} {left<=0?"over":"left"}</span>
}
function Agenda({state,host,emit}){
  const [title,change]=useState(""),[minutes,plan]=useState("5");
  const valid=title.trim()&&Number.isInteger(+minutes)&&+minutes>=1&&+minutes<=180;
  return <div className="plan">
    <p>{state.agenda.filter(t=>t.done).length} of {state.agenda.length} topics complete · {state.agenda.reduce((n,t)=>n+t.minutes,0)} min planned</p>
    {host&&<form onSubmit={e=>{e.preventDefault();if(valid){emit("topic",title,{due:+minutes});change("")}}}>
      <label>Topic<input placeholder="What needs discussion?" value={title} maxLength={120} onChange={e=>change(e.target.value)}/></label>
      <label>Minutes<input type="number" min="1" max="180" value={minutes} onChange={e=>plan(e.target.value)}/></label>
      <button disabled={!valid||state.agenda.length>=30}>Add topic</button>
    </form>}
    {!state.agenda.length&&<p>{host?"Add a topic and start its timer. Everyone sees the current topic above the video.":"The host can add topics here."}</p>}
    {state.agenda.map((t,i)=><article key={t.id}>
      <b>{i+1}. {t.text}</b><p>{t.done?"Finished · "+elapsed(t.spent):<TopicTimer topic={t}/>}</p>
      {host&&<>{!t.done&&<button onClick={()=>emit(t.start?"pauseTopic":"startTopic","",{id:t.id})}>{t.start?"Pause":t.spent?"Resume":"Start"}</button>}
      <button onClick={()=>emit(t.done?"reopenTopic":"finishTopic","",{id:t.id})}>{t.done?"Reopen":"Finish topic"}</button>
      <button onClick={()=>{if(confirm("Remove this topic?"))emit("removeTopic","",{id:t.id})}}>Remove</button></>}
    </article>)}
    <h3>Confirmed decisions</h3>
    {!state.decisions.length&&<p>In Nectra → Review notes, the host can confirm a statement as a decision. Its speaker and time stay attached.</p>}
    {state.decisions.map(d=><article key={d.id}><small>{d.name} · {time(d.time)}</small><p>{d.text}</p>{host&&<button onClick={()=>emit("undoDecision","",{id:d.id})}>Undo confirmation</button>}</article>)}
  </div>
}
function FollowUp({state}){
  const tasks=state.tasks.filter(t=>!t.done),questions=state.questions.filter(q=>!q.answered);
  const [status,show]=useState("");
  const report=[state.title,"","Confirmed decisions",...(state.decisions||[]).map(d=>d.text+" — "+d.name+" · "+time(d.time)),"","Open tasks",...tasks.map(t=>t.text+" · "+t.owner+(t.due?" · due "+t.due:"")),"","Unanswered questions",...questions.map(q=>q.text),"","Unfinished topics",...(state.agenda||[]).filter(t=>!t.done).map(t=>t.text)].join("\n");
  if(!(state.decisions||[]).length&&!tasks.length&&!questions.length&&!(state.agenda||[]).some(t=>!t.done))return null;
  return <div className="followup"><h3>Meeting follow-up</h3>
    <p>{state.decisions?.length||0} confirmed decisions · {tasks.length} open tasks · {questions.length} unanswered questions</p>
    <details><summary>Review follow-up notes</summary><pre>{report}</pre></details>
    <button onClick={async()=>{try{await navigator.clipboard.writeText(report);show("Copied")}catch{show("Expand the notes to copy them manually.")}}}>Copy follow-up</button>
    <button onClick={()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([report],{type:"text/plain;charset=utf-8"}));a.download="HiveMeet-follow-up.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}}>Download follow-up</button> <small role="status">{status}</small>
  </div>
}
function Room({ session, exit }) {
  const [citations,setCitations]=useState([]);
  const [selectedLine,highlight]=useState("");
  const [aiPanel,setAiPanel]=useState("Nectra");
  function openSource(id){
    drafts.current[tab]=input;
    I(drafts.current.Transcript||"");setFilter("");highlight(id);B("Transcript");
    requestAnimationFrame(()=>document.getElementById("line-"+id)?.scrollIntoView({block:"center"}));
  }
  const [alertStatus,setAlertStatus]=useState("");
  const currentAlert=useRef(null);
  const viewSettings=useRef({mirror:true,sharing:false});
  function announce(text){
    const synth=window.speechSynthesis;
    const failed=()=>setAlertStatus("Voice unavailable. Check your tab sound and system voices, then test again.");
    if(!synth||!window.SpeechSynthesisUtterance)return failed();
    try{
      const u=new SpeechSynthesisUtterance(text);
      const voices=synth.getVoices().filter(v=>v.lang.toLowerCase().startsWith("en"));
      const voice=voices.find(v=>v.localService)||voices[0];
      if(voice)u.voice=voice;
      u.lang=voice?.lang||"en-US";
      u.volume=1;
      currentAlert.current=u;
      setAlertStatus("Waiting for alert audio…");
      const timer=setTimeout(()=>{if(currentAlert.current===u)setAlertStatus("No playback confirmed. Click Test voice alert to enable audio.")},4500);
      u.onstart=()=>{clearTimeout(timer);setAlertStatus("Playing voice alert")};
      u.onend=()=>{clearTimeout(timer);if(currentAlert.current===u)setAlertStatus("Voice alert finished")};
      u.onerror=()=>{clearTimeout(timer);if(currentAlert.current===u&&alerts.current)failed()};
      if(synth.paused)synth.resume();
      synth.speak(u);
    }catch{failed()}
  }

  const [saved, save] = useState([]);
  const [leaveChoice,chooseLeave]=useState(false);
  const [typed,setTyped]=useState("");
  const [finishing,setFinishing]=useState(false);
  const [localError,setLocalError]=useState(false);
  function endMeeting(){
    if(finishing||!window.confirm("End for everyone? HiveMeet will finish processing speech before opening the reports."))return;
    setFinishing(true);stopNotes("Finishing the last passage…");
    socket.current.timeout(180000).emit("finish-notes",error=>{
      if(error){setFinishing(false);X("Notes are still pending. Check the connection and retry ending the meeting.");return}
      emit("end");
    });
  }
  const drafts = useRef({});

  const [connection, setConnection] = useState("Joining"),
    [filter, setFilter] = useState(""),
    [notice, setNotice] = useState("");
  async function copy(key) {
    const link =
      location.origin +
      "/?" +
      key +
      "=" +
      (key === "join" ? session.code : state.share);
    try {
      await navigator.clipboard.writeText(link);
      setNotice("Link copied");
    } catch {
      window.prompt("Copy this link", link);
    }
  }
  const [state, U] = useState(null),
    [host, H] = useState(false),
    [error, X] = useState(""),
    [local, L] = useState(null),
    [remote, R] = useState({}),
    [tab, B] = useState("Nectra"),
    [input, I] = useState(""),
    [answer, A] = useState(""),
    [busy, Q] = useState(false),
    [alertOn, F] = useState(true),
    [mic, J] = useState(true),
    [cam, K] = useState(true),
    [source, Y] = useState("en-IN"),
    [listening, V] = useState(false),
    [ended, Z] = useState(false),
    [history, SH] = useState([]),
    [taskOwner, TO] = useState(""),
    [taskDue, TD] = useState(""),
    [pollOptions, PO] = useState(["", ""]),

    [sharing, SS] = useState(false),
    [suggested, ST] = useState([]),
    [mirror, SM] = useState(true),
    [speechStatus, RS] = useState("Off");
  const socket = useRef(),
    peers = useRef({}),
    media = useRef(),
    recognition = useRef(),
    alerts = useRef("all"),
    screen = useRef(),
    speechWanted = useRef(false),

    micRef = useRef(true);
  useEffect(()=>{
    viewSettings.current={sharing,mirror};
    if(socket.current?.connected)socket.current.emit("camera-view",viewSettings.current);
  },[sharing,mirror]);
  const [relay, setRelay] = useState(!!(session.demo || session.guestDemo));
  const [relayed, setRelayed] = useState({});
  const [autoRelay,setAutoRelay]=useState(false);
  const relayDisabled=useRef(false);
  const loopback=["localhost","127.0.0.1"].includes(location.hostname);
  useEffect(()=>{
    if(!loopback||relay||ended||connection!=="Live"||!state?.people.some(p=>p.online&&p.id!==session.member))return;
    const check=setInterval(()=>{
      if(relayDisabled.current)return;
      const stalled=Object.values(peers.current).some(pc=>pc.connectionState!=="connected"&&pc.connectionState!=="closed"&&Date.now()-pc.waitSince>=5500);
      if(stalled){setAutoRelay(true);setRelay(true)}
    },750);
    return ()=>clearInterval(check);
  },[relay,ended,connection,loopback,state?.people.filter(p=>p.online).length]);

  useEffect(() => {
    if (relay && !ended && local && socket.current)
      return localRelay(socket.current, media, screen, setRelayed);
  }, [relay, ended, !!local]);
  const emit = (type, text = "", extra = {}) =>
    socket.current?.connected &&
    socket.current.emit("event", { type, text, ...extra });
  useEffect(() => {
    let disposed = false;
    const s = io(api || location.origin, { autoConnect: false });
    socket.current = s;
    function peer(id) {
      if (peers.current[id]) return peers.current[id];
      const pc = new RTCPeerConnection({
        iceServers: ["localhost", "127.0.0.1"].includes(location.hostname)
          ? []
          : [{ urls: "stun:stun.l.google.com:19302" }],
      });
      peers.current[id] = pc;
      pc.waitSince=Date.now();
      pc.onconnectionstatechange=()=>{if(pc.connectionState==="disconnected")pc.waitSince=Date.now()};
      for (const kind of ["audio", "video"]) {
        const track =
          (kind === "video" && screen.current?.getVideoTracks()[0]) ||
          media.current?.getTracks().find((t) => t.kind === kind);
        if (track) pc.addTrack(track, media.current);
        else
          pc.addTransceiver(kind, {
            direction: kind === "video" ? "sendrecv" : "recvonly",
            streams: [media.current].filter(Boolean),
          });
      }
      pc.onicecandidate = (e) => {
        if (e.candidate)
          s.emit("signal", { to: id, data: { candidate: e.candidate } });
      };
      pc.ontrack = (e) => {
        const stream = pc.incoming ||= new MediaStream();
        if(!stream.getTrackById(e.track.id))stream.addTrack(e.track);
        R((old) => ({ ...old, [id]: stream }));
      };
      return pc;
    }
    const pending = {};
    s.on("signal", async ({ from, data }) => {
      try {
        const pc = peer(from);
        if (data.description) {
          await pc.setRemoteDescription(data.description);
          for (const c of pending[from] || []) await pc.addIceCandidate(c);
          pending[from] = [];
          if (data.description.type === "offer") {
            await pc.setLocalDescription(await pc.createAnswer());
            s.emit("signal", {
              to: from,
              data: { description: pc.localDescription },
            });
          }
        } else if (data.candidate) {
          if (pc.remoteDescription) await pc.addIceCandidate(data.candidate);
          else (pending[from] ??= []).push(data.candidate);
        }
      } catch (e) {
        X(e.message);
      }
    });
    s.on("peer-left", (id) => {
      peers.current[id]?.close();
      delete peers.current[id];
      R((old) => {
        const n = { ...old };
        delete n[id];
        return n;
      });
    });
    s.on("state", U);
    s.on("disconnect", () => {
      stopNotes("Waiting to reconnect.");
      setConnection("Reconnecting");
      Object.values(peers.current).forEach((pc) => pc.close());
      peers.current = {};
      R({});
    });
    const finish = () => {
      stopBackup();Z(true);
      window.speechSynthesis?.cancel();
      V(false);

      RS("Meeting ended");
      speechWanted.current = false;
      recognition.current?.stop();
      media.current?.getTracks().forEach((t) => t.stop());
      screen.current?.getTracks().forEach((t) => t.stop());
      Object.values(peers.current).forEach((p) => p.close());
      R({});
      L(null);
    };
    s.on("finish-notes",ack=>{setFinishing(true);stopNotes("Meeting ending");ack()});
    s.on("ended", finish);
    s.on("state", (d) => {
      if (d.ended) finish();
    });
    s.on("notice", (n) => {
      if (
        alerts.current &&

        n.member !== session.member &&
        (alerts.current === true ||
          alerts.current === "all" ||
          alerts.current === (n.type === "left" ? "left" : "joined"))
      ) {
        setNotice(n.name + " has " + n.type + " the meeting.");
        announce(n.name+" has "+n.type+" the meeting.");
      }
    });
    s.on("connect", () =>
      s.emit("enter", session, async (d) => {
        if (d.error) {
          X(d.error);
          finish();
          setConnection("Unable to join");
          return;
        }
        setConnection("Live");
        X((old) => (old.includes("Microphone") ? old : ""));
        H(d.host);
        s.emit("camera-view",viewSettings.current);
        U(d.state);
        if (session.demo && d.host && !d.state.transcript.length) {
          emit("transcript","We agreed to launch the project on Friday.",{language:"en-IN"});
          emit("transcript","I will send the final report by Thursday.",{language:"en-IN"});
        }
        for (const id of d.peers) {
          const pc = peer(id);
          await pc.setLocalDescription(await pc.createOffer());
          s.emit("signal", {
            to: id,
            data: { description: pc.localDescription },
          });
        }
      }),
    );
    s.on("connect_error", (e) => X(e.message));
    (async () => {
      try {
        const tracks = [];
        for (const kind of ["audio", "video"]) {
          try {
            const part = await navigator.mediaDevices.getUserMedia({
              [kind]:
                kind === "video"
                  ? {
                      width: { ideal: 1280 },
                      height: { ideal: 720 },
                      frameRate: { ideal: 30, max: 30 },
                    }
                  : {
                      channelCount: {ideal:1}, sampleRate:{ideal:48000},
                      echoCancellation: true,
                      noiseSuppression: true,
                      autoGainControl: true,
                    },
            });
            tracks.push(...part.getTracks());
          } catch {
            if (kind === "audio") {
              J(false);
              micRef.current = false;
            } else K(false);
          }
        }
        const m = new MediaStream(tracks);
        if (session.guestDemo) {
          m.getAudioTracks().forEach(t=>t.enabled=false);
          J(false);
          micRef.current=false;
        }
        if (!tracks.some((t) => t.kind === "audio"))
          X(
            "Microphone unavailable. Check browser permissions and device access.",
          );
        if (disposed) {
          m.getTracks().forEach((t) => t.stop());
          return;
        }
        media.current = m;
        L(m);
      } catch {
        X("Camera or microphone unavailable; joining without media.");
      }
      if (!disposed) s.connect();
    })();
    return () => {
      disposed = true;
      window.speechSynthesis?.cancel();
      s.disconnect();
      speechWanted.current = false;
      recognition.current?.stop();
      media.current?.getTracks().forEach((t) => t.stop());
      screen.current?.getTracks().forEach((t) => t.stop());
      Object.values(peers.current).forEach((p) => p.close());
      peers.current = {};
    };
  }, [session]);
  async function loadHistory() {
    try {
      const r = await fetch(api + "/api/history/" + session.code, {
        headers: { Authorization: session.token },
      });
      if (!r.ok) throw Error("History unavailable");
      SH(await r.json());
    } catch (e) {
      X(e.message);
    }
  }
  async function ai(kind, text = input) {
    setAiPanel(kind==="poll"?"Polls":kind==="tasks"?"Tasks":"Nectra");
    setCitations([]);ST([]);
    if(kind==="ask"&&!text.trim()){A("Enter a question or keyword to search the meeting notes.");return}
    Q(true);
    A("");
    try {
      const d = await post("/api/intelligence", {
        code: session.code,
        member: session.member,
        secret: session.secret,
        kind,
        text,
      });
      if(d.sources)setCitations(d.sources);
      if (kind === "poll" && d.answer.startsWith("No notes")) {
        A(d.answer);
        return;
      }
      if (kind === "poll") {
        const poll = JSON.parse(d.answer);
        B("Polls");
        I(poll.question);
        PO(poll.options);
        A("");
        return;
      }
      A(
        kind === "tasks"
          ? "Review suggested tasks before adding them."
          : (d.local ? "Local meeting intelligence · Check the original notes.\n" : "") + d.answer,
      );
      if (kind === "tasks" && d.answer.startsWith("No notes")) {
        ST([]);
        A(d.answer);
        return;
      }
      if (kind === "tasks") {
        const tasks = JSON.parse(
          d.answer.replace(/^```(?:json)?\s*|\s*```$/g, ""),
        );
        if (!Array.isArray(tasks)) throw Error("No actions identified");
        if (Array.isArray(tasks))
          ST((d.suggestions||tasks.filter(t=>typeof t==="string").map(text=>({text}))).map(t=>({...t,owner:t.owner||"",due:""})).filter(t=>!t.id||!state.tasks.some(x=>x.origin===t.id)));
        if(!tasks.length)A("No clear commitments found. Add a task manually in Tasks.");
        else if(d.suggestions?.every(t=>state.tasks.some(x=>x.origin===t.id)))A("These action items are already in Tasks.");
      }

    } catch (e) {

      A(e.message);
    } finally {
      Q(false);
    }
  }
  // Only the local mic is included. Clips never go through the meeting socket.
  const [clips,setClips]=useState([]),[recording,setRecording]=useState(false);
  const recorder=useRef(null),urls=useRef(new Set());
  useEffect(()=>()=>{urls.current.alive=false;stopBackup();for(const url of urls.current)URL.revokeObjectURL(url);urls.current.clear()},[]);
  function stopBackup(){
    const x=recorder.current;
    recorder.current=null;
    if(x&&x.state!=="inactive")x.stop();
    setRecording(false);
  }
  function startBackup(track){
    if(!track?.enabled||recorder.current)return;
    try{
      const r=new MediaRecorder(new MediaStream([track]),{audioBitsPerSecond:48000});
      const parts=[],start=new Date().toLocaleTimeString(),pool=urls.current;
      r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
      r.onerror=()=>{stopBackup();X("Audio backup interrupted. Check your saved notes.")};
      r.onstop=()=>{
        if(recorder.current===r){recorder.current=null;setRecording(false)}
        if(!parts.length||!pool.alive)return;
        const file=new Blob(parts,{type:r.mimeType||parts[0].type});
        const url=URL.createObjectURL(file);pool.add(url);
        setClips(old=>[...old,{url,start,ext:file.type.includes("mp4")?"m4a":file.type.includes("ogg")?"ogg":"webm"}]);
      };
      pool.alive=true;r.start(1000);recorder.current=r;setRecording(true);
    }catch{X("Mic backup is unavailable in this browser. Check your saved notes.")}
  }
  function clipList(){
    return clips.length>0&&<details className="clips"><summary>Private mic backups ({clips.length})</summary>
      <small>Only in this tab. Download before leaving or reloading. Use Add note for any missed details before ending.</small>
      {clips.map(({url,start,ext},i)=><div key={url}><audio controls src={url}/><a download={"HiveMeet-mic-"+(i+1)+"."+ext} href={url}>Download · {start}</a>
        <button onClick={()=>{URL.revokeObjectURL(url);urls.current.delete(url);setClips(old=>old.filter(x=>x.url!==url))}}>Delete clip</button></div>)}
    </details>
  }
  function stopNotes(message="Off"){
    if(!micRef.current||message==="Off"||message==="Meeting ending"||message==="Waiting to reconnect.")stopBackup();
    const active=recognition.current;
    speechWanted.current=false;
    recognition.current=null;
    active?.saveDraft?.();
    try{active?.stop()}catch{}
    V(false);RS(message);
  }
  useEffect(()=>{
    if(connection!=="Live"||ended||finishing||!mic||!micRef.current)return;
    const track=media.current?.getAudioTracks()[0];
    if(!track?.enabled||track.readyState!=="live"){RS("Mic unavailable. Add a shared note.");return}
    const lost=()=>stopNotes("Mic disconnected. Check your input device.");
    track.addEventListener("ended",lost);
    speech();
    return ()=>{
      track.removeEventListener("ended",lost);
      if(speechWanted.current)stopNotes();
    };
  },[connection,ended,mic,source,finishing,state?.localSpeech]);
  function speech(){
    if(speechWanted.current)return;
    if(!socket.current?.connected)return RS("Wait for the meeting to reconnect.");
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    const track=media.current?.getAudioTracks()[0];
    if(state?.localSpeech&&["en-IN","en-US"].includes(source)&&track?.enabled){
      try{
        setLocalError(false);recognition.current=capturePassage(track,socket.current,source,RS,X);
        speechWanted.current=true;V(true);return;
      }catch{setLocalError(true);X("Local microphone capture failed. Trying browser speech.")}
    }
    if(!SR)return RS("Speech unavailable here. Use Chrome or add a note.");
    if(!micRef.current||!track?.enabled||track.readyState!=="live")return RS("Allow your microphone and unmute first.");
    speechWanted.current=true;V(true);X("");

    let empty=0,failures=0;
    function begin(){
      if(!speechWanted.current||!micRef.current||!track.enabled||track.readyState!=="live")return;
      let r;
      try{r=new SR()}catch{return stopNotes("Speech unavailable. Check permissions or add a shared note.")}
      recognition.current=r;
      const current=()=>recognition.current===r&&speechWanted.current;
      r.lang=source;r.continuous=true;r.interimResults=true;
      let draft="",timer,stall,heard=false,finished=false,committed=0;
      function save(text){
        if(!text.trim())return;
        heard=true;empty=0;failures=0;
        if(socket.current?.connected)emit("transcript",text.trim(),{language:source,voice:true});
        else X("Connection lost. The last note could not be saved.");
      }
      r.saveDraft=()=>{clearTimeout(timer);clearTimeout(stall);if(draft)save("[Unverified] "+draft);draft=""};
      function monitor(){
        clearTimeout(timer);clearTimeout(stall);
        stall=setTimeout(()=>{
          if(!current()||finished)return;
          RS("Restarting voice notes…");
          r.onend();
          try{r.abort()}catch{}
        },25000);
        timer=setTimeout(()=>{if(current()&&!finished)RS("No new words. Check your mic and language or add a note.")},12000);
      }
      RS("Starting…");monitor();
      r.onstart=()=>{if(current()&&!finished)RS("Listening")};
      r.onspeechstart=()=>{if(current()&&!finished){RS("Hearing speech");monitor()}};
      r.onresult=e=>{
        if(!current()||finished||!micRef.current)return;
        let pending="",finalized=false;
        for(let i=committed;i<e.results.length;i++){
          const result=e.results[i];
          if(!result.isFinal)pending+=result[0].transcript+" ";
          else if(result[0].transcript.trim()){save(result[0].transcript);committed=i+1;finalized=true}
        }
        if(pending.trim()||finalized)draft=pending.trim();
        RS(draft?"Recognising speech…":"Listening");monitor();
      };
      r.onerror=e=>{
        if(!current()||finished)return;
        if(e.error==="no-speech"){r.onend();return}
        if(e.error==="network"||e.error==="aborted"){
          finished=true;r.saveDraft();V(false);
          const wait=Math.min(15000,1000*2**Math.min(failures++,4));
          RS("Speech unavailable ("+e.error+"). Retrying automatically. Add a note if needed.");
          setTimeout(()=>{if(current()){V(true);begin()}},wait);
          return;
        }
        stopNotes("Stopped ("+e.error+"). Check permissions and internet or add a note.");
      };
      r.onend=()=>{
        clearTimeout(timer);
        if(!current()||finished)return;
        finished=true;r.saveDraft();
        if(!heard)empty++;
        RS(empty>=3?"No words detected. Checking again automatically…":"Resuming…");
        setTimeout(()=>{if(current())begin()},heard?70:Math.min(4000,empty*350));
      };
      try{r.start(track)}catch{
        try{r.start()}catch{stopNotes("Could not start. Check microphone access.")}
      }
    }
    begin();
  }
  async function share() {
    try {
      const m = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screen.current = m;
      SS(true);
      const track = m.getVideoTracks()[0];
      for (const p of Object.values(peers.current))
        await p
          .getTransceivers()
          .find((s) => s.receiver.track.kind === "video")
          ?.sender?.replaceTrack(track);
      L(m);
      track.onended = () => {
        SS(false);
        screen.current = null;
        for (const p of Object.values(peers.current))
          p.getTransceivers()
            .find((s) => s.receiver.track.kind === "video")
            ?.sender?.replaceTrack(media.current?.getVideoTracks()[0] || null);
        L(media.current);
      };
    } catch (e) {
      X(e.message);
    }
  }
  if (!state || connection === "Unable to join")
    return (
      <main className="welcome">
        <h2>{connection}</h2>
        <p role="alert">{error}</p>
        <button onClick={exit}>Back to dashboard</button>
      </main>
    );
  if(ended)return <main className="room recap">
    <section className="recap-card">
      <img width="54" src={logo} alt="HiveMeet"/>
      <h2>Meeting completed</h2>
      <p>{state.title} · {state.people.length} {state.people.length===1?"participant":"participants"} · {state.transcript.length} {state.transcript.length===1?"note":"notes"}</p>
      {!state.ended?<p>Finalising records…</p>:<>
        {host&&<><h3>Transcript & attendance</h3>
        <p>{state.transcript.length?"The transcript shows who said what, in conversation order.":"No spoken or typed notes saved. No transcript is available."}</p>
        <Reports state={state} session={session}/></>}
        {!!state.missedPassages&&<p role="alert">Some audio did not produce usable text. Check the notes before sharing.</p>}
        <details open className="brief"><summary>Speaker-wise transcript</summary><pre>{state.conversation||speakerTranscript(state)}</pre></details>
        {clipList()}
        <FollowUp state={state}/>
        <h3>Nectra · Meeting chatbot</h3>
        <p>Anyone with this link can read the meeting notes. In the local demo it works on this computer while the server is running. Save reports before closing PowerShell.</p>
        <div className="downloads"><a target="_blank" rel="noreferrer" href={"/?archive="+state.share}>Open Nectra chatbot ↗</a>
        <button onClick={()=>copy("archive")}>Copy chatbot link</button></div>
        <p role="status">{notice}</p>
        <button onClick={exit}>Return to dashboard</button>
      </>}
    </section></main>;
  const send = (type) => {
    if (input.trim()) {
      emit(type, input, type === "transcript" ? { language: source } : {});
      I("");
    }
  };
  return (
    <main className="room">
      <header>
        <strong>
          <img className="room-logo" src={logo} alt="HiveMeet" /> HiveMeet ·{" "}
          {state?.title || session.code}
        </strong>
        <span>
          {state?.mode} · {ended ? "Ended" : connection}{" "}
          {state?.started && <Clock start={state.started} end={state.ended} />}
        </span>

        <span role="status">{notice}</span>
        {!ended && <button onClick={() => copy("join")}>Copy invite</button>}
        <button onClick={()=>host?chooseLeave(true):(stopNotes(),exit())}>Leave</button>
      </header>
      {error && <p className="error">{error}</p>}
      {finishing&&<div className="walk" role="status"><b>Finishing the last passage…</b> Keep this tab open while HiveMeet prepares the minutes.</div>}
      {session.demo && !ended && <div className="walk">
        <b>Sample notes</b>
        <button disabled={busy} onClick={()=>{B("Nectra");ai("ask","report")}}>Find report evidence</button>
        <button disabled={busy} onClick={()=>{B("Nectra");ai("summary")}}>Review decisions</button>
        <button onClick={()=>window.open("/?join="+session.code+"&practice=guest","_blank","noopener")}>Open guest tab</button>
        <span>Guest starts muted. Local relay is on.</span>
      </div>}
      {leaveChoice&&<div className="leave-panel" role="dialog" aria-label="Leave meeting">
        <h3>Finish and download reports?</h3>
        <p>Leaving alone keeps the meeting open. End for everyone to get minutes, attendance and your chatbot link.</p>
        <button onClick={endMeeting}>End &amp; view reports</button><button onClick={()=>{stopNotes();exit()}}>Leave without ending</button><button onClick={()=>chooseLeave(false)}>Stay</button>
      </div>}
      <div className="layout">
        <section>
          {state.agenda.filter(t=>t.start).map(t=><div className="now-topic" key={t.id}><strong>Now discussing · {t.text}</strong><TopicTimer topic={t}/></div>)}
          <div className={"videos" + (sharing ? " presenting" : "")}>
            <Video
              stream={local}
              muted
              mirror={mirror && !sharing}
              off={(!cam && !sharing) || ended}
              name={session.name + " (you)"}
            />
            {Object.entries({ ...remote, ...relayed }).map(([id, s]) => (
              <Video
                key={id}
                stream={s}
                mirror={state.people.some(p=>p.socket===id && p.mirror && !p.sharing)}
                name={
                  state?.people.find((p) => p.socket === id)?.name ||
                  "Participant"
                }
              />
            ))}
          </div>
          {!ended && state?.people.some((p) => p.online && p.raised) && (
            <div role="status" className="queue">
              Hands raised{" "}
              {state.people
                .filter((p) => p.online && p.raised)
                .sort((a, b) => a.raised - b.raised)
                .map((p, i) => (
                  <span key={p.id}>
                    {" "}
                    {i + 1}. {p.name}{" "}
                    {host && (
                      <button onClick={() => emit("lower", "", { id: p.id })}>
                        Lower {p.name}’s hand
                      </button>
                    )}
                  </span>
                ))}
            </div>
          )}
          <div className="controls">
            {!ended &&
              (state?.people.find((p) => p.id === session.member)?.raised ? (
                <button className="active" onClick={() => emit("lower")}>
                  Lower hand
                </button>
              ) : (
                <button onClick={() => emit("raise")}>Raise hand</button>
              ))}
            <button
              disabled={ended || !media.current?.getAudioTracks().length}
              onClick={() => {
                media.current
                  ?.getAudioTracks()
                  .forEach((t) => (t.enabled = !mic));
                J(!mic);
                micRef.current = !mic;
                if(mic)stopNotes("Paused while muted.");
              }}
            >
              {mic ? "Mute" : "Unmute"}
            </button>
            <button
              disabled={ended || !media.current?.getVideoTracks().length}
              onClick={() => {
                media.current
                  ?.getVideoTracks()
                  .forEach((t) => (t.enabled = !cam));
                K(!cam);
              }}
            >
              {cam ? "Camera off" : "Camera on"}
            </button>
            <button
              disabled={ended}
              onClick={() =>
                sharing
                  ? screen.current?.getTracks().forEach((t) => {
                      t.stop();
                      t.onended?.();
                    })
                  : share()
              }
            >
              {sharing ? "Stop sharing" : "Share screen"}
            </button>
            {host && (
              <button
                className="danger"
                disabled={ended||finishing}
                onClick={endMeeting}
              >
                End for all
              </button>
            )}
          </div>
          <section className="capture">
            <div className="capture-row">
              <b className="auto-label">{state.localSpeech&&!localError&&source.startsWith("en-")?"Local Whisper · English":"Browser speech"}</b>
              <MicLevel stream={media.current} enabled={mic}/>
              <select aria-label="Spoken language" value={source} onChange={e=>Y(e.target.value)}>
                {Object.entries(LANGUAGES).map(([name,locale])=><option key={locale} value={locale}>{name==="English"?"English (India)":name}</option>)}
              </select>
            </div>
            <div role="status" className="note-status">
              <b>{!mic?"Paused while muted":speechStatus}</b>
              <small>{state.transcript.filter(t=>t.voice&&t.member===session.member).length} from your mic · {state.transcript.filter(t=>t.member===session.member).length} saved by you · {state.transcript.length} total</small>
            </div>
            {state.localSpeech&&!localError&&source.startsWith("en-")&&mic&&<small>Notes appear after a pause or about 21 seconds of continuous speech. Keep this tab open until the recap appears.</small>}
            {recording&&<strong>Private mic backup recording · Mute to finish the clip</strong>}
            {clipList()}
          </section>
          <div className="room-meta">Code: {session.code} · {state.people.filter(p=>p.online).length}/8 online</div>
          <details className="av"><summary>Audio &amp; video settings · HiveAlert</summary>
          <p>Unmuted speech is converted to shared notes. Browser recognition may use an online service. Muting pauses notes.</p>
          {!recording&&<div><button disabled={!mic} onClick={()=>startBackup(media.current?.getAudioTracks()[0])}>Record a private mic clip</button><small> Optional audio stays in this tab. Mute to finish. Get permission before recording.</small></div>}
          {!ended &&
            ["localhost", "127.0.0.1"].includes(location.hostname) &&
            local && (
              <label>
                <input
                  type="checkbox"
                  checked={relay}
                  onChange={(e) => {relayDisabled.current=!e.target.checked;setAutoRelay(false);setRelay(e.target.checked)}}
                />{" "}
                Local relay · {autoRelay?"Direct connection stalled. Using the local server for audio and video.":relay?"Audio and video use this computer’s server.":"If the direct connection stalls, this computer’s server can relay audio and video automatically."}
              </label>
            )}
          <div className="soundcheck">

            <label><input type="checkbox" checked={alertOn} onChange={e=>{
              F(e.target.checked);alerts.current=e.target.checked?"all":false;
              if(!e.target.checked){window.speechSynthesis?.cancel();setAlertStatus("")}
            }}/> HiveAlert · voice notifications</label>
            {alertOn&&<>
              <select aria-label="Voice events" onChange={e=>alerts.current=e.target.value}>
                <option value="all">Arrivals and departures</option><option value="joined">Arrivals only</option><option value="left">Departures only</option>
              </select>
              <button onClick={()=>{window.speechSynthesis?.cancel();announce("HiveMeet voice alerts are on.")}}>Test voice alert</button>
              <small role="status">{alertStatus}</small>
            </>}
            <label><input type="checkbox" checked={mirror} onChange={e=>SM(e.target.checked)}/> Flip my preview</label>
            <small>Everyone sees your camera as you see it. Turn off the flip to show writing. Screen sharing stays unflipped.</small>
          </div>
          </details>
        </section>
        <aside>
          <nav>
            {[
              "Nectra",
              "Agenda",
              "Chat",
              "Questions",
              "Polls",
              "Tasks",
              "Attendance",
            ].map((x) => (
              <button
                className={tab === x ? "active" : ""}
                key={x}
                onClick={() => {
                  drafts.current[tab] = input;
                  B(x);
                  I(drafts.current[x] || "");
                  setFilter("");
                }}
              >
                {x}
              </button>
            ))}
          </nav>
          <h2>{tab==="Transcript"?"Meeting notes":tab}</h2>
          {tab==="Agenda"&&<Agenda state={state} host={host} emit={emit}/>}
          {tab === "Transcript" && (
            <div className="saved">
              <p>
                Bookmarks are private to this window. Download before leaving.
              </p>
              {!!saved.length && (
                <button
                  onClick={() => {
                    const body = state.transcript
                      .filter((t) => saved.includes(t.id))
                      .map(
                        (t) => time(t.time) + " · " + t.name + " — " + t.text,
                      )
                      .join("\n");
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(
                      new Blob([body], { type: "text/plain;charset=utf-8" }),
                    );
                    a.download = "HiveMeet-bookmarks.txt";
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                  }}
                >
                  Download bookmarks ({saved.length})
                </button>
              )}
            </div>
          )}
          {tab === "Transcript" && (
            <input
              type="search"
              placeholder="Search notes"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          )}
          {Array.isArray(state[tab.toLowerCase()]) &&
            !state[tab.toLowerCase()].length && <p>No entries yet.</p>}
          {tab === "Nectra" && (
            <>
              {state.localOnly&&<div className="zt-mode"><b>ZeroToken · {hostedDemo?"Hosted demo":"Local mode"}</b><small>External LLM calls disabled{hostedDemo?" · Browser speech":""}</small></div>}
              <div className="guided-questions">{(state.guidedQuestions||[]).map(q=><button key={q} disabled={busy} onClick={()=>{I(q);ai("ask",q)}}>{q}</button>)}</div>
              {!(state.guidedQuestions||[]).length&&<p className="guided-empty">Meeting questions appear when relevant notes or activity are saved.</p>}
              <div className="notes-tools"><form className="note-entry" onSubmit={e=>{e.preventDefault();if(typed.trim()){emit("transcript",typed.trim(),{language:source});setTyped("")}}}>
              <input aria-label="Meeting note" value={typed} maxLength={1000} onChange={e=>setTyped(e.target.value)} placeholder="Add a shared note"/>
              <button disabled={!typed.trim()}>Add note</button>
            </form>
                <button onClick={()=>{drafts.current.Nectra=input;I(drafts.current.Transcript||"");B("Transcript");setFilter("")}}>Review notes</button>
              </div>
              <details className="advanced-search"><summary>Advanced search</summary>
              <textarea
                value={input}
                onChange={(e) => I(e.target.value)}
                maxLength={500}
                onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();if(!busy)ai("ask")}}}
                placeholder="Ask about this meeting"
              />
              <button className="nectra-ask" disabled={busy} onClick={() => ai("ask")}>
                Ask Nectra
              </button>
              </details>
              {state.people.some(p=>p.id===session.member&&state.transcript.some(t=>t.time<p.first))&&<button disabled={busy} onClick={()=>ai("catchup")}>Catch up</button>}
              {aiPanel==="Nectra"&&(busy||answer)&&<div className="ai-result" role="status">{busy?"Searching…":answer.split("\n").map((line,i)=><div key={i}>{line}</div>)}</div>}
              {aiPanel==="Nectra"&&citations.length>0&&<div className="source-links">
                <small>Open the original note (evidence)</small>
                {citations.map(t=><button key={t.id} onClick={()=>openSource(t.id)}>{t.name} · {elapsed(t.time-state.started)} ↗</button>)}
              </div>}
              {state?.mode === "Interview" && (
                <button disabled={busy} onClick={() => ai("interview")}>
                  Interview insights
                </button>
              )}
            </>
          )}
          {tab==="Tasks"&&host&&!ended&&<>
              <button disabled={busy} onClick={()=>ai("tasks")}>Extract action items</button>
              <button disabled={busy} onClick={loadHistory}>Load pending tasks from earlier meetings</button>
              {history.flatMap(h=>(h.pending||[]).map(t=><p key={h.code+":"+t.id}>{h.title} · <button disabled={state.tasks.some(x=>x.origin===t.id)} onClick={()=>emit("task",t.text,{id:t.id,owner:t.owner,due:t.due})}>{state.tasks.some(x=>x.origin===t.id)?"Added":"Carry forward"} · {t.text}</button></p>))}
              {aiPanel==="Tasks"&&(busy||answer)&&<div className="ai-result" role="status">{busy?"Searching…":answer}</div>}
              {suggested.map((t, i) => (
                <article className="action-review" key={t.id||i}>
                  {t.id&&<button onClick={()=>openSource(t.id)}>{t.name} · {elapsed(t.time-state.started)} ↗</button>}
                  <p>{t.text}</p>
                  <label>Assignee<input maxLength={100} placeholder="Unassigned" value={t.owner} onChange={e=>ST(old=>old.map((v,j)=>j===i?{...v,owner:e.target.value}:v))}/></label>
                  <label>Due date<input type="date" value={t.due} onChange={e=>ST(old=>old.map((v,j)=>j===i?{...v,due:e.target.value}:v))}/></label>
                  <button onClick={()=>{
                      emit("task",t.text,{id:t.id,owner:t.owner.trim()||"Unassigned",due:t.due});
                      ST(old=>old.filter((_,j)=>j!==i));setNotice("Task added to Tasks");
                    }}>Confirm task</button>
                  <button onClick={()=>ST(old=>old.filter((_,j)=>j!==i))}>Dismiss</button>
                </article>
              ))}
          </>}
          {["Transcript", "Chat", "Questions", "Tasks"].includes(tab) && (
            <>
              {(state?.[tab.toLowerCase()] || [])
                .filter(
                  (t) =>
                    tab !== "Transcript" ||
                    (t.name + " " + t.text)
                      .toLowerCase()
                      .includes(filter.toLowerCase()),
                )
                .map((t) => (
                  <article key={t.id} id={"line-"+t.id} className={selectedLine===t.id?"matched-line":""}>
                    {selectedLine===t.id&&<button onClick={()=>{highlight("");B(aiPanel);I(drafts.current[aiPanel]||"")}}>Back to answer</button>}
                    <small>
                      {t.name} · {time(t.time)}
                    </small>
                    <p>{t.text}</p>
                    {host&&tab==="Transcript"&&<button disabled={state.decisions.some(d=>d.source===t.id)||state.decisions.length>=100} onClick={()=>emit("confirmDecision","",{id:t.id})}>{state.decisions.some(d=>d.source===t.id)?"Decision confirmed":"Confirm decision"}</button>}
                    {tab === "Transcript" && (
                      <button
                        onClick={() =>
                          save((old) =>
                            old.includes(t.id)
                              ? old.filter((x) => x !== t.id)
                              : [...old, t.id],
                          )
                        }
                      >
                        {saved.includes(t.id) ? "Remove bookmark" : "Bookmark"}
                      </button>
                    )}
                    {tab === "Questions" && (
                      <>
                        <small>
                          {questionCount(t.count)} · {t.answered ? "Answered" : "Unanswered"}
                        </small>
                        {t.count > 1 && (
                          <details>
                            <summary>View submissions</summary>
                            {t.variants.map((v, i) => (
                              <p key={i}>{v}</p>
                            ))}
                          </details>
                        )}
                        {t.reply && <p>Host · {t.reply}</p>}
                        {host && !ended && !t.answered && (
                          <button
                            onClick={() => {
                              const reply = window.prompt(
                                "Type an answer or leave blank if answered live",
                              );
                              if (reply !== null)
                                emit("answer", reply, { id: t.id });
                            }}
                          >
                            Answer
                          </button>
                        )}
                      </>
                    )}
                    {tab==="Tasks"&&<p>{t.owner||"Unassigned"} · {t.due?"Due "+t.due:"No due date"}</p>}
                    {tab === "Tasks" && (
                      <button
                        disabled={!host || ended}
                        onClick={() => emit("toggleTask", "", { id: t.id })}
                      >
                        {t.done ? "Completed" : "Pending"}
                      </button>
                    )}
                  </article>
                ))}
              {!ended && (tab !== "Tasks" || host) && (
                <>
                  <textarea
                    value={input}
                    onChange={(e) => I(e.target.value)}
                    placeholder={
                      tab === "Transcript"
                        ? "Add spoken notes manually"
                        : tab === "Tasks"
                          ? "Task — owner — deadline"
                          : "Type here"
                    }
                  />
                  {tab === "Tasks" && (
                    <>
                      <input
                        placeholder="Assignee"
                        value={taskOwner}
                        onChange={(e) => TO(e.target.value)}
                      />
                      <input
                        aria-label="Deadline"
                        type="date"
                        value={taskDue}
                        onChange={(e) => TD(e.target.value)}
                      />
                    </>
                  )}
                  <button
                    onClick={() => {
                      if (tab === "Tasks") {
                        if (input.trim()) {
                          emit(
                            "task",
                            input,
                            { owner: taskOwner, due: taskDue },
                          );
                          I("");
                          TO("");
                          TD("");
                        }
                      } else
                        send(
                          {
                            Transcript: "transcript",
                            Chat: "chat",
                            Questions: "question",
                          }[tab],
                        );
                    }}
                  >
                    Add
                  </button>
                </>
              )}
            </>
          )}
          {tab === "Polls" && (
            <>
              {host&&!ended&&<button disabled={busy} onClick={()=>ai("poll")}>Suggest poll</button>}
              {aiPanel==="Polls"&&(busy||answer)&&<div className="ai-result" role="status">{busy?"Searching…":answer}</div>}

              {host && !ended && (
                <button
                  onClick={() =>
                    emit("poll", "How clear was the explanation?", {
                      options: ["Clear", "Another example", "Please repeat"],
                    })
                  }
                >
                  Check understanding
                </button>
              )}
              {state?.polls.map((p) => (
                <article key={p.id}>
                  <b>{p.text}</b>
                  {p.text === "How clear was the explanation?" && (
                    <p>
                      {
                        Object.values(p.votes).filter(
                          (v) => v === "Another example",
                        ).length
                      }{" "}
                      of {Object.keys(p.votes).length} respondents requested
                      another example. Only submitted votes count.
                    </p>
                  )}
                  {p.options.map((o) => {
                    const n = Object.values(p.votes).filter(
                        (v) => v === o,
                      ).length,
                      total = Object.keys(p.votes).length;
                    return (
                      <div key={o}>
                        <button
                          disabled={ended || p.closed}
                          onClick={() => emit("vote", o, { id: p.id })}
                        >
                          {o} · {n} votes
                        </button>
                        <progress max={total || 1} value={n} />
                      </div>
                    );
                  })}
                  <p>
                    {p.closed || ended ? "Closed" : "Open"} ·{" "}
                    {Object.keys(p.votes).length} votes{" "}
                    {p.votes[session.member] &&
                      " · You chose " + p.votes[session.member]}
                  </p>
                  {host && !ended && !p.closed && (
                    <button onClick={() => emit("closePoll", "", { id: p.id })}>
                      Close poll
                    </button>
                  )}
                </article>
              ))}
              {host && !ended && (
                <>
                  <textarea
                    value={input}
                    onChange={(e) => I(e.target.value)}
                    placeholder="Poll question"
                  />
                  {pollOptions.map((o, i) => (
                    <input
                      key={i}
                      placeholder={"Option " + (i + 1)}
                      value={o}
                      onChange={(e) =>
                        PO((old) =>
                          old.map((v, j) => (i === j ? e.target.value : v)),
                        )
                      }
                    />
                  ))}
                  <button
                    disabled={pollOptions.length >= 6}
                    onClick={() => PO((old) => [...old, ""])}
                  >
                    Add option
                  </button>
                  <button
                    onClick={() => {
                      const options = [
                        ...new Set(
                          pollOptions.map((x) => x.trim()).filter(Boolean),
                        ),
                      ];
                      if (input.trim() && options.length >= 2) {
                        emit("poll", input.trim(), { options });
                        I("");
                        PO(["", ""]);
                        X("");
                      } else X("Enter a question and two different options.");
                    }}
                  >
                    Publish poll
                  </button>
                </>
              )}
            </>
          )}
          {tab === "Attendance" && (
            <>
              {state?.people.map((p) => (
                <article key={p.id}>
                  {p.name} · {p.online ? "Present" : "Left"}
                  <p>
                    Joined {time(p.first)} ·{" "}
                    {Math.round(
                      (p.duration +
                        (p.online
                          ? Math.max(0, (state.ended || Date.now()) - p.joined)
                          : 0)) /
                        60000,
                    )}{" "}
                    min
                  </p>
                </article>
              ))}
              {host && !ended && <Reports state={state} session={session}/>}
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
