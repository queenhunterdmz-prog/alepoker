'use strict';
// ALEPOKER · cliente
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const show = s => $(s).classList.remove('hidden'), hide = s => $(s).classList.add('hidden');
const AVATARS = ['😎','🤠','🦊','🐯','🐼','👑','🎩','🦁','🐸','🐙','🦉','🐺','🦄','🐻','👻','🤖','😈','🐵'];
const COLORS = ['#d9473b','#2f7fd8','#22a861','#d99a1f','#8e55c9','#e06a1f','#18a99a','#d9437f'];
const BETTING = ['preflop','flop','turn','river'];
const DECKS = window.ALE_DECKS;
const fmt = n => Number(n || 0).toLocaleString('es-MX');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SPADE = '<svg viewBox="0 0 100 100"><path fill="#241500" d="M50 5C40 24 8 38 8 60c0 13 10 22 22 22 7 0 13-3 17-8-1 10-5 16-13 22h32c-8-6-12-12-13-22 4 5 10 8 17 8 12 0 22-9 22-22C92 38 60 24 50 5z"/></svg>';
const ICON = {
  deck: '<svg class="i" viewBox="0 0 24 24"><rect x="3" y="5" width="12" height="16" rx="2"/><path d="M9 3h10a2 2 0 0 1 2 2v14"/></svg>',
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
};

let S = null, code = null, token = null, offset = 0, lastEvN = 0, raiseOpen = false, raiseVal = 0, pre = null, preHand = 0;
let seen = new Set(), soundOn = localStorage.getItem('ap_sound') !== '0';
let avatar = localStorage.getItem('ap_avatar') || '😎', photo = localStorage.getItem('ap_photo') || '';
let deck = DECKS[localStorage.getItem('ap_deck')] ? localStorage.getItem('ap_deck') : 'clasica';
let drawerTab = 'chat', drawerOpen = false, lastChatSeen = 0, bubbleTimer = null, prevTurnKey = '';

const card = (c, cls = '', mini = false) => cardHTML(c, { deck, cls, mini });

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
  turn() { tone(880, .14, 'sine', .16); tone(1320, .22, 'sine', .14, .12); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .35, 'triangle', .12, i * .11)); for (let i = 0; i < 10; i++) noise(.03, .12, .4 + i * .035, 6500, 2); },
  chat() { tone(1200, .06, 'sine', .07); tone(1600, .06, 'sine', .05, .06); },
};

/* ───────── Utilidades ───────── */
function toast(t, ms = 2300) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), ms); }
async function api(cmd, data = {}) {
  try {
    const r = await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cmd, code, token, ...data }) });
    const j = await r.json(); if (j.error) toast(j.error); return j;
  } catch (e) { toast('Sin conexión con la mesa'); return { error: 'net' }; }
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
const photoURL = p => `/photo/${S ? S.code : code}/${p.id}?v=${p.photo}`;
function avatarInner(p) { return p.photo ? `<img src="${photoURL(p)}" alt="">` : `<span>${p.avatar}</span>`; }

