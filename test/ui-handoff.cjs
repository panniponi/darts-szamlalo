// Meccs átvitele másik telefonra – böngészős teszt ál-Firebase szerverrel.
// Futtatás: node test/mock-firebase.cjs 8790 & python3 -m http.server 8765 & node test/ui-handoff.cjs
const { chromium, devices } = require('playwright');
const URL = process.env.APP_URL || 'http://localhost:8765/';
const MOCK = process.env.MOCK_URL || 'http://localhost:8790';
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const phone = async (label) => {
    const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
    page.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
    page.on('dialog', (d) => d.accept());
    await page.addInitScript((m) => {
      window.DARTS_FIREBASE = { databaseURL: m, authURL: m, tokenURL: m, apiKey: 'test' };
      window.__said = []; speechSynthesis.speak = (u) => { if (u.text.trim()) window.__said.push(u.text); setTimeout(() => u.onend && u.onend(), 20); };
    }, MOCK);
    return page;
  };
  const A = await phone('A'); const B = await phone('B');
  await A.goto(URL);
  for (const n of ['Panni', 'Bence']) { await A.fill('#newName', n); await A.click('text=Hozzáad'); }
  await A.click('[data-action=mode][data-v="501"]');
  await A.click('[data-action=start]');
  for (let i = 0; i < 3; i++) { await A.click('[data-action=mult][data-v="3"]'); await A.click('[data-action=dart][data-seg="20"]'); }
  await A.click('[data-action=dart][data-seg="5"]');
  await A.click('[data-action=quit]');
  await A.click('[data-action=handoff]');
  await A.waitForSelector('.handoff .code');
  const code = (await A.textContent('.handoff .code')).trim();
  console.log('átvételi kód:', code);

  await B.goto(`${URL}?take=${code}`);
  console.log('B képernyő kód mező:', await B.inputValue('#takeCode'));
  await B.click('[data-action=take]');
  await B.waitForSelector('.tc-label');
  await B.waitForTimeout(300);
  console.log('B:', await B.textContent('.tc-label'), '| pontok:', await B.$$eval('.pcard .score', (x) => x.map((y) => y.textContent.trim()).join(' / ')), '| nyilak:', await B.$$eval('.tcd', (x) => x.map((y) => y.textContent).join('|')));
  console.log('B játékosai:', await B.evaluate(() => JSON.parse(localStorage.getItem('darts.players')).map((p) => p.name).join(', ')), '| mondta:', await B.evaluate(() => window.__said));
  await A.waitForFunction(() => document.querySelector('.handoff')?.textContent.includes('Átvették'), null, { timeout: 8000 });
  console.log('A látja: átvették');
  // B folytatja
  await B.click('[data-action=dart][data-seg="20"]'); await B.click('[data-action=dart][data-seg="20"]');
  console.log('B folytatás után:', await B.$$eval('.tcd', (x) => x.map((y) => y.textContent).join('|')));
  console.log('hibák:', errors);
  await browser.close();
})().catch((e) => { console.error('TESZT HIBA:', e.message.split('\n')[0]); process.exit(1); });
