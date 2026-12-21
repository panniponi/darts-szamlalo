// Közös statisztika (csapatkód) böngészős tesztje két telefonnal, ál-Firebase szerverrel.
// Futtatás: node test/mock-firebase.cjs 8790 & python3 -m http.server 8765 & node test/ui-team.cjs
const { chromium, devices } = require('playwright');
const URL = process.env.APP_URL || 'http://localhost:8765/';
const MOCK = process.env.MOCK_URL || 'http://localhost:8790';

const st = (won) => ({ darts: 9, points: 300, turns: 3, t100: 1, t140: 0, t180: 0, coAttempts: 0, coHits: 0, marks: 0, legsPlayed: 1, legsWon: won ? 1 : 0, setsWon: 0, won, highTurn: 120, highCheckout: 0, highCricket: 0 });
const game = (id, a, b, aw) => ({ id, date: `2026-12-0${id.slice(-1)}T10:00:00Z`, mode: '501', players: [a, b], winner: aw ? a : b, results: { [a]: st(aw), [b]: st(!aw) } });

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const phone = async (label, seed) => {
    const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
    page.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
    page.on('dialog', (d) => d.accept());
    await page.addInitScript(([m, s]) => {
      window.DARTS_FIREBASE = { databaseURL: m, authURL: m, tokenURL: m, apiKey: 'test' };
      if (!localStorage.getItem('darts.players')) { localStorage.setItem('darts.players', JSON.stringify(s.players)); localStorage.setItem('darts.history', JSON.stringify(s.history)); }
    }, [MOCK, seed]);
    await page.goto(URL);
    return page;
  };
  const names = (P) => P.evaluate(() => JSON.parse(localStorage.getItem('darts.players')).map((p) => p.name).sort().join(', '));
  const games = (P) => P.evaluate(() => JSON.parse(localStorage.getItem('darts.history')).length);
  const settle = (P) => P.waitForFunction(() => !document.querySelector('.hint')?.textContent.includes('Szinkronizálás'), null, { timeout: 10000 }).catch(() => {});

  // Panni telefonja: Panni, Bence, 2 meccs. Jóska telefonja: Jóska, Pani (=Panni elírva), 1 meccs.
  const A = await phone('A', { players: [{ id: 'pA', name: 'Panni' }, { id: 'bA', name: 'Bence' }], history: [game('g1', 'pA', 'bA', true), game('g2', 'pA', 'bA', false)] });
  const B = await phone('B', { players: [{ id: 'jB', name: 'Jóska' }, { id: 'pB', name: 'Pani' }], history: [game('g3', 'jB', 'pB', true)] });

  await A.click('[data-action=stats]');
  await A.click('[data-action=team-create]');
  await A.waitForSelector('.team-code');
  const code = (await A.textContent('.team-code')).trim();
  console.log('csapatkód:', code);

  await B.click('[data-action=stats]');
  await B.fill('#teamCode', code.toLowerCase());
  await B.click('[data-action=team-join]');
  await B.waitForTimeout(1500); if (!(await B.$('.team-code'))) console.log('B hiba:', await B.textContent('.online-err').catch(() => '?'));
  await B.waitForSelector('.team-code');
  await B.waitForTimeout(1500);
  console.log('B csatlakozás után:', await names(B), '| meccsek:', await games(B));
  await A.click('[data-action=team-sync]'); await A.waitForTimeout(1200);
  console.log('A frissítés után:', await names(A), '| meccsek:', await games(A));

  // Összevonás A-n: "Pani" -> "Panni"
  await A.waitForTimeout(300);
  const idx = await A.$$eval('[data-action=merge-player]', (e) => e.findIndex((x) => x.getAttribute('aria-label').startsWith('Pani ')));
  await A.click(`[data-action=merge-player] >> nth=${idx}`);
  await A.click('.merge-list [data-action=merge-to]:has-text("Panni")');
  await A.waitForTimeout(1500);
  console.log('A összevonás után:', await names(A), '| Panni meccsei:', await A.evaluate(() => JSON.parse(localStorage.getItem('darts.history')).filter((h) => h.players.includes('pA')).length));
  await B.click('[data-action=team-sync]'); await B.waitForTimeout(1200);
  console.log('B látja az összevonást:', await names(B), '| g3 játékosai:', await B.evaluate(() => JSON.parse(localStorage.getItem('darts.history')).find((h) => h.id === 'g3').players.join(',')));

  // Új játékos és törlés B-n
  await B.click('[data-action=home]');
  await B.fill('#newName', 'Csilla'); await B.click('text=Hozzáad');
  await B.click('[data-action=stats]');
  await B.waitForTimeout(1200);
  const bi = await B.$$eval('[data-action=del-player]', (e) => e.findIndex((x) => x.getAttribute('aria-label').startsWith('Bence ')));
  await B.click(`[data-action=del-player] >> nth=${bi}`);
  await B.waitForTimeout(1500);
  await A.click('[data-action=team-sync]'); await A.waitForTimeout(1200);
  console.log('A látja B változásait:', await names(A));
  console.log('A statisztika szöveg:', (await A.textContent('.team-code + button, .hint')).slice(0, 60));
  const remote = await (await fetch(`${MOCK}/teams/${code.replace('-', '')}.json?auth=x`)).json();
  console.log('szerveren: játékosok', Object.entries(remote.players).map(([k, v]) => `${k}:${v.name || ''}${v.deleted ? '(törölve' + (v.mergedInto ? '→' + v.mergedInto : '') + ')' : ''}`).join(' '), '| meccsek', Object.keys(remote.history).length);
  console.log('hibák:', errors);
  await browser.close();
})().catch((e) => { console.error('TESZT HIBA:', e.message.split('\n')[0]); process.exit(1); });
