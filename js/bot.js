// Bot játékos: célpontot választ, majd egy valódi táblamodellre "dob" szórással.

import { suggestCheckout, isX01, cricketTargets, clockTargets, roundTarget, fullboardTargets, fullboardIndex } from './engine.js';

// Három szint, Panni referencia-appjának (DartBot / Rookie–GrandMaster–Legendary) statisztikái alapján.
// A szórás (mm) játékmódonként külön: sigma = Cricket és Körbe, sigmaX01 = 501/301.
// - Könnyű  ≈ könnyű gép:  Cricket MPR ~1,0 · 501 átlag ~20
// - Közepes ≈ közepes gép: Cricket MPR ~1,9 · 501 átlag ~32
// - Nehéz   ≈ nehéz gép (DartBot 1, 41,7): 501 átlag ~42 · Cricket MPR ~2,75 (becslés)
// A kulcsok (kezdo, profi, bajnok) a régi mentett botok miatt maradtak; a régi "halado" a Közepesre esik.
export const BOT_LEVELS = [
  { key: 'kezdo', label: 'Könnyű', sigma: 41, sigmaX01: 52 },
  { key: 'profi', label: 'Közepes', sigma: 22, sigmaX01: 30 },
  { key: 'bajnok', label: 'Nehéz', sigma: 15, sigmaX01: 21 },
];

export function botLevel(key) {
  return BOT_LEVELS.find((l) => l.key === key) || BOT_LEVELS[1]; // ismeretlen (pl. régi "halado") → Közepes
}

// Szabványos tábla (mm): szektorok az óramutató járásával, a 20-as felül.
const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const R = { bull: 6.35, outer: 15.9, tripleIn: 99, tripleOut: 107, doubleIn: 162, doubleOut: 170 };

function segmentAngle(seg) {
  // 0° = felfelé, óramutató szerint nő
  return ORDER.indexOf(seg) * 18;
}

function aimPoint(dart) {
  if (dart.seg === 25) return { x: 0, y: 0 };
  const r = dart.mult === 3 ? 103 : dart.mult === 2 ? 166 : 58; // szimpla: a nagy belső mező
  const a = (segmentAngle(dart.seg) * Math.PI) / 180;
  return { x: r * Math.sin(a), y: r * Math.cos(a) };
}

export function hitAt(x, y) {
  const r = Math.hypot(x, y);
  if (r <= R.bull) return { seg: 25, mult: 2 };
  if (r <= R.outer) return { seg: 25, mult: 1 };
  if (r > R.doubleOut) return { seg: 0, mult: 0 };
  let deg = (Math.atan2(x, y) * 180) / Math.PI;
  if (deg < 0) deg += 360;
  const seg = ORDER[Math.floor(((deg + 9) % 360) / 18)];
  const mult = r >= R.doubleIn ? 2 : r >= R.tripleIn && r <= R.tripleOut ? 3 : 1;
  return { seg, mult };
}

