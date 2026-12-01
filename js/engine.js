// Darts szabálymotor: 501/301, Cricket (pontgyűjtős), Körbe.
// A meccs állapotát mindig a dobások listájából számoljuk újra (replay),
// így a visszavonás egyszerűen az utolsó dobás törlése.

export const CRICKET_TARGETS = [20, 19, 18, 17, 16, 15, 25];
export const CLOCK_TARGETS = [...Array.from({ length: 20 }, (_, i) => i + 1), 25];
export const CLOCK_TARGETS_50 = [...CLOCK_TARGETS, 50];

// Körbe: a "50" (Bull) a végén választható. Ha kell, a 25 kihagyható, az 50 nem.
export function clockTargets(config) {
  return config.clockBull ? CLOCK_TARGETS_50 : CLOCK_TARGETS;
}

export const MODE_LABELS = { 501: '501', 301: '301', cricket: 'Cricket', clock: 'Körbe' };

export function isX01(mode) {
  return mode === '501' || mode === '301';
}

export function statGroup(mode) {
  return isX01(mode) ? 'x01' : mode;
}

export function dartLabel(d) {
  if (!d || d.seg === 0) return '0';
  if (d.seg === 25) return d.mult === 2 ? 'Bull' : '25';
  return (d.mult === 3 ? 'T' : d.mult === 2 ? 'D' : '') + d.seg;
}

export function isValidDart(d) {
  if (!d) return false;
  if (d.seg === 0) return d.mult === 0;
  if (d.seg === 25) return d.mult === 1 || d.mult === 2;
  return Number.isInteger(d.seg) && d.seg >= 1 && d.seg <= 20 && [1, 2, 3].includes(d.mult);
}

// ---------- Kiszálló ----------

const ALL_DARTS = (() => {
  const list = [];
  for (let s = 20; s >= 1; s--) list.push({ seg: s, mult: 3 });
  list.push({ seg: 25, mult: 1 }, { seg: 25, mult: 2 });
  for (let s = 20; s >= 1; s--) list.push({ seg: s, mult: 1 });
  for (let s = 20; s >= 1; s--) list.push({ seg: s, mult: 2 });
  return list;
})();

const GOOD_DOUBLES = [20, 16];
const OK_DOUBLES = [18, 10, 12, 8];

function setupCost(d) {
  if (d.mult === 3) return d.seg >= 15 ? 1 : 2;
  if (d.mult === 1 && d.seg !== 25) return 1;
  if (d.seg === 25) return 2;
  return 3; // dupla előkészítésre
}

function finishCost(d, doubleOut) {
  if (!doubleOut) return d.mult === 1 ? 0 : 1;
  if (d.seg === 25) return 2;
  if (GOOD_DOUBLES.includes(d.seg)) return 0;
  if (OK_DOUBLES.includes(d.seg)) return 1;
  return d.seg >= 4 ? 2 : 4;
}

function canFinishWith(d, rem, doubleOut) {
  if (d.seg * d.mult !== rem) return false;
  return doubleOut ? d.mult === 2 : true;
}

export function canFinishOneDart(rem, doubleOut) {
  return ALL_DARTS.some((d) => canFinishWith(d, rem, doubleOut));
}

// Legrövidebb, majd "legkényelmesebb" kiszálló a hátralévő nyilakkal.
export function suggestCheckout(rem, dartsLeft = 3, doubleOut = true) {
  if (rem <= 0 || dartsLeft <= 0) return null;
  if (rem > (doubleOut ? 170 : 180)) return null;
  for (let n = 1; n <= dartsLeft; n++) {
    let best = null;
    const walk = (left, path, cost) => {
      if (path.length === n - 1) {
        for (const d of ALL_DARTS) {
          if (canFinishWith(d, left, doubleOut)) {
            const c = cost + finishCost(d, doubleOut);
            if (!best || c < best.cost) best = { cost: c, path: [...path, d] };
          }
        }
        return;
      }
      for (const d of ALL_DARTS) {
        const v = d.seg * d.mult;
        const after = left - v;
        if (after < 2 && doubleOut) continue;
        if (after < 1) continue;
        walk(after, [...path, d], cost + setupCost(d));
      }
    };
    walk(rem, [], 0);
    if (best) return best.path.map(dartLabel);
  }
  return null;
}

// ---------- Meccs ----------

function emptyStats() {
  return {
    darts: 0, points: 0, turns: 0, highTurn: 0, t100: 0, t140: 0, t180: 0,
    coAttempts: 0, coHits: 0, highCheckout: 0,
    marks: 0, highCricket: 0,
    legsPlayed: 0, legsWon: 0, setsWon: 0, won: false,
  };
}

