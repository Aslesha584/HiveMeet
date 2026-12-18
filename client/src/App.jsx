import { localRelay } from "./relay";
import "@fontsource/noto-sans-tamil/400.css";
import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";

import "./demo.css";
import logo from "./assets/logo/hive.png";
const api = import.meta.env.VITE_API_URL || "";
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
  English: "en-IN",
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
  const ref = useRef();
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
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
    </div>
  );
}
function ArchivePage({ share }) {
  const [search, setSearch] = useState("");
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
            <button onClick={() => window.print()}>Print / Save PDF</button>
            <a href="/">Dashboard</a>
            <details open>
              <summary>Transcript highlights</summary>
              <pre>{data.highlights}</pre>
            </details>
            {data.interview && (
              <details>
                <summary>Interview questions and replies</summary>
                <pre>{data.interview}</pre>
              </details>
            )}
            <h3>Nectra · Find evidence</h3>
            <input
              type="search"
              placeholder="Search by keyword or speaker"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search.trim() &&
              !data.transcript.some((t) =>
                (t.name + " " + t.text)
                  .toLowerCase()
                  .includes(search.trim().toLowerCase()),
              ) && <p>No matching evidence.</p>}
            <h3>Questions</h3>
            {data.questions.map((q, index) => (
              <p key={index}>
                {q.text} × {q.count} ·{" "}
                {q.reply || (q.answered ? "Answered live" : "Open")}
              </p>
            ))}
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
            <h3>Transcript</h3>
            {data.transcript
              .filter((t) =>
                (t.name + " " + t.text)
                  .toLowerCase()
                  .includes(search.trim().toLowerCase()),
              )
              .map((t, index) => (
                <p key={index}>
                  {t.name} · {time(t.time)}: {t.text}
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
            <b>HiveTranslate</b>
            <p>Choose captions or a supported voice.</p>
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
        <h2>Welcome, {name}</h2>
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
                  "Revisit transcripts, decisions and reports.",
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
            <button onClick={() => start(false)}>Join meeting</button>
          </section>
        )}
        {page === "history" && (
          <section className="dash-form">
            <h2>Meeting history</h2>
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
function Room({ session, exit }) {
  const [saved, save] = useState([]);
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
    [alertOn, F] = useState(false),
    [mic, J] = useState(true),
    [cam, K] = useState(true),
    [lang, G] = useState("Tamil"),
    [source, Y] = useState("en-IN"),
    [caption, D] = useState(""),
    [listening, V] = useState(false),
    [ended, Z] = useState(false),
    [autoTranslate, AT] = useState(false),
    [history, SH] = useState([]),
    [taskOwner, TO] = useState(""),
    [taskDue, TD] = useState(""),
    [pollOptions, PO] = useState(["", ""]),
    [audioMode, AM] = useState("original"),
    [partial, IP] = useState(""),
    [showCaptions, SC] = useState(true),
    [sharing, SS] = useState(false),
    [suggested, ST] = useState([]),
    [mirror, SM] = useState(false),
    [speechStatus, RS] = useState("Not enabled"),
    [voiceStatus, VS] = useState("Not tested");
  const socket = useRef(),
    peers = useRef({}),
    media = useRef(),
    recognition = useRef(),
    alerts = useRef(false),
    hostRef = useRef(false),
    screen = useRef(),
    speechWanted = useRef(false),
    queue = useRef(Promise.resolve()),
    seen = useRef(new Set()),
    generation = useRef(0),
    speaking = useRef(false),
    micRef = useRef(true);
  const [relay, setRelay] = useState(!!(session.demo || session.guestDemo));
  const [relayed, setRelayed] = useState({});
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
        const stream = e.streams[0] || new MediaStream([e.track]);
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
      setConnection("Reconnecting");
      Object.values(peers.current).forEach((pc) => pc.close());
      peers.current = {};
      R({});
    });
    const finish = () => {
      Z(true);
      generation.current++;
      window.speechSynthesis?.cancel();
      V(false);
      IP("");
      RS("Meeting ended");
      speechWanted.current = false;
      recognition.current?.stop();
      media.current?.getTracks().forEach((t) => t.stop());
      screen.current?.getTracks().forEach((t) => t.stop());
      Object.values(peers.current).forEach((p) => p.close());
      R({});
      L(null);
    };
    s.on("ended", finish);
    s.on("state", (d) => {
      if (d.ended) finish();
    });
    s.on("notice", (n) => {
      if (
        alerts.current &&
        hostRef.current &&
        n.member !== session.member &&
        (alerts.current === true ||
          alerts.current === "all" ||
          alerts.current === (n.type === "left" ? "left" : "joined"))
      ) {
        setNotice(n.name + " has " + n.type + " the meeting.");
        window.speechSynthesis?.speak(
          new SpeechSynthesisUtterance(`${n.name} has ${n.type} the meeting.`),
        );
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
        hostRef.current = d.host;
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
      generation.current++;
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
  useEffect(() => {
    generation.current++;
    seen.current = new Set((state?.transcript || []).map((t) => t.id));
    queue.current = Promise.resolve();
    D("");
    window.speechSynthesis?.cancel();
    speaking.current = false;
    return () => {
      generation.current++;
      window.speechSynthesis?.cancel();
      speaking.current = false;
    };
  }, [audioMode, lang, autoTranslate, ended]);
  useEffect(() => {
    if (ended || (!autoTranslate && audioMode === "original")) return;
    const g = generation.current;
    for (const t of state?.transcript || []) {
      if (seen.current.has(t.id)) continue;
      seen.current.add(t.id);
      if (audioMode !== "original" && t.member === session.member) continue;
      queue.current = queue.current
        .catch(() => {})
        .then(async () => {
          if (g !== generation.current) return;
          try {
            const same =
              t.language?.split("-")[0] === LANGUAGES[lang].split("-")[0];
            const d = same
              ? { answer: t.text }
              : await post("/api/intelligence", {
                  code: session.code,
                  member: session.member,
                  secret: session.secret,
                  kind: "translate",
                  text: t.text,
                  language: lang,
                });
            if (g !== generation.current) return;
            D(d.answer);
            VS("Translation received");
            if (audioMode !== "original") {
              const locale = LANGUAGES[lang];
              const voice = speechSynthesis
                .getVoices()
                .find((v) =>
                  v.lang.toLowerCase().startsWith(locale.split("-")[0]),
                );
              if (!voice) {
                X("No " + lang + " voice installed. Original audio restored.");
                AM("original");
                return;
              }
              await new Promise((resolve) => {
                const u = new SpeechSynthesisUtterance(d.answer);
                u.lang = locale;
                u.voice = voice;
                speaking.current = true;
                const timer = setTimeout(() => {
                  window.speechSynthesis?.cancel();
                  speaking.current = false;
                  X("Voice playback timed out; original audio restored.");
                  AM("original");
                  resolve();
                }, 30000);
                u.onstart = () => VS("Playing translated voice");
                u.onend = () => {
                  VS("Ready");
                  clearTimeout(timer);
                  speaking.current = false;
                  resolve();
                };
                u.onerror = () => {
                  clearTimeout(timer);
                  speaking.current = false;
                  X("Voice playback failed; original audio restored.");
                  AM("original");
                  resolve();
                };
                speechSynthesis.speak(u);
              });
            }
          } catch (e) {
            if (g !== generation.current) return;
            D(e.message);
            X("Translation: " + e.message);
            AM("original");
          }
        });
    }
  }, [state?.transcript, audioMode, autoTranslate, lang, ended]);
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
    Q(true);
    A("");
    try {
      const d = await post("/api/intelligence", {
        code: session.code,
        member: session.member,
        secret: session.secret,
        kind,
        text,
        language: lang,
      });
      if (kind === "poll" && d.answer.startsWith("No transcript")) {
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
          : (d.local ? "Local excerpts · Check the original wording before relying on a match.\n" : "") + d.answer,
      );
      if (kind === "tasks" && d.answer.startsWith("No transcript")) {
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
          ST(tasks.filter((t) => typeof t === "string"));
      }
      if (kind === "translate") D(d.answer);
    } catch (e) {
      if (kind === "translate") D(e.message);
      A(e.message);
    } finally {
      Q(false);
    }
  }
  function speech() {
    if (listening) {
      speechWanted.current = false;
      recognition.current?.stop();
      V(false);
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return X("Speech recognition requires supported Chrome or Edge");
    const r = new SR();
    recognition.current = r;
    r.lang = source;
    r.continuous = true;
    r.interimResults = true;
    r.onstart = () => {
      V(true);
      RS("Listening");
    };
    r.onspeechstart = () => RS("Speech detected");
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          if (micRef.current && !speaking.current)
            emit("transcript", text, { language: source });
        } else interim += text;
      }
      IP(interim);
    };
    r.onerror = (e) => {
      RS("Speech recognition: " + e.error);
      if (e.error === "no-speech") return;
      if (
        ["not-allowed", "service-not-allowed", "audio-capture"].includes(
          e.error,
        )
      )
        speechWanted.current = false;
      X("Speech recognition: " + e.error);
    };
    r.onend = () => {
      if (speechWanted.current) {
        setTimeout(() => {
          if (speechWanted.current)
            try {
              r.start();
            } catch {
              V(false);
            }
        }, 500);
      } else {
        V(false);
        RS("Stopped");
      }
    };
    if (!micRef.current) {
      X("Enable microphone permission and unmute before transcription.");
      return;
    }
    speechWanted.current = true;
    RS("Starting recognition");
    X("");
    try {
      r.start();
      V(true);
    } catch (e) {
      speechWanted.current = false;
      X(e.message);
    }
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
  function csv() {
    const quote = (x) =>
      '"' +
      String(x)
        .replace(/"/g, '""')
        .replace(/^[=+@-]/, "'$&") +
      '"';
    const rows = [
      ["Name", "Joined", "Duration minutes"],
      ...state.people.map((p) => [
        p.name,
        new Date(p.first).toISOString(),
        Math.round(
          (p.duration +
            (p.online
              ? Math.max(0, (state.ended || Date.now()) - p.joined)
              : 0)) /
            60000,
        ),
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
        "HiveMeet | " + (attendanceOnly ? "Attendance" : "Meeting minutes"),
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
    heading("Attendance");
    for (const p of state.people)
      line(
        `${p.name} | Joined ${time(p.first)} | Left ${p.left ? time(p.left) : "Online"} | ${Math.round((p.duration + (p.online ? Math.max(0, (state.ended || Date.now()) - p.joined) : 0)) / 60000)} min`,
      );
    if (!attendanceOnly) {
      heading("Meeting summary");
      try {
        const d = await post("/api/intelligence", {
          code: session.code,
          member: session.member,
          secret: session.secret,
          kind: "summary",
        });
        line(
          (d.local ? "Local transcript highlights\n" : "") +
            d.answer.replace(/\*\*/g, ""),
        );
      } catch {
        line("AI summary unavailable; see transcript below.");
      }
      heading("Questions and answers");
      state.questions.forEach((q) =>
        line(
          q.text +
            " x " +
            q.count +
            " | " +
            (q.reply || (q.answered ? "Answered live" : "Open")),
        ),
      );
      heading("Tasks");
      state.tasks.forEach((t) =>
        line(t.text + " | " + (t.done ? "Completed" : "Pending")),
      );
      heading("Poll results");
      state.polls.forEach((p) =>
        line(
          p.text +
            " | " +
            p.options
              .map(
                (o) =>
                  o +
                  ": " +
                  Object.values(p.votes).filter((v) => v === o).length,
              )
              .join(", "),
        ),
      );
      heading("Transcript");
      state.transcript.forEach((t) =>
        line(time(t.time) + " " + t.name + ": " + t.text),
      );
    }
    doc.save(
      attendanceOnly ? "HiveMeet-attendance.pdf" : "HiveMeet-minutes.pdf",
    );
  }
  if (!state || connection === "Unable to join")
    return (
      <main className="welcome">
        <h2>{connection}</h2>
        <p role="alert">{error}</p>
        <button onClick={exit}>Back to dashboard</button>
      </main>
    );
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
        <button onClick={exit}>Leave</button>
      </header>
      {error && <p className="error">{error}</p>}
      {session.demo && !ended && <div className="walk">
        <b>Sample transcript</b>
        <button disabled={busy} onClick={()=>{B("Nectra");ai("ask","report")}}>Find report evidence</button>
        <button disabled={busy} onClick={()=>{B("Nectra");ai("summary")}}>Review decisions</button>
        <button onClick={()=>window.open("/?join="+session.code+"&practice=guest","_blank","noopener")}>Open guest tab</button>
        <span>Guest starts muted. Local relay is on.</span>
      </div>}
      {ended && (
        <div className="ended-banner">
          <h2>Meeting completed</h2>
          <p>
            All meeting media has stopped. Review your meeting records below.
          </p>
          <button onClick={exit}>Return to dashboard</button>
        </div>
      )}
      <div className="layout">
        <section>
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
                muted={
                  audioMode === "translated" &&
                  voiceStatus === "Playing translated voice" &&
                  !ended
                }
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
                if (mic && listening) {
                  speechWanted.current = false;
                  recognition.current?.stop();
                  V(false);
                }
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
            <button disabled={ended} onClick={speech}>
              {listening
                ? "Stop transcription"
                : "Enable transcription (consent)"}
            </button>
            {host && (
              <button
                className="danger"
                disabled={ended}
                onClick={() => {
                  if (window.confirm("End this meeting for everyone?"))
                    emit("end");
                }}
              >
                End for all
              </button>
            )}
          </div>
          <p>
            Code: {session.code} ·{" "}
            {state?.people.filter((p) => p.online).length || 0}/8 online
          </p>
          {!ended &&
            ["localhost", "127.0.0.1"].includes(location.hostname) &&
            local && (
              <label>
                <input
                  type="checkbox"
                  checked={relay}
                  onChange={(e) => setRelay(e.target.checked)}
                />{" "}
                Local relay · If video stalls, enable in both windows. Sends
                audio and video through the local server.
              </label>
            )}
          {ended && host && state?.share && (
            <button onClick={() => copy("archive")}>
              Copy Smart Link (anyone with link)
            </button>
          )}
          {host && (
            <label>
              <input
                type="checkbox"
                checked={alertOn}
                onChange={(e) => {
                  F(e.target.checked);
                  alerts.current = e.target.checked;
                }}
              />{" "}
              HiveAlert — host voice notifications{" "}
              {alertOn && (
                <select
                  aria-label="Voice events"
                  onChange={(e) => (alerts.current = e.target.value)}
                >
                  <option value="all">All arrivals and departures</option>
                  <option value="joined">Arrivals only</option>
                  <option value="left">Departures only</option>
                </select>
              )}
            </label>
          )}
          <div className="caption">
            <h3>HiveTranslate · Live interpreter</h3>
            <p role="status">
              Transcription: {speechStatus} · Voice: {voiceStatus}
            </p>
            <label>
              <input
                type="checkbox"
                checked={mirror}
                onChange={(e) => SM(e.target.checked)}
              />{" "}
              Flip my preview
            </label>
            <p>
              Each speaker selects their language and enables transcription.
              Each listener chooses one output language.
            </p>
            <label>Speaking language</label>
            <select
              disabled={listening}
              value={source}
              onChange={(e) => Y(e.target.value)}
            >
              {Object.entries(LANGUAGES).map(([name, locale]) => (
                <option key={locale} value={locale}>
                  {name}
                </option>
              ))}
            </select>
            <label>
              <input
                type="checkbox"
                checked={showCaptions}
                onChange={(e) => SC(e.target.checked)}
              />{" "}
              Show captions
            </label>
            {showCaptions && (
              <p aria-live="polite">
                {partial || state?.transcript.at(-1)?.text || "No captions yet"}
              </p>
            )}
            <label>Listening language</label>
            <select value={lang} onChange={(e) => G(e.target.value)}>
              {Object.keys(LANGUAGES).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <label>
              Audio mode{" "}
              <select
                value={audioMode}
                onChange={(e) => {
                  if (
                    e.target.value !== "original" &&
                    !window.speechSynthesis?.getVoices()
                      .some((v) =>
                        v.lang
                          .toLowerCase()
                          .startsWith(LANGUAGES[lang].split("-")[0]),
                      )
                  ) {
                    X(
                      "No compatible " +
                        lang +
                        " voice available. Original audio retained.",
                    );
                    return;
                  }
                  AM(e.target.value);
                  if (e.target.value !== "original" && !listening)
                    X(
                      "Ask all speakers to enable transcription; headphones recommended.",
                    );
                }}
              >
                <option value="original">Original voice</option>
                <option value="translated">
                  Lower original during translation
                </option>
                <option value="both">Both voices</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={autoTranslate}
                onChange={(e) => AT(e.target.checked)}
              />{" "}
              Automatic translation
            </label>
            <button
              disabled={busy || !state?.transcript.length}
              onClick={() => ai("translate", state.transcript.at(-1).text)}
            >
              Translate latest caption
            </button>
            <p aria-live="polite">{caption}</p>
            <details>
              <summary>Try offline translation</summary>
              English, Tamil and Japanese support selected classroom phrases.
              Other text needs OpenRouter. Choose a listening language, then
              send a sample to everyone.
              {[
                "When is the report due?",
                "I will send the final report by Thursday.",
                "வணக்கம்",
                "ありがとうございます",
              ].map((text, i) => (
                <button
                  key={text}
                  disabled={ended}
                  onClick={() =>
                    emit("transcript", text, {
                      language: ["en-IN", "en-IN", "ta-IN", "ja-JP"][i],
                    })
                  }
                >
                  {text}
                </button>
              ))}
            </details>
            <button
              disabled={ended}
              onClick={() => {
                const voice = speechSynthesis
                  .getVoices()
                  .find((v) =>
                    v.lang
                      .toLowerCase()
                      .startsWith(LANGUAGES[lang].split("-")[0]),
                  );
                if (!voice) {
                  VS("No compatible " + lang + " voice installed");
                  AM("original");
                  return;
                }
                const u = new SpeechSynthesisUtterance(
                  { Tamil: "வணக்கம்", Japanese: "こんにちは", English: "Hello" }[
                    lang
                  ] || "123",
                );
                u.voice = voice;
                u.lang = LANGUAGES[lang];
                u.onstart = () => VS("Playing");
                u.onend = () => VS("Playback completed");
                u.onerror = (e) => VS("Playback failed: " + e.error);
                speechSynthesis.speak(u);
              }}
            >
              Test translated voice
            </button>
            <button
              disabled={!caption || ended}
              onClick={() => {
                const u = new SpeechSynthesisUtterance(caption);
                u.lang = LANGUAGES[lang];
                speechSynthesis.speak(u);
              }}
            >
              Read translation
            </button>
          </div>
        </section>
        <aside>
          <nav>
            {[
              "Nectra",
              "Transcript",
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
          <h2>{tab}</h2>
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
              placeholder="Search transcript"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          )}
          {Array.isArray(state[tab.toLowerCase()]) &&
            !state[tab.toLowerCase()].length && <p>No entries yet.</p>}
          {tab === "Nectra" && (
            <>
              <textarea
                value={input}
                onChange={(e) => I(e.target.value)}
                placeholder="Ask about this meeting"
              />
              <button disabled={busy} onClick={() => ai("ask")}>
                Ask Nectra
              </button>
              <button disabled={busy} onClick={() => ai("summary")}>
                Summary & decisions
              </button>
              <button disabled={busy} onClick={() => ai("catchup")}>
                Catch up
              </button>
              {state?.mode === "Interview" && (
                <button disabled={busy} onClick={() => ai("interview")}>
                  Interview insights
                </button>
              )}
              {host && (
                <>
                  <button disabled={busy} onClick={() => ai("poll")}>
                    Suggest poll
                  </button>
                  <button disabled={busy || ended} onClick={() => ai("tasks")}>
                    Extract action items
                  </button>
                  <button onClick={loadHistory}>Load meeting history</button>
                  {history.map((h) => (
                    <p key={h.code}>
                      {h.title}{" "}
                      <a
                        target="_blank"
                        rel="noreferrer"
                        href={"/?archive=" + h.share}
                      >
                        Open archive
                      </a>
                      {h.pending?.map((t) => (
                        <button
                          key={t.id}
                          disabled={
                            ended || state.tasks.some((x) => x.origin === t.id)
                          }
                          onClick={() =>
                            emit("task", t.text, {
                              id: t.id,
                              owner: t.owner,
                              due: t.due,
                            })
                          }
                        >
                          {state.tasks.some((x) => x.origin === t.id)
                            ? "Added"
                            : "Carry forward"}{" "}
                          · {t.text}
                        </button>
                      ))}
                    </p>
                  ))}
                  <button
                    disabled={busy || !history.length}
                    onClick={() =>
                      ai(
                        "memory",
                        JSON.stringify({
                          question: input,
                          meetings: history.map((h) => ({
                            title: h.title,
                            transcript: h.transcript.slice(-100).map((t) => ({
                              ...t,
                              text: t.text.slice(0, 300),
                            })),
                          })),
                        }),
                      )
                    }
                  >
                    Ask across meetings
                  </button>
                </>
              )}
              <div className="ai-result">
                {busy
                  ? "Working…"
                  : answer
                      .split("\n")
                      .map((line, i) => (
                        <div key={i}>
                          {line
                            .split(/(\*\*.*?\*\*)/g)
                            .map((part, j) =>
                              part.startsWith("**") ? (
                                <strong key={j}>{part.slice(2, -2)}</strong>
                              ) : (
                                part
                              ),
                            )}
                        </div>
                      ))}
              </div>
              {suggested.map((t, i) => (
                <article key={i}>
                  {t}
                  <button
                    onClick={() => {
                      emit("task", t);
                      ST((old) => old.filter((_, j) => j !== i));
                    }}
                  >
                    Confirm task
                  </button>
                </article>
              ))}
            </>
          )}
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
                  <article key={t.id}>
                    <small>
                      {t.name} · {time(t.time)}
                    </small>
                    <p>{t.text}</p>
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
                          {t.count} similar submissions{" "}
                          {t.answered ? "· Answered" : ""}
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
                            [
                              input,
                              taskOwner || "Unassigned",
                              taskDue || "Unspecified",
                            ].join(" — "),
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
              {host && (
                <>
                  <button onClick={() => report(false)}>
                    Download meeting minutes
                  </button>
                  <button onClick={() => report(true)}>
                    Download attendance PDF
                  </button>
                  <button onClick={csv}>Download attendance CSV</button>
                </>
              )}
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
