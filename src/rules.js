/* ---------- RULES: plain functions over one state object, no graphics, no network ---------- */
const Rules = (() => {
  const MAX = 6, HOLD_MAX = 6, FORCED = 10, COPIES = 3;
  const ROLES = ['rat', 'octopus', 'swordfish', 'turtle', 'gull'];
  /* role: the sailor you claim. block: the sailors that stop it. any: everybody may block, not only the target. */
  const ACTS = {
    scavenge: {}, hold: { block: ['rat'], any: true }, mutiny: { cost: 7, target: true },
    rations: { role: 'rat' }, steal: { role: 'octopus', target: true, block: ['octopus', 'gull'] },
    duel: { role: 'swordfish', cost: 3, target: true, block: ['turtle'] },
    dive: { role: 'turtle' }, scout: { role: 'gull', target: true },
  };
  const rnd = n => { // unbiased random integer 0..n-1
    const lim = 256 - 256 % n, b = new Uint8Array(1);
    do crypto.getRandomValues(b); while (b[0] >= lim);
    return b[0] % n;
  };
  const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
  const create = () => ({ gid: uid().slice(0, 6), v: 1, step: 0, phase: 'lobby', players: [], seq: 0, deck: [], hold: 0, turn: null, pend: null, loser: null, then: null, extra: null, peek: null, winner: null, log: [], logN: 0 });
  const find = (s, id) => s.players.find(p => p.id === id);
  const live = p => p.cards.filter(c => !c.lost).length;
  const alive = s => s.players.filter(p => live(p) > 0);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const note = (s, k, o = {}) => { s.log.push({ n: ++s.logN, k, ...o }); if (s.log.length > 40) s.log.shift(); };
  const phase = (s, x) => { s.phase = x; s.step++; };
  const spill = (s, n) => { s.hold = Math.min(HOLD_MAX, s.hold + n); };

  function add(s, { key, name, bot = false }) {
    if (s.phase !== 'lobby' || s.players.length >= MAX) return null;
    let color = 0; while (s.players.some(p => p.color === color)) color++;
    let base = String(name || '').trim().slice(0, 14) || '?', n = base, i = 2;
    while (s.players.some(p => p.name === n)) n = base + ' ' + i++;
    const p = { id: 'p' + ++s.seq, key: key || uid(), name: n, bot, online: true, color, coins: 0, cards: [] };
    s.players.push(p); s.v++;
    return p;
  }

  function beginTurn(s, id) { s.turn = id; s.pend = null; spill(s, 1); phase(s, 'turn'); }
  function endTurn(s) {
    const n = s.players.length, i = s.players.findIndex(p => p.id === s.turn);
    for (let k = 1; k <= n; k++) { const p = s.players[(i + k) % n]; if (live(p)) return beginTurn(s, p.id); }
  }
  const canDoubt = s => s.phase === 'block' || (s.phase === 'respond' && !!ACTS[s.pend.k].role && !s.pend.proved);
  const canBlock = (s, id) => s.phase === 'respond' && !!ACTS[s.pend.k].block && id !== s.pend.by && (!!ACTS[s.pend.k].any || s.pend.target === id);
  /* everyone the game is waiting for */
  function waiting(s) {
    if (s.phase === 'turn' || s.phase === 'dive' || s.phase === 'scout') return [s.turn];
    if (s.phase === 'lose') return [s.loser];
    if (s.phase !== 'respond' && s.phase !== 'block') return [];
    const claimer = s.phase === 'block' ? s.pend.block.by : s.pend.by;
    return alive(s).map(p => p.id).filter(id => id !== claimer && !s.pend.passed.includes(id) && (canDoubt(s) || canBlock(s, id)));
  }
  function openRespond(s) { s.pend.passed = []; phase(s, 'respond'); if (!waiting(s).length) resolve(s); }

  /* what happens once a sailor has gone overboard */
  function carryOn(s, then) {
    const q = s.pend, by = q && find(s, q.by), gone = q?.target && !live(find(s, q.target));
    if (then === 'proved') { q.proved = true; if (!gone) return openRespond(s); spill(s, q.paid); return endTurn(s); }
    if (then === 'resolve') return resolve(s);
    if (then === 'cancel') by.coins += q.paid;    // caught lying: the action never happened
    if (then === 'blocked') spill(s, q.paid);
    endTurn(s);
  }
  function drop(s, p, i) {
    const c = p.cards[i], then = s.then; c.lost = true; s.loser = s.then = null;
    note(s, 'lost', { a: p.id, r: c.r });
    if (!live(p)) { note(s, 'out', { a: p.id }); spill(s, p.coins); p.coins = 0; }
    const left = alive(s);
    if (left.length === 1) { s.winner = left[0].id; s.pend = null; note(s, 'win', { a: s.winner }); return phase(s, 'over'); }
    carryOn(s, then);
  }
  function lose(s, id, then) {
    const p = find(s, id); s.loser = id; s.then = then;
    if (live(p) === 1) return drop(s, p, p.cards.findIndex(c => !c.lost));
    phase(s, 'lose');
  }
  function redraw(s, p, i) { s.deck.push(p.cards[i].r); shuffle(s.deck); p.cards[i].r = s.deck.pop(); }

  function doubt(s, by) {
    const onBlock = s.phase === 'block', q = s.pend;
    const claimer = find(s, onBlock ? q.block.by : q.by), role = onBlock ? q.block.role : ACTS[q.k].role;
    note(s, 'doubt', { a: by, b: claimer.id, r: role });
    const i = claimer.cards.findIndex(c => !c.lost && c.r === role);
    if (i >= 0) { note(s, 'true', { a: claimer.id, r: role }); redraw(s, claimer, i); if (onBlock) note(s, 'stopped', { a: q.by, act: q.k }); lose(s, by, onBlock ? 'blocked' : 'proved'); }
    else { note(s, 'lie', { a: claimer.id, r: role }); lose(s, claimer.id, onBlock ? 'resolve' : 'cancel'); }
  }
  function resolve(s) {
    const q = s.pend, by = find(s, q.by), to = q.target && find(s, q.target); spill(s, q.paid); q.paid = 0;
    if ((to && !live(to)) || !live(by)) return endTurn(s);
    if (q.k === 'mutiny' || q.k === 'duel') { note(s, 'hit', { a: by.id, b: to.id, act: q.k }); return lose(s, to.id, 'end'); }
    if (q.k === 'dive') { s.extra = s.deck.pop(); return phase(s, 'dive'); }
    if (q.k === 'scout') { const l = to.cards.map((c, i) => i).filter(i => !to.cards[i].lost); s.peek = { id: to.id, i: l[rnd(l.length)] }; return phase(s, 'scout'); }
    let n = 1;
    if (q.k === 'rations') n = 3;
    if (q.k === 'hold') { n = s.hold; s.hold = 0; }
    if (q.k === 'steal') { n = Math.min(2, to.coins); to.coins -= n; }
    by.coins += n; note(s, 'gain', { a: by.id, b: to?.id, act: q.k, q: n });
    endTurn(s);
  }

  /* Applies one action. Returns null when accepted, or an error code. */
  function act(s, id, a, isHost = false) {
    const p = find(s, id);
    if (!p || !a) return 'unknown';
    const done = () => { s.v++; return null; };
    if (['start', 'kick', 'lobby'].includes(a.t)) {
      if (!isHost) return 'host';
      if (a.t === 'lobby') { if (s.phase !== 'over') return 'phase'; s.players.forEach(q => { q.cards = []; q.coins = 0; }); s.log = []; phase(s, 'lobby'); return done(); }
      if (s.phase !== 'lobby') return 'phase';
      if (a.t === 'kick') { if (a.id === id) return 'phase'; s.players = s.players.filter(q => q.id !== a.id); return done(); }
      if (s.players.length < 2) return 'players';
      s.deck = shuffle(ROLES.flatMap(r => Array(COPIES).fill(r))); s.winner = null; s.log = []; s.hold = 1; s.extra = s.peek = null;
      s.players.forEach(q => { q.coins = 2; q.cards = [{ r: s.deck.pop(), lost: false }, { r: s.deck.pop(), lost: false }]; });
      note(s, 'start'); beginTurn(s, s.players[rnd(s.players.length)].id); return done();
    }
    if (a.n !== s.step) return 'stale'; // the table moved on while this was on its way
    if (!waiting(s).includes(id)) return 'phase';
    switch (a.t) {
      case 'do': {
        const d = Object.hasOwn(ACTS, a.k) && ACTS[a.k], to = d && d.target ? find(s, a.target) : null;
        if (s.phase !== 'turn' || !d) return 'phase';
        if (d.target && (!to || to.id === id || !live(to))) return 'target';
        if (p.coins >= FORCED && a.k !== 'mutiny') return 'forced';
        if (p.coins < (d.cost || 0)) return 'coins';
        p.coins -= d.cost || 0;
        s.pend = { k: a.k, by: id, target: to?.id || null, paid: d.cost || 0, proved: false, passed: [], block: null };
        if (a.k !== 'mutiny' && a.k !== 'scavenge') note(s, 'claim', { a: id, b: to?.id, act: a.k });
        openRespond(s); return done();
      }
      case 'pass': {
        if (s.phase !== 'respond' && s.phase !== 'block') return 'phase';
        s.pend.passed.push(id);
        if (waiting(s).length) return done();
        if (s.phase === 'block') { note(s, 'stopped', { a: s.pend.by, act: s.pend.k }); carryOn(s, 'blocked'); } else resolve(s);
        return done();
      }
      case 'doubt': if (!canDoubt(s)) return 'phase'; doubt(s, id); return done();
      case 'block':
        if (!canBlock(s, id) || !ACTS[s.pend.k].block.includes(a.role)) return 'phase';
        s.pend.block = { by: id, role: a.role }; s.pend.passed = []; note(s, 'block', { a: id, b: s.pend.by, r: a.role, act: s.pend.k }); phase(s, 'block'); return done();
      case 'lose': if (s.phase !== 'lose' || !p.cards[a.i] || p.cards[a.i].lost) return 'phase'; drop(s, p, a.i); return done();
      case 'dive': // give back one of your own sailors (i), or the one just drawn (-1)
        if (s.phase !== 'dive' || (a.i !== -1 && (!p.cards[a.i] || p.cards[a.i].lost))) return 'phase';
        if (a.i === -1) s.deck.push(s.extra); else { s.deck.push(p.cards[a.i].r); p.cards[a.i].r = s.extra; }
        s.extra = null; shuffle(s.deck); note(s, 'dived', { a: id }); endTurn(s); return done();
      case 'scout': {
        if (s.phase !== 'scout') return 'phase';
        const to = find(s, s.peek.id); if (a.swap) redraw(s, to, s.peek.i);
        note(s, a.swap ? 'swapped' : 'spared', { a: id, b: to.id }); s.peek = null; endTurn(s); return done();
      }
    }
    return 'unknown';
  }

  /* What one player may know: never anyone else's hidden sailors, never the deck */
  function view(s, id, host) {
    return { gid: s.gid, v: s.v, step: s.step, phase: s.phase, me: id, host, hold: s.hold, turn: s.turn, pend: s.pend, loser: s.loser, winner: s.winner, log: s.log,
      waiting: waiting(s), extra: s.phase === 'dive' && s.turn === id ? s.extra : null,
      peek: s.phase === 'scout' ? { id: s.peek.id, r: s.turn === id ? find(s, s.peek.id).cards[s.peek.i].r : null } : null,
      players: s.players.map(p => ({ id: p.id, name: p.name, bot: p.bot, online: p.online, color: p.color, coins: p.coins,
        cards: p.cards.map(c => ({ r: c.lost || p.id === id || s.phase === 'over' ? c.r : null, lost: c.lost })) })) };
  }

  /* ---------- BOTS: they decide from the same view a person gets ---------- */
  const WORTH = { swordfish: 5, rat: 4, octopus: 3, turtle: 3, gull: 2 };
  function bot(v) {
    const n = v.step, me = v.players.find(p => p.id === v.me), mine = me.cards.filter(c => !c.lost).map(c => c.r), R = Math.random;
    const seen = r => v.players.reduce((k, p) => k + p.cards.filter(c => c.r === r).length, 0), left = r => COPIES - seen(r);
    const hidden = ROLES.reduce((k, r) => k + left(r), 0), has = r => mine.includes(r);
    const odds = (p, r) => { let no = 1; for (let i = 0; i < live(p); i++) no *= Math.max(0, hidden - left(r) - i) / (hidden - i); return 1 - no; };
    const at = id => v.players.find(p => p.id === id), foes = v.players.filter(p => p.id !== v.me && live(p));
    const worst = l => { const i = l.findIndex((r, j) => r && l.indexOf(r) !== j); if (i >= 0) return i; return l.reduce((b, r, j) => r && (b < 0 || WORTH[r] < WORTH[l[b]]) ? j : b, -1); };
    if (v.phase === 'lose') return { t: 'lose', n, i: worst(me.cards.map(c => c.lost ? null : c.r)) };
    if (v.phase === 'dive') { const i = worst([...me.cards.map(c => c.lost ? null : c.r), v.extra]); return { t: 'dive', n, i: i === me.cards.length ? -1 : i }; }
    if (v.phase === 'scout') return { t: 'scout', n, swap: R() < WORTH[v.peek.r] / 5.5 };
    if (v.phase === 'turn') {
      const threat = [...foes].sort((a, b) => live(b) * 4 + b.coins - live(a) * 4 - a.coins + (R() - .5) * 6)[0], rich = [...foes].sort((a, b) => b.coins - a.coins + (R() - .5))[0];
      if (me.coins >= FORCED || (me.coins >= 7 && R() < .9)) return { t: 'do', n, k: 'mutiny', target: threat.id };
      const nerve = mine.length > 1 ? .75 : .6, o = [];
      const opt = (k, score, target) => { const r = ACTS[k].role; if (r && !has(r)) { if (left(r) < 1) return; score *= nerve; } o.push([score + R() * 1.7, { t: 'do', n, k, target }]); };
      opt('scavenge', 1.4); if (v.hold > 1) opt('hold', v.hold * .55);
      opt('rations', 3.1); if (rich.coins) opt('steal', Math.min(2, rich.coins) * 1.6, rich.id);
      if (me.coins >= 3) opt('duel', 5, threat.id);
      opt('dive', has('turtle') ? 2 : 2.2); opt('scout', 2.2, threat.id);
      return o.sort((a, b) => b[0] - a[0])[0][1];
    }
    const q = v.pend, onBlock = v.phase === 'block', claimer = at(onBlock ? q.block.by : q.by), role = onBlock ? q.block.role : ACTS[q.k].role;
    const doubtable = onBlock || (role && !q.proved), last = mine.length === 1, target = q.target === v.me;
    if (doubtable && left(role) < 1) return { t: 'doubt', n };
    const blocks = !onBlock && ACTS[q.k].block && (ACTS[q.k].any || target) ? ACTS[q.k].block : [];
    const real = blocks.find(has), fake = blocks.filter(r => left(r) > 0)[0];
    const doubts = k => doubtable && R() < (1 - odds(claimer, role)) * k;
    if (real && R() < (q.k === 'hold' ? .25 + v.hold * .1 : .95)) return { t: 'block', n, role: real };
    if (q.k === 'duel' && target && !onBlock && last) return fake && (!doubtable || R() < .6) ? { t: 'block', n, role: fake } : doubtable ? { t: 'doubt', n } : { t: 'pass', n };
    if (fake && R() < (q.k === 'duel' ? .35 : q.k === 'steal' ? .2 : v.hold > 3 ? .1 : .02)) return { t: 'block', n, role: fake };
    if (doubts((onBlock ? (q.by === v.me ? .6 : .12) : target ? .5 : .28) * (last ? .6 : 1))) return { t: 'doubt', n };
    return { t: 'pass', n };
  }
  return { MAX, ROLES, ACTS, COPIES, FORCED, rnd, uid, create, add, act, view, bot, find, live, alive, waiting, canDoubt, canBlock };
})();
