/* ---------- UI ---------- */
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ', newCode = () => Array.from({ length: 5 }, () => LETTERS[Rules.rnd(LETTERS.length)]).join('');
const clean = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5), hashCode = () => clean(location.hash.slice(1));
const COLORS = ['#e0a52e', '#5b9fb0', '#d9553b', '#7fa35a', '#d98a9a', '#b9a2d8'];
const canShare = location.protocol.startsWith('http');
let mode = 'home', code = '', view = null, link = '', dialog = '', net = '', aim = null, sentStep = -1, leaving = false, name = store.get('fdc-name') || '';
const P = id => view.players.find(p => p.id === id), me = () => P(view.me), nm = id => id ? esc(P(id)?.name ?? '?') : '', isHost = () => view && view.me === view.host;
const myMove = () => view.waiting.includes(view.me) && sentStep !== view.step;
function toast(x) { const e = $('#toast'); e.textContent = x; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 3200); }

function onView(v) {
  if (window.FDC_DEBUG) (window.fdcLog ||= []).push(JSON.stringify(v));
  const old = view; view = v; const fresh = !old || old.gid !== v.gid || old.phase === 'lobby';
  if (fresh || old.step !== v.step) aim = null;
  if (!fresh) for (const e of v.log.filter(e => e.n > (old.log.at(-1)?.n ?? 0))) {
    if (e.k === 'doubt') Sound.doubt(); else if (e.k === 'lost') { Sound.splash(); if (e.a === v.me) navigator.vibrate?.([80, 60, 160]); } else if (e.k === 'gain') Sound.coin(e.q); else if (e.k === 'claim' || e.k === 'block') Sound.card(); else if (e.k === 'win') Sound.win();
  }
  if (v.waiting.includes(v.me) && (fresh || old.step !== v.step)) { if (v.phase === 'turn') Sound.turn(); navigator.vibrate?.(40); }
  render();
}

/* ---------- PIECES ---------- */
const card = (c, o = {}) => { const tag = o.a ? 'button' : 'div'; return `<${tag} class="card ${c.r ? '' : 'hid'} ${c.lost ? 'lost' : ''}" ${o.a ? `data-a="${o.a}" data-x="${o.x}"` : ''} ${c.r ? `style="--t:${Art.TINT[c.r]}"` : ''}>${c.r ? `${Art.pic(c.r)}<b>${t(c.r)}</b>` : Art.back}</${tag}>`; };
const money = n => `<span class="money">${Art.coin}${n}</span>`;
function line(e) { // one thing that happened, in words
  const key = e.k === 'claim' || e.k === 'gain' || e.k === 'hit' ? `s_${e.k}_${e.act}` : 's_' + e.k;
  return t(key, { a: nm(e.a), b: nm(e.b), r: e.r ? t(e.r) : '', q: e.q });
}
const spoken = e => ['claim', 'block', 'doubt'].includes(e.k);
function foes() {
  const v = view, claimer = v.phase === 'block' ? v.pend.block.by : v.pend?.by, aiming = aim && myMove();
  return `<div class="foes n${v.players.length - 1}">${v.players.filter(p => p.id !== v.me).map(p => {
    const on = Rules.live(p) > 0, pick = aiming && on, tag = pick ? 'button' : 'div', busy = v.waiting.includes(p.id);
    return `<${tag} class="foe ${on ? '' : 'out'} ${p.id === v.turn && v.phase !== 'over' ? 'turn' : ''} ${p.id === claimer ? 'claimer' : ''} ${pick ? 'pick' : ''}" style="--c:${COLORS[p.color]}" ${pick ? `data-a="aim" data-x="${p.id}"` : ''}>
    <span class="who"><b>${esc(p.name)}</b>${!p.online && !p.bot ? '<i>…</i>' : ''}</span>${on ? money(p.coins) : ''}<span class="mini">${p.cards.map(c => card(c)).join('')}${on ? '' : `<i class="gone">${t('overboard')}</i>`}</span>${busy ? '<span class="busy"></span>' : ''}</${tag}>`;
  }).join('')}</div>`;
}
function story() {
  const v = view, l = v.log.slice(-4), top = l.pop(); if (!top) return '';
  const role = top.r || (top.k === 'claim' && Rules.ACTS[top.act].role), c = P(top.a);
  return `<div class="story"><div class="past">${l.map(e => `<p>${spoken(e) ? `${nm(e.a)}${lang === 'fr' ? ' ' : ''}: ` : ''}${line(e)}</p>`).join('')}</div>
  <div class="now ${spoken(top) ? 'say' : ''} ${top.k}" style="--c:${COLORS[c?.color ?? 0]}" data-n="${top.n}">${role ? Art.seal(role) : ''}<p>${spoken(top) ? `<b>${nm(top.a)}</b>` : ''}${line(top)}</p></div></div>`;
}
const chest = () => `<div class="hold"><span>${t('holdName')}</span><span class="pile">${Array.from({ length: 6 }, (_, i) => `<i class="${i < view.hold ? 'full' : ''}">${Art.coin}</i>`).join('')}</span><b>${view.hold}</b></div>`;
function hand() {
  const v = view, m = me(), mine = myMove(), a = mine && v.phase === 'lose' ? 'lose' : mine && v.phase === 'dive' ? 'dive' : null;
  return `<div class="hand ${a ? 'choose' : ''} ${v.turn === v.me ? 'turn' : ''}" style="--c:${COLORS[m.color]}"><div class="cards">${m.cards.map((c, i) => card(c, a && !c.lost ? { a, x: i } : {})).join('')}${a === 'dive' && v.extra ? card({ r: v.extra }, { a, x: -1 }) : ''}</div><div class="purse"><b>${esc(m.name)}</b>${money(m.coins)}</div></div>`;
}

