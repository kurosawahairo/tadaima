/* ============================================================
 * ただいま。 — scene plates. Procedural SVG, no external images.
 * Visual grammar: ink-blue dark, cold rain, lamplight is the only warmth.
 * Important things sit in the upper two thirds; the text lives below.
 * ============================================================ */
(function (root) {
  'use strict';
  let uid = 0;
  const W = 1600, H = 900;

  function wrap(inner, defs, id) {
    return `<svg class="plate-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>${defs}</defs>${inner}</svg>`;
  }
  const lin = (id, x2, y2, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}" stop-opacity="${s[2] == null ? 1 : s[2]}"/>`).join('')}</linearGradient>`;
  const rad = (id, stops, cx = .5, cy = .5, r = .5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}" stop-opacity="${s[2] == null ? 1 : s[2]}"/>`).join('')}</radialGradient>`;
  const blur = (id, d) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${d}"/></filter>`;

  const C = {
    ink: '#090c11', night: '#0e141c', deep: '#131c27', slate: '#1b2532', wall: '#202b39', edge: '#2c394a',
    rain: '#8fa3ba', lamp: '#f3cf92', warm: '#e8a960', amber: '#d48c45', ember: '#c8653a', paper: '#ece6da',
  };

  /* a human silhouette, standing or sitting; rim-lit from one side when asked */
  function bodyPath(x, y, k, sit) {
    if (sit) {
      return `M${x - 20 * k} ${y - 34 * k} C${x - 22 * k} ${y - 52 * k} ${x - 22 * k} ${y - 66 * k} ${x - 17 * k} ${y - 71 * k}`
        + ` C${x - 12 * k} ${y - 75 * k} ${x - 6 * k} ${y - 76 * k} ${x - 4 * k} ${y - 78 * k} L${x + 4 * k} ${y - 78 * k}`
        + ` C${x + 6 * k} ${y - 76 * k} ${x + 12 * k} ${y - 75 * k} ${x + 17 * k} ${y - 71 * k}`
        + ` C${x + 22 * k} ${y - 66 * k} ${x + 22 * k} ${y - 52 * k} ${x + 20 * k} ${y - 34 * k} Z`;
    }
    return `M${x - 4 * k} ${y - 78 * k} L${x + 4 * k} ${y - 78 * k}`
      + ` C${x + 7 * k} ${y - 76 * k} ${x + 15 * k} ${y - 75 * k} ${x + 18 * k} ${y - 71 * k}`
      + ` C${x + 21 * k} ${y - 67 * k} ${x + 21 * k} ${y - 58 * k} ${x + 20.5 * k} ${y - 50 * k}`
      + ` L${x + 19.5 * k} ${y - 39 * k} L${x + 16 * k} ${y - 39 * k} L${x + 15.5 * k} ${y - 47 * k}`
      + ` L${x + 13 * k} ${y - 38 * k} L${x + 11 * k} ${y} L${x + 2.5 * k} ${y} L${x + .8 * k} ${y - 36 * k}`
      + ` L${x - .8 * k} ${y - 36 * k} L${x - 2.5 * k} ${y} L${x - 11 * k} ${y} L${x - 13 * k} ${y - 38 * k}`
      + ` L${x - 15.5 * k} ${y - 47 * k} L${x - 16 * k} ${y - 39 * k} L${x - 19.5 * k} ${y - 39 * k} L${x - 20.5 * k} ${y - 50 * k}`
      + ` C${x - 21 * k} ${y - 58 * k} ${x - 21 * k} ${y - 67 * k} ${x - 18 * k} ${y - 71 * k}`
      + ` C${x - 15 * k} ${y - 75 * k} ${x - 7 * k} ${y - 76 * k} ${x - 4 * k} ${y - 78 * k} Z`;
  }
  function figure(x, y, h, o = {}) {
    const k = h / 100, f = o.fill || '#07090d', op = o.op == null ? .94 : o.op;
    const shape = `<ellipse cx="${x}" cy="${y - 88.5 * k}" rx="${8.6 * k}" ry="${10.6 * k}"/><path d="${bodyPath(x, y, k, o.sit)}"/>`;
    let rim = '';
    if (o.rim) {
      const dx = (o.rim > 0 ? 1.6 : -1.6) * k;
      rim = `<g fill="${o.rimColor || C.lamp}" opacity=".42" transform="translate(${dx} ${-.6 * k})" style="filter:blur(${Math.max(.6, k * .5)}px)">${shape}</g>`;
    }
    return `<g>${rim}<g fill="${f}" opacity="${op}">${shape}</g></g>`;
  }
  function umbrellaFigure(x, y, h, o = {}) {
    const k = h / 100, c = o.um || '#0b0f15';
    const um = `<path d="M${x - 48 * k} ${y - 102 * k} Q${x - 46 * k} ${y - 146 * k} ${x} ${y - 150 * k} Q${x + 46 * k} ${y - 146 * k} ${x + 48 * k} ${y - 102 * k} Q${x + 36 * k} ${y - 108 * k} ${x + 24 * k} ${y - 102 * k} Q${x + 12 * k} ${y - 108 * k} ${x} ${y - 102 * k} Q${x - 12 * k} ${y - 108 * k} ${x - 24 * k} ${y - 102 * k} Q${x - 36 * k} ${y - 108 * k} ${x - 48 * k} ${y - 102 * k} Z" fill="${c}"/>`
      + `<line x1="${x}" y1="${y - 102 * k}" x2="${x + 3 * k}" y2="${y - 58 * k}" stroke="${c}" stroke-width="${1.8 * k}"/>`;
    return figure(x, y, h, o) + um;
  }

  /* the cast-iron street lamp that the café was named after */
  function streetLamp(x, base, h, P, on = true) {
    const top = base - h;
    return `
      <g>
        ${on ? `<ellipse cx="${x}" cy="${top + 18}" rx="${h * .9}" ry="${h * .75}" fill="url(#${P}glow)" />` : ''}
        ${on ? `<ellipse cx="${x}" cy="${base + 6}" rx="${h * .55}" ry="${h * .09}" fill="url(#${P}pool)" />` : ''}
        <rect x="${x - 4}" y="${top + 30}" width="8" height="${h - 30}" fill="#06080b"/>
        <rect x="${x - 11}" y="${base - 22}" width="22" height="22" fill="#06080b"/>
        <path d="M${x - 22} ${top + 30} L${x + 22} ${top + 30} L${x + 14} ${top} L${x - 14} ${top} Z" fill="${on ? C.lamp : '#3a4350'}" opacity="${on ? .96 : .6}"/>
        <path d="M${x - 26} ${top + 30} L${x + 26} ${top + 30} L${x + 22} ${top + 36} L${x - 22} ${top + 36} Z" fill="#06080b"/>
        <path d="M${x - 16} ${top} L${x + 16} ${top} L${x} ${top - 16} Z" fill="#06080b"/>
      </g>`;
  }

  function flowers(kind, x, y) {
    if (!kind || kind === 'none') return '';
    const bunch = (bx, col) => `<g><path d="M${bx - 10} ${y} L${bx} ${y - 34} L${bx + 10} ${y}" fill="#1a2a22"/>${[0, 1, 2, 3, 4].map(i => `<circle cx="${bx - 9 + i * 4.5}" cy="${y - 34 - (i % 2) * 6}" r="5" fill="${col}" opacity=".85"/>`).join('')}</g>`;
    let s = bunch(x, '#e9e4da');
    if (kind === 'coffee') s += `<rect x="${x + 16}" y="${y - 18}" width="10" height="18" rx="2" fill="#7a5a3a"/>`;
    if (kind === 'two') s += bunch(x + 26, '#ddd6ca');
    if (kind === 'frame') s += `<rect x="${x + 16}" y="${y - 28}" width="22" height="28" fill="#2a2018" stroke="#b99a6a" stroke-width="2"/><rect x="${x + 20}" y="${y - 24}" width="14" height="20" fill="#e8dcc6" opacity=".75"/>`;
    return `<g opacity=".95">${s}</g>`;
  }

  /* ---------- plates ---------- */
  const P = {};

  P.black = () => wrap(`<rect width="${W}" height="${H}" fill="#050608"/>`, '');

  function nightStreetBase(p, o = {}) {
    const defs = lin(p + 'sky', 0, 1, [[0, '#0d141d'], [.55, '#0b1017'], [1, '#07090c']])
      + rad(p + 'glow', [[0, C.lamp, .55], [.35, C.lamp, .16], [1, C.lamp, 0]])
      + rad(p + 'pool', [[0, C.lamp, .42], [1, C.lamp, 0]])
      + lin(p + 'wet', 0, 1, [[0, '#0e141c'], [1, '#05070a']])
      + blur(p + 'b2', 2) + blur(p + 'b8', 8);
    return defs;
  }

  P.lamp_lot = (o = {}) => {
    const p = 'p' + (++uid);
    const defs = nightStreetBase(p);
    const shops = [0, 230, 430].map((x, i) => `<rect x="${x}" y="${250 + i * 18}" width="${200 - i * 10}" height="${400 - i * 18}" fill="${i % 2 ? '#111924' : '#0f161f'}"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(j => `<line x1="${x + 10}" y1="${420 + j * 22}" x2="${x + 190 - i * 10}" y2="${420 + j * 22}" stroke="#17212d" stroke-width="3"/>`).join('')}`).join('');
    const lot = [0, 1, 2, 3, 4].map(i => `<path d="M${820 + i * 150} 900 L${880 + i * 120} 650" stroke="#c9ced6" stroke-width="4" opacity=".16"/>`).join('');
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}sky)"/>
      ${shops}
      <rect x="640" y="300" width="960" height="350" fill="#0a0f15"/>
      <path d="M640 640 L1600 640 L1600 900 L0 900 L0 650 Z" fill="url(#${p}wet)"/>
      ${lot}
      <line x1="660" y1="560" x2="1600" y2="545" stroke="#1d2733" stroke-width="2"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(i => `<line x1="${680 + i * 60}" y1="548" x2="${680 + i * 60}" y2="${600}" stroke="#1d2733" stroke-width="2"/>`).join('')}
      ${streetLamp(1060, 660, 420, p)}
      <rect x="1056" y="660" width="8" height="200" fill="${C.lamp}" opacity=".07" filter="url(#${p}b8)"/>
      ${flowers(o.flowers, 1092, 662)}
    `, defs);
  };

  P.lamp_cafe = (o = {}) => {
    const p = 'p' + (++uid);
    const defs = nightStreetBase(p) + rad(p + 'win', [[0, C.warm, .9], [.7, C.amber, .55], [1, C.amber, .2]]) + blur(p + 'b14', 14);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}sky)"/>
      <rect x="0" y="260" width="520" height="400" fill="#0f161f"/>
      <rect x="560" y="220" width="760" height="440" fill="#151c25"/>
      <rect x="560" y="210" width="760" height="14" fill="#0b1016"/>
      <rect x="610" y="360" width="300" height="200" fill="url(#${p}win)" opacity=".85"/>
      <rect x="610" y="360" width="300" height="200" fill="none" stroke="#0a0d12" stroke-width="10"/>
      <line x1="760" y1="360" x2="760" y2="560" stroke="#0a0d12" stroke-width="6"/>
      <rect x="960" y="380" width="120" height="280" fill="url(#${p}win)" opacity=".55"/>
      <rect x="960" y="380" width="120" height="280" fill="none" stroke="#0a0d12" stroke-width="8"/>
      <rect x="1130" y="360" width="150" height="200" fill="url(#${p}win)" opacity=".7"/>
      <rect x="1130" y="360" width="150" height="200" fill="none" stroke="#0a0d12" stroke-width="10"/>
      <rect x="690" y="270" width="210" height="58" fill="#0b0f14" stroke="${o.hub ? '#221d17' : '#3b3326'}" stroke-width="2"/>
      <text x="795" y="310" text-anchor="middle" font-family="'Hiragino Mincho ProN','Yu Mincho','Noto Serif CJK JP',serif" font-size="30" fill="${C.lamp}" opacity="${o.hub ? .16 : .9}" letter-spacing="10">めぐり</text>
      <rect x="560" y="560" width="760" height="120" fill="${C.warm}" opacity=".06" filter="url(#${p}b14)"/>
      <path d="M0 650 L1600 650 L1600 900 L0 900 Z" fill="url(#${p}wet)"/>
      <rect x="610" y="660" width="300" height="160" fill="${C.warm}" opacity=".08" filter="url(#${p}b14)"/>
      ${streetLamp(1420, 680, 440, p)}
      ${flowers(o.flowers, 1452, 682)}
    `, defs);
  };

  P.train = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 'in', 0, 1, [[0, '#121922'], [1, '#0a0e13']]) + lin(p + 'win', 0, 1, [[0, '#0b1119'], [1, '#111a25']])
      + rad(p + 'ph', [[0, '#cfe0f5', .5], [1, '#cfe0f5', 0]]) + blur(p + 'b3', 3) + blur(p + 'b10', 10);
    const drops = Array.from({ length: 90 }, (_, i) => { const x = 180 + (i * 137) % 1240, y = 170 + (i * 89) % 300, r = 2 + (i % 4); return `<circle cx="${x}" cy="${y}" r="${r}" fill="#9fb3c9" opacity="${.12 + (i % 5) * .04}"/>`; }).join('');
    const streaks = Array.from({ length: 26 }, (_, i) => { const x = 200 + (i * 53) % 1200; return `<path d="M${x} ${170 + (i * 31) % 120} q4 60 -2 ${120 + (i % 3) * 40}" stroke="#9fb3c9" stroke-width="1.4" fill="none" opacity=".14"/>`; }).join('');
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}in)"/>
      <rect x="140" y="150" width="1320" height="340" rx="18" fill="url(#${p}win)"/>
      <g filter="url(#${p}b10)">${[0, 1, 2, 3, 4].map(i => `<circle cx="${300 + i * 260}" cy="${380 - (i % 2) * 40}" r="${16 + (i % 3) * 6}" fill="${i % 2 ? '#d9a55e' : '#8fb1d1'}" opacity=".18"/>`).join('')}</g>
      ${drops}${streaks}
      <rect x="140" y="150" width="1320" height="340" rx="18" fill="none" stroke="#1f2a37" stroke-width="10"/>
      <rect x="0" y="40" width="${W}" height="8" fill="#1c2531"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<g opacity=".85"><line x1="${190 + i * 175}" y1="48" x2="${190 + i * 175}" y2="${92 + (i % 2) * 6}" stroke="#2a3542" stroke-width="3"/><path d="M${174 + i * 175} ${96 + (i % 2) * 6} a16 14 0 1 0 32 0 a16 14 0 1 0 -32 0" fill="none" stroke="#3a4757" stroke-width="5"/></g>`).join('')}
      <rect x="0" y="520" width="${W}" height="380" fill="#0a0d12"/>
      <rect x="0" y="560" width="${W}" height="70" rx="10" fill="#141b24"/><rect x="0" y="560" width="${W}" height="6" fill="#1e2834"/>
      <rect x="0" y="512" width="${W}" height="14" fill="#18212c"/>
      ${figure(980, 470, 210, { op: .22, fill: '#9fb3c9', filter: `url(#${p}b3)` })}
      <ellipse cx="820" cy="760" rx="160" ry="90" fill="url(#${p}ph)"/>
      <rect x="770" y="700" width="96" height="150" rx="10" fill="#0d1218" stroke="#2a3644" stroke-width="3"/>
      <rect x="778" y="712" width="80" height="118" rx="4" fill="#bcd2ea" opacity=".22"/>
    `, defs);
  };

  P.kitchen = (o = {}) => {
    const p = 'p' + (++uid);
    const defs = lin(p + 'w', 0, 1, [[0, '#2a221a'], [1, '#120f0c']]) + rad(p + 'l', [[0, C.warm, .5], [1, C.warm, 0]]) + rad(p + 'st', [[0, '#f2e6d2', .35], [1, '#f2e6d2', 0]]) + blur(p + 'b6', 6) + blur(p + 'b16', 16);
    const ledgerOnShelf = o.ledger !== 'counter';
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}w)"/>
      <ellipse cx="560" cy="160" rx="520" ry="300" fill="url(#${p}l)"/>
      <rect x="1180" y="0" width="420" height="900" fill="#17120e"/>
      <rect x="1180" y="0" width="12" height="900" fill="#0d0a08"/>
      ${[0, 1, 2].map(i => `<rect x="1210" y="${190 + i * 120}" width="330" height="10" fill="#3a2e22"/>`).join('')}
      ${[0, 1, 2, 3].map(i => `<rect x="${1230 + i * 40}" y="${150}" width="26" height="40" rx="4" fill="#5d4a35" opacity=".8"/>`).join('')}
      ${ledgerOnShelf ? `<g><rect x="1420" y="236" width="70" height="74" fill="#0b0a09"/><rect x="1420" y="236" width="9" height="74" fill="#6b2b22"/><rect x="1412" y="230" width="88" height="86" fill="${C.lamp}" opacity=".05" filter="url(#${p}b6)"/></g>` : ''}
      <text x="1250" y="880" font-size="18" fill="#3a2e22" font-family="sans-serif" opacity=".0">.</text>
      <rect x="140" y="470" width="700" height="40" fill="#2b2119"/>
      <rect x="140" y="510" width="700" height="390" fill="#120e0b"/>
      <rect x="380" y="380" width="150" height="100" rx="10" fill="#3b3a38"/>
      <rect x="370" y="372" width="170" height="14" rx="6" fill="#4a4844"/>
      <g filter="url(#${p}b16)" class="steam">${[0, 1, 2].map(i => `<ellipse cx="${430 + i * 30}" cy="${300 - i * 40}" rx="${60 + i * 20}" ry="${40 + i * 10}" fill="url(#${p}st)"/>`).join('')}</g>
      ${figure(640, 540, 300, { rim: 1 })}
      <rect x="860" y="190" width="300" height="210" fill="#2a2016"/>
      <rect x="870" y="200" width="280" height="190" fill="${C.warm}" opacity=".18"/>
      ${figure(1010, 400, 150, { sit: true, op: .7 })}
      ${!ledgerOnShelf ? `<g><rect x="880" y="430" width="74" height="60" fill="#0b0a09" transform="rotate(-6 917 460)"/><rect x="880" y="430" width="9" height="60" fill="#6b2b22" transform="rotate(-6 917 460)"/></g>` : ''}
    `, defs);
  };

  P.window = (o = {}) => {
    const p = 'p' + (++uid);
    const day = !!o.day;
    const defs = lin(p + 'g', 0, 1, day ? [[0, '#6f7780'], [1, '#4f565e']] : [[0, '#0c131c'], [1, '#121b26']])
      + rad(p + 'bk', [[0, C.lamp, .55], [1, C.lamp, 0]]) + lin(p + 'in', 0, 1, [[0, '#24201b'], [1, '#100d0b']]) + blur(p + 'b18', 18) + blur(p + 'b3', 3);
    const drops = Array.from({ length: 70 }, (_, i) => `<circle cx="${260 + (i * 151) % 1080}" cy="${90 + (i * 97) % 420}" r="${2 + i % 4}" fill="${day ? '#e4ebf2' : '#9fb3c9'}" opacity="${.12 + (i % 4) * .05}"/>`).join('');
    const who = o.who;
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}in)"/>
      <rect x="220" y="60" width="1160" height="500" fill="url(#${p}g)"/>
      ${day ? '' : `<g filter="url(#${p}b18)"><circle cx="1110" cy="230" r="70" fill="url(#${p}bk)"/><rect x="1104" y="250" width="12" height="320" fill="#05070a" opacity=".6"/></g>`}
      ${day ? `<rect x="220" y="60" width="1160" height="500" fill="#d9b98a" opacity=".1"/>` : drops}
      <rect x="220" y="60" width="1160" height="500" fill="none" stroke="#0b0907" stroke-width="22"/>
      <line x1="800" y1="60" x2="800" y2="560" stroke="#0b0907" stroke-width="14"/>
      <rect x="0" y="600" width="${W}" height="300" fill="#0d0b09"/>
      <ellipse cx="800" cy="690" rx="420" ry="70" fill="#2a2119"/>
      <rect x="620" y="640" width="70" height="44" rx="6" fill="#d9cfbf" opacity=".85"/><path d="M690 652 q24 2 8 22 h-8" fill="none" stroke="#d9cfbf" stroke-width="6" opacity=".85"/>
      ${[0, 1, 2, 3, 4].map(i => `<rect x="${880 + i * 16}" y="${650 - (i % 2) * 4}" width="6" height="34" rx="2" fill="#efe9de" opacity=".8" transform="rotate(${-8 + i * 4} ${883 + i * 16} 667)"/>`).join('')}
      ${who === 'M' ? figure(470, 660, 230, { sit: true, op: .95, rim: 1 }) : ''}
      ${who === 'R' ? figure(1130, 660, 240, { sit: true, op: .95, rim: -1 }) : ''}
    `, defs);
  };

  P.backdoor = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 'a', 0, 1, [[0, '#0b1118'], [1, '#06080b']]) + rad(p + 'd', [[0, C.warm, .8], [1, C.warm, 0]]) + blur(p + 'b10', 10);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}a)"/>
      <rect x="0" y="0" width="560" height="900" fill="#0b1016"/>
      ${Array.from({ length: 18 }, (_, i) => `<line x1="20" y1="${120 + i * 34}" x2="540" y2="${120 + i * 34}" stroke="#141c26" stroke-width="5"/>`).join('')}
      <rect x="980" y="80" width="620" height="820" fill="#0f141b"/>
      <rect x="1080" y="230" width="230" height="470" fill="#2a1d12"/>
      <rect x="1080" y="230" width="230" height="470" fill="${C.warm}" opacity=".45"/>
      <ellipse cx="1195" cy="700" rx="320" ry="60" fill="url(#${p}d)" opacity=".5"/>
      <rect x="1060" y="210" width="270" height="22" fill="#05070a"/>
      ${figure(1010, 700, 330, { rim: 1 })}
      <rect x="984" y="560" width="38" height="26" rx="4" fill="#05070a"/><circle cx="1003" cy="573" r="8" fill="#20262e"/>
      <path d="M0 760 L1600 720 L1600 900 L0 900 Z" fill="#070a0e"/>
    `, defs);
  };

  P.lamp2016 = (o = {}) => {
    const p = 'p' + (++uid);
    const defs = nightStreetBase(p) + rad(p + 'win', [[0, C.warm, .95], [.7, C.amber, .6], [1, C.amber, .25]]) + blur(p + 'b12', 12);
    const v = o.view || 'renMisaki';
    let inWin = '';
    if (v === 'renMisaki') inWin = figure(700, 560, 150, { sit: true }) + figure(860, 560, 150, { sit: true });
    if (v === 'renAlone') inWin = figure(780, 560, 150, { sit: true });
    if (v === 'misakiOnly') inWin = figure(720, 560, 150, { sit: true });
    if (v === 'fatherOnly') inWin = figure(1040, 560, 120, { op: .6 });
    const door = v === 'renOut' ? figure(1010, 690, 230, { rim: -1 }) : '';
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}sky)"/>
      <rect x="440" y="250" width="900" height="420" fill="#141b24"/>
      <rect x="440" y="240" width="900" height="14" fill="#0a0e13"/>
      <rect x="560" y="400" width="380" height="180" fill="url(#${p}win)"/>
      ${inWin}
      <rect x="560" y="400" width="380" height="180" fill="none" stroke="#0a0d12" stroke-width="10"/>
      <rect x="980" y="430" width="120" height="240" fill="url(#${p}win)" opacity="${v === 'renOut' ? .9 : .5}"/>
      <rect x="980" y="430" width="120" height="240" fill="none" stroke="#0a0d12" stroke-width="8"/>
      ${door}
      <rect x="600" y="300" width="210" height="56" fill="#0b0f14" stroke="#3b3326" stroke-width="2"/>
      <text x="705" y="338" text-anchor="middle" font-family="'Hiragino Mincho ProN','Yu Mincho','Noto Serif CJK JP',serif" font-size="28" fill="${C.lamp}" opacity=".85" letter-spacing="9">めぐり</text>
      <path d="M0 680 L1600 680 L1600 900 L0 900 Z" fill="url(#${p}wet)"/>
      <rect x="560" y="690" width="380" height="140" fill="${C.warm}" opacity=".08" filter="url(#${p}b12)"/>
      <path d="M-40 -20 Q800 210 1640 -20 L1640 -60 L-40 -60 Z" fill="#06080b"/>
      <path d="M-40 -20 Q800 210 1640 -20" stroke="#1b2430" stroke-width="5" fill="none"/>
      <ellipse cx="800" cy="40" rx="900" ry="160" fill="${C.lamp}" opacity=".06"/>
      <g transform="translate(1300 650) rotate(-6)"><rect x="-56" y="-38" width="112" height="72" rx="3" fill="#ece6da" opacity=".9"/><rect x="-56" y="-38" width="112" height="72" rx="3" fill="none" stroke="#b9b1a3"/><path d="M-56 -38 L0 2 L56 -38" fill="none" stroke="#b9b1a3"/></g>
    `, defs);
  };

  P.cafe_old = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 'w', 0, 1, [[0, '#3b2d1f'], [1, '#17110c']]) + rad(p + 'l', [[0, '#ffd8a0', .55], [1, '#ffd8a0', 0]]) + blur(p + 'b20', 20);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}w)"/>
      <ellipse cx="800" cy="200" rx="700" ry="380" fill="url(#${p}l)"/>
      <rect x="0" y="520" width="${W}" height="380" fill="#1a130d"/>
      <rect x="0" y="500" width="${W}" height="30" fill="#4a3624"/>
      <rect x="1000" y="400" width="160" height="100" rx="6" fill="#2a2018"/><rect x="1014" y="412" width="132" height="40" fill="#a6844f" opacity=".5"/>
      ${figure(1080, 500, 220, { rim: -1, op: .8 })}
      <rect x="1180" y="470" width="80" height="30" fill="#0b0a09"/><rect x="1180" y="470" width="8" height="30" fill="#6b2b22"/>
      ${[0, 1, 2, 3, 4].map(i => `<circle cx="${220 + i * 150}" cy="560" r="26" fill="#2d2117"/>`).join('')}
      <rect width="${W}" height="${H}" fill="#e9c98f" opacity=".05"/>
    `, defs);
  };

  P.cafe_night = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 'w', 0, 1, [[0, '#1c1813'], [1, '#0b0908']]) + rad(p + 'l', [[0, C.warm, .38], [1, C.warm, 0]]);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}w)"/>
      <ellipse cx="760" cy="230" rx="420" ry="260" fill="url(#${p}l)"/>
      <rect x="0" y="500" width="${W}" height="400" fill="#100c09"/>
      <rect x="0" y="480" width="${W}" height="28" fill="#3a2b1d"/>
      ${figure(760, 500, 240, { rim: 1 })}
      <rect x="1180" y="120" width="300" height="260" fill="#0b1016"/><rect x="1180" y="120" width="300" height="260" fill="none" stroke="#2a2018" stroke-width="10"/>
    `, defs);
  };

  P.school_rain = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 's', 0, 1, [[0, '#55616d'], [1, '#2c333b']]) + blur(p + 'b4', 4);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}s)"/>
      <rect x="0" y="560" width="${W}" height="340" fill="#232a31"/>
      <rect x="220" y="260" width="40" height="320" fill="#3b444e"/><rect x="1340" y="260" width="40" height="320" fill="#3b444e"/>
      <rect x="200" y="240" width="80" height="24" fill="#47515c"/><rect x="1320" y="240" width="80" height="24" fill="#47515c"/>
      ${umbrellaFigure(760, 600, 260, { um: '#0d0f12', fill: '#15191e' })}
      <line x1="800" y1="520" x2="830" y2="600" stroke="#0d0f12" stroke-width="5"/><path d="M820 520 q20 -10 22 6" stroke="#0d0f12" stroke-width="4" fill="none"/>
      ${figure(900, 600, 140, { fill: '#1a1f25', op: .9 })}
      <rect width="${W}" height="${H}" fill="#c9d3dd" opacity=".06"/>
    `, defs);
  };

  P.room_night = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 'w', 0, 1, [[0, '#121822'], [1, '#080a0e']]) + rad(p + 'l', [[0, C.lamp, .35], [1, C.lamp, 0]]);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}w)"/>
      <rect x="980" y="110" width="420" height="360" fill="#0b121b"/><rect x="980" y="110" width="420" height="360" fill="none" stroke="#1a2230" stroke-width="12"/><line x1="1190" y1="110" x2="1190" y2="470" stroke="#1a2230" stroke-width="8"/>
      <ellipse cx="420" cy="430" rx="300" ry="200" fill="url(#${p}l)"/>
      <rect x="300" y="420" width="260" height="14" fill="#2a2420"/><path d="M400 420 L430 330 L470 330 L460 420 Z" fill="#1c1814"/>
      <rect x="0" y="560" width="${W}" height="340" fill="#07090c"/>
    `, defs);
  };

  P.room_morning = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 'w', 0, 1, [[0, '#6e675f'], [1, '#3b3733']]) + rad(p + 'l', [[0, '#fff1d6', .75], [.5, '#f6dcb0', .25], [1, '#f6dcb0', 0]]) + lin(p + 'beam', 1, 1, [[0, '#fff3dc', .32], [1, '#fff3dc', 0]]) + blur(p + 'b20', 20);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}w)"/>
      <rect x="900" y="90" width="460" height="400" fill="#efe2c9"/>
      <rect x="900" y="90" width="460" height="400" fill="none" stroke="#5c5248" stroke-width="12"/><line x1="1130" y1="90" x2="1130" y2="490" stroke="#5c5248" stroke-width="8"/>
      <path d="M900 110 q40 180 0 380 L900 110 Z" fill="#d8c3a2" opacity=".5"/>
      <ellipse cx="1130" cy="290" rx="560" ry="380" fill="url(#${p}l)"/>
      <path d="M900 490 L1360 490 L760 900 L120 900 Z" fill="url(#${p}beam)" filter="url(#${p}b20)"/>
      <rect x="0" y="600" width="${W}" height="300" fill="#2d2925"/>
      <rect x="300" y="520" width="420" height="16" fill="#4a4038"/><rect x="330" y="536" width="10" height="70" fill="#3a322c"/><rect x="680" y="536" width="10" height="70" fill="#3a322c"/>
      <rect x="400" y="500" width="40" height="22" rx="4" fill="#e7dccb" opacity=".8"/><rect x="560" y="500" width="40" height="22" rx="4" fill="#e7dccb" opacity=".8"/>
      ${figure(500, 620, 250, { fill: '#2a2622', op: .92, rim: 1, rimColor: '#ffe9c4' })}
    `, defs);
  };

  P.cafe2026 = (o = {}) => {
    const p = 'p' + (++uid);
    const who = o.people || [];
    const has = k => who.includes(k);
    const defs = lin(p + 'w', 0, 1, [[0, '#33281d'], [1, '#14100c']]) + rad(p + 'l', [[0, C.warm, .45], [1, C.warm, 0]]) + rad(p + 'l2', [[0, C.lamp, .34], [1, C.lamp, 0]]);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}w)"/>
      ${[0, 1, 2].map(i => `<ellipse cx="${400 + i * 400}" cy="140" rx="260" ry="220" fill="url(#${p}l)"/><line x1="${400 + i * 400}" y1="0" x2="${400 + i * 400}" y2="110" stroke="#0b0907" stroke-width="3"/><circle cx="${400 + i * 400}" cy="118" r="14" fill="${C.lamp}" opacity=".9"/>`).join('')}
      ${has('F') ? figure(800, 640, 300, { rim: 1, op: .96 }) : ''}
      <rect x="0" y="490" width="${W}" height="410" fill="#130f0b"/>
      <rect x="0" y="470" width="${W}" height="30" fill="#4b3826"/>
      <rect x="1350" y="380" width="80" height="90" fill="#0b0a09"/><rect x="1350" y="380" width="9" height="90" fill="#6b2b22"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<g><rect x="${220 + i * 200}" y="560" width="10" height="110" fill="#0b0907"/><ellipse cx="${225 + i * 200}" cy="556" rx="42" ry="10" fill="#2c2016"/></g>`).join('')}
      <ellipse cx="1225" cy="556" rx="${has('K') ? 120 : 70}" ry="${has('K') ? 80 : 40}" fill="url(#${p}l2)"/>
      ${has('M') ? figure(625, 600, 230, { sit: true, rim: 1 }) : ''}
      ${has('K') ? figure(1225, 600, 230, { sit: true, rim: -1 }) : ''}
      ${has('R') ? `${figure(300, 900, 380, { rim: 1 })}<rect x="276" y="${900 - 3.4 * 92}" width="48" height="30" rx="4" fill="#050608"/><circle cx="300" cy="${900 - 3.4 * 92 + 15}" r="10" fill="#1b232d" stroke="#3b4756" stroke-width="2"/>` : ''}
    `, defs);
  };

  P.gallery = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 'w', 0, 1, [[0, '#24262a'], [1, '#141518']]) + rad(p + 's', [[0, '#fff4e0', .3], [.6, '#fff4e0', .1], [1, '#fff4e0', 0]]);
    const frame = (x, y, w, h) => `<g><ellipse cx="${x + w / 2}" cy="${y + h * .45}" rx="${w * .95}" ry="${h * .95}" fill="url(#${p}s)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#0e0f11"/><rect x="${x + 14}" y="${y + 14}" width="${w - 28}" height="${h - 28}" fill="#11161d"/><rect x="${x + w / 2 - 2}" y="${y + 52}" width="4" height="${h - 84}" fill="#05070a"/><circle cx="${x + w / 2}" cy="${y + 52}" r="9" fill="${C.lamp}" opacity=".9"/><ellipse cx="${x + w / 2}" cy="${y + 52}" rx="${w * .3}" ry="${h * .22}" fill="${C.lamp}" opacity=".1"/><rect x="${x + 22}" y="${y + h - 46}" width="${w - 44}" height="10" fill="#1b2027"/></g>`;
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}w)"/>
      ${[0, 1, 2, 3].map(i => `<line x1="${270 + i * 360}" y1="0" x2="${270 + i * 360}" y2="40" stroke="#0b0c0e" stroke-width="3"/><circle cx="${270 + i * 360}" cy="44" r="9" fill="#d9cdb6" opacity=".7"/>`).join('')}
      ${frame(160, 210, 220, 290)}${frame(520, 190, 260, 330)}${frame(920, 210, 220, 290)}
      <g><ellipse cx="1380" cy="330" rx="230" ry="300" fill="url(#${p}s)"/><rect x="1260" y="200" width="240" height="300" fill="#0e0f11"/><rect x="1274" y="214" width="212" height="272" fill="#1a222c"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${1290 + i * 36}" y="300" width="22" height="70" fill="#29323d"/>`).join('')}${figure(1380, 470, 150, { fill: '#d3c8b4', op: .55 })}</g>
      <rect x="0" y="640" width="${W}" height="260" fill="#0d0e10"/>
      <rect x="0" y="636" width="${W}" height="6" fill="#2b2d31"/>
    `, defs);
  };

  P.grave = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 's', 0, 1, [[0, '#2a3340'], [.6, '#1a2029'], [1, '#0d1014']]) + blur(p + 'b6', 6);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}s)"/>
      <rect x="0" y="560" width="${W}" height="340" fill="#0e1216"/>
      ${[0, 1, 2, 3, 4].map(i => `<g><rect x="${180 + i * 280}" y="${340 - (i % 2) * 20}" width="110" height="${230 + (i % 2) * 20}" fill="#1b2027"/><rect x="${160 + i * 280}" y="560" width="150" height="30" fill="#151a20"/></g>`).join('')}
      <path d="M760 520 q20 -60 -10 -120 q-20 -50 10 -110" stroke="#c9ced6" stroke-width="2" fill="none" opacity=".25" filter="url(#${p}b6)"/>
      ${flowers('white', 735, 562)}
    `, defs);
  };

  P.apartment = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 'w', 0, 1, [[0, '#1d1a16'], [1, '#0b0a08']]) + rad(p + 'l', [[0, C.lamp, .3], [1, C.lamp, 0]]) + rad(p + 'tv', [[0, '#9fb8d6', .25], [1, '#9fb8d6', 0]]);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}w)"/>
      <ellipse cx="520" cy="320" rx="360" ry="260" fill="url(#${p}l)"/>
      <ellipse cx="1200" cy="460" rx="260" ry="200" fill="url(#${p}tv)"/>
      <rect x="1100" y="200" width="300" height="14" fill="#2b241e"/>
      <g transform="rotate(-4 1230 170)"><rect x="1190" y="140" width="80" height="60" fill="#0b0a09"/><rect x="1190" y="140" width="80" height="60" fill="none" stroke="#3b2a1a"/><path d="M1240 140 l30 0 l0 60 l-14 -18 z" fill="#2a1a10" opacity=".8"/></g>
      ${figure(560, 640, 260, { sit: true, rim: 1 })}
      <rect x="0" y="640" width="${W}" height="260" fill="#0a0908"/>
    `, defs);
  };

  P.frame_shop = () => {
    const p = 'p' + (++uid);
    const defs = nightStreetBase(p) + lin(p + 'g', 0, 1, [[0, '#2b2a26'], [1, '#191815']]);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}sky)"/>
      <rect x="260" y="160" width="1080" height="520" fill="url(#${p}g)"/>
      <rect x="300" y="220" width="1000" height="420" fill="#efe7d6" opacity=".14"/>
      ${Array.from({ length: 12 }, (_, i) => `<rect x="${330 + i * 24}" y="${420 - (i % 3) * 6}" width="18" height="${200 + (i % 3) * 6}" fill="#3a2e22" stroke="#8a6c45" stroke-width="2" transform="rotate(${-6 + i} ${339 + i * 24} 520)"/>`).join('')}
      ${figure(980, 640, 260, { rim: -1, op: .85 })}
      <rect x="900" y="420" width="160" height="120" fill="none" stroke="#c9a46e" stroke-width="6"/>
      <path d="M0 690 L1600 690 L1600 900 L0 900 Z" fill="url(#${p}wet)"/>
    `, defs);
  };

  P.street_night = () => {
    const p = 'p' + (++uid);
    const defs = nightStreetBase(p) + rad(p + 'sg', [[0, '#d9e6f2', .3], [1, '#d9e6f2', 0]]);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}sky)"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${i * 280}" y="${260 + (i % 3) * 20}" width="250" height="${420 - (i % 3) * 20}" fill="${i % 2 ? '#111923' : '#0e151e'}"/><rect x="${i * 280 + 40}" y="${380 + (i % 2) * 30}" width="140" height="70" fill="${i === 2 ? C.warm : '#26323f'}" opacity="${i === 2 ? .5 : .5}"/>`).join('')}
      <ellipse cx="300" cy="200" rx="200" ry="140" fill="url(#${p}sg)"/>
      <path d="M0 680 L1600 680 L1600 900 L0 900 Z" fill="url(#${p}wet)"/>
      ${streetLamp(1280, 690, 380, p)}
    `, defs);
  };

  P.station = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 's', 0, 1, [[0, '#1c232b'], [1, '#0c0f13']]) + lin(p + 'f', 0, 1, [[0, '#e6f0f8', .6], [1, '#e6f0f8', 0]]);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}s)"/>
      ${[0, 1, 2, 3].map(i => `<rect x="${200 + i * 340}" y="80" width="220" height="10" fill="#eef5fb" opacity=".85"/><rect x="${200 + i * 340}" y="90" width="220" height="200" fill="url(#${p}f)" opacity=".25"/>`).join('')}
      <rect x="0" y="560" width="${W}" height="340" fill="#0d1014"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<g><rect x="${230 + i * 200}" y="430" width="44" height="140" fill="#2a3138"/><rect x="${274 + i * 200}" y="470" width="110" height="10" fill="#1a1f25"/></g>`).join('')}
      ${figure(820, 600, 230, { op: .85 })}
    `, defs);
  };

  P.funeral = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 's', 0, 1, [[0, '#0e0f12'], [1, '#050506']]) + lin(p + 'b', 1, 0, [[0, '#ffffff', 0], [.5, '#ffffff', .08], [1, '#ffffff', 0]]);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}s)"/>
      <rect x="700" y="0" width="200" height="900" fill="url(#${p}b)"/>
      <rect x="640" y="200" width="320" height="220" fill="#16171a"/><rect x="690" y="240" width="220" height="150" fill="#202227"/>
      ${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${120 + i * 200}" y="640" width="160" height="16" fill="#111215"/>`).join('')}
      ${figure(520, 640, 220, { op: .9 })}${figure(1080, 640, 220, { op: .9 })}
    `, defs);
  };

  P.phone = () => {
    const p = 'p' + (++uid);
    const defs = rad(p + 'g', [[0, '#bcd2ea', .35], [1, '#bcd2ea', 0]]) + lin(p + 's', 0, 1, [[0, '#0a0e13'], [1, '#05070a']]);
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}s)"/>
      <ellipse cx="800" cy="430" rx="420" ry="360" fill="url(#${p}g)"/>
      <rect x="660" y="140" width="280" height="520" rx="26" fill="#0d1218" stroke="#2b3744" stroke-width="5"/>
      <rect x="682" y="190" width="236" height="410" rx="6" fill="#c6d9ee" opacity=".16"/>
      <path d="M700 260 L780 330 M760 220 L700 300" stroke="#c6d9ee" stroke-width="1.2" opacity=".35"/>
    `, defs);
  };

  /* ---------- the night itself (opening) ---------- */
  const straps = () => `<rect x="0" y="40" width="${W}" height="8" fill="#1c2531"/>`
    + [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<g opacity=".85"><line x1="${190 + i * 175}" y1="48" x2="${190 + i * 175}" y2="${92 + (i % 2) * 6}" stroke="#2a3542" stroke-width="3"/><path d="M${174 + i * 175} ${96 + (i % 2) * 6} a16 14 0 1 0 32 0 a16 14 0 1 0 -32 0" fill="none" stroke="#3a4757" stroke-width="5"/></g>`).join('');

  /* 18:09 — the same stopped train; over the town, the underside of the clouds has turned red */
  P.train_glow = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 'in', 0, 1, [[0, '#141a22'], [1, '#0a0d12']])
      + lin(p + 'sky', 0, 1, [[0, '#0b0f16'], [.42, '#1c1416'], [.78, '#3d1d13'], [1, '#1b0f0c']])
      + rad(p + 'fire', [[0, '#ffa250', .9], [.28, '#e4642c', .5], [.65, '#8c2b16', .14], [1, '#5a1a10', 0]])
      + rad(p + 'ph', [[0, '#cfe0f5', .55], [1, '#cfe0f5', 0]])
      + blur(p + 'b3', 3) + blur(p + 'b12', 12) + blur(p + 'b34', 34)
      + `<clipPath id="${p}clip"><rect x="140" y="150" width="1320" height="340" rx="18"/></clipPath>`;
    let roof = 'M140 490 L140 432', x = 140, i = 0;
    while (x < 1460) { const w = 46 + (i * 37) % 74, h = 376 + ((i * 53) % 62); roof += ` L${x} ${h} L${x + w} ${h}`; x += w; i++; }
    roof += ' L1460 432 L1460 490 Z';
    const lights = Array.from({ length: 24 }, (_, k) => `<rect x="${168 + (k * 61) % 1270}" y="${446 + (k * 17) % 34}" width="6" height="8" fill="#e8b070" opacity="${.22 + (k % 3) * .12}"/>`).join('');
    const drops = Array.from({ length: 84 }, (_, k) => { const dx = 180 + (k * 137) % 1240, dy = 170 + (k * 89) % 300, r = 2 + (k % 4), warm = dx > 760 && dx < 1330; return `<circle cx="${dx}" cy="${dy}" r="${r}" fill="${warm ? '#f2a874' : '#9fb3c9'}" opacity="${.12 + (k % 5) * .045}"/>`; }).join('');
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}in)"/>
      <g clip-path="url(#${p}clip)">
        <rect x="140" y="150" width="1320" height="340" fill="url(#${p}sky)"/>
        <g class="flicker"><ellipse cx="1050" cy="470" rx="430" ry="240" fill="url(#${p}fire)"/></g>
        <g filter="url(#${p}b34)" opacity=".75"><path d="M1010 470 C960 400 1090 360 1035 290 C990 232 1095 205 1062 150" stroke="#251a1a" stroke-width="96" fill="none"/></g>
        <path d="${roof}" fill="#05070a"/>
        ${lights}
      </g>
      ${drops}
      <rect x="140" y="150" width="1320" height="340" rx="18" fill="none" stroke="#1f2a37" stroke-width="10"/>
      ${straps()}
      <rect x="0" y="520" width="${W}" height="380" fill="#0a0d12"/>
      <rect x="0" y="560" width="${W}" height="70" rx="10" fill="#141b24"/><rect x="0" y="560" width="${W}" height="6" fill="#2a2420"/>
      <rect x="0" y="512" width="${W}" height="14" fill="#1b1d22"/>
      ${figure(560, 520, 250, { rim: 1, rimColor: '#f0a06a', fill: '#06080b' })}
      ${figure(380, 520, 236, { rim: 1, rimColor: '#e8935e', fill: '#07090c', op: .9 })}
      <ellipse cx="820" cy="760" rx="170" ry="96" fill="url(#${p}ph)"/>
      <rect x="770" y="700" width="96" height="150" rx="10" fill="#0d1218" stroke="#2a3644" stroke-width="3"/>
      <rect x="778" y="712" width="80" height="118" rx="4" fill="#bcd2ea" opacity=".26"/>
      <rect x="788" y="726" width="58" height="6" fill="#0d1218" opacity=".5"/><rect x="788" y="742" width="44" height="6" fill="#0d1218" opacity=".4"/>
    `, defs);
  };

  /* 18:42 — the café on fire, seen from under the street lamp */
  P.fire_night = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 'sky', 0, 1, [[0, '#0a0b10'], [.45, '#1d1110'], [1, '#2e150c']])
      + rad(p + 'core', [[0, '#ffd894', .95], [.25, '#ff8f3e', .75], [.62, '#c2401c', .32], [1, '#5a1808', 0]])
      + rad(p + 'red', [[0, '#ff3b2b', .55], [1, '#ff3b2b', 0]])
      + rad(p + 'glow', [[0, C.lamp, .5], [.35, C.lamp, .14], [1, C.lamp, 0]])
      + rad(p + 'pool', [[0, C.lamp, .36], [1, C.lamp, 0]])
      + lin(p + 'wet', 0, 1, [[0, '#2c160e'], [.35, '#150c0a'], [1, '#050505']])
      + lin(p + 'flame', 0, 1, [[0, '#ff4a1a', 0], [.35, '#ff7a28', .75], [.75, '#ffc060', .95], [1, '#fff0b8', 1]])
      + lin(p + 'face', 0, 1, [[0, '#ff7a30', .0], [.5, '#ff7a30', .16], [1, '#ff9a40', .3]])
      + blur(p + 'b3', 3) + blur(p + 'b6', 6) + blur(p + 'b14', 14) + blur(p + 'b44', 44);
    const flame = (x, y, w, h, k = 1) => `<path d="M${x - w / 2} ${y} C${x - w * .5} ${y - h * .35} ${x - w * .12} ${y - h * .42} ${x - w * .22} ${y - h * .78} C${x - w * .02} ${y - h * .6} ${x + w * .02} ${y - h * .9} ${x} ${y - h} C${x + w * .14} ${y - h * .72} ${x + w * .34} ${y - h * .62} ${x + w * .26} ${y - h * .42} C${x + w * .42} ${y - h * .5} ${x + w * .52} ${y - h * .26} ${x + w / 2} ${y} Z" fill="url(#${p}flame)" opacity="${k}"/>`;
    const roofFlames = [[640, 250, 110, 170], [740, 246, 150, 250], [860, 236, 130, 210], [980, 244, 170, 300], [1100, 236, 140, 230], [1210, 246, 120, 180], [1290, 240, 90, 140]];
    const winFlames = [[700, 366, 90, 120], [830, 366, 110, 150], [1020, 386, 80, 110], [1200, 366, 100, 130]];
    const embers = Array.from({ length: 46 }, (_, k) => `<circle cx="${600 + (k * 83) % 760}" cy="${90 + (k * 47) % 470}" r="${1.4 + (k % 3) * .9}" fill="#ffb878" opacity="${.28 + (k % 4) * .16}"/>`).join('');
    const charred = [[610, 360, 300, 200], [960, 380, 120, 280], [1130, 360, 150, 200]];
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}sky)"/>
      <g filter="url(#${p}b44)">
        <path d="M640 280 C590 170 720 90 660 -60 L1260 -60 C1220 70 1330 150 1270 280 Z" fill="#1b1312" opacity=".95"/>
        <path d="M860 260 C800 150 960 70 900 -60" stroke="#4a2a1a" stroke-width="150" fill="none" opacity=".55"/>
        <ellipse cx="940" cy="250" rx="330" ry="80" fill="#c4581f" opacity=".35"/>
      </g>
      <rect x="0" y="250" width="540" height="410" fill="#0c0b0c"/>
      <rect x="1340" y="300" width="260" height="360" fill="#0c0b0c"/>
      <rect x="560" y="236" width="760" height="424" fill="#110c0a"/>
      <path d="M560 236 L690 222 L748 240 L902 214 L968 244 L1118 216 L1202 242 L1320 228 L1320 246 L560 250 Z" fill="#070606"/>
      <rect x="560" y="236" width="760" height="424" fill="url(#${p}face)"/>
      <g class="flicker">
        ${charred.map(([x, y, w, h], k) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${p}core)" opacity="${[1, .9, .8][k]}"/>`).join('')}
        <ellipse cx="940" cy="230" rx="380" ry="110" fill="url(#${p}core)" opacity=".7" filter="url(#${p}b14)"/>
      </g>
      <g filter="url(#${p}b6)">${roofFlames.map(([x, y, w, h], k) => flame(x, y, w * 1.3, h * 1.1, .55)).join('')}</g>
      <g class="flicker">${roofFlames.map(([x, y, w, h]) => flame(x, y, w, h)).join('')}</g>
      <g class="flicker">${winFlames.map(([x, y, w, h]) => flame(x, y, w, h, .9)).join('')}</g>
      <path d="M552 262 L552 244 L600 236 L652 248 L700 230 L748 246 L806 228 L860 244 L902 222 L968 248 L1030 232 L1090 246 L1118 226 L1180 248 L1230 234 L1280 246 L1328 236 L1328 262 Z" fill="#0d0908"/>
      <path d="M552 262 L1328 262" stroke="#2a1a12" stroke-width="3"/>
      ${charred.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#070505" stroke-width="12"/>`).join('')}
      <line x1="760" y1="360" x2="760" y2="560" stroke="#070505" stroke-width="7"/>
      <g transform="rotate(5 795 299)"><rect x="690" y="270" width="210" height="58" fill="#0b0a0a" stroke="#3a2a1c" stroke-width="2"/>
      <text x="795" y="310" text-anchor="middle" font-family="'Hiragino Mincho ProN','Yu Mincho','Noto Serif CJK JP',serif" font-size="30" fill="#c9a77a" opacity=".32" letter-spacing="10">めぐり</text></g>
      <path d="M150 640 Q430 290 760 420" stroke="#dbe6f2" stroke-width="6" fill="none" opacity=".32" filter="url(#${p}b3)"/>
      <path d="M150 640 Q440 300 770 430" stroke="#dbe6f2" stroke-width="2" fill="none" opacity=".5"/>
      <path d="M0 650 L1600 650 L1600 900 L0 900 Z" fill="url(#${p}wet)"/>
      <g class="flicker"><ellipse cx="930" cy="760" rx="420" ry="70" fill="url(#${p}core)" opacity=".35" filter="url(#${p}b14)"/></g>
      <path d="M0 540 L300 540 L330 600 L330 700 L0 700 Z" fill="#0a0809"/>
      <rect x="40" y="522" width="120" height="16" fill="#3a0d0a"/>
      <g class="beacon"><ellipse cx="100" cy="530" rx="340" ry="230" fill="url(#${p}red)"/></g>
      <g class="beacon b2"><ellipse cx="420" cy="720" rx="300" ry="120" fill="url(#${p}red)"/></g>
      <g class="embers">${embers}</g>
      ${figure(640, 660, 200, { rim: 1, rimColor: '#ff9a50' })}${figure(720, 664, 206, { rim: -1, rimColor: '#ff9a50' })}
      <rect x="380" y="690" width="230" height="26" rx="6" fill="#0b0a0b"/><ellipse cx="420" cy="682" rx="22" ry="16" fill="#0b0a0b"/><rect x="430" y="672" width="160" height="22" rx="10" fill="#0b0a0b"/>
      ${figure(372, 716, 190, { rim: 1, rimColor: '#ff7a50' })}${figure(628, 716, 190, { rim: -1, rimColor: '#ff7a50' })}
      <g>${figure(250, 820, 150, { sit: true, rim: 1, rimColor: '#ff9a60' })}<path d="M206 744 Q250 712 294 744 Q312 780 306 822 L194 822 Q188 780 206 744 Z" fill="#1d1918"/><path d="M212 748 Q250 720 288 748" stroke="#6a4a38" stroke-width="2" fill="none" opacity=".7"/></g>
      ${streetLamp(1460, 690, 430, p)}
      ${figure(1240, 760, 196, { rim: -1, rimColor: '#ffb070' })}<rect x="1226" y="660" width="26" height="18" rx="3" fill="#15110f" stroke="#c9a77a" stroke-width="1.5"/>
      ${figure(1290, 760, 214, { rim: -1, rimColor: '#ff9a50', op: .97 })}<line x1="1272" y1="690" x2="1248" y2="676" stroke="#07090d" stroke-width="12" stroke-linecap="round"/>
    `, defs);
  };

  /* close-up: the paper bag on his knees, the ring box catching the carriage light */
  P.ins_ring = () => {
    const p = 'p' + (++uid);
    const defs = lin(p + 'bg', 0, 1, [[0, '#0f141b'], [1, '#06080b']])
      + rad(p + 'key', [[0, '#e6eef7', .3], [1, '#e6eef7', 0]])
      + lin(p + 'bag', 0, 1, [[0, '#8f7050'], [1, '#56402b']])
      + lin(p + 'bagin', 0, 1, [[0, '#2a1f16'], [1, '#120d09']])
      + lin(p + 'box', 0, 1, [[0, '#243354'], [1, '#111a2e']])
      + blur(p + 'b2', 2) + blur(p + 'b40', 40);
    const bokeh = [[260, 150, 60, '#cfe0f5'], [520, 110, 40, '#d9a55e'], [1180, 140, 70, '#cfe0f5'], [1420, 210, 46, '#d9a55e'], [860, 90, 34, '#cfe0f5']]
      .map(([cx, cy, r, f]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" opacity=".22"/>`).join('');
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}bg)"/>
      <g filter="url(#${p}b40)">${bokeh}</g>
      <path d="M0 520 C300 470 520 560 800 520 C1080 480 1300 560 1600 510 L1600 900 L0 900 Z" fill="#0c0f14"/>
      <path d="M0 600 C360 560 600 640 860 600 C1120 560 1360 640 1600 600" stroke="#1a2230" stroke-width="3" fill="none" opacity=".8"/>
      <ellipse cx="820" cy="430" rx="520" ry="300" fill="url(#${p}key)"/>
      <path d="M560 380 L1060 380 L1090 760 L530 760 Z" fill="url(#${p}bag)"/>
      <path d="M560 380 L1060 380 L1040 420 L580 420 Z" fill="url(#${p}bagin)"/>
      <path d="M560 380 L612 330 L1008 330 L1060 380" fill="none" stroke="#a7865f" stroke-width="5" stroke-linejoin="round"/>
      <path d="M640 330 C640 250 720 220 760 300" stroke="#6b5136" stroke-width="10" fill="none" stroke-linecap="round"/>
      <path d="M860 330 C860 250 940 220 980 300" stroke="#6b5136" stroke-width="10" fill="none" stroke-linecap="round"/>
      <g transform="rotate(-7 810 390)">
        <rect x="730" y="330" width="170" height="120" rx="12" fill="url(#${p}box)"/>
        <rect x="730" y="330" width="170" height="44" rx="12" fill="#2c3d63"/>
        <line x1="742" y1="374" x2="888" y2="374" stroke="#0b1120" stroke-width="3"/>
        <path d="M750 340 L870 340" stroke="#a9bde0" stroke-width="2" opacity=".55"/>
      </g>
      <path d="M560 380 L1060 380" stroke="#3e2d1d" stroke-width="2" opacity=".6"/>
      <path d="M600 460 L1050 470 M590 560 L1060 575" stroke="#6b5136" stroke-width="2" opacity=".35"/>
    `, defs);
  };

  /* close-up: the old phone, and the night's call history, ten years on */
  P.ins_calllog = (o = {}) => {
    const p = 'p' + (++uid);
    const rows = o.rows || [['17:56', 'りょうた'], ['17:45', 'みなみ'], ['17:30', '父']];
    const defs = lin(p + 'bg', 0, 1, [[0, '#0b1017'], [1, '#04060a']])
      + rad(p + 'lamp', [[0, C.lamp, .55], [1, C.lamp, 0]])
      + lin(p + 'scr', 0, 1, [[0, '#d8e8f7'], [1, '#aac3dd']])
      + rad(p + 'halo', [[0, '#bcd6f0', .3], [1, '#bcd6f0', 0]])
      + blur(p + 'b2', 2) + blur(p + 'b36', 36);
    const rain = Array.from({ length: 26 }, (_, k) => `<circle cx="${120 + (k * 149) % 1380}" cy="${80 + (k * 97) % 720}" r="${10 + (k % 4) * 8}" fill="#9fb3c9" opacity=".08"/>`).join('');
    const sy = 300, rh = 70;
    return wrap(`
      <rect width="${W}" height="${H}" fill="url(#${p}bg)"/>
      <g filter="url(#${p}b36)"><circle cx="1290" cy="170" r="190" fill="url(#${p}lamp)"/>${rain}</g>
      <ellipse cx="800" cy="430" rx="420" ry="330" fill="url(#${p}halo)"/>
      <g transform="rotate(-6 800 460)">
        <rect x="560" y="150" width="480" height="560" rx="44" fill="#10161e" stroke="#2c3846" stroke-width="5"/>
        <rect x="560" y="690" width="480" height="300" rx="40" fill="#0c1117" stroke="#26313e" stroke-width="5"/>
        <rect x="600" y="200" width="400" height="460" rx="8" fill="url(#${p}scr)"/>
        <rect x="600" y="200" width="400" height="58" rx="8" fill="#203247"/>
        <text x="624" y="240" font-family="'Hiragino Kaku Gothic ProN','Yu Gothic','Noto Sans CJK JP',sans-serif" font-size="26" fill="#e6f0fa" letter-spacing="4">着信履歴</text>
        <text x="976" y="240" text-anchor="end" font-family="'Hiragino Kaku Gothic ProN','Yu Gothic','Noto Sans CJK JP',sans-serif" font-size="20" fill="#9fb6cc">2016/12/05</text>
        ${rows.map(([t, n], k) => `<g class="pulse" style="animation-delay:${k * .5}s"><rect x="606" y="${sy - 30 + k * rh}" width="388" height="${rh - 8}" fill="#f4d9a0" opacity=".5"/></g>
          <text x="628" y="${sy + 14 + k * rh}" font-family="'Hiragino Kaku Gothic ProN','Yu Gothic','Noto Sans CJK JP',sans-serif" font-size="28" fill="#132235">${t}</text>
          <text x="760" y="${sy + 14 + k * rh}" font-family="'Hiragino Kaku Gothic ProN','Yu Gothic','Noto Sans CJK JP',sans-serif" font-size="32" fill="#0d1a2a" letter-spacing="3">${n}</text>
          <path d="M950 ${sy - 2 + k * rh} l14 12 l-14 12" stroke="#2b4a6a" stroke-width="3" fill="none"/>`).join('')}
        <circle cx="690" cy="560" r="9" fill="#ffffff" opacity=".5"/><circle cx="880" cy="430" r="6" fill="#ffffff" opacity=".45"/><circle cx="930" cy="600" r="12" fill="#ffffff" opacity=".35"/>
      </g>
    `, defs);
  };

  // Where the eye should land when a narrow (portrait) screen crops the frame
  const FOCUS = {
    lamp_lot: 1060, lamp_cafe: 1080, train: 820, kitchen: 700, window: 800, backdoor: 1050, lamp2016: 820,
    cafe_old: 1080, cafe_night: 760, school_rain: 790, room_night: 760, room_morning: 760, cafe2026: 1000,
    gallery: 800, grave: 760, apartment: 640, frame_shop: 950, street_night: 1000, station: 820, funeral: 800, phone: 800,
    train_glow: 900, fire_night: 1060, ins_ring: 810, ins_calllog: 800,
  };
  root.TADAIMA_PLATES = {
    focus: name => FOCUS[name] || 800,
    make(name, opts) { return (P[name] || P.black)(opts || {}); },
    has: name => !!P[name],
    // Rain overlay configuration per plate: density (0..1), alpha, behind glass
    rain: {
      lamp_lot: { d: .55, a: .32 }, lamp_cafe: { d: .5, a: .3 }, lamp2016: { d: .75, a: .36 }, backdoor: { d: .95, a: .42 },
      train: { d: .25, a: .12, glass: true }, window: { d: .35, a: .14, glass: true }, kitchen: { d: 0 },
      school_rain: { d: .7, a: .3 }, street_night: { d: .4, a: .26 }, frame_shop: { d: .4, a: .24 }, room_night: { d: .2, a: .1, glass: true },
      grave: { d: .15, a: .12 }, phone: { d: .3, a: .14 },
      train_glow: { d: .25, a: .12, glass: true }, fire_night: { d: .7, a: .34 }, ins_calllog: { d: .25, a: .1 },
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
