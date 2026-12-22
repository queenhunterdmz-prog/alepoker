'use strict';
// ALEPOKER · trofeos temáticos dibujados en SVG (oro, plata y bronce)
const TROPHY_INFO = {
  relampago: { name: 'Rayo', full: 'Copa Relámpago', emoji: '⚡' },
  calavera: { name: 'Calavera', full: 'Copa Calavera', emoji: '💀' },
  fuego: { name: 'Fuego', full: 'Copa Fuego Omaha', emoji: '🔥' },
  diamante: { name: 'Diamante', full: 'Gran Premio Diamante', emoji: '💎' },
  semana: { name: 'Campeón', full: 'Campeón de la Semana', emoji: '👑' },
};
const METAL_INFO = {
  oro: { n: 'Oro', place: '1º', stops: ['#fff6c4', '#ffd75a', '#e0a419', '#8a5a00'], glow: '#ffcc33' },
  plata: { n: 'Plata', place: '2º', stops: ['#ffffff', '#e3e8ef', '#a6afba', '#5b636d'], glow: '#d9e6ff' },
  bronce: { n: 'Bronce', place: '3º', stops: ['#ffe0bd', '#e09550', '#a75a22', '#552a0c'], glow: '#ff9a4d' },
};
let _tid = 0;
function trophySVG(key, metal, opts = {}) {
  const id = 't' + (++_tid);
  const M = METAL_INFO[metal] || METAL_INFO.oro, s = M.stops;
  const m = `url(#${id}m)`, md = `url(#${id}d)`;
  const defs = `<defs>
    <linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${s[0]}"/><stop offset=".35" stop-color="${s[1]}"/><stop offset=".7" stop-color="${s[2]}"/><stop offset="1" stop-color="${s[3]}"/></linearGradient>
    <linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s[2]}"/><stop offset="1" stop-color="${s[3]}"/></linearGradient>
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0d10"/><stop offset="1" stop-color="#0b0405"/></linearGradient>
    <radialGradient id="${id}g"><stop offset="0" stop-color="${M.glow}" stop-opacity=".55"/><stop offset="1" stop-color="${M.glow}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="${id}f" cx=".5" cy=".7"><stop offset="0" stop-color="#fff3a0"/><stop offset=".45" stop-color="#ff8a1c"/><stop offset="1" stop-color="#d4141c"/></radialGradient>
    <linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9fdff"/><stop offset=".4" stop-color="#7fe3ff"/><stop offset=".75" stop-color="#2a8fd6"/><stop offset="1" stop-color="#16407a"/></linearGradient>
    <filter id="${id}x" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>`;
  const stroke = `stroke="${s[3]}" stroke-width="1.2" stroke-linejoin="round"`;
  // pedestal común: tallo, perilla y base negra con placa de metal
  const base = `<path d="M52 104h16l5 16H47z" fill="${m}" ${stroke}/>
    <ellipse cx="60" cy="104" rx="13" ry="4.5" fill="${m}" ${stroke}/>
    <rect x="28" y="120" width="64" height="20" rx="3.5" fill="url(#${id}b)" stroke="#5a1a1f" stroke-width="1.2"/>
    <rect x="28" y="120" width="64" height="3.5" rx="1.5" fill="${m}"/>
    <rect x="38" y="127" width="44" height="8" rx="1.6" fill="${m}" ${stroke}/>
    <text x="60" y="133.4" text-anchor="middle" font-family="Montserrat,Arial" font-weight="900" font-size="6" fill="${s[3]}">${M.place} · ${(TROPHY_INFO[key] || {}).name || ''}</text>`;
  const cup = (body = '') => `
    <path d="M30 40c-15 0-15 27 4 30" fill="none" stroke="${m}" stroke-width="6.5" stroke-linecap="round"/>
    <path d="M90 40c15 0 15 27-4 30" fill="none" stroke="${m}" stroke-width="6.5" stroke-linecap="round"/>
    <path d="M28 30h64c0 38-12 62-32 68C40 92 28 68 28 30z" fill="${m}" ${stroke}/>
    <ellipse cx="60" cy="30" rx="32" ry="6.5" fill="${md}" ${stroke}/>
    <ellipse cx="60" cy="30.5" rx="27" ry="4.2" fill="${s[3]}" opacity=".55"/>
    ${body}
    <path d="M38 36c2 24 8 40 16 50" fill="none" stroke="url(#${id}s)" stroke-width="5" stroke-linecap="round" opacity=".7"/>`;
  let art = '';
  if (key === 'relampago') {
    art = cup(`<circle cx="60" cy="58" r="17" fill="#0d2440" stroke="${s[3]}" stroke-width="1.5"/>
      <path d="M64 42L50 61h9l-5 15 15-20h-9l5-14z" fill="#8fe0ff" filter="url(#${id}x)"/>`);
  } else if (key === 'semana') {
    art = `<path d="M42 16l6 8 6-10 6 10 6-10 6 10 6-8-3 14H45z" fill="${m}" ${stroke}/>
      <circle cx="42" cy="15" r="2.4" fill="${m}"/><circle cx="54" cy="12" r="2.4" fill="${m}"/><circle cx="66" cy="12" r="2.4" fill="${m}"/><circle cx="78" cy="15" r="2.4" fill="${m}"/>
      ${cup(`<path d="M60 46l4.2 8.6 9.5 1.4-6.9 6.7 1.6 9.4L60 67.6l-8.4 4.5 1.6-9.4-6.9-6.7 9.5-1.4z" fill="#d4141c" stroke="${s[3]}" stroke-width="1"/>`)}
      ${[0, 1, 2, 3, 4].map(i => `<ellipse cx="${22 - i * 0.5}" cy="${54 + i * 11}" rx="3.2" ry="6.5" transform="rotate(${-35 + i * 12} ${22 - i * 0.5} ${54 + i * 11})" fill="${m}" ${stroke}/>
        <ellipse cx="${98 + i * 0.5}" cy="${54 + i * 11}" rx="3.2" ry="6.5" transform="rotate(${35 - i * 12} ${98 + i * 0.5} ${54 + i * 11})" fill="${m}" ${stroke}/>`).join('')}`;
  } else if (key === 'calavera') {
    art = `<path d="M60 14c-22 0-33 16-33 35 0 13 7 20 13 24v15h40V73c6-4 13-11 13-24 0-19-11-35-33-35z" fill="${m}" ${stroke}/>
      <ellipse cx="47" cy="50" rx="8.5" ry="9.5" fill="#1a0507"/><ellipse cx="73" cy="50" rx="8.5" ry="9.5" fill="#1a0507"/>
      <circle cx="47" cy="50" r="4" fill="#ff8a1c" filter="url(#${id}x)"/><circle cx="73" cy="50" r="4" fill="#ff8a1c" filter="url(#${id}x)"/>
      <path d="M60 60l-4.5 8h9z" fill="#1a0507"/>
      <path d="M46 76v10M53 77v10M60 77v10M67 77v10M74 76v10" stroke="${s[3]}" stroke-width="1.6"/>
      <g fill="#ff4f8b">${[[60, 26], [52, 30], [68, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g><circle cx="60" cy="26" r="1.2" fill="#ffd75a"/>
      <path d="M33 44c-4-1-6 3-3 5M87 44c4-1 6 3 3 5" stroke="#ff4f8b" stroke-width="1.6" fill="none"/>
      <path d="M38 30c4-6 10-9 16-10" fill="none" stroke="url(#${id}s)" stroke-width="4" stroke-linecap="round" opacity=".7"/>
      ${[[30, 118], [90, 118]].map(([x, y]) => `<g transform="translate(${x} ${y})">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse rx="3.4" ry="5.6" transform="rotate(${a}) translate(0 -4.5)" fill="#ff9a1a" stroke="#c45f00" stroke-width=".6"/>`).join('')}<circle r="3" fill="#ffd23a"/></g>`).join('')}`;
  } else if (key === 'fuego') {
    art = `<path d="M60 8c6 18 26 28 25 54-1 22-12 36-25 38-13-2-25-14-25-34 0-15 9-22 12-34 5 9 8 14 10 18 2-15-1-27 3-42z" fill="${m}" ${stroke}/>
      <path d="M60 40c4 10 14 16 13 30-1 12-6 19-13 20-7-1-13-8-13-18 0-8 5-12 7-18 3 5 4 8 5 10 1-8 0-15 1-24z" fill="url(#${id}f)" filter="url(#${id}x)"/>
      <path d="M44 40c0 18 2 32 8 44" fill="none" stroke="url(#${id}s)" stroke-width="4" stroke-linecap="round" opacity=".6"/>`;
  } else if (key === 'diamante') {
    art = `<path d="M38 88q22 18 44 0l-4 14H42z" fill="${m}" ${stroke}/>
      <path d="M44 88l-6-6M76 88l6-6" stroke="${m}" stroke-width="4" stroke-linecap="round"/>
      <path d="M32 42L46 24h28l14 18-28 52z" fill="url(#${id}c)" stroke="#16407a" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M32 42h56M46 24l6 18 8-18 8 18 6-18M52 42l8 52 8-52" fill="none" stroke="#e9fdff" stroke-opacity=".75" stroke-width="1"/>
      <path d="M40 34l8-8" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".9"/>`;
  } else art = cup();
  const sparkle = metal === 'oro' ? `<g fill="#fff" class="tspk"><path d="M100 22l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z"/><path d="M20 30l1.2 3.2 3.2 1.2-3.2 1.2-1.2 3.2-1.2-3.2-3.2-1.2 3.2-1.2z"/></g>` : '';
  return `<svg class="trophy t-${metal} ${opts.cls || ''}" viewBox="0 0 120 145" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Trofeo ${(TROPHY_INFO[key] || {}).full || ''} de ${M.n}">${defs}
    <ellipse cx="60" cy="62" rx="56" ry="58" fill="url(#${id}g)"/>${art}${base}${sparkle}</svg>`;
}
function trophyTitle(k) {
  const [key, metal] = String(k).split(':');
  return `${(TROPHY_INFO[key] || { full: key }).full} · ${(METAL_INFO[metal] || METAL_INFO.oro).n}`;
}
