import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, applyDart } from '../js/engine.js';
import { botDart, hitAt, BOT_LEVELS } from '../js/bot.js';

// Determinisztikus véletlen a tesztekhez
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

const players = [{ id: 'b1', name: 'Bot A', bot: 'x' }, { id: 'b2', name: 'Bot B', bot: 'x' }];

function playOut(mode, level, rng) {
  const m = createMatch({ mode, doubleOut: true, legsPerSet: 1, setsToWin: 1, players, killerNums: [7, 12] });
  let darts = 0;
  while (!m.finished && darts < 3000) { applyDart(m, botDart(m, level, rng)); darts++; }
  return { m, darts };
}

test('táblamodell: középen Bull, felül 20, tripla gyűrű', () => {
  assert.deepEqual(hitAt(0, 0), { seg: 25, mult: 2 });
  assert.deepEqual(hitAt(0, 10), { seg: 25, mult: 1 });
  assert.deepEqual(hitAt(0, 103), { seg: 20, mult: 3 });
  assert.deepEqual(hitAt(0, 166), { seg: 20, mult: 2 });
  assert.deepEqual(hitAt(103, 0), { seg: 6, mult: 3 });
  assert.deepEqual(hitAt(0, 200), { seg: 0, mult: 0 });
});

for (const mode of ['501', '301', 'cricket', 'clock', 'killer', 'shanghai', 'halve', 'highscore', 'golf', 'bob27', 'co121']) {
  test(`minden szinten végigér a játék: ${mode}`, () => {
    for (const l of BOT_LEVELS) {
      const { m, darts } = playOut(mode, l.key, seeded(42));
      assert.ok(m.finished, `${l.label} nem végzett ${darts} nyíl után`);
    }
  });
}

test('a szintek átlaga növekszik (501)', () => {
  const avgs = BOT_LEVELS.map((l) => {
    let pts = 0; let d = 0;
    for (let i = 0; i < 30; i++) {
      const { m } = playOut('501', l.key, seeded(1000 + i));
      for (const st of m.stats) { pts += st.points; d += st.darts; }
    }
    return (pts / d) * 3;
  });
  console.log('átlagok:', avgs.map((a) => a.toFixed(1)).join(' / '));
  for (let i = 1; i < avgs.length; i++) assert.ok(avgs[i] > avgs[i - 1]);
});

test('cut-throat és véletlen Cricket botokkal is végigér', () => {
  for (const extra of [{ cutthroat: true }, { cricketNums: [14, 11, 9, 7, 5, 2, 25] }]) {
    const m = createMatch({ mode: 'cricket', legsPerSet: 1, setsToWin: 1, players, ...extra });
    const rng = seeded(7);
    let n = 0;
    while (!m.finished && n < 3000) { applyDart(m, botDart(m, 'profi', rng)); n++; }
    assert.ok(m.finished);
  }
});
