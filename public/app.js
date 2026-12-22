'use strict';
// ALEPOKER · cliente
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const show = s => $(s).classList.remove('hidden'), hide = s => $(s).classList.add('hidden');
const AVATARS = ['😎','🤠','🦊','🐯','🐼','👑','🎩','🦁','🐸','🐙','🦉','🐺','🦄','🐻','👻','🤖','😈','🐵'];
const COLORS = ['#d9473b','#2f7fd8','#22a861','#d99a1f','#8e55c9','#e06a1f','#18a99a','#d9437f'];
const BETTING = ['preflop','flop','turn','river'];
const DECKS = window.ALE_DECKS;
const DECK_LVL = { clasica: 1, pro: 1, gatitos: 2, rock: 3, muertos: 4, espacio: 6, neon: 8 };
const THEMES = {
  verde: { n: 'Verde casino', lvl: 1, c: ['#17805f', '#0d5340', '#062a20'] },
  azul: { n: 'Azul medianoche', lvl: 2, c: ['#1f63a8', '#123f73', '#081f3b'] },
  rojo: { n: 'Rojo Las Vegas', lvl: 3, c: ['#a92a33', '#6e1820', '#360a0e'] },
  morado: { n: 'Morado real', lvl: 5, c: ['#6f39ad', '#46216f', '#220d3b'] },
  negro: { n: 'Negro VIP', lvl: 8, c: ['#30343c', '#191c21', '#07080a'] },
};
const TITLES = [[1, 'Novato'], [3, 'Aficionado'], [5, 'Jugador'], [8, 'Tiburón'], [12, 'Profesional'], [16, 'Maestro'], [20, 'Leyenda'], [30, 'Rey del póker']];
const titleOf = L => TITLES.filter(t => L >= t[0]).pop()[1];
const fmt = n => Number(n || 0).toLocaleString('es-MX');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SPADE = '<svg viewBox="0 0 100 100"><path fill="#241500" d="M50 5C40 24 8 38 8 60c0 13 10 22 22 22 7 0 13-3 17-8-1 10-5 16-13 22h32c-8-6-12-12-13-22 4 5 10 8 17 8 12 0 22-9 22-22C92 38 60 24 50 5z"/></svg>';
const ICON = {
  deck: '<svg class="i" viewBox="0 0 24 24"><rect x="3" y="5" width="12" height="16" rx="2"/><path d="M9 3h10a2 2 0 0 1 2 2v14"/></svg>',
  felt: '<svg class="i" viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="10" ry="7"/><ellipse cx="12" cy="12" rx="6" ry="3.5"/></svg>',
  photo: '<svg class="i" viewBox="0 0 24 24"><path d="M3 8h3l2-3h8l2 3h3v12H3z"/><circle cx="12" cy="13" r="4"/></svg>',
  sound: '<svg class="i" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9a4 4 0 0 1 0 6"/></svg>',
  rules: '<svg class="i" viewBox="0 0 24 24"><path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 9h8M8 13h6"/></svg>',
  pause: '<svg class="i" viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M10 9v6M14 9v6"/></svg>',
  play: '<svg class="i" viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z"/></svg>',
  coin: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v8M9 10h4.5a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3H15"/></svg>',
  bot: '<svg class="i" viewBox="0 0 24 24"><rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01"/></svg>',
  x: '<svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  share: '<svg class="i" viewBox="0 0 24 24"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7M19 8v6M16 11h6"/></svg>',
  exit: '<svg class="i" viewBox="0 0 24 24"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg>',
  mic: '<svg class="i" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
};

let AUTH = localStorage.getItem('ap_auth') || '', ME = null, CFG = { tiers: [], blinds: [], throws: {}, gifts: {}, ice: [] };
let S = null, code = null, offset = 0, lastEvN = 0, lastAnimN = 0, raiseOpen = false, raiseVal = 0, pre = null, preHand = 0;
let seen = new Set(), soundOn = localStorage.getItem('ap_sound') !== '0';
let regAvatar = '😎', regPhoto = '';
let deck = localStorage.getItem('ap_deck') || 'clasica', theme = localStorage.getItem('ap_theme') || 'verde';
let drawerTab = 'chat', drawerOpen = false, musicOpen = false, lastChatSeen = 0, bubbleTimer = null, prevTurnKey = '';
const splats = {};

const myLevel = () => (S && S.account ? S.account.level : ME ? ME.level : 1);
const deckOk = id => DECKS[id] && myLevel() >= (DECK_LVL[id] || 1);
const themeOk = id => THEMES[id] && myLevel() >= THEMES[id].lvl;
const curDeck = () => (deckOk(deck) ? deck : 'clasica');
const card = (c, cls = '', mini = false) => cardHTML(c, { deck: curDeck(), cls, mini });

/* ───────── Sonido sintetizado ───────── */
let AC = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
document.addEventListener('pointerdown', ac);
function tone(f, d, type = 'sine', v = .15, when = 0, slide) { const a = ac(); if (!a || !soundOn) return; const t = a.currentTime + when; const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .02); }
function noise(d, v = .2, when = 0, freq = 3000, q = 1) { const a = ac(); if (!a || !soundOn) return; const t = a.currentTime + when; const b = a.createBuffer(1, a.sampleRate * d, a.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length); const s = a.createBufferSource(); s.buffer = b; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; const g = a.createGain(); g.gain.value = v; s.connect(f).connect(g).connect(a.destination); s.start(t); }
const SFX = {
  deal() { for (let i = 0; i < 4; i++) noise(.06, .25, i * .09, 2500, .8); },
  board() { for (let i = 0; i < 3; i++) noise(.07, .3, i * .12, 2200, .9); },
  check() { tone(150, .07, 'sine', .35); tone(130, .07, 'sine', .3, .1); },
  call() { for (let i = 0; i < 3; i++) { tone(2400 + i * 300, .05, 'triangle', .07, i * .05); noise(.03, .14, i * .05, 6000, 2); } },
  raise() { for (let i = 0; i < 6; i++) { tone(2200 + i * 220, .05, 'triangle', .07, i * .045); noise(.03, .14, i * .045, 6500, 2); } },
  allin() { tone(110, .5, 'sawtooth', .1, 0, 55); for (let i = 0; i < 8; i++) noise(.03, .18, i * .04, 6000, 2); tone(660, .3, 'square', .05, .15); },
  fold() { noise(.25, .16, 0, 900, .6); },
  collect() { for (let i = 0; i < 5; i++) { tone(2600 + i * 120, .04, 'triangle', .05, i * .04); noise(.025, .1, i * .04, 6500, 2); } },
  turn() { tone(880, .14, 'sine', .16); tone(1320, .22, 'sine', .14, .12); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .35, 'triangle', .12, i * .11)); for (let i = 0; i < 10; i++) noise(.03, .12, .4 + i * .035, 6500, 2); },
  chat() { tone(1200, .06, 'sine', .07); tone(1600, .06, 'sine', .05, .06); },
  whoosh() { noise(.35, .12, 0, 1200, .5); },
  splat() { noise(.28, .5, 0, 380, .7); tone(90, .2, 'sine', .3, 0, 40); },
  gift() { [1318, 1568, 2093, 2637].forEach((f, i) => tone(f, .3, 'sine', .07, i * .08)); },
  level() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .4, 'triangle', .13, i * .12)); tone(1568, .9, 'sine', .1, .65); },
};

/* ───────── Utilidades ───────── */
function toast(t, ms = 2400) { const el = $('#toast'); el.innerHTML = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), ms); }
async function api(cmd, data = {}, quiet = false, retried = false) {
  try {
    const r = await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cmd, auth: AUTH, code, ...data }) });
    const j = await r.json();
    if (j.auth === false) {
      // El servidor pudo reiniciarse y olvidar la cuenta: se la devolvemos desde este celular y reintentamos
      if (!retried && AUTH && await restoreAll()) return api(cmd, data, quiet, true);
      logout(true); return j;
    }
    if (j.error && !quiet) toast(esc(j.error));
    if (j.me) { ME = j.me; if (cmd !== 'me') backupSync(j.me.rev); }
    return j;
  } catch (e) { if (!quiet) toast('Sin conexión, revisa tu internet'); return { error: 'net' }; }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ───────── Respaldo de la cuenta en este celular ─────────
   Si el servidor gratis se reinicia y olvida las cuentas, cada celular le devuelve la suya (firmada). */
const bkKey = id => 'ap_bk_' + id;
async function restoreAll() {
  let any = false;
  for (const k of Object.keys(localStorage).filter(k => k.startsWith('ap_bk_'))) {
    try {
      const o = JSON.parse(localStorage.getItem(k));
      if (!o || !o.b) continue;
      const r = await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cmd: 'restore', b: o.b, photo: o.photo || '' }) });
      const j = await r.json();
      if (j.restored || j.updated) any = true;
    } catch (e) {}
  }
  return any;
}
const restored = restoreAll();
let bkBusy = false;
async function backupSync(rev) {
  if (!ME || !AUTH || bkBusy) return;
  let o = null;
  try { o = JSON.parse(localStorage.getItem(bkKey(ME.id))); } catch (e) {}
  if (o && o.rev >= rev) return;
  bkBusy = true;
  const j = await api('backup', { withPhoto: !o || o.photoV !== ME.photo }, true);
  bkBusy = false;
  if (!j.b || !ME) return;
  const photo = j.photo !== undefined ? j.photo : o && o.photoV === j.photoV ? o.photo : '';
  try { localStorage.setItem(bkKey(ME.id), JSON.stringify({ b: j.b, rev: j.rev, photoV: j.photoV, photo })); }
  catch (e) { try { localStorage.setItem(bkKey(ME.id), JSON.stringify({ b: j.b, rev: j.rev, photoV: 0, photo: '' })); } catch (e2) {} }
}

function isWinCard(c) {
  if (!S || !S.showdown || !c || typeof c !== 'object') return false;
  for (const id of Object.keys(S.showdown.wonBy || {})) { const h = S.showdown.hands[id]; if (h && h.cards.some(x => x.r === c.r && x.s === c.s)) return true; }
  return false;
}
function cardCls(key, c, anim = 'new') {
  let cls = '';
  if (!seen.has(key)) { seen.add(key); cls = anim; }
  if (S.phase === 'showdown' && S.showdown && Object.keys(S.showdown.hands || {}).length && isWinCard(c)) cls += ' win';
  return cls;
}
const uphoto = (uid, v) => `/uphoto/${uid}?v=${v}`;
function avatarInner(p) { return p.photo && p.uid ? `<img src="${uphoto(p.uid, p.photo)}" alt="">` : `<span>${p.avatar}</span>`; }
function meAvatar(sz = '') { return ME && ME.photo ? `<img src="${uphoto(ME.id, ME.photo)}" alt="">` : `<span class="emo ${sz}">${ME ? ME.avatar : '😎'}</span>`; }
function closeAll() { $$('.overlay').forEach(o => o.classList.add('hidden')); }