// A kiszállt játékosokat (out) a kezdésnél és a sorban is átugorjuk.
function nextActive(out, from, n) {
  for (let k = 1; k <= n; k++) {
    const i = (from + k) % n;
    if (!out[i]) return i;
  }
  return from;
}

function newLeg(config, legNo, out = []) {
  const n = config.players.length;
  let starter = legNo % n;
  if (out[starter]) starter = nextActive(out, starter, n);
  const leg = { starter, current: starter, turn: [], turnPoints: 0 };
  if (isX01(config.mode)) {
    leg.remaining = Array(n).fill(Number(config.mode));
    leg.turnStart = Number(config.mode);
  } else if (config.mode === 'cricket') {
    leg.marks = config.players.map(() => Object.fromEntries(CRICKET_TARGETS.map((t) => [t, 0])));
    leg.points = Array(n).fill(0);
  } else {
    leg.pos = Array(n).fill(0);
  }
  return leg;
}

export function createMatch(config) {
  const n = config.players.length;
  return {
    config,
    sets: Array(n).fill(0),
    legs: Array(n).fill(0),
    legNo: 0,
    leg: newLeg(config, 0),
    finished: false,
    winner: null,
    stats: config.players.map(() => emptyStats()),
    lastTurn: null, // az előző kör: { player, darts, score?, bust?, won? }
    out: Array(n).fill(false), // játék közben kiszállt játékosok
    lastTurns: Array(n).fill(null), // játékosonként az előző köre
  };
}

function endTurn(m, events, extra) {
  const leg = m.leg;
  const p = leg.current;
  const n = m.config.players.length;
  const next = nextActive(m.out, p, n);
  events.push({ type: 'turnEnd', player: p, next, darts: leg.turn.slice(), ...extra });
  m.lastTurn = { player: p, darts: leg.turn.slice(), ...extra };
  m.lastTurns[p] = m.lastTurn;
  leg.current = next;
  leg.turn = [];
  leg.turnPoints = 0;
  if (isX01(m.config.mode)) leg.turnStart = leg.remaining[next];
}

function recordX01Turn(st, score) {
  st.turns++;
  st.points += score;
  if (score > st.highTurn) st.highTurn = score;
  if (score === 180) st.t180++;
  else if (score >= 140) st.t140++;
  else if (score >= 100) st.t100++;
}

function winLeg(m, events, p, extra) {
  const { config } = m;
  const n = config.players.length;
  const leg = m.leg;
  for (let i = 0; i < n; i++) {
    m.stats[i].legsPlayed++;
    if (config.mode === 'cricket') {
      m.stats[i].highCricket = Math.max(m.stats[i].highCricket, leg.points[i]);
    }
  }
  m.stats[p].legsWon++;
  m.legs[p]++;
  let setWon = false;
  if (m.legs[p] >= config.legsPerSet) {
    m.sets[p]++;
    m.stats[p].setsWon++;
    m.legs = Array(n).fill(0);
    setWon = true;
  }
  const darts = leg.turn.slice();
  m.lastTurn = { player: p, darts, won: true, ...extra };
  m.lastTurns[p] = m.lastTurn;
  if (m.sets[p] >= config.setsToWin) {
    m.finished = true;
    m.winner = p;
    m.stats[p].won = true;
    events.push({ type: 'matchWon', player: p, darts, ...extra });
    return;
  }
  m.legNo++;
  m.leg = newLeg(config, m.legNo, m.out);
  events.push({ type: 'legWon', player: p, setWon, next: m.leg.current, darts, ...extra });
}

function applyX01(m, d, events) {
  const leg = m.leg;
  const p = leg.current;
  const st = m.stats[p];
  const doubleOut = !!m.config.doubleOut;
  const rem = leg.remaining[p];
  st.darts++;
  if (canFinishOneDart(rem, doubleOut)) st.coAttempts++;
  const nr = rem - d.seg * d.mult;
  const bust = nr < 0 || (doubleOut && nr === 1) || (nr === 0 && doubleOut && d.mult !== 2);
  leg.turn.push(d);
  if (bust) {
    leg.remaining[p] = leg.turnStart;
    recordX01Turn(st, 0);
    endTurn(m, events, { bust: true, score: 0 });
    return;
  }
  leg.remaining[p] = nr;
  const score = leg.turnStart - nr;
  if (nr === 0) {
    recordX01Turn(st, score);
    st.coHits++;
    if (score > st.highCheckout) st.highCheckout = score;
    winLeg(m, events, p, { score, checkout: score });
    return;
  }
  if (leg.turn.length >= 3) {
    recordX01Turn(st, score);
    endTurn(m, events, { bust: false, score });
  }
}

