// SKRRIMISH authoritative game server (PartyKit). One room = one lobby/match. Room id = 4-digit code.
import { MAPS, MAP_KEYS, WEAPONS, GUN_ORDER, MODES, NAMES, TAUNTS, R, move, inWall } from "../shared/common.js";
const rand = a => a[Math.floor(Math.random() * a.length)];
const J = JSON.stringify;
const DT = 0.033;

export default class Skrr {
  constructor(room) { this.room = room; this.pl = {}; this.order = []; this.lb = {}; this.timer = null; this.idle = null; this.init(); }
  init() { this.phase = "lobby"; this.bul = []; this.sc = [0, 0]; this.rd = 0; this.mode = MODES[0]; this.map = "neon"; this.until = 0; this.rw = 0; this.ev = []; this.endMsg = null; }
  get host() { return this.order[0]; }
  online() { return this.order.filter(i => this.pl[i].on).length; }
  meta() {
    const lb = Object.entries(this.lb).sort((a, b) => b[1] - a[1]).slice(0, 5);
    this.room.broadcast(J({ t: "meta", host: this.host, phase: this.phase, lb,
      players: this.order.map(i => { const p = this.pl[i]; return { id: i, name: p.name, team: p.team, on: p.on, wins: p.wins, streak: p.streak }; }) }));
  }
  onConnect(conn, ctx) {
    const q = new URL(ctx.request.url).searchParams;
    const id = q.get("t") || conn.id;
    let p = this.pl[id];
    if (!p) {
      if ((this.phase !== "lobby" && this.phase !== "end") || this.order.length >= 4) { conn.send(J({ t: "full" })); return conn.close(); }
      p = this.pl[id] = { id, name: (q.get("n") || rand(NAMES)).slice(0, 18), team: this.order.length % 2, in: {}, wins: 0, streak: 0,
        x: 0, y: 0, hp: 0, w: 0, ammo: 0, aim: 0, alive: false, kills: 0, deaths: 0, shots: 0, hits: 0, dashes: 0, lvl: 0, sp: 1, dm: 1, dc: 0, du: 0, dd: [1, 0], ns: 0, rlu: 0 };
      this.order.push(id);
    }
    p.on = true; p.cid = conn.id; conn.setState({ id });
    clearTimeout(this.idle);
    if (!this.timer) this.timer = setInterval(() => this.tick(), 33);
    conn.send(J({ t: "hi", id }));
    if (this.phase === "end" && this.endMsg) conn.send(this.endMsg);
    this.meta();
  }
  onClose(conn) {
    const id = conn.state && conn.state.id, p = this.pl[id];
    if (!p || p.cid !== conn.id) return; // stale socket: page refresh already reconnected
    p.on = false;
    if (this.phase === "lobby" || this.phase === "end") {
      setTimeout(() => { if (this.pl[id] === p && !p.on && (this.phase === "lobby" || this.phase === "end")) { delete this.pl[id]; this.order = this.order.filter(x => x !== id); this.meta(); } }, 5000);
    }
    if (this.online() === 0) {
      clearInterval(this.timer); this.timer = null;
      this.idle = setTimeout(() => { this.pl = {}; this.order = []; this.init(); }, 30000);
    }
    this.meta();
  }
  onMessage(raw, conn) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    const p = this.pl[conn.state && conn.state.id]; if (!p) return;
    if (m.t === "in") p.in = m;
    else if (m.t === "emote") this.room.broadcast(J({ t: "emote", id: p.id, e: m.e | 0 }));
    else if (m.t === "start" && p.id === this.host && this.phase === "lobby") this.startMatch(conn);
    else if (m.t === "rematch" && this.phase === "end") this.startMatch(conn);
  }
  startMatch(conn) {
    const n = this.order.length;
    if (n !== 2 && n !== 4) return conn.send(J({ t: "toast", m: "Need 2 players (1v1) or 4 players (2v2)" }));
    this.order.forEach((id, i) => { const p = this.pl[id]; p.team = i % 2; Object.assign(p, { kills: 0, deaths: 0, shots: 0, hits: 0, dashes: 0, lvl: 0 }); });
    this.sc = [0, 0]; this.rd = 0; this.mode = rand(MODES); this.map = rand(MAP_KEYS); this.endMsg = null;
    this.startRound();
  }
  weaponFor(p) { return this.mode.gun ? GUN_ORDER[Math.min(p.lvl, 3)] : this.mode.w >= 0 ? this.mode.w : this.rw; }
  startRound() {
    this.rd++; this.bul = []; this.rw = Math.floor(Math.random() * 4);
    const cnt = [0, 0];
    for (const id of this.order) {
      const p = this.pl[id], s = MAPS[this.map].spawns[p.team][cnt[p.team]++ % 2];
      p.x = s[0]; p.y = s[1]; p.aim = p.team ? Math.PI : 0; p.hp = 100; p.alive = true; p.rlu = 0; p.ns = 0;
      p.sp = this.mode.chaos ? 0.7 + Math.random() * 0.8 : 1; p.dm = this.mode.chaos ? 0.6 + Math.random() * 1.2 : 1;
      p.w = this.weaponFor(p); p.ammo = WEAPONS[p.w].mag;
    }
    this.phase = "count"; this.until = Date.now() + 2000; this.meta();
  }
  tick() {
    if (this.phase === "lobby") return;
    const t = Date.now();
    if (this.phase === "count" && t >= this.until) { this.phase = "play"; this.until = t + 40000; this.meta(); }
    else if (this.phase === "between" && t >= this.until) { (this.sc[0] >= 3 || this.sc[1] >= 3) ? this.endMatch() : this.startRound(); }
    if (this.phase === "play") this.step(t);
    const ev = this.ev; this.ev = [];
    this.room.broadcast(J({ t: "s", ph: this.phase, tl: Math.max(0, this.until - t), sc: this.sc, rd: this.rd, mode: this.mode.n, map: this.map,
      e: ev, b: this.bul.map(b => [b.x | 0, b.y | 0, b.vx | 0, b.vy | 0, b.w]),
      p: this.order.map(i => { const p = this.pl[i]; return [i, p.x | 0, p.y | 0, +p.aim.toFixed(2), Math.max(0, p.hp | 0), p.w, p.ammo, p.team, p.alive ? 1 : 0, p.rlu ? 1 : 0, t < p.du ? 1 : 0]; }) }));
  }
  step(t) {
    const walls = MAPS[this.map].walls;
    for (const id of this.order) {
      const p = this.pl[id]; if (!p.alive) continue;
      const i = p.in, W = WEAPONS[p.w];
      let mx = i.x || 0, my = i.y || 0; const l = Math.hypot(mx, my);
      if (l > 1) { mx /= l; my /= l; }
      p.aim = +i.a || 0;
      if (i.d && t > p.dc) { p.dc = t + 1400; p.du = t + 140; p.dd = l > 0 ? [mx / l, my / l] : [Math.cos(p.aim), Math.sin(p.aim)]; p.dashes++; }
      const dash = t < p.du, sp = dash ? 760 : 235 * p.sp, v = dash ? p.dd : [mx, my];
      move(p, v[0] * sp * DT, v[1] * sp * DT, walls);
      if (i.r && p.ammo < W.mag && !p.rlu && !this.mode.inf) p.rlu = t + W.rl;
      if (p.rlu && t >= p.rlu) { p.ammo = W.mag; p.rlu = 0; }
      if (i.s && t >= p.ns && !p.rlu && p.ammo > 0) {
        p.ns = t + W.rate; p.shots++;
        if (!this.mode.inf) { p.ammo--; if (p.ammo === 0) p.rlu = t + W.rl; }
        for (let k = 0; k < W.pel; k++) {
          const a = p.aim + (Math.random() - 0.5) * 2 * W.spr, s = W.sp * (this.mode.bs || 1);
          this.bul.push({ x: p.x + Math.cos(p.aim) * (R + 4), y: p.y + Math.sin(p.aim) * (R + 4), vx: Math.cos(a) * s, vy: Math.sin(a) * s,
            life: W.life / (this.mode.bs || 1), o: p.id, team: p.team, dmg: W.dmg * p.dm, w: p.w });
        }
      }
    }
    this.bul = this.bul.filter(b => {
      const n = Math.ceil(Math.hypot(b.vx, b.vy) * DT / 8);
      for (let s = 0; s < n; s++) {
        b.x += b.vx * DT / n; b.y += b.vy * DT / n;
        if (b.x < 0 || b.x > 800 || b.y < 0 || b.y > 500 || inWall(b.x, b.y, walls)) return false;
        for (const id of this.order) { const q = this.pl[id]; if (q.alive && q.team !== b.team && Math.hypot(q.x - b.x, q.y - b.y) < R + 4) { this.hit(b, q); return false; } }
      }
      b.life -= DT; return b.life > 0;
    });
    if (this.phase !== "play") return;
    const al = [0, 0], hp = [0, 0];
    for (const id of this.order) { const p = this.pl[id]; if (p.alive) { al[p.team]++; hp[p.team] += p.hp; } }
    if (!al[0] || !al[1]) this.endRound(al[0] ? 0 : al[1] ? 1 : -1);
    else if (t >= this.until) this.endRound(hp[0] > hp[1] ? 0 : hp[1] > hp[0] ? 1 : -1);
  }
  hit(b, q) {
    const o = this.pl[b.o]; o.hits++;
    q.hp -= this.mode.dmg || b.dmg;
    this.ev.push({ t: "hit", x: b.x | 0, y: b.y | 0, c: WEAPONS[b.w].c });
    if (q.hp <= 0) {
      q.alive = false; q.deaths++; o.kills++;
      if (this.mode.gun) { o.lvl++; o.w = GUN_ORDER[Math.min(o.lvl, 3)]; o.ammo = WEAPONS[o.w].mag; o.rlu = 0; }
      this.ev.push({ t: "kill", x: q.x | 0, y: q.y | 0, team: q.team, by: o.name, to: q.name, taunt: rand(TAUNTS) });
    }
  }
  endRound(w) { if (w >= 0) this.sc[w]++; this.phase = "between"; this.until = Date.now() + 2800; this.ev.push({ t: "round", w, sc: this.sc.slice() }); this.meta(); }
  endMatch() {
    const win = this.sc[0] > this.sc[1] ? 0 : 1, ps = this.order.map(i => this.pl[i]);
    for (const p of ps) { if (p.team === win) { p.wins++; p.streak++; this.lb[p.name] = (this.lb[p.name] || 0) + 1; } else p.streak = 0; }
    const best = f => ps.reduce((a, b) => (f(b) > f(a) ? b : a), ps[0]);
    const mvp = best(p => p.kills * 100 + p.hits), titles = [];
    const dummy = best(p => p.deaths); if (dummy.deaths) titles.push(`${dummy.name}: Professional Target Dummy (${dummy.deaths} deaths)`);
    const cardio = best(p => p.dashes); if (cardio.dashes) titles.push(`${cardio.name}: Cardio Champion (${cardio.dashes} dashes)`);
    const sh = ps.filter(p => p.shots > 5), whiff = sh.length && sh.reduce((a, b) => (b.hits / b.shots < a.hits / a.shots ? b : a));
    if (whiff) titles.push(`${whiff.name}: Couldn't hit the floor (${Math.round(100 * whiff.hits / whiff.shots)}% accuracy)`);
    this.phase = "end";
    this.endMsg = J({ t: "end", win, mvp: mvp.name, sc: this.sc, titles,
      stats: ps.map(p => ({ name: p.name, team: p.team, kills: p.kills, deaths: p.deaths, shots: p.shots, hits: p.hits, streak: p.streak })) });
    this.room.broadcast(this.endMsg); this.meta();
  }
}
