// Darts szabálymotor: 501/301, Cricket (pontgyűjtős), Körbe.
// A meccs állapotát mindig a dobások listájából számoljuk újra (replay),
// így a visszavonás egyszerűen az utolsó dobás törlése.

export const CRICKET_TARGETS = [20, 19, 18, 17, 16, 15, 25];
export const CLOCK_TARGETS = [...Array.from({ length: 20 }, (_, i) => i + 1), 25];
export const CLOCK_TARGETS_50 = [...CLOCK_TARGETS, 50];

// Körbe: a "50" (Bull) a végén választható. Ha kell, a 25 kihagyható, az 50 nem.
export function clockTargets(config) {
  if (config.mode === 'dtclock') {
    // Dupla / tripla körbe: 1–20, a végén Bull (50)
    const t = Array.from({ length: 20 }, (_, i) => i + 1);
    return config.clockBull ? [...t, 50] : t; // a végén Bull (régi, Bull nélküli mentett meccseknél nincs)
  }
  return config.clockBull ? CLOCK_TARGETS_50 : CLOCK_TARGETS;
}
export const isClockMode = (mode) => mode === 'clock' || mode === 'dtclock';

// Teljes tábla: minden szám szimpla, dupla és tripla mezője (és ha kérik, a 25 és a Bull), tetszőleges sorrendben.
export const fullboardCount = (config) => (config.fbBull ? 62 : 60);
export function fullboardIndex(config, d) {
  if (!d || d.seg === 0) return -1;
  if (d.seg === 25) return config.fbBull ? 60 + (d.mult === 2 ? 1 : 0) : -1;
  return (d.seg - 1) * 3 + (d.mult - 1);
}
export function fullboardTargets(config) {
  const t = [];
  for (let seg = 1; seg <= 20; seg++) for (let mult = 1; mult <= 3; mult++) t.push({ seg, mult });
  if (config.fbBull) t.push({ seg: 25, mult: 1 }, { seg: 25, mult: 2 });
  return t;
}

export const MODE_LABELS = {
  501: '501', 301: '301', cricket: 'Cricket', clock: 'Körbe',
  killer: 'Killer', shanghai: 'Shanghai', halve: 'Felezős', highscore: 'Pontgyűjtő',
  golf: 'Golf', bob27: "Bob's 27", co121: '121 kiszálló', dtclock: 'Dupla / tripla körbe', fullboard: 'Teljes tábla',
};

// Körös játékok: hány körből állnak
export const ROUNDS = { shanghai: 7, highscore: 7, halve: 9, golf: 9, bob27: 20 };
// Felezős célok sorban: szám, D = bármelyik dupla, T = bármelyik tripla, B = Bull (25/50)
export const HALVE_TARGETS = [15, 16, 'D', 17, 18, 'T', 19, 20, 'B'];
export const KILLER_LIVES = 3;
export const CO121_ATTEMPTS = 5;
export const CO121_DARTS = 9;

// Cricket: a számok lehetnek véletlenek is (config.cricketNums)
export function cricketTargets(config) {
  return config.cricketNums && config.cricketNums.length ? config.cricketNums : CRICKET_TARGETS;
}

export function isRoundMode(mode) {
  return mode in ROUNDS;
}

// A játékos aktuális célja a körös játékokban (null, ha nincs, pl. Pontgyűjtő)
export function roundTarget(m, p) {
  const mode = m.config.mode;
  const t = m.leg.turns ? m.leg.turns[p] : 0;
  if (mode === 'shanghai' || mode === 'golf' || mode === 'bob27') return t + 1;
  if (mode === 'halve') return HALVE_TARGETS[Math.min(t, HALVE_TARGETS.length - 1)];
  return null;
}

export function targetLabel(t) {
  if (t === 'D') return 'Dupla';
  if (t === 'T') return 'Tripla';
  if (t === 'B') return 'Bull';
  return t === null || t === undefined ? '' : String(t);
}

export function isX01(mode) {
  return mode === '501' || mode === '301';
}