function gauss(rng) {
  let u = 0;
  while (u === 0) u = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

export function throwAt(aim, sigma, rng = Math.random) {
  const p = aimPoint(aim);
  return hitAt(p.x + gauss(rng) * sigma, p.y + gauss(rng) * sigma);
}

const LABEL_TO_DART = (label) => {
  if (label === 'Bull') return { seg: 25, mult: 2 };
  if (label === '25') return { seg: 25, mult: 1 };
  const m = /^([TD]?)(\d+)$/.exec(label);
  return { seg: Number(m[2]), mult: m[1] === 'T' ? 3 : m[1] === 'D' ? 2 : 1 };
};

// Hova céloz a bot az adott állásban?
export function chooseAim(match, levelKey, rng = Math.random) {
  const c = match.config;
  const leg = match.leg;
  const p = leg.current;
  const strong = levelKey === 'profi' || levelKey === 'bajnok';

  if (isX01(c.mode) || c.mode === 'co121') {
    const rem = leg.remaining[p];
    const left = c.mode === 'co121' ? Math.min(3 - leg.turn.length, 9 - leg.attemptDarts[p]) : 3 - leg.turn.length;
    const doubleOut = c.mode === 'co121' ? true : c.doubleOut;
    const co = suggestCheckout(rem, left, doubleOut);
    if (co) return LABEL_TO_DART(co[0]);
    if (rem > 60) return { seg: 20, mult: 3 };
    // Előkészítés: olyan szimpla, ami után jó kiszálló marad
    for (const s of [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]) {
      const after = rem - s;
      if (after >= 2 && suggestCheckout(after, 1, doubleOut)) return { seg: s, mult: 1 };
    }
    return { seg: 20, mult: 1 };
  }

  if (c.mode === 'cricket') {
    const n = c.players.length;
    const mine = leg.marks[p];
    const othersOpen = (t) => leg.marks.some((m, i) => i !== p && !match.out[i] && m[t] < 3);
    const CRICKET_TARGETS = cricketTargets(c);
    const others = leg.points.filter((_, i) => i !== p && !match.out[i]);
    // Normálban a lemaradó gyűjt pontot; cut-throatban az, akinek több pontja van (a többieknek ad)
    const behind = n > 1 && (c.cutthroat ? leg.points[p] > Math.min(...others) : leg.points[p] < Math.max(...others, 0));
    const aimAt = (t) => (t === 25 ? { seg: 25, mult: 2 } : { seg: t, mult: 3 });
    // Súlyozott véletlen választás, hogy ne sorban (20, 19, 18…) dobjon
    const pick = (list, weight) => {
      const ws = list.map(weight);
      let r = rng() * ws.reduce((a, b) => a + b, 0);
      for (let k = 0; k < list.length; k++) { r -= ws[k]; if (r <= 0) return list[k]; }
      return list[list.length - 1];
    };
    const value = (t) => (t === 25 ? 0.7 : 0.6 + (t - 15) / 10);
    // Ha le vagyunk maradva, pontot gyűjtünk egy nálunk lezárt, másnál nyitott számon
    const scoring = CRICKET_TARGETS.filter((t) => mine[t] >= 3 && othersOpen(t));
    if (behind && scoring.length) return aimAt(pick(scoring, value));
    // Ha a körben már elkezdett számra dobott, általában azt folytatja
    const lastDart = leg.turn[leg.turn.length - 1];
    if (lastDart && CRICKET_TARGETS.includes(lastDart.seg) && mine[lastDart.seg] < 3 && rng() < 0.7) return aimAt(lastDart.seg);
    const open = CRICKET_TARGETS.filter((t) => mine[t] < 3);
    if (open.length) return aimAt(pick(open, (t) => value(t) * (1 + mine[t] * 1.5)));
    if (scoring.length) return aimAt(pick(scoring, value));
    return aimAt(20);
  }


  if (c.mode === 'killer') {
    const nums = c.killerNums || c.players.map((_, i) => i + 1);
    if (!leg.killer[p]) return { seg: nums[p], mult: 2 };
    // A legkevesebb életű ellenfélre dob
    let tgt = null;
    c.players.forEach((_, i) => {
      if (i === p || match.out[i] || leg.elim[i]) return;
      if (tgt === null || leg.lives[i] < leg.lives[tgt]) tgt = i;
    });
    return { seg: nums[tgt ?? p], mult: 2 };
  }
  if (c.mode === 'highscore') return { seg: 20, mult: 3 };
  if (c.mode === 'shanghai' || c.mode === 'golf') return { seg: roundTarget(match, p), mult: 3 };
  if (c.mode === 'bob27') return { seg: roundTarget(match, p), mult: 2 };
  if (c.mode === 'halve') {
    const t = roundTarget(match, p);
    if (t === 'D') return { seg: 20, mult: 2 };
    if (t === 'T') return { seg: 20, mult: 3 };
    if (t === 'B') return { seg: 25, mult: 2 };
    return { seg: t, mult: 3 };
  }

  // Teljes tábla: egy még hiányzó mezőre céloz (a tripla/dupla mezőkre szívesebben, mert azok nehezebbek)
  if (c.mode === 'fullboard') {
    const left = fullboardTargets(c).filter((t) => !leg.hits[p][fullboardIndex(c, t)]);
    const hard = left.filter((t) => t.mult > 1);
    const pool = hard.length && rng() < 0.6 ? hard : left;
    return pool[Math.floor(rng() * pool.length)] || { seg: 20, mult: 1 };
  }
  // Dupla / tripla körbe
  if (c.mode === 'dtclock') {
    const t = clockTargets(c)[leg.pos[p]];
    return t === 50 ? { seg: 25, mult: 2 } : { seg: t, mult: c.dtMult || 2 };
  }
  // Körbe
  const target = clockTargets(c)[leg.pos[p]];
  if (target === 25 || target === 50) return { seg: 25, mult: 2 };
  return { seg: target, mult: strong ? 3 : 1 };
}

export function botDart(match, levelKey, rng = Math.random) {
  const aim = chooseAim(match, levelKey, rng);
  const lvl = botLevel(levelKey);
  const mode = match.config.mode;
  const x01like = isX01(mode) || mode === 'co121' || mode === 'highscore';
  return throwAt(aim, x01like ? lvl.sigmaX01 : lvl.sigma, rng);
}