function applyCricket(m, d, events) {
  const leg = m.leg;
  const p = leg.current;
  const st = m.stats[p];
  const n = m.config.players.length;
  st.darts++;
  leg.turn.push(d);
  const allClosed = (t) => leg.marks.every((mk, i) => m.out[i] || mk[t] >= 3);
  const wasDead = CRICKET_TARGETS.includes(d.seg) && allClosed(d.seg);
  if (CRICKET_TARGETS.includes(d.seg)) {
    for (let h = 0; h < d.mult; h++) {
      if (leg.marks[p][d.seg] < 3) {
        leg.marks[p][d.seg]++;
        st.marks++;
      } else {
        let othersOpen = false;
        for (let i = 0; i < n; i++) if (i !== p && !m.out[i] && leg.marks[i][d.seg] < 3) othersOpen = true;
        if (othersOpen) {
          leg.points[p] += d.seg;
          leg.turnPoints += d.seg;
          st.marks++;
        }
      }
    }
  }
  // Egy szám "kimegy", ha ezzel a dobással mindenki lezárta
  if (CRICKET_TARGETS.includes(d.seg) && !wasDead && allClosed(d.seg)) events.push({ type: 'closed', target: d.seg });
  const doneAll = CRICKET_TARGETS.every((t) => leg.marks[p][t] >= 3);
  const best = Math.max(...leg.points.filter((_, i) => i !== p && !m.out[i]), 0);
  if (doneAll && leg.points[p] >= best) {
    winLeg(m, events, p, { score: leg.turnPoints });
    return;
  }
  if (leg.turn.length >= 3) endTurn(m, events, { score: leg.turnPoints });
}

function applyClock(m, d, events) {
  const leg = m.leg;
  const p = leg.current;
  const st = m.stats[p];
  st.darts++;
  leg.turn.push(d);
  const targets = clockTargets(m.config);
  const last = targets.length - 1; // a kötelező utolsó cél (25, vagy 50) indexe
  const target = targets[leg.pos[p]];
  const isBull = d.seg === 25 && d.mult === 2;
  let finished = false;
  if (target === 50) {
    finished = isBull;
  } else if (target === 25) {
    if (!m.config.clockBull) finished = d.seg === 25; // csak 25 kell: a Bull is jó
    else if (isBull) finished = true; // 25 kihagyva, az 50 megvan
    else if (d.seg === 25) leg.pos[p] = last; // 25 megvan, jön az 50
  } else if (d.seg === target) {
    // dupla 1-et, tripla 2-t ugrik át, de az utolsó célt mindenképp el kell találni
    leg.pos[p] = Math.min(leg.pos[p] + d.mult, last);
  }
  if (finished) {
    leg.pos[p] = targets.length;
    winLeg(m, events, p, {});
    return;
  }
  if (leg.turn.length >= 3) endTurn(m, events, {});
}

// Játékos kiszáll játék közben. Ha csak egy játékos marad, ő nyeri a meccset.
export function removePlayer(m, i) {
  if (m.finished || m.out[i]) return [];
  const events = [];
  const n = m.config.players.length;
  m.out[i] = true;
  const active = m.out.map((o, k) => (o ? -1 : k)).filter((k) => k >= 0);
  if (active.length === 1) {
    const w = active[0];
    m.finished = true;
    m.winner = w;
    m.stats[w].won = true;
    events.push({ type: 'removed', player: i, next: null });
    events.push({ type: 'matchWon', player: w, darts: [], forfeit: true });
    return events;
  }
  const leg = m.leg;
  let next = leg.current;
  if (leg.current === i) {
    // A kiszálló köre félbemarad: a következő játékos jön
    next = nextActive(m.out, i, n);
    leg.current = next;
    leg.turn = [];
    leg.turnPoints = 0;
    if (isX01(m.config.mode)) leg.turnStart = leg.remaining[next];
  }
  events.push({ type: 'removed', player: i, next: leg.current === i ? next : leg.current });
  return events;
}

export function applyDart(m, d) {
  if (m.finished) return [];
  if (d && d.out !== undefined) return removePlayer(m, d.out);
  if (!isValidDart(d)) throw new Error('Érvénytelen dobás: ' + JSON.stringify(d));
  const events = [];
  if (isX01(m.config.mode)) applyX01(m, d, events);
  else if (m.config.mode === 'cricket') applyCricket(m, d, events);
  else applyClock(m, d, events);
  return events;
}

// A teljes dobáslistából felépíti az állapotot; visszaadja az utolsó dobás eseményeit is.
export function replay(config, throws) {
  const m = createMatch(config);
  let lastEvents = [];
  for (const d of throws) lastEvents = applyDart(m, d);
  return { match: m, lastEvents };
}

export function clockTarget(m, p) {
  const targets = clockTargets(m.config);
  const pos = m.leg.pos[p];
  return pos >= targets.length ? null : targets[pos];
}
