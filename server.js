'use strict';
// ALEPOKER · Póker Texas Hold'em multijugador en línea con cuentas, niveles, regalos, música y voz
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const store = require('./store');
const music = require('./music');

const PORT = Number(process.env.PORT) || 3777;
const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_SEATS = 8;
const TURN_MS = 30000;
const AWAY_TURN_MS = 8000;
const SITOUT_TURN_MS = 1500;
const SPEED = Number(process.env.POKER_SPEED) || 1; // solo para pruebas
const T = ms => ms / SPEED;
const BOT_NAMES = ['Lupita', 'Don Chuy', 'Paco', 'Rosita', 'Memo', 'Toña', 'El Güero', 'Chela', 'Beto', 'Nacho', 'La Güera', 'Pancho', 'Doña Mary', 'El Flaco'];
const AVATARS = ['😎', '🤠', '🦊', '🐯', '🐼', '👑', '🎩', '🦁', '🐸', '🐙', '🦉', '🐺', '🦄', '🐻', '👻', '🤖', '😈', '🐵'];
const BETTING = ['preflop', 'flop', 'turn', 'river'];

// ───────────────────────── Economía ─────────────────────────
const START_CHIPS = 5000;
const TIERS = {
  novato: { id: 'novato', name: 'Principiantes', emoji: '🟢', sb: 10, bb: 20, min: 400, max: 4000, lvl: 1 },
  medio: { id: 'medio', name: 'Intermedia', emoji: '🔵', sb: 50, bb: 100, min: 2000, max: 20000, lvl: 3 },
  alto: { id: 'alto', name: 'Alto riesgo', emoji: '🟣', sb: 250, bb: 500, min: 10000, max: 100000, lvl: 6 },
  vip: { id: 'vip', name: 'VIP Diamante', emoji: '💎', sb: 1000, bb: 2000, min: 40000, max: 400000, lvl: 10 },
};
const PRIVATE_BLINDS = [[5, 10], [10, 20], [25, 50], [50, 100], [100, 200], [250, 500], [500, 1000]];
const THROWS = {
  tomate: { e: '🍅', n: 'Jitomatazo', c: 10 }, huevo: { e: '🥚', n: 'Huevazo', c: 10 }, besito: { e: '💋', n: 'Besito', c: 10 },
  chancla: { e: '👡', n: 'Chanclazo', c: 20 }, caca: { e: '💩', n: 'Caca', c: 30 }, pescado: { e: '🐟', n: 'Pescadazo', c: 30 },
  pastel: { e: '🥧', n: 'Pastelazo', c: 50 }, agua: { e: '💦', n: 'Cubetazo', c: 50 }, bomba: { e: '💣', n: 'Bomba', c: 100 },
};
const GIFTS = {
  rosa: { e: '🌹', n: 'Rosa', c: 100 }, cafe: { e: '☕', n: 'Cafecito', c: 100 }, chela: { e: '🍺', n: 'Chela', c: 150 },
  tequila: { e: '🥃', n: 'Tequila', c: 250 }, coctel: { e: '🍹', n: 'Coctel', c: 300 }, pastel: { e: '🎂', n: 'Pastel', c: 500 },
  osito: { e: '🧸', n: 'Osito', c: 800 }, trofeo: { e: '🏆', n: 'Trofeo', c: 1500 }, anillo: { e: '💍', n: 'Anillo', c: 3000 },
  diamante: { e: '💎', n: 'Diamante', c: 5000 }, corona: { e: '👑', n: 'Corona', c: 10000 },
};
const xpToReach = L => 75 * L * (L - 1);                 // XP total para llegar al nivel L
const levelOf = xp => { let L = 1; while (xp >= xpToReach(L + 1)) L++; return L; };
const dailyAmount = L => 1000 + 250 * (L - 1);
const RESCUE = 2000, RESCUE_MS = 2 * 3600e3;
const today = () => new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 10); // día en hora de México

const rooms = new Map();
let SECRET = '';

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

