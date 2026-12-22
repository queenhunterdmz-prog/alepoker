'use strict';
// ALEPOKER · Barajas temáticas dibujadas en SVG (sin imágenes externas)
(function () {
  const RL = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };

  // ── Palos (caja 100x100) ──
  const SUIT_PATH = {
    h: '<path d="M50 90C22 68 6 52 6 32 6 17 17 7 30 7c9 0 16 5 20 13 4-8 11-13 20-13 13 0 24 10 24 25 0 20-16 36-44 58z"/>',
    d: '<path d="M50 4 86 50 50 96 14 50z"/>',
    s: '<path d="M50 5C40 24 8 38 8 60c0 13 10 22 22 22 7 0 13-3 17-8-1 10-5 16-13 22h32c-8-6-12-12-13-22 4 5 10 8 17 8 12 0 22-9 22-22C92 38 60 24 50 5z"/>',
    c: '<circle cx="50" cy="29" r="19"/><circle cx="28" cy="60" r="19"/><circle cx="72" cy="60" r="19"/><circle cx="50" cy="52" r="12"/><path d="M45 56c0 17-5 29-13 40h36c-8-11-13-23-13-40z"/>',
  };
  const suit = (s, fill, t = '') => `<g fill="${fill}"${t ? ` transform="${t}"` : ''}>${SUIT_PATH[s]}</g>`;
  const suitOutline = (s, col, w) => `<g fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round">${SUIT_PATH[s]}</g>`;
  const svg = (inner, vb = '0 0 100 100') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${inner}</svg>`;
  const scaleAt = (k, cx = 50, cy = 50) => `translate(${cx - cx * k} ${cy - cy * k}) scale(${k})`;

  // ── Piezas de dibujo reutilizables ──
  function catHead(body, opt = {}) {
    const dark = opt.dark;
    const line = dark ? '#e9e4ef' : '#4a3f52';
    const iris = opt.iris || '#8bd17c';
    let g = `<path d="M14 48 18 10 45 31z" fill="${body}"/><path d="M86 48 82 10 55 31z" fill="${body}"/>`;
    g += `<path d="M22 37 24 20 37 31z" fill="#ffb8c9"/><path d="M78 37 76 20 63 31z" fill="#ffb8c9"/>`;
    g += `<ellipse cx="50" cy="59" rx="38" ry="33" fill="${body}"/>`;
    if (opt.stripes) g += `<path d="M43 30l2 10M50 28v11M57 30l-2 10" stroke="${opt.stripes}" stroke-width="3.2" stroke-linecap="round"/>`;
    g += `<ellipse cx="50" cy="73" rx="15" ry="10" fill="#fff" opacity="${dark ? 0.18 : 0.85}"/>`;
    for (const x of [35, 65]) g += `<ellipse cx="${x}" cy="56" rx="7.5" ry="8.5" fill="${iris}"/><ellipse cx="${x}" cy="56" rx="2.6" ry="7" fill="#1d1a22"/><circle cx="${x + 2.4}" cy="52.5" r="2" fill="#fff"/>`;
    g += `<path d="M46 67h8l-4 5z" fill="#ff7fa5"/><path d="M50 72q-4 5-9 2M50 72q4 5 9 2" stroke="#1d1a22" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    g += `<path d="M29 71 7 67M29 75 8 79M71 71 93 67M71 75 92 79" stroke="${line}" stroke-width="1.6" stroke-linecap="round"/>`;
    return g;
  }
  const crown = (y = 0, fill = '#ffcc33') => `<g transform="translate(0 ${y})"><path d="M30 30 33 8l9 12 8-16 8 16 9-12 3 22z" fill="${fill}" stroke="#b07800" stroke-width="2" stroke-linejoin="round"/><circle cx="42" cy="24" r="2.6" fill="#e8457a"/><circle cx="50" cy="22" r="2.8" fill="#38bdf8"/><circle cx="58" cy="24" r="2.6" fill="#4ade80"/></g>`;
  const bow = (x, y, col, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0-15-10v20z" fill="${col}"/><path d="M0 0 15-10v20z" fill="${col}"/><circle r="4.5" fill="${col}" stroke="#0003" stroke-width="1.5"/></g>`;
  function paw(col) {
    return `<g fill="${col}"><ellipse cx="50" cy="66" rx="24" ry="20"/><circle cx="21" cy="40" r="10"/><circle cx="38" cy="25" r="10.5"/><circle cx="62" cy="25" r="10.5"/><circle cx="79" cy="40" r="10"/></g>`;
  }
  function skull(fill, stroke, eye, extra = '') {
    let g = `<path d="M50 12C26 12 14 30 14 48c0 13 7 21 14 25v13h44V73c7-4 14-12 14-25 0-18-12-36-36-36z" fill="${fill}" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/>`;
    g += extra;
    g += `<path d="M46 66l4-8 4 8z" fill="${stroke}"/>`;
    g += `<path d="M36 78v8M43 78v8M50 78v8M57 78v8M64 78v8" stroke="${stroke}" stroke-width="2.2"/><path d="M30 78h40" stroke="${stroke}" stroke-width="2.2"/>`;
    if (eye) g += `<circle cx="36" cy="50" r="10" fill="${eye}"/><circle cx="64" cy="50" r="10" fill="${eye}"/>`;
    return g;
  }
  function flowerEye(cx, cy, col) {
    let g = '';
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g += `<circle cx="${(cx + Math.cos(a) * 10.5).toFixed(1)}" cy="${(cy + Math.sin(a) * 10.5).toFixed(1)}" r="3.6" fill="${col}"/>`; }
    return g + `<circle cx="${cx}" cy="${cy}" r="9" fill="${col}"/><circle cx="${cx}" cy="${cy}" r="4.5" fill="#ffcf3f"/>`;
  }
  function marigold(cx, cy, k, petal, inner, center) {
    let g = `<g transform="translate(${cx} ${cy}) scale(${k})">`;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g += `<circle cx="${(Math.cos(a) * 24).toFixed(1)}" cy="${(Math.sin(a) * 24).toFixed(1)}" r="11" fill="${petal}"/>`; }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.3; g += `<circle cx="${(Math.cos(a) * 13).toFixed(1)}" cy="${(Math.sin(a) * 13).toFixed(1)}" r="9" fill="${inner}"/>`; }
    return g + `<circle r="8" fill="${center}"/></g>`;
  }
  const bolt = (fill, t = '', stroke = '') => `<path d="M58 6 30 54h17l-9 40 32-52H52z" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="3" stroke-linejoin="round"` : ''}${t ? ` transform="${t}"` : ''}/>`;
  const star4 = (cx, cy, r, fill) => `<path d="M${cx} ${cy - r}L${cx + r * 0.22} ${cy - r * 0.22}L${cx + r} ${cy}L${cx + r * 0.22} ${cy + r * 0.22}L${cx} ${cy + r}L${cx - r * 0.22} ${cy + r * 0.22}L${cx - r} ${cy}L${cx - r * 0.22} ${cy - r * 0.22}z" fill="${fill}"/>`;
  const star5 = (cx, cy, r, fill, stroke = '') => {
    let d = '';
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); }
    return `<path d="${d}z" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="3" stroke-linejoin="round"` : ''}/>`;
  };
  const letterPanel = (L, col, font, tint) => `<rect x="9" y="5" width="82" height="90" rx="9" fill="${tint}" stroke="${col}" stroke-width="2.4"/><rect x="14" y="10" width="72" height="80" rx="6" fill="none" stroke="${col}" stroke-width="1" opacity=".5"/><text x="50" y="72" text-anchor="middle" font-family="${font}" font-weight="700" font-size="60" fill="${col}">${L}</text>`;

  // ── Reversos (caja 100x140) ──
  const backSVG = inner => svg(inner, '0 0 100 140');
  function latticeBack(c1, c2, line, emblem) {
    return backSVG(`<defs><pattern id="l" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H10M0 0V10" stroke="${line}" stroke-width="1.2" opacity=".55"/></pattern><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
      <rect width="100" height="140" fill="url(#g)"/><rect x="6" y="6" width="88" height="128" rx="6" fill="url(#l)" stroke="${line}" stroke-width="1.6"/>
      <circle cx="50" cy="70" r="21" fill="${c2}" stroke="${emblem}" stroke-width="2.4"/>${suit('s', emblem, 'translate(36 56) scale(.28)')}`);
  }
  function scatter(n, seed, fn) { let x = seed, out = ''; const rnd = () => ((x = (x * 9301 + 49297) % 233280) / 233280); for (let i = 0; i < n; i++) out += fn(rnd() * 100, rnd() * 140, rnd()); return out; }

  // ── Definición de barajas ──
  const DECKS = {
    clasica: {
      name: 'Clásica', emoji: '♠️', face: '#fdfbf6', font: "'Oswald',sans-serif",
      ink: { s: '#16181d', c: '#16181d', h: '#c8102e', d: '#c8102e' },
      back: latticeBack('#9b1222', '#5e0a14', '#f3d9a4', '#e8c46a'),
      pip: (s, col) => suit(s, col, scaleAt(0.92)),
      court: (r, s, col) => letterPanel(RL[r], col, "'Playfair Display',Georgia,serif", col + '12') + suit(s, col, 'translate(41 76) scale(.18)'),
      ace: (s, col) => `<circle cx="50" cy="50" r="47" fill="none" stroke="#c9a24c" stroke-width="2"/><circle cx="50" cy="50" r="42" fill="none" stroke="#c9a24c" stroke-width="1" opacity=".6"/>` + suit(s, col, scaleAt(0.72)),
    },
    pro: {
      name: 'Pro 4 colores', emoji: '🎯', face: '#ffffff', font: "'Oswald',sans-serif",
      ink: { s: '#16181d', c: '#15803d', h: '#d0102e', d: '#1d5fd1' },
      back: latticeBack('#1c4f9c', '#0c2a5c', '#cfe0ff', '#ffffff'),
      pip: (s, col) => suit(s, col, scaleAt(0.92)),
      court: (r, s, col) => letterPanel(RL[r], col, "'Oswald',sans-serif", col + '10') + suit(s, col, 'translate(41 76) scale(.18)'),
      ace: (s, col) => suit(s, col, scaleAt(0.95)),
    },
    gatitos: {
      name: 'Gatitos', emoji: '🐱', face: '#fff7fa', font: "'Fredoka',sans-serif",
      ink: { s: '#3d3349', c: '#3d3349', h: '#e8457a', d: '#e8457a' },
      back: backSVG(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb6d3"/><stop offset="1" stop-color="#b9a2ff"/></linearGradient>
        <pattern id="p" width="24" height="24" patternUnits="userSpaceOnUse"><g transform="translate(3 3) scale(.17)" opacity=".5">${paw('#fff')}</g><g transform="translate(15 15) scale(.12)" opacity=".35">${paw('#fff')}</g></pattern></defs>
        <rect width="100" height="140" fill="url(#g)"/><rect width="100" height="140" fill="url(#p)"/><rect x="6" y="6" width="88" height="128" rx="7" fill="none" stroke="#fff" stroke-width="2.2"/>
        <circle cx="50" cy="70" r="25" fill="#fff" opacity=".92"/><g transform="translate(29 50) scale(.42)">${catHead('#3d3349', { dark: true, iris: '#ffd54a' })}</g>`),
      pip: (s, col) => {
        let g = `<path d="M20 32 24 6 43 24z" fill="${col}"/><path d="M80 32 76 6 57 24z" fill="${col}"/>` + suit(s, col, 'translate(7 12) scale(.86)');
        g += `<circle cx="38" cy="52" r="5.5" fill="#fff"/><circle cx="39" cy="53" r="2.8" fill="#2b2233"/><circle cx="62" cy="52" r="5.5" fill="#fff"/><circle cx="63" cy="53" r="2.8" fill="#2b2233"/>`;
        g += `<ellipse cx="29" cy="63" rx="5" ry="3" fill="#ffc2d4" opacity=".9"/><ellipse cx="71" cy="63" rx="5" ry="3" fill="#ffc2d4" opacity=".9"/><path d="M45 62q5 5 10 0" stroke="#2b2233" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
        return g;
      },
      court: (r, s, col) => {
        const look = { h: ['#f39a4a', { stripes: '#c8692a', iris: '#8bd17c' }], d: ['#f2c49a', { stripes: '#d79a6a', iris: '#5bb6e8' }], s: ['#38313f', { dark: true, iris: '#ffd54a' }], c: ['#9aa1ad', { stripes: '#7b828e', iris: '#8bd17c' }] }[s];
        let g = catHead(look[0], look[1]);
        if (r === 13) g += crown(-4);
        if (r === 12) g += bow(73, 24, '#ff5c9a');
        if (r === 11) g += bow(50, 93, col, 0.75);
        return g;
      },
      ace: (s, col) => paw(col),
    },
    rock: {
      name: 'Rock', emoji: '🎸', face: '#f4f0e6', font: "'Bungee',sans-serif",
      ink: { s: '#111111', c: '#111111', h: '#e01e2b', d: '#e01e2b' },
      back: backSVG(`<rect width="100" height="140" fill="#0d0d0f"/>${scatter(14, 7, (x, y, k) => bolt('#e01e2b', `translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${(0.12 + k * 0.1).toFixed(2)}) rotate(${(k * 40 - 20).toFixed(0)})`))}
        <rect x="6" y="6" width="88" height="128" rx="6" fill="none" stroke="#e01e2b" stroke-width="2"/><circle cx="50" cy="70" r="24" fill="#e01e2b"/>${star5(50, 70, 21, '#111')}${bolt('#ffd400', 'translate(37 55) scale(.28)')}`),
      pip: (s, col) => suit(s, col, scaleAt(0.92)) + bolt('#ffd400', 'translate(29 26) scale(.42)', '#0006'),
      court: (r, s, col) => {
        if (r === 11) return skull('#f6f3ea', '#111', col, '<path d="M50 16v12M44 22h12" stroke="' + col + '" stroke-width="3"/>');
        if (r === 12) return `<g transform="rotate(-28 50 50)"><rect x="42" y="44" width="16" height="48" rx="7" fill="#1c1c1f"/><rect x="38" y="40" width="24" height="9" rx="3" fill="#8b8b92"/><circle cx="50" cy="25" r="18" fill="#b9bcc4" stroke="#111" stroke-width="3"/><path d="M36 20h28M34 27h32M37 34h26" stroke="#111" stroke-width="1.6" opacity=".55"/><rect x="45" y="58" width="10" height="5" rx="2" fill="${col}"/></g>${bolt('#ffd400', 'translate(66 4) scale(.3)', '#111')}`;
        // K: guitarra eléctrica
        return `<g transform="rotate(38 50 50)"><rect x="46.5" y="2" width="7" height="50" fill="#6b4423"/><rect x="44" y="0" width="12" height="12" rx="3" fill="#2a1c12"/>
          <path d="M50 46c-8 0-12 4-12 9 0 3-6 3-8 8-4 9 2 21 12 24 6 2 10 0 8 0 4 0 9 1 13-1 10-4 13-16 8-24-2-5-8-5-8-9 0-5-5-7-13-7z" fill="${col}" stroke="#111" stroke-width="2.6"/>
          <path d="M44 62h12M44 70h12" stroke="#111" stroke-width="3"/><rect x="45" y="76" width="10" height="4" fill="#111"/><path d="M48.3 8v74M51.7 8v74" stroke="#ddd" stroke-width=".8"/></g>`;
      },
      ace: (s, col) => `<circle cx="50" cy="50" r="44" fill="${col}"/>${star5(50, 50, 40, '#111')}${bolt('#ffd400', 'translate(25 18) scale(.6)', '#111')}`,
    },
    muertos: {
      name: 'Día de Muertos', emoji: '💀', face: '#fff8ee', font: "'Fredoka',sans-serif",
      ink: { s: '#3a1f5d', c: '#3a1f5d', h: '#e2552b', d: '#e2552b' },
      back: backSVG(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2275"/><stop offset="1" stop-color="#26103f"/></linearGradient></defs><rect width="100" height="140" fill="url(#g)"/>
        ${scatter(12, 11, (x, y, k) => marigold(x, y, 0.12 + k * 0.08, '#ff9f1c', '#ffbf3c', '#d9480f'))}
        <path d="M6 6h88v14l-8 6-8-6-8 6-8-6-8 6-8-6-8 6-8-6-8 6-8-6-8 6z" fill="#e83e8c" opacity=".9"/><rect x="6" y="6" width="88" height="128" rx="6" fill="none" stroke="#ffbf3c" stroke-width="1.8"/>
        <g transform="translate(28 50) scale(.44)">${skull('#fffdf8', '#3a1f5d', '')}${flowerEye(36, 50, '#e83e8c')}${flowerEye(64, 50, '#ff9f1c')}</g>`),
      pip: (s, col) => suit(s, col, scaleAt(0.92)) + `<g fill="#fff" opacity=".9"><circle cx="50" cy="48" r="4"/><circle cx="40" cy="58" r="2.6"/><circle cx="60" cy="58" r="2.6"/><circle cx="50" cy="64" r="2"/></g>`,
      court: (r, s, col) => {
        const deco = `<circle cx="50" cy="28" r="4" fill="#4caf50"/><circle cx="43" cy="31" r="2" fill="${col}"/><circle cx="57" cy="31" r="2" fill="${col}"/><path d="M40 66q10 6 20 0" stroke="${col}" stroke-width="2" fill="none"/>`;
        let g = skull('#fffdf8', '#3a1f5d', '', deco) + flowerEye(36, 50, col) + flowerEye(64, 50, r === 12 ? '#ff9f1c' : col);
        if (r === 13) g += crown(-6);
        if (r === 12) g += marigold(30, 14, 0.28, '#ff9f1c', '#ffbf3c', '#d9480f') + marigold(50, 9, 0.32, '#e83e8c', '#ff7eb6', '#a61e5d') + marigold(70, 14, 0.28, '#ff9f1c', '#ffbf3c', '#d9480f');
        if (r === 11) g += `<rect x="30" y="0" width="40" height="18" rx="2" fill="#1d1230"/><rect x="18" y="16" width="64" height="6" rx="3" fill="#1d1230"/><rect x="30" y="11" width="40" height="5" fill="${col}"/>`;
        return g;
      },
      ace: (s, col) => (s === 'h' || s === 'd') ? marigold(50, 50, 1.25, '#ff9f1c', '#ffbf3c', '#d9480f') : marigold(50, 50, 1.25, '#8e44ad', '#b57edc', '#4a2275'),
    },
    espacio: {
      name: 'Espacio', emoji: '🚀', face: '#f5f8ff', font: "'Oswald',sans-serif",
      ink: { s: '#16245a', c: '#16245a', h: '#ff4d6d', d: '#ff4d6d' },
      back: backSVG(`<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1640"/><stop offset="1" stop-color="#2a1b6e"/></linearGradient></defs><rect width="100" height="140" fill="url(#g)"/>
        ${scatter(40, 3, (x, y, k) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.4 + k * 0.9).toFixed(2)}" fill="#fff" opacity="${(0.4 + k * 0.6).toFixed(2)}"/>`)}
        ${star4(20, 24, 6, '#fff')}${star4(82, 112, 5, '#bcd2ff')}
        <g transform="rotate(-20 50 70)"><path d="M18 70a32 9 0 0 1 64 0" fill="none" stroke="#f2c14e" stroke-width="3"/></g><circle cx="50" cy="70" r="20" fill="#ff7a59"/><path d="M32 63q18 6 36 0M31 74q19 6 38 0" stroke="#ffb199" stroke-width="3" fill="none"/>
        <g transform="rotate(-20 50 70)"><path d="M18 70a32 9 0 0 0 64 0" fill="none" stroke="#f2c14e" stroke-width="3"/></g><rect x="6" y="6" width="88" height="128" rx="6" fill="none" stroke="#7aa2ff" stroke-width="1.6" opacity=".8"/>`),
      pip: (s, col) => `<g transform="rotate(-18 50 50)"><path d="M4 50a46 13 0 0 1 92 0" fill="none" stroke="#f2b134" stroke-width="4"/></g>` + suit(s, col, scaleAt(0.8)) + `<g transform="rotate(-18 50 50)"><path d="M4 50a46 13 0 0 0 92 0" fill="none" stroke="#f2b134" stroke-width="4"/></g>` + star4(84, 16, 9, '#f2b134'),
      court: (r, s, col) => {
        if (r === 11) return `<rect x="47" y="2" width="6" height="14" fill="#16245a"/><circle cx="50" cy="4" r="4" fill="${col}"/><circle cx="50" cy="52" r="38" fill="#e9edf7" stroke="#16245a" stroke-width="3"/><ellipse cx="50" cy="52" rx="27" ry="21" fill="#16245a"/><path d="M33 44q8-10 22-9" stroke="#7aa2ff" stroke-width="4" fill="none" stroke-linecap="round"/>${star4(64, 60, 5, '#fff')}<rect x="30" y="84" width="40" height="8" rx="4" fill="${col}"/>`;
        if (r === 12) return `<g transform="rotate(-20 50 50)"><path d="M4 50a46 13 0 0 1 92 0" fill="none" stroke="#f2b134" stroke-width="5"/></g><circle cx="50" cy="50" r="29" fill="${col}"/><path d="M24 42q26 8 52 0M22 56q28 8 56 0" stroke="#fff" stroke-width="4" fill="none" opacity=".45"/><g transform="rotate(-20 50 50)"><path d="M4 50a46 13 0 0 0 92 0" fill="none" stroke="#f2b134" stroke-width="5"/></g>${star4(14, 14, 7, '#f2b134')}`;
        return `<g transform="rotate(35 50 50)"><path d="M40 70q10 30 20 0z" fill="#ffb020"/><path d="M45 70q5 16 10 0z" fill="#ff5a3c"/><path d="M50 4c14 12 18 34 16 62H34c-2-28 2-50 16-62z" fill="#eef1f7" stroke="#16245a" stroke-width="2.6"/><circle cx="50" cy="34" r="8" fill="#5ac8fa" stroke="#16245a" stroke-width="2.6"/><path d="M34 50 20 74l14-4zM66 50l14 24-14-4z" fill="${col}" stroke="#16245a" stroke-width="2"/></g>`;
      },
      ace: (s, col) => star4(50, 50, 46, col) + star4(50, 50, 18, '#fff') + star4(16, 18, 7, '#f2b134') + star4(84, 82, 6, '#f2b134'),
    },
    neon: {
      name: 'Neón', emoji: '⚡', face: '#0d0b1a', font: "'Bungee',sans-serif", glow: true,
      ink: { s: '#35e0ff', c: '#35e0ff', h: '#ff3ea5', d: '#ff3ea5' },
      back: backSVG(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0633"/><stop offset="1" stop-color="#43095e"/></linearGradient><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff3ea5"/></linearGradient></defs>
        <rect width="100" height="140" fill="url(#g)"/><circle cx="50" cy="66" r="24" fill="url(#s)"/><path d="M26 70h48M27 76h46M29 82h42M33 88h34" stroke="#2a0a47" stroke-width="2.4"/>
        <rect x="0" y="88" width="100" height="52" fill="#1a0633"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M50 88 ${-40 + i * 30} 140" stroke="#35e0ff" stroke-width=".9" opacity=".8"/>`).join('')}${[92, 98, 106, 117, 132].map(y => `<path d="M0 ${y}H100" stroke="#35e0ff" stroke-width=".9" opacity=".8"/>`).join('')}
        <rect x="6" y="6" width="88" height="128" rx="6" fill="none" stroke="#ff3ea5" stroke-width="1.8"/>`),
      pip: (s, col) => `<g transform="${scaleAt(0.84)}">${suitOutline(s, col, 6)}</g>`,
      court: (r, s, col) => `<rect x="10" y="6" width="80" height="88" rx="14" fill="none" stroke="${col}" stroke-width="3.5"/><text x="50" y="74" text-anchor="middle" font-family="'Bungee',sans-serif" font-size="56" fill="none" stroke="${col}" stroke-width="3">${RL[r]}</text>`,
      ace: (s, col) => `<g transform="${scaleAt(0.92)}">${suitOutline(s, col, 5)}</g><g transform="${scaleAt(0.55)}">${suitOutline(s, col === '#35e0ff' ? '#ff3ea5' : '#35e0ff', 5)}</g>`,
    },
  };

  // comillas simples: el valor va dentro de un atributo style="..."
  for (const id in DECKS) DECKS[id].backURL = `url('data:image/svg+xml,${encodeURIComponent(DECKS[id].back).replace(/'/g, '%27')}')`;

  const artCache = new Map();
  function art(deckId, c) {
    const k = deckId + c.r + c.s;
    if (!artCache.has(k)) {
      const d = DECKS[deckId], col = d.ink[c.s];
      const inner = c.r === 14 ? d.ace(c.s, col) : c.r > 10 ? d.court(c.r, c.s, col) : d.pip(c.s, col);
      artCache.set(k, svg(inner));
    }
    return artCache.get(k);
  }
  const smallSuit = (s, col) => svg(suit(s, col));

  // HTML de una carta. c = {r,s} o nada (reverso). opts: {deck, cls, mini}
  function cardHTML(c, opts = {}) {
    const id = DECKS[opts.deck] ? opts.deck : 'clasica';
    const d = DECKS[id];
    const cls = opts.cls || '';
    if (!c || typeof c !== 'object') return `<div class="card back d-${id} ${cls}" style="background-image:${d.backURL};${opts.style || ''}"></div>`;
    const col = d.ink[c.s], r = RL[c.r] || c.r;
    return `<div class="card face d-${id}${d.glow ? ' glow' : ''}${opts.mini ? ' mini' : ''} ${cls}" style="--ink:${col};--face:${d.face};--cf:${d.font}">` +
      `<div class="idx${c.r === 10 ? ' ten' : ''}"><b>${r}</b>${smallSuit(c.s, col)}</div>` +
      (opts.mini ? '' : `<div class="art">${art(id, c)}</div>`) + `</div>`;
  }

  window.ALE_DECKS = DECKS;
  window.cardHTML = cardHTML;
})();