/* ───────── Foto ───────── */
function readPhoto(file) {
  return new Promise((res, rej) => {
    if (!file || !file.type.startsWith('image/')) return rej(new Error('Eso no es una imagen'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const cv = document.createElement('canvas'); cv.width = cv.height = 192;
      cv.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 192, 192);
      URL.revokeObjectURL(url);
      res(cv.toDataURL('image/jpeg', 0.84));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No pude abrir esa foto')); };
    img.src = url;
  });
}

/* ───────── Barajas y mesas ───────── */
const PREV = [{ r: 13, s: 'h' }, { r: 14, s: 's' }, { r: 12, s: 'd' }];
function renderDeckUI() {
  const d = curDeck(), L = myLevel();
  if ($('#deckNameHome')) { $('#deckNameHome').textContent = `Baraja: ${DECKS[d].name} ${DECKS[d].emoji}`; $('#deckPrevHome').innerHTML = [null, ...PREV.slice(0, 2)].map(c => card(c)).join(''); }
  $('#deckGrid').innerHTML = Object.entries(DECKS).map(([id, k]) => {
    const lock = L < (DECK_LVL[id] || 1);
    return `<button class="dk ${id === d ? 'on' : ''} ${lock ? 'lock' : ''}" data-deck="${id}"><div class="tri">${cardHTML(null, { deck: id })}${cardHTML(PREV[0], { deck: id })}${cardHTML(PREV[1], { deck: id })}</div><b>${k.emoji} ${k.name}</b>${lock ? `<span class="lk">🔒 Nivel ${DECK_LVL[id]}</span>` : ''}</button>`;
  }).join('');
  const t = themeOk(theme) ? theme : 'verde';
  applyTheme(t);
  if ($('#themeNameHome')) { $('#themeNameHome').textContent = `Mesa: ${THEMES[t].n}`; $('#themePrevHome').style.background = `radial-gradient(circle at 40% 35%,${THEMES[t].c[0]},${THEMES[t].c[2]})`; }
  $('#themeGrid').innerHTML = Object.entries(THEMES).map(([id, k]) => {
    const lock = L < k.lvl;
    return `<button class="dk ${id === t ? 'on' : ''} ${lock ? 'lock' : ''}" data-theme="${id}"><div class="minit" style="--f1:${k.c[0]};--f2:${k.c[1]};--f3:${k.c[2]}"><i></i></div><b>${k.n}</b>${lock ? `<span class="lk">🔒 Nivel ${k.lvl}</span>` : ''}</button>`;
  }).join('');
}
function applyTheme(t) { const c = THEMES[t].c; const r = document.documentElement.style; r.setProperty('--felt1', c[0]); r.setProperty('--felt2', c[1]); r.setProperty('--felt3', c[2]); document.body.dataset.theme = t; }
function setDeck(id) { if (!deckOk(id)) return toast(`🔒 Se desbloquea en el nivel ${DECK_LVL[id]}`); deck = id; localStorage.setItem('ap_deck', id); renderDeckUI(); if (S) render(); }
function setTheme(id) { if (!themeOk(id)) return toast(`🔒 Se desbloquea en el nivel ${THEMES[id].lvl}`); theme = id; localStorage.setItem('ap_theme', id); renderDeckUI(); }

/* ───────── Entrar / crear cuenta ───────── */
let authMode = 'login';
function initAuth() {
  $('#emblem').innerHTML = `<div class="em">${SPADE}</div><b>ALEPOKER</b>`;
  $('#avatars').innerHTML = AVATARS.map(a => `<button data-a="${a}">${a}</button>`).join('');
  $('#avatars').onclick = e => { const b = e.target.closest('button'); if (!b) return; regAvatar = b.dataset.a; regPhoto = ''; renderRegPhoto(); };
  $('#emoToggle').onclick = () => $('#avatars').classList.toggle('hidden');
  $('#phFile').onchange = async e => { try { regPhoto = await readPhoto(e.target.files[0]); renderRegPhoto(); toast('¡Foto lista! 📸'); } catch (err) { toast(err.message); } e.target.value = ''; };
  $('#authSeg').onclick = e => { const b = e.target.closest('button'); if (b) setAuthMode(b.dataset.m); };
  $('#authBtn').onclick = doAuth;
  $('#uPass').addEventListener('keydown', e => { if (e.key === 'Enter') doAuth(); });
  renderRegPhoto();
}
function renderRegPhoto() {
  $('#phPrev').innerHTML = regPhoto ? `<img src="${regPhoto}" alt="">` : `<span class="emo">${regAvatar}</span>`;
  $('#phUp').style.borderStyle = regPhoto ? 'solid' : 'dashed';
  $$('#avatars button').forEach(b => b.classList.toggle('on', !regPhoto && b.dataset.a === regAvatar));
}
function setAuthMode(m) {
  authMode = m;
  $$('#authSeg button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  $('#regOnly').classList.toggle('hidden', m !== 'register');
  $('#authBtn').textContent = m === 'register' ? 'Crear mi cuenta' : 'Entrar';
  $('#uPass').autocomplete = m === 'register' ? 'new-password' : 'current-password';
  $('#authNote').innerHTML = m === 'register' ? 'Guarda bien tu usuario y contraseña: con ellos entras desde cualquier celular 📱' : '¿Primera vez? Toca <b>Crear cuenta</b> y te regalamos <b>5,000 fichas</b> 🎁';
}
async function doAuth() {
  const uname = $('#uName').value.trim(), pass = $('#uPass').value;
  if (!uname || !pass) return toast('Escribe tu usuario y contraseña');
  ac();
  const data = authMode === 'register' ? { uname, pass, name: $('#rName').value.trim() || uname, avatar: regAvatar, photo: regPhoto } : { uname, pass };
  $('#authBtn').disabled = true;
  await restored;
  const j = await api(authMode, data);
  $('#authBtn').disabled = false;
  if (j.error) return;
  AUTH = j.auth; localStorage.setItem('ap_auth', AUTH);
  $('#uPass').value = '';
  await boot();
  if (j.welcome) setTimeout(() => celebrate(`¡Bienvenid@ a ALEPOKER!`, `Te regalamos <b>${fmt(j.welcome)}</b> fichas para empezar 🎁`), 300);
}
function logout(expired) {
  leaveGame(); AUTH = ''; ME = null; localStorage.removeItem('ap_auth');
  closeAll(); hide('#home'); show('#auth');
  if (expired) toast('Tu sesión terminó, vuelve a entrar');
}

/* ───────── Lobby ───────── */
async function boot() {
  await restored;
  const j = await api('me', {}, true);
  if (j.error || !j.me) { hide('#home'); show('#auth'); return; }
  CFG = { tiers: j.tiers, blinds: j.blinds, throws: j.throws, gifts: j.gifts, ice: j.ice, tourneys: j.tourneys || [], games: j.games || {}, points: j.points || [], seasonPrize: j.seasonPrize || [] };
  backupSync(j.me.rev);
  hide('#auth');
  showNews();
  const q = new URLSearchParams(location.search).get('sala');
  if (ME.table) { code = ME.table; return connect(); }
  showHome();
  if (q) { history.replaceState(null, '', location.pathname); joinCode(q.toUpperCase()); }
}
function showHome() {
  S = null; code = null;
  hide('#game'); show('#home');
  renderHome(); renderDeckUI();
  refreshLobby();
}
function refreshLobby() { return api('lobbies', {}, true).then(j => { if (j.lobbies) { LOB = j; LOB.off = j.now - Date.now(); renderTiers(); renderTours(); } }); }
let LOB = null, GAME = localStorage.getItem('ap_game') === 'omaha' ? 'omaha' : 'holdem';
function renderHome() {
  if (!ME) return;
  const span = Math.max(1, ME.xpNext - ME.xpLevel), f = Math.min(100, (ME.xp - ME.xpLevel) / span * 100);
  $('#pcard').innerHTML = `
    <div class="pc-av">${meAvatar()}<i class="lvl big">${ME.level}</i></div>
    <div class="pc-i">
      <div class="pc-n">${esc(ME.name)}</div>
      <div class="pc-t">Nivel ${ME.level} · ${titleOf(ME.level)}</div>
      <div class="xpbar"><i style="width:${f}%"></i></div>
      <div class="pc-x">${fmt(ME.xp - ME.xpLevel)} / ${fmt(span)} XP para el nivel ${ME.level + 1}</div>
    </div>
    <div class="pc-c"><small>FICHAS</small><span class="num"><i class="chip y"></i>${fmt(ME.chips)}</span>${ME.tableStack ? `<em>+${fmt(ME.tableStack)} en mesa</em>` : ''}</div>`;
  let b = '';
  if (ME.daily) b += `<div class="bonus gold"><span class="be">🎁</span><span class="bt"><b>Bono diario</b><small>+${fmt(ME.dailyAmount)} fichas · sube con tu nivel</small></span><button class="btn gold sm" id="dailyBtn">Cobrar</button></div>`;
  if (ME.rescue) b += `<div class="bonus red"><span class="be">🆘</span><span class="bt"><b>¿Te quedaste sin fichas?</b><small>Te prestamos ${fmt(ME.rescueAmount)} (cada 2 horas)</small></span><button class="btn gold sm" id="rescueBtn">Pedir</button></div>`;
  $('#bonus').innerHTML = b;
  const on = (id, f) => { const e = document.getElementById(id); if (e) e.onclick = f; };
  on('dailyBtn', async () => { const j = await api('daily'); if (j.got) { SFX.win(); coinRain(); toast(`+${fmt(j.got)} fichas 🎉`); renderHome(); } });
  on('rescueBtn', async () => { const j = await api('rescue'); if (j.got) { SFX.win(); toast(`+${fmt(j.got)} fichas 🙌`); renderHome(); } });
  if (ME.table) { show('#resumeBtn'); $('#resumeBtn').textContent = `↩ Volver a tu mesa ${ME.table}`; $('#resumeBtn').onclick = () => { code = ME.table; connect(); }; } else hide('#resumeBtn');
  $('#frBadge').textContent = ME.reqs || 0; $('#frBadge').classList.toggle('hidden', !ME.reqs);
  renderTiers(); renderTours();
}
function renderTiers() {
  if (!ME || !CFG.tiers.length) return;
  $('#onlineNow').textContent = LOB && LOB.online ? `· ${LOB.online} en línea` : '';
  $$('#gameSeg button').forEach(b => b.classList.toggle('on', b.dataset.g === GAME));
  $('#tiers').innerHTML = CFG.tiers.map(t => {
    const lock = ME.level < t.lvl, info = LOB && LOB.lobbies[`${GAME}:${t.id}`];
    return `<button class="tier t-${t.id} ${lock ? 'lock' : ''}" data-tier="${t.id}">
      <span class="te">${t.emoji}</span>
      <span class="tt"><b>${t.name}${GAME === 'omaha' ? ' · Omaha' : ''}</b><small>Ciegas ${fmt(t.sb)}/${fmt(t.bb)} · Entrada ${fmt(t.min)}–${fmt(t.max)}</small></span>
      <span class="tr">${lock ? `🔒 Nivel ${t.lvl}` : info && info.players ? `👥 ${info.players}` : 'Jugar ›'}</span></button>`;
  }).join('');
}

/* ───────── Torneos ───────── */
function renderTours() {
  if (!ME || !CFG.tourneys || !CFG.tourneys.length) return;
  const mine = LOB && LOB.mine;
  $('#tourNote').textContent = ME.tpts ? `· ${ME.tpts} pts esta semana` : '· gana trofeos';
  $('#tours').innerHTML = CFG.tourneys.map(t => {
    const lock = ME.level < t.lvl, info = LOB && LOB.tours && LOB.tours[t.id];
    const wait = info && info.waiting ? `<em class="live">✍️ ${info.waiting}/${t.seats} inscritos</em>` : '';
    const won = ['oro', 'plata', 'bronce'].map(m => (ME.troph || {})[`${t.id}:${m}`] || 0);
    return `<button class="tour tz-${t.id} ${lock ? 'lock' : ''}" data-tour="${t.id}">
      <span class="tt-trophy">${trophySVG(t.id, 'oro')}</span>
      <span class="tt-i"><b>${t.emoji} ${esc(t.name)}</b><small>${esc(t.desc)}</small>
        <span class="tt-m"><span>🏆 Bolsa <b class="num">${fmt(t.pool)}</b></span><span>Entrada <b class="num">${fmt(t.fee)}</b></span><span>👥 ${t.seats}</span>${wait}</span>
        ${won.some(Boolean) ? `<span class="tt-won">${won.map((n, i) => n ? `<i class="md m${i}">${['🥇', '🥈', '🥉'][i]}×${n}</i>` : '').join('')}</span>` : ''}</span>
      <span class="tr">${lock ? `🔒 Nivel ${t.lvl}` : mine ? '' : 'Entrar ›'}</span></button>`;
  }).join('');
}
function openTour(id) {
  const t = CFG.tourneys.find(x => x.id === id); if (!t) return;
  if (ME.level < t.lvl) return toast(`🔒 Este torneo se desbloquea en el nivel ${t.lvl}`);
  if (LOB && LOB.mine) { code = LOB.mine; return connect(); }
  const p = $('#tourPanel');
  p.innerHTML = `<div class="tourhead tz-${t.id}"><div class="podium">${['plata', 'oro', 'bronce'].map(m => `<div class="pd pd-${m}">${trophySVG(t.id, m)}</div>`).join('')}</div></div>
    <h2>${t.emoji} ${esc(t.name)}</h2><div class="sub">${esc(t.desc)} · ${CFG.games[t.game] || ''}</div>
    <div class="paytable">${t.payout.map((v, i) => `<div class="py py${i}"><span>${['🥇 1º', '🥈 2º', '🥉 3º'][i]}</span><b class="num">${fmt(v)}</b><small>+ trofeo de ${['oro', 'plata', 'bronce'][i]} · ${CFG.points[i]} pts</small></div>`).join('')}</div>
    <div class="tinfo2"><span>💵 Inscripción <b>${fmt(t.fee)}</b></span><span>💰 Fichas iniciales <b>${fmt(t.stack)}</b></span><span>⏫ Ciegas cada <b>${t.blindsEvery} min</b></span><span>👥 <b>${t.seats}</b> jugadores</span></div>
    <div class="note">Empieza cuando se llena la mesa o a los 40 segundos (completamos con bots). Si no quedas entre los 3 primeros, igual ganas 1 punto por jugar. <b>Los 3 con más puntos de la semana se llevan el trofeo de Campeón</b> 👑</div>
    <div class="two" style="margin-top:14px"><button class="btn dark" data-close="#tourModal">Cerrar</button><button class="btn gold" id="tourGo">Inscribirme · ${fmt(t.fee)}</button></div>`;
  bindClose(p);
  $('#tourGo').onclick = async () => {
    if (ME.chips < t.fee) return toast(`Te faltan fichas: la inscripción cuesta ${fmt(t.fee)}`);
    $('#tourGo').disabled = true;
    const j = await api('tjoin', { id });
    if ($('#tourGo')) $('#tourGo').disabled = false;
    if (j.error) return;
    hide('#tourModal'); code = j.code; connect();
  };
  show('#tourModal');
}
function openBuyin({ title, sub, min, max, bb, okText = 'Sentarme', onOk }) {
  const have = ME.chips, hi = Math.min(max, have);
  const p = $('#buyinPanel');
  if (hi < min) {
    p.innerHTML = `<h2>${esc(title)}</h2><div class="sub">Necesitas al menos <b>${fmt(min)}</b> fichas en tu cuenta y tienes <b>${fmt(have)}</b>.</div>
      ${ME.rescue ? '<button class="btn gold" id="biRescue">🆘 Pedir fichas de rescate</button>' : ME.daily ? '<button class="btn gold" id="biDaily">🎁 Cobrar bono diario</button>' : '<div class="note">Prueba en una mesa más baja o vuelve mañana por tu bono diario.</div>'}
      <button class="btn dark" style="margin-top:10px" data-close="#buyin">Cerrar</button>`;
    bindClose(p);
    const r = $('#biRescue'), d = $('#biDaily');
    if (r) r.onclick = async () => { const j = await api('rescue'); if (j.got) { hide('#buyin'); renderHome(); toast(`+${fmt(j.got)} fichas`); } };
    if (d) d.onclick = async () => { const j = await api('daily'); if (j.got) { hide('#buyin'); renderHome(); toast(`+${fmt(j.got)} fichas`); } };
    return show('#buyin');
  }
  let val = Math.min(hi, Math.max(min, bb * 100));
  p.innerHTML = `<h2>${esc(title)}</h2><div class="sub">${sub}</div>
    <div class="rval" style="margin:4px 0 12px"><small>FICHAS PARA LA MESA</small><span class="num" id="biVal"></span></div>
    <input type="range" id="biRange" min="${min}" max="${hi}" step="${Math.max(1, bb)}" value="${val}">
    <div class="birow"><span>Mín ${fmt(min)}</span><span>Tu cuenta: ${fmt(have)}</span><span>Máx ${fmt(hi)}</span></div>
    <div class="two" style="margin-top:16px"><button class="btn dark" data-close="#buyin">Cancelar</button><button class="btn gold" id="biOk">${okText}</button></div>
    <div class="note">Lo que te sobre en la mesa regresa a tu cuenta cuando te sales.</div>`;
  const r = $('#biRange');
  const upd = () => { val = +r.value; $('#biVal').textContent = fmt(val); r.style.setProperty('--f', ((val - min) / ((hi - min) || 1) * 100) + '%'); };
  r.oninput = upd; upd();
  bindClose(p);
  $('#biOk').onclick = async () => { $('#biOk').disabled = true; const ok = await onOk(val); if ($('#biOk')) $('#biOk').disabled = false; if (ok !== false) hide('#buyin'); };
  show('#buyin');
}
function bindClose(root) { root.querySelectorAll('[data-close]').forEach(b => b.onclick = () => hide(b.dataset.close)); }
async function playTier(id) {
  const t = CFG.tiers.find(x => x.id === id); if (!t) return;
  if (ME.level < t.lvl) return toast(`🔒 Esta mesa se desbloquea en el nivel ${t.lvl}`);
  const g = GAME === 'omaha' ? ' · Omaha' : '';
  openBuyin({ title: `${t.emoji} ${t.name}${g}`, sub: `Ciegas ${fmt(t.sb)}/${fmt(t.bb)}`, min: t.min, max: t.max, bb: t.bb, onOk: async v => { const j = await api('play', { tier: id, buyin: v, game: GAME }); if (j.error) return false; code = j.code; connect(); } });
}
function createPrivate() {
  const p = $('#buyinPanel');
  let game = GAME;
  p.innerHTML = `<h2>Mesa privada</h2><div class="sub">Juega solo con tus amigos (y bots si quieres)</div>
    <span class="lbl">Juego</span>
    <div class="seg" id="pgSel"><button data-g="holdem" class="${game === 'holdem' ? 'on' : ''}">♠ Texas Hold'em</button><button data-g="omaha" class="${game === 'omaha' ? 'on' : ''}">♦ Omaha</button></div>
    <span class="lbl">Ciegas</span>
    <div class="chipsel" id="blSel">${CFG.blinds.map(([a, b]) => `<button data-sb="${a}" class="${a === 10 ? 'on' : ''}">${fmt(a)}/${fmt(b)}</button>`).join('')}</div>
    <div class="two" style="margin-top:16px"><button class="btn dark" data-close="#buyin">Cancelar</button><button class="btn gold" id="blOk">Siguiente</button></div>`;
  bindClose(p);
  let sb = 10;
  $('#pgSel').onclick = e => { const b = e.target.closest('button'); if (!b) return; game = b.dataset.g; $$('#pgSel button').forEach(x => x.classList.toggle('on', x === b)); };
  $('#blSel').onclick = e => { const b = e.target.closest('button'); if (!b) return; sb = +b.dataset.sb; $$('#blSel button').forEach(x => x.classList.toggle('on', x === b)); };
  $('#blOk').onclick = () => {
    const bb = CFG.blinds.find(x => x[0] === sb)[1];
    openBuyin({ title: `Mesa privada${game === 'omaha' ? ' · Omaha' : ''}`, sub: `Ciegas ${fmt(sb)}/${fmt(bb)}`, min: bb * 20, max: bb * 200, bb, okText: 'Crear mesa', onOk: async v => { const j = await api('create', { sb, buyin: v, game }); if (j.error) return false; code = j.code; connect(); } });
  };
  show('#buyin');
}
async function joinCode(c) {
  if (!c || c.length < 4) return toast('Escribe el código de 4 letras');
  const j = await api('peek', { code: c });
  if (j.error) return;
  if (j.seated) { code = j.code; return connect(); }
  if (j.tourney) {
    if (!confirm(`${j.name}\nInscripción: ${fmt(j.fee)} fichas · ${j.players}/${j.seats} inscritos\n¿Te inscribes?`)) return;
    const r = await api('join', { code: j.code }); if (r.error) return; code = r.code; return connect();
  }
  const s = j.settings;
  openBuyin({ title: esc(j.name), sub: `Mesa ${j.code}${j.game === 'omaha' ? ' · Omaha' : ''} · Ciegas ${fmt(s.sb)}/${fmt(s.bb)} · ${j.players} jugando`, min: s.min, max: s.max, bb: s.bb, onOk: async v => { const r = await api('join', { code: j.code, buyin: v }); if (r.error) return false; code = r.code; connect(); } });
}

/* ───────── Perfil y ranking ───────── */
function openProfile() {
  const p = $('#profPanel');
  const gifts = Object.entries(ME.gifts || {});
  p.innerHTML = `<div class="pbig">${meAvatar('xl')}<i class="lvl big">${ME.level}</i></div>
    <h2>${esc(ME.name)}</h2><div class="sub">@${esc(ME.uname)} · Nivel ${ME.level} · ${titleOf(ME.level)}</div>
    <div class="stats"><div><b class="num">${fmt(ME.hands)}</b><small>Manos</small></div><div><b class="num">${fmt(ME.wins)}</b><small>Ganadas</small></div><div><b class="num">${fmt(ME.best)}</b><small>Mejor bote</small></div></div>
    <div class="stats"><div><b class="num">${fmt(ME.tstats.played)}</b><small>Torneos</small></div><div><b class="num">${fmt(ME.tstats.won)}</b><small>Campeón</small></div><div><b class="num">${fmt(ME.tpts)}</b><small>Pts semana</small></div></div>
    <div class="sect sm">🏆 Vitrina de trofeos</div>${cabinet(ME.troph)}
    ${gifts.length ? `<div class="sect sm">Regalos recibidos</div><div class="giftrow">${gifts.map(([e, n]) => `<span>${e}<b>${n}</b></span>`).join('')}</div>` : ''}
    <div class="sect sm">Editar perfil</div>
    <div class="two"><button class="btn dark" id="pfPhoto">📸 ${ME.photo ? 'Cambiar foto' : 'Poner foto'}</button><button class="btn dark" id="pfEmo">😎 Personaje</button></div>
    <div class="emojis-pick hidden" id="pfAvatars">${AVATARS.map(a => `<button data-a="${a}" class="${!ME.photo && a === ME.avatar ? 'on' : ''}">${a}</button>`).join('')}</div>
    <div class="joinrow"><input class="field" id="pfName" maxlength="14" value="${esc(ME.name)}" style="letter-spacing:0;text-transform:none;font-family:var(--ui);font-size:16px;text-align:left"><button class="btn gold" id="pfSave">Guardar</button></div>
    <details class="pw"><summary>🔑 Cambiar contraseña</summary>
      <input class="field" id="pwOld" type="password" placeholder="Contraseña actual" autocomplete="current-password">
      <input class="field" id="pwNew" type="password" placeholder="Contraseña nueva" autocomplete="new-password">
      <button class="btn dark" id="pwBtn">Cambiar</button></details>
    <div class="two" style="margin-top:14px"><button class="btn dark" id="pfOut" style="color:#ffb3b5">Cerrar sesión</button><button class="btn gold" data-close="#profModal">Listo</button></div>`;
  bindClose(p);
  $('#pfPhoto').onclick = () => $('#phFileProf').click();
  $('#pfEmo').onclick = () => $('#pfAvatars').classList.toggle('hidden');
  $('#pfAvatars').onclick = async e => { const b = e.target.closest('button'); if (!b) return; const j = await api('profile', { avatar: b.dataset.a, photo: '' }); if (!j.error) { openProfile(); renderHome(); } };
  $('#pfSave').onclick = async () => { const j = await api('profile', { name: $('#pfName').value }); if (!j.error) { toast('Guardado ✅'); renderHome(); } };
  $('#pwBtn').onclick = async () => { const j = await api('password', { old: $('#pwOld').value, pass: $('#pwNew').value }); if (!j.error) { AUTH = j.auth; localStorage.setItem('ap_auth', AUTH); toast('Contraseña cambiada 🔑'); } };
  $('#pfOut').onclick = () => { if (confirm('¿Cerrar sesión en este celular?')) logout(); };
  show('#profModal');
}
// Vitrina: todos los trofeos ganados, del más valioso al menos
function cabinet(troph, small) {
  const order = ['semana', 'diamante', 'fuego', 'calavera', 'relampago'], metals = ['oro', 'plata', 'bronce'];
  const items = [];
  for (const k of order) for (const m of metals) { const n = (troph || {})[`${k}:${m}`]; if (n) items.push([k, m, n]); }
  if (!items.length) return `<div class="cab empty"><div class="ghost">${trophySVG('relampago', 'oro')}</div><div class="note">Todavía no hay trofeos aquí. Quedar 1º, 2º o 3º en un torneo te da uno 🏆</div></div>`;
  return `<div class="cab ${small ? 'sm' : ''}">${items.map(([k, m, n]) => `<div class="cab-i" title="${esc(trophyTitle(k + ':' + m))}">${trophySVG(k, m)}${n > 1 ? `<b class="cnt">×${n}</b>` : ''}<small>${esc(TROPHY_INFO[k].name)}</small></div>`).join('')}</div>`;
}
let rankMode = 'fichas';
async function openRanking(mode) {
  if (typeof mode === 'string') rankMode = mode;
  const p = $('#rankPanel');
  const tabs = `<div class="seg seg3" id="rkSeg">${[['fichas', '💰 Fichas'], ['torneos', '🏁 Semana'], ['trofeos', '🏆 Trofeos']].map(([k, n]) => `<button data-m="${k}" class="${rankMode === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  const subs = { fichas: 'Los que más fichas tienen', torneos: 'Puntos de torneo de esta semana · los 3 primeros ganan el trofeo de Campeón 👑', trofeos: 'Oro vale 3, plata 2 y bronce 1' };
  p.innerHTML = `<h2>🏆 Ranking</h2>${tabs}<div class="sub">${subs[rankMode]}</div><div class="note">Cargando…</div>`;
  const wire = () => { $('#rkSeg').onclick = e => { const b = e.target.closest('button'); if (b) openRanking(b.dataset.m); }; };
  wire(); show('#rankModal');
  const j = await api('ranking', { mode: rankMode });
  if (!j.ranking || j.mode !== rankMode) return;
  let extra = '';
  if (rankMode === 'torneos') {
    const left = Math.max(0, j.ends - Date.now()), d = Math.floor(left / 864e5), h = Math.floor(left % 864e5 / 36e5);
    extra = `<div class="season"><div class="podium sm">${['plata', 'oro', 'bronce'].map(m => `<div class="pd pd-${m}">${trophySVG('semana', m)}</div>`).join('')}</div><div>La temporada cierra en <b>${d} d ${h} h</b><br><small>Premios: ${CFG.seasonPrize.map((v, i) => `${['🥇', '🥈', '🥉'][i]} ${fmt(v)}`).join(' · ')}</small></div></div>`;
  }
  const val = u => rankMode === 'torneos' ? `${fmt(u.tpts)} <small>pts</small>` : rankMode === 'trofeos' ? `${fmt(u.score)} <small>🏆</small>` : fmt(u.total);
  const list = j.ranking.length ? j.ranking.map((u, i) => `
    <div class="prow ${u.id === ME.id ? 'mine' : ''}" data-uid="${u.id}"><span class="rkn">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span><span class="pa" style="background:${COLORS[i % 8]}">${u.photo ? `<img src="${uphoto(u.id, u.photo)}">` : u.avatar}</span>
    <span class="nm">${esc(u.name)}<small>Nivel ${u.level} · ${titleOf(u.level)}${u.tstats && u.tstats.won ? ` · 👑×${u.tstats.won}` : ''}</small></span><span class="num rkc">${val(u)}</span></div>`).join('')
    : `<div class="note">${rankMode === 'torneos' ? 'Nadie ha jugado torneos esta semana. ¡Sé el primero!' : 'Todavía nadie tiene trofeos.'}</div>`;
  p.innerHTML = `<h2>🏆 Ranking</h2>${tabs}<div class="sub">${subs[rankMode]}</div>${extra}<div class="plist">${list}</div>
    <button class="btn gold" data-close="#rankModal">Cerrar</button>`;
  bindClose(p); wire();
  p.querySelectorAll('[data-uid]').forEach(r => r.onclick = () => { if (r.dataset.uid !== ME.id) openUser(r.dataset.uid); });
}
// Perfil de cualquier jugador (desde ranking o amigos)
async function openUser(uid) {
  const j = await api('user', { uid }); if (!j.user) return;
  const u = j.user, isF = (FR.friends || []).some(f => f.id === uid);
  const p = $('#pmodalPanel');
  p.innerHTML = `<div class="pbig" style="--c:${COLORS[3]}">${u.photo ? `<img src="${uphoto(u.id, u.photo)}">` : `<span class="emo xl">${u.avatar}</span>`}<i class="lvl big">${u.level}</i></div>
    <h2>${esc(u.name)}</h2><div class="sub">Nivel ${u.level} · ${titleOf(u.level)}</div>
    <div class="stats"><div><b class="num">${fmt(u.total)}</b><small>Fichas</small></div><div><b class="num">${fmt(u.tstats.played)}</b><small>Torneos</small></div><div><b class="num">${fmt(u.tpts)}</b><small>Pts semana</small></div></div>
    <div class="sect sm">🏆 Vitrina</div>${cabinet(u.troph, true)}
    ${isF ? '' : `<button class="btn gold" id="uAdd">➕ Agregar a mis amigos</button>`}
    <button class="btn dark" data-close="#pmodal">Cerrar</button>`;
  bindClose(p);
  const b = $('#uAdd'); if (b) b.onclick = async () => { const r = await api('fadd', { uid }); if (r.msg) { toast(r.msg); FR = r; hide('#pmodal'); } };
  show('#pmodal');
}

/* ───────── Amigos ───────── */
let FR = { friends: [], requests: [] };
async function openFriends(inviteMode) {
  const p = $('#friendsPanel');
  const draw = () => {
    const inv = inviteMode && S;
    const reqs = FR.requests || [];
    p.innerHTML = `<h2>👥 ${inv ? 'Invitar amigos' : 'Mis amigos'}</h2>
      <div class="sub">${inv ? `Mándales invitación a tu mesa <b>${esc(S.name)}</b>` : 'Agrégalos con su usuario y juega con ellos'}</div>
      <form class="joinrow addf" id="fAddForm"><input class="field" id="fAddIn" maxlength="17" placeholder="usuario de tu amigo" autocomplete="off" autocapitalize="none" spellcheck="false"><button class="btn gold">Agregar</button></form>
      ${reqs.length ? `<div class="sect sm">Solicitudes (${reqs.length})</div><div class="plist">${reqs.map(r => `<div class="prow"><span class="pa" style="background:${COLORS[2]}">${r.photo ? `<img src="${uphoto(r.id, r.photo)}">` : r.avatar}</span><span class="nm">${esc(r.name)}<small>quiere ser tu amigo</small></span><button class="fbtn ok" data-acc="${r.id}">Aceptar</button><button class="x" data-dec="${r.id}">✕</button></div>`).join('')}</div>` : ''}
      <div class="sect sm">Amigos (${FR.friends.length})</div>
      <div class="plist">${FR.friends.length ? FR.friends.map(f => {
        const w = f.where;
        const st = f.online ? (w ? (w.kind === 'tourney' ? `🏁 En ${esc(w.name)}` : `🃏 Jugando en ${esc(w.name)}`) : '🟢 En el lobby') : '⚫ Desconectado';
        let act = '';
        if (inv) act = f.online ? `<button class="fbtn" data-inv="${f.id}">Invitar</button>` : '';
        else if (w && w.joinable && w.code !== (S && S.code)) act = `<button class="fbtn ok" data-go="${w.code}">Ir</button>`;
        return `<div class="prow ${f.online ? '' : 'offf'}" data-u="${f.id}"><span class="pa" style="background:${COLORS[f.name.length % 8]}">${f.photo ? `<img src="${uphoto(f.id, f.photo)}">` : f.avatar}<i class="odot ${f.online ? 'on' : ''}"></i></span><span class="nm">${esc(f.name)}<small>${st}${f.level ? ` · Nv ${f.level}` : ''}</small></span>${act}</div>`;
      }).join('') : '<div class="note">Todavía no tienes amigos agregados. Escribe arriba su <b>usuario</b> (el que usan para entrar), o toca a un jugador en la mesa y dale "Agregar amigo".</div>'}</div>
      ${inv ? '<button class="btn dark" id="fShare">🔗 Mandar link por WhatsApp</button>' : `<div class="note">Tu usuario es <b>@${esc(ME.uname)}</b> · pásaselo a tus amigos</div>`}
      <button class="btn gold" data-close="#friendsModal" style="margin-top:10px">Listo</button>`;
    bindClose(p);
    $('#fAddForm').onsubmit = async e => { e.preventDefault(); const v = $('#fAddIn').value.trim(); if (!v) return; const r = await api('fadd', { uname: v }); if (r.msg) { toast(r.msg); FR = r; draw(); } };
    p.querySelectorAll('[data-acc]').forEach(b => b.onclick = async () => { const r = await api('faccept', { uid: b.dataset.acc }); if (r.friends) { FR = r; toast(r.msg); draw(); ME.reqs = r.requests.length; renderHome(); } });
    p.querySelectorAll('[data-dec]').forEach(b => b.onclick = async () => { const r = await api('fdecline', { uid: b.dataset.dec }); if (r.friends) { FR = r; draw(); ME.reqs = r.requests.length; renderHome(); } });
    p.querySelectorAll('[data-inv]').forEach(b => b.onclick = async () => { b.disabled = true; const r = await api('finvite', { uid: b.dataset.inv }); if (r.msg) { toast(r.msg); b.textContent = 'Enviada ✓'; } else b.disabled = false; });
    p.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { hide('#friendsModal'); if (S) leaveThen(() => joinCode(b.dataset.go)); else joinCode(b.dataset.go); });
    p.querySelectorAll('.prow[data-u] .nm').forEach(n => n.onclick = () => openUser(n.parentNode.dataset.u));
    const sh = $('#fShare'); if (sh) sh.onclick = whatsapp;
  };
  draw(); show('#friendsModal');
  const r = await api('friends', {}, true);
  if (r.friends) { FR = r; draw(); }
}
async function leaveThen(fn) { const j = await api('leave'); leaveGame(); if (!j.me) await api('me', {}, true); showHome(); fn(); }

/* ───────── Invitaciones que llegan ───────── */
const seenInv = new Set();
function showInvites(list) {
  const fresh = (list || []).filter(x => !seenInv.has(x.code + x.from + x.ts) && (!S || S.code !== x.code));
  if (!fresh.length) return;
  const x = fresh[fresh.length - 1];
  fresh.forEach(i => seenInv.add(i.code + i.from + i.ts));
  SFX.gift(); if (navigator.vibrate) try { navigator.vibrate([80, 60, 80]); } catch (e) {}
  const p = $('#invitePanel');
  p.innerHTML = `<div class="invbig">${x.avatar || '🃏'}</div><h2>¡${esc(x.fromName)} te invita!</h2>
    <div class="sub">a ${x.tourney ? 'su torneo' : 'su mesa'} <b>${esc(x.name)}</b>${x.game === 'omaha' && !/omaha/i.test(x.name) ? ' · Omaha' : ''}</div>
    <div class="two"><button class="btn dark" data-close="#inviteModal">Ahora no</button><button class="btn gold" id="invGo">¡Vamos! 🃏</button></div>`;
  bindClose(p);
  $('#invGo').onclick = () => { hide('#inviteModal'); if (S) { const m = me(); if (m && m.inHand && !m.folded && BETTING.includes(S.phase) && !confirm('Estás jugando una mano: si te vas, la pierdes. ¿Ir?')) return; leaveThen(() => joinCode(x.code)); } else joinCode(x.code); };
  show('#inviteModal');
}
// En el lobby revisamos invitaciones y solicitudes cada pocos segundos
setInterval(async () => {
  if (!AUTH || !ME || S || document.hidden || $('#home').classList.contains('hidden')) return;
  const j = await api('inbox', {}, true);
  if (j.invites) showInvites(j.invites);
  if (j.reqs !== undefined && j.reqs !== ME.reqs) { if (j.reqs > (ME.reqs || 0)) toast('📨 Tienes una solicitud de amistad'); ME.reqs = j.reqs; renderHome(); }
  if (Date.now() - (window._lobT || 0) > 15000) { window._lobT = Date.now(); refreshLobby(); }
}, 7000);

/* ───────── Noticias (trofeo de la semana) ───────── */
function showNews() {
  const n = (ME.news || []).filter(x => x.t === 'trophy');
  if (!n.length) return;
  const x = n[n.length - 1];
  const [k, m] = x.trophy.split(':');
  showTrophy({ key: k, metal: m, title: x.title, text: x.text });
  api('newsok', {}, true); ME.news = [];
}
function showTrophy({ key, metal, title, text }) {
  const p = $('#placePanel');
  p.innerHTML = `<div class="trbig">${trophySVG(key, metal, { cls: 'spin' })}<div class="rays"></div></div><h2>${title}</h2><div class="sub">${text}</div>
    <div class="note">Ya está en tu vitrina 🏆</div><button class="btn gold" data-close="#placeModal">¡Lo máximo!</button>`;
  bindClose(p); show('#placeModal'); SFX.level(); confetti(120); coinRain();
}

/* ───────── Conexión con la mesa (long-polling) ───────── */
let pollGen = 0;
function connect() {
  hide('#home'); closeAll(); show('#game');
  history.replaceState(null, '', '?sala=' + code);
  S = null; seen = new Set();
  const gen = ++pollGen; let v = 0;
  (async () => {
    while (gen === pollGen) {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 40000);
      try {
        const r = await fetch(`/poll?code=${encodeURIComponent(code)}&auth=${encodeURIComponent(AUTH)}&v=${v}`, { cache: 'no-store', signal: ctl.signal });
        const st = await r.json(); clearTimeout(to);
        if (gen !== pollGen) return;
        $('#conn').classList.remove('off');
        if (st.gone) { leaveGame(); await api('me', {}, true); showHome(); return toast(st.reason === 'kicked' ? 'Ya no estás en esa mesa' : 'Esa mesa ya terminó', 3000); }
        v = st.v; onState(st);
      } catch (e) { clearTimeout(to); if (gen !== pollGen) return; $('#conn').classList.add('off'); await sleep(1500); }
    }
  })();
}
function leaveGame() {
  pollGen++;
  voiceLeave(true); musicStop();
  openDrawer(false); openMusic(false);
  S = null; code = null;
  history.replaceState(null, '', location.pathname);
}
const me = () => S && S.seats[S.mySeat];
const isMyTurn = () => S && BETTING.includes(S.phase) && S.turn === S.mySeat;
const now = () => Date.now() + offset;
const seatEl = s => document.querySelector(`.seat[data-seat="${s}"]`);