/* ---------- WHAT YOU CAN DO NOW ---------- */
const ORDER = ['scavenge', 'hold', 'rations', 'steal', 'duel', 'dive', 'scout', 'mutiny'];
function choices() {
  const v = view, m = me(), has = r => m.cards.some(c => !c.lost && c.r === r), wait = x => `<p class="wait">${x}</p>`;
  if (v.phase === 'over') return `<p class="crown">${v.winner === v.me ? t('youWin') : t('wins', { a: nm(v.winner) })}</p>${isHost() ? `<button class="go" data-a="again">${t('again')}</button>` : `<p class="note">${t('waitAgain')}</p>`}`;
  if (!Rules.live(m)) return wait(t('watch'));
  if (!myMove()) {
    if (v.phase === 'turn') return wait(t('thinking', { a: nm(v.turn) }));
    if (v.phase === 'lose') return wait(t('loseWait', { a: nm(v.loser) }));
    if (v.phase === 'dive') return wait(t('diveWait', { a: nm(v.turn) }));
    if (v.phase === 'scout') return wait(t('scoutWait', { a: nm(v.turn), b: nm(v.peek.id) }));
    return wait(t('waitFor', { n: v.waiting.filter(id => id !== v.me).map(nm).join(', ') }));
  }
  if (v.phase === 'turn') {
    if (aim) return `<p class="ask">${t('target', { act: t('a_' + aim) })}</p><div class="acts">${v.players.filter(p => p.id !== v.me && Rules.live(p)).map(p => `<button class="who" style="--c:${COLORS[p.color]}" data-a="aim" data-x="${p.id}"><b>${esc(p.name)}</b>${money(p.coins)}</button>`).join('')}</div><button class="quiet" data-a="unaim">${t('back')}</button>`;
    const forced = m.coins >= Rules.FORCED;
    return `<p class="ask"><b>${t('yourTurn')}</b>${forced ? ` ${t('mustMutiny')}` : ''}</p><div class="acts">${ORDER.map(k => {
      const d = Rules.ACTS[k], no = (forced && k !== 'mutiny') || m.coins < (d.cost || 0) || (k === 'hold' && !v.hold);
      return `<button data-a="do" data-x="${k}" ${no ? 'disabled' : ''}>${d.role ? Art.seal(d.role) : `<span class="seal plain">${k === 'mutiny' ? '⚑' : Art.coin}</span>`}<span><b>${t('a_' + k)}</b><small>${d.role ? `<em class="${has(d.role) ? 'have' : ''}">${t(has(d.role) ? 'have' : 'bluff')}</em> ` : ''}${t('d_' + k, { q: v.hold })}</small></span></button>`;
    }).join('')}</div>`;
  }
  if (v.phase === 'lose') return `<p class="ask"><b>${t('loseT')}</b></p>`;
  if (v.phase === 'dive') return `<p class="ask"><b>${t('diveT', { r: t(v.extra) })}</b></p>`;
  if (v.phase === 'scout') return `<div class="spy">${card({ r: v.peek.r })}<div><p class="ask"><b>${t('scoutT', { b: nm(v.peek.id), r: t(v.peek.r) })}</b></p><button data-a="scout" data-x="0">${t('scoutKeep')}</button><button class="go" data-a="scout" data-x="1">${t('scoutSwap')}</button></div></div>`;
  const doubt = Rules.canDoubt(v), who = nm(v.phase === 'block' ? v.pend.block.by : v.pend.by), blocks = Rules.canBlock(v, v.me) ? Rules.ACTS[v.pend.k].block : [];
  return `<p class="ask"><b>${t(doubt ? 'believe' : 'blockAsk', { a: who })}</b></p>
  ${blocks.map(r => `<button class="blk" data-a="block" data-x="${r}">${Art.seal(r)}<span>${t('blockWith', { r: t(r) })}</span><em class="${has(r) ? 'have' : ''}">${t(has(r) ? 'have' : 'bluff')}</em></button>`).join('')}
  <div class="row">${doubt ? `<button class="liar" data-a="doubt">${t('doubt')}</button>` : ''}<button data-a="pass">${t('pass')}</button></div>${mode === 'solo' ? '' : `<span class="fuse" data-k="${v.gid}${v.step}"></span>`}`;
}

