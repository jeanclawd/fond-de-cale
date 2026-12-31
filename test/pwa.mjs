// Installable, and playable offline? node test/pwa.mjs [url]
import { chromium } from 'playwright'; import assert from 'assert';
const url = process.argv[2] || 'https://jeanclawd.github.io/fond-de-cale/', b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const c = await b.newContext({ viewport: { width: 360, height: 700 } }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500);
const cdp = await c.newCDPSession(p), i = await cdp.send('Page.getInstallabilityErrors'), m = await cdp.send('Page.getAppManifest');
console.log('installability errors', JSON.stringify(i.installabilityErrors), 'manifest errors', JSON.stringify(m.errors)); assert.equal(m.errors.length, 0); assert.equal(i.installabilityErrors.filter(e => e.errorId !== 'in-incognito').length, 0);
await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = async () => { window.asked = 1; }; dispatchEvent(e); }); await p.click('[data-a=install]'); assert.equal(await p.evaluate(() => window.asked), 1); console.log('install button works');
await c.setOffline(true); await p.reload(); await p.fill('#name', 'Off'); await p.click('[data-a=solo]'); await p.click('[data-a=start]'); await p.waitForSelector('.hand .card'); console.log('plays offline'); assert.deepEqual(errs, []); await b.close();
