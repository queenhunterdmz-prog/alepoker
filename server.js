'use strict';
// ALEPOKER · Póker Texas Hold'em multijugador en línea (sin dependencias)
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 3777;
const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_SEATS = 8;
const TURN_MS = 30000;
const AWAY_TURN_MS = 8000;
const SITOUT_TURN_MS = 1500;
const SPEED = Number(process.env.POKER_SPEED) || 1; // solo para pruebas
const T = ms => ms / SPEED;
const BOT_NAMES = ['Lupita', 'Don Chuy', 'Paco', 'Rosita', 'Memo', 'Toña', 'El Güero', 'Chela', 'Beto', 'Nacho'];
const AVATARS = ['😎', '🤠', '🦊', '🐯', '🐼', '👑', '🎩', '🦁', '🐸', '🐙', '🦉', '🐺', '🦄', '🐻', '👻', '🤖', '😈', '🐵'];
const BETTING = ['preflop', 'flop', 'turn', 'river'];

const rooms = new Map();

// ───────────────────────── Cartas y evaluación ─────────────────────────
function newDeck() {
  const d = [];
  for (const s of 'shdc') for (let r = 2; r <= 14; r++) d.push({ r, s });
  for (let i = d.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

function eval5(c) {
  const rs = c.map(x => x.r).sort((a, b) => b - a);
  const flush = c.every(x => x.s === c[0].s);
  const uniq = [...new Set(rs)];
  let straightHigh = 0;
  if (uniq.length === 5) {
    if (uniq[0] - uniq[4] === 4) straightHigh = uniq[0];
    else if (uniq[0] === 14 && uniq[1] === 5) straightHigh = 5;
  }
  const cnt = {};
  rs.forEach(r => (cnt[r] = (cnt[r] || 0) + 1));
  const groups = Object.entries(cnt).map(([r, n]) => [n, +r]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const gr = groups.map(g => g[1]);
  if (straightHigh && flush) return [8, straightHigh];
  if (groups[0][0] === 4) return [7, ...gr];
  if (groups[0][0] === 3 && groups[1][0] === 2) return [6, ...gr];
  if (flush) return [5, ...rs];
  if (straightHigh) return [4, straightHigh];
  if (groups[0][0] === 3) return [3, ...gr];
  if (groups[0][0] === 2 && groups[1][0] === 2) return [2, ...gr];
  if (groups[0][0] === 2) return [1, ...gr];
  return [0, ...rs];
}

function cmp(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] || 0) - (b[i] || 0);
    if (d) return d;
  }
  return 0;
}

function best(cards) {
  let bs = null, bc = null;
  const n = cards.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++)
    for (let d = c + 1; d < n; d++) for (let e = d + 1; e < n; e++) {
      const h = [cards[a], cards[b], cards[c], cards[d], cards[e]];
      const s = eval5(h);
      if (!bs || cmp(s, bs) > 0) { bs = s; bc = h; }
    }
  return { score: bs, cards: bc };
}