/* ───────── Foto del jugador ───────── */
function readPhoto(file) {
  return new Promise((res, rej) => {
    if (!file || !file.type.startsWith('image/')) return rej(new Error('Eso no es una imagen'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const cv = document.createElement('canvas'); cv.width = cv.height = 192;
      const g = cv.getContext('2d');
      g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 192, 192);
      URL.revokeObjectURL(url);
      res(cv.toDataURL('image/jpeg', 0.84));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No pude abrir esa foto')); };
    img.src = url;
  });
}
function renderProfile() {
  $('#phPrev').innerHTML = photo ? `<img src="${photo}" alt="">` : `<span class="emo">${avatar}</span>`;
  $('#phUp').style.borderStyle = photo ? 'solid' : 'dashed';
  $('#phRemove').classList.toggle('hidden', !photo);
  $$('#avatars button').forEach(b => b.classList.toggle('on', !photo && b.dataset.a === avatar));
}

/* ───────── Barajas ───────── */
const PREV = [{ r: 13, s: 'h' }, { r: 14, s: 's' }, { r: 12, s: 'd' }];
function renderDeckUI() {
  $('#deckNameHome').textContent = `Baraja: ${DECKS[deck].name} ${DECKS[deck].emoji}`;
  $('#deckPrevHome').innerHTML = [null, ...PREV.slice(0, 2)].map(c => card(c)).join('');
  $('#deckGrid').innerHTML = Object.entries(DECKS).map(([id, d]) => `<button class="dk ${id === deck ? 'on' : ''}" data-deck="${id}"><div class="tri">${cardHTML(null, { deck: id })}${cardHTML(PREV[0], { deck: id })}${cardHTML(PREV[1], { deck: id })}</div><b>${d.emoji} ${d.name}</b></button>`).join('');
  $('#fan').innerHTML = [{ r: 14, s: 's' }, { r: 13, s: 'h' }, { r: 12, s: 'c' }, { r: 11, s: 'd' }, { r: 10, s: 's' }].map((c, i) => `<div class="fanc" style="transform:rotate(${(i - 2) * 11}deg) translateY(${Math.abs(i - 2) * 5}px)">${card(c)}</div>`).join('');
  initRanks();
}
function setDeck(id) { deck = id; localStorage.setItem('ap_deck', id); renderDeckUI(); if (S) render(); }

/* ───────── Portada ───────── */
function initHome() {
  $('#heroMark').innerHTML = SPADE; $('#topMark').innerHTML = SPADE;
  $('#avatars').innerHTML = AVATARS.map(a => `<button data-a="${a}">${a}</button>`).join('');
  $('#avatars').onclick = e => { const b = e.target.closest('button'); if (!b) return; avatar = b.dataset.a; photo = ''; localStorage.setItem('ap_avatar', avatar); localStorage.removeItem('ap_photo'); renderProfile(); };
  $('#emoToggle').onclick = () => $('#avatars').classList.toggle('hidden');
  $('#phFile').onchange = async e => { try { photo = await readPhoto(e.target.files[0]); localStorage.setItem('ap_photo', photo); renderProfile(); toast('¡Foto lista! 📸'); } catch (err) { toast(err.message); } e.target.value = ''; };
  $('#phRemove').onclick = () => { photo = ''; localStorage.removeItem('ap_photo'); renderProfile(); };
  $('#name').value = localStorage.getItem('ap_name') || '';
  const q = new URLSearchParams(location.search).get('sala'); if (q) $('#codeIn').value = q.toUpperCase();
  const last = JSON.parse(localStorage.getItem('ap_last') || 'null');
  if (last && last.code) { show('#resumeBtn'); $('#resumeBtn').textContent = `↩ Volver a mi mesa ${last.code}`; $('#resumeBtn').onclick = () => enter('join', { code: last.code, token: last.token }); }
  $('#createBtn').onclick = () => enter('create', {});
  $('#joinBtn').onclick = () => { const c = $('#codeIn').value.trim().toUpperCase(); if (c.length < 4) return toast('Escribe el código de 4 letras'); enter('join', { code: c }); };
  $('#codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('#joinBtn').click(); });
  $('#deckBtnHome').onclick = () => show('#deckModal');
  $('#deckGrid').onclick = e => { const b = e.target.closest('[data-deck]'); if (b) setDeck(b.dataset.deck); };
  $$('[data-close]').forEach(b => b.onclick = () => hide(b.dataset.close));
  renderProfile(); renderDeckUI();
}
async function enter(cmd, extra) {
  const name = $('#name').value.trim(); if (!name) { $('#name').focus(); return toast('Primero escribe tu nombre'); }
  localStorage.setItem('ap_name', name); ac();
  code = extra.code || null; token = extra.token || null;
  const j = await api(cmd, { name, avatar, photo, ...extra });
  if (j.error) { if (extra.token) { localStorage.removeItem('ap_last'); hide('#resumeBtn'); } return; }
  code = j.code; token = j.token; saveSession();
  history.replaceState(null, '', '?sala=' + code);
  connect();
}
function saveSession() { const s = JSON.stringify({ code, token }); sessionStorage.setItem('ap_sess', s); localStorage.setItem('ap_last', s); }
function leaveToHome(msg) {
  pollGen++; sessionStorage.removeItem('ap_sess'); localStorage.removeItem('ap_last');
  S = null; code = token = null; hide('#game'); hide('#lobby'); show('#home'); hide('#resumeBtn');
  history.replaceState(null, '', location.pathname); if (msg) toast(msg, 3000);
}

/* ───────── Conexión (long-polling) ───────── */
let pollGen = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function connect() {
  hide('#home'); show('#game');
  const gen = ++pollGen; let v = 0;
  (async () => {
    while (gen === pollGen) {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 40000);
      try {
        const r = await fetch(`/poll?code=${encodeURIComponent(code)}&token=${encodeURIComponent(token)}&v=${v}`, { cache: 'no-store', signal: ctl.signal });
        const st = await r.json(); clearTimeout(to);
        if (gen !== pollGen) return;
        $('#conn').classList.remove('off');
        if (st.gone) return leaveToHome(st.reason === 'kicked' ? 'Ya no estás en esa mesa' : 'Esa mesa ya terminó');
        v = st.v; onState(st);
      } catch (e) { clearTimeout(to); if (gen !== pollGen) return; $('#conn').classList.add('off'); await sleep(1500); }
    }
  })();
}
const me = () => S && S.seats[S.mySeat];
const isMyTurn = () => S && BETTING.includes(S.phase) && S.turn === S.mySeat;
const now = () => Date.now() + offset;

function onState(st) {
  offset = st.now - Date.now();
  const first = !S, old = S; S = st;
  if (old && old.handNo !== st.handNo) { seen = new Set(); raiseOpen = false; }
  if (first) { seen = new Set(); lastEvN = st.evs.length ? st.evs[st.evs.length - 1].n : 0; lastChatSeen = st.chat.length ? st.chat[st.chat.length - 1].n : 0; }
  for (const ev of st.evs) if (ev.n > lastEvN) { lastEvN = ev.n; if (!first && SFX[ev.kind]) SFX[ev.kind](); }
  if (pre && preHand !== st.handNo) pre = null;
  const myTurn = isMyTurn(), key = `${st.handNo}-${st.phase}-${st.turn}-${st.currentBet}`;
  if (myTurn && key !== prevTurnKey) {
    if (pre && runPre()) { prevTurnKey = key; return render(); }
    if (!first) { SFX.turn(); if (navigator.vibrate) navigator.vibrate([60, 40, 60]); const y = $('#yourturn'); y.classList.remove('on'); void y.offsetWidth; y.classList.add('on'); }
  }
  if (!myTurn) raiseOpen = false;
  prevTurnKey = myTurn ? key : '';
  const lastChat = st.chat[st.chat.length - 1];
  if (lastChat && old && lastChat.n > lastChatSeen && lastChat.id !== st.me && !drawerOpen) SFX.chat();
  render();
}
// Acciones anticipadas (cuando no es tu turno)
function runPre() {
  const m = me(), toCall = S.currentBet - m.bet, p = pre; pre = null;
  if (p === 'cf') { api('act', { type: toCall > 0 ? 'fold' : 'check' }); return true; }
  if (p === 'c') { if (toCall === 0) { api('act', { type: 'check' }); return true; } return false; }
  if (p === 'call') { api('act', { type: toCall > 0 ? 'call' : 'check' }); return true; }
  return false;
}

/* ───────── Render ───────── */
function render() {
  if (!S) return;
  const portrait = innerHeight > innerWidth * 1.05;
  document.body.classList.toggle('portrait', portrait);
  const vmin = Math.min(innerWidth, innerHeight);
  const wrap = $('#tablewrap'); const W = wrap.clientWidth, H = wrap.clientHeight;
  wrap.style.setProperty('--bw', Math.max(36, Math.min(portrait ? W * .128 : H * .13, 74)) + 'px');
  wrap.style.setProperty('--mw', Math.max(22, Math.min(vmin * .058, 34)) + 'px');
  $('#mine').style.setProperty('--myw', Math.max(62, Math.min(vmin * .18, 96)) + 'px');
  $('#tCode').textContent = 'Mesa ' + S.code;
  $('#tMeta').textContent = `Ciegas ${fmt(S.settings.sb)}/${fmt(S.settings.bb)}${S.handNo ? ' · Mano #' + S.handNo : ''}`;
  renderLobby(); renderSeats(portrait); renderCenter(); renderMine(); renderDrawer();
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
function renderSeats(portrait) {
  let html = '';
  const sd = S.showdown, t = now(), recent = {};
  for (const m of S.chat) if (t - m.ts < 5000) recent[m.id] = m;
  const order = []; for (let i = 0; i < 8; i++) { const s = (S.mySeat + i) % 8; if (S.seats[s]) order.push(s); }
  const N = order.length;
  const C = 2 * Math.PI * 30;
  for (let k = 0; k < N; k++) {
    const s = order[k], p = S.seats[s];
    const { x, y, th } = seatPos(k, portrait, N);
    const isMe = p.id === S.me, winner = sd && sd.wonBy && sd.wonBy[p.id] && S.phase === 'showdown';
    const cls = ['seat', isMe && 'me', S.turn === s && BETTING.includes(S.phase) && 'turn', p.folded && 'folded', (!p.online || p.sitOut) && 'away', winner && 'winner', Array.isArray(p.cards) && !isMe && 'reveal'].filter(Boolean).join(' ');
    let holes = '';
    if (!isMe && p.cards) {
      if (Array.isArray(p.cards)) holes = p.cards.map((c, i) => card(c, cardCls(`${S.handNo}-r${s}-${i}`, c, 'flip'), true)).join('');
      else holes = Array.from({ length: p.cards }, (_, i) => card(null, cardCls(`${S.handNo}-h${s}-${i}`))).join('');
    }
    let pill = pillFor(p);
    if (!pill && p.sitOut && !p.inHand) pill = '<div class="pill">Descansando</div>';
    else if (!pill && !p.inHand && S.started && BETTING.includes(S.phase) && p.chips > 0) pill = '<div class="pill">Siguiente mano</div>';
    const chat = recent[p.id];
    const bubble = chat ? `<div class="bubble ${/^(\p{Extended_Pictographic}|\uFE0F|\u200D|\s){1,6}$/u.test(chat.text) ? 'emoji' : ''}">${esc(chat.text)}</div>` : '';
    html += `<div class="${cls}" style="left:${x}%;top:${y}%">${bubble}
      <div class="holes">${holes}</div>
      <div class="av" style="--c:${COLORS[s]}"><svg class="ring" viewBox="0 0 68 68"><circle class="bgc" cx="34" cy="34" r="30"/><circle class="fg" cx="34" cy="34" r="30" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="0"/></svg>
        <div class="pic">${avatarInner(p)}</div>${p.bot ? '<i class="tagbot">BOT</i>' : ''}${!p.online ? '<i class="offl">📵</i>' : ''}</div>
      <div class="plate"><span class="n">${esc(p.name)}${p.id === S.hostId ? ' 👑' : ''}</span><span class="s num"><i class="chip y"></i>${p.allIn && p.chips === 0 ? 'ALL-IN' : fmt(p.chips)}</span></div>
      ${pill}</div>`;
    if (p.bet > 0) { const cy = portrait ? 44 : 46, bx = x + (50 - x) * .5, by = y + (cy - y) * .5; html += `<div class="bet num" style="left:${bx}%;top:${by}%">${chipStack(p.bet)}${fmt(p.bet)}</div>`; }
    if (S.dealer === s && S.handNo) { const a = th + (k === 0 ? .55 : .35); const dx = x + (50 - x) * .3 + Math.cos(a) * 5, dy = y + ((portrait ? 44 : 46) - y) * .3 + Math.sin(a) * 4; html += `<div class="dbtn" style="left:${dx}%;top:${dy}%">D</div>`; }
  }
  $('#seats').innerHTML = html;
  clearTimeout(bubbleTimer);
  if (Object.keys(recent).length) bubbleTimer = setTimeout(render, 1200);
}
function renderCenter() {
  const p = $('#pot');
  if (S.pot > 0) { p.classList.remove('hidden'); p.innerHTML = `<i class="chip"></i><small>BOTE</small><span class="num">${fmt(S.pot)}</span>`; } else p.classList.add('hidden');
  let b = '';
  for (let i = 0; i < 5; i++) { const c = S.board[i]; b += c ? card(c, cardCls(`${S.handNo}-b${i}`, c)) : '<div class="slot"></div>'; }
  $('#board').innerHTML = b;
  let ban = '';
  if (S.phase === 'showdown' && S.showdown) {
    for (const r of S.showdown.results) {
      const names = r.winners.map(id => { const q = S.seats.find(x => x && x.id === id); return q ? esc(q.name) : '?'; }).join(' y ');
      ban += r.hand ? `<div><span class="w">🏆 ${names} ${r.winners.length > 1 ? 'reparten' : 'gana'} <span class="num">${fmt(r.amount)}</span>${r.side ? ' · bote extra' : ''}</span><span class="h">${esc(r.hand)}</span></div>` : `<span class="w">🏆 ${names} se lleva <span class="num">${fmt(r.amount)}</span></span>`;
    }
  } else if (S.phase === 'waiting') ban = '<span class="info">Esperando jugadores con fichas…</span>';
  else if (S.revealAll && BETTING.includes(S.phase)) ban = '<span class="w allin">ALL-IN · cartas boca arriba</span>';
  const bn = $('#banner'); if (bn._h !== ban) { bn._h = ban; bn.innerHTML = ban; }
}
function renderMine() {
  const m = me(); if (!m) return;
  const el = $('#mine');
  let cards = '';
  if (Array.isArray(m.cards)) cards = m.cards.map((c, i) => card(c, cardCls(`${S.handNo}-m${i}`, c) + (m.folded ? ' dim' : ''))).join('');
  const hn = m.folded ? 'Te retiraste' : (S.phase === 'showdown' && S.showdown && S.showdown.hands[m.id] ? S.showdown.hands[m.id].name : (S.myHand || ''));
  const top = `<div class="myrow"><div class="mycards">${cards}</div><div class="myinfo">${hn ? `<div class="hand">${esc(hn)}</div>` : ''}<div class="mystack">Tus fichas <b>${fmt(m.chips)}</b></div></div></div>`;
  let bottom = '';
  if (S.phase === 'lobby') bottom = '<div class="status">Esperando que empiece la partida…</div>';
  else if (isMyTurn()) {
    const toCall = S.currentBet - m.bet, maxT = m.bet + m.chips, minT = Math.min(S.currentBet + S.minRaise, maxT);
    const canRaise = S.canRaise && maxT > S.currentBet;
    if (raiseOpen && canRaise) {
      if (raiseVal < minT || raiseVal > maxT) raiseVal = minT;
      bottom = `<div class="raisebox">
        <div class="rtop"><button id="rMinus">−</button><div class="rval"><small>${S.currentBet === 0 ? 'APOSTAR' : 'SUBIR A'}</small><span class="num" id="rVal">${fmt(raiseVal)}</span></div><button id="rPlus">+</button></div>
        <input type="range" id="rRange" min="${minT}" max="${maxT}" step="${S.settings.sb}" value="${raiseVal}">
        <div class="quick"><button data-q="min">Mín</button><button data-q=".5">½ Bote</button><button data-q=".75">¾ Bote</button><button data-q="1">Bote</button><button data-q="all">All-in</button></div>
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
    if (m.chips === 0 && !(m.inHand && !m.folded && BETTING.includes(S.phase))) msg = `Te quedaste sin fichas <button class="btn gold" id="rebuyBtn">Recomprar ${fmt(S.settings.startChips)}</button>`;
    else if (m.sitOut) msg = `Estás descansando ☕ <button class="btn gold" id="backBtn">Volver a jugar</button>`;
    else if (S.phase === 'waiting') msg = `Esperando más jugadores… <button class="btn dark" id="invite2">Invitar amigos</button>`;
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
  on('aRaise', () => { const m = me(); raiseOpen = true; raiseVal = Math.min(S.currentBet + S.minRaise, m.bet + m.chips); renderMine(); });
  on('rCancel', () => { raiseOpen = false; renderMine(); });
  on('rGo', () => { raiseOpen = false; api('act', { type: 'raise', amount: raiseVal }); });
  on('rebuyBtn', () => api('rebuy')); on('backBtn', () => api('back')); on('invite2', invite);
  $$('[data-pre]').forEach(b => b.onclick = () => { pre = pre === b.dataset.pre ? null : b.dataset.pre; preHand = S.handNo; renderMine(); });
  const r = $('#rRange');
  if (r) {
    const m = me(), maxT = m.bet + m.chips, minT = +r.min, step = S.settings.sb;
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

function renderLobby() {
  if (S.phase !== 'lobby') { hide('#lobby'); return; }
  show('#lobby');
  const panel = $('#lobbyPanel');
  if (panel.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;
  const isHost = S.hostId === S.me, host = S.seats.find(p => p && p.id === S.hostId), n = S.seats.filter(Boolean).length;
  const list = S.seats.filter(Boolean).map(p => `<div class="prow"><span class="pa" style="background:${COLORS[p.seat]}">${avatarInner(p)}</span><span class="nm">${esc(p.name)}${p.id === S.me ? ' (tú)' : ''}</span>${p.id === S.hostId ? '<span class="tg">ANFITRIÓN</span>' : ''}${p.bot ? '<span class="tg">BOT</span>' : ''}${!p.online ? '<span class="tg">📵</span>' : ''}${isHost && p.id !== S.me ? `<button class="x" data-kick="${p.id}">✕</button>` : ''}</div>`).join('');
  panel.innerHTML = `
    <h2>Mesa privada</h2>
    <div class="sub">Comparte el código o el link con tus amigos</div>
    <div class="codebig">${S.code.split('').map(c => `<span>${c}</span>`).join('')}</div>
    <div class="two"><button class="btn dark" id="copyLink">🔗 Copiar link</button><button class="btn wa" id="waLink">WhatsApp</button></div>
    <span class="lbl" style="margin-top:18px">Jugadores · ${n}/8</span>
    <div class="plist">${list}</div>
    ${isHost ? `
      <div class="sets">
        <div><span class="lbl">Fichas iniciales</span><select id="sChips">${[500, 1000, 2000, 5000, 10000].map(v => `<option value="${v}" ${v === S.settings.startChips ? 'selected' : ''}>${fmt(v)}</option>`).join('')}</select></div>
        <div><span class="lbl">Ciegas</span><select id="sBlinds">${[[5, 10], [10, 20], [25, 50], [50, 100], [100, 200]].map(([a, b]) => `<option value="${a}" ${a === S.settings.sb ? 'selected' : ''}>${a} / ${b}</option>`).join('')}</select></div>
      </div>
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
  const sc = $('#sChips'), sb = $('#sBlinds');
  if (sc) sc.onchange = sb.onchange = () => { api('settings', { startChips: +sc.value, sb: +sb.value }); sc.blur(); sb.blur(); };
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
function openDrawer(o) { drawerOpen = o; $('#drawer').classList.toggle('open', o); if (o) { renderDrawer(); const b = $('#msgs'); b.scrollTop = b.scrollHeight; } }

/* ───────── Menú ───────── */
function openMenu() {
  const m = me(), isHost = S.hostId === S.me, items = [];
  items.push([ICON.deck, `Baraja: ${DECKS[deck].name} ${DECKS[deck].emoji}`, () => show('#deckModal')]);
  items.push([ICON.photo, m && m.photo ? 'Cambiar mi foto' : 'Poner mi foto', () => $('#phFileGame').click()]);
  items.push([ICON.sound, 'Sonido: ' + (soundOn ? 'activado' : 'apagado'), () => { soundOn = !soundOn; localStorage.setItem('ap_sound', soundOn ? '1' : '0'); }]);
  items.push([ICON.rules, '¿Qué mano gana?', () => show('#rules')]);
  items.push('-');
  if (m && S.phase !== 'lobby') items.push(m.sitOut ? [ICON.play, 'Volver a jugar', () => api('back')] : [ICON.pause, 'Descansar (no me repartan)', () => api('sitout')]);
  if (m && m.chips === 0) items.push([ICON.coin, 'Recomprar fichas', () => api('rebuy')]);
  if (isHost && S.phase !== 'lobby') {
    items.push([ICON.bot, 'Agregar un bot', () => api('addbot')]);
    S.seats.filter(p => p && p.bot).forEach(p => items.push([ICON.x, `Quitar a ${p.name} (bot)`, () => api('kick', { id: p.id })]));
  }
  items.push([ICON.share, 'Invitar amigos', invite]);
  items.push('-');
  items.push([ICON.exit, 'Salir de la mesa', leave]);
  const menu = $('#menu');
  menu.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : `<button data-i="${i}">${it[0]}<span>${esc(it[1])}</span></button>`).join('');
  menu.onclick = e => { const b = e.target.closest('button'); if (!b) return; hide('#menu'); items[+b.dataset.i][2](); };
  show('#menu');
}
async function leave() { if (!confirm('¿Seguro que quieres salir de la mesa? Perderás tus fichas.')) return; await api('leave'); leaveToHome('Saliste de la mesa'); }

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

/* ───────── Temporizador ───────── */
function loop() {
  if (S && S.turn >= 0 && BETTING.includes(S.phase)) {
    const rem = Math.max(0, S.turnDeadline - now()), f = rem / (S.turnMs || 30000);
    const seat = document.querySelector('.seat.turn');
    if (seat) { const c = seat.querySelector('.ring .fg'); if (c) c.style.strokeDashoffset = (2 * Math.PI * 30 * (1 - f)).toFixed(1); seat.classList.toggle('low', rem < 8000); }
    const bar = $('#myTimer'); if (bar) { bar.style.transform = `scaleX(${f})`; bar.style.background = rem < 8000 ? 'var(--red)' : ''; }
  }
  requestAnimationFrame(loop);
}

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

/* ───────── Arranque ───────── */
initHome();
$('#inviteBtn').onclick = invite;
$('#chatBtn').onclick = () => openDrawer(true);
$('#drawerClose').onclick = () => openDrawer(false);
$('#menuBtn').onclick = e => { e.stopPropagation(); $('#menu').classList.contains('hidden') ? openMenu() : hide('#menu'); };
document.addEventListener('click', e => { if (!e.target.closest('#menu') && !e.target.closest('#menuBtn')) hide('#menu'); });
$$('.tabs [data-tab]').forEach(b => b.onclick = () => { drawerTab = b.dataset.tab; $$('.tabs [data-tab]').forEach(x => x.classList.toggle('on', x === b)); renderDrawer(); });
$('#quickemo').innerHTML = ['😂', '🔥', '😱', '👏', '🤑', '😡', '🙏', '😎', '🤡', 'GG'].map(e => `<button>${e}</button>`).join('');
$('#quickemo').onclick = e => { const b = e.target.closest('button'); if (b) api('chat', { text: b.textContent }); };
$('#chatForm').onsubmit = e => { e.preventDefault(); const t = $('#chatIn').value.trim(); if (!t) return; api('chat', { text: t }); $('#chatIn').value = ''; };
$('#phFileGame').onchange = async e => {
  try { const ph = await readPhoto(e.target.files[0]); photo = ph; localStorage.setItem('ap_photo', ph); renderProfile(); const j = await api('photo', { photo: ph }); if (!j.error) toast('¡Foto actualizada! 📸'); }
  catch (err) { toast(err.message); }
  e.target.value = '';
};
addEventListener('resize', () => render());
const sess = JSON.parse(sessionStorage.getItem('ap_sess') || 'null');
if (sess && sess.code) { code = sess.code; token = sess.token; connect(); }
requestAnimationFrame(loop);
