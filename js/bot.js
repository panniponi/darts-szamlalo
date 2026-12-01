// Bot játékos: célpontot választ, majd egy valódi táblamodellre "dob" szórással.

import { suggestCheckout, isX01, CRICKET_TARGETS, clockTargets } from './engine.js';

// A szórás (mm) a 3 nyilas átlagra hangolva: kb. 20 / 42 / 60 / 71.
export const BOT_LEVELS = [
  { key: 'kezdo', label: 'Kezdő', sigma: 55 },
  { key: 'halado', label: 'Haladó', sigma: 24 },
  { key: 'profi', label: 'Profi', sigma: 15.5 },
  { key: 'bajnok', label: 'Bajnok', sigma: 12 },
];

export function botLevel(key) {
  return BOT_LEVELS.find((l) => l.key === key) || BOT_LEVELS[1];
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
export function chooseAim(match, levelKey) {
  const c = match.config;
  const leg = match.leg;
  const p = leg.current;
  const strong = levelKey === 'profi' || levelKey === 'bajnok';

  if (isX01(c.mode)) {
    const rem = leg.remaining[p];
    const left = 3 - leg.turn.length;
    const co = suggestCheckout(rem, left, c.doubleOut);
    if (co) return LABEL_TO_DART(co[0]);
    if (rem > 60) return { seg: 20, mult: 3 };
    // Előkészítés: olyan szimpla, ami után jó kiszálló marad
    for (const s of [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]) {
      const after = rem - s;
      if (after >= 2 && suggestCheckout(after, 1, c.doubleOut)) return { seg: s, mult: 1 };
    }
    return { seg: 20, mult: 1 };
  }

  if (c.mode === 'cricket') {
    const n = c.players.length;
    const mine = leg.marks[p];
    const othersOpen = (t) => leg.marks.some((m, i) => i !== p && !match.out[i] && m[t] < 3);
    const best = Math.max(...leg.points.filter((_, i) => i !== p && !match.out[i]), 0);
    const behind = n > 1 && leg.points[p] < best;
    // Ha le vagyunk maradva, pontot gyűjtünk egy már lezárt, de másnál nyitott számon
    if (behind) {
      const score = CRICKET_TARGETS.find((t) => mine[t] >= 3 && othersOpen(t));
      if (score) return score === 25 ? { seg: 25, mult: 2 } : { seg: score, mult: 3 };
    }
    const open = CRICKET_TARGETS.find((t) => mine[t] < 3);
    if (open) return open === 25 ? { seg: 25, mult: 2 } : { seg: open, mult: 3 };
    const score = CRICKET_TARGETS.find((t) => othersOpen(t));
    if (score) return score === 25 ? { seg: 25, mult: 2 } : { seg: score, mult: 3 };
    return { seg: 20, mult: 3 };
  }

  // Körbe
  const target = clockTargets(c)[leg.pos[p]];
  if (target === 25 || target === 50) return { seg: 25, mult: 2 };
  return { seg: target, mult: strong ? 3 : 1 };
}

export function botDart(match, levelKey, rng = Math.random) {
  const aim = chooseAim(match, levelKey);
  return throwAt(aim, botLevel(levelKey).sigma, rng);
}