const RN = { 2: 'Doses', 3: 'Treses', 4: 'Cuatros', 5: 'Cincos', 6: 'Seises', 7: 'Sietes', 8: 'Ochos', 9: 'Nueves', 10: 'Dieces', 11: 'Jotas', 12: 'Reinas', 13: 'Reyes', 14: 'Ases' };
const R1 = { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10', 11: 'Jota', 12: 'Reina', 13: 'Rey', 14: 'As' };
function handName(s) {
  switch (s[0]) {
    case 8: return s[1] === 14 ? 'Escalera real' : `Escalera de color al ${R1[s[1]]}`;
    case 7: return `Póker de ${RN[s[1]]}`;
    case 6: return `Full de ${RN[s[1]]} con ${RN[s[2]]}`;
    case 5: return `Color al ${R1[s[1]]}`;
    case 4: return `Escalera al ${R1[s[1]]}`;
    case 3: return `Tercia de ${RN[s[1]]}`;
    case 2: return `Doble par: ${RN[s[1]]} y ${RN[s[2]]}`;
    case 1: return `Par de ${RN[s[1]]}`;
    default: return `Carta alta: ${R1[s[1]]}`;
  }
}

// ───────────────────────── Salas y jugadores ─────────────────────────
function makeCode() {
  const L = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  let c;
  do { c = Array.from({ length: 4 }, () => L[crypto.randomInt(L.length)]).join(''); } while (rooms.has(c));
  return c;
}

function createRoom() {
  const room = {
    code: makeCode(), seats: Array(MAX_SEATS).fill(null), hostId: null, phase: 'lobby', started: false,
    settings: { startChips: 1000, sb: 10, bb: 20 }, dealer: -1, sbSeat: -1, bbSeat: -1, deck: [], board: [],
    turn: -1, turnDeadline: 0, turnMs: TURN_MS, turnId: 0, currentBet: 0, minRaise: 0, handNo: 0,
    revealAll: false, showdown: null, log: [], chat: [], chatN: 0, clients: new Set(), pollers: new Set(), version: 1, timers: {},
    evs: [], evN: 0, lastActive: Date.now(),
  };
  rooms.set(room.code, room);
  return room;
}

const players = room => room.seats.filter(Boolean);
const cleanName = n => String(n || '').replace(/[<>&"'`]/g, '').trim().slice(0, 14);

// Foto del jugador: llega como data URL ya recortada y reducida por el celular
function decodePhoto(s) {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(s || ''));
  if (!m) return null;
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length < 100 || buf.length > 150000) return null;
  return { type: 'image/' + m[1], buf };
}

function makePlayer(room, { name, avatar, bot, photo }) {
  const seat = room.seats.findIndex(s => !s);
  if (seat < 0) return null;
  const ph = bot ? null : decodePhoto(photo);
  const p = {
    photo: ph, photoV: ph ? 1 : 0, actSeq: -1,
    id: crypto.randomBytes(5).toString('hex'), token: crypto.randomBytes(16).toString('hex'),
    name: cleanName(name) || 'Jugador', avatar: AVATARS.includes(avatar) ? avatar : '😎', bot: !!bot, seat,
    chips: room.settings.startChips, hole: [], folded: false, allIn: false, bet: 0, total: 0, acted: false,
    inHand: false, sitOut: false, left: false, conns: 0, polling: 0, lastSeen: Date.now(), lastAction: '', timeouts: 0, rebuys: 0,
  };
  room.seats[seat] = p;
  return p;
}

function nextSeat(room, from, pred) {
  for (let i = 1; i <= MAX_SEATS; i++) {
    const s = (((from + i) % MAX_SEATS) + MAX_SEATS) % MAX_SEATS;
    const p = room.seats[s];
    if (p && pred(p)) return s;
  }
  return -1;
}

function ensureHost(room) {
  const h = players(room).find(p => p.id === room.hostId && !p.left);
  if (!h) {
    const n = players(room).find(p => !p.bot && !p.left);
    room.hostId = n ? n.id : null;
  }
}

function addLog(room, t) { room.log.push(t); if (room.log.length > 60) room.log.shift(); }
function fx(room, kind, seat = -1) { room.evs.push({ n: ++room.evN, kind, seat }); if (room.evs.length > 8) room.evs.shift(); }
const potTotal = room => players(room).reduce((a, p) => a + p.total, 0);
const fmt = n => n.toLocaleString('es-MX');

function clearTurnTimers(room) {
  clearTimeout(room.timers.turn);
  clearTimeout(room.timers.bot);
  room.turnId++;
}
function clearAll(room) { clearTurnTimers(room); clearTimeout(room.timers.next); }

function pay(p, amt) { p.chips -= amt; p.bet += amt; p.total += amt; }

// ───────────────────────── Flujo de la mano ─────────────────────────
function startHand(room) {
  clearAll(room);
  for (let i = 0; i < MAX_SEATS; i++) { const p = room.seats[i]; if (p && p.left) room.seats[i] = null; }
  ensureHost(room);
  for (const p of players(room)) Object.assign(p, { hole: [], folded: false, allIn: false, bet: 0, total: 0, acted: false, actSeq: -1, inHand: false, lastAction: p.chips === 0 ? 'Sin fichas' : '' });
  room.board = []; room.showdown = null; room.revealAll = false; room.turn = -1; room.currentBet = 0;
  const eligible = players(room).filter(p => p.chips > 0 && !p.sitOut);
  if (eligible.length < 2) { room.phase = 'waiting'; broadcast(room); return; }
  eligible.forEach(p => (p.inHand = true));
  room.handNo++;
  room.deck = newDeck();
  room.phase = 'preflop';
  const inH = p => p.inHand;
  room.dealer = nextSeat(room, room.dealer, inH);
  let sbSeat, bbSeat;
  if (eligible.length === 2) { sbSeat = room.dealer; bbSeat = nextSeat(room, sbSeat, inH); }
  else { sbSeat = nextSeat(room, room.dealer, inH); bbSeat = nextSeat(room, sbSeat, inH); }
  room.sbSeat = sbSeat; room.bbSeat = bbSeat;
  const { sb, bb } = room.settings;
  post(room.seats[sbSeat], sb, 'Ciega chica');
  post(room.seats[bbSeat], bb, 'Ciega grande');
  room.currentBet = bb; room.minRaise = bb; room.raiseSeq = 0;
  for (let r = 0; r < 2; r++) {
    let s = sbSeat;
    for (let k = 0; k < eligible.length; k++) { room.seats[s].hole.push(room.deck.pop()); s = nextSeat(room, s, inH); }
  }
  addLog(room, `— Mano #${room.handNo} —`);
  fx(room, 'deal');
  afterAction(room, bbSeat);
}

function post(p, amt, label) {
  const a = Math.min(amt, p.chips);
  pay(p, a);
  p.lastAction = label;
  if (p.chips === 0) { p.allIn = true; p.lastAction = 'All-in'; }
}

function afterAction(room, seat) {
  const live = players(room).filter(p => p.inHand && !p.folded);
  if (live.length <= 1) return winUncontested(room, live[0]);
  const actors = live.filter(p => !p.allIn);
  const pending = actors.filter(p => !p.acted || p.bet < room.currentBet);
  const done = pending.length === 0 || (actors.length === 1 && actors[0].bet >= room.currentBet);
  if (done) return endStreet(room);
  const nxt = nextSeat(room, seat, p => p.inHand && !p.folded && !p.allIn && (!p.acted || p.bet < room.currentBet));
  setTurn(room, nxt);
}

function endStreet(room) {
  clearTurnTimers(room);
  room.turn = -1;
  for (const p of players(room)) {
    p.bet = 0; p.acted = false; p.actSeq = -1;
    if (p.inHand && !p.folded && !p.allIn) p.lastAction = '';
  }
  room.currentBet = 0; room.minRaise = room.settings.bb; room.raiseSeq = 0;
  if (room.phase === 'river') return showdown(room);
  const live = players(room).filter(p => p.inHand && !p.folded);
  const runout = live.filter(p => !p.allIn).length <= 1;
  if (runout) room.revealAll = true;
  const advance = () => {
    room.deck.pop(); // quemar
    if (room.phase === 'preflop') { room.board.push(room.deck.pop(), room.deck.pop(), room.deck.pop()); room.phase = 'flop'; }
    else if (room.phase === 'flop') { room.board.push(room.deck.pop()); room.phase = 'turn'; }
    else if (room.phase === 'turn') { room.board.push(room.deck.pop()); room.phase = 'river'; }
    fx(room, 'board');
    if (runout) {
      broadcast(room);
      room.timers.next = setTimeout(() => (room.phase === 'river' ? showdown(room) : advance()), T(1700));
    } else {
      setTurn(room, nextSeat(room, room.dealer, p => p.inHand && !p.folded && !p.allIn));
    }
  };
  broadcast(room);
  room.timers.next = setTimeout(advance, T(runout ? 1200 : 750));
}

function dist(room, seat) { return ((seat - room.dealer + MAX_SEATS - 1) % MAX_SEATS); }

function showdown(room) {
  clearAll(room);
  room.turn = -1; room.phase = 'showdown';
  const all = players(room).filter(p => p.inHand);
  const live = all.filter(p => !p.folded);
  for (const p of live) p.best = best([...p.hole, ...room.board]);
  const levels = [...new Set(all.map(p => p.total).filter(t => t > 0))].sort((a, b) => a - b);
  let prev = 0;
  const pots = [];
  for (const lv of levels) {
    let amount = 0;
    for (const p of all) amount += Math.max(0, Math.min(p.total, lv) - prev);
    prev = lv;
    if (!amount) continue;
    const elig = live.filter(p => p.total >= lv);
    const last = pots[pots.length - 1];
    if (!elig.length) { if (last) last.amount += amount; continue; }
    if (last && last.elig.length === elig.length && last.elig.every(x => elig.includes(x))) last.amount += amount;
    else pots.push({ amount, elig });
  }
  const wonBy = {};
  const results = [];
  for (const pot of pots) {
    let bs = null;
    for (const p of pot.elig) if (!bs || cmp(p.best.score, bs) > 0) bs = p.best.score;
    const winners = pot.elig.filter(p => cmp(p.best.score, bs) === 0).sort((a, b) => dist(room, a.seat) - dist(room, b.seat));
    const share = Math.floor(pot.amount / winners.length);
    let rem = pot.amount - share * winners.length;
    for (const w of winners) {
      const amt = share + (rem > 0 ? 1 : 0);
      if (rem > 0) rem--;
      w.chips += amt;
      if (pot.elig.length > 1) wonBy[w.id] = (wonBy[w.id] || 0) + amt;
    }
    if (pot.elig.length > 1) results.push({ amount: pot.amount, winners: winners.map(w => w.id), hand: handName(bs), side: results.length > 0 });
  }
  const hands = {};
  for (const p of live) hands[p.id] = { name: handName(p.best.score), cards: p.best.cards };
  room.showdown = { results, wonBy, reveal: live.map(p => p.id), hands };
  for (const p of live) p.lastAction = wonBy[p.id] ? `Gana ${fmt(wonBy[p.id])}` : hands[p.id].name;
  for (const [id, amt] of Object.entries(wonBy)) {
    const p = all.find(x => x.id === id);
    addLog(room, `🏆 ${p.name} gana ${fmt(amt)} con ${hands[id].name}`);
  }
  fx(room, 'win');
  broadcast(room);
  room.timers.next = setTimeout(() => startHand(room), T(7000));
}

function winUncontested(room, p) {
  clearAll(room);
  room.turn = -1;
  const pot = potTotal(room);
  if (p) {
    p.chips += pot;
    p.lastAction = `Gana ${fmt(pot)}`;
    addLog(room, `🏆 ${p.name} se lleva ${fmt(pot)} (todos se retiraron)`);
  }
  room.phase = 'showdown';
  room.showdown = { results: p ? [{ amount: pot, winners: [p.id], hand: null }] : [], wonBy: p ? { [p.id]: pot } : {}, reveal: [], hands: {} };
  for (const x of players(room)) { x.bet = 0; }
  fx(room, 'win');
  broadcast(room);
  room.timers.next = setTimeout(() => startHand(room), T(3800));
}

function setTurn(room, seat) {
  clearTurnTimers(room);
  const p = room.seats[seat];
  room.turn = seat;
  const ms = p.bot ? TURN_MS : p.sitOut ? SITOUT_TURN_MS : !isOnline(p) ? AWAY_TURN_MS : TURN_MS;
  room.turnMs = ms;
  room.turnDeadline = Date.now() + ms;
  const id = room.turnId;
  room.timers.turn = setTimeout(() => { if (room.turnId === id) onTimeout(room, p); }, ms);
  if (p.bot) room.timers.bot = setTimeout(() => { if (room.turnId === id) botAct(room, p); }, T(900 + Math.random() * 1700));
  broadcast(room);
}

function onTimeout(room, p) {
  const toCall = room.currentBet - p.bet;
  if (!p.sitOut) {
    p.timeouts++;
    addLog(room, `⏱️ A ${p.name} se le acabó el tiempo`);
    if (p.timeouts >= 2 && !p.bot) p.sitOut = true;
  }
  act(room, p, toCall > 0 ? 'fold' : 'check', 0, true);
}

function canRaise(room, p) {
  // actSeq = número de subida completa vigente cuando este jugador actuó por última vez en esta calle (-1 = aún no actúa)
  return p.chips > room.currentBet - p.bet && p.actSeq < room.raiseSeq;
}

function act(room, p, type, amount, auto) {
  if (!BETTING.includes(room.phase)) return 'No es momento de apostar';
  if (room.turn !== p.seat) return 'No es tu turno';
  const toCall = room.currentBet - p.bet;
  let label = '', kind = type;
  if (type === 'fold') { p.folded = true; label = 'Se retira'; }
  else if (type === 'check') {
    if (toCall > 0) return 'No puedes pasar, hay una apuesta';
    label = 'Pasa';
  } else if (type === 'call') {
    const amt = Math.min(toCall, p.chips);
    pay(p, amt);
    label = amt ? `Iguala ${fmt(amt)}` : 'Pasa';
    if (!amt) kind = 'check';
  } else if (type === 'raise') {
    // Regla oficial: un all-in que no completa la subida mínima no reabre la apuesta
    // para quien ya actuó: solo puede igualar o retirarse.
    if (!canRaise(room, p)) return toCall > 0 ? 'Solo puedes igualar o retirarte (el all-in anterior no completó una subida)' : 'No puedes subir';
    const maxTarget = p.bet + p.chips;
    let target = Math.floor(Number(amount) || 0);
    if (target >= maxTarget) target = maxTarget;
    const minTarget = room.currentBet + room.minRaise;
    if (target <= room.currentBet) return act(room, p, toCall > 0 ? 'call' : 'check', 0, auto);
    if (target < minTarget && target < maxTarget) return `La subida mínima es a ${fmt(minTarget)}`;
    const raiseBy = target - room.currentBet;
    if (raiseBy >= room.minRaise) { room.minRaise = raiseBy; room.raiseSeq++; }
    label = room.currentBet === 0 ? `Apuesta ${fmt(target)}` : `Sube a ${fmt(target)}`;
    room.currentBet = target;
    pay(p, target - p.bet);
    for (const o of players(room)) if (o !== p && o.inHand && !o.folded && !o.allIn) o.acted = false;
  } else return 'Acción desconocida';
  p.acted = true;
  p.actSeq = room.raiseSeq;
  if (!auto) p.timeouts = 0;
  if (!p.folded && p.chips === 0) { p.allIn = true; label = 'ALL-IN'; kind = 'allin'; }
  p.lastAction = label;
  addLog(room, `${p.name}: ${label}`);
  fx(room, kind, p.seat);
  afterAction(room, p.seat);
  return null;
}

// ───────────────────────── Bots ─────────────────────────
function botAct(room, p) {
  const toCall = room.currentBet - p.bet;
  const pot = potTotal(room);
  let s;
  if (room.board.length === 0) {
    const [a, b] = p.hole;
    const hi = Math.max(a.r, b.r), lo = Math.min(a.r, b.r);
    s = ((hi + lo) / 28) * 0.55;
    if (a.r === b.r) s += 0.3 + (a.r / 14) * 0.2;
    if (a.s === b.s) s += 0.06;
    if (hi - lo === 1) s += 0.04;
    if (hi === 14) s += 0.05;
  } else {
    const sc = best([...p.hole, ...room.board]).score;
    s = [0.12, 0.42, 0.62, 0.74, 0.82, 0.86, 0.93, 0.98, 1][sc[0]];
    if (sc[0] === 1) s += (sc[1] / 14) * 0.15;
    if (room.board.length >= 5) {
      const boardOnly = room.board.length === 5 ? eval5(room.board) : null;
      if (boardOnly && cmp(boardOnly, sc) === 0) s = 0.2;
    }
  }
  s += (Math.random() - 0.5) * 0.22;
  const potOdds = toCall / (pot + toCall || 1);
  const raiseTo = mult => {
    const t = Math.max(room.currentBet + room.minRaise, Math.round((room.currentBet + Math.max(room.settings.bb, pot * mult)) / room.settings.sb) * room.settings.sb);
    return act(room, p, 'raise', t, true);
  };
  let err;
  if (!canRaise(room, p)) {
    err = toCall > 0 && s < potOdds * 0.9 + 0.18 ? act(room, p, 'fold', 0, true) : act(room, p, toCall > 0 ? 'call' : 'check', 0, true);
  } else if (toCall === 0) {
    if (s > 0.62 && Math.random() < 0.7) err = raiseTo(0.5 + Math.random() * 0.4);
    else if (s < 0.3 && Math.random() < 0.08) err = raiseTo(0.5); // farol
    else err = act(room, p, 'check', 0, true);
  } else {
    if (s > 0.85 && Math.random() < 0.55) err = raiseTo(0.7 + Math.random() * 0.6);
    else if (s < potOdds * 0.9 + 0.18 && !(Math.random() < 0.07)) err = act(room, p, 'fold', 0, true);
    else err = act(room, p, 'call', 0, true);
  }
  if (err) act(room, p, toCall > 0 ? 'call' : 'check', 0, true);
}

// ───────────────────────── Vista por jugador ─────────────────────────
function view(room, me) {
  const reveal = new Set(room.showdown ? room.showdown.reveal : []);
  const seats = room.seats.map(p => {
    if (!p) return null;
    const show = p.id === me.id || (p.inHand && !p.folded && (room.revealAll || reveal.has(p.id)));
    return {
      id: p.id, name: p.name, avatar: p.avatar, seat: p.seat, chips: p.chips, bet: p.bet, folded: p.folded,
      allIn: p.allIn, inHand: p.inHand, sitOut: p.sitOut, left: p.left, bot: p.bot, online: isOnline(p),
      lastAction: p.lastAction, cards: p.inHand ? (show ? p.hole : p.hole.length) : 0, photo: p.photo ? p.photoV : 0,
    };
  });
  let myHand = null;
  if (me.inHand && me.hole.length === 2) {
    if (room.board.length >= 3) myHand = handName(best([...me.hole, ...room.board]).score);
    else myHand = me.hole[0].r === me.hole[1].r ? `Par de ${RN[me.hole[0].r]}` : null;
  }
  const betsOut = players(room).reduce((a, p) => a + p.bet, 0);
  return {
    code: room.code, now: Date.now(), phase: room.phase, started: room.started, hostId: room.hostId, me: me.id,
    mySeat: me.seat, settings: room.settings, handNo: room.handNo, dealer: room.dealer, sbSeat: room.sbSeat,
    bbSeat: room.bbSeat, turn: room.turn, turnDeadline: room.turnDeadline, turnMs: room.turnMs,
    currentBet: room.currentBet, minRaise: room.minRaise, pot: potTotal(room), collected: potTotal(room) - betsOut,
    board: room.board, seats, showdown: room.showdown, log: room.log.slice(-30), chat: room.chat.slice(-40),
    evs: room.evs, myHand, revealAll: room.revealAll,
    canRaise: BETTING.includes(room.phase) && room.turn === me.seat && canRaise(room, me),
  };
}

function send(room, c) {
  const p = room.seats.find(x => x && x.id === c.pid);
  if (!p) { c.res.write(`data: ${JSON.stringify({ gone: true, reason: 'kicked' })}\n\n`); return; }
  c.res.write(`data: ${JSON.stringify(view(room, p))}\n\n`);
}
function isOnline(p) { return p.bot || p.conns > 0 || p.polling > 0 || Date.now() - p.lastSeen < 12000; }
function reply(room, pl) {
  const p = room.seats.find(x => x && x.id === pl.pid && !x.left);
  pl.res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  if (!p) return pl.res.end(JSON.stringify({ gone: true, reason: 'kicked' }));
  p.lastSeen = Date.now();
  pl.res.end(JSON.stringify({ ...view(room, p), v: room.version }));
}
function broadcast(room) {
  room.lastActive = Date.now();
  room.version++;
  for (const c of room.clients) send(room, c);
  const list = [...room.pollers];
  room.pollers.clear();
  for (const pl of list) {
    clearTimeout(pl.timer);
    const p = room.seats.find(x => x && x.id === pl.pid);
    if (p) p.polling = Math.max(0, p.polling - 1);
    reply(room, pl);
  }
}

function maybeResume(room) {
  if (room.started && room.phase === 'waiting') {
    const el = players(room).filter(p => p.chips > 0 && !p.sitOut && !p.left);
    if (el.length >= 2) { clearTimeout(room.timers.next); room.timers.next = setTimeout(() => startHand(room), T(1500)); }
  }
}

function removePlayer(room, p, why) {
  if (BETTING.includes(room.phase) && p.inHand && !p.folded) {
    p.folded = true; p.lastAction = why === 'kick' ? 'Expulsado' : 'Se fue';
    if (room.turn === p.seat) afterAction(room, p.seat);
    else {
      const live = players(room).filter(x => x.inHand && !x.folded);
      if (live.length <= 1) winUncontested(room, live[0]);
    }
  }
  addLog(room, why === 'kick' ? `🚪 ${p.name} fue sacado de la mesa` : `👋 ${p.name} salió de la mesa`);
  if (p.inHand && room.phase !== 'lobby' && room.phase !== 'waiting') { p.left = true; p.sitOut = true; }
  else room.seats[p.seat] = null;
  ensureHost(room);
  if (!players(room).some(x => !x.bot && !x.left)) { clearAll(room); rooms.delete(room.code); return; }
}

// ───────────────────────── Comandos ─────────────────────────
function handle(body) {
  const cmd = String(body.cmd || '');
  if (cmd === 'create') {
    const room = createRoom();
    const p = makePlayer(room, body);
    room.hostId = p.id;
    addLog(room, `🃏 ${p.name} abrió la mesa ${room.code}`);
    return { code: room.code, token: p.token, id: p.id };
  }
  const room = rooms.get(String(body.code || '').toUpperCase().trim());
  if (!room) return { error: 'Esa mesa no existe (revisa el código)' };
  if (cmd === 'join') {
    const old = body.token && players(room).find(p => p.token === body.token && !p.left);
    if (old) return { code: room.code, token: old.token, id: old.id };
    const p = makePlayer(room, body);
    if (!p) return { error: 'La mesa está llena (máximo 8)' };
    addLog(room, `👋 ${p.name} se sentó a la mesa`);
    ensureHost(room);
    maybeResume(room);
    broadcast(room);
    return { code: room.code, token: p.token, id: p.id };
  }
  const p = players(room).find(x => x.token === body.token && !x.left);
  if (!p) return { error: 'Ya no estás en esta mesa', gone: true };
  const isHost = room.hostId === p.id;
  let err = null;
  switch (cmd) {
    case 'act': err = act(room, p, String(body.type), body.amount, false); break;
    case 'start':
      if (!isHost) { err = 'Solo el anfitrión puede empezar'; break; }
      if (room.started) break;
      if (players(room).length < 2) { err = 'Necesitas al menos 2 jugadores (agrega un bot)'; break; }
      room.started = true;
      startHand(room);
      break;
    case 'settings': {
      if (!isHost) { err = 'Solo el anfitrión'; break; }
      const sc = [500, 1000, 2000, 5000, 10000].includes(+body.startChips) ? +body.startChips : room.settings.startChips;
      const bl = { '5': [5, 10], '10': [10, 20], '25': [25, 50], '50': [50, 100], '100': [100, 200] }[String(body.sb)];
      room.settings.startChips = sc;
      if (bl) { room.settings.sb = bl[0]; room.settings.bb = bl[1]; }
      if (!room.started) for (const x of players(room)) x.chips = sc;
      addLog(room, `⚙️ Ciegas ${room.settings.sb}/${room.settings.bb} · fichas iniciales ${fmt(sc)}`);
      break;
    }
    case 'addbot': {
      if (!isHost) { err = 'Solo el anfitrión'; break; }
      const used = new Set(players(room).map(x => x.name));
      const nm = BOT_NAMES.find(n => !used.has(n)) || 'Bot';
      const b = makePlayer(room, { name: nm, avatar: AVATARS[crypto.randomInt(AVATARS.length)], bot: true });
      if (!b) { err = 'La mesa está llena'; break; }
      addLog(room, `🤖 ${b.name} (bot) se sentó a la mesa`);
      maybeResume(room);
      break;
    }
    case 'kick': {
      if (!isHost) { err = 'Solo el anfitrión'; break; }
      const t = players(room).find(x => x.id === body.id);
      if (t && t !== p) removePlayer(room, t, 'kick');
      break;
    }
    case 'photo':
      p.photo = body.photo ? decodePhoto(body.photo) : null;
      if (body.photo && !p.photo) { err = 'Esa foto no se pudo usar, prueba con otra'; break; }
      p.photoV++;
      break;
    case 'profile':
      if (AVATARS.includes(body.avatar)) p.avatar = body.avatar;
      break;
    case 'sitout': p.sitOut = true; addLog(room, `☕ ${p.name} se toma un descanso`); break;
    case 'back': p.sitOut = false; p.timeouts = 0; addLog(room, `🔥 ${p.name} regresó al juego`); maybeResume(room); break;
    case 'rebuy':
      if (p.chips > 0) { err = 'Todavía tienes fichas'; break; }
      if (p.inHand && BETTING.includes(room.phase) && !p.folded) { err = 'Espera a que termine la mano'; break; }
      p.chips = room.settings.startChips; p.rebuys++; p.lastAction = 'Recompró';
      addLog(room, `💰 ${p.name} recompró ${fmt(p.chips)} fichas`);
      maybeResume(room);
      break;
    case 'leave': removePlayer(room, p, 'leave'); if (rooms.has(room.code)) broadcast(room); return { ok: true };
    case 'chat': {
      const text = String(body.text || '').replace(/[<>]/g, '').trim().slice(0, 140);
      if (!text) break;
      room.chat.push({ n: ++room.chatN, id: p.id, name: p.name, text, ts: Date.now() });
      if (room.chat.length > 60) room.chat.shift();
      break;
    }
    default: err = 'Comando desconocido';
  }
  if (rooms.has(room.code)) broadcast(room);
  return err ? { error: err } : { ok: true };
}

// ───────────────────────── HTTP ─────────────────────────
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST' && url.pathname === '/api') {
    let data = '';
    req.on('data', ch => { data += ch; if (data.length > 300000) req.destroy(); });
    req.on('end', () => {
      let out;
      try { out = handle(JSON.parse(data || '{}')); } catch (e) { console.error(e); out = { error: 'Error del servidor' }; }
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(out));
    });
    return;
  }
  if (url.pathname.startsWith('/photo/')) {
    const [, , code, id] = url.pathname.split('/');
    const room = rooms.get(String(code || '').toUpperCase());
    const p = room && players(room).find(x => x.id === id);
    if (!p || !p.photo) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': p.photo.type, 'Cache-Control': 'public, max-age=86400' });
    return res.end(p.photo.buf);
  }
  if (url.pathname === '/poll') {
    // long-polling: funciona a través de cualquier túnel o proxy
    const room = rooms.get(String(url.searchParams.get('code') || '').toUpperCase());
    const p = room && players(room).find(x => x.token === url.searchParams.get('token') && !x.left);
    if (!p) {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify({ gone: true, reason: room ? 'kicked' : 'noroom' }));
    }
    const wasOn = isOnline(p);
    p.lastSeen = Date.now();
    const pl = { res, pid: p.id };
    if (Number(url.searchParams.get('v')) !== room.version) { reply(room, pl); if (!wasOn) broadcast(room); return; }
    p.polling++;
    room.pollers.add(pl);
    pl.timer = setTimeout(() => { if (room.pollers.delete(pl)) { p.polling = Math.max(0, p.polling - 1); reply(room, pl); } }, 25000);
    res.on('close', () => { if (room.pollers.delete(pl)) { clearTimeout(pl.timer); p.polling = Math.max(0, p.polling - 1); } });
    if (!wasOn) broadcast(room);
    return;
  }
  if (url.pathname === '/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 2000\n\n');
    const room = rooms.get(String(url.searchParams.get('code') || '').toUpperCase());
    const p = room && players(room).find(x => x.token === url.searchParams.get('token') && !x.left);
    if (!p) { res.end(`data: ${JSON.stringify({ gone: true, reason: room ? 'kicked' : 'noroom' })}\n\n`); return; }
    const c = { res, pid: p.id };
    room.clients.add(c);
    p.conns++;
    send(room, c);
    if (p.conns === 1) broadcast(room);
    req.on('close', () => {
      room.clients.delete(c);
      p.conns = Math.max(0, p.conns - 1);
      if (rooms.has(room.code)) broadcast(room);
    });
    return;
  }
  let file = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
  const fp = path.normalize(path.join(PUBLIC_DIR, file));
  if (!fp.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end(); }
  fs.readFile(fp, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('No encontrado'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
});

// latido para que el túnel no cierre la conexión + limpieza de mesas abandonadas
setInterval(() => {
  for (const room of rooms.values()) {
    for (const c of room.clients) c.res.write(': ping\n\n');
    if (room.clients.size === 0 && Date.now() - room.lastActive > 2 * 3600e3) { clearAll(room); rooms.delete(room.code); }
  }
}, 15000);

server.listen(PORT, () => console.log(`ALEPOKER en http://localhost:${PORT}`));

module.exports = { eval5, best, cmp, handName, _test: { rooms, createRoom, makePlayer, startHand, act, canRaise, server } };