function onState(st) {
  offset = st.now - Date.now();
  const first = !S, old = S; S = st;
  if (st.account && ME && st.account.rev !== ME.rev) { ME.rev = st.account.rev; backupSync(st.account.rev); }
  if (st.account && ME) { ME.chips = st.account.chips; ME.level = st.account.level; ME.xp = st.account.xp; ME.xpLevel = st.account.xpLevel; ME.xpNext = st.account.xpNext; }
  if (old && old.handNo !== st.handNo) { seen = new Set(); raiseOpen = false; }
  if (first) { seen = new Set(); lastEvN = st.evs.length ? st.evs[st.evs.length - 1].n : 0; lastAnimN = st.anim.length ? st.anim[st.anim.length - 1].n : 0; lastChatSeen = st.chat.length ? st.chat[st.chat.length - 1].n : 0; }
  if (st.sig) st.sig.forEach(m => { sigChain = sigChain.then(() => onSignal(m.from, m.data)).catch(() => {}); });
  const newEvs = st.evs.filter(ev => ev.n > lastEvN);
  if (newEvs.length) lastEvN = newEvs[newEvs.length - 1].n;
  const collectFrom = !first && newEvs.some(e => e.kind === 'collect') ? $$('.bet').map(e => e.getBoundingClientRect()) : [];
  if (!first) for (const ev of newEvs) if (SFX[ev.kind]) SFX[ev.kind]();
  if (pre && preHand !== st.handNo) pre = null;
  const myTurn = isMyTurn(), key = `${st.handNo}-${st.phase}-${st.turn}-${st.currentBet}`;
  if (myTurn && key !== prevTurnKey) {
    if (pre && runPre()) { prevTurnKey = key; render(); return; }
    if (!first) { SFX.turn(); if (navigator.vibrate) try { navigator.vibrate([60, 40, 60]); } catch (e) {} const y = $('#yourturn'); y.classList.remove('on'); void y.offsetWidth; y.classList.add('on'); }
  }
  if (!myTurn) raiseOpen = false;
  prevTurnKey = myTurn ? key : '';
  const lastChat = st.chat[st.chat.length - 1];
  if (lastChat && old && lastChat.n > lastChatSeen && lastChat.id !== st.me && !drawerOpen) SFX.chat();
  render();
  // animaciones de fichas
  if (collectFrom.length) { const pr = $('#pot').getBoundingClientRect(); collectFrom.forEach(r => flyChips(r, pr, 4)); }
  if (!first && newEvs.some(e => e.kind === 'win') && st.showdown) {
    const pr = $('#pot').getBoundingClientRect();
    for (const id of Object.keys(st.showdown.wonBy || {})) { const p = st.seats.find(x => x && x.id === id); const el = p && seatEl(p.seat); if (el) flyChips(pr, el.querySelector('.av').getBoundingClientRect(), 9, 120); }
    if (st.showdown.wonBy[st.me]) confetti();
  }
  // lanzables, regalos, niveles
  for (const a of st.anim) {
    if (a.n <= lastAnimN) continue;
    lastAnimN = a.n;
    if (first || Date.now() - (a.ts - offset) > 8000) continue;
    playAnim(a);
  }
  syncMusic(); voiceSync();
  if (musicOpen) renderMusic();
  if (st.inbox && st.inbox.length) showInvites(st.inbox);
}
function runPre() {
  const m = me(), toCall = S.currentBet - m.bet, p = pre; pre = null;
  if (p === 'cf') { api('act', { type: toCall > 0 ? 'fold' : 'check' }); return true; }
  if (p === 'c') { if (toCall === 0) { api('act', { type: 'check' }); return true; } return false; }
  if (p === 'call') { api('act', { type: toCall > 0 ? 'call' : 'check' }); return true; }
  return false;
}

