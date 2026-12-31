import { build } from 'esbuild'; import fs from 'fs';
fs.writeFileSync('vendor-entry.js', `import {joinRoom,getRelaySockets} from 'trystero';import {createEvent,createSigner,topicToKind} from './node_modules/@trystero-p2p/nostr/dist/protocol.mjs';import qrcode from 'qrcode-generator';export {joinRoom,getRelaySockets,createEvent,createSigner,topicToKind,qrcode};`);
const r = await build({ entryPoints: ['vendor-entry.js'], bundle: true, minify: true, format: 'iife', globalName: 'LIBS', write: false, metafile: true, target: 'es2022', legalComments: 'none' });
const face = (n, p, w) => `@font-face{font-family:'${n}';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync('node_modules/' + p).toString('base64')}) format('woff2')}`;
const sans = w => face('Alegreya Sans', `@fontsource/alegreya-sans/files/alegreya-sans-latin-${w}-normal.woff2`, w);
const fonts = [face('Grenze Gotisch', '@fontsource-variable/grenze-gotisch/files/grenze-gotisch-latin-wght-normal.woff2', '100 900'), sans(500), sans(700), sans(800)].join('\n');
const game = 'const { joinRoom, getRelaySockets, createEvent, createSigner, topicToKind, qrcode } = LIBS;\n' + ['rules', 'text', 'art', 'sound', 'relay', 'net', 'main'].map(x => fs.readFileSync(`src/${x}.js`, 'utf8')).join('\n');
const out = fs.readFileSync('src/shell.html', 'utf8').replace('/*FONTS*/', () => fonts).replace('/*LIBS*/', () => r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')).replace('/*GAME*/', () => game);
fs.writeFileSync('index.html', out);
/* licences of everything that ends up inside index.html */
const pk = [...new Set(Object.keys(r.metafile.inputs).map(p => p.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1]).filter(Boolean))].concat('@fontsource-variable/grenze-gotisch', '@fontsource/alegreya-sans').sort();
fs.writeFileSync('THIRD_PARTY_LICENSES.txt', pk.map(p => { const d = 'node_modules/' + p, j = JSON.parse(fs.readFileSync(d + '/package.json')), f = fs.readdirSync(d).find(x => /^licen[sc]e/i.test(x)); return `=== ${p} ${j.version} (${j.license}) ===\n\n${f ? fs.readFileSync(d + '/' + f, 'utf8').trim() : 'No licence file in the package; licence as declared above.'}\n`; }).join('\n'));
console.log((out.length / 1024 | 0) + ' KB,', pk.join(', '));
