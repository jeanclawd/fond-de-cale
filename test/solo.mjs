// Plays whole games against bots in a real browser, from the file on disk, clicking like a person. Screenshots go to test/.
import { chromium } from 'playwright'; import assert from 'assert'; import path from 'path';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), errs = [], shots = new Set();
for (const [w, h, loc] of [[360, 660, 'fr-FR'], [1280, 800, 'en-GB']]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, locale: loc }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.FDC_DEBUG = 1; const D = Date.now.bind(Date), t0 = D(); Date.now = () => t0 + (D() - t0) * 12; });
  await p.goto('file://' + path.resolve('index.html')); await p.evaluate(() => document.fonts.ready); assert(await p.evaluate(() => [...document.querySelectorAll('.fan .card')].every(e => e.getBoundingClientRect().right <= innerWidth + 1)), 'card fan too wide');
  const shot = async (n) => { assert(await p.evaluate(() => [...document.querySelectorAll('.foe .money, .acts b')].every(e => { const a = e.getBoundingClientRect(), z = e.parentElement.closest('.foe, button').getBoundingClientRect(); return a.right <= z.right + 1; })), 'text spills out in ' + n); const k = `${w}-${n}`; if (!shots.has(k)) { shots.add(k); await p.waitForTimeout(350); await p.screenshot({ path: `test/${k}.png`, fullPage: true }); } };
  await shot('home'); await p.click('.menu [data-a=rules]'); await shot('rules'); await p.click('[data-a=close]'); await p.fill('#name', 'Yann'); await p.click('[data-a=solo]'); await shot('lobby');
  await p.click('[data-a=bot]'); await p.click('[data-a=bot]'); await p.click('[data-a=start]');
  for (let g = 0; g < 2; g++) {
    for (let i = 0; ; i++) {
      assert(i < 4000, 'game does not end');
      const s = await p.evaluate(() => ({ phase: view.phase, mine: myMove(), wide: document.documentElement.scrollWidth - innerWidth, aim }));
      assert(s.wide <= 0, 'page too wide in ' + s.phase);
      if (s.phase === 'over') { await shot('over'); break; }
      if (s.mine) { await shot(s.aim ? 'aim' : s.phase); await p.evaluate(() => { const l = [...document.querySelectorAll('.mine button:not(:disabled):not(.quiet)')]; l[Math.random() * l.length | 0]?.click(); }); }
      await p.waitForTimeout(60);
    }
    await p.click('[data-a=again]');
  }
  console.log(w, 'two games finished'); await c.close();
}
await b.close(); assert.deepEqual(errs, []); console.log('no page errors');