/* ───────── Render de la mesa ───────── */
function render() {
  if (!S) return;
  const portrait = innerHeight > innerWidth * 1.05;
  document.body.classList.toggle('portrait', portrait);
  const vmin = Math.min(innerWidth, innerHeight);
  const wrap = $('#tablewrap'); const W = wrap.clientWidth, H = wrap.clientHeight;
  wrap.style.setProperty('--bw', Math.max(36, Math.min(portrait ? W * .128 : H * .13, 74)) + 'px');
  wrap.style.setProperty('--mw', Math.max(22, Math.min(vmin * .058, 34)) + 'px');
  $('#mine').style.setProperty('--myw', Math.max(62, Math.min(vmin * .18, 96)) + 'px');
  $('#tCode').textContent = S.isPublic ? S.name : `${S.name} · ${S.code}`;
  $('#tMeta').textContent = metaText();
  renderLobby(); renderSeats(portrait, W, H); renderCenter(); renderMine(); renderDrawer(); renderNowPlaying();
}

function mmss(ms) { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
function metaText() {
  const g = S.game === 'omaha' && !/omaha/i.test(S.name) ? 'Omaha · ' : '';
  const T = S.tourney;
  if (T && S.started && !T.finished) return `Nv ${T.level} · ${fmt(S.settings.sb)}/${fmt(S.settings.bb)}${T.next ? ` · ⏫ ${mmss(T.nextAt - now())}` : ''} · 👥 ${T.alive}/${T.total}`;
  if (T && !S.started) return `${g}Inscripción ${fmt(T.fee)} · empieza en ${mmss(T.startsAt - now())}`;
  return `${g}Ciegas ${fmt(S.settings.sb)}/${fmt(S.settings.bb)}${S.handNo ? ' · Mano #' + S.handNo : ''}`;
}
function seatPos(k, portrait, N) {
  const th = k * 2 * Math.PI / Math.max(2, N);
  const rx = portrait ? 40 : 41.5, ry = portrait ? 43 : 41;
  let x = 50 - Math.sin(th) * rx, y = 50 + Math.cos(th) * ry;
  if (k === 0) y = 50 + ry * .82;
  if (portrait) { x = Math.max(12, Math.min(88, x)); if (k !== 0) { const s = Math.abs(Math.sin(th)); y += Math.cos(th) > -0.05 ? 10 * s : -5 * s; } y = Math.max(13, y); } else y = Math.max(14, y);
  return { x, y, th, rx, ry };
}
function pillFor(p) {
  const la = p.lastAction || '';
  let c = '';
  if (la.startsWith('Gana')) c = 'win'; else if (la === 'ALL-IN') c = 'allin'; else if (la === 'Se retira') c = 'fold';
  else if (la.startsWith('Iguala')) c = 'call'; else if (la.startsWith('Sube') || la.startsWith('Apuesta')) c = 'raise'; else if (la === 'Pasa') c = 'check';
  return la ? `<div class="pill ${c}">${esc(la)}</div>` : '';
}
function chipStack(amount) {
  const n = amount >= 1000 ? 3 : amount >= 100 ? 2 : 1, cols = ['', 'g', 'b', 'k'];
  return `<span class="stack">${Array.from({ length: n }, (_, i) => `<i class="chip ${cols[(i + String(amount).length) % 4]}"></i>`).join('')}</span>`;
}
function renderSeats(portrait, W, H) {
  let html = '';
  const sd = S.showdown, t = now(), recent = {};
  for (const m of S.chat) if (t - m.ts < 5000) recent[m.id] = m;
  const order = []; for (let i = 0; i < 8; i++) { const s = (S.mySeat + i) % 8; if (S.seats[s]) order.push(s); }
  const N = order.length, C = 2 * Math.PI * 30, cyc = portrait ? 44 : 46;
  for (let k = 0; k < N; k++) {
    const s = order[k], p = S.seats[s];
    const { x, y, th } = seatPos(k, portrait, N);
    const isMe = p.id === S.me, winner = sd && sd.wonBy && sd.wonBy[p.id] && S.phase === 'showdown';
    const cls = ['seat', isMe && 'me', S.turn === s && BETTING.includes(S.phase) && 'turn', p.folded && 'folded', (!p.online || p.sitOut) && 'away', p.out && 'outp', winner && 'winner', Array.isArray(p.cards) && !isMe && 'reveal', talking.has(p.id) && 'talk'].filter(Boolean).join(' ');
    let holes = '';
    if (!isMe && p.cards) {
      const fx = ((50 - x) / 100 * W).toFixed(0), fy = ((cyc - y) / 100 * H).toFixed(0);
      if (Array.isArray(p.cards)) holes = p.cards.map((c, i) => card(c, cardCls(`${S.handNo}-r${s}-${i}`, c, 'flip'), true)).join('');
      else holes = Array.from({ length: p.cards }, (_, i) => cardHTML(null, { deck: curDeck(), cls: cardCls(`${S.handNo}-h${s}-${i}`), style: `--fx:${fx}px;--fy:${fy}px;--dd:${(k * 60 + i * 260)}ms` })).join('');
    }
    let pill = pillFor(p);
    if (!pill && p.out) pill = `<div class="pill outpill">${p.out <= 3 ? ['🥇', '🥈', '🥉'][p.out - 1] : '💀'} ${p.out}º</div>`;
    if (!pill && p.sitOut && !p.inHand) pill = '<div class="pill">Descansando</div>';
    else if (!pill && !p.inHand && S.started && BETTING.includes(S.phase) && p.chips > 0) pill = '<div class="pill">Siguiente mano</div>';
    const chat = recent[p.id];
    const bubble = chat ? `<div class="bubble ${/^(\p{Extended_Pictographic}|\uFE0F|\u200D|\s){1,6}$/u.test(chat.text) ? 'emoji' : ''}">${esc(chat.text)}</div>` : '';
    const sp = splats[s] && splats[s].until > Date.now() ? `<div class="splat sp-${splats[s].item}"><b>${splats[s].e}</b><i></i><i></i><i></i><i></i></div>` : '';
    html += `<div class="${cls}" data-seat="${s}" data-id="${p.id}" style="left:${x}%;top:${y}%">${bubble}
      <div class="holes ${(Array.isArray(p.cards) ? p.cards.length : p.cards) > 2 ? 'h4' : ''}">${holes}</div>
      <div class="av" style="--c:${COLORS[s]}"><svg class="ring" viewBox="0 0 68 68"><circle class="bgc" cx="34" cy="34" r="30"/><circle class="fg" cx="34" cy="34" r="30" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="0"/></svg>
        <div class="pic">${avatarInner(p)}</div>${sp}<i class="lvl">${p.level}</i>${p.gift ? `<i class="gift">${p.gift}</i>` : ''}${p.bot ? '<i class="tagbot">BOT</i>' : ''}${!p.online ? '<i class="offl">📵</i>' : ''}${p.voice ? `<i class="vc ${p.mic ? '' : 'off'}">${p.mic ? '🎙️' : '🔇'}</i>` : ''}</div>
      <div class="plate"><span class="n">${esc(p.name)}${p.id === S.hostId ? ' 👑' : ''}</span><span class="s num"><i class="chip y"></i>${p.allIn && p.chips === 0 ? 'ALL-IN' : fmt(p.chips)}</span></div>
      ${pill}</div>`;
    if (p.bet > 0) { const bx = x + (50 - x) * .5, by = y + (cyc - y) * .5; html += `<div class="bet num" style="left:${bx}%;top:${by}%">${chipStack(p.bet)}${fmt(p.bet)}</div>`; }
    if (S.dealer === s && S.handNo) { const a = th + (k === 0 ? .55 : .35); const dx = x + (50 - x) * .3 + Math.cos(a) * 5, dy = y + (cyc - y) * .3 + Math.sin(a) * 4; html += `<div class="dbtn" style="left:${dx}%;top:${dy}%">D</div>`; }
  }
  $('#seats').innerHTML = html;
  clearTimeout(bubbleTimer);
  const nextSplat = Object.values(splats).some(x => x.until > Date.now());
  if (Object.keys(recent).length || nextSplat) bubbleTimer = setTimeout(render, 1200);
}
function renderCenter() {
  const p = $('#pot');
  if (S.pot > 0) { p.classList.remove('hidden'); p.innerHTML = `${chipStack(S.pot)}<small>BOTE</small><span class="num">${fmt(S.pot)}</span>`; } else p.classList.add('hidden');
  let b = '';
  for (let i = 0; i < 5; i++) { const c = S.board[i]; b += c ? card(c, cardCls(`${S.handNo}-b${i}`, c)) : '<div class="slot"></div>'; }
  $('#board').innerHTML = b;
  let ban = '';
  if (S.phase === 'showdown' && S.showdown) {
    for (const r of S.showdown.results) {
      const names = r.winners.map(id => { const q = S.seats.find(x => x && x.id === id); return q ? esc(q.name) : '?'; }).join(' y ');
      ban += r.hand ? `<div><span class="w">🏆 ${names} ${r.winners.length > 1 ? 'reparten' : 'gana'} <span class="num">${fmt(r.amount)}</span>${r.side ? ' · bote extra' : ''}</span><span class="h">${esc(r.hand)}</span></div>` : `<span class="w">🏆 ${names} se lleva <span class="num">${fmt(r.amount)}</span></span>`;
    }
  } else if (S.phase === 'finished' && S.tourney) ban = `<span class="w">🏁 Terminó el torneo</span>`;
  else if (S.phase === 'waiting') ban = '<span class="info">Esperando jugadores con fichas…</span>';
  else if (S.phase === 'lobby' && S.isPublic) ban = '<span class="info">Preparando la mesa…</span>';
  else if (S.revealAll && BETTING.includes(S.phase)) ban = '<span class="w allin">ALL-IN · cartas boca arriba</span>';
  const bn = $('#banner'); if (bn._h !== ban) { bn._h = ban; bn.innerHTML = ban; }
}
function renderMine() {
  const m = me(); if (!m) return;
  const el = $('#mine');
  let cards = '';
  if (Array.isArray(m.cards)) cards = m.cards.map((c, i) => card(c, cardCls(`${S.handNo}-m${i}`, c) + (m.folded ? ' dim' : ''))).join('');
  const hn = m.folded ? 'Te retiraste' : (S.phase === 'showdown' && S.showdown && S.showdown.hands[m.id] ? S.showdown.hands[m.id].name : (S.myHand || ''));
  const acct = S.tourney ? `<div class="mystack sm">🏆 Bolsa <b>${fmt(S.tourney.pool)}</b></div>` : S.account ? `<div class="mystack sm">Cuenta <b>${fmt(S.account.chips)}</b></div>` : '';
  const top = `<div class="myrow"><div class="mycards ${Array.isArray(m.cards) && m.cards.length > 2 ? 'm4' : ''}">${cards}</div><div class="myinfo">${hn ? `<div class="hand">${esc(hn)}</div>` : ''}<div class="mystack">En mesa <b>${fmt(m.chips)}</b></div>${acct}</div></div>`;
  let bottom = '';
  const canShow = S.phase === 'showdown' && m.inHand && Array.isArray(m.cards) && m.cards.length && !m.shown && !(S.showdown && S.showdown.reveal.includes(m.id));
  if (S.tourney && (S.tourney.finished || m.out)) bottom = tourStatus(m);
  else if (S.phase === 'lobby' && !S.isPublic) bottom = '<div class="status">Esperando que empiece la partida…</div>';
  else if (isMyTurn()) {
    const toCall = S.currentBet - m.bet, maxT = myMax(m), minT = Math.min(S.currentBet + S.minRaise, maxT);
    const canRaise = S.canRaise && maxT > S.currentBet;
    if (raiseOpen && canRaise) {
      if (raiseVal < minT || raiseVal > maxT) raiseVal = minT;
      bottom = `<div class="raisebox">
        <div class="rtop"><button id="rMinus">−</button><div class="rval"><small>${S.currentBet === 0 ? 'APOSTAR' : 'SUBIR A'}</small><span class="num" id="rVal">${fmt(raiseVal)}</span></div><button id="rPlus">+</button></div>
        <input type="range" id="rRange" min="${minT}" max="${maxT}" step="${S.settings.sb}" value="${raiseVal}">
        ${S.game === 'omaha' ? '<div class="plnote">Omaha: lo máximo es el tamaño del bote</div>' : ''}<div class="quick"><button data-q="min">Mín</button><button data-q=".5">½ Bote</button><button data-q=".75">¾ Bote</button><button data-q="1">Bote</button>${maxT >= m.bet + m.chips ? '<button data-q="all">All-in</button>' : ''}</div>
        <div class="rgo"><button class="cancel" id="rCancel">Cancelar</button><button class="a-raise" id="rGo">Confirmar</button></div></div>`;
    } else {
      const callLbl = toCall <= 0 ? 'Pasar' : (toCall >= m.chips ? 'All-in' : 'Igualar'), callAmt = toCall <= 0 ? '' : `<small>${fmt(Math.min(toCall, m.chips))}</small>`;
      bottom = `<div class="timer"><i id="myTimer"></i></div><div class="acts">
        <button class="a-fold" id="aFold">Retirarse</button>
        <button class="a-call" id="aCall">${callLbl}${callAmt}</button>
        <button class="a-raise" id="aRaise" ${canRaise ? '' : 'disabled'}>${S.currentBet === 0 ? 'Apostar' : 'Subir'}<small>${canRaise ? '▲' : '—'}</small></button></div>`;
    }
  } else if (m.inHand && !m.folded && !m.allIn && BETTING.includes(S.phase)) {
    const t = S.seats[S.turn];
    bottom = `<div class="status" style="min-height:24px">${t ? `Turno de <b>${esc(t.name)}</b>…` : 'Repartiendo…'}</div>
      <div class="pre"><button data-pre="cf" class="${pre === 'cf' ? 'on' : ''}"><i></i>Pasar / Retirar</button><button data-pre="c" class="${pre === 'c' ? 'on' : ''}"><i></i>Pasar</button><button data-pre="call" class="${pre === 'call' ? 'on' : ''}"><i></i>Igualar todo</button></div>`;
  } else {
    let msg = '';
    if (canShow) msg = `<button class="btn gold" id="showBtn">👀 Mostrar mis cartas</button>`;
    else if (m.chips === 0 && !(m.inHand && !m.folded && BETTING.includes(S.phase))) msg = S.tourney ? 'Esperando el resultado…' : `Te quedaste sin fichas en la mesa <button class="btn gold" id="rebuyBtn">Recomprar</button>`;
    else if (m.sitOut) msg = `Estás descansando ☕ <button class="btn gold" id="backBtn">Volver a jugar</button>`;
    else if (S.phase === 'waiting') msg = S.isPublic ? 'Esperando jugadores…' : `Esperando más jugadores… <button class="btn dark" id="invite2">Invitar amigos</button>`;
    else if (S.phase === 'showdown') msg = 'Siguiente mano en un momento…';
    else if (!m.inHand) msg = 'Entras en la siguiente mano';
    else if (m.folded) msg = 'Te retiraste de esta mano';
    else if (m.allIn) msg = '<b>Estás ALL-IN</b> · a esperar las cartas 🤞';
    else msg = 'Repartiendo…';
    bottom = `<div class="status">${msg}</div>`;
  }
  el.innerHTML = top + '<div class="bot">' + bottom + '</div>';
  bindMine();
}
function bindMine() {
  const on = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = f; };
  on('aFold', () => { const m = me(); if (S.currentBet - m.bet <= 0 && !confirm('Puedes pasar sin pagar. ¿Seguro que te quieres retirar?')) return; api('act', { type: 'fold' }); });
  on('aCall', () => { const m = me(); api('act', { type: S.currentBet - m.bet > 0 ? 'call' : 'check' }); });
  on('aRaise', () => { const m = me(); raiseOpen = true; raiseVal = Math.min(S.currentBet + S.minRaise, myMax(m)); renderMine(); });
  on('tLeave', leave); on('tAgain', async () => { const id = S.tourney.id; const j = await api('leave'); leaveGame(); if (!j.me) await api('me', {}, true); showHome(); openTour(id); });
  on('rCancel', () => { raiseOpen = false; renderMine(); });
  on('rGo', () => { raiseOpen = false; api('act', { type: 'raise', amount: raiseVal }); });
  on('showBtn', () => api('show'));
  on('rebuyBtn', rebuy); on('backBtn', () => api('back')); on('invite2', invite);
  $$('[data-pre]').forEach(b => b.onclick = () => { pre = pre === b.dataset.pre ? null : b.dataset.pre; preHand = S.handNo; renderMine(); });
  const r = $('#rRange');
  if (r) {
    const m = me(), maxT = myMax(m), minT = +r.min, step = S.settings.sb;
    const set = v => { r.value = Math.max(minT, Math.min(maxT, v)); upd(); };
    const upd = () => { raiseVal = +r.value; const f = (r.value - r.min) / ((r.max - r.min) || 1) * 100; r.style.setProperty('--f', f + '%'); $('#rVal').textContent = raiseVal >= maxT ? 'ALL-IN ' + fmt(maxT) : fmt(raiseVal); };
    r.oninput = upd; upd();
    on('rMinus', () => set(raiseVal - step * 2)); on('rPlus', () => set(raiseVal + step * 2));
    $$('.quick button').forEach(b => b.onclick = () => {
      const q = b.dataset.q, toCall = S.currentBet - m.bet;
      if (q === 'min') set(minT); else if (q === 'all') set(maxT);
      else set(S.currentBet + Math.round((S.pot + toCall) * +q / step) * step);
    });
  }
}
const myMax = m => Math.min(m.bet + m.chips, S.maxRaise || m.bet + m.chips);
function tourStatus(m) {
  const T = S.tourney, res = (T.results || []).slice().sort((a, b) => a.place - b.place);
  const mine = m.out || (T.finished ? (res.find(r => r.seat === m.seat && !r.bot) || {}).place : 0);
  const top = res.filter(r => r.place <= 3).map(r => `<span class="tp tp${r.place}">${['🥇', '🥈', '🥉'][r.place - 1]} ${esc(r.name)} <b class="num">+${fmt(r.prize)}</b></span>`).join('');
  const head = mine ? (mine <= 3 ? `¡Quedaste en <b>${mine}º lugar</b>! 🏆` : `Quedaste en el lugar <b>${mine}º</b> · +1 punto`) : 'Terminó el torneo';
  return `<div class="status tstat"><div>${head}${!T.finished ? ` · quedan ${T.alive}` : ''}</div>${top ? `<div class="tpod">${top}</div>` : ''}
    <div class="two"><button class="btn dark" id="tLeave">Salir</button><button class="btn gold" id="tAgain">Jugar otro ${T.emoji}</button></div></div>`;
}
function rebuy() {
  const st = S.settings;
  openBuyin({ title: 'Recomprar fichas', sub: `Ciegas ${fmt(st.sb)}/${fmt(st.bb)}`, min: st.min, max: st.max, bb: st.bb, okText: 'Recomprar', onOk: async v => { const j = await api('rebuy', { amount: v }); if (j.error) return false; } });
}

