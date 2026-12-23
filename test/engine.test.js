import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replay, canContinue, suggestCheckout, clockTarget, roundTarget } from '../js/engine.js';

const P = [{ id: 'a', name: 'Panni' }, { id: 'b', name: 'Bence' }];
const cfg = (mode, extra = {}) => ({ mode, doubleOut: true, legsPerSet: 1, setsToWin: 1, players: P, ...extra });
const S = (seg, mult = 1) => ({ seg, mult });
const MISS = { seg: 0, mult: 0 };
const T20 = S(20, 3);

test('501: kör összege és következő játékos', () => {
  const { match, lastEvents } = replay(cfg('501'), [T20, T20, S(20)]);
  assert.equal(match.leg.remaining[0], 361);
  assert.equal(match.leg.current, 1);
  assert.deepEqual([lastEvents[0].type, lastEvents[0].score, lastEvents[0].next], ['turnEnd', 140, 1]);
});

test('301 dupla kiszálló: túldobás (bust) visszaállít', () => {
  // 301 -> 180 után 121, Bence 3 mellé, Panni: T20 (61) T20 (1) -> bust
  const t = [T20, T20, T20, MISS, MISS, MISS, T20, T20];
  const { match, lastEvents } = replay(cfg('301'), t);
  assert.equal(lastEvents[0].bust, true);
  assert.equal(match.leg.remaining[0], 121);
  assert.equal(match.leg.current, 1);
});

test('dupla kiszálló: szimpla nullára = bust, duplával nyer', () => {
  const base = [T20, T20, T20, MISS, MISS, MISS, T20, S(19, 3), S(2)]; // 301-180=121 -> 61 -> 4 -> 2
  let r = replay(cfg('301'), [...base, MISS, MISS, MISS, S(2)]);
  assert.equal(r.lastEvents[0].bust, true);
  r = replay(cfg('301'), [...base, MISS, MISS, MISS, S(1, 2)]);
  assert.equal(r.lastEvents[0].type, 'matchWon');
  assert.equal(r.match.stats[0].highCheckout, 2);
});

test('sima kiszálló: szimplával is nyer', () => {
  const t = [T20, T20, T20, MISS, MISS, MISS, T20, S(20, 3), S(1)];
  const r = replay(cfg('301', { doubleOut: false }), t);
  assert.equal(r.lastEvents[0].type, 'matchWon');
  assert.equal(r.match.stats[0].highCheckout, 121);
});

test('leg/szett: több leg, kezdő váltakozik', () => {
  const c = cfg('301', { doubleOut: false, legsPerSet: 2 });
  const leg = [T20, T20, T20, MISS, MISS, MISS, T20, T20, S(1)];
  const r = replay(c, leg);
  assert.equal(r.lastEvents[0].type, 'legWon');
  assert.equal(r.match.leg.current, 1); // második leget Bence kezdi
  assert.equal(r.match.legs[0], 1);
});

test('statisztika: átlag, 180, legmagasabb kör', () => {
  const r = replay(cfg('501'), [T20, T20, T20]);
  const st = r.match.stats[0];
  assert.equal(st.t180, 1);
  assert.equal(st.highTurn, 180);
  assert.equal(st.points / st.darts * 3, 180);
});

test('cricket: pontgyűjtés csak amíg más nem zárta le', () => {
  // Panni T20 (lezár) + T20 (60 pont)
  let r = replay(cfg('cricket'), [T20, T20, MISS]);
  assert.equal(r.match.leg.points[0], 60);
  assert.equal(r.lastEvents[0].score, 60);
  // Bence is lezárja a 20-at, utána Panni már nem kap rá pontot
  r = replay(cfg('cricket'), [T20, T20, MISS, T20, MISS, MISS, T20, MISS, MISS]);
  assert.equal(r.match.leg.points[0], 60);
});

test('cricket: Bull kettőt ér, győzelem egyenlő pontnál is', () => {
  const close = [S(20, 3), S(19, 3), S(18, 3), MISS, MISS, MISS, S(17, 3), S(16, 3), S(15, 3), MISS, MISS, MISS];
  const r = replay(cfg('cricket'), [...close, S(25, 2), S(25)]);
  assert.equal(r.lastEvents[0].type, 'matchWon');
});

