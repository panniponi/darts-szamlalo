// Böngészős füstteszt: végigkattint néhány meccset telefon-méretben, és képernyőképeket készít.
// Futtatás: python3 -m http.server 8765 (a tároló gyökerében), majd: node test/ui-smoke.cjs <kimeneti-mappa>
const { chromium, devices } = require('playwright');

const OUT = process.argv[2] || '.';
const URL = process.env.APP_URL || 'http://localhost:8765/';

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  // A bemondott szövegeket naplózzuk, hogy ellenőrizhetők legyenek.
  await page.addInitScript(() => {
    window.__said = [];
    if (window.speechSynthesis) window.speechSynthesis.speak = (u) => window.__said.push(u.text);
  });
  const said = async () => { await page.waitForTimeout(900); const s = await page.evaluate(() => window.__said.filter((t) => t.trim())); await page.evaluate(() => { window.__said = []; }); return s; };
  const dart = async (seg, mult = 1) => {
    if (mult > 1) await page.click(`[data-action=mult][data-v="${mult}"]`);
    await page.click(`[data-action=dart][data-seg="${seg}"]`);
  };
  const miss = (n = 1) => (async () => { for (let i = 0; i < n; i++) await page.click('[data-action=miss]'); })();
  const newGame = async (mode) => {
    if (await page.$('[data-action=quit]')) await page.click('[data-action=quit]');
    if (await page.$('[data-action=discard]')) await page.click('[data-action=discard]');
    await page.click(`[data-action=mode][data-v="${mode}"]`);
    await page.click('[data-action=start]');
  };

  await page.goto(URL);
  for (const n of ['Panni', 'Bence']) { await page.fill('#newName', n); await page.click('text=Hozzáad'); }
  await page.screenshot({ path: `${OUT}/1-beallitas.png` });

  await newGame('501');
  await said();
  await dart(20, 3); await dart(20, 3); await dart(20);
  console.log('501 kör:', await said());
  await dart(19, 3); await dart(5);
  await page.screenshot({ path: `${OUT}/2-501.png` });

  await newGame('cricket');
  await dart(20, 3); await dart(20, 3); await dart(19, 2);
  console.log('cricket kör:', await said());
  await miss(3);
  console.log('cricket 0 pont:', await said());
  await dart(18, 3);
  await page.screenshot({ path: `${OUT}/3-cricket.png` });
  await miss(2); await said();
  await dart(20, 2); await dart(20);
  console.log('cricket kiment:', await said());

  await newGame('clock');
  await page.click('text=T1'); await page.click('[data-action=cdart] >> nth=0'); await page.click('[data-action=rest]');
  console.log('körbe:', await said());
  await page.screenshot({ path: `${OUT}/4-korbe.png` });

  await newGame('301');
  await dart(20, 3); await dart(20, 3); await dart(20, 3); await miss(3);
  await said();
  await dart(20, 3); await dart(20, 3); // 1 marad dupla kiszállónál -> SOK
  await page.waitForTimeout(100);
  await page.screenshot({ path: `${OUT}/5-sok.png` });
  console.log('bust:', await said());
  await miss(3);
  await said();
  await page.screenshot({ path: `${OUT}/5b-kiszallo.png` });
  console.log('kiszálló-javaslat:', await page.textContent('.term .co'));
  await dart(20, 3); await dart(17, 3); await dart(5, 2); // 121 kiszálló
  console.log('győzelem:', await said());
  await page.screenshot({ path: `${OUT}/6-gyozelem.png` });

  await page.click('[data-action=home]');
  await page.click('[data-action=toggle-names]');
  await page.screenshot({ path: `${OUT}/8-nevek-ki.png`, fullPage: true });
  await page.click('[data-action=mode][data-v="cricket"]');
  await page.click('[data-action=start]');
  await said();
  await miss(3);
  console.log('nevek nélkül, cricket 0:', await said());
  await dart(20, 3); await page.click('[data-action=mult][data-v="2"]');
  await page.screenshot({ path: `${OUT}/9-dupla-aktiv.png` });
  await page.click('[data-action=quit]');
  await page.click('[data-action=stats]');
  await page.screenshot({ path: `${OUT}/7-statisztika.png`, fullPage: true });

  console.log('hibák:', errors);
  await browser.close();
})();