export function statGroup(mode) {
  if (isX01(mode)) return 'x01';
  if (mode === 'cricket' || mode === 'clock') return mode;
  return 'other';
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
    leg.marks = config.players.map(() => Object.fromEntries(cricketTargets(config).map((t) => [t, 0])));
    leg.points = Array(n).fill(0);
  } else if (config.mode === 'killer') {
    leg.lives = Array(n).fill(config.killerLives || KILLER_LIVES);
    leg.killer = Array(n).fill(false);
    leg.elim = Array(n).fill(false);
  } else if (isRoundMode(config.mode)) {
    const start = config.mode === 'halve' ? 40 : config.mode === 'bob27' ? 27 : 0;
    leg.score = Array(n).fill(start);
    leg.turns = Array(n).fill(0);
    leg.elim = Array(n).fill(false);
  } else if (config.mode === 'co121') {
    leg.target = Array(n).fill(121);
    leg.remaining = Array(n).fill(121);
    leg.attemptDarts = Array(n).fill(0);
    leg.attempts = Array(n).fill(0);
    leg.successes = Array(n).fill(0);
    leg.turnStart = 121;
  } else {
    leg.pos = Array(n).fill(0);
    // Teljes tábla: játékosonként melyik célt találta már el (1–20 × szimpla/dupla/tripla, + 25 és Bull)
    if (config.mode === 'fullboard') leg.hits = config.players.map(() => Array(fullboardCount(config)).fill(false));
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
    done: Array(n).fill(false), // helyezésért folytatott játékban már végzett játékosok
    places: [], // helyezések sorrendje (játékos indexek), ha a győzelem után folytatták
    lastTurns: Array(n).fill(null), // játékosonként az előző köre
  };
}

// A következő, még játékban lévő játékos (kiszállt és kiesett játékosokat átugorja)
function nextPlayer(m, from) {
  const n = m.config.players.length;
  for (let k = 1; k <= n; k++) {
    const i = (from + k) % n;
    if (!m.out[i] && !m.done[i] && !(m.leg.elim && m.leg.elim[i])) return i;
  }
  return from;
}

// Helyezésekért folytatható-e a meccs: versenyjátékok (501/301, Cricket, Körbe, Dupla/tripla körbe), egy leg,
// és a győztesen kívül legalább 2 játékos maradt.
export function canContinue(m) {
  const c = m.config;
  if (!m.finished || m.tie || m.winner === null) return false;
  if (!(isX01(c.mode) || ['cricket', 'clock', 'dtclock', 'fullboard'].includes(c.mode))) return false;
  if ((c.legsPerSet || 1) > 1 || (c.setsToWin || 1) > 1) return false;
  const left = c.players.filter((_, i) => i !== m.winner && !m.out[i] && !m.done[i]).length;
  return left >= 2;
}

const activeLeft = (m) => m.config.players.map((_, i) => i).filter((i) => !m.out[i] && !m.done[i]);

function resetTurnTo(m, next) {
  const leg = m.leg;
  leg.current = next;
  leg.turn = [];
  leg.turnPoints = 0;
  if (isX01(m.config.mode)) leg.turnStart = leg.remaining[next];
}

// A győzelem után: a többiek játszanak tovább a 2., 3. … helyért
function continueForPlaces(m, events) {
  if (!canContinue(m)) return;
  const w = m.winner;
  m.done[w] = true;
  m.places = [w];
  m.finished = false;
  const next = nextPlayer(m, w);
  resetTurnTo(m, next);
  events.push({ type: 'continue', place: 2, next });
}

// Helyezésért játszott meccsben valaki végzett
function placeFinish(m, events, p, extra) {
  m.done[p] = true;
  m.places.push(p);
  const darts = m.leg.turn.slice();
  m.lastTurn = { player: p, darts, won: true, ...extra };
  m.lastTurns[p] = m.lastTurn;
  const left = activeLeft(m);
  if (left.length <= 1) {
    if (left.length === 1) { m.done[left[0]] = true; m.places.push(left[0]); }
    m.finished = true;
    events.push({ type: 'placesDone', player: p, place: m.places.indexOf(p) + 1, last: left[0] ?? null, darts, ...extra });
    return;
  }
  const next = nextPlayer(m, p);
  resetTurnTo(m, next);
  events.push({ type: 'placed', player: p, place: m.places.length, next, darts, ...extra });
}