/* ---------- SCREENS ---------- */
function home() {
  const h = hashCode(), sv = canShare && Host.saved();
  const online = h ? `<button class="go" data-a="join">${t('joinT')} ${h}</button><button data-a="nohash">${t('host')}</button>`
    : `<button class="go" data-a="host">${t('host')}</button><div class="row"><input id="code" class="code" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="${t('code')}" aria-label="${t('code')}"><button data-a="join">${t('join')}</button></div>`;
  return `<div class="cover"><div class="fan">${['turtle', 'rat', 'octopus', 'gull', 'swordfish'].map(r => card({ r })).join('')}</div><h1>${t('title')}</h1><p>${t('sub')}</p></div>
  <div class="menu"><label class="field"><span>${t('name')}</span><input id="name" maxlength="14" autocomplete="given-name" value="${esc(name)}"></label>
  ${canShare ? online + `<button data-a="solo">${t('solo')}</button>` : `<button class="go" data-a="solo">${t('solo')}</button>`}${sv && !h ? `<button data-a="resume">${t('resume')} ${sv.code}</button>` : ''}
  ${canInstall() ? `<button data-a="install">${t('install')}</button>` : ''}<button class="quiet" data-a="rules">${t('rules')}</button></div>`;
}
function qr(text) { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return `<svg class="qr" viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="QR ${code}"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#15262b"/></svg>`; }
function lobby() {
  const h = isHost(), v = view;
  return `<div class="menu">${mode === 'host' ? (canShare ? `<div class="invite">${qr(link)}<div><span>${t('scan')}</span><strong class="big">${code}</strong><button data-a="share">${t('share')}</button></div></div>` : `<p class="note">${t('noshare')}</p>`) : ''}
  <ul class="people">${v.players.map(p => `<li style="--c:${COLORS[p.color]}" class="${p.online || p.bot ? '' : 'off'}"><b>${esc(p.name)}</b>${p.id === v.me ? `<i>${t('you')}</i>` : p.bot ? `<i>${t('botTag')}</i>` : ''}${h && p.id !== v.me ? `<button class="x" data-a="kick" data-x="${p.id}" aria-label="${t('remove')} ${esc(p.name)}">×</button>` : ''}</li>`).join('')}</ul>
  ${h && v.players.length < Rules.MAX ? `<button data-a="bot">+ ${t('bot')}</button>` : ''}
  ${h ? `<button class="go" data-a="start" ${v.players.length < 2 ? 'disabled' : ''}>${v.players.length < 2 ? t('need') : t('start')}</button>` : `<p class="wait">${t('hostStarts')}</p>`}</div>`;
}
function rulesPage() {
  const stops = { rat: 'a_hold', octopus: 'a_steal', turtle: 'a_duel', gull: 'a_steal' };
  return `<div class="menu"><h2>${t('rules')}</h2><ol class="help">${TXT[lang].help.map(x => `<li>${esc(x)}</li>`).join('')}</ol><h2>${t('crew')}</h2>
  <ul class="crew">${Rules.ROLES.map(r => `<li>${card({ r })}<p><b>${t('a_' + Object.keys(Rules.ACTS).find(k => Rules.ACTS[k].role === r))}</b> ${t('c_' + r)}.${stops[r] ? `<br>${t('stops', { x: t(stops[r]) })}` : ''}</p></li>`).join('')}</ul>
  <h2>${t('noSailor')}</h2><ul class="help">${['scavenge', 'hold', 'mutiny'].map(k => `<li><b>${t('a_' + k)}</b> ${t('d_' + k, { q: '1–6' })}.</li>`).join('')}<li>${t('mustMutiny')}</li></ul><button class="go" data-a="close">${t('close')}</button></div>`;
}
function screen() {
  if (dialog === 'rules') return rulesPage();
  if (dialog === 'install') return `<div class="menu"><h2>${t('installT')}</h2><ol class="help">${TXT[lang].installHelp.map(x => `<li>${esc(x)}</li>`).join('')}</ol><button class="go" data-a="close">${t('close')}</button></div>`;
  if (dialog === 'leave') return `<div class="menu"><h2>${t('gone')}</h2>${mode === 'host' ? `<p>${t('hostGone')}</p>` : ''}<div class="row"><button data-a="close">${t('stay')}</button><button class="liar" data-a="quit">${t('leave')}</button></div></div>`;
  if (mode === 'home') return home();
  if (mode === 'guest' && (net !== 'on' || !view)) return `<div class="menu"><p class="wait"><b>${t(net || 'find')}</b></p>${net === 'busy' || net === 'full' ? '' : `<p class="note">${t('findHelp')}</p>`}<button data-a="quit">${t('leave')}</button></div>`;
  if (view.phase === 'lobby') return lobby();
  return `<div class="table ${v0()}">${foes()}${chest()}${story()}</div><div class="mine">${hand()}<div class="choices">${choices()}</div></div>`;
}
const v0 = () => view.phase === 'turn' && myMove() ? 'tight' : '';
let html = '', lastSay = 0, lastFuse = '';
function render() {
  const s = $('#screen'), h = screen(); document.documentElement.lang = lang; document.body.dataset.at = dialog || (view && view.phase !== 'lobby' && !(mode === 'guest' && net !== 'on') ? 'game' : 'menu');
  if (h !== html) {
    const f = document.activeElement?.closest?.('#screen') ? [document.activeElement.dataset.a, document.activeElement.dataset.x] : null; html = s.innerHTML = h;
    if (f?.[0]) s.querySelector(`[data-a="${f[0]}"]${f[1] ? `[data-x="${f[1]}"]` : ''}`)?.focus({ preventScroll: true });
    const now = s.querySelector('.now'), n = +now?.dataset.n || 0; if (now && n !== lastSay) now.classList.add('fresh'); if (now) lastSay = n;
    const fuse = s.querySelector('.fuse'); if (fuse) { const [k, at] = lastFuse; if (k !== fuse.dataset.k) lastFuse = [fuse.dataset.k, Date.now()]; else fuse.style.animationDelay = at - Date.now() + 'ms'; }
  }
  $('#live').textContent = view?.log.length ? $('.now p')?.textContent || '' : '';
  $('#info').textContent = mode === 'host' || mode === 'guest' ? code : '';
  $('#lang').textContent = lang === 'en' ? 'FR' : 'EN'; $('#lang').setAttribute('aria-label', lang === 'en' ? 'Français' : 'English');
  $('#snd').setAttribute('aria-label', `${t('sound')} ${t(Sound.muted ? 'off' : 'on')}`); $('#snd').setAttribute('aria-pressed', !Sound.muted); $('#help').setAttribute('aria-label', t('rules'));
  $('#out').textContent = t('leave'); $('#out').hidden = mode === 'home';
}

