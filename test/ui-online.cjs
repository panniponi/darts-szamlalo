// Online játék böngészős tesztje két külön "telefonnal", ál-Firebase szerverrel.
// Futtatás: node test/mock-firebase.cjs 8790 & python3 -m http.server 8765 & node test/ui-online.cjs <kimeneti-mappa>
const { chromium, devices } = require('playwright');
const OUT = process.argv[2] || '.';
const URL = process.env.APP_URL || 'http://localhost:8765/';
const MOCK = process.env.MOCK_URL || 'http://localhost:8790';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const phone = async (label) => {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
    if (process.env.DEBUG) page.on('console', (m) => console.log(label, 'console:', m.text().slice(0, 200)));
    page.on('dialog', (d) => d.accept());
    await page.addInitScript((m) => {
      window.DARTS_FIREBASE = { databaseURL: m, authURL: m, tokenURL: m, apiKey: 'test' };
      window.__said = [];
      if (window.speechSynthesis) window.speechSynthesis.speak = (u) => { if (u.text.trim()) window.__said.push(u.text); setTimeout(() => u.onend && u.onend(), 50); };
    }, MOCK);
    page.said = async () => { await page.waitForTimeout(400); const s = await page.evaluate(() => window.__said.splice(0)); return s; };
    return page;
  };
  const A = await phone('Panni');
  const B = await phone('Jóska');
  const label = (p) => p.textContent('.tc-label');

  // Panni indít
  await A.goto(URL);
  await A.fill('#newName', 'Panni'); await A.click('text=Hozzáad');
  await A.click('[data-action=mode][data-v="301"]');
  await A.click('[data-action=online]');
  await A.click('[data-action=online-me]');
  await A.click('[data-action=online-host]');
  await A.waitForSelector('.online-wait .code');
  const code = (await A.textContent('.online-wait .code')).trim();
  console.log('kód:', code);
  await A.screenshot({ path: `${OUT}/o-host.png` });

  // Jóska csatlakozik a linkkel
  await B.goto(URL);
  await B.fill('#newName', 'Jóska'); await B.click('text=Hozzáad');
  await B.goto(`${URL}?join=${code}`);
  await B.click('[data-action=online-me]');
  await B.click('[data-action=online-join]');
  await A.waitForSelector('.tc-label');
  await B.waitForSelector('.tc-label');
  console.log('indulás A:', await A.said(), '| B:', await B.said());
  console.log('soron A:', await label(A), '| B:', await label(B));

  // Jóska nem tud dobni Panni helyett
  await B.click('[data-action=dart][data-seg="20"]', { force: true });
  console.log('B próbált dobni, A dobásai:', await A.$$eval('.tcd', (e) => e.map((x) => x.textContent).join('|')));

  // Panni: T20 T20 T20
  for (let i = 0; i < 3; i++) { await A.click('[data-action=mult][data-v="3"]'); await A.click('[data-action=dart][data-seg="20"]'); }
  await B.waitForFunction(() => document.querySelector('.tc-label')?.textContent.includes('Jóska dob'));
  console.log('180 után A mondta:', await A.said(), '| B mondta:', await B.said());
  console.log('soron A:', await label(A), '| B:', await label(B));
  await B.screenshot({ path: `${OUT}/o-guest-turn.png` });

  // Jóska: 20, aztán X
  await B.click('[data-action=dart][data-seg="20"]');
  await A.waitForFunction(() => [...document.querySelectorAll('.tcd')].some((x) => x.textContent === '20'));
  console.log('A látja Jóska nyilát: ok');
  await A.screenshot({ path: `${OUT}/o-host-wait.png` });
  // Panni nem vonhatja vissza Jóska nyilát
  await A.click('[data-action=undo]', { force: true });
  await A.waitForTimeout(300);
  console.log('A visszavonás-kísérlet után B nyilai:', await B.$$eval('.tcd', (e) => e.map((x) => x.textContent).join('|')));
  // Jóska visszavonja, majd X
  await B.click('[data-action=undo]');
  await A.waitForFunction(() => ![...document.querySelectorAll('.tcd')].some((x) => x.textContent === '20'));
  console.log('Jóska visszavonása átment A-ra: ok');
  await B.click('[data-action=dart][data-seg="5"]');
  if (process.env.DEBUG) console.log('B 5 után:', await label(B), await B.$$eval('.tcd', (e) => e.map((x) => x.textContent).join('|')), await B.$$eval('[data-action=rest]', (e) => e.length));
  await B.click('[data-action=miss]'); await B.click('[data-action=miss]');
  await A.waitForFunction(() => document.querySelector('.tc-label')?.textContent.includes('Panni dob'));
  console.log('Jóska köre után A mondta:', await A.said());

  // Panni újratölti az oldalt: visszacsatlakozik
  await A.reload();
  await A.click('[data-action=resume]').catch(() => {});
  await A.waitForSelector('.tc-label');
  for (let i = 0; i < 3; i++) await A.click('[data-action=dart][data-seg="1"]');
  await B.waitForFunction(() => document.querySelector('.tc-label')?.textContent.includes('Jóska dob'));
  console.log('újratöltés után is szinkron: ok; fejléc A:', (await A.textContent('header .who')).replace(/\s+/g, ' ').trim());

  // Panni kilép
  await A.click('[data-action=quit]');
  await B.waitForFunction(() => document.querySelector('.tc-label')?.textContent.includes('kilépett'));
  console.log('B látja a kilépést:', await label(B), '| mondta:', await B.said());
  await B.screenshot({ path: `${OUT}/o-left.png` });
  console.log('hibák:', errors);
  await browser.close();
})().catch(async (e) => { console.error('TESZT HIBA:', e.message.split('\n')[0]); process.exit(1); });
