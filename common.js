export const W = 800, H = 500, R = 14;
export const WEAPONS = [
  { n: "PISTOL",  dmg: 22, rate: 320, mag: 12, rl: 900,  sp: 640,  pel: 1, spr: 0.03, life: 1.2,  c: 0x00e5ff },
  { n: "SHOTGUN", dmg: 13, rate: 800, mag: 4,  rl: 1300, sp: 560,  pel: 7, spr: 0.38, life: 0.38, c: 0xffb300 },
  { n: "LASER",   dmg: 55, rate: 850, mag: 4,  rl: 1200, sp: 1500, pel: 1, spr: 0,    life: 1.2,  c: 0xff3d71 },
  { n: "SMG",     dmg: 8,  rate: 75,  mag: 32, rl: 1100, sp: 680,  pel: 1, spr: 0.13, life: 0.8,  c: 0x76ff03 }
];
export const GUN_ORDER = [0, 1, 3, 2];
export const MODES = [
  { n: "CLASSIC",      d: "Random gun every round", w: -1 },
  { n: "GUN GAME",     d: "Every elimination swaps your gun", gun: 1 },
  { n: "ONE SHOT",     d: "Everyone dies in one hit", w: -1, dmg: 999 },
  { n: "CHAOS",        d: "Random speed & damage per round", w: -1, chaos: 1 },
  { n: "SHOTGUN ONLY", d: "Close-range madness", w: 1 },
  { n: "DODGE",        d: "Slow bullets. One hit. Don't get hit.", w: 0, dmg: 999, bs: 0.4, inf: 1 }
];
export const NAMES = ["Sir Bonks-a-Lot","Captain Wobble","Noodle Sniper","Gary the Goose","Turbo Toast","Sneaky Pickle","Lord Dashington","Banana Bandit","Professor Pew","Dizzy Dumpling","Waffle Warrior","Crispy Potato"];
export const TAUNTS = ["Skill issue.","Sit down, noodle.","Did you blink?","Too easy!","Gottem!","Have you tried dodging?","Even my cat aims better.","Pew pew, you're through!","Bonk!","That was embarrassing. For you."];
export const POPS = ["BONK!","SPLAT!","OOF!","YEET!","BOOP!","POOF!","WHOOPS!"];
export const EMOTES = ["😂", "GG", "😡", "👋"];
const SP = [[[60,200],[60,300]],[[740,200],[740,300]]];
// walls: [x, y, w, h, label?]
export const MAPS = {
  neon: { n: "NEON ARENA", bg: 0x120a2e, grid: 0x2a1a5e, wall: 0xff2bd6, spawns: SP,
    walls: [[380,170,40,160],[200,90,70,40],[200,370,70,40],[530,90,70,40],[530,370,70,40],[290,235,40,30],[470,235,40,30]] },
  office: { n: "OFFICE CHAOS", bg: 0x10243a, grid: 0x1b3a5a, wall: 0x2bffd0, spawns: SP,
    walls: [[200,60,120,40,"DESK"],[480,60,120,40,"DESK"],[200,400,120,40,"DESK"],[480,400,120,40,"DESK"],[380,200,40,100,"COPIER"],[160,230,40,40,"PLANT"],[600,230,40,40,"PLANT"]] },
  warehouse: { n: "TINY WAREHOUSE", bg: 0x2a1c10, grid: 0x3d2a18, wall: 0xffb300, spawns: SP,
    walls: [[170,100,60,60,"CRATE"],[170,340,60,60,"CRATE"],[570,100,60,60,"CRATE"],[570,340,60,60,"CRATE"],[370,60,60,50,"CRATE"],[370,390,60,50,"CRATE"],[330,230,140,40,"PALLET"]] },
  classroom: { n: "CLASSROOM ARENA", bg: 0x1a2a1a, grid: 0x2a402a, wall: 0xb6ff3d, spawns: SP,
    walls: [[250,0,300,16,"WHITEBOARD"],[350,60,100,34,"TEACHER"],
      [170,180,70,34,"DESK"],[300,180,70,34,"DESK"],[430,180,70,34,"DESK"],[560,180,70,34,"DESK"],
      [170,290,70,34,"DESK"],[300,290,70,34,"DESK"],[430,290,70,34,"DESK"],[560,290,70,34,"DESK"],
      [710,40,60,90,"CLOSET"],[40,420,40,40,"PLANT"],[350,430,100,30,"BACKPACKS"]] }
};
export const MAP_KEYS = Object.keys(MAPS);
export function pushOut(p, walls) {
  for (const [x, y, w, h] of walls) {
    const cx = Math.max(x, Math.min(p.x, x + w)), cy = Math.max(y, Math.min(p.y, y + h));
    const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
    if (d < R) { if (d === 0) p.y = y - R; else { p.x += dx / d * (R - d); p.y += dy / d * (R - d); } }
  }
}
export function move(p, dx, dy, walls) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
  for (let i = 0; i < n; i++) {
    p.x = Math.max(R, Math.min(W - R, p.x + dx / n));
    p.y = Math.max(R, Math.min(H - R, p.y + dy / n));
    pushOut(p, walls);
  }
}
export const inWall = (x, y, walls) => walls.some(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h);