test('cricket: kevesebb ponttal nem nyer', () => {
  const t = [MISS, MISS, MISS, T20, T20, MISS, // Bence 60 pont
    S(20, 3), S(19, 3), S(18, 3), MISS, MISS, MISS, S(17, 3), S(16, 3), S(15, 3), MISS, MISS, MISS, S(25, 2), S(25)];
  const r = replay(cfg('cricket'), t);
  assert.equal(r.match.finished, false);
});

test('körbe: dupla 1-et, tripla 2-t ugrik, a 25-öt nem lehet átugrani', () => {
  let r = replay(cfg('clock'), [S(1, 3)]); // 1 tripla -> 4 a cél
  assert.equal(clockTarget(r.match, 0), 4);
  r = replay(cfg('clock'), [S(1), S(2, 2)]); // 2 dupla -> 4
  assert.equal(clockTarget(r.match, 0), 4);
  r = replay(cfg('clock'), [S(5)]); // mellédobás nem számít
  assert.equal(clockTarget(r.match, 0), 1);
});

test('körbe: 19 tripla után a 25 a cél, Bull is jó', () => {
  const t = [];
  for (let s = 1; s <= 18; s++) t.push(S(s), MISS, MISS, MISS, MISS, MISS);
  let r = replay(cfg('clock'), [...t, S(19, 3)]);
  assert.equal(clockTarget(r.match, 0), 25);
  r = replay(cfg('clock'), [...t, S(19, 3), S(25, 2)]);
  assert.equal(r.lastEvents[0].type, 'matchWon');
});

test('kiszálló-javaslat', () => {
  assert.deepEqual(suggestCheckout(170, 3, true), ['T20', 'T20', 'Bull']);
  assert.deepEqual(suggestCheckout(40, 3, true), ['D20']);
  assert.equal(suggestCheckout(169, 3, true), null);
  assert.equal(suggestCheckout(1, 3, true), null);
  assert.equal(suggestCheckout(100, 1, true), null);
  assert.equal(suggestCheckout(100, 2, true).length, 2);
});

test('előző kör: dobásonként és összesen, bustnál is', () => {
  let r = replay(cfg('501'), [T20, T20, S(20)]);
  assert.deepEqual(r.match.lastTurn, { player: 0, darts: [T20, T20, S(20)], bust: false, score: 140 });
  r = replay(cfg('301'), [T20, T20, T20, MISS, MISS, MISS, T20, T20]);
  assert.equal(r.match.lastTurn.bust, true);
  assert.equal(r.match.lastTurn.darts.length, 2);
});

test('cricket: "kiment" esemény, amikor mindenki lezárta', () => {
  let r = replay(cfg('cricket'), [T20, MISS, MISS]);
  assert.ok(!r.lastEvents.some((e) => e.type === 'closed'));
  r = replay(cfg('cricket'), [T20, MISS, MISS, S(20, 2)]);
  assert.ok(!r.lastEvents.some((e) => e.type === 'closed'));
  r = replay(cfg('cricket'), [T20, MISS, MISS, S(20, 2), S(20)]);
  assert.deepEqual(r.lastEvents[0], { type: 'closed', target: 20 });
  r = replay(cfg('cricket'), [T20, MISS, MISS, S(20, 2), S(20), S(20), MISS, MISS, MISS, S(20)]);
  assert.ok(!r.lastEvents.some((e) => e.type === 'closed')); // már halott számra nem újra
});

test('körbe 25 és 50: a 25 kihagyható, az 50 nem', () => {
  const c50 = cfg('clock', { clockBull: true });
  const t = [];
  for (let s = 1; s <= 19; s++) t.push(S(s), MISS, MISS, MISS, MISS, MISS);
  // 20 után a 25 jön
  let r = replay(c50, [...t, S(20)]);
  assert.equal(clockTarget(r.match, 0), 25);
  // 25 találat -> 50 a cél, a 25-ös dobás már nem nyer
  r = replay(c50, [...t, S(20), S(25)]);
  assert.equal(clockTarget(r.match, 0), 50);
  r = replay(c50, [...t, S(20), S(25), S(25)]);
  assert.equal(r.match.finished, false);
  // 50 (Bull) -> nyer
  r = replay(c50, [...t, S(20), S(25), S(25, 2)]);
  assert.equal(r.lastEvents[0].type, 'matchWon');
  // 25 kihagyható: 25-ös célnál a Bull rögtön nyer
  r = replay(c50, [...t, S(20), S(25, 2)]);
  assert.equal(r.lastEvents[0].type, 'matchWon');
  // dupla 20 átugorja a 25-öt, de az 50-et nem
  r = replay(c50, [...t, S(20, 3)]);
  assert.equal(clockTarget(r.match, 0), 50);
});

