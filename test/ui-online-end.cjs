// Online játék vége: győzelem, statisztika mindkét telefonon, visszavágó, ál-Firebase szerverrel.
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


  const dart = async (P, seg, m = 1) => { if (m > 1) await P.click(`[data-action=mult][data-v="${m}"]`); await P.click(`[data-action=dart][data-seg="${seg}"]`); };
  const waitTurn = (P, n) => P.waitForFunction((x) => document.querySelector('.tc-label')?.textContent.includes(`${x} dob`) && !document.querySelector('.tc-label')?.textContent.includes('…'), n);
  // 301, dupla kiszálló: Panni 180, Jóska 0, Panni T20 T11 D14 = 121 -> kiszállt
  for (let i = 0; i < 3; i++) await dart(A, 20, 3);
  await waitTurn(B, 'Jóska');
  for (let i = 0; i < 3; i++) await B.click('[data-action=miss]');
  await waitTurn(A, 'Panni');
  await dart(A, 20, 3); await dart(A, 11, 3); await dart(A, 14, 2);
  await B.waitForSelector('.overlay .sheet');
  console.log('győzelem A:', (await A.textContent('.overlay h1')).trim(), '| B:', (await B.textContent('.overlay h1')).trim());
  console.log('B mondta:', await B.said());
  console.log('vissza gomb A-nál:', !!(await A.$('.overlay [data-action=undo]')), '| B-nél:', !!(await B.$('.overlay [data-action=undo]')));
  const hist = async (P) => P.evaluate(() => JSON.parse(localStorage.getItem('darts.history') || '[]').map((h) => `${h.mode} nyertes:${h.winner.slice(0, 4)} játékosok:${h.players.length}`));
  console.log('előzmény A:', await hist(A), '| B:', await hist(B));
  await B.screenshot({ path: `${OUT}/o-win.png` });
  // Jóska kér visszavágót: most ő kezd
  await B.click('[data-action=rematch]');
  await A.waitForFunction(() => !document.querySelector('.overlay') && document.querySelector('.tc-label')?.textContent.includes('Jóska'));
  console.log('visszavágó A:', await label(A), '| B:', await label(B), '| A mondta:', await A.said());
  // statisztika oldal Jóskánál
  await B.click('[data-action=quit]');
  await B.click('[data-action=stats]');
  console.log('B statisztika:', (await B.textContent('.page')).replace(/\s+/g, ' ').slice(0, 120));
  console.log('hibák:', errors);
  await browser.close();
})().catch((e) => { console.error('TESZT HIBA:', e.message.split('\n')[0]); process.exit(1); });