// ───────────────────────── Cuentas ─────────────────────────
const cleanName = n => String(n || '').replace(/[<>&"'`]/g, '').trim().slice(0, 14);
const hashPass = (pass, salt) => crypto.scryptSync(String(pass), salt, 32).toString('hex');
const sign = u => `${u.id}.${u.tokV}.${crypto.createHmac('sha256', SECRET).update(`${u.id}.${u.tokV}`).digest('hex').slice(0, 32)}`;
function userFromToken(tok) {
  const [id, v, sig] = String(tok || '').split('.');
  const u = id && store.users.get(id);
  if (!u || String(u.tokV) !== v) return null;
  const good = crypto.createHmac('sha256', SECRET).update(`${id}.${v}`).digest('hex').slice(0, 32);
  if (!sig || sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  return u;
}
function decodePhoto(s) {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(s || ''));
  if (!m) return null;
  const len = Buffer.from(m[2], 'base64').length;
  if (len < 100 || len > 150000) return null;
  return s;
}
const level = u => levelOf(u.xp);
function publicUser(u) {
  const L = level(u);
  return { id: u.id, name: u.name, avatar: u.avatar, photo: u.photo ? u.photoV : 0, level: L, hands: u.hands, wins: u.wins, best: u.bestPot, gifts: u.giftsRecv || {}, created: u.created };
}
function account(u) {
  const L = level(u);
  return {
    ...publicUser(u), uname: u.uname, chips: u.chips, table: u.table && rooms.has(u.table) ? u.table : null, tableStack: u.tableStack,
    xp: u.xp, xpLevel: xpToReach(L), xpNext: xpToReach(L + 1), daily: u.lastDaily !== today(), dailyAmount: dailyAmount(L),
    rescue: u.chips + u.tableStack < 200 && Date.now() - (u.lastRescue || 0) > RESCUE_MS, rescueAmount: RESCUE, rev: u.rev || 0,
  };
}
const fmt = n => Number(n).toLocaleString('es-MX');

// ── Respaldo firmado de la cuenta guardado en el celular del jugador ──
// Sin base de datos el servidor gratis pierde las cuentas al reiniciarse; el celular las devuelve.
const bkSig = data => crypto.createHmac('sha256', SECRET).update('bk.' + data).digest('base64url');
function backupOf(u) {
  const { photo, fromBackup, ...rest } = u;
  const data = Buffer.from(JSON.stringify({ ...rest, chips: u.chips + (u.tableStack || 0), tableStack: 0, table: null })).toString('base64url');
  return data + '.' + bkSig(data);
}
function restoreCmd(body) {
  const [data, sig] = String(body.b || '').split('.');
  const good = data ? bkSig(data) : '';
  if (!sig || sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return { error: 'Respaldo no válido' };
  let d;
  try { d = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')); } catch (e) { return { error: 'Respaldo no válido' }; }
  if (!d || !d.id || !d.uname) return { error: 'Respaldo no válido' };
  const cur = store.users.get(d.id);
  const other = store.byName.get(d.uname);
  if (other && other.id !== d.id) return { ok: true, kept: true };
  const photo = decodePhoto(body.photo);
  if (cur) {
    // Solo se cambia por un respaldo más nuevo si la cuenta también vino de un respaldo y no está jugando
    if (!cur.fromBackup || (cur.rev || 0) >= (d.rev || 0) || cur.table) return { ok: true, kept: true };
    Object.assign(cur, d, { photo: cur.photo || photo, fromBackup: true });
    store.save(cur);
    return { ok: true, updated: true };
  }
  const u = { ...d, photo, photoV: photo ? d.photoV || 1 : 0, tableStack: 0, table: null, fromBackup: true };
  store.add(u); store.save(u);
  return { ok: true, restored: true };
}

const loginFails = new Map();
function authCmd(cmd, body) {
  if (cmd === 'register') {
    const uname = String(body.uname || '').trim().toLowerCase();
    if (!/^[a-z0-9_.ñ]{3,16}$/.test(uname)) return { error: 'El usuario debe tener de 3 a 16 letras o números, sin espacios' };
    if (String(body.pass || '').length < 4) return { error: 'La contraseña debe tener al menos 4 caracteres' };
    if (store.byName.has(uname)) return { error: 'Ese usuario ya existe, elige otro' };
    const salt = crypto.randomBytes(16).toString('hex');
    const photo = decodePhoto(body.photo);
    const u = {
      id: crypto.randomBytes(6).toString('hex'), uname, name: cleanName(body.name) || cleanName(uname), salt, hash: hashPass(body.pass, salt), tokV: 1,
      avatar: AVATARS.includes(body.avatar) ? body.avatar : '😎', photo, photoV: photo ? 1 : 0,
      chips: START_CHIPS, tableStack: 0, table: null, xp: 0, hands: 0, wins: 0, bestPot: 0, giftsRecv: {}, lastDaily: today(), lastRescue: 0,
      created: Date.now(),
    };
    store.add(u); store.save(u);
    return { auth: sign(u), me: account(u), welcome: START_CHIPS };
  }
  if (cmd === 'login') {
    const uname = String(body.uname || '').trim().toLowerCase();
    const f = loginFails.get(uname);
    if (f && f.n >= 6 && Date.now() - f.t < 60000) return { error: 'Demasiados intentos, espera un minuto' };
    const u = store.byName.get(uname);
    if (!u || hashPass(body.pass, u.salt) !== u.hash) {
      loginFails.set(uname, { n: (f && Date.now() - f.t < 60000 ? f.n : 0) + 1, t: Date.now() });
      return { error: 'Usuario o contraseña incorrectos' };
    }
    loginFails.delete(uname);
    return { auth: sign(u), me: account(u) };
  }
  return null;
}

// ───────────────────────── Salas y jugadores ─────────────────────────
function makeCode() {
  const L = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  let c;
  do { c = Array.from({ length: 4 }, () => L[crypto.randomInt(L.length)]).join(''); } while (rooms.has(c));
  return c;
}

function createRoom({ tier, sb, bb, min, max, isPublic, name }) {
  const room = {
    code: makeCode(), seats: Array(MAX_SEATS).fill(null), hostId: null, phase: 'lobby', started: false, isPublic: !!isPublic, tier: tier || null,
    name: name || 'Mesa privada', settings: { sb, bb, min, max }, dealer: -1, sbSeat: -1, bbSeat: -1, deck: [], board: [],
    turn: -1, turnDeadline: 0, turnMs: TURN_MS, turnId: 0, currentBet: 0, minRaise: 0, handNo: 0, raiseSeq: 0,
    revealAll: false, showdown: null, log: [], chat: [], chatN: 0, pollers: new Set(), version: 1, timers: {},
    evs: [], evN: 0, anim: [], animN: 0, lastActive: Date.now(), sig: new Map(),
    music: { queue: [], cur: null, votes: new Set(), timer: null },
  };
  rooms.set(room.code, room);
  return room;
}

const players = room => room.seats.filter(Boolean);
const humans = room => players(room).filter(p => !p.bot && !p.left);

function makePlayer(room, { user, bot, name, avatar, chips }) {
  const seat = room.seats.findIndex(s => !s);
  if (seat < 0) return null;
  const p = {
    id: crypto.randomBytes(5).toString('hex'), uid: user ? user.id : null,
    name: user ? user.name : cleanName(name) || 'Jugador', avatar: user ? user.avatar : (AVATARS.includes(avatar) ? avatar : '😎'),
    bot: !!bot, seat, chips, hole: [], folded: false, allIn: false, bet: 0, total: 0, acted: false, actSeq: -1,
    inHand: false, sitOut: false, left: false, polling: 0, lastSeen: Date.now(), lastAction: '', timeouts: 0,
    gift: null, voice: false, mic: false, shown: false,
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
  if (room.isPublic) { room.hostId = null; return; }
  const h = players(room).find(p => p.id === room.hostId && !p.left);
  if (!h) {
    const n = players(room).find(p => !p.bot && !p.left);
    room.hostId = n ? n.id : null;
  }
}

function addLog(room, t) { room.log.push(t); if (room.log.length > 60) room.log.shift(); }
function fx(room, kind, seat = -1) { room.evs.push({ n: ++room.evN, kind, seat }); if (room.evs.length > 8) room.evs.shift(); }
function anim(room, a) { room.anim.push({ n: ++room.animN, ts: Date.now(), ...a }); if (room.anim.length > 16) room.anim.shift(); }
const potTotal = room => players(room).reduce((a, p) => a + p.total, 0);

function clearTurnTimers(room) {
  clearTimeout(room.timers.turn);
  clearTimeout(room.timers.bot);
  room.turnId++;
}
function clearAll(room) { clearTurnTimers(room); clearTimeout(room.timers.next); }

function pay(p, amt) { p.chips -= amt; p.bet += amt; p.total += amt; }

// Guardar en la cuenta lo que trae el jugador en la mesa
function syncStack(p) {
  const u = p.uid && store.users.get(p.uid);
  if (!u) return;
  u.tableStack = p.chips;
  store.save(u);
}
// Regresar las fichas de la mesa a la cuenta
function cashOut(p) {
  const u = p.uid && store.users.get(p.uid);
  if (!u) return;
  u.chips += Math.max(0, p.chips);
  u.tableStack = 0; u.table = null;
  p.chips = 0;
  store.save(u);
}

// ───────────────────────── Bots en mesas públicas ─────────────────────────
function botBuyin(room) {
  const { min, max, bb } = room.settings;
  return Math.max(min, Math.min(max, Math.round((min + Math.random() * (max - min) * 0.5) / bb) * bb));
}
function addBot(room) {
  const used = new Set(players(room).map(x => x.name));
  const nm = BOT_NAMES.filter(n => !used.has(n));
  const name = nm.length ? nm[crypto.randomInt(nm.length)] : 'Bot';
  return makePlayer(room, { name, avatar: AVATARS[crypto.randomInt(AVATARS.length)], bot: true, chips: botBuyin(room) });
}
function manageBots(room) {
  if (!room.isPublic) return;
  for (const p of players(room)) if (p.bot && p.chips <= 0) { room.seats[p.seat] = null; addLog(room, `🤖 ${p.name} se quedó sin fichas y se fue`); }
  const h = humans(room).length;
  if (!h) return;
  const want = Math.max(0, 5 - h);             // que siempre haya ambiente en la mesa
  let bots = players(room).filter(p => p.bot);
  while (bots.length > want && players(room).length > 2) { const b = bots.pop(); room.seats[b.seat] = null; }
  bots = players(room).filter(p => p.bot);
  for (let i = bots.length; i < want; i++) { const b = addBot(room); if (!b) break; addLog(room, `🤖 ${b.name} se sentó a la mesa`); }
}

// ───────────────────────── Flujo de la mano ─────────────────────────
function startHand(room) {
  clearAll(room);
  for (let i = 0; i < MAX_SEATS; i++) { const p = room.seats[i]; if (p && p.left) room.seats[i] = null; }
  manageBots(room);
  ensureHost(room);
  for (const p of players(room)) Object.assign(p, { hole: [], folded: false, allIn: false, bet: 0, total: 0, acted: false, actSeq: -1, inHand: false, shown: false, lastAction: p.chips === 0 ? 'Sin fichas' : '' });
  room.board = []; room.showdown = null; room.revealAll = false; room.turn = -1; room.currentBet = 0;
  const eligible = players(room).filter(p => p.chips > 0 && !p.sitOut);
  if (eligible.length < 2 || (room.isPublic && !humans(room).some(p => p.chips > 0 && !p.sitOut))) { room.phase = 'waiting'; broadcast(room); return; }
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
  fx(room, 'collect');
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

// Al terminar cada mano: experiencia, estadísticas y fichas guardadas en la cuenta
function settleHand(room, wonBy) {
  for (const p of players(room)) {
    if (p.bot || !p.uid) continue;
    const u = store.users.get(p.uid); if (!u) continue;
    if (p.inHand) {
      const before = level(u);
      const won = wonBy[p.id] || 0;
      u.hands++;
      let xp = 10;
      if (won) { u.wins++; xp += 20 + Math.min(80, Math.floor(won / room.settings.bb / 5)); u.bestPot = Math.max(u.bestPot || 0, won); }
      u.xp += xp;
      const after = level(u);
      if (after > before) {
        const reward = 500 * after;
        u.chips += reward;
        anim(room, { t: 'level', to: p.seat, level: after, reward });
        addLog(room, `⭐ ${p.name} subió a nivel ${after} y ganó ${fmt(reward)} fichas`);
      }
    }
    u.tableStack = p.chips;
    store.save(u);
  }
}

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
      wonBy[w.id] = (wonBy[w.id] || 0) + amt;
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
  settleHand(room, wonBy);
  fx(room, 'win');
  broadcast(room);
  room.timers.next = setTimeout(() => startHand(room), T(7500));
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
  settleHand(room, room.showdown.wonBy);
  fx(room, 'win');
  broadcast(room);
  room.timers.next = setTimeout(() => startHand(room), T(5500));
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

// ───────────────────────── Música de la mesa ─────────────────────────
function musicState(room) {
  const m = room.music;
  return { cur: m.cur ? { ...m.cur } : null, queue: m.queue.map(x => ({ ...x })), votes: m.votes.size, need: Math.max(1, Math.ceil(humans(room).length / 2)) };
}
function musicNext(room) {
  const m = room.music;
  clearTimeout(m.timer);
  m.votes.clear();
  // la cola gira: después de cada canción sigue la del siguiente jugador
  m.cur = m.queue.shift() || null;
  if (m.cur) {
    m.cur.start = Date.now() + 1500;
    m.timer = setTimeout(() => { musicNext(room); broadcast(room); }, (m.cur.dur + 3) * 1000);
    addLog(room, `🎵 Suena "${m.cur.title}" (la puso ${m.cur.by})`);
  }
}
function musicAdd(room, p, s) {
  const vid = String(s.vid || '');
  if (!/^[\w-]{11}$/.test(vid)) return 'Canción no válida';
  const dur = Math.max(30, Math.min(15 * 60, Number(s.dur) || 240));
  const item = { vid, title: String(s.title || 'Canción').replace(/[<>]/g, '').slice(0, 90), ch: String(s.ch || '').replace(/[<>]/g, '').slice(0, 40), dur, uid: p.uid, pid: p.id, by: p.name };
  const m = room.music;
  const i = m.queue.findIndex(x => x.pid === p.id);
  if (i >= 0) m.queue[i] = item; // una canción por jugador: reemplaza la anterior
  else m.queue.push(item);
  addLog(room, `🎶 ${p.name} puso en la lista "${item.title}"`);
  if (!m.cur) musicNext(room);
  return null;
}

// ───────────────────────── Vista por jugador ─────────────────────────
function view(room, me) {
  const reveal = new Set(room.showdown ? room.showdown.reveal : []);
  const seats = room.seats.map(p => {
    if (!p) return null;
    const show = p.id === me.id || (p.inHand && ((!p.folded && (room.revealAll || reveal.has(p.id))) || (room.phase === 'showdown' && p.shown)));
    const u = p.uid && store.users.get(p.uid);
    return {
      id: p.id, uid: p.uid, name: p.name, avatar: p.avatar, seat: p.seat, chips: p.chips, bet: p.bet, folded: p.folded,
      allIn: p.allIn, inHand: p.inHand, sitOut: p.sitOut, left: p.left, bot: p.bot, online: isOnline(p),
      lastAction: p.lastAction, cards: p.inHand ? (show ? p.hole : p.hole.length) : 0, photo: u && u.photo ? u.photoV : 0,
      level: u ? level(u) : 1 + (p.name.length % 7), gift: p.gift, voice: p.voice, mic: p.mic, shown: p.shown,
    };
  });
  let myHand = null;
  if (me.inHand && me.hole.length === 2) {
    if (room.board.length >= 3) myHand = handName(best([...me.hole, ...room.board]).score);
    else myHand = me.hole[0].r === me.hole[1].r ? `Par de ${RN[me.hole[0].r]}` : null;
  }
  const betsOut = players(room).reduce((a, p) => a + p.bet, 0);
  const u = me.uid && store.users.get(me.uid);
  const out = {
    code: room.code, name: room.name, isPublic: room.isPublic, tier: room.tier, now: Date.now(), phase: room.phase, started: room.started,
    hostId: room.hostId, me: me.id, mySeat: me.seat, settings: room.settings, handNo: room.handNo, dealer: room.dealer, sbSeat: room.sbSeat,
    bbSeat: room.bbSeat, turn: room.turn, turnDeadline: room.turnDeadline, turnMs: room.turnMs,
    currentBet: room.currentBet, minRaise: room.minRaise, pot: potTotal(room), collected: potTotal(room) - betsOut,
    board: room.board, seats, showdown: room.showdown, log: room.log.slice(-30), chat: room.chat.slice(-40),
    evs: room.evs, anim: room.anim, myHand, revealAll: room.revealAll, music: musicState(room),
    canRaise: BETTING.includes(room.phase) && room.turn === me.seat && canRaise(room, me),
    account: u ? { rev: u.rev || 0, chips: u.chips, level: level(u), xp: u.xp, xpLevel: xpToReach(level(u)), xpNext: xpToReach(level(u) + 1) } : null,
  };
  const q = room.sig.get(me.id);
  if (q && q.length) { out.sig = q.splice(0); }
  return out;
}

function isOnline(p) { return p.bot || p.polling > 0 || Date.now() - p.lastSeen < 12000; }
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
  const list = [...room.pollers];
  room.pollers.clear();
  for (const pl of list) {
    clearTimeout(pl.timer);
    const p = room.seats.find(x => x && x.id === pl.pid);
    if (p) p.polling = Math.max(0, p.polling - 1);
    reply(room, pl);
  }
}
// Despertar solo a un jugador (para las señales del chat de voz)
function wake(room, pid) {
  for (const pl of [...room.pollers]) {
    if (pl.pid !== pid) continue;
    room.pollers.delete(pl);
    clearTimeout(pl.timer);
    const p = room.seats.find(x => x && x.id === pid);
    if (p) p.polling = Math.max(0, p.polling - 1);
    reply(room, pl);
  }
}

function maybeResume(room) {
  if ((room.started || room.isPublic) && (room.phase === 'waiting' || room.phase === 'lobby')) {
    if (room.isPublic) manageBots(room);
    const el = players(room).filter(p => p.chips > 0 && !p.sitOut && !p.left);
    if (el.length >= 2) { room.started = true; clearTimeout(room.timers.next); room.timers.next = setTimeout(() => startHand(room), T(1500)); }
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
  if (!p.bot) addLog(room, why === 'kick' ? `🚪 ${p.name} fue sacado de la mesa` : why === 'away' ? `💤 ${p.name} se desconectó y dejó la mesa` : `👋 ${p.name} salió de la mesa`);
  cashOut(p);
  room.sig.delete(p.id);
  const mq = room.music.queue.findIndex(x => x.pid === p.id);
  if (mq >= 0) room.music.queue.splice(mq, 1);
  if (p.inHand && room.phase !== 'lobby' && room.phase !== 'waiting') { p.left = true; p.sitOut = true; }
  else room.seats[p.seat] = null;
  for (const o of players(room)) if (o.voice && o !== p) pushSig(room, o.id, { from: p.id, data: { bye: true } });
  ensureHost(room);
  if (!humans(room).length) closeRoom(room);
}
function closeRoom(room) {
  clearAll(room);
  clearTimeout(room.music.timer);
  for (const p of players(room)) if (!p.bot) cashOut(p);
  rooms.delete(room.code);
}
function pushSig(room, pid, msg) {
  if (!room.sig.has(pid)) room.sig.set(pid, []);
  const q = room.sig.get(pid);
  q.push(msg);
  if (q.length > 200) q.splice(0, q.length - 200);
}

// Sentar a un usuario en una mesa (cobra la entrada de su cuenta)
function seatUser(room, u, buyin) {
  const old = players(room).find(p => p.uid === u.id && !p.left);
  if (old) return { player: old };
  if (u.table && u.table !== room.code) {
    const r0 = rooms.get(u.table);
    const p0 = r0 && players(r0).find(p => p.uid === u.id && !p.left);
    if (p0) { removePlayer(r0, p0, 'leave'); if (rooms.has(r0.code)) broadcast(r0); }
    else { u.chips += u.tableStack; u.tableStack = 0; u.table = null; }
  }
  const { min, max } = room.settings;
  let amt = Math.floor(Number(buyin) || 0);
  if (!amt) amt = Math.min(max, u.chips, room.settings.bb * 100);
  amt = Math.min(amt, max, u.chips);
  if (amt < min) return { error: `Necesitas al menos ${fmt(min)} fichas para esta mesa (tienes ${fmt(u.chips)})` };
  if (room.tier && level(u) < TIERS[room.tier].lvl) return { error: `Esta mesa es desde el nivel ${TIERS[room.tier].lvl}` };
  if (room.isPublic && players(room).filter(p => !p.bot).length >= MAX_SEATS) return { error: 'La mesa está llena' };
  if (!room.seats.some(s => !s)) {
    const bot = players(room).find(p => p.bot && !p.inHand);
    if (bot) room.seats[bot.seat] = null;
    else return { error: 'La mesa está llena (máximo 8)' };
  }
  const p = makePlayer(room, { user: u, chips: amt });
  u.chips -= amt; u.tableStack = amt; u.table = room.code;
  store.save(u);
  addLog(room, `👋 ${p.name} se sentó con ${fmt(amt)} fichas`);
  ensureHost(room);
  maybeResume(room);
  broadcast(room);
  return { player: p };
}

function findPublic(tier) {
  const cand = [...rooms.values()].filter(r => r.isPublic && r.tier === tier && players(r).filter(p => !p.bot).length < 6);
  cand.sort((a, b) => humans(b).length - humans(a).length);
  return cand[0] || createRoom({ ...TIERS[tier], tier, isPublic: true, name: `${TIERS[tier].emoji} ${TIERS[tier].name}` });
}

// ───────────────────────── Comandos ─────────────────────────
async function handle(body) {
  const cmd = String(body.cmd || '');
  const a = authCmd(cmd, body);
  if (a) return a;
  if (cmd === 'restore') return restoreCmd(body);
  const u = userFromToken(body.auth);
  if (!u) return { error: 'Tu sesión terminó, vuelve a entrar', auth: false };

  // ── Cuenta ──
  switch (cmd) {
    case 'backup': return { b: backupOf(u), rev: u.rev || 0, photoV: u.photo ? u.photoV : 0, photo: body.withPhoto && u.photo ? u.photo : undefined };
    case 'me': return { me: account(u), tiers: Object.values(TIERS), blinds: PRIVATE_BLINDS, throws: THROWS, gifts: GIFTS, ice: iceServers() };
    case 'daily': {
      if (u.lastDaily === today()) return { error: 'Ya cobraste tu bono de hoy, vuelve mañana' };
      const amt = dailyAmount(level(u));
      u.chips += amt; u.lastDaily = today(); store.save(u);
      return { me: account(u), got: amt };
    }
    case 'rescue': {
      if (u.chips + u.tableStack >= 200) return { error: 'Todavía tienes fichas' };
      if (Date.now() - (u.lastRescue || 0) < RESCUE_MS) return { error: 'El rescate se puede pedir cada 2 horas' };
      u.chips += RESCUE; u.lastRescue = Date.now(); store.save(u);
      return { me: account(u), got: RESCUE };
    }
    case 'profile': {
      if (body.name !== undefined) { const n = cleanName(body.name); if (n) u.name = n; }
      if (AVATARS.includes(body.avatar)) u.avatar = body.avatar;
      if (body.photo !== undefined) {
        if (body.photo) { const ph = decodePhoto(body.photo); if (!ph) return { error: 'Esa foto no se pudo usar, prueba con otra' }; u.photo = ph; }
        else u.photo = null;
        u.photoV = (u.photoV || 0) + 1;
      }
      store.save(u);
      for (const r of rooms.values()) for (const p of players(r)) if (p.uid === u.id) { p.name = u.name; p.avatar = u.avatar; broadcast(r); }
      return { me: account(u) };
    }
    case 'password': {
      if (hashPass(body.old, u.salt) !== u.hash) return { error: 'La contraseña actual no es correcta' };
      if (String(body.pass || '').length < 4) return { error: 'La nueva contraseña debe tener al menos 4 caracteres' };
      u.salt = crypto.randomBytes(16).toString('hex'); u.hash = hashPass(body.pass, u.salt); u.tokV++;
      store.save(u);
      return { auth: sign(u), me: account(u) };
    }
    case 'lobbies': {
      const out = {};
      for (const t of Object.keys(TIERS)) {
        const rs = [...rooms.values()].filter(r => r.isPublic && r.tier === t);
        out[t] = { tables: rs.length, players: rs.reduce((a, r) => a + humans(r).length, 0) };
      }
      return { lobbies: out, online: [...rooms.values()].reduce((a, r) => a + humans(r).length, 0) };
    }
    case 'ranking': {
      const list = [...store.users.values()].map(x => ({ ...publicUser(x), total: x.chips + x.tableStack })).sort((a, b) => b.total - a.total).slice(0, 30);
      return { ranking: list };
    }
    case 'user': {
      const x = store.users.get(String(body.uid || ''));
      return x ? { user: { ...publicUser(x), total: x.chips + x.tableStack } } : { error: 'No existe' };
    }
    case 'search': {
      try { return { results: await music.search(body.q) }; } catch (e) { return { error: 'No pude buscar ahorita, intenta de nuevo' }; }
    }
    case 'play': {
      const tier = TIERS[body.tier] ? body.tier : 'novato';
      if (level(u) < TIERS[tier].lvl) return { error: `Esta mesa se desbloquea en el nivel ${TIERS[tier].lvl}` };
      const room = findPublic(tier);
      const r = seatUser(room, u, body.buyin);
      if (r.error) { if (!humans(room).length) closeRoom(room); return { error: r.error }; }
      return { code: room.code };
    }
    case 'create': {
      const bl = PRIVATE_BLINDS.find(b => b[0] === +body.sb) || PRIVATE_BLINDS[1];
      const room = createRoom({ sb: bl[0], bb: bl[1], min: bl[1] * 20, max: bl[1] * 200, name: `Mesa de ${u.name}` });
      const r = seatUser(room, u, body.buyin);
      if (r.error) { rooms.delete(room.code); return { error: r.error }; }
      room.hostId = r.player.id;
      addLog(room, `🃏 ${u.name} abrió la mesa ${room.code}`);
      return { code: room.code };
    }
    case 'peek': {
      const room = rooms.get(String(body.code || '').toUpperCase().trim());
      if (!room) return { error: 'Esa mesa no existe (revisa el código)' };
      const seated = players(room).some(p => p.uid === u.id && !p.left);
      return { code: room.code, name: room.name, settings: room.settings, seated, players: humans(room).length, isPublic: room.isPublic };
    }
    case 'join': {
      const room = rooms.get(String(body.code || '').toUpperCase().trim());
      if (!room) return { error: 'Esa mesa ya no existe' };
      const r = seatUser(room, u, body.buyin);
      return r.error ? { error: r.error } : { code: room.code };
    }
  }

  // ── Dentro de una mesa ──
  const room = rooms.get(String(body.code || '').toUpperCase().trim());
  if (!room) return { error: 'Esa mesa ya no existe', gone: true };
  const p = players(room).find(x => x.uid === u.id && !x.left);
  if (!p) return { error: 'Ya no estás en esta mesa', gone: true };
  const isHost = room.hostId === p.id;
  let err = null, extra = {};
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
      if (room.started) { err = 'Ya empezó la partida'; break; }
      const bl = PRIVATE_BLINDS.find(b => b[0] === +body.sb);
      if (bl) { room.settings.sb = bl[0]; room.settings.bb = bl[1]; room.settings.min = bl[1] * 20; room.settings.max = bl[1] * 200; }
      addLog(room, `⚙️ Ciegas ${room.settings.sb}/${room.settings.bb}`);
      break;
    }
    case 'addbot': {
      if (!isHost) { err = 'Solo el anfitrión'; break; }
      const b = addBot(room);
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
    case 'sitout': p.sitOut = true; addLog(room, `☕ ${p.name} se toma un descanso`); break;
    case 'back': p.sitOut = false; p.timeouts = 0; addLog(room, `🔥 ${p.name} regresó al juego`); maybeResume(room); break;
    case 'rebuy': {
      if (p.chips > 0) { err = 'Todavía tienes fichas'; break; }
      if (p.inHand && BETTING.includes(room.phase) && !p.folded) { err = 'Espera a que termine la mano'; break; }
      const { min, max } = room.settings;
      let amt = Math.min(Math.floor(Number(body.amount) || Math.min(max, room.settings.bb * 100)), max, u.chips);
      if (amt < min) { err = `No te alcanza: necesitas ${fmt(min)} fichas en tu cuenta`; break; }
      u.chips -= amt; p.chips = amt; u.tableStack = amt; store.save(u);
      p.lastAction = 'Recompró';
      addLog(room, `💰 ${p.name} recompró ${fmt(amt)} fichas`);
      maybeResume(room);
      break;
    }
    case 'leave': removePlayer(room, p, 'leave'); if (rooms.has(room.code)) broadcast(room); return { ok: true, me: account(u) };
    case 'chat': {
      const text = String(body.text || '').replace(/[<>]/g, '').trim().slice(0, 140);
      if (!text) break;
      room.chat.push({ n: ++room.chatN, id: p.id, name: p.name, text, ts: Date.now() });
      if (room.chat.length > 60) room.chat.shift();
      break;
    }
    case 'show': {
      if (room.phase !== 'showdown' || !p.inHand || !p.hole.length) { err = 'Solo puedes mostrar al terminar la mano'; break; }
      if (!p.shown) { p.shown = true; addLog(room, `👀 ${p.name} mostró sus cartas`); anim(room, { t: 'show', to: p.seat }); }
      break;
    }
    case 'throw': case 'gift': {
      const list = cmd === 'throw' ? THROWS : GIFTS;
      const it = list[body.item];
      const t = players(room).find(x => x.id === body.to && !x.left);
      if (!it || !t) { err = 'No se pudo'; break; }
      if (t === p && cmd === 'throw') { err = 'No te puedes aventar cosas a ti mismo 😂'; break; }
      if (Date.now() - (p.lastThrow || 0) < 1200) { err = 'Espera tantito'; break; }
      if (u.chips < it.c) { err = `Te faltan fichas en tu cuenta (cuesta ${fmt(it.c)}; las de la mesa no cuentan)`; break; }
      p.lastThrow = Date.now();
      u.chips -= it.c; store.save(u);
      anim(room, { t: cmd, from: p.seat, to: t.seat, item: body.item, e: it.e });
      if (cmd === 'gift') {
        t.gift = it.e;
        const tu = t.uid && store.users.get(t.uid);
        if (tu) { tu.giftsRecv = tu.giftsRecv || {}; tu.giftsRecv[it.e] = (tu.giftsRecv[it.e] || 0) + 1; store.save(tu); }
        addLog(room, `🎁 ${p.name} le regaló ${it.e} ${it.n} a ${t.name}`);
      } else addLog(room, `${it.e} ${p.name} le aventó un ${it.n.toLowerCase()} a ${t.name}`);
      extra.chips = u.chips;
      break;
    }
    case 'givechips': {
      const t = players(room).find(x => x.id === body.to && !x.left);
      const amt = Math.floor(Number(body.amount) || 0);
      if (!t || t.bot || !t.uid || t === p) { err = 'Solo puedes regalar fichas a otros jugadores reales'; break; }
      if (amt < 100) { err = 'El mínimo para regalar es 100'; break; }
      if (u.chips < amt) { err = 'No tienes tantas fichas en tu cuenta'; break; }
      const tu = store.users.get(t.uid);
      u.chips -= amt; tu.chips += amt; store.save(u); store.save(tu);
      anim(room, { t: 'chips', from: p.seat, to: t.seat, amount: amt });
      addLog(room, `💰 ${p.name} le regaló ${fmt(amt)} fichas a ${t.name}`);
      extra.chips = u.chips;
      break;
    }
    case 'music': {
      if (body.action === 'add') err = musicAdd(room, p, body.song || {});
      else if (body.action === 'remove') { const i = room.music.queue.findIndex(x => x.pid === p.id); if (i >= 0) room.music.queue.splice(i, 1); }
      else if (body.action === 'skip') {
        const c = room.music.cur; if (!c) break;
        if (c.pid === p.id || isHost) { addLog(room, `⏭️ ${p.name} cambió la canción`); musicNext(room); }
        else {
          room.music.votes.add(p.id);
          const need = Math.max(1, Math.ceil(humans(room).length / 2));
          if (room.music.votes.size >= need) { addLog(room, '⏭️ La mesa votó por cambiar la canción'); musicNext(room); }
        }
      } else if (body.action === 'broken') {
        const c = room.music.cur;
        if (c && c.vid === body.vid) { addLog(room, `⚠️ "${c.title}" no se puede reproducir aquí, sigue la siguiente`); musicNext(room); }
      }
      break;
    }
    case 'voice': {
      p.voice = !!body.on; p.mic = !!body.mic && p.voice;
      if (!p.voice) for (const o of players(room)) if (o.voice && o !== p) pushSig(room, o.id, { from: p.id, data: { bye: true } });
      break;
    }
    case 'signal': {
      const t = players(room).find(x => x.id === body.to && !x.left);
      if (!t || !body.data) return { ok: true };
      pushSig(room, t.id, { from: p.id, data: body.data });
      wake(room, t.id);
      return { ok: true };
    }
    default: err = 'Comando desconocido';
  }
  if (rooms.has(room.code)) broadcast(room);
  return err ? { error: err } : { ok: true, ...extra };
}

function iceServers() {
  const list = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
  if (process.env.TURN_URL) list.push({ urls: process.env.TURN_URL.split(','), username: process.env.TURN_USER, credential: process.env.TURN_PASS });
  return list;
}

// ───────────────────────── HTTP ─────────────────────────
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST' && url.pathname === '/api') {
    let data = '';
    req.on('data', ch => { data += ch; if (data.length > 300000) req.destroy(); });
    req.on('end', async () => {
      let out;
      try { out = await handle(JSON.parse(data || '{}')); } catch (e) { console.error(e); out = { error: 'Error del servidor' }; }
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(out));
    });
    return;
  }
  if (url.pathname.startsWith('/uphoto/')) {
    const u = store.users.get(url.pathname.split('/')[2]);
    const m = u && u.photo && /^data:(image\/\w+);base64,(.+)$/.exec(u.photo);
    if (!m) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': m[1], 'Cache-Control': 'public, max-age=604800' });
    return res.end(Buffer.from(m[2], 'base64'));
  }
  if (url.pathname === '/poll') {
    // long-polling: funciona a través de cualquier proxy
    const room = rooms.get(String(url.searchParams.get('code') || '').toUpperCase());
    const u = userFromToken(url.searchParams.get('auth'));
    const p = room && u && players(room).find(x => x.uid === u.id && !x.left);
    if (!p) {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify({ gone: true, reason: room ? 'kicked' : 'noroom' }));
    }
    const wasOn = isOnline(p);
    p.lastSeen = Date.now();
    const pl = { res, pid: p.id };
    const q = room.sig.get(p.id);
    if (Number(url.searchParams.get('v')) !== room.version || (q && q.length)) { reply(room, pl); if (!wasOn) broadcast(room); return; }
    p.polling++;
    room.pollers.add(pl);
    pl.timer = setTimeout(() => { if (room.pollers.delete(pl)) { p.polling = Math.max(0, p.polling - 1); reply(room, pl); } }, 25000);
    res.on('close', () => { if (room.pollers.delete(pl)) { clearTimeout(pl.timer); p.polling = Math.max(0, p.polling - 1); } });
    if (!wasOn) broadcast(room);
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

// limpieza: jugadores desconectados mucho tiempo dejan la mesa (sus fichas regresan a su cuenta)
setInterval(() => {
  const now = Date.now();
  for (const room of [...rooms.values()]) {
    for (const p of players(room)) {
      if (p.bot || p.left) continue;
      const busy = p.inHand && !p.folded && BETTING.includes(room.phase);
      if (!busy && p.polling === 0 && now - p.lastSeen > 4 * 60e3) { removePlayer(room, p, 'away'); if (rooms.has(room.code)) broadcast(room); }
    }
    if (rooms.has(room.code) && !humans(room).length) closeRoom(room);
  }
}, 20000);

async function main() {
  await store.init();
  SECRET = store.secret();
  if (process.env.RENDER && !process.env.SECRET && !process.env.DATABASE_URL) console.warn('⚠️  Falta la variable SECRET: los respaldos de cuentas no sobrevivirán un reinicio');
  // Si el servidor se reinició, las fichas que estaban en mesas regresan a cada cuenta
  for (const u of store.users.values()) {
    if (u.tableStack > 0 || u.table) { u.chips += u.tableStack || 0; u.tableStack = 0; u.table = null; store.save(u); }
  }
  server.listen(PORT, () => console.log(`ALEPOKER en http://localhost:${PORT}`));
}
const shutdown = async () => {
  for (const r of [...rooms.values()]) closeRoom(r);
  await store.flush();
  process.exit(0);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

if (require.main === module) main();

module.exports = { eval5, best, cmp, handName, _test: { rooms, createRoom, makePlayer, startHand, act, canRaise, server, main, handle, store } };
