import { useEffect, useRef, useState } from "react";
import PartySocket from "partysocket";
import { NAMES, EMOTES } from "../shared/common.js";
import { startGame } from "./game.js";

// Production: set VITE_PARTYKIT_HOST at build time. Dev falls back to the local PartyKit server.
const HOST = import.meta.env.VITE_PARTYKIT_HOST || "localhost:1999";
const token = () => sessionStorage.skrrTok || (sessionStorage.skrrTok = Math.random().toString(36).slice(2, 10));
const net = { snap: null, snapAt: 0, meta: null, me: null, fx: [], emotes: [], send() {} };

export default function App() {
  const [room, setRoom] = useState(null), [meta, setMeta] = useState(null), [end, setEnd] = useState(null);
  const [msg, setMsg] = useState(""), [code, setCode] = useState(""), [joinUi, setJoinUi] = useState(false), [copied, setCopied] = useState("");
  const [name, setName] = useState(localStorage.skrrName || NAMES[(Math.random() * NAMES.length) | 0]);
  const sock = useRef(null), quick = useRef(0), box = useRef(null), booted = useRef(false);

  const leave = () => { if (sock.current) sock.current.close(); sock.current = null; net.snap = null; net.me = null; setRoom(null); setMeta(null); setEnd(null); history.replaceState(null, "", location.pathname); };
  const connect = r => {
    if (sock.current) sock.current.close();
    localStorage.skrrName = name; setMsg(""); setEnd(null);
    const s = new PartySocket({ host: HOST, room: r, query: { t: token(), n: name } });
    sock.current = s; net.snap = null; net.send = m => s.readyState === 1 && s.send(JSON.stringify(m));
    s.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.t === "s") { net.snap = m; net.snapAt = performance.now(); m.e.forEach(x => net.fx.push(x)); }
      else if (m.t === "hi") net.me = m.id;
      else if (m.t === "meta") { net.meta = m; setMeta(m); if (m.phase !== "end") setEnd(null); }
      else if (m.t === "emote") net.emotes.push(m);
      else if (m.t === "end") setEnd(m);
      else if (m.t === "toast") setMsg(m.m);
      else if (m.t === "full") {
        if (r[0] === "Q" && quick.current < 25) connect("Q" + ++quick.current);
        else { setMsg("That room is full or already playing."); leave(); }
      }
    };
    setRoom(r); history.replaceState(null, "", "#" + r);
  };
  useEffect(() => { // friend link: open the site with #1234 and join instantly
    if (booted.current) return; booted.current = true;
    const h = location.hash.slice(1).toUpperCase(); if (/^(\d{4}|Q\d+)$/.test(h)) connect(h);
  }, []);
  useEffect(() => { if (!room) return; const g = startGame(box.current, net); return () => g.destroy(true); }, [!!room]);
  const copy = (txt, k) => { navigator.clipboard.writeText(txt).then(() => { setCopied(k); setTimeout(() => setCopied(""), 1500); }); };
  const link = location.origin + location.pathname + "#" + room; // works on Vercel AND GitHub Pages subpaths
  const isHost = meta && meta.host === net.me;

  if (!room) return (
    <div className="home">
      <h1>SKRRIMISH</h1>
      <input className="name" value={name} maxLength={18} onChange={e => setName(e.target.value)} />
      <button onClick={() => { quick.current = 1; connect("Q1"); }}>QUICK PLAY</button>
      <button onClick={() => connect(String(1000 + ((Math.random() * 9000) | 0)))}>PLAY WITH FRIEND</button>
      {joinUi ? <div className="row"><input autoFocus placeholder="1234" inputMode="numeric" maxLength={4} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))} />
        <button disabled={code.length !== 4} onClick={() => connect(code)}>GO</button></div>
        : <button onClick={() => setJoinUi(true)}>JOIN ROOM</button>}
      {msg && <p className="msg">{msg}</p>}
      <small>WASD move · mouse aim · click shoot · SHIFT dash · R reload · 1-4 emotes</small>
    </div>);

  return (
    <div className="stage">
      <div ref={box} className="canvas" />
      <div className="chip">
        <b onClick={() => copy(room, "c")}>{room[0] === "Q" ? "QUICK" : room}</b>
        <button onClick={() => copy(link, "l")}>{copied ? "COPIED!" : "COPY LINK"}</button>
        <button className="ghost" onClick={leave}>LEAVE</button>
      </div>
      {msg && <div className="toast">{msg}</div>}
      {meta && meta.phase === "lobby" && (
        <div className="panel">
          <h2>ROOM {room[0] === "Q" ? "" : room}</h2>
          <p>Send friends the link — they join instantly.</p>
          {meta.players.map(p => <div key={p.id} className={"pl t" + p.team}>{p.name}{p.id === meta.host ? " 👑" : ""}{p.on ? "" : " (reconnecting…)"} {p.streak ? `🔥${p.streak}` : ""}</div>)}
          {isHost ? <button onClick={() => net.send({ t: "start" })}>START ({meta.players.length}/4)</button> : <p>Waiting for host to start…</p>}
          <small>2 players = 1v1 · 4 players = 2v2</small>
        </div>)}
      {end && (
        <div className="panel">
          <h2>{end.win === (meta && meta.players.find(p => p.id === net.me)?.team) ? "VICTORY!" : "DEFEAT"} <span>{end.sc[0]}–{end.sc[1]}</span></h2>
          <p>🏆 MVP: <b>{end.mvp}</b></p>
          <table><tbody>{end.stats.map(s => <tr key={s.name} className={"t" + s.team}><td>{s.name}</td><td>{s.kills}K</td><td>{s.deaths}D</td><td>{s.shots ? Math.round(100 * s.hits / s.shots) : 0}%</td>{s.streak ? <td>🔥{s.streak}</td> : <td />}</tr>)}</tbody></table>
          {end.titles.map(t => <p key={t} className="title">{t}</p>)}
          {meta && meta.lb.length > 0 && <p className="lb">Leaderboard: {meta.lb.map(([n, w]) => `${n} ${w}`).join(" · ")}</p>}
          <button onClick={() => net.send({ t: "rematch" })}>REMATCH</button>
        </div>)}
      <div className="emotes">{EMOTES.map((e, i) => <button key={i} onClick={() => net.send({ t: "emote", e: i })}>{e}</button>)}</div>
    </div>);
}
