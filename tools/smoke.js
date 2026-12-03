// Smoke test: node tools/smoke.js variants/a [seconds]
// Loads the game via file://, presses Space (taps + holds), checks for errors, __game, and a save.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const dir = path.resolve(process.argv[2] || 'game');
  const secs = Number(process.argv[3] || 20);
  const outDir = path.resolve(__dirname, 'out');
  fs.mkdirSync(outDir, { recursive: true });
  const name = path.basename(dir);
  const errors = [];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('file://' + path.join(dir, 'index.html'));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(outDir, name + '-title.png') });

  const end = Date.now() + secs * 1000;
  let i = 0;
  while (Date.now() < end) {
    const hold = [60, 60, 400, 60, 900, 60, 1500][i++ % 7];
    await page.keyboard.down('Space');
    await page.waitForTimeout(hold);
    await page.keyboard.up('Space');
    await page.waitForTimeout(250 + (i % 3) * 200);
  }
  await page.screenshot({ path: path.join(outDir, name + '-play.png') });

  const info = await page.evaluate(() => ({
    hasGame: typeof window.__game === 'object' && window.__game !== null,
    chapter: window.__game && (window.__game.chapter ?? window.__game.state?.chapter),
    storageKeys: Object.keys(localStorage),
    scrollY: window.scrollY,
  }));
  await browser.close();

  const problems = [...errors];
  if (!info.hasGame) problems.push('window.__game missing');
  if (!info.storageKeys.length) problems.push('no localStorage save written');
  if (info.scrollY !== 0) problems.push('page scrolled (Space not prevented)');
  console.log(JSON.stringify({ name, ...info, problems }, null, 1));
  process.exit(problems.length ? 1 : 0);
})();