const P3 = [{ id: 'a', name: 'Panni' }, { id: 'b', name: 'Bence' }, { id: 'c', name: 'Csilla' }];
test('kiszállás: a sorban átugorjuk, a köre félbemarad', () => {
  const c = cfg('501', { players: P3 });
  // Panni kör, Bence 1 nyíl után kiszáll -> Csilla jön
  let r = replay(c, [T20, T20, T20, S(5), { out: 1 }]);
  assert.equal(r.match.leg.current, 2);
  assert.equal(r.lastEvents[0].type, 'removed');
  // Csilla köre után Panni jön, Bence kimarad
  r = replay(c, [T20, T20, T20, S(5), { out: 1 }, MISS, MISS, MISS]);
  assert.equal(r.match.leg.current, 0);
  r = replay(c, [T20, T20, T20, S(5), { out: 1 }, MISS, MISS, MISS, MISS, MISS, MISS]);
  assert.equal(r.match.leg.current, 2);
});

test('kiszállás: ha egy játékos marad, ő nyer', () => {
  const r = replay(cfg('501'), [T20, { out: 0 }]);
  assert.equal(r.match.finished, true);
  assert.equal(r.match.winner, 1);
  assert.equal(r.lastEvents[1].type, 'matchWon');
});

test('kiszállás cricketben: a kiszállt nyitott száma nem ad pontot tovább', () => {
  const c = cfg('cricket', { players: P3 });
  // Panni lezárja a 20-at; Csilla is; Bence kiszáll -> a 20 kiment
  const t = [T20, MISS, MISS, MISS, MISS, MISS, T20, MISS, MISS, { out: 1 }, T20];
  const r = replay(c, t);
  assert.equal(r.match.leg.points[0], 0);
});

// ---------- Társasági és gyakorló játékok ----------
const turn = (...d) => [...d, ...Array(3 - d.length).fill(MISS)];

test('Killer: saját dupla -> killer, mások duplája életet vesz, utolsó túlélő nyer', () => {
  const c = cfg('killer', { killerNums: [7, 12] });
  let r = replay(c, turn(S(12, 2))); // még nem killer: a másik duplája nem számít
  assert.equal(r.match.leg.lives[1], 3);
  r = replay(c, [...turn(S(7, 2), S(12, 2)), ...turn()]);
  assert.equal(r.match.leg.killer[0], true);
  assert.equal(r.match.leg.lives[1], 2);
  r = replay(c, [...turn(S(7, 2), S(12, 2), S(12, 2)), ...turn(), S(12, 2)]);
  assert.equal(r.match.finished, true);
  assert.equal(r.match.winner, 0);
});

test('Shanghai: pontozás a célszámra, Shanghai azonnal nyer', () => {
  const c = cfg('shanghai');
  let r = replay(c, turn(S(1), S(1, 3), S(2)));
  assert.equal(r.match.leg.score[0], 4);
  assert.equal(roundTarget(r.match, 0), 2);
  r = replay(c, [S(1), S(1, 2), S(1, 3)]);
  assert.equal(r.lastEvents[0].type, 'matchWon');
  assert.equal(r.lastEvents[0].shanghai, true);
});

test('Felezős: találat nélkül feleződik, 40-ről indul', () => {
  const c = cfg('halve');
  let r = replay(c, turn(S(15, 3)));
  assert.equal(r.match.leg.score[0], 85);
  r = replay(c, turn(S(20)));
  assert.equal(r.match.leg.score[0], 20);
  assert.equal(r.lastEvents[0].halved, true);
});

test('Pontgyűjtő: 7 kör után a több pont nyer, egyenlőség döntetlen', () => {
  const c = cfg('highscore');
  let t = [];
  for (let i = 0; i < 7; i++) t.push(...turn(T20), ...turn(S(20)));
  let r = replay(c, t);
  assert.equal(r.match.finished, true);
  assert.equal(r.match.winner, 0);
  t = [];
  for (let i = 0; i < 7; i++) t.push(...turn(S(5)), ...turn(S(5)));
  r = replay(c, t);
  assert.deepEqual(r.match.tie, [0, 1]);
});

test('Golf: a legjobb nyíl számít, a kevesebb nyer', () => {
  const c = cfg('golf');
  let r = replay(c, turn(S(1), S(1, 3)));
  assert.equal(r.match.leg.score[0], 1);
  r = replay(c, turn());
  assert.equal(r.match.leg.score[0], 5);
});

