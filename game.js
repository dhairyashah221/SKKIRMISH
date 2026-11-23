import Phaser from "phaser";
import { MAPS, MODES, WEAPONS, EMOTES, POPS, W, H, R } from "../shared/common.js";
const TEAM = [0x00e5ff, 0xff3d9a];

export function startGame(parent, net) {
  class Arena extends Phaser.Scene {
    create() {
      this.bgG = this.add.graphics(); this.g = this.add.graphics().setDepth(2); this.labels = []; this.curMap = null;
      this.disp = {}; this.txt = {}; this.emo = {}; this.parts = []; this.lastSend = 0; this.roundMsg = ""; this.roundUntil = 0; this.tauntUntil = 0;
      this.k = this.input.keyboard.addKeys("W,A,S,D,SHIFT,R,ONE,TWO,THREE,FOUR");
      this.input.mouse.disableContextMenu();
      const f = (size, y) => this.add.text(W / 2, y, "", { fontFamily: "monospace", fontStyle: "bold", fontSize: size, color: "#fff", stroke: "#000", strokeThickness: 5, align: "center" }).setOrigin(0.5, 0).setDepth(10);
      this.hud = f("22px", 6); this.sub = f("13px", 36); this.banner = f("46px", H / 2 - 70); this.bsub = f("16px", H / 2 + 10); this.taunt = f("16px", H - 62);
      this.ammoT = this.add.text(12, H - 28, "", { fontFamily: "monospace", fontStyle: "bold", fontSize: "16px", color: "#fff", stroke: "#000", strokeThickness: 4 }).setDepth(10);
    }
    drawMap(key) {
      const m = MAPS[key]; this.curMap = key; this.bgG.clear(); this.labels.forEach(l => l.destroy()); this.labels = [];
      this.bgG.fillStyle(m.bg).fillRect(0, 0, W, H).lineStyle(1, m.grid, 1);
      for (let x = 0; x <= W; x += 40) this.bgG.lineBetween(x, 0, x, H);
      for (let y = 0; y <= H; y += 40) this.bgG.lineBetween(0, y, W, y);
      for (const [x, y, w, h, l] of m.walls) {
        this.bgG.fillStyle(m.wall, 0.22).fillRect(x, y, w, h).lineStyle(3, m.wall, 1).strokeRect(x, y, w, h);
        if (l) this.labels.push(this.add.text(x + w / 2, y + h / 2, l, { fontFamily: "monospace", fontSize: "9px", color: "#fff" }).setOrigin(0.5).setAlpha(0.7));
      }
      this.bgG.lineStyle(4, m.wall, 1).strokeRect(2, 2, W - 4, H - 4);
    }
    T(id) { return this.txt[id] || (this.txt[id] = this.add.text(0, 0, "", { fontFamily: "monospace", fontSize: "11px", color: "#fff", stroke: "#000", strokeThickness: 3 }).setOrigin(0.5).setDepth(5)); }
    burst(x, y, c, n, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = Math.random() * sp; this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 0.5 + Math.random() * 0.5, c, s: 2 + Math.random() * 4 }); } }
    pop(x, y, s, size = "24px") { const t = this.add.text(x, y, s, { fontFamily: "monospace", fontStyle: "bold", fontSize: size, color: "#ffe14d", stroke: "#000", strokeThickness: 5 }).setOrigin(0.5).setDepth(9); this.tweens.add({ targets: t, y: y - 50, alpha: 0, scale: 1.5, duration: 900, onComplete: () => t.destroy() }); }
    myTeam() { const s = net.snap; const m = s && s.p.find(e => e[0] === net.me); return m ? m[7] : 0; }
    fx(e) {
      if (e.t === "hit") this.burst(e.x, e.y, e.c, 6, 140);
      else if (e.t === "kill") {
        const c = TEAM[e.team]; this.burst(e.x, e.y, c, 30, 280); this.burst(e.x, e.y, 0xffe14d, 14, 200);
        this.pop(e.x, e.y - 10, POPS[Math.random() * POPS.length | 0]); this.cameras.main.shake(160, 0.006);
        this.taunt.setText(`${e.by}: "${e.taunt}"`); this.tauntUntil = this.time.now + 2200;
      } else if (e.t === "round") { const mt = this.myTeam(); this.roundMsg = e.w < 0 ? "DRAW!" : e.w === mt ? "ROUND WON!" : "ROUND LOST"; }
    }
    update(time, dt) {
      const s = net.snap, now = performance.now();
      const key = (s && s.map) || "neon"; if (key !== this.curMap) this.drawMap(key);
      while (net.fx.length) this.fx(net.fx.shift());
      while (net.emotes.length) { const e = net.emotes.shift(); this.emo[e.id] = { s: EMOTES[e.e] || "?", u: time + 1600 }; }
      const g = this.g; g.clear();
      this.banner.setText(""); this.bsub.setText(""); this.hud.setText(""); this.sub.setText(""); this.ammoT.setText("");
      if (this.tauntUntil < time) this.taunt.setText("");
      if (!s) { this.banner.setText("SKRRIMISH"); return; }
      const names = {}; (net.meta ? net.meta.players : []).forEach(p => (names[p.id] = p.name));
      const k = Math.min(1, dt / 55), el = (now - net.snapAt) / 1000;
      let me = null;
      for (const [id, x, y, aim, hp, w, ammo, team, alive, rl, dash] of s.p) {
        const d = this.disp[id] || (this.disp[id] = { x, y });
        d.x += (x - d.x) * k; d.y += (y - d.y) * k;
        const t = this.T(id), em = this.emo[id];
        if (id === net.me) me = { d, hp, w, ammo, rl, alive, team };
        if (!alive) { t.setVisible(false); continue; }
        if (dash) { g.fillStyle(TEAM[team], 0.25).fillCircle(d.x - Math.cos(aim) * 14, d.y - Math.sin(aim) * 14, R); }
        g.lineStyle(6, WEAPONS[w].c, 1).lineBetween(d.x, d.y, d.x + Math.cos(aim) * (R + 10), d.y + Math.sin(aim) * (R + 10));
        g.fillStyle(TEAM[team]).fillCircle(d.x, d.y, R).lineStyle(2, id === net.me ? 0xffffff : 0x000000, 1).strokeCircle(d.x, d.y, R);
        const ex = Math.cos(aim) * 4, ey = Math.sin(aim) * 4;
        g.fillStyle(0xffffff).fillCircle(d.x - 4, d.y - 3, 4).fillCircle(d.x + 4, d.y - 3, 4).fillStyle(0x000000).fillCircle(d.x - 4 + ex / 2, d.y - 3 + ey / 2, 2).fillCircle(d.x + 4 + ex / 2, d.y - 3 + ey / 2, 2);
        g.fillStyle(0x000000, 0.6).fillRect(d.x - 16, d.y - 28, 32, 5).fillStyle(hp > 40 ? 0x76ff03 : 0xff3d71).fillRect(d.x - 16, d.y - 28, 32 * Math.min(1, hp / 100), 5);
        t.setVisible(true).setPosition(d.x, d.y - 38).setText(em && em.u > time ? em.s : names[id] || "");
        if (em && em.u > time) t.setFontSize("20px"); else t.setFontSize("11px");
      }
      for (const [x, y, vx, vy, w] of s.b) { g.fillStyle(WEAPONS[w].c).fillCircle(x + vx * el, y + vy * el, w === 2 ? 5 : 4); }
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i]; p.l -= dt / 1000; if (p.l <= 0) { this.parts.splice(i, 1); continue; }
        p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; g.fillStyle(p.c, Math.min(1, p.l * 2)).fillRect(p.x, p.y, p.s, p.s);
      }
      this.hud.setText(`${s.sc[0]}  :  ${s.sc[1]}    ${Math.ceil(s.tl / 1000)}s`.replace(/ \d+s$/, s.ph === "play" ? "$&" : ""));
      this.sub.setText(`${s.mode}  ·  ROUND ${s.rd}  ·  ${me ? (me.team ? "YOU ARE PINK" : "YOU ARE CYAN") : ""}`);
      if (s.ph === "count") { this.banner.setText(Math.ceil(s.tl / 1000) > 0 && s.tl > 300 ? String(Math.ceil(s.tl / 1000)) : "GO!"); this.bsub.setText(MODES.find(m => m.n === s.mode).d); }
      else if (s.ph === "between") this.banner.setText(this.roundMsg);
      if (me) {
        const W_ = WEAPONS[me.w]; this.ammoT.setText(me.alive ? `${W_.n}  ${me.ammo}/${W_.mag}${me.rl ? "  RELOADING" : ""}` : "ELIMINATED — spectating");
        // input
        const pt = this.input.activePointer, kk = this.k, ang = Math.atan2(pt.worldY - me.d.y, pt.worldX - me.d.x);
        if (time - this.lastSend > 33) {
          this.lastSend = time;
          net.send({ t: "in", x: (kk.D.isDown ? 1 : 0) - (kk.A.isDown ? 1 : 0), y: (kk.S.isDown ? 1 : 0) - (kk.W.isDown ? 1 : 0), a: +ang.toFixed(2), s: pt.isDown, d: kk.SHIFT.isDown, r: kk.R.isDown });
        }
      }
      ["ONE", "TWO", "THREE", "FOUR"].forEach((n, i) => { if (Phaser.Input.Keyboard.JustDown(this.k[n])) net.send({ t: "emote", e: i }); });
    }
  }
  return new Phaser.Game({ type: Phaser.AUTO, parent, width: W, height: H, backgroundColor: "#0b0b1a", fps: { target: 60 },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: Arena });
}