function renderLobby() {
  if (S.phase !== 'lobby' || S.isPublic) { hide('#lobby'); return; }
  show('#lobby');
  const panel = $('#lobbyPanel');
  if (panel.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;
  if (S.tourney) return renderTourLobby(panel);
  panel._k = null;
  const isHost = S.hostId === S.me, host = S.seats.find(p => p && p.id === S.hostId), n = S.seats.filter(Boolean).length;
  const list = S.seats.filter(Boolean).map(p => `<div class="prow"><span class="pa" style="background:${COLORS[p.seat]}">${avatarInner(p)}</span><span class="nm">${esc(p.name)}${p.id === S.me ? ' (tú)' : ''}<small>Nivel ${p.level} · ${fmt(p.chips)} fichas</small></span>${p.id === S.hostId ? '<span class="tg">ANFITRIÓN</span>' : ''}${p.bot ? '<span class="tg">BOT</span>' : ''}${!p.online ? '<span class="tg">📵</span>' : ''}${isHost && p.id !== S.me ? `<button class="x" data-kick="${p.id}">✕</button>` : ''}</div>`).join('');
  panel.innerHTML = `
    <h2>Mesa privada</h2>
    <div class="sub">Comparte el código o el link con tus amigos</div>
    <div class="codebig">${S.code.split('').map(c => `<span>${c}</span>`).join('')}</div>
    <div class="two"><button class="btn dark" id="copyLink">🔗 Copiar link</button><button class="btn wa" id="waLink">WhatsApp</button></div>
    <span class="lbl" style="margin-top:18px">Jugadores · ${n}/8 · Ciegas ${fmt(S.settings.sb)}/${fmt(S.settings.bb)}</span>
    <div class="plist">${list}</div>
    ${isHost ? `
      <button class="btn dark" id="addBot" ${n >= 8 ? 'disabled' : ''}>🤖 Agregar un bot</button>
      <button class="btn gold" id="startBtn" ${n < 2 ? 'disabled style="opacity:.5"' : ''}>Repartir cartas</button>
      <div class="note">${n < 2 ? 'Necesitas al menos 2 jugadores: invita amigos o agrega bots.' : 'Tus amigos pueden entrar también a media partida.'}</div>
    ` : `<div class="note" style="font-size:14px;margin:6px 0 12px">Esperando a que <b>${esc(host ? host.name : 'el anfitrión')}</b> reparta las cartas ⏳</div>`}
    <div class="two" style="margin-top:12px"><button class="btn dark" id="deckL">🃏 Baraja</button><button class="btn dark" id="rulesL">📖 ¿Qué gana?</button></div>
    <button class="btn dark" id="leaveL" style="margin-top:10px;color:var(--muted)">Salir</button>`;
  panel.querySelectorAll('[data-kick]').forEach(b => b.onclick = () => api('kick', { id: b.dataset.kick }));
  const on = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = f; };
  on('copyLink', copyLink); on('waLink', whatsapp); on('addBot', () => api('addbot')); on('startBtn', () => api('start'));
  on('deckL', () => show('#deckModal')); on('rulesL', () => show('#rules')); on('leaveL', leave);
}