test("Bob's 27: találat hozzáad, hiány levon, 0 alatt kiesés", () => {
  const solo = cfg('bob27', { players: [P[0]] });
  let r = replay(solo, turn(S(1, 2), S(1, 2)));
  assert.equal(r.match.leg.score[0], 31);
  r = replay(solo, turn());
  assert.equal(r.match.leg.score[0], 25);
  const t = [];
  for (let k = 0; k < 5; k++) t.push(...turn()); // 27-2-4-6-8-10 = -3
  r = replay(solo, t);
  assert.equal(r.match.finished, true);
});

test('121 kiszálló: siker után a cél nő, 9 nyíl egy próbálkozás', () => {
  const c = cfg('co121', { players: [P[0]] });
  let r = replay(c, [T20, T20]); // 121-120 = 1 -> túldobás
  assert.equal(r.lastEvents[0].bust, true);
  r = replay(c, [T20, T20, MISS, S(1), MISS, MISS, S(10), MISS, MISS]); // 9 nyíl, nem sikerült
  assert.equal(r.match.leg.attempts[0], 1);
  assert.equal(r.match.leg.target[0], 121);
  r = replay(c, [T20, S(1), S(20, 2), MISS, MISS, S(10, 2)]); // 121-60-1-40 = 20 -> D10 kiszáll
  assert.equal(r.match.leg.successes[0], 1);
  assert.equal(r.match.leg.target[0], 122);
});

test('Cut-throat Cricket: a pont a többieknek megy, a kevesebb nyer', () => {
  const r = replay(cfg('cricket', { cutthroat: true }), [T20, T20, MISS]);
  assert.equal(r.match.leg.points[0], 0);
  assert.equal(r.match.leg.points[1], 60);
});

test('Véletlen Cricket: a beállított számokkal megy', () => {
  const r = replay(cfg('cricket', { cricketNums: [14, 11, 9, 7, 5, 2, 25] }), [S(14, 3), S(20, 3), MISS]);
  assert.equal(r.match.leg.marks[0][14], 3);
  assert.equal(r.match.leg.marks[0][20], undefined);
});

test('Dupla / tripla körbe: csak a cél duplája lép, a végén Bull', () => {
  const config = { mode: 'dtclock', dtMult: 2, clockBull: true, legsPerSet: 1, setsToWin: 1, players: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }] };
  const miss = { seg: 0, mult: 0 };
  // A dobásai: szimpla és tripla 1 nem jó, D1 jó; utána D2..D20, 25 (nem jó), Bull
  const aDarts = [{ seg: 1, mult: 1 }, { seg: 1, mult: 3 }, { seg: 1, mult: 2 }];
  for (let t = 2; t <= 20; t++) aDarts.push({ seg: t, mult: 2 });
  aDarts.push({ seg: 25, mult: 1 });
  const seq = [];
  while (aDarts.length) { const turn = aDarts.splice(0, 3); seq.push(...turn); if (turn.length === 3) seq.push(miss, miss, miss); }
  let { match } = replay(config, seq);
  assert.equal(match.finished, false);
  assert.equal(match.leg.pos[0], 20);
  // a kör még nem telt le (23 nyíl A-tól: 7 teljes kör + 2), jöhet a Bull
  seq.push({ seg: 25, mult: 2 });
  ({ match } = replay(config, seq));
  assert.equal(match.finished, true);
  assert.equal(match.winner, 0);
  const tri = replay({ ...config, dtMult: 3, clockBull: false }, [{ seg: 1, mult: 2 }, { seg: 1, mult: 3 }]).match;
  assert.equal(tri.leg.pos[0], 1);
});