/* ---------- MOVES ---------- */
function act(a) { if (mode === 'guest') return Guest.act(a); const e = Host.act(a); if (e && e !== 'stale') { sentStep = -1; toast(t('err')); render(); } }
/* a guest's buttons go away at once, and come back if no answer arrives */
function move(a) { const n = view.step; if (!myMove()) return; if (mode === 'guest') { sentStep = n; setTimeout(() => { if (sentStep === n) { sentStep = -1; render(); } }, 4000); } act({ n, ...a }); if (view?.step === n) render(); }
let lock = null; async function awake() { try { if (mode !== 'home' && document.visibilityState === 'visible' && (!lock || lock.released)) lock = await navigator.wakeLock?.request('screen'); } catch { } }
function session(x) { try { x ? sessionStorage.setItem('fdc-at', JSON.stringify(x)) : sessionStorage.removeItem('fdc-at'); } catch { } }
const setHash = c => { try { history.replaceState(null, '', location.pathname + location.search + (c ? '#' + c : '')); } catch { } link = location.href.split('#')[0] + '#' + c; };
const keepName = () => { if ($('#name')) name = $('#name').value; };
function takeName() { keepName(); name = name.trim(); if (!name) { toast(t('nameNeed')); $('#name')?.focus(); return false; } store.set('fdc-name', name); return true; }
function enter(m, c) { mode = m; code = c; view = null; net = ''; dialog = ''; aim = null; sentStep = -1; setHash(m === 'solo' ? '' : c); session(m === 'solo' ? null : { m, c }); scrollTo(0, 0); awake(); }
function joinTable(c) { enter('guest', c); Guest.join(c, name, { view: onView, status: x => { net = x; render(); }, err: e => { if (e === 'stale') return; sentStep = -1; toast(t(e === 'blocked' ? e : 'err')); render(); } }); render(); }
function resumeTable() { enter('host', Host.saved().code); Host.resume(onView); }
async function quit() { if (leaving) return; leaving = true; const m = mode; mode = 'home'; dialog = ''; view = null; session(null); setHash(''); render(); lock?.release?.().catch(() => { }); lock = null; await (m === 'guest' ? Guest.stop() : Host.stop()); leaving = false; render(); }
async function share() { try { if (navigator.share) return await navigator.share({ title: t('title'), url: link }); } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(link); toast(t('copied')); } catch { toast(link); } }