function renderTourLobby(panel) {
  const T = S.tourney, ps = S.seats.filter(Boolean), n = ps.length;
  const list = ps.map(p => `<div class="prow"><span class="pa" style="background:${COLORS[p.seat]}">${avatarInner(p)}</span><span class="nm">${esc(p.name)}${p.id === S.me ? ' (tú)' : ''}<small>Nivel ${p.level}</small></span>${!p.online ? '<span class="tg">📵</span>' : ''}</div>`).join('');
  const empty = Array.from({ length: Math.max(0, T.seats - n) }, () => '<div class="prow ghostrow"><span class="pa">?</span><span class="nm">Lugar libre<small>si nadie llega, entra un bot</small></span></div>').join('');
  const key = `${T.id}|${n}|${ps.map(p => p.id + p.online).join()}`;
  if (panel._k === key) return; panel._k = key;
  panel.innerHTML = `
    <div class="tourhead tz-${T.id}"><div class="podium">${['plata', 'oro', 'bronce'].map(m => `<div class="pd pd-${m}">${trophySVG(T.id, m)}</div>`).join('')}</div></div>
    <h2>${T.emoji} ${esc(T.name)}</h2>
    <div class="sub">Empieza en <b class="num" id="tourCount">${mmss(T.startsAt - now())}</b> o cuando se llene la mesa</div>
    <div class="paytable">${T.payout.map((v, i) => `<div class="py py${i}"><span>${['🥇 1º', '🥈 2º', '🥉 3º'][i]}</span><b class="num">${fmt(v)}</b></div>`).join('')}</div>
    <span class="lbl" style="margin-top:14px">Inscritos · ${n}/${T.seats} · Fichas iniciales ${fmt(T.stack)}</span>
    <div class="plist">${list}${empty}</div>
    <div class="two" style="margin-top:12px"><button class="btn dark" id="tInvite">👥 Invitar amigos</button><button class="btn wa" id="waLink">WhatsApp</button></div>
    <button class="btn dark" id="leaveL" style="margin-top:10px;color:var(--muted)">Cancelar inscripción (te devolvemos ${fmt(T.fee)})</button>`;
  const on = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = f; };
  on('tInvite', () => openFriends(true)); on('waLink', whatsapp); on('leaveL', leave);
}

/* ───────── Perfil de otro jugador: lanzar cosas y regalar ───────── */
async function openPlayer(id) {
  const p = S && S.seats.find(x => x && x.id === id); if (!p) return;
  const isMe = p.id === S.me, panel = $('#pmodalPanel');
  const chips = S.account ? S.account.chips : 0;
  const grid = (list, kind) => Object.entries(list).map(([k, it]) => `<button class="itm ${chips < it.c ? 'poor' : ''}" data-k="${kind}" data-i="${k}"><span>${it.e}</span><small>${esc(it.n)}</small><em>${fmt(it.c)}</em></button>`).join('');
  panel.innerHTML = `<div class="pbig" style="--c:${COLORS[p.seat]}">${p.photo && p.uid ? `<img src="${uphoto(p.uid, p.photo)}">` : `<span class="emo xl">${p.avatar}</span>`}<i class="lvl big">${p.level}</i></div>
    <h2>${esc(p.name)}</h2><div class="sub">${p.bot ? 'Bot de la casa 🤖' : `Nivel ${p.level} · ${titleOf(p.level)}`}</div>
    <div id="pmStats"></div>
    ${isMe ? '' : `
    <div class="sect sm">Aviéntale algo 😈</div><div class="items">${grid(CFG.throws, 'throw')}</div>
    <div class="sect sm">Mándale un regalo 🎁</div><div class="items">${grid(CFG.gifts, 'gift')}</div>
    ${!p.bot ? `<div class="sect sm">Regalarle fichas</div><div class="joinrow"><input class="field" id="gcAmt" type="number" min="100" step="100" placeholder="Cantidad" style="letter-spacing:0"><button class="btn gold" id="gcBtn">Regalar</button></div>` : ''}
    <div class="note">Se pagan con las fichas de tu cuenta: tienes <b>${fmt(chips)}</b></div>`}
    ${!isMe && !p.bot && p.uid ? `<button class="btn dark" id="pmFriend" style="margin-top:12px">➕ Agregar amigo</button>` : ''}
    <button class="btn dark" style="margin-top:14px" data-close="#pmodal">Cerrar</button>`;
  bindClose(panel);
  panel.querySelectorAll('.itm').forEach(b => b.onclick = async () => {
    const j = await api(b.dataset.k, { to: p.id, item: b.dataset.i });
    if (!j.error) hide('#pmodal');
  });
  const fb = $('#pmFriend'); if (fb) fb.onclick = async () => { const r = await api('fadd', { uid: p.uid }); if (r.msg) { toast(r.msg); FR = r; fb.disabled = true; fb.textContent = 'Solicitud enviada ✓'; } };
  const gb = $('#gcBtn');
  if (gb) gb.onclick = async () => { const amt = +$('#gcAmt').value; if (!amt) return toast('Escribe cuántas fichas'); if (!confirm(`¿Regalarle ${fmt(amt)} fichas de tu cuenta a ${p.name}?`)) return; const j = await api('givechips', { to: p.id, amount: amt }); if (!j.error) { hide('#pmodal'); toast(`Le regalaste ${fmt(amt)} fichas 💰`); } };
  show('#pmodal');
  if (p.uid) {
    const j = await api('user', { uid: p.uid }, true);
    const u = j.user; const box = $('#pmStats');
    if (u && box) {
      const gifts = Object.entries(u.gifts || {});
      box.innerHTML = `<div class="stats"><div><b class="num">${fmt(u.hands)}</b><small>Manos</small></div><div><b class="num">${fmt(u.wins)}</b><small>Ganadas</small></div><div><b class="num">${fmt(u.total)}</b><small>Fichas</small></div></div>${gifts.length ? `<div class="giftrow">${gifts.map(([e, n]) => `<span>${e}<b>${n}</b></span>`).join('')}</div>` : ''}`;
    }
  }
}

/* ───────── Animaciones ───────── */
const FXL = document.createElement('div'); FXL.id = 'fxfix'; document.body.appendChild(FXL);
const center = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
function flyChips(fromR, toR, n = 5, delay = 0) {
  const a = center(fromR), b = center(toR);
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.className = 'chip fly ' + ['', 'g', 'b', 'k', 'y'][i % 5];
    FXL.appendChild(c);
    const jx = (Math.random() - .5) * 18, jy = (Math.random() - .5) * 12;
    const an = c.animate([{ transform: `translate(${a.x + jx - 8}px,${a.y + jy - 8}px) scale(1)`, opacity: 1 }, { transform: `translate(${b.x - 8}px,${b.y - 8}px) scale(.85)`, opacity: .9 }], { duration: 520 + i * 40, delay: delay + i * 45, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'both' });
    an.onfinish = () => c.remove();
  }
}
function confetti(n = 70) {
  const cols = ['#f5b72e', '#ffd47a', '#1fb866', '#3d8bfd', '#e5484d', '#ffffff', '#c77dff'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.className = 'conf'; c.style.background = cols[i % cols.length];
    FXL.appendChild(c);
    const x = innerWidth / 2 + (Math.random() - .5) * 80, y = innerHeight * .45, dx = (Math.random() - .5) * innerWidth * 1.1, dy = -Math.random() * innerHeight * .5;
    const an = c.animate([{ transform: `translate(${x}px,${y}px) rotate(0)`, opacity: 1 }, { transform: `translate(${x + dx * .6}px,${y + dy}px) rotate(${Math.random() * 720}deg)`, opacity: 1, offset: .45 }, { transform: `translate(${x + dx}px,${innerHeight + 40}px) rotate(${Math.random() * 1440}deg)`, opacity: .8 }], { duration: 1800 + Math.random() * 1200, easing: 'cubic-bezier(.2,.6,.4,1)' });
    an.onfinish = () => c.remove();
  }
}
function coinRain() {
  for (let i = 0; i < 26; i++) {
    const c = document.createElement('i'); c.className = 'chip fly y'; FXL.appendChild(c);
    const x = Math.random() * innerWidth;
    const an = c.animate([{ transform: `translate(${x}px,-30px) rotate(0)` }, { transform: `translate(${x + (Math.random() - .5) * 60}px,${innerHeight + 30}px) rotate(${360 + Math.random() * 360}deg)` }], { duration: 1100 + Math.random() * 900, delay: Math.random() * 500, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'both' });
    an.onfinish = () => c.remove();
  }
}
function celebrate(title, html) {
  $('#lvlPanel').innerHTML = `<div class="lvstar">⭐</div><h2>${title}</h2><div class="sub">${html}</div><button class="btn gold" data-close="#lvlModal">¡Va!</button>`;
  bindClose($('#lvlPanel')); show('#lvlModal'); SFX.level(); confetti(90);
}
function playAnim(a) {
  if (a.t === 'level') {
    if (a.to === S.mySeat) { celebrate(`¡Subiste a nivel ${a.level}!`, `Ahora eres <b>${titleOf(a.level)}</b><br>Premio: <b>+${fmt(a.reward)} fichas</b> 🎉${unlockText(a.level)}`); renderDeckUI(); }
    else { const p = S.seats[a.to]; if (p) toast(`⭐ ${esc(p.name)} subió a nivel ${a.level}`); }
    return;
  }
  if (a.t === 'show') return;
  if (a.t === 'place') {
    if (a.to === S.mySeat) {
      if (a.trophy) { const [k, m] = a.trophy.split(':'); showTrophy({ key: k, metal: m, title: `¡${a.place}º lugar en la ${esc(a.tname)}!`, text: `Ganaste <b>${fmt(a.prize)} fichas</b> y <b>${a.pts} puntos</b> para el ranking de la semana` }); }
      else { toast(`Quedaste en el lugar ${a.place}º · +${a.pts} punto. ¡A la próxima! 💪`, 4000); }
    } else { const p = S.seats[a.to]; if (p) toast(a.place <= 3 ? `🏆 ${esc(p.name)} queda en ${a.place}º lugar` : `💀 ${esc(p.name)} queda fuera (${a.place}º)`); }
    return;
  }
  const fromEl = seatEl(a.from), toEl = seatEl(a.to);
  if (!toEl) return;
  const tR = toEl.querySelector('.av').getBoundingClientRect();
  const fR = fromEl ? fromEl.querySelector('.av').getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight, width: 0, height: 0 };
  if (a.t === 'chips') { flyChips(fR, tR, 10); SFX.collect(); return; }
  const A = center(fR), B = center(tR);
  const el = document.createElement('div'); el.className = 'proj' + (a.t === 'gift' ? ' giftp' : ''); el.textContent = a.e; FXL.appendChild(el);
  const midY = Math.min(A.y, B.y) - Math.max(80, Math.abs(A.x - B.x) * .35);
  const spin = a.t === 'gift' ? 0 : 900;
  SFX.whoosh();
  const an = el.animate([
    { transform: `translate(${A.x}px,${A.y}px) translate(-50%,-50%) scale(.5) rotate(0deg)` },
    { transform: `translate(${(A.x + B.x) / 2}px,${midY}px) translate(-50%,-50%) scale(1.5) rotate(${spin / 2}deg)`, offset: .5 },
    { transform: `translate(${B.x}px,${B.y}px) translate(-50%,-50%) scale(1.1) rotate(${spin}deg)` }], { duration: 800, easing: 'cubic-bezier(.35,.1,.55,1)', fill: 'forwards' });
  an.onfinish = () => {
    el.remove();
    if (a.t === 'gift') { SFX.gift(); sparkle(B); }
    else { SFX.splat(); splats[a.to] = { item: a.item, e: a.e, until: Date.now() + 3800 }; render(); if (a.to === S.mySeat && navigator.vibrate) try { navigator.vibrate(120); } catch (e) {} }
  };
}
function sparkle(p) {
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('i'); s.className = 'spk'; s.textContent = '✦'; FXL.appendChild(s);
    const ang = i / 14 * Math.PI * 2, d = 40 + Math.random() * 30;
    const an = s.animate([{ transform: `translate(${p.x}px,${p.y}px) scale(.4)`, opacity: 1 }, { transform: `translate(${p.x + Math.cos(ang) * d}px,${p.y + Math.sin(ang) * d}px) scale(1.2)`, opacity: 0 }], { duration: 700, easing: 'ease-out' });
    an.onfinish = () => s.remove();
  }
}
function unlockText(L) {
  const d = Object.entries(DECK_LVL).filter(([, l]) => l === L).map(([id]) => `baraja ${DECKS[id].name} ${DECKS[id].emoji}`);
  const t = Object.values(THEMES).filter(x => x.lvl === L).map(x => `mesa ${x.n}`);
  const k = CFG.tiers.filter(x => x.lvl === L).map(x => `salón ${x.name} ${x.emoji}`);
  const all = [...d, ...t, ...k];
  return all.length ? `<br><br>🔓 Desbloqueaste: <b>${all.join(', ')}</b>` : '';
}