test('Győzelem után folytatás a helyezésekért (301, 4 játékos)', () => {
  const players = ['A', 'B', 'C', 'D'].map((x) => ({ id: x, name: x }));
  const config = { mode: '301', doubleOut: false, legsPerSet: 1, setsToWin: 1, players };
  const t20 = { seg: 20, mult: 3 }; const miss = { seg: 0, mult: 0 };
  const turn = (a, b, c) => [a, b, c];
  // A: 180, 121 (T20 T20 1) -> kiszáll a 2. körben; a többiek mellé
  const seq = [...turn(t20, t20, t20), ...turn(miss, miss, miss), ...turn(miss, miss, miss), ...turn(miss, miss, miss),
    t20, t20, { seg: 1, mult: 1 }];
  let { match } = replay(config, seq);
  assert.equal(match.finished, true);
  assert.equal(match.winner, 0);
  assert.equal(canContinue(match), true);
  seq.push({ cont: true });
  ({ match } = replay(config, seq));
  assert.equal(match.finished, false);
  assert.equal(match.leg.current, 1);
  // B kiszáll 301-ből: 180, majd (C, D mellé) 121
  seq.push(t20, t20, t20, miss, miss, miss, miss, miss, miss, t20, t20, { seg: 1, mult: 1 });
  ({ match } = replay(config, seq));
  assert.equal(match.finished, false);
  assert.deepEqual(match.places, [0, 1]);
  assert.equal(match.leg.current, 2);
  // C kiszáll -> D az utolsó, vége
  seq.push(t20, t20, t20, miss, miss, miss, t20, t20, { seg: 1, mult: 1 });
  const r = replay(config, seq);
  assert.equal(r.match.finished, true);
  assert.deepEqual(r.match.places, [0, 1, 2, 3]);
  assert.equal(r.lastEvents.at(-1).type, 'placesDone');
  // két játékosnál nincs mit folytatni
  const two = replay({ ...config, players: players.slice(0, 2) }, [t20, t20, t20, miss, miss, miss, t20, t20, { seg: 1, mult: 1 }]).match;
  assert.equal(canContinue(two), false);
});

test('Cricket: győzelem után folytatás a helyezésekért', () => {
  const players = ['A', 'B', 'C'].map((x) => ({ id: x, name: x }));
  const config = { mode: 'cricket', legsPerSet: 1, setsToWin: 1, players };
  const T = (s) => ({ seg: s, mult: 3 }); const bull = { seg: 25, mult: 2 }; const miss = { seg: 0, mult: 0 };
  // A mindent lezár 3 kör alatt (T20 T19 T18 | T17 T16 T15 | Bull Bull ...), B és C semmit
  const seq = [T(20), T(19), T(18), miss, miss, miss, miss, miss, miss, T(17), T(16), T(15), miss, miss, miss, miss, miss, miss, bull, { seg: 25, mult: 1 }];
  let { match } = replay(config, seq);
  assert.equal(match.finished, true);
  assert.equal(match.winner, 0);
  assert.equal(canContinue(match), true);
  seq.push({ cont: true });
  ({ match } = replay(config, seq));
  assert.equal(match.finished, false);
  // B mindent lezár, C semmit: B a 2., C a 3.
  seq.push(T(20), T(19), T(18), miss, miss, miss, T(17), T(16), T(15), miss, miss, miss, bull, { seg: 25, mult: 1 });
  ({ match } = replay(config, seq));
  assert.equal(match.finished, true);
  assert.deepEqual(match.places, [0, 1, 2]);
});

test('Teljes tábla: minden mező egyszer számít, mindegy a sorrend', () => {
  const config = { mode: 'fullboard', legsPerSet: 1, setsToWin: 1, players: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }] };
  const all = [];
  for (let s = 20; s >= 1; s--) for (const m of [3, 1, 2]) all.push({ seg: s, mult: m }); // fordított, kevert sorrend
  const miss = { seg: 0, mult: 0 };
  const seq = [{ seg: 20, mult: 3 }, { seg: 20, mult: 3 }]; // ismétlés nem számít
  seq.push(miss, miss, miss, miss);
  let k = 0; let inTurn = 0;
  seq.length = 0;
  const aTurns = [];
  for (let i = 0; i < all.length; i += 3) aTurns.push(all.slice(i, i + 3));
  for (const t of aTurns) { seq.push(...t); k += t.length; if (k < all.length) seq.push(miss, miss, miss); }
  const { match } = replay(config, seq);
  assert.equal(match.finished, true);
  assert.equal(match.winner, 0);
  assert.equal(match.stats[0].darts, 60);
  const part = replay(config, [{ seg: 5, mult: 2 }, { seg: 5, mult: 2 }, { seg: 25, mult: 2 }]).match;
  assert.equal(part.leg.hits[0].filter(Boolean).length, 1); // dupla 5 egyszer; Bull nélküli módban a Bull nem számít
  const withBull = replay({ ...config, fbBull: true }, [{ seg: 25, mult: 1 }, { seg: 25, mult: 2 }]).match;
  assert.equal(withBull.leg.hits[0].filter(Boolean).length, 2);
});
