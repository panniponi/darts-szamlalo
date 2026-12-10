// Böngészős teszt az új játékmódokhoz: mindegyiket elindítja, dob pár kört, megnyitja a szabályokat.
// Futtatás: python3 -m http.server 8765, majd: node test/ui-modes.cjs <kimeneti-mappa>
const { chromium, devices } = require('playwright');

const OUT = process.argv[2] || '.';
const URL = process.env.APP_URL || 'http://localhost:8765/';
const MODES = ['killer', 'shanghai', 'halve', 'highscore', 'golf', 'bob27', 'co121', 'cricket-cut', 'cricket-rand'];

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.addInitScript(() => {
    window.__said = [];
    if (window.speechSynthesis) window.speechSynthesis.speak = (u) => window.__said.push(u.text);
  });
  const said = async () => { await page.waitForTimeout(900); const s = await page.evaluate(() => window.__said.filter((t) => t.trim())); await page.evaluate(() => { window.__said = []; }); return s; };

  await page.goto(URL);
  for (const n of ['Panni', 'Bence']) { await page.fill('#newName', n); await page.click('text=Hozzáad'); }

  // Egy dobás: a célgombos módokban az első célgomb, máshol egy számgomb
  const hit = async () => {
    if (await page.$('[data-action=cdart]')) await page.click('[data-action=cdart] >> nth=0');
    else await page.click('[data-action=dart][data-seg="20"]');
  };

  for (const m of MODES) {
    if (await page.$('[data-action=quit]')) await page.click('[data-action=quit]');
    if (await page.$('[data-action=discard]')) await page.click('[data-action=discard]');
    const mode = m.startsWith('cricket') ? 'cricket' : m;
    await page.click(`[data-action=mode][data-v="${mode}"]`);
    if (mode === 'cricket') {
      await page.click(`[data-action=cr-cut][data-v="${m === 'cricket-cut' ? 1 : 0}"]`);
      await page.click(`[data-action=cr-rand][data-v="${m === 'cricket-rand' ? 1 : 0}"]`);
    }
    await page.click('[data-action=start]');
    await said();
    for (let i = 0; i < 6; i++) await hit();
    const text = await said();
    const cards = await page.$$eval('.pcard .sub, .cr-head .nm', (e) => e.map((x) => x.textContent.trim()).slice(0, 2));
    console.log(m, '| bemondás:', JSON.stringify(text), '| kártyák:', JSON.stringify(cards));
    await page.screenshot({ path: `${OUT}/m-${m}.png` });
    await page.click('[data-action=rules] >> nth=0');
    if (m === 'killer') await page.screenshot({ path: `${OUT}/m-rules-killer.png` });
    await page.click('.rules-sheet [data-action=close-rules]');
  }
  // A főmenüben is nyílik a szabály
  await page.click('[data-action=quit]');
  await page.click('[data-action=mode][data-v="halve"]');
  await page.screenshot({ path: `${OUT}/m-setup.png`, fullPage: true });
  await page.click('[data-action=rules]');
  console.log('főmenü szabály:', await page.textContent('.rules-sheet h1'));
  console.log('hibák:', errors);
  await browser.close();
})();