/* ───────── Chat / historial ───────── */
function renderDrawer() {
  const last = S.chat[S.chat.length - 1];
  if (drawerOpen && drawerTab === 'chat' && last) lastChatSeen = last.n;
  const unread = S.chat.filter(m => m.n > lastChatSeen && m.id !== S.me).length;
  $('#chatBadge').textContent = unread; $('#chatBadge').classList.toggle('hidden', !unread);
  if (!drawerOpen) return;
  const box = $('#msgs'), atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
  if (drawerTab === 'chat') box.innerHTML = S.chat.length ? S.chat.map(m => `<div class="msg ${m.id === S.me ? 'mine' : ''}"><b>${esc(m.name)}</b>${esc(m.text)}</div>`).join('') : '<div class="note">Nadie ha escrito todavía. ¡Échales carrilla! 😏</div>';
  else box.innerHTML = S.log.slice().reverse().map(l => `<div class="logl">${esc(l)}</div>`).join('');
  $('#chatTools').classList.toggle('hidden', drawerTab !== 'chat');
  if (atBottom && drawerTab === 'chat') box.scrollTop = box.scrollHeight;
}
function openDrawer(o) { drawerOpen = o; $('#drawer').classList.toggle('open', o); if (o) { openMusic(false); renderDrawer(); const b = $('#msgs'); b.scrollTop = b.scrollHeight; } }

/* ───────── Música (YouTube) ───────── */
let ytp = null, ytReady = false, ytLoading = false, curVid = null, musicMuted = localStorage.getItem('ap_music') === '0', vol = +(localStorage.getItem('ap_vol') || 70), needTap = false, ytState = -1;
function loadYT() {
  if (ytLoading) return; ytLoading = true;
  window.onYouTubeIframeAPIReady = () => {
    ytp = new YT.Player('ytp', {
      width: '100%', height: '100%',
      playerVars: { autoplay: 1, controls: 0, disablekb: 1, modestbranding: 1, playsinline: 1, rel: 0, fs: 0, iv_load_policy: 3 },
      events: {
        onReady: () => { ytReady = true; applyVol(); syncMusic(); },
        onError: e => { if ([2, 5, 100, 101, 150].includes(e.data) && curVid) api('music', { action: 'broken', vid: curVid }, true); },
        onStateChange: e => { ytState = e.data; if (e.data === 1) { needTap = false; renderNowPlaying(); } $('#eqDot').classList.toggle('hidden', e.data !== 1 || musicMuted); },
      },
    });
  };
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s);
}
function applyVol() { if (!ytReady) return; ytp.setVolume(vol); if (musicMuted) ytp.mute(); else ytp.unMute(); $('#eqDot').classList.toggle('hidden', ytState !== 1 || musicMuted); }
function syncMusic() {
  const cur = S && S.music && S.music.cur;
  if (!cur) { if (ytReady && curVid) { ytp.stopVideo(); } curVid = null; needTap = false; return; }
  loadYT();
  if (!ytReady) return;
  const off = Math.max(0, (now() - cur.start) / 1000);
  if (curVid !== cur.vid) {
    curVid = cur.vid; needTap = false;
    ytp.loadVideoById({ videoId: cur.vid, startSeconds: off });
    applyVol();
    setTimeout(() => { if (curVid === cur.vid && ytState !== 1 && ytState !== 3) { needTap = true; renderNowPlaying(); } }, 3000);
  } else if (ytState === 1) {
    const t = ytp.getCurrentTime();
    if (Math.abs(t - off) > 5) ytp.seekTo(off, true);
  }
}
function musicStop() { if (ytReady && curVid) try { ytp.stopVideo(); } catch (e) {} curVid = null; needTap = false; $('#eqDot').classList.add('hidden'); }
function tapToPlay() { if (!ytReady || !S || !S.music.cur) return; const off = Math.max(0, (now() - S.music.cur.start) / 1000); ytp.playVideo(); ytp.seekTo(off, true); applyVol(); needTap = false; renderNowPlaying(); }
function renderNowPlaying() {
  const el = $('#nowplaying'); if (!el || !S) return;
  const cur = S.music && S.music.cur;
  if (!cur) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const h = needTap ? `<button class="np tap" id="npTap">🔊 Toca para escuchar la música</button>` : `<button class="np" id="npOpen"><span class="eqs ${ytState === 1 && !musicMuted ? 'on' : ''}"><i></i><i></i><i></i></span><span class="npt">${esc(cur.title)}</span><small>· ${esc(cur.by)}</small></button>`;
  if (el._h !== h) { el._h = h; el.innerHTML = h; const t = $('#npTap'), o = $('#npOpen'); if (t) t.onclick = tapToPlay; if (o) o.onclick = () => openMusic(true); }
}
function openMusic(o) {
  musicOpen = o; $('#musicDrawer').classList.toggle('open', o);
  if (o) { openDrawer(false); loadYT(); renderMusic(); if (needTap) tapToPlay(); }
}
function renderMusic() {
  if (!S) return;
  const m = S.music, cur = m.cur, meP = me();
  const isHost = S.hostId === S.me;
  $('#ytCover').classList.toggle('hidden', !!cur);
  $('#mNow').innerHTML = cur ? `<div class="mnow"><b>${esc(cur.title)}</b><small>${esc(cur.ch)} · la puso <b>${esc(cur.by)}</b></small>
      <div class="mprog"><i id="mProg"></i></div>
      <button class="btn dark sm" id="mSkip">⏭ ${cur.pid === S.me || isHost ? 'Cambiar canción' : `Votar para cambiar (${m.votes}/${m.need})`}</button></div>`
    : '<div class="note" style="margin:10px 0">No suena nada. ¡Pon la primera canción! 🎶</div>';
  $('#mMute').textContent = musicMuted ? '🔇 Música silenciada' : '🔊 Música activada';
  $('#mVol').value = vol;
  $('#mQueue').innerHTML = m.queue.length ? m.queue.map((x, i) => `<div class="qrow ${x.pid === S.me ? 'mine' : ''}"><span class="qn">${i + 1}</span><img src="https://i.ytimg.com/vi/${x.vid}/default.jpg" alt=""><span class="qt"><b>${esc(x.title)}</b><small>${esc(x.by)}</small></span>${x.pid === S.me ? '<button class="x" id="mRemove">✕</button>' : ''}</div>`).join('') : '<div class="note">La cola está vacía</div>';
  const sk = $('#mSkip'); if (sk) sk.onclick = () => api('music', { action: 'skip' });
  const rm = $('#mRemove'); if (rm) rm.onclick = () => api('music', { action: 'remove' });
  const mine = m.queue.find(x => x.pid === S.me);
  $$('#mResults .put').forEach(b => b.textContent = mine ? 'Cambiar' : 'Poner');
  void meP;
}
async function musicSearch(q) {
  $('#mResults').innerHTML = '<div class="note">Buscando… 🔎</div>';
  const j = await api('search', { q });
  if (!j.results) { $('#mResults').innerHTML = ''; return; }
  const mine = S && S.music.queue.find(x => x.pid === S.me);
  $('#mResults').innerHTML = j.results.length ? j.results.map((r, i) => `<div class="qrow"><img src="https://i.ytimg.com/vi/${r.vid}/default.jpg" alt=""><span class="qt"><b>${esc(r.title)}</b><small>${esc(r.ch)} · ${Math.floor(r.dur / 60)}:${String(r.dur % 60).padStart(2, '0')}</small></span><button class="put" data-i="${i}">${mine ? 'Cambiar' : 'Poner'}</button></div>`).join('') : '<div class="note">No encontré nada, prueba con otras palabras</div>';
  $$('#mResults .put').forEach(b => b.onclick = async () => {
    const r = j.results[+b.dataset.i];
    const x = await api('music', { action: 'add', song: r });
    if (!x.error) { toast(`🎶 Agregaste "${esc(r.title)}"`); if (needTap || !curVid) setTimeout(tapToPlay, 1800); }
  });
}

/* ───────── Chat de voz (WebRTC) ───────── */
const VO = { on: false, stream: null, muted: false, peers: new Map(), pend: {} };
let sigChain = Promise.resolve();
const talking = new Set();
let meterAC = null;
function meterCtx() { if (!meterAC) try { meterAC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (meterAC && meterAC.state === 'suspended') meterAC.resume(); return meterAC; }
function makeMeter(stream) {
  const a = meterCtx(); if (!a) return null;
  try { const src = a.createMediaStreamSource(stream); const an = a.createAnalyser(); an.fftSize = 512; src.connect(an); return { an, buf: new Uint8Array(an.fftSize) }; } catch (e) { return null; }
}
const level01 = m => { if (!m) return 0; m.an.getByteTimeDomainData(m.buf); let s = 0; for (const v of m.buf) { const d = (v - 128) / 128; s += d * d; } return Math.sqrt(s / m.buf.length); };
async function voiceBtn() {
  if (!S) return;
  if (!VO.on) return voiceJoin();
  if (!VO.stream) return toast('Estás solo escuchando (sin micrófono). Para salir usa el menú ☰');
  VO.muted = !VO.muted;
  VO.stream.getAudioTracks().forEach(t => (t.enabled = !VO.muted));
  api('voice', { on: true, mic: !VO.muted });
  toast(VO.muted ? '🔇 Micrófono silenciado' : '🎙️ Micrófono abierto');
  updateVoiceBtn();
}
async function voiceJoin() {
  if (!window.RTCPeerConnection) return toast('Tu navegador no soporta chat de voz');
  try { VO.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch (e) { VO.stream = null; toast('Sin permiso de micrófono: entras solo a escuchar 🎧', 3500); }
  VO.on = true; VO.muted = false;
  if (VO.stream) VO.meter = makeMeter(VO.stream);
  meterCtx();
  await api('voice', { on: true, mic: !!VO.stream });
  if (VO.stream) toast('🎙️ Estás en el chat de voz. Toca el micrófono para silenciarte');
  updateVoiceBtn(); voiceSync();
}
function voiceLeave(silent) {
  if (!VO.on) return;
  VO.on = false;
  for (const id of [...VO.peers.keys()]) closePeer(id);
  if (VO.stream) VO.stream.getTracks().forEach(t => t.stop());
  VO.stream = null; VO.meter = null;
  if (!silent) api('voice', { on: false });
  updateVoiceBtn();
}
function updateVoiceBtn() {
  const b = $('#voiceBtn');
  b.classList.toggle('von', VO.on && !!VO.stream && !VO.muted);
  b.classList.toggle('vmute', VO.on && (VO.muted || !VO.stream));
}
function voiceSync() {
  if (!S || !VO.on) return;
  const others = S.seats.filter(p => p && p.voice && p.id !== S.me && !p.left);
  const ids = new Set(others.map(p => p.id));
  for (const id of [...VO.peers.keys()]) if (!ids.has(id)) closePeer(id);
  for (const p of others) if (!VO.peers.has(p.id) && S.me < p.id) makePeer(p.id, true);
}
function makePeer(id, initiator) {
  const pc = new RTCPeerConnection({ iceServers: CFG.ice });
  const peer = { pc, audio: null, meter: null, t0: Date.now() };
  VO.peers.set(id, peer);
  if (VO.stream) VO.stream.getTracks().forEach(t => pc.addTrack(t, VO.stream));
  else pc.addTransceiver('audio', { direction: 'recvonly' });
  pc.onicecandidate = e => { if (e.candidate) api('signal', { to: id, data: { ice: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate } }, true); };
  pc.ontrack = e => {
    const st = e.streams[0] || new MediaStream([e.track]);
    if (!peer.audio) { peer.audio = document.createElement('audio'); peer.audio.autoplay = true; peer.audio.playsInline = true; $('#voiceAudio').appendChild(peer.audio); }
    peer.audio.srcObject = st; peer.audio.play().catch(() => toast('Toca la pantalla para escuchar el chat de voz 🔊'));
    peer.meter = makeMeter(st);
  };
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'failed') { closePeer(id); if (initiator) setTimeout(voiceSync, 2500); }
  };
  if (initiator) pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => api('signal', { to: id, data: { sdp: pc.localDescription.toJSON ? pc.localDescription.toJSON() : pc.localDescription } }, true)).catch(() => {});
  return peer;
}
function closePeer(id) {
  const p = VO.peers.get(id); if (!p) return;
  try { p.pc.close(); } catch (e) {}
  if (p.audio) p.audio.remove();
  VO.peers.delete(id); talking.delete(id); delete VO.pend[id];
}
async function onSignal(from, data) {
  if (data.bye) { closePeer(from); return; }
  if (!VO.on) return;
  let peer = VO.peers.get(from);
  if (data.sdp) {
    if (data.sdp.type === 'offer') {
      if (peer) closePeer(from);
      peer = makePeer(from, false);
      await peer.pc.setRemoteDescription(data.sdp);
      const ans = await peer.pc.createAnswer();
      await peer.pc.setLocalDescription(ans);
      api('signal', { to: from, data: { sdp: peer.pc.localDescription.toJSON ? peer.pc.localDescription.toJSON() : peer.pc.localDescription } }, true);
    } else if (peer) await peer.pc.setRemoteDescription(data.sdp);
    for (const c of VO.pend[from] || []) await peer.pc.addIceCandidate(c).catch(() => {});
    delete VO.pend[from];
  } else if (data.ice) {
    if (peer && peer.pc.remoteDescription) await peer.pc.addIceCandidate(data.ice).catch(() => {});
    else (VO.pend[from] = VO.pend[from] || []).push(data.ice);
  }
}
function voiceMeters() {
  if (!S || !VO.on) { if (talking.size) { talking.clear(); $$('.seat.talk').forEach(e => e.classList.remove('talk')); } return; }
  const upd = (id, lv) => { const on = lv > .045; if (on !== talking.has(id)) { on ? talking.add(id) : talking.delete(id); const el = document.querySelector(`.seat[data-id="${id}"]`); if (el) el.classList.toggle('talk', on); } };
  upd(S.me, VO.stream && !VO.muted ? level01(VO.meter) : 0);
  for (const [id, p] of VO.peers) upd(id, level01(p.meter));
}