/* ---------- APP: install ---------- */
const installed = () => navigator.standalone === true || matchMedia('(display-mode:standalone)').matches;
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let prompter = null;
const canInstall = () => !installed() && !!(prompter || (isApple && location.protocol === 'https:'));
async function install() {
  keepName();
  if (!prompter) { dialog = 'install'; return render(); } // iPhones have no install prompt, so explain the steps
  const p = prompter; prompter = null; try { await p.prompt(); } catch { } render();
}
const refreshHome = () => { if (mode === 'home' && !dialog) { keepName(); render(); } };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompter = e; refreshHome(); });
addEventListener('appinstalled', () => { prompter = null; refreshHome(); });

const actions = {
  install,
  host() { if (!takeName() || leaving) return; enter('host', newCode()); Host.start(code, name, onView); toast(t('keep')); },
  solo() { if (leaving) return; keepName(); name = name.trim(); if (name) store.set('fdc-name', name); enter('solo', ''); Host.start('', name || t('you'), onView); for (let i = 0; i < 3; i++) Host.addBot(); },
  join() { const c = hashCode() || clean($('#code')?.value); if (!takeName() || leaving) return; if (c.length !== 5) { toast(t('codeNeed')); $('#code')?.focus(); return; } joinTable(c); },
  resume: resumeTable, nohash() { keepName(); setHash(''); render(); }, rules() { keepName(); dialog = dialog === 'rules' ? '' : 'rules'; render(); scrollTo(0, 0); }, close() { dialog = ''; render(); }, quit, share,
  leave() { if (mode === 'solo' || (mode === 'guest' && !view)) quit(); else { dialog = 'leave'; render(); } },
  bot: () => Host.addBot(), kick: x => act({ t: 'kick', id: x }), start: () => act({ t: 'start' }), again: () => { act({ t: 'lobby' }); act({ t: 'start' }); },
  do(k) { if (!Rules.ACTS[k].target) return move({ t: 'do', k }); const l = view.players.filter(p => p.id !== view.me && Rules.live(p)); if (l.length === 1) return move({ t: 'do', k, target: l[0].id }); aim = k; render(); },
  aim(id) { const k = aim; if (k) move({ t: 'do', k, target: id }); }, unaim() { aim = null; render(); },
  pass: () => move({ t: 'pass' }), doubt: () => move({ t: 'doubt' }), block: r => move({ t: 'block', role: r }), lose: i => move({ t: 'lose', i: +i }), dive: i => move({ t: 'dive', i: +i }), scout: x => move({ t: 'scout', swap: x === '1' }),
  lang() { keepName(); lang = lang === 'en' ? 'fr' : 'en'; store.set('fdc-lang', lang); render(); }, snd() { Sound.toggle(); render(); },
};
document.addEventListener('click', e => { Sound.wake(); const b = e.target.closest('[data-a]'); if (b && !b.disabled) actions[b.dataset.a](b.dataset.x); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'name') $('#screen .go').click(); if (e.key === 'Enter' && e.target.id === 'code') actions.join(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { awake(); if (mode === 'guest') Guest.wake(); } });
addEventListener('hashchange', () => { if (mode === 'home') render(); });
if ('serviceWorker' in navigator && canShare) navigator.serviceWorker.register('sw.js').catch(() => { }); // still playable without it

render();
(() => { let at = null; try { at = JSON.parse(sessionStorage.getItem('fdc-at')); } catch { } if (!at) return; // a reload puts you back in your seat
  if (at.m === 'host' && Host.saved()?.code === at.c) resumeTable(); else if (at.m === 'guest' && name && (!hashCode() || hashCode() === at.c)) joinTable(at.c); })();
