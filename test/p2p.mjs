// A whole game on 3 phones through a local relay (start test/relay.cjs first). BLOCK=1: no direct connection possible. LIVE=1: real public relays.
import { chromium } from 'playwright'; import assert from 'assert';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1), ...a), errs = [];
async function phone(n) {
  const c = await b.newContext({ viewport: { width: 360, height: 700 }, locale: n === 'Ana' ? 'fr-FR' : 'en-GB', serviceWorkers: 'block' });
  await c.addInitScript(([block, live]) => { window.FDC_DEBUG = 1; if (!live) window.FDC_RELAYS = ['ws://localhost:8124']; if (block) { const O = RTCPeerConnection; window.RTCPeerConnection = class extends O { constructor(x) { super({ ...x, iceTransportPolicy: 'relay' }); } }; } }, [!!process.env.BLOCK, !!process.env.LIVE]);
  const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); return p;
}
const last = p => p.evaluate(() => window.fdcLog?.length ? JSON.parse(window.fdcLog.at(-1)) : null);
const host = await phone('Host'); await host.goto('http://localhost:8123/'); await host.fill('#name', 'Host'); await host.click('[data-a=host]'); await host.waitForSelector('.qr');
const code = await host.textContent('.big'), all = [host]; log('table', code);
for (const n of ['Ana', 'Ben']) { const p = await phone(n); await p.goto('http://localhost:8123/#' + code); await p.fill('#name', n); await p.click('[data-a=join]'); all.push(p); }
await host.waitForFunction(() => document.querySelectorAll('.people b').length === 3, null, { timeout: 60000 }); log('3 players at the table');
await host.waitForTimeout(500); await host.screenshot({ path: 'test/p2p-lobby.png' }); await host.click('[data-a=start]');
let moves = 0, reloaded = 0, over = false;
for (let k = 0; k < 3000 && !over; k++) {
  for (const p of all) {
    const v = await last(p); if (!v) continue; if (v.phase === 'over') { over = true; break; }
    if (v.waiting.includes(v.me) && await p.evaluate(() => { const bot = Rules.bot(view), s = bot.t === 'do' ? `[data-a=do][data-x=${bot.k}]` : bot.t === 'block' ? `[data-a=block][data-x=${bot.role}]` : bot.t === 'scout' ? `[data-a=scout][data-x="${+bot.swap}"]` : 'i' in bot ? `[data-a=${bot.t}][data-x="${bot.i}"]` : `[data-a=${bot.t}]`; const e = document.querySelector('.mine ' + s); e?.click(); if (bot.t === 'do' && bot.target) document.querySelector(`.acts [data-a=aim][data-x=${bot.target}]`)?.click(); return !!e; })) moves++;
  }
  for (const [at, p, who] of [[4, all[1], 'guest'], [8, host, 'host']]) if (moves >= at && reloaded < at && !over) { reloaded = at; const v0 = await last(host); await p.reload(); await p.waitForFunction(v => window.fdcLog?.length && JSON.parse(window.fdcLog.at(-1)).v >= v, v0.v, { timeout: 60000 }); for (const g of all) await g.waitForFunction(v => JSON.parse(window.fdcLog.at(-1)).v >= v, v0.v, { timeout: 60000 }); log(who, 'reloaded and is back'); }
  await host.waitForTimeout(100);
}
assert(over, 'finished'); await host.waitForTimeout(1500); let views = 0;
for (const p of all) for (const s of await p.evaluate(() => window.fdcLog)) { const v = JSON.parse(s); views++; assert(!s.includes('"key"') && !s.includes('"deck"')); if (v.phase !== 'over') for (const x of v.players) if (x.id !== v.me) x.cards.forEach(c => assert(c.lost || c.r === null, 'leak')); }
const w = await Promise.all(all.map(async p => (await last(p)).winner)); assert(w.every(x => x === w[0]), 'same winner everywhere');
log('game over after', moves, 'moves;', views, 'views checked, no hidden card sent'); assert.deepEqual(errs, []); await b.close();