/* ───────── Menú ───────── */
function openMenu() {
  const m = me(), isHost = S.hostId === S.me, items = [];
  items.push([ICON.deck, `Baraja: ${DECKS[curDeck()].name} ${DECKS[curDeck()].emoji}`, () => show('#deckModal')]);
  items.push([ICON.felt, `Mesa: ${THEMES[themeOk(theme) ? theme : 'verde'].n}`, () => show('#themeModal')]);
  items.push([ICON.photo, 'Mi perfil y foto', openProfile]);
  items.push([ICON.sound, 'Efectos de sonido: ' + (soundOn ? 'sí' : 'no'), () => { soundOn = !soundOn; localStorage.setItem('ap_sound', soundOn ? '1' : '0'); }]);
  items.push([ICON.rules, '¿Qué mano gana?', () => show('#rules')]);
  if (VO.on) items.push([ICON.mic, 'Salir del chat de voz', () => { voiceLeave(); toast('Saliste del chat de voz'); }]);
  items.push('-');
  if (m && S.phase !== 'lobby') items.push(m.sitOut ? [ICON.play, 'Volver a jugar', () => api('back')] : [ICON.pause, 'Descansar (no me repartan)', () => api('sitout')]);
  if (m && m.chips === 0 && !S.tourney) items.push([ICON.coin, 'Recomprar fichas', rebuy]);
  if (isHost && S.phase !== 'lobby') {
    items.push([ICON.bot, 'Agregar un bot', () => api('addbot')]);
    S.seats.filter(p => p && p.bot).forEach(p => items.push([ICON.x, `Quitar a ${p.name} (bot)`, () => api('kick', { id: p.id })]));
  }
  if (!S.tourney || !S.started) items.push([ICON.share, 'Invitar a mis amigos', () => openFriends(true)]);
  if (!S.isPublic) items.push([ICON.share, 'Mandar link de la mesa', invite]);
  items.push('-');
  items.push([ICON.exit, 'Salir de la mesa', leave]);
  const menu = $('#menu');
  menu.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : `<button data-i="${i}">${it[0]}<span>${esc(it[1])}</span></button>`).join('');
  menu.onclick = e => { const b = e.target.closest('button'); if (!b) return; hide('#menu'); items[+b.dataset.i][2](); };
  show('#menu');
}
async function leave() {
  const m = me();
  const T = S && S.tourney, started = S && S.started, alive = T && started && !T.finished && m && !m.out;
  if (alive) { if (!confirm('El torneo sigue: si te sales, tus fichas se quedan en la mesa y se irán gastando en ciegas. Puedes volver mientras no te eliminen. ¿Salir?')) return; }
  else if (m && m.inHand && !m.folded && BETTING.includes(S.phase) && !confirm('Estás jugando una mano: si te sales, la pierdes. ¿Salir?')) return;
  const j = await api('leave');
  leaveGame(); if (!j.me) await api('me', {}, true);
  showHome();
  if (!T) toast('Tus fichas regresaron a tu cuenta 💰');
  else if (!started) toast('Cancelaste tu inscripción: te devolvimos las fichas 💰');
  else if (alive) toast('Sigues en el torneo: toca "Volver a tu mesa" para regresar', 4000);
}

/* ───────── Invitar ───────── */
const linkURL = () => `${location.origin}/?sala=${S.code}`;
const inviteText = () => `🃏 ¡Vente a jugar póker conmigo en ALEPOKER! Mesa ${S.code}\n${linkURL()}`;
async function copyLink() { try { await navigator.clipboard.writeText(inviteText()); toast('¡Link copiado! Pégalo en WhatsApp'); } catch (e) { prompt('Copia este link:', linkURL()); } }
function whatsapp() { open('https://wa.me/?text=' + encodeURIComponent(inviteText()), '_blank'); }
async function invite() { if (navigator.share) { try { await navigator.share({ title: 'ALEPOKER', text: `🃏 ¡Vente a jugar póker conmigo! Mesa ${S.code}`, url: linkURL() }); return; } catch (e) { if (e.name === 'AbortError') return; } } copyLink(); }

/* ───────── Tabla de manos ───────── */
function initRanks() {
  const C = (r, s) => ({ r, s });
  const R = [
    ['Escalera real', [C(14, 'h'), C(13, 'h'), C(12, 'h'), C(11, 'h'), C(10, 'h')]],
    ['Escalera de color', [C(9, 's'), C(8, 's'), C(7, 's'), C(6, 's'), C(5, 's')]],
    ['Póker (4 iguales)', [C(8, 's'), C(8, 'h'), C(8, 'd'), C(8, 'c'), C(3, 's')]],
    ['Full (3 + 2)', [C(13, 's'), C(13, 'h'), C(13, 'd'), C(4, 'c'), C(4, 's')]],
    ['Color (mismo palo)', [C(14, 'd'), C(10, 'd'), C(8, 'd'), C(5, 'd'), C(2, 'd')]],
    ['Escalera (seguidas)', [C(10, 's'), C(9, 'h'), C(8, 'd'), C(7, 'c'), C(6, 's')]],
    ['Tercia', [C(7, 's'), C(7, 'h'), C(7, 'd'), C(13, 'c'), C(2, 's')]],
    ['Doble par', [C(12, 's'), C(12, 'h'), C(5, 'd'), C(5, 'c'), C(9, 's')]],
    ['Par', [C(14, 's'), C(14, 'h'), C(9, 'd'), C(6, 'c'), C(3, 's')]],
    ['Carta alta', [C(14, 'c'), C(11, 'h'), C(8, 'd'), C(5, 'c'), C(2, 's')]],
  ];
  $('#ranks').innerHTML = R.map(([t, cs], i) => `<div class="rk"><span class="n">${i + 1}</span><span class="t">${t}</span><span class="cs">${cs.map(c => card(c, '', true)).join('')}</span></div>`).join('');
}

/* ───────── Bucle: temporizador, música y voz ───────── */
let lastSlow = 0;
function loop(t) {
  if (S && S.turn >= 0 && BETTING.includes(S.phase)) {
    const rem = Math.max(0, S.turnDeadline - now()), f = rem / (S.turnMs || 30000);
    const seat = document.querySelector('.seat.turn');
    if (seat) { const c = seat.querySelector('.ring .fg'); if (c) c.style.strokeDashoffset = (2 * Math.PI * 30 * (1 - f)).toFixed(1); seat.classList.toggle('low', rem < 8000); }
    const bar = $('#myTimer'); if (bar) { bar.style.transform = `scaleX(${f})`; bar.style.background = rem < 8000 ? 'var(--red)' : ''; }
  }
  if (t - lastSlow > 120) {
    lastSlow = t;
    voiceMeters();
    if (musicOpen && S && S.music.cur) { const pr = $('#mProg'); if (pr) pr.style.width = Math.min(100, Math.max(0, (now() - S.music.cur.start) / 1000 / S.music.cur.dur * 100)) + '%'; }
  }
  requestAnimationFrame(loop);
}
setInterval(() => { if (S) syncMusic(); }, 5000);

/* ───────── Instalar como app ───────── */
let installEvt = null;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!standalone) show('#installBtn'); });
addEventListener('appinstalled', () => { hide('#installBtn'); installEvt = null; toast('¡Listo! ALEPOKER ya está en tu pantalla de inicio 🃏', 3500); });
if (isIOS && !standalone) show('#installBtn');
$('#installBtn').onclick = async () => {
  if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice; if (r.outcome === 'accepted') hide('#installBtn'); installEvt = null; }
  else if (isIOS) show('#iosHelp');
  else toast('Abre el menú ⋮ de tu navegador y elige "Instalar app"', 4500);
};

/* ───────── Actualización automática ─────────
   Si se publicó una versión nueva, la app se recarga sola (nunca a media mano). */
const BUILD = (document.querySelector('meta[name=build]') || {}).content || '';
async function checkUpdate() {
  if (!BUILD || BUILD === '__BUILD__') return;
  const r = await fetch('/version', { cache: 'no-store' }).then(x => x.json()).catch(() => null);
  if (!r || !r.v || r.v === BUILD) return;
  const m = S && me();
  if (m && m.inHand && !m.folded && BETTING.includes(S.phase)) return; // espera a que termine la mano
  if (sessionStorage.getItem('ap_upd') === r.v) return; // ya lo intentamos con esta versión
  sessionStorage.setItem('ap_upd', r.v);
  if ('serviceWorker' in navigator) try { const g = await navigator.serviceWorker.getRegistration(); if (g) await g.update(); } catch (e) {}
  location.reload();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
setInterval(checkUpdate, 3 * 60e3);
setTimeout(checkUpdate, 4000);

/* ───────── Arranque ───────── */
initAuth(); initRanks(); renderDeckUI();
$$('[data-close]').forEach(b => b.onclick = () => hide(b.dataset.close));
$('#tiers').onclick = e => { const b = e.target.closest('[data-tier]'); if (b) playTier(b.dataset.tier); };
$('#createBtn').onclick = createPrivate;
$('#joinBtn').onclick = () => joinCode($('#codeIn').value.trim().toUpperCase());
$('#codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('#joinBtn').click(); });
$('#deckBtnHome').onclick = () => { renderDeckUI(); show('#deckModal'); };
$('#themeBtnHome').onclick = () => { renderDeckUI(); show('#themeModal'); };
$('#deckGrid').onclick = e => { const b = e.target.closest('[data-deck]'); if (b) setDeck(b.dataset.deck); };
$('#themeGrid').onclick = e => { const b = e.target.closest('[data-theme]'); if (b) setTheme(b.dataset.theme); };
$('#profBtn').onclick = openProfile;
$('#rankBtn').onclick = () => openRanking();
$('#friendsBtn').onclick = () => openFriends(false);
$('#tours').onclick = e => { const b = e.target.closest('[data-tour]'); if (b) openTour(b.dataset.tour); };
$('#gameSeg').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; GAME = b.dataset.g; localStorage.setItem('ap_game', GAME); renderTiers(); };
// Relojes del torneo (cuenta regresiva y subida de ciegas)
setInterval(() => {
  if (S && S.tourney) { $('#tMeta').textContent = metaText(); const c = $('#tourCount'); if (c) c.textContent = mmss(S.tourney.startsAt - now()); }
}, 1000);
$('#phFileProf').onchange = async e => {
  try { const ph = await readPhoto(e.target.files[0]); const j = await api('profile', { photo: ph }); if (!j.error) { toast('¡Foto actualizada! 📸'); renderHome(); if (!$('#profModal').classList.contains('hidden')) openProfile(); } }
  catch (err) { toast(err.message); }
  e.target.value = '';
};
$('#backBtnTop').onclick = leave;
$('#chatBtn').onclick = () => openDrawer(!drawerOpen);
$('#drawerClose').onclick = () => openDrawer(false);
$('#musicBtn').onclick = () => openMusic(!musicOpen);
$('#musicClose').onclick = () => openMusic(false);
$('#voiceBtn').onclick = voiceBtn;
$('#mMute').onclick = () => { musicMuted = !musicMuted; localStorage.setItem('ap_music', musicMuted ? '0' : '1'); applyVol(); if (!musicMuted && needTap) tapToPlay(); renderMusic(); };
$('#mVol').oninput = e => { vol = +e.target.value; localStorage.setItem('ap_vol', vol); applyVol(); };
$('#mSearchForm').onsubmit = e => { e.preventDefault(); const q = $('#mSearch').value.trim(); if (q) { $('#mSearch').blur(); musicSearch(q); } };
$('#menuBtn').onclick = e => { e.stopPropagation(); $('#menu').classList.contains('hidden') ? openMenu() : hide('#menu'); };
document.addEventListener('click', e => { if (!e.target.closest('#menu') && !e.target.closest('#menuBtn')) hide('#menu'); });
$('#seats').onclick = e => { const s = e.target.closest('.seat'); if (s) openPlayer(s.dataset.id); };
$$('.tabs [data-tab]').forEach(b => b.onclick = () => { drawerTab = b.dataset.tab; $$('.tabs [data-tab]').forEach(x => x.classList.toggle('on', x === b)); renderDrawer(); });
$('#quickemo').innerHTML = ['😂', '🔥', '😱', '👏', '🤑', '😡', '🙏', '😎', '🤡', 'GG'].map(e => `<button>${e}</button>`).join('');
$('#quickemo').onclick = e => { const b = e.target.closest('button'); if (b) api('chat', { text: b.textContent }); };
$('#chatForm').onsubmit = e => { e.preventDefault(); const t = $('#chatIn').value.trim(); if (!t) return; api('chat', { text: t }); $('#chatIn').value = ''; };
addEventListener('resize', () => render());
document.addEventListener('pointerdown', () => { if (VO.on) { meterCtx(); for (const p of VO.peers.values()) if (p.audio && p.audio.paused) p.audio.play().catch(() => {}); } });
if (AUTH) boot(); else { show('#auth'); const q = new URLSearchParams(location.search).get('sala'); if (q) toast('Entra o crea tu cuenta para unirte a la mesa ' + esc(q.toUpperCase()), 4000); }
requestAnimationFrame(loop);
