// Simulates bot games and checks after every move that no sailor or coin appears from nowhere, and nobody sees too much.
const fs = require('fs'), assert = require('assert');
const Rules = new Function(fs.readFileSync(__dirname + '/../src/rules.js', 'utf8') + ';return Rules')();
const { ACTS } = Rules, setup = (hands, coins = 5) => { const s = Rules.create(); hands.forEach((h, i) => Rules.add(s, { name: 'P' + i, bot: true })); Rules.act(s, 'p1', { t: 'start' }, true);
  s.deck = Rules.ROLES.flatMap(r => [r, r, r]); hands.forEach((h, i) => { s.players[i].cards = h.map(r => { s.deck.splice(s.deck.indexOf(r), 1); return { r, lost: false }; }); s.players[i].coins = coins; }); s.turn = 'p1'; s.phase = 'turn'; s.hold = 2; return s; };
const go = (s, id, a) => Rules.act(s, id, { n: s.step, ...a });
const R = 'rat', O = 'octopus', S = 'swordfish', T = 'turtle', G = 'gull', c = (s, i) => s.players[i].coins, L = (s, i) => Rules.live(s.players[i]);

{ // a true claim, doubted: the doubter loses a sailor, then the action still happens
  const s = setup([[R, S], [T, T], [G, O]]); go(s, 'p1', { t: 'do', k: 'rations' }); assert.equal(go(s, 'p2', { t: 'doubt' }), null);
  assert.equal(s.phase, 'lose'); assert.equal(s.loser, 'p2'); go(s, 'p2', { t: 'lose', i: 0 }); assert.equal(L(s, 1), 1); assert.equal(c(s, 0), 8); assert.equal(s.turn, 'p2'); }
{ // a lie, caught: no action, the price is returned
  const s = setup([[R, R], [T, G], [G, O]]); go(s, 'p1', { t: 'do', k: 'duel', target: 'p2' }); assert.equal(c(s, 0), 2); go(s, 'p3', { t: 'doubt' }); assert.equal(s.loser, 'p1'); go(s, 'p1', { t: 'lose', i: 1 }); assert.equal(c(s, 0), 5); assert.equal(L(s, 1), 2); }
{ // a duel stopped by a real turtle: the price is spent and falls in the hold
  const s = setup([[S, R], [T, G], [G, O]]); go(s, 'p1', { t: 'do', k: 'duel', target: 'p2' }); assert.equal(go(s, 'p3', { t: 'block', role: T }), 'phase'); go(s, 'p2', { t: 'block', role: T }); go(s, 'p1', { t: 'pass' }); go(s, 'p3', { t: 'pass' });
  assert.equal(c(s, 0), 2); assert.equal(L(s, 1), 2); assert.equal(s.hold, 6); assert.equal(s.turn, 'p2'); }
{ // a fake block, caught: the blocker loses one sailor for the lie and one for the duel
  const s = setup([[S, R], [G, G], [G, O]]); go(s, 'p1', { t: 'do', k: 'duel', target: 'p2' }); go(s, 'p2', { t: 'block', role: T }); go(s, 'p1', { t: 'doubt' }); go(s, 'p2', { t: 'lose', i: 0 }); assert.equal(L(s, 1), 0); assert.equal(s.turn, 'p3'); }
{ // the target wrongly doubts the duel, and may still block it
  const s = setup([[S, R], [T, G], [G, O]]); go(s, 'p1', { t: 'do', k: 'duel', target: 'p2' }); go(s, 'p2', { t: 'doubt' }); go(s, 'p2', { t: 'lose', i: 1 }); assert.equal(s.phase, 'respond'); assert.deepEqual(Rules.waiting(s), ['p2']); go(s, 'p2', { t: 'block', role: T }); assert.equal(s.phase, 'block'); }
{ // ten coins force a mutiny, old messages are refused, targets must be alive
  const s = setup([[S, R], [T, G]], 10); assert.equal(go(s, 'p1', { t: 'do', k: 'scavenge' }), 'forced'); assert.equal(Rules.act(s, 'p1', { t: 'do', k: 'mutiny', target: 'p2', n: s.step - 1 }), 'stale'); assert.equal(go(s, 'p1', { t: 'do', k: 'mutiny', target: 'p1' }), 'target'); assert.equal(go(s, 'p1', { t: 'do', k: 'constructor' }), 'phase'); assert.equal(go(s, 'p2', { t: 'pass' }), 'phase'); assert.equal(go(s, 'p1', { t: 'do', k: 'mutiny', target: 'p2' }), null); assert.equal(s.loser, 'p2'); }
{ // diving: only the diver sees the drawn sailor
  const s = setup([[T, R], [T, G]]); go(s, 'p1', { t: 'do', k: 'dive' }); go(s, 'p2', { t: 'pass' }); assert(Rules.view(s, 'p1').extra); assert.equal(Rules.view(s, 'p2').extra, null); const x = s.extra; go(s, 'p1', { t: 'dive', i: 1 }); assert.equal(s.players[0].cards[1].r, x); assert.equal(s.deck.length, 11); }

const N = +process.argv[2] || 3000, stats = {}, used = {}; let caught = 0, doubts = 0;
for (let g = 0; g < N; g++) {
  const s = Rules.create(), n = 2 + g % 5; for (let i = 0; i < n; i++) Rules.add(s, { name: 'B', bot: true });
  Rules.act(s, 'p1', { t: 'start' }, true); let moves = 0, turns = 0;
  while (s.phase !== 'over') {
    assert(++moves < 3000, 'endless game'); const w = Rules.waiting(s); assert(w.length, 'nobody to move in ' + s.phase);
    const id = w[Rules.rnd(w.length)], v = Rules.view(s, id, 'p1');
    for (const p of v.players) if (p.id !== id) p.cards.forEach(x => assert(x.lost || x.r === null)); assert(!('deck' in v) && !('key' in v.players[0])); if (s.turn !== id) assert(!v.extra && !v.peek?.r);
    const a = Rules.bot(v); if (a.t === 'do') { turns++; used[a.k] = (used[a.k] || 0) + 1; }
    const e = Rules.act(s, id, a); assert.equal(e, null, JSON.stringify([e, a, s.phase]));
    if (a.t === 'doubt') { doubts++; if (s.log.slice(-6).some(x => x.k === 'lie')) caught++; }
    const all = [...s.deck, ...s.players.flatMap(p => p.cards.map(x => x.r)), ...(s.extra ? [s.extra] : [])]; assert.equal(all.length, 15); for (const r of Rules.ROLES) assert.equal(all.filter(x => x === r).length, 3);
    assert(s.hold >= 0 && s.hold <= 6 && s.players.every(p => p.coins >= 0 && p.coins < 16));
  }
  assert.equal(Rules.alive(s).length, 1); (stats[n] ||= []).push(turns);
}
console.log(N, 'games fine. Average turns by table size:', Object.fromEntries(Object.entries(stats).map(([k, l]) => [k, +(l.reduce((a, b) => a + b) / l.length).toFixed(1)])));
console.log('actions', used, 'doubts per game', (doubts / N).toFixed(1), 'about', Math.round(100 * caught / doubts) + '% right');
