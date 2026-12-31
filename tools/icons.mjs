// Draws the app icons from the game's own octopus: node tools/icons.mjs
import { chromium } from 'playwright'; import fs from 'fs'; fs.mkdirSync('icons', { recursive: true });
const Art = new Function(fs.readFileSync('src/art.js', 'utf8') + ';return Art')();
const svg = k => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${Art.TINT.octopus}"/><g transform="translate(50 50) scale(${k}) translate(-50 -53)">${Art.raw('octopus')}</g></svg>`;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
for (const [f, s, k] of [['icon-192', 192, .92], ['icon-512', 512, .92], ['maskable-512', 512, .7], ['apple-touch-icon', 180, .86]]) { const p = await b.newPage({ viewport: { width: s, height: s } }); await p.setContent(`<style>*{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>${svg(k)}`); await p.screenshot({ path: `icons/${f}.png` }); await p.close(); }
await b.close();