function endTurn(m, events, extra) {
  const leg = m.leg;
  const p = leg.current;
  const next = nextPlayer(m, p);
  events.push({ type: 'turnEnd', player: p, next, darts: leg.turn.slice(), ...extra });
  m.lastTurn = { player: p, darts: leg.turn.slice(), ...extra };
  m.lastTurns[p] = m.lastTurn;
  leg.current = next;
  leg.turn = [];
  leg.turnPoints = 0;
  if (isX01(m.config.mode) || m.config.mode === 'co121') leg.turnStart = leg.remaining[next];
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
  if (m.places.length) { placeFinish(m, events, p, extra); return; }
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
  const targets = cricketTargets(m.config);
  const cut = !!m.config.cutthroat;
  const allClosed = (t) => leg.marks.every((mk, i) => m.out[i] || mk[t] >= 3);
  const wasDead = targets.includes(d.seg) && allClosed(d.seg);
  if (targets.includes(d.seg)) {
    for (let h = 0; h < d.mult; h++) {
      if (leg.marks[p][d.seg] < 3) {
        leg.marks[p][d.seg]++;
        st.marks++;
      } else if (cut) {
        // Cut-throat: a pont azoknak megy, akiknél a szám még nyitott
        let gave = false;
        for (let i = 0; i < n; i++) {
          if (i !== p && !m.out[i] && leg.marks[i][d.seg] < 3) { leg.points[i] += d.seg; gave = true; }
        }
        if (gave) { leg.turnPoints += d.seg; st.marks++; }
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
  if (targets.includes(d.seg) && !wasDead && allClosed(d.seg)) events.push({ type: 'closed', target: d.seg });
  const doneAll = targets.every((t) => leg.marks[p][t] >= 3);
  // A már helyezett (végzett) játékosok pontja nem számít a további helyekért
  const others = leg.points.filter((_, i) => i !== p && !m.out[i] && !m.done[i]);
  const ok = cut ? leg.points[p] <= Math.min(...others, Infinity) : leg.points[p] >= Math.max(...others, 0);
  if (doneAll && ok) {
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

// Teljes tábla: minden új (még el nem talált) mező számít; aki mindet megvan, végzett
function applyFullboard(m, d, events) {
  const leg = m.leg;
  const p = leg.current;
  m.stats[p].darts++;
  leg.turn.push(d);
  const k = fullboardIndex(m.config, d);
  if (k >= 0 && !leg.hits[p][k]) {
    leg.hits[p][k] = true;
    leg.turnPoints++;
    m.stats[p].marks = (m.stats[p].marks || 0) + 1;
    if (leg.hits[p].every(Boolean)) { winLeg(m, events, p, { score: leg.turnPoints }); return; }
  }
  if (leg.turn.length >= 3) endTurn(m, events, { score: leg.turnPoints });
}

// Dupla / tripla körbe: 1-től 20-ig sorban, csak a cél duplája (vagy triplája) számít, egyet lép.
function applyDtClock(m, d, events) {
  const leg = m.leg;
  const p = leg.current;
  m.stats[p].darts++;
  leg.turn.push(d);
  const targets = clockTargets(m.config);
  const target = targets[leg.pos[p]];
  const hit = target === 50 ? d.seg === 25 && d.mult === 2 : d.seg === target && d.mult === (m.config.dtMult || 2);
  if (hit) {
    m.stats[p].marks = (m.stats[p].marks || 0) + 1;
    leg.pos[p]++;
    if (leg.pos[p] >= targets.length) { winLeg(m, events, p, {}); return; }
  }
  if (leg.turn.length >= 3) endTurn(m, events, {});
}

// Játékos kiszáll játék közben. Ha csak egy játékos marad, ő nyeri a meccset.
export function removePlayer(m, i) {
  if (m.finished || m.out[i] || m.done[i]) return [];
  const events = [];
  const n = m.config.players.length;
  m.out[i] = true;
  if (m.places.length) {
    // Helyezésért folyó játékban: ha egy maradt, ő a következő helyezett, és vége
    const left = activeLeft(m);
    if (left.length <= 1) {
      if (left.length === 1) { m.done[left[0]] = true; m.places.push(left[0]); }
      m.finished = true;
      events.push({ type: 'removed', player: i, next: null });
      events.push({ type: 'placesDone', player: left[0] ?? null, place: m.places.length, last: null, darts: [] });
      return events;
    }
  }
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
    next = nextPlayer(m, i);
    leg.current = next;
    leg.turn = [];
    leg.turnPoints = 0;
    if (isX01(m.config.mode) || m.config.mode === 'co121') leg.turnStart = leg.remaining[next];
  }
  events.push({ type: 'removed', player: i, next: leg.current === i ? next : leg.current });
  return events;
}

// ---------- Társasági és gyakorló játékok ----------

// Pontok szerinti befejezés (a körös játékok végén). Egyenlőségnél döntetlen.
function finishByScore(m, events, p, extra, lowWins = false) {
  const leg = m.leg;
  const n = m.config.players.length;
  const cand = [];
  for (let i = 0; i < n; i++) if (!m.out[i]) cand.push(i);
  const val = (i) => (m.config.mode === 'co121' ? leg.successes[i] : leg.score[i]);
  const best = lowWins ? Math.min(...cand.map(val)) : Math.max(...cand.map(val));
  const tied = cand.filter((i) => val(i) === best);
  const last = { player: p, darts: leg.turn.slice(), ...extra };
  const keep = m.lastTurns[tied[0]];
  winLeg(m, events, tied[0], { ...extra, finalPlayer: p, tie: tied.length > 1 ? tied : undefined });
  // A winLeg a győztesnek könyvelné a kört; valójában az utolsó dobó köre volt
  if (tied[0] !== p) m.lastTurns[tied[0]] = keep;
  m.lastTurns[p] = last;
  m.lastTurn = last;
  if (m.finished && tied.length > 1) { m.tie = tied; tied.forEach((i) => { m.stats[i].won = true; }); }
}

function roundsDone(m) {
  const leg = m.leg;
  const n = m.config.players.length;
  const R = ROUNDS[m.config.mode];
  const alive = [];
  for (let i = 0; i < n; i++) if (!m.out[i] && !leg.elim[i]) alive.push(i);
  if (m.config.mode === 'bob27' && alive.length <= (n > 1 ? 1 : 0)) return true;
  return alive.every((i) => leg.turns[i] >= R);
}

function halveValue(t, d) {
  if (d.seg === 0) return 0;
  if (t === 'D') return d.mult === 2 ? d.seg * 2 : 0;
  if (t === 'T') return d.mult === 3 ? d.seg * 3 : 0;
  if (t === 'B') return d.seg === 25 ? d.seg * d.mult : 0;
  return d.seg === t ? d.seg * d.mult : 0;
}

function golfStrokes(t, d) {
  if (d.seg !== t) return 5;
  return d.mult === 3 ? 1 : d.mult === 2 ? 2 : 3;
}

function applyRound(m, d, events) {
  const leg = m.leg;
  const p = leg.current;
  const st = m.stats[p];
  const mode = m.config.mode;
  st.darts++;
  leg.turn.push(d);
  const t = roundTarget(m, p);
  let v = 0;
  if (mode === 'highscore') v = d.seg * d.mult;
  else if (mode === 'shanghai') v = d.seg === t ? t * d.mult : 0;
  else if (mode === 'halve') v = halveValue(t, d);
  else if (mode === 'bob27') v = d.seg === t && d.mult === 2 ? 2 * t : 0;
  leg.turnPoints += v;
  // Shanghai: szimpla + dupla + tripla egy körben a célszámra = azonnali győzelem
  if (mode === 'shanghai' && leg.turn.length === 3) {
    const mults = new Set(leg.turn.filter((x) => x.seg === t).map((x) => x.mult));
    if (mults.has(1) && mults.has(2) && mults.has(3)) {
      leg.score[p] += leg.turnPoints;
      leg.turns[p]++;
      winLeg(m, events, p, { score: leg.turnPoints, shanghai: true });
      return;
    }
  }
  if (leg.turn.length < 3) return;
  let extra = { score: leg.turnPoints };
  if (mode === 'halve') {
    if (leg.turnPoints === 0) { leg.score[p] = Math.floor(leg.score[p] / 2); extra = { score: 0, halved: true }; } else leg.score[p] += leg.turnPoints;
  } else if (mode === 'bob27') {
    if (leg.turnPoints === 0) { leg.score[p] -= 2 * t; extra = { score: -2 * t }; } else leg.score[p] += leg.turnPoints;
    if (leg.score[p] < 0) { leg.elim[p] = true; extra.elim = true; }
  } else if (mode === 'golf') {
    const strokes = Math.min(...leg.turn.map((x) => golfStrokes(t, x)));
    leg.score[p] += strokes;
    extra = { score: strokes };
  } else {
    leg.score[p] += leg.turnPoints;
  }
  st.points += Math.max(0, extra.score);
  st.turns++;
  leg.turns[p]++;
  if (roundsDone(m)) {
    // Ha a kiesés dönti el a meccset, akkor is elhangzik, ki esett ki
    if (extra.elim) events.push({ type: 'note', text: `${m.config.players[p].name} kiesett!` });
    finishByScore(m, events, p, extra, mode === 'golf');
    return;
  }
  endTurn(m, events, extra);
}

function applyKiller(m, d, events) {
  const leg = m.leg;
  const p = leg.current;
  const n = m.config.players.length;
  const nums = m.config.killerNums || m.config.players.map((_, i) => i + 1);
  const name = (i) => m.config.players[i].name;
  m.stats[p].darts++;
  leg.turn.push(d);
  if (d.mult === 2 && d.seg >= 1 && d.seg <= 20) {
    if (!leg.killer[p]) {
      if (d.seg === nums[p]) { leg.killer[p] = true; events.push({ type: 'note', text: `${name(p)} killer lett!` }); }
    } else {
      for (let i = 0; i < n; i++) {
        if (i === p || m.out[i] || leg.elim[i] || nums[i] !== d.seg) continue;
        leg.lives[i]--;
        if (leg.lives[i] <= 0) { leg.elim[i] = true; events.push({ type: 'note', text: `${name(i)} kiesett!` }); }
        else events.push({ type: 'note', text: `${name(i)}: még ${leg.lives[i]} élet` });
      }
    }
  }
  const alive = [];
  for (let i = 0; i < n; i++) if (!m.out[i] && !leg.elim[i]) alive.push(i);
  if (n > 1 && alive.length === 1) { winLeg(m, events, alive[0], {}); return; }
  if (leg.turn.length >= 3) endTurn(m, events, {});
}

function applyCo121(m, d, events) {
  const leg = m.leg;
  const p = leg.current;
  const st = m.stats[p];
  const n = m.config.players.length;
  st.darts++;
  leg.turn.push(d);
  leg.attemptDarts[p]++;
  const rem = leg.remaining[p];
  if (canFinishOneDart(rem, true)) st.coAttempts++;
  const nr = rem - d.seg * d.mult;
  const bust = nr < 0 || nr === 1 || (nr === 0 && d.mult !== 2);
  const newAttempt = () => { leg.attempts[p]++; leg.remaining[p] = leg.target[p]; leg.attemptDarts[p] = 0; };
  const done = () => {
    for (let i = 0; i < n; i++) if (!m.out[i] && leg.attempts[i] < CO121_ATTEMPTS) return false;
    return true;
  };
  let extra;
  if (bust) {
    leg.remaining[p] = leg.turnStart;
    extra = { bust: true, score: 0 };
    if (leg.attemptDarts[p] >= CO121_DARTS) { newAttempt(); extra.failed = true; }
  } else if (nr === 0) {
    st.coHits++;
    if (leg.target[p] > st.highCheckout) st.highCheckout = leg.target[p];
    leg.successes[p]++;
    leg.target[p]++;
    newAttempt();
    extra = { score: rem, checkout: rem };
  } else {
    leg.remaining[p] = nr;
    if (leg.attemptDarts[p] >= CO121_DARTS) { newAttempt(); extra = { score: leg.turnStart - nr, failed: true }; }
    else if (leg.turn.length >= 3) extra = { score: leg.turnStart - nr };
    else return;
  }
  if (done()) { finishByScore(m, events, p, extra, false); return; }
  endTurn(m, events, extra);
}

export function applyDart(m, d) {
  if (m.finished && !(d && d.cont)) return [];
  if (d && d.cont) { const ev = []; continueForPlaces(m, ev); return ev; }
  if (d && d.out !== undefined) return removePlayer(m, d.out);
  if (!isValidDart(d)) throw new Error('Érvénytelen dobás: ' + JSON.stringify(d));
  const events = [];
  const mode = m.config.mode;
  if (isX01(mode)) applyX01(m, d, events);
  else if (mode === 'cricket') applyCricket(m, d, events);
  else if (mode === 'killer') applyKiller(m, d, events);
  else if (isRoundMode(mode)) applyRound(m, d, events);
  else if (mode === 'co121') applyCo121(m, d, events);
  else if (mode === 'dtclock') applyDtClock(m, d, events);
  else if (mode === 'fullboard') applyFullboard(m, d, events);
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
