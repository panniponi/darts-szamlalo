// Böngészős teszt a botokhoz: ember + Profi bot, 501.
// Futtatás: python3 -m http.server 8765, majd: node test/ui-bot.cjs <kimeneti-mappa>
const { chromium, devices } = require('playwright');

const OUT = process.argv[2] || '.';
const URL = process.env.APP_URL || 'http://localhost:8765/';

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
  const throws = () => page.evaluate(() => JSON.parse(localStorage.getItem('darts.current')).throws);

  await page.goto(URL);
  await page.fill('#newName', 'Panni');
  await page.click('text=Hozzáad');
  await page.click('[data-action=add-bot][data-v=profi]');
  await page.screenshot({ path: `${OUT}/b1-beallitas.png` });
  await page.click('[data-action=start]');

  for (let i = 0; i < 3; i++) await page.click('[data-action=dart][data-seg="20"]');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/b2-bot-dob.png` });
  const busy = await page.$eval('.controls', (el) => el.classList.contains('busy'));
  await page.waitForTimeout(4800);
  const t = await throws();
  console.log('bot közben zárolt billentyűzet:', busy);
  console.log('dobások:', t.length, 'bot nyilai:', t.filter((d) => d.bot).length);
  console.log('bemondás:', (await page.evaluate(() => window.__said)).filter((s) => s.trim()));
  await page.screenshot({ path: `${OUT}/b3-bot-utan.png` });

  await page.click('[data-action=undo]');
  const after = await throws();
  console.log('visszavonás után dobások:', after.length, '(várt: 2)');
  await page.waitForTimeout(2500);
  console.log('visszavonás után a bot nem dobott újra:', (await throws()).length === 2);
  console.log('hibák:', errors);
  await browser.close();
})();
