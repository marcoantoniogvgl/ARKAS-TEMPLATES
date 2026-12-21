/* ============================================================
   MUNDOS: cielo, muros, adornos y colgantes de cada ambiente
   ============================================================ */
const MUNDOS = (() => {
'use strict';
const { TAU, clamp, mk, rng, hash, noise, mix, circ, oval, poly, box, ink, seg, lin, rad, sparkle, glow } = U;
const { T } = SIM;
const M = 22;                                   // margen del marco de la sala

const THEMES = {
  templo: {
    ink: '#132119', shade: '5,22,20', dark: .42, lamp: '255,190,90',
    tiles: ['#b59768', '#a7895d', '#c1a573', '#9b7f57'], mortar: '#5a4830', bevel: ['#f0dfae', '#b0915f'],
    cap: ['#fff0b4', '#dfa640', '#855812'], frame: ['#8e7248', '#5a4528', '#2e2212'], gem: '#7ed957',
    debris: ['#b59768', '#8d744f', '#d0b684'], spikes: ['#f2e3bd', '#a9855a', '#ff8a4c'],
  },
  mina: {
    ink: '#160c28', shade: '10,4,30', dark: .52, lamp: '120,220,255',
    tiles: ['#5a477e', '#4b3a6e', '#66518a', '#453665'], mortar: '#2a1e43', bevel: ['#a48fd0', '#64508e'],
    cap: ['#eef6ff', '#8fb6d8', '#3f5f86'], frame: ['#8a5a34', '#5d3a1e', '#2a180a'], gem: '#5fe9ff',
    debris: ['#66518a', '#453665', '#8d77b4'], spikes: ['#e9ffff', '#59cfe8', '#ff6ad8'],
  },
  torre: {
    ink: '#1d120d', shade: '26,10,14', dark: .4, lamp: '255,180,90',
    tiles: ['#a9845a', '#98754f', '#b69268', '#8b6d4c'], mortar: '#3a261c', bevel: ['#ffe2a6', '#a9783a'],
    cap: ['#fff3c4', '#e0a63c', '#80520f'], frame: ['#6c6f80', '#454757', '#1f1f2b'], gem: '#ffc44d',
    debris: ['#a9845a', '#7b5f40', '#8791a3'], spikes: ['#f4f6ff', '#8d94ad', '#ffb03a'],
  },
  palacio: {
    ink: '#131030', shade: '9,5,34', dark: .45, lamp: '255,180,80',
    tiles: ['#6c70a3', '#7478ac', '#626698', '#6e6ea6'], mortar: '#37395f', bevel: ['#d3d8fa', '#8d92c4'],
    cap: ['#fff0b8', '#f4b23a', '#a66818'], frame: ['#57468c', '#2a2158', '#0c0922'], gem: '#ffc44d',
    debris: ['#6c70a3', '#4d5080', '#9ba1d0'], spikes: ['#f1f4ff', '#8b92bc', '#ff4f6d'],
  },
  cripta: {
    ink: '#1d1208', shade: '26,13,4', dark: .46, lamp: '255,190,92',
    tiles: ['#cfae70', '#c1a064', '#d8ba7c', '#b69558'], mortar: '#5c4322', bevel: ['#fff1c0', '#b88c44'],
    cap: ['#fff0b4', '#e9ad3a', '#8a5a12'], frame: ['#a07f48', '#5f4624', '#2a1c0c'], gem: '#ffc44d',
    debris: ['#cfae70', '#94763f', '#e6cd92'], spikes: ['#fff3cf', '#b99b60', '#ff5a3a'],
  },
};
const themeOf = s => THEMES[SIM.WORLDS[SIM.LEVELS[s.i].w].theme];
const nameOf = s => SIM.WORLDS[SIM.LEVELS[s.i].w].theme;

// lo que no se mueve: muros, resortes, ventiladores... (las rejas cuentan como hueco)
const STATIC = '#XJ6482%';
const wallAt = (s, x, y) => x < 0 || y < 0 || x >= s.W || y >= s.H || STATIC.includes(s.grid[y][x]);

/* ============================================================
   CIELOS
   ============================================================ */
function vgrad(g, h, stops) { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([p, c]) => gr.addColorStop(p, c)); return gr; }
function haze(g, w, h, x, y, r, rgb, a) { g.fillStyle = rad(g, x, y, 0, r, `rgba(${rgb},${a})`, `rgba(${rgb},0)`); g.fillRect(0, 0, w, h); }

function makeSky(theme, w, h, u) {
  const c = mk(w, h), g = c.getContext('2d');
  SKY[theme](g, w, h, u);
  return c;
}

// jeroglífico tallado: 0 ojo, 1 anj, 2 agua, 3 pirámide, 4 ave
function glifo(g, x, y, kind, friso) {
  const dark = friso ? 'rgba(236,188,92,.55)' : 'rgba(70,36,6,.46)', lit = friso ? 'rgba(20,10,0,.55)' : 'rgba(255,242,196,.3)';
  for (const [o, col] of [[.9, lit], [0, dark]]) {
    g.save(); g.translate(x + o, y + o); g.lineWidth = 1.4; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    if (kind === 0) { g.moveTo(-7, 0); g.quadraticCurveTo(0, -6, 7, 0); g.quadraticCurveTo(0, 6, -7, 0); g.moveTo(1.8, 0); g.arc(0, 0, 1.8, 0, TAU); }
    else if (kind === 1) { g.arc(0, -4, 2.6, 0, TAU); g.moveTo(0, -1.4); g.lineTo(0, 7); g.moveTo(-3.6, 2); g.lineTo(3.6, 2); }
    else if (kind === 2) { g.moveTo(-7, -2); g.lineTo(-4.5, 2); g.lineTo(-2, -2); g.lineTo(.5, 2); g.lineTo(3, -2); g.lineTo(5.5, 2); g.lineTo(7, -1); }
    else if (kind === 3) { g.moveTo(-7, 4); g.lineTo(0, -5); g.lineTo(7, 4); g.closePath(); g.moveTo(-3, .4); g.lineTo(3, .4); }
    else { g.moveTo(-6, 3); g.quadraticCurveTo(-4, -4, 1, -2); g.lineTo(6, -5); g.moveTo(1, -2); g.quadraticCurveTo(3, 3, -1, 5); g.moveTo(-6, 3); g.lineTo(-7.5, 6); }
    g.stroke(); g.restore();
  }
}
// disco solar con alas, muy tenue, al fondo de la sala
function sol(g, x, y, r) {
  g.save(); g.translate(x, y);
  for (const [o, col] of [[1.5, 'rgba(255,232,170,.1)'], [0, 'rgba(12,5,0,.3)']]) {
    g.save(); g.translate(o, o);
    g.beginPath(); g.arc(0, 0, r * .42, 0, TAU); ink(g, col, 3); g.beginPath(); g.arc(0, 0, r * .26, 0, TAU); ink(g, col, 2.4);
    for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) seg(g, sd * r * .5, -r * .06 + i * r * .07, sd * r * (1.35 - i * .12), -r * .16 + i * r * .14, col, 3 - i * .25);
    g.restore();
  }
  g.restore();
}

const SKY = {
  templo(g, w, h, u) {
    const R = rng(11);
    g.fillStyle = vgrad(g, h, [[0, '#03151c'], [.45, '#0c3236'], [.78, '#1f5646'], [1, '#3c7449']]); g.fillRect(0, 0, w, h);
    haze(g, w, h, w * .72, h * .2, Math.max(w, h) * .6, '190,255,170', .16);
    haze(g, w, h, w * .12, h * .75, Math.max(w, h) * .45, '40,160,150', .2);
    // rayos de sol
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const x = w * (.35 + i * .16 + R() * .05), bw = (30 + R() * 60) * u;
      g.fillStyle = vgrad(g, h, [[0, 'rgba(180,255,180,.085)'], [1, 'rgba(180,255,180,0)']]);
      poly(g, [x, -10, x + bw, -10, x + bw - h * .45, h, x - h * .45 - bw * .4, h]); g.fill();
    }
    g.restore();
    // templo lejano
    const bx = w * .2, by = h * .86, k = Math.min(w, h * 1.4) / 900;
    g.fillStyle = 'rgba(12,52,50,.9)';
    for (let i = 0; i < 6; i++) { const ww = (330 - i * 46) * k * 1.2, hh = 34 * k * 1.2; g.fillRect(bx - ww / 2, by - (i + 1) * hh, ww, hh + 1); g.fillStyle = 'rgba(160,230,180,.09)'; g.fillRect(bx - ww / 2, by - (i + 1) * hh, ww, 2 * u); g.fillStyle = 'rgba(12,52,50,.9)'; }
    // copas de árboles en dos capas
    for (const [base, col, rr] of [[h * .86, '#0d3431', 34], [h * .95, '#061f20', 46]]) {
      g.fillStyle = col;
      for (let x = -40 * u; x < w + 40 * u; x += rr * u * .75) {
        const y = base + (R() - .5) * 40 * u, r = rr * u * (.55 + R() * .75);
        circ(g, x, y, r, col); circ(g, x + r * .6, y + r * .3, r * .8, col);
      }
      g.fillRect(0, base + 10 * u, w, h - base);
    }
    // hojas grandes en las esquinas
    for (const [x, y, dir] of [[0, 0, 1], [w, 0, -1]]) {
      for (let i = 0; i < 9; i++) {
        const a = (.1 + R() * .9) * Math.PI / 2, len = (80 + R() * 130) * u;
        leafShape(g, x + dir * Math.cos(a) * 40 * u * R(), y + Math.sin(a) * 30 * u * R(), dir > 0 ? a : Math.PI - a, len, len * .32, R() < .5 ? '#0b2e28' : '#10403a');
      }
    }
  },
  mina(g, w, h, u) {
    const R = rng(29);
    g.fillStyle = vgrad(g, h, [[0, '#07041a'], [.5, '#170c38'], [.8, '#27124c'], [1, '#120828']]); g.fillRect(0, 0, w, h);
    haze(g, w, h, w * .85, h * .7, Math.max(w, h) * .45, '90,220,255', .15);
    haze(g, w, h, w * .1, h * .35, Math.max(w, h) * .45, '255,90,210', .12);
    const ridge = (base, amp, col, top, step) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(-10, top ? -10 : h + 10);
      for (let x = -10; x <= w + step * u; x += step * u) {
        const tall = R() < .3 ? amp * 2.1 : amp;
        const y = base + (top ? 1 : -1) * tall * u * R();
        g.lineTo(x - step * u * .5, base); g.lineTo(x, y); g.lineTo(x + step * u * .5, base);
      }
      g.lineTo(w + 10, top ? -10 : h + 10); g.closePath(); g.fill();
    };
    ridge(h * .1, 70, '#130a2c', true, 46);
    ridge(h * .045, 50, '#0a0519', true, 34);
    ridge(h * .9, 66, '#150b2f', false, 56);
    // grupos de cristal lejanos
    for (let i = 0; i < 9; i++) {
      const x = R() * w, y = h * (.72 + R() * .24), s = (9 + R() * 18) * u, pink = R() < .45;
      glow(g, x, y, s * 3.2, pink ? '255,90,215' : '90,225,255', .34);
      for (let j = -1; j <= 1; j++) crystal(g, x + j * s * .45, y + s * .5, -Math.PI / 2 + j * .42, s * (j ? .8 : 1.35), s * .42, pink, false);
    }
    ridge(h * .965, 40, '#080414', false, 40);
    for (let i = 0; i < 90; i++) circ(g, R() * w, R() * h, (.5 + R()) * u, `rgba(${R() < .5 ? '150,235,255' : '255,160,230'},${.12 + R() * .4})`);
  },
  torre(g, w, h, u) {
    const R = rng(47);
    g.fillStyle = vgrad(g, h, [[0, '#171142'], [.42, '#3d2260'], [.7, '#99456c'], [.88, '#e98a5c'], [1, '#ffbf6e']]); g.fillRect(0, 0, w, h);
    const sx = w * .8, sy = h * .7, sr = Math.min(w, h) * .11;
    glow(g, sx, sy, sr * 3.6, '255,190,110', .55);
    circ(g, sx, sy, sr, lin(g, sx, sy - sr, sx, sy + sr, '#fff1c0', '#ffb45f'));
    // nubes alargadas
    for (let i = 0; i < 11; i++) {
      const x = R() * w, y = h * (.12 + R() * .62), rw = (60 + R() * 170) * u, col = y > h * .5 ? 'rgba(255,170,130,.22)' : 'rgba(150,100,190,.2)';
      for (let j = 0; j < 4; j++) oval(g, x + (j - 1.5) * rw * .34, y + (j % 2) * 5 * u, rw * .34, rw * .075 + (j % 2) * 4 * u, 0, col);
    }
    // ciudad con torres y relojes
    for (const [base, col, hmax, lights] of [[h, '#4a2650', h * .25, false], [h, '#24132f', h * .15, true]]) {
      let x = -20 * u;
      while (x < w) {
        const bw = (28 + R() * 46) * u, bh = hmax * (.35 + R() * .65), top = base - bh;
        g.fillStyle = col; g.fillRect(x, top, bw + 1, bh);
        const kind = R();
        if (kind < .3) poly(g, [x - 2 * u, top, x + bw / 2, top - bw * .8, x + bw + 2 * u, top], col);
        else if (kind < .42) { g.fillRect(x + bw * .3, top - bw * .8, bw * .4, bw * .8); poly(g, [x + bw * .24, top - bw * .8, x + bw / 2, top - bw * 1.5, x + bw * .76, top - bw * .8], col); circ(g, x + bw / 2, top - bw * .45, bw * .13, 'rgba(255,230,170,.85)'); }
        if (lights) for (let wy = top + 9 * u; wy < base - 8 * u; wy += 14 * u) for (let wx = x + 6 * u; wx < x + bw - 8 * u; wx += 11 * u)
          if (R() < .14) { g.fillStyle = 'rgba(255,205,120,.85)'; g.fillRect(wx, wy, 3.5 * u, 6 * u); }
        x += bw;
      }
    }
  },
  palacio(g, w, h, u) {
    const R = rng(7);
    g.fillStyle = vgrad(g, h, [[0, '#060516'], [.4, '#110e34'], [.75, '#221648'], [1, '#3a2160']]); g.fillRect(0, 0, w, h);
    haze(g, w, h, w * .1, h * .32, Math.max(w, h) * .55, '128,70,200', .22);
    haze(g, w, h, w * .88, h * .6, Math.max(w, h) * .5, '40,125,185', .2);
    haze(g, w, h, w * .35, h * .95, Math.max(w, h) * .48, '225,80,150', .2);
    const n = Math.min(900, Math.round(w * h / (u * u) / 1700));
    for (let i = 0; i < n; i++) circ(g, R() * w, R() * h * .86, (R() < .95 ? .35 + R() * .75 : 1.35) * u, `rgba(${R() < .2 ? '255,214,170' : '214,226,255'},${.2 + R() * .65})`);
    const mr = clamp(Math.min(w, h) * .056, 20 * u, 52 * u), mx = w - mr * 2.3, my = Math.max(100 * u, h * .2);
    glow(g, mx, my, mr * 4.4, '255,222,160', .34);
    circ(g, mx, my, mr, rad(g, mx - mr * .35, my - mr * .35, mr * .1, mr * 1.35, '#fffbe8', '#ffe9ae', '#e6b972'));
    g.save(); g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.clip();
    for (const [dx, dy, r] of [[.28, -.2, .2], [-.3, .25, .27], [.34, .42, .13], [-.12, -.46, .11], [.04, .08, .08]]) {
      circ(g, mx + dx * mr, my + dy * mr, r * mr, 'rgba(196,142,80,.38)');
      circ(g, mx + (dx + r * .18) * mr, my + (dy + r * .18) * mr, r * mr * .76, 'rgba(255,236,186,.45)');
    }
    g.restore();
    for (const [hmax, color, lights, seed] of [[Math.min(h * .24, 200 * u), '#1f1749', false, 23], [Math.min(h * .14, 115 * u), '#0d0a28', true, 57]]) {
      const S = rng(seed);
      let x = -30 * u;
      while (x < w) {
        const bw = (34 + S() * 56) * u, bh = hmax * (.4 + S() * .6), top = h - bh, kind = S();
        g.fillStyle = color; g.fillRect(x, top, bw + 1, bh + 2);
        if (kind < .22) poly(g, [x - 3 * u, top, x + bw / 2, top - bw * .42, x + bw + 3 * u, top], color);
        else if (kind < .38) { g.beginPath(); g.arc(x + bw / 2, top, bw * .36, Math.PI, 0); g.fill(); g.fillRect(x + bw / 2 - u, top - bw * .36 - 12 * u, 2 * u, 14 * u); }
        else if (kind < .52) { const tw = bw * .34, tx = x + bw * .3, th = hmax * .36; g.fillRect(tx, top - th, tw, th + 2); poly(g, [tx - 3 * u, top - th, tx + tw / 2, top - th - tw * 1.3, tx + tw + 3 * u, top - th], color); }
        else for (let i = 0; i * 15 * u < bw - 14 * u; i++) g.fillRect(x + 5 * u + i * 15 * u, top - 7 * u, 7 * u, 8 * u);
        if (lights) for (let wy = top + 10 * u; wy < h - 8 * u; wy += 15 * u) for (let wx = x + 7 * u; wx < x + bw - 9 * u; wx += 12 * u)
          if (S() < .12) { box(g, wx, wy, 4 * u, 7 * u, [2 * u, 2 * u, 0, 0], S() < .8 ? 'rgba(255,196,98,.82)' : 'rgba(140,215,255,.6)'); }
        x += bw;
      }
    }
    g.fillStyle = vgrad(g, h, [[0, 'rgba(8,6,24,0)'], [.78, 'rgba(8,6,24,0)'], [1, 'rgba(8,6,24,.62)']]); g.fillRect(0, 0, w, h);
  },
  cripta(g, w, h, u) {
    const R = rng(19);
    g.fillStyle = vgrad(g, h, [[0, '#070a24'], [.36, '#1a1448'], [.64, '#47285e'], [.86, '#9c4c68'], [1, '#e6935c']]); g.fillRect(0, 0, w, h);
    haze(g, w, h, w * .5, h * 1.02, Math.max(w, h) * .75, '255,176,96', .34);
    haze(g, w, h, w * .12, h * .28, Math.max(w, h) * .5, '96,64,176', .22);
    const n = Math.min(800, Math.round(w * h / (u * u) / 1800));
    for (let i = 0; i < n; i++) circ(g, R() * w, R() * h * .66, (R() < .95 ? .35 + R() * .7 : 1.3) * u, `rgba(${R() < .25 ? '255,226,176' : '222,232,255'},${.2 + R() * .65})`);
    const mr = clamp(Math.min(w, h) * .07, 24 * u, 62 * u), mx = w * .8, my = Math.max(110 * u, h * .22);
    glow(g, mx, my, mr * 4.6, '255,206,120', .4);
    circ(g, mx, my, mr, rad(g, mx - mr * .3, my - mr * .3, mr * .1, mr * 1.3, '#fffbe2', '#ffe29a', '#e3a24e'));
    g.save(); g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.clip();
    for (const [dx, dy, r] of [[.3, -.18, .18], [-.28, .26, .25], [.1, .4, .12], [-.18, -.4, .1]]) circ(g, mx + dx * mr, my + dy * mr, r * mr, 'rgba(214,150,70,.34)');
    g.restore();
    // pirámides, obeliscos y dunas en tres capas
    for (const [yBase, color, hMax, seed] of [[.88, '#55305f', .3, 14], [.94, '#33204f', .22, 15], [1, '#181030', .15, 16]]) {
      const S = rng(seed), base = h * yBase, ground = x => base - (8 + noise(x / (150 * u), seed) * 30) * u;
      g.fillStyle = color; g.beginPath(); g.moveTo(0, h + 2);
      for (let x = 0; x <= w + 12 * u; x += 12 * u) g.lineTo(x, ground(x));
      g.lineTo(w + 12 * u, h + 2); g.closePath(); g.fill();
      let x = (S() * 120 - 50) * u;
      while (x < w) {
        const bw = (70 + S() * 120) * u, kind = S(), top = ground(x + bw / 2) + 2 * u;
        if (kind < .5) {
          const ph = Math.min(bw * (.58 + S() * .22), h * hMax);
          poly(g, [x, top, x + bw / 2, top - ph, x + bw, top], color); poly(g, [x + bw / 2, top - ph, x + bw, top, x + bw * .6, top], mix(color, '#000000', .38));
        } else if (kind < .72) {
          const ow = bw * .12, oh = Math.min(bw * (.9 + S() * .5), h * hMax * 1.1), ox = x + bw / 2;
          g.fillStyle = color; g.fillRect(ox - ow / 2, top - oh, ow, oh + 2 * u); poly(g, [ox - ow / 2, top - oh, ox, top - oh - ow * 1.1, ox + ow / 2, top - oh], color);
        }
        x += bw * (1.15 + S() * 1.3);
      }
    }
    g.fillStyle = vgrad(g, h, [[0, 'rgba(14,6,2,0)'], [.8, 'rgba(14,6,2,0)'], [1, 'rgba(14,6,2,.6)']]); g.fillRect(0, 0, w, h);
  },
};

function leafShape(g, x, y, a, len, wid, col) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .5, -wid, len, 0); g.quadraticCurveTo(len * .5, wid, 0, 0); g.fillStyle = col; g.fill();
  seg(g, 0, 0, len * .85, 0, 'rgba(160,220,170,.14)', Math.max(1, wid * .08));
  g.restore();
}
function crystal(g, x, y, a, len, wid, pink, outline = true) {
  const c = pink ? ['#ffe3fa', '#ff6ad8', '#8c1f86'] : ['#e9ffff', '#57dcff', '#1b6fb0'];
  g.save(); g.translate(x, y); g.rotate(a);
  poly(g, [0, -wid / 2, len * .72, -wid / 2, len, 0, len * .72, wid / 2, 0, wid / 2], c[1]);
  if (outline) ink(g, '#1a0d33', 1.4);
  poly(g, [0, -wid / 2, len * .72, -wid / 2, len, 0, 0, 0], c[0]);
  poly(g, [0, wid / 2, len * .72, wid / 2, len, 0, len * .5, wid * .12, 0, wid * .12], c[2]);
  seg(g, len * .12, -wid * .28, len * .62, -wid * .28, 'rgba(255,255,255,.85)', .9);
  g.restore();
}

/* ---------- lo que se mueve en el cielo ---------- */
function skyFx(theme, g, w, h, u, t, ang) {
  g.save(); g.translate(w / 2, h / 2); g.rotate(ang * .1); g.translate(-w / 2, -h / 2);
  FX[theme](g, w, h, u, t);
  g.restore();
}
function gear(g, x, y, r, teeth, a, col, hole) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath();
  for (let i = 0; i < teeth; i++) {
    const s = i / teeth * TAU, d = TAU / teeth;
    for (const [p, rr] of [[0, r * .86], [.18, r], [.46, r], [.64, r * .86]]) g.lineTo(Math.cos(s + d * p) * rr, Math.sin(s + d * p) * rr);
  }
  g.closePath();
  g.moveTo(r * .62, 0); g.arc(0, 0, r * .62, 0, TAU, true);
  g.fillStyle = col; g.fill('evenodd');
  for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.fillRect(-r * .07, 0, r * .14, r * .66); }
  circ(g, 0, 0, r * .2, col); circ(g, 0, 0, r * .07, hole);
  g.restore();
}
const FX = {
  templo(g, w, h, u, t) {
    for (let i = 0; i < 34; i++) {
      const bx = hash(i, 1) * w, by = h * (.15 + hash(i, 2) * .8), k = .4 + hash(i, 3);
      const x = bx + Math.sin(t * k * .6 + i) * 40 * u, y = by + Math.cos(t * k * .45 + i * 2) * 26 * u;
      const a = Math.max(0, Math.sin(t * (1 + k) + i * 1.7));
      glow(g, x, y, (7 + k * 7) * u, '200,255,110', a * .5); circ(g, x, y, (.8 + k) * u, `rgba(240,255,190,${a})`);
    }
    for (let i = 0; i < 9; i++) {                       // hojas que caen
      const v = 16 + hash(i, 6) * 22, y = ((hash(i, 7) * h * 1.2 + t * v * u) % (h * 1.2)) - h * .1;
      const x = hash(i, 8) * w + Math.sin(t * .9 + i) * 34 * u;
      leafShape(g, x, y, t * (i % 2 ? .8 : -.6) + i, 13 * u, 4.5 * u, i % 3 ? 'rgba(96,170,92,.55)' : 'rgba(170,190,80,.5)');
    }
  },
  mina(g, w, h, u, t) {
    for (let i = 0; i < 30; i++) {
      const x = hash(i, 11) * w, y = hash(i, 12) * h, a = Math.pow(Math.max(0, Math.sin(t * (.7 + hash(i, 13)) + i * 2.3)), 6);
      if (a > .02) sparkle(g, x, y, (2 + a * 5) * u, `rgba(${i % 2 ? '180,245,255' : '255,180,235'},${a})`);
    }
    for (let i = 0; i < 6; i++) {                       // goteras
      const p = (t * (.33 + hash(i, 14) * .2) + hash(i, 15)) % 1, x = hash(i, 16) * w, y = h * .06 + p * p * h * .9;
      seg(g, x, y - (4 + p * 16) * u, x, y, 'rgba(130,215,255,.42)', 1.7 * u);
    }
  },
  torre(g, w, h, u, t) {
    const col = 'rgba(30,14,40,.34)', hole = 'rgba(255,200,140,.25)';
    gear(g, w * .06, h * .2, 120 * u, 18, t * .12, col, hole);
    gear(g, w * .06 + 168 * u, h * .2 + 60 * u, 68 * u, 11, -t * .197 + .2, col, hole);
    gear(g, w * .95, h * .82, 150 * u, 22, -t * .09, col, hole);
    gear(g, w * .95 - 190 * u, h * .82 + 52 * u, 56 * u, 9, t * .22, col, hole);
    for (let i = 0; i < 10; i++) {                      // vapor
      const p = (t * .09 + i / 10) % 1, x = w * (.16 + (i % 3) * .33) + Math.sin(p * 6 + i) * 16 * u, y = h * (1.02 - p * .5);
      circ(g, x, y, (8 + p * 34) * u, `rgba(255,225,215,${.075 * Math.sin(p * Math.PI)})`);
    }
  },
  palacio(g, w, h, u, t) {
    for (let i = 0; i < 44; i++) {
      const x = hash(i, 1) * w, y = hash(i, 2) * h * .8, k = hash(i, 4);
      const a = Math.pow(Math.max(0, Math.sin(t * (1 + k) + hash(i, 3) * TAU)), 3);
      sparkle(g, x, y, (1.5 + k * 3.5) * u * (.5 + a), `rgba(232,238,255,${.2 + a * .8})`);
    }
    const cyc = t % 8.5;
    if (cyc < .9) {
      const n = Math.floor(t / 8.5), x = (.15 + hash(n, 9) * .6) * w, y = (.08 + hash(n, 11) * .25) * h, p = cyc / .9;
      const hx = x + p * 190 * u, hy = y + p * 80 * u;
      seg(g, hx - 55 * u * (1 - p * .5), hy - 23 * u * (1 - p * .5), hx, hy, lin(g, hx - 55 * u, hy - 23 * u, hx, hy, 'rgba(255,255,255,0)', `rgba(255,255,255,${1 - p})`), 1.6 * u);
    }
  },
  cripta(g, w, h, u, t) {
    for (let i = 0; i < 46; i++) {                                    // granos de arena que arrastra el viento
      const k = hash(i, 1), p = (t * (.03 + k * .05) + hash(i, 2)) % 1, x = (p * 1.2 - .1) * w, y = (hash(i, 3) * .8 + .1) * h + Math.sin(t * .8 + i) * 8 * u;
      circ(g, x, y, (.8 + k * 1.4) * u, `rgba(255,214,150,${.1 + .22 * k})`);
    }
    for (let i = 0; i < 20; i++) {                                    // destellos de oro entre la arena
      const a = Math.pow(Math.max(0, Math.sin(t * (.8 + hash(i, 4)) + hash(i, 5) * TAU)), 4);
      sparkle(g, hash(i, 6) * w, hash(i, 7) * h * .85, (1.5 + hash(i, 8) * 3) * u * (.4 + a), `rgba(255,236,170,${.15 + a * .8})`);
    }
  },
};

/* ============================================================
   SALA: parte fija (se vuelve a pintar si se rompe un muro)
   ============================================================ */
function renderRoom(s, k) {
  const th = themeOf(s), name = nameOf(s), W = s.W * T, H = s.H * T;
  const c = mk((W + M * 2) * k, (H + M * 2) * k), g = c.getContext('2d');
  g.scale(k, k); g.translate(M, M);
  const lights = [];
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
  BACK[name](g, s, th, lights);
  occlusion(g, s, th);
  g.restore();
  g.save(); g.beginPath();
  for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) if (wallAt(s, x, y)) g.rect(x * T - .3, y * T - .3, T + .6, T + .6);
  g.clip();
  MASONRY[name](g, s, th);
  g.restore();
  cracked(g, s, th);
  edges(g, s, th);
  TRIM[name](g, s, th, lights);
  caps(g, s, th);
  for (const sp of s.spikes) spikes(g, sp, th, name);
  frame(g, W, H, th, name);
  return { canvas: c, lights };
}

// sombra suave donde el fondo se junta con los muros
function occlusion(g, s, th) {
  const dark = `rgba(${th.shade},.68)`, clear = `rgba(${th.shade},0)`, d = 18;
  for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
    if (wallAt(s, x, y)) continue;
    const X = x * T, Y = y * T;
    if (wallAt(s, x, y - 1)) { g.fillStyle = lin(g, 0, Y, 0, Y + d * 1.35, dark, clear); g.fillRect(X, Y, T, d * 1.35); }
    if (wallAt(s, x, y + 1)) { g.fillStyle = lin(g, 0, Y + T, 0, Y + T - d * .7, dark, clear); g.fillRect(X, Y + T - d * .7, T, d * .7); }
    if (wallAt(s, x - 1, y)) { g.fillStyle = lin(g, X, 0, X + d, 0, dark, clear); g.fillRect(X, Y, d, T); }
    if (wallAt(s, x + 1, y)) { g.fillStyle = lin(g, X + T, 0, X + T - d, 0, dark, clear); g.fillRect(X + T - d, Y, d, T); }
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      if (!wallAt(s, x + dx, y + dy) || wallAt(s, x + dx, y) || wallAt(s, x, y + dy)) continue;
      const cx = X + (dx > 0 ? T : 0), cy = Y + (dy > 0 ? T : 0);
      g.fillStyle = rad(g, cx, cy, 0, d, dark, clear); g.fillRect(dx > 0 ? cx - d : cx, dy > 0 ? cy - d : cy, d, d);
    }
  }
}

// casillas libres donde cabe un adorno de fondo de w×h casillas
function freeSpots(s, w, h, seed) {
  const out = [];
  for (let y = 1; y + h < s.H; y++) for (let x = 1; x + w < s.W; x++) {
    let ok = true;
    for (let j = 0; j < h && ok; j++) for (let i = 0; i < w; i++) if (wallAt(s, x + i, y + j)) { ok = false; break; }
    if (ok) out.push([x, y]);
  }
  return out.sort((a, b) => hash(a[0], a[1], seed) - hash(b[0], b[1], seed));
}
function spread(list, n, minDist) {
  const out = [];
  for (const p of list) { if (out.length >= n) break; if (out.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) >= minDist)) out.push(p); }
  return out;
}

const BACK = {
  templo(g, s, th, lights) {
    const W = s.W * T, H = s.H * T, tones = ['#1f413c', '#244742', '#1b3936', '#294c42'];
    g.fillStyle = '#10272a'; g.fillRect(0, 0, W, H);
    for (let r = 0; r * 34 < H; r++) {
      let x = -hash(r, 5, s.i) * 60, c = 0;
      while (x < W) {
        const w = 44 + hash(r, c, s.i) * 36, y = r * 34;
        box(g, x + 1.2, y + 1.2, w - 2.4, 31.6, 7, tones[hash(c, r, 3) * 4 | 0]);
        seg(g, x + 8, y + 3, x + w - 8, y + 3, 'rgba(190,255,220,.075)', 1.4);
        seg(g, x + 7, y + 30, x + w - 7, y + 30, 'rgba(0,10,12,.34)', 2);
        for (let i = 0; i < 4; i++) circ(g, x + 6 + hash(c, r, i) * (w - 12), y + 6 + hash(r, c, i + 8) * 22, .8 + hash(i, r, c), 'rgba(160,230,190,.07)');
        x += w; c++;
      }
    }
    // relieves tallados
    for (const [x, y] of spread(freeSpots(s, 2, 2, s.i + 5), 2, 4)) glyph(g, x * T + T, y * T + T, hash(x, y, s.i) * 3 | 0);
    // hornacinas con cielo
    for (const [x, y] of spread(freeSpots(s, 1, 2, s.i + 9), 2, 4)) niche(g, x * T + 20, y * T + 42, ['#ffd98a', '#f08a5c', '#6a4f86'], '#2f5a4e', lights);
    // matas de helecho en el fondo
    for (let i = 0; i < 26; i++) {
      const x = hash(i, s.i, 41) * W, y = hash(i, s.i, 43) * H;
      if (!wallAt(s, x / T | 0, y / T | 0) && wallAt(s, x / T | 0, (y / T | 0) + 1)) {
        const base = ((y / T | 0) + 1) * T;
        for (let j = 0; j < 7; j++) leafShape(g, x, base, -Math.PI / 2 + (j - 3) * .36 + (hash(i, j) - .5) * .3, 16 + hash(j, i) * 14, 4.4, j % 2 ? '#2a5a43' : '#326a48');
      }
    }
  },
  mina(g, s, th, lights) {
    const W = s.W * T, H = s.H * T;
    g.fillStyle = '#181030'; g.fillRect(0, 0, W, H);
    const step = 34, tones = ['#1f1639', '#251a42', '#1a1232', '#291d47'];
    for (let j = -1; j * step < H + step; j++) for (let i = -1; i * step < W + step; i++) {
      const cx = i * step + (j & 1) * 17 + hash(i, j, 1) * 14 - 7, cy = j * step + hash(i, j, 2) * 14 - 7, pts = [];
      for (let q = 0; q < 6; q++) { const a = q / 6 * TAU + hash(i, j, q) * .7, r = 17 + hash(j, i, q) * 10; pts.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      poly(g, pts, tones[hash(i, j, s.i) * 4 | 0]); ink(g, 'rgba(8,3,22,.55)', 1.4);
      poly(g, [pts[6], pts[7], pts[8], pts[9], pts[10], pts[11], cx, cy], 'rgba(190,160,255,.055)');
    }
    // entibado de madera
    for (const [x] of spread(freeSpots(s, 1, 2, s.i + 3).filter(([x]) => x % 3 === 1), 2, 3)) {
      const X = x * T + 20;
      wood(g, X - 7, 0, 14, H);
    }
    const [bx, by] = freeSpots(s, 3, 1, s.i + 4)[0] || [2, 2];
    wood(g, 0, by * T + 4, W, 11, true);
    for (const [x, y] of spread(freeSpots(s, 1, 1, s.i + 8), 7, 2.6)) {
      const X = x * T + 8 + hash(x, y) * 24, Y = y * T + 8 + hash(y, x) * 24, pink = hash(x, y, 4) < .45;
      glow(g, X, Y, 26, pink ? '255,90,215' : '90,225,255', .2);
      for (let j = 0; j < 3; j++) sparkle(g, X + (hash(x, j) - .5) * 24, Y + (hash(y, j) - .5) * 24, 2 + hash(j, x, y) * 3, pink ? 'rgba(255,190,240,.5)' : 'rgba(190,245,255,.5)');
    }
  },
  torre(g, s, th, lights) {
    const W = s.W * T, H = s.H * T, tones = ['#3a2830', '#33232b', '#412e36', '#37262e'];
    g.fillStyle = '#21151b'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 60) for (let x = (y / 60 & 1) * -30; x < W; x += 60) {
      box(g, x + 1.5, y + 1.5, 57, 57, 4, tones[hash(x / 30 | 0, y / 60 | 0, s.i) * 4 | 0]);
      seg(g, x + 6, y + 4, x + 54, y + 4, 'rgba(255,210,170,.07)', 1.4);
      for (const [dx, dy] of [[8, 8], [52, 8], [8, 52], [52, 52]]) { circ(g, x + dx, y + dy, 2, 'rgba(255,220,180,.13)'); circ(g, x + dx + .6, y + dy + .8, 1.3, 'rgba(0,0,0,.35)'); }
    }
    // engranajes de fondo
    for (const [i, [x, y]] of spread(freeSpots(s, 2, 2, s.i + 2), 3, 3.5).entries()) {
      const r = 36 + hash(x, y, i) * 20;
      gear(g, x * T + 40, y * T + 40, r, 14, hash(x, y), 'rgba(196,140,90,.13)', 'rgba(0,0,0,.4)');
    }
    clockFace(g, W / 2, H / 2, Math.min(W, H) * .2);
    // tuberías
    for (const [x, y] of spread(freeSpots(s, 1, 1, s.i + 6).filter(([x, y]) => wallAt(s, x, y - 1)), 2, 4)) pipe(g, x * T + 8, y * T, 3 * T, W);
    for (const [x, y] of spread(freeSpots(s, 1, 2, s.i + 9), 2, 4)) niche(g, x * T + 20, y * T + 42, ['#ffe0a0', '#f08a5c', '#5a2f66'], '#6a4a45', lights);
  },
  palacio(g, s, th, lights) {
    const W = s.W * T, H = s.H * T, bw = 46, bh = 23, tones = ['#2b2958', '#2f2d60', '#272553', '#322f64'];
    g.fillStyle = '#1b1940'; g.fillRect(0, 0, W, H);
    for (let r = 0; r * bh < H; r++) for (let c = -1; c * bw < W; c++) {
      const x = c * bw + (r % 2) * bw / 2, y = r * bh, h = hash(c, r, s.i);
      box(g, x + 1, y + 1, bw - 2, bh - 2, 4, tones[h * 4 | 0]);
      g.fillStyle = 'rgba(175,175,255,.08)'; g.fillRect(x + 4, y + 2, bw - 8, 1.4);
      g.fillStyle = 'rgba(0,0,20,.22)'; g.fillRect(x + 4, y + bh - 3.2, bw - 8, 1.6);
    }
    // damasco
    for (let y = 20; y < H; y += 48) for (let x = ((y / 48 | 0) & 1) * 30 + 10; x < W; x += 60) {
      poly(g, [x, y - 9, x + 4, y - 2, x + 11, y, x + 4, y + 2, x, y + 9, x - 4, y + 2, x - 11, y, x - 4, y - 2], 'rgba(208,180,255,.07)');
      circ(g, x, y, 2.2, 'rgba(255,214,130,.13)');
    }
    emblem(g, W / 2, H / 2, Math.min(W, H) * .22);
    for (const [x, y] of spread(freeSpots(s, 1, 2, s.i + 9), 3, 4)) niche(g, x * T + 20, y * T + 42, ['#0a123c', '#21458a', '#4d73b8'], '#4a477e', lights, true);
  },
  cripta(g, s, th, lights) {
    const W = s.W * T, H = s.H * T, bw = 46, bh = 23, tones = ['#46321c', '#4d371f', '#41301b', '#4a3520'];
    g.fillStyle = '#2d200f'; g.fillRect(0, 0, W, H);
    for (let r = 0; r * bh < H; r++) for (let c = -1; c * bw < W; c++) {
      const x = c * bw + (r % 2) * bw / 2, y = r * bh, h = hash(c, r, s.i);
      box(g, x + 1, y + 1, bw - 2, bh - 2, 3, tones[h * 4 | 0]);
      g.fillStyle = 'rgba(255,225,160,.07)'; g.fillRect(x + 4, y + 2, bw - 8, 1.4);
      g.fillStyle = 'rgba(10,4,0,.25)'; g.fillRect(x + 4, y + bh - 3.2, bw - 8, 1.6);
    }
    for (let y = 46; y < H - 20; y += 138) {                           // frisos de jeroglíficos
      g.fillStyle = 'rgba(30,18,6,.55)'; g.fillRect(0, y - 11, W, 22);
      seg(g, 0, y - 11, W, y - 11, 'rgba(230,181,82,.5)', 1.4); seg(g, 0, y + 11, W, y + 11, 'rgba(230,181,82,.5)', 1.4);
      for (let x = 18; x < W - 10; x += 30) glifo(g, x + hash(x | 0, y | 0) * 4, y, hash(x | 0, y | 0, 3) * 5 | 0, true);
    }
    sol(g, W / 2, H / 2, Math.min(W, H) * .2);
    for (const [x, y] of spread(freeSpots(s, 1, 2, s.i + 9), 3, 4)) niche(g, x * T + 20, y * T + 42, ['#2a1408', '#6a3a14', '#c8782c'], '#8a6a3a', lights, false);
  },
};

function niche(g, x, y, sky, stone, lights, moon) {
  const w = 30, h = 54, top = y - h / 2;
  const path = p => { g.beginPath(); g.moveTo(x - w / 2 - p, top + h + p); g.lineTo(x - w / 2 - p, top + w / 2); g.arc(x, top + w / 2, w / 2 + p, Math.PI, 0); g.lineTo(x + w / 2 + p, top + h + p); g.closePath(); };
  glow(g, x, y, 50, moon ? '90,140,255' : '255,170,90', .18);
  path(5); g.fillStyle = stone; g.fill(); ink(g, 'rgba(8,6,20,.8)', 1.6);
  path(0); g.fillStyle = lin(g, x, top, x, top + h, ...(moon ? sky : [sky[2], sky[1], sky[0]])); g.fill();
  g.save(); path(0); g.clip();
  if (moon) {
    glow(g, x + 5, top + 14, 22, '255,236,180', .6); circ(g, x + 5, top + 14, 6, '#ffefc0'); circ(g, x + 8, top + 12, 5.4, '#152a62');
    for (let i = 0; i < 7; i++) circ(g, x - 12 + hash(i, x | 0) * 24, top + 5 + hash(i, y | 0) * 30, .75, 'rgba(255,255,255,.85)');
  } else circ(g, x + 4, top + 30, 7, 'rgba(255,236,180,.9)');
  poly(g, [x - 17, top + h, x - 17, top + 39, x - 8, top + 32, x - 3, top + 41, x + 5, top + 34, x + 17, top + 43, x + 17, top + h], moon ? '#111944' : 'rgba(30,20,40,.85)');
  g.restore();
  g.beginPath(); g.moveTo(x, top); g.lineTo(x, top + h);
  for (const yy of [top + w / 2 + 3, top + h - 14]) { g.moveTo(x - w / 2, yy); g.lineTo(x + w / 2, yy); }
  ink(g, stone, 2.4);
  box(g, x - w / 2 - 8, top + h + 3, w + 16, 6, 2, mix(stone, '#ffffff', .12)); ink(g, 'rgba(8,6,20,.8)', 1.4);
}
function glyph(g, x, y, kind) {
  g.save(); g.translate(x, y);
  const dark = 'rgba(6,24,22,.55)', lit = 'rgba(160,240,200,.11)';
  for (const [o, col] of [[1.6, lit], [0, dark]]) {
    g.save(); g.translate(o, o);
    for (const r of [34, 27]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); ink(g, col, 2.4); }
    if (kind === 0) { for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); seg(g, 0, -20, 0, -27, col, 3); } g.beginPath(); g.arc(0, 0, 13, 0, TAU); ink(g, col, 2.4); for (const sx of [-5, 5]) circ(g, sx, -3, 2.4, col); g.beginPath(); g.arc(0, 2, 6, .2, Math.PI - .2); ink(g, col, 2.4); }
    else if (kind === 1) { g.beginPath(); for (let a = 0; a < 16; a += .2) { const r = 2 + a * 1.35; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ink(g, col, 2.6); }
    else { g.beginPath(); g.moveTo(-22, 0); g.quadraticCurveTo(0, -20, 22, 0); g.quadraticCurveTo(0, 20, -22, 0); ink(g, col, 2.6); g.beginPath(); g.arc(0, 0, 7, 0, TAU); ink(g, col, 2.6); seg(g, 0, 9, -5, 22, col, 2.6); }
    g.restore();
  }
  g.restore();
}
function clockFace(g, x, y, r) {
  g.save(); g.translate(x, y);
  circ(g, 0, 0, r, 'rgba(255,220,170,.055)');
  for (const rr of [r, r * .88]) { g.beginPath(); g.arc(0, 0, rr, 0, TAU); ink(g, 'rgba(255,214,150,.13)', 2.6); }
  for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); seg(g, 0, -r * .86, 0, -r * (i % 3 === 2 ? .7 : .77), 'rgba(255,214,150,.17)', i % 3 === 2 ? 4 : 2); }
  seg(g, 0, 0, -r * .42, -r * .24, 'rgba(255,214,150,.2)', 4.5); seg(g, 0, 0, r * .16, -r * .7, 'rgba(255,214,150,.2)', 3);
  circ(g, 0, 0, 5, 'rgba(255,214,150,.28)');
  g.restore();
}
function emblem(g, x, y, r) {
  g.save(); g.translate(x, y); g.scale(r / 98, r / 98);
  for (const rr of [98, 85, 26]) { g.beginPath(); g.arc(0, 0, rr, 0, TAU); ink(g, 'rgba(210,190,255,.09)', 3); }
  for (let i = 0; i < 24; i++) { g.rotate(TAU / 24); seg(g, 0, -85, 0, -98, 'rgba(210,190,255,.09)', 3); }
  for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); poly(g, [0, i % 2 ? -62 : -80, 9, -28, 0, -33, -9, -28], 'rgba(210,190,255,.07)'); }
  g.restore();
}
function wood(g, x, y, w, h, horiz) {
  box(g, x, y, w, h, 2, horiz ? lin(g, 0, y, 0, y + h, '#5a3a2a', '#3a2318', '#24140d') : lin(g, x, 0, x + w, 0, '#5a3a2a', '#3a2318', '#24140d')); ink(g, '#120806', 1.6);
  const len = horiz ? w : h;
  for (let i = 8; i < len; i += 23) {
    if (horiz) { seg(g, x + i, y + 3, x + i + 11, y + 3.6, 'rgba(255,190,140,.14)', 1); seg(g, x + i + 7, y + h - 3, x + i + 17, y + h - 3.4, 'rgba(0,0,0,.4)', 1); }
    else { seg(g, x + 4, y + i, x + 4.6, y + i + 11, 'rgba(255,190,140,.14)', 1); seg(g, x + w - 4, y + i + 7, x + w - 4.4, y + i + 17, 'rgba(0,0,0,.4)', 1); }
  }
  for (let i = 20; i < len; i += 120) {
    const [bx, by, bw, bh] = horiz ? [x + i, y - 2, 8, h + 4] : [x - 2, y + i, w + 4, 8];
    box(g, bx, by, bw, bh, 1.5, '#4a4a66'); ink(g, '#120806', 1.2); circ(g, bx + bw / 2, by + bh / 2, 1.6, '#a9a9c8');
  }
}
function pipe(g, x, y, len, W) {
  const col = ['#7a5a48', '#b8896a', '#4a332a'];
  box(g, x - 6, y - 4, 12, len * .7, 3, lin(g, x - 6, 0, x + 6, 0, col[2], col[1], col[0], col[2])); ink(g, '#150b08', 1.4);
  for (const yy of [y + 6, y + len * .7 - 14]) { box(g, x - 8.5, yy, 17, 8, 2, lin(g, x - 8, 0, x + 8, 0, col[2], col[1], col[2])); ink(g, '#150b08', 1.3); }
  circ(g, x, y + len * .35, 9, '#5d4334'); ink(g, '#150b08', 1.4); circ(g, x, y + len * .35, 6, '#d9c8a8'); seg(g, x, y + len * .35, x + 4, y + len * .35 - 3, '#b02a2a', 1.4);
}

/* ---------- sillería de los muros ---------- */
const MASONRY = {
  templo(g, s, th) {
    const W = s.W * T, H = s.H * T;
    g.fillStyle = th.mortar; g.fillRect(0, 0, W, H);
    for (let r = 0; r * 20 < H; r++) {
      let x = -hash(r, 3, s.i) * 40, c = 0;
      while (x < W) {
        const w = 26 + hash(r, c, s.i) * 30, y = r * 20, base = th.tiles[hash(c, r, 7) * 4 | 0];
        box(g, x + 1, y + 1, w - 2, 18, 5, lin(g, 0, y, 0, y + 20, mix(base, '#fff4d0', .28), base, mix(base, '#3a2a14', .28)));
        seg(g, x + 5, y + 3.2, x + w - 6, y + 3.2, 'rgba(255,246,216,.4)', 1.4);
        for (let i = 0; i < 7; i++) circ(g, x + 4 + hash(c, r, i) * (w - 8), y + 4 + hash(r, c, i + 20) * 12, .5 + hash(i, r, c) * 1.1, i % 2 ? 'rgba(255,240,200,.3)' : 'rgba(70,50,25,.3)');
        if (hash(c, r, 11) > .84) { const px = x + 6 + hash(r, c) * (w - 14); g.beginPath(); g.moveTo(px, y + 2); g.lineTo(px + 4, y + 8); g.lineTo(px + 1, y + 12); g.lineTo(px + 6, y + 18); ink(g, 'rgba(62,44,22,.6)', 1.1); }
        x += w; c++;
      }
    }
  },
  mina(g, s, th) {
    const W = s.W * T, H = s.H * T, step = 16;
    g.fillStyle = th.mortar; g.fillRect(0, 0, W, H);
    for (let j = 0; j * step < H + step; j++) for (let i = 0; i * step < W + step; i++) {
      const cx = i * step + (j & 1) * 8 + hash(i, j, 1) * 7 - 3, cy = j * step + hash(i, j, 2) * 7 - 3;
      const gx = clamp(cx / T | 0, 0, s.W - 1), gy = clamp(cy / T | 0, 0, s.H - 1);
      if (!wallAt(s, gx, gy) && !wallAt(s, gx - 1, gy) && !wallAt(s, gx, gy - 1)) continue;
      const pts = [], R = 10.5 + hash(i, j, 3) * 3.5;
      for (let q = 0; q < 6; q++) { const a = q / 6 * TAU + hash(i, j, q + 4) * .7, r = R * (.78 + hash(j, i, q) * .42); pts.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      const base = th.tiles[hash(i, j, s.i) * 4 | 0];
      poly(g, pts, lin(g, cx - R, cy - R, cx + R, cy + R, mix(base, '#d9c8ff', .3), base, mix(base, '#0c0420', .42)));
      ink(g, 'rgba(18,8,36,.55)', 1.1);
      poly(g, [pts[6], pts[7], pts[8], pts[9], cx - 1, cy - 1], 'rgba(235,225,255,.14)');
    }
  },
  torre(g, s, th) {
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
      if (!wallAt(s, x, y)) continue;
      const X = x * T, Y = y * T, h = hash(x, y, s.i), base = h > .82 ? '#848ca0' : th.tiles[hash(x, y, 4) * 4 | 0];
      g.fillStyle = th.mortar; g.fillRect(X, Y, T, T);
      box(g, X + .8, Y + .8, T - 1.6, T - 1.6, 4, lin(g, X, Y, X + T, Y + T, mix(base, '#fff0d0', .34), base, mix(base, '#200e08', .34)));
      g.beginPath(); g.moveTo(X + 6, Y + T - 6); g.lineTo(X + 6, Y + 6); g.lineTo(X + T - 6, Y + 6); ink(g, 'rgba(60,32,14,.4)', 1.4);
      g.beginPath(); g.moveTo(X + 6, Y + T - 6); g.lineTo(X + T - 6, Y + T - 6); g.lineTo(X + T - 6, Y + 6); ink(g, 'rgba(255,236,200,.32)', 1.4);
      for (const [dx, dy] of [[5, 5], [35, 5], [5, 35], [35, 35]]) { circ(g, X + dx + .5, Y + dy + .7, 2.3, 'rgba(40,18,8,.55)'); circ(g, X + dx, Y + dy, 1.9, mix(base, '#fff4dc', .5)); }
      if (h < .12) for (let i = 0; i < 4; i++) box(g, X + 10, Y + 11 + i * 5.2, 20, 2.6, 1.3, 'rgba(36,16,8,.62)');
      else if (h < .2) gear(g, X + 20, Y + 20, 10, 9, h * 30, 'rgba(58,30,12,.55)', mix(base, '#fff0d0', .3));
    }
  },
  palacio(g, s, th) {
    const W = s.W * T, H = s.H * T;
    g.fillStyle = th.mortar; g.fillRect(0, 0, W, H);
    for (let r = 0; r * 20 < H; r++) for (let c = -1; c * 40 < W; c++) {
      const x = c * 40 + (r % 2 ? 26 : 6), y = r * 20, h = hash(c, r, 5 + s.i), base = th.tiles[h * 4 | 0];
      box(g, x + 1, y + 1, 38, 18, 3.5, lin(g, x, y, x + 30, y + 22, mix(base, '#e6e4ff', .2), base, mix(base, '#140a30', .2)));
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 4, y + 2, 32, 1.6);
      g.beginPath(); g.moveTo(x + 2, y + 5 + hash(c, r) * 10);                 // veta del mármol
      g.bezierCurveTo(x + 12, y + hash(r, c, 2) * 20, x + 24, y + hash(c, r, 3) * 20, x + 38, y + 5 + hash(r, c, 4) * 10);
      ink(g, 'rgba(226,222,255,.2)', .9);
      for (let i = 0; i < 4; i++) circ(g, x + 4 + hash(c, r, i) * 32, y + 4 + hash(r, c, i + 3) * 12, .5 + hash(i, c, r) * .9, i % 2 ? 'rgba(255,255,255,.14)' : 'rgba(10,5,40,.22)');
    }
  },
  cripta(g, s, th) {
    const W = s.W * T, H = s.H * T;
    g.fillStyle = th.mortar; g.fillRect(0, 0, W, H);
    for (let r = 0; r * 20 < H; r++) for (let c = -1; c * 40 < W; c++) {
      const x = c * 40 + (r % 2 ? 26 : 6), y = r * 20, h = hash(c, r, 5 + s.i), base = th.tiles[h * 4 | 0];
      box(g, x + 1, y + 1, 38, 18, 2.5, lin(g, x, y, x + 30, y + 22, mix(base, '#fff2c8', .22), base, mix(base, '#3a1c06', .25)));
      g.fillStyle = 'rgba(255,248,210,.24)'; g.fillRect(x + 4, y + 2, 32, 1.5);
      g.fillStyle = 'rgba(60,30,6,.22)'; g.fillRect(x + 4, y + 16, 32, 1.4);
      for (let i = 0; i < 7; i++) circ(g, x + 3 + hash(c, r, i) * 34, y + 3 + hash(r, c, i + 5) * 14, .45 + hash(i, c, r) * .7, i % 2 ? 'rgba(255,246,210,.22)' : 'rgba(70,36,8,.2)');
      const gl = hash(c, r, 77);
      if (gl > .82) glifo(g, x + 19, y + 10, (gl * 100 | 0) % 5, false);
    }
  },
};

// muros agrietados: la pista para la dinamita
function cracked(g, s, th) {
  for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
    if (s.grid[y][x] !== 'X') continue;
    const X = x * T, Y = y * T;
    box(g, X + 1.5, Y + 1.5, T - 3, T - 3, 5, lin(g, X, Y, X + T, Y + T, mix(th.tiles[0], '#ffd9a0', .25), mix(th.tiles[1], '#5a2a10', .3))); ink(g, th.ink, 2);
    g.lineCap = 'round';
    for (const [w, col] of [[3.6, 'rgba(255,220,170,.4)'], [2.2, '#22120c']]) {
      for (const path of [[20, 3, 17, 12, 23, 17, 19, 25, 25, 37], [3, 15, 11, 19, 17, 12], [37, 22, 29, 25, 23, 17], [19, 25, 9, 32]]) {
        g.beginPath(); g.moveTo(X + path[0], Y + path[1]);
        for (let i = 2; i < path.length; i += 2) g.lineTo(X + path[i], Y + path[i + 1]);
        ink(g, col, w);
      }
    }
    g.lineCap = 'butt';
  }
}

// bisel iluminado y contorno en las caras que dan a la sala
function edges(g, s, th) {
  const open = (x, y) => !wallAt(s, x, y), B = 7, lines = [], inner = [];
  const [hi, lo] = th.bevel;
  for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
    if (!wallAt(s, x, y)) continue;
    const X = x * T, Y = y * T;
    if (open(x, y - 1)) { g.fillStyle = lin(g, 0, Y, 0, Y + B, hi, lo); g.fillRect(X, Y, T, B); lines.push([X, Y, X + T, Y]); inner.push([X, Y + B, X + T, Y + B]); }
    if (open(x, y + 1)) { g.fillStyle = lin(g, 0, Y + T, 0, Y + T - B, mix(hi, lo, .55), mix(lo, '#000000', .18)); g.fillRect(X, Y + T - B, T, B); lines.push([X, Y + T, X + T, Y + T]); inner.push([X, Y + T - B, X + T, Y + T - B]); }
    if (open(x - 1, y)) { g.fillStyle = lin(g, X, 0, X + B, 0, mix(hi, lo, .3), lo); g.fillRect(X, Y, B, T); lines.push([X, Y, X, Y + T]); inner.push([X + B, Y, X + B, Y + T]); }
    if (open(x + 1, y)) { g.fillStyle = lin(g, X + T, 0, X + T - B, 0, mix(hi, lo, .3), lo); g.fillRect(X + T - B, Y, B, T); lines.push([X + T, Y, X + T, Y + T]); inner.push([X + T - B, Y, X + T - B, Y + T]); }
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
      if (open(x + dx, y + dy) && !open(x + dx, y) && !open(x, y + dy)) { g.fillStyle = mix(hi, lo, .7); g.fillRect(X + (dx > 0 ? T - B : 0), Y + (dy > 0 ? T - B : 0), B, B); }
  }
  for (const [a, b, c, d] of inner) seg(g, a, b, c, d, 'rgba(20,10,30,.32)', 1.2);
  g.lineCap = 'round';
  for (const [a, b, c, d] of lines) seg(g, a, b, c, d, th.ink, 3);
  g.lineCap = 'butt';
}

const TRIM = {
  // alfombra de musgo sobre cada repisa
  templo(g, s) {
    for (let y = 1; y < s.H; y++) for (let x = 0; x < s.W;) {
      if (!(wallAt(s, x, y) && !wallAt(s, x, y - 1) && s.grid[y][x] !== 'J')) { x++; continue; }
      let e = x; while (e < s.W && wallAt(s, e, y) && !wallAt(s, e, y - 1) && s.grid[y][e] !== 'J') e++;
      moss(g, x * T, e * T, y * T);
      x = e;
    }
    for (let y = 1; y < s.H - 1; y++) for (let x = 0; x < s.W; x++) {       // matas en los costados
      if (!wallAt(s, x, y)) continue;
      for (const d of [-1, 1]) if (!wallAt(s, x + d, y) && hash(x, y, d + s.i) > .72) {
        const X = x * T + (d > 0 ? T : 0), Y = y * T + 8 + hash(y, x) * 24;
        for (let i = 0; i < 6; i++) circ(g, X - d * (1 + hash(i, x) * 4), Y + (hash(i, y) - .5) * 17, 1.6 + hash(i, x, y) * 2.6, i % 2 ? '#5d9c3c' : '#86c450');
      }
    }
  },
  // cristales que brotan de la roca
  mina(g, s, th, lights) {
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
      if (!wallAt(s, x, y) || s.grid[y][x] === 'J') continue;
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        if (wallAt(s, x + dx, y + dy) || hash(x * 7 + dx, y * 5 + dy, s.i + 3) < .84) continue;
        const along = 9 + hash(x, y, dx) * 22, pink = hash(y, x, s.i) < .45;
        const bx = x * T + (dx ? (dx > 0 ? T - 3 : 3) : along), by = y * T + (dy ? (dy > 0 ? T - 3 : 3) : along);
        const a = Math.atan2(dy, dx);
        glow(g, bx + dx * 7, by + dy * 7, 26, pink ? '255,90,215' : '90,225,255', .3);
        for (let j = -1; j <= 1; j++) crystal(g, bx + Math.abs(dy) * j * 5, by + Math.abs(dx) * j * 5, a + j * .45, j ? 8 : 13, j ? 4.6 : 6, pink);
        lights.push([bx + dx * 8, by + dy * 8, 48, .55]);
      }
    }
  },
  // remates de latón atornillados
  torre(g, s) {
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
      if (!wallAt(s, x, y) || s.grid[y][x] === 'J') continue;
      const X = x * T, Y = y * T;
      for (const [dx, dy, rx, ry, w, h] of [[0, -1, X, Y, T, 5], [0, 1, X, Y + T - 5, T, 5], [-1, 0, X, Y, 5, T], [1, 0, X + T - 5, Y, 5, T]]) {
        if (wallAt(s, x + dx, y + dy)) continue;
        g.fillStyle = dy ? lin(g, 0, ry, 0, ry + 5, '#ffe9ac', '#cf9433', '#7a5214') : lin(g, rx, 0, rx + 5, 0, '#ffe9ac', '#cf9433', '#7a5214'); g.fillRect(rx, ry, w, h);
        for (const p of [10, 30]) circ(g, rx + (dy ? p : 2.5), ry + (dy ? 2.5 : p), 1.3, '#5b3a08');
        const lx = x * T + (dx > 0 ? T : 0), ly = y * T + (dy > 0 ? T : 0);
        if (dy) seg(g, X, ly, X + T, ly, '#1d120d', 2.6); else seg(g, lx, Y, lx, Y + T, '#1d120d', 2.6);
      }
    }
  },
  // moldura dorada
  palacio(g, s) {
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
      if (!wallAt(s, x, y) || s.grid[y][x] === 'J') continue;
      const X = x * T, Y = y * T;
      if (!wallAt(s, x, y - 1)) { seg(g, X, Y + 5, X + T, Y + 5, '#e8b04a', 1.8); for (let i = 6; i < T; i += 13) circ(g, X + i, Y + 2.6, 1.1, '#8a6ab0'); }
      if (!wallAt(s, x, y + 1)) seg(g, X, Y + T - 5, X + T, Y + T - 5, '#b98830', 1.6);
      if (!wallAt(s, x - 1, y)) seg(g, X + 5, Y, X + 5, Y + T, '#c99a3c', 1.6);
      if (!wallAt(s, x + 1, y)) seg(g, X + T - 5, Y, X + T - 5, Y + T, '#c99a3c', 1.6);
    }
  },
  cripta(g, s) {
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
      if (!wallAt(s, x, y) || s.grid[y][x] === 'J') continue;
      const X = x * T, Y = y * T;
      if (!wallAt(s, x, y - 1)) { seg(g, X, Y + 5, X + T, Y + 5, '#f0c25a', 1.8); for (let i = 6; i < T; i += 13) circ(g, X + i, Y + 2.6, 1.1, '#2fc7b4'); }
      if (!wallAt(s, x, y + 1)) seg(g, X, Y + T - 5, X + T, Y + T - 5, '#b98830', 1.6);
      if (!wallAt(s, x - 1, y)) seg(g, X + 5, Y, X + 5, Y + T, '#c99a3c', 1.6);
      if (!wallAt(s, x + 1, y)) seg(g, X + T - 5, Y, X + T - 5, Y + T, '#c99a3c', 1.6);
    }
  },
};

function moss(g, x0, x1, y) {
  const depth = x => 4.5 + noise(x / 7, 5) * 6 + Math.max(0, noise(x / 13, 8) - .62) * 22;
  g.beginPath(); g.moveTo(x0, y + 1);
  for (let x = x0; x <= x1; x += 4) g.lineTo(x, y - 1.6 - noise(x / 9, 3) * 2.6);
  for (let x = x1; x >= x0; x -= 4) g.lineTo(x, y + depth(x));
  g.closePath();
  g.fillStyle = lin(g, 0, y - 4, 0, y + 13, '#b4e965', '#6fb341', '#3f7a2c'); g.fill(); ink(g, '#20401a', 1.5);
  for (let x = x0 + 3; x < x1 - 2; x += 5.5) {
    const r = hash(x | 0, y | 0);
    if (r > .5) leafShape(g, x, y - 2, -Math.PI / 2 + (r - .75) * 3.2, 5 + r * 4, 2.2, r > .75 ? '#a9e25c' : '#7fbd45');
    else if (r < .26) circ(g, x, y + 2 + r * 12, .9, 'rgba(230,255,170,.8)');
    if (r > .955) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; circ(g, x + Math.cos(a) * 2.6, y - 5 + Math.sin(a) * 2.6, 2, '#ffd9ec'); } circ(g, x, y - 5, 1.6, '#ffc23a'); }
  }
}

// cantoneras en las esquinas: ahí se enrolla la cuerda
function caps(g, s, th) {
  const [a, b, c] = th.cap;
  for (let vy = 1; vy < s.H; vy++) for (let vx = 1; vx < s.W; vx++) {
    const cells = [[-1, -1], [0, -1], [-1, 0], [0, 0]].map(([dx, dy]) => wallAt(s, vx + dx, vy + dy));
    if (cells.filter(Boolean).length !== 1) continue;
    const i = cells.indexOf(true);
    g.save(); g.translate(vx * T, vy * T); g.scale(i % 2 ? 1 : -1, i > 1 ? 1 : -1);
    poly(g, [-.5, -.5, 12, -.5, 12, 4.6, 4.6, 4.6, 4.6, 12, -.5, 12], lin(g, 0, 0, 12, 12, a, b, c));
    ink(g, th.ink, 1.5);
    circ(g, 2.8, 2.8, 1.7, '#fffbe4'); circ(g, 8.8, 2.3, 1, c); circ(g, 2.3, 8.8, 1, c);
    g.restore();
  }
}

function spikes(g, sp, th, name) {
  const [hi, lo, tip] = th.spikes;
  g.save(); g.translate(sp.x + 20, sp.y + 20);
  const turn = { d: 0, l: Math.PI / 2, u: Math.PI, r: -Math.PI / 2, m: 0 }[sp.side];
  if (sp.side === 'm') {                                   // bola de púas en mitad de la sala
    for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); poly(g, [-3.8, -8, 0, -16.5, 3.8, -8], hi); ink(g, th.ink, 1.4); }
    circ(g, 0, 0, 10.5, rad(g, -3, -3, 1, 13, hi, lo, '#2a1c40')); ink(g, th.ink, 1.7); circ(g, 0, 0, 3.6, tip);
    g.restore(); return;
  }
  g.rotate(turn);
  glow(g, 0, 12, 26, name === 'mina' ? '255,90,215' : '255,80,70', .2);
  for (let i = 0; i < 4; i++) {
    const x = -14.6 + i * 9.7, top = i % 2 ? 2.5 : -2 + hash(sp.x, i) * 2;
    poly(g, [x - 5, 16, x, top, x, 16], hi); poly(g, [x, top, x + 5, 16, x, 16], lo);
    poly(g, [x - 5, 16, x, top, x + 5, 16]); ink(g, th.ink, 1.5);
    poly(g, [x - 2, top + 6.4, x, top + .6, x + 2, top + 6.4], tip);
  }
  box(g, -20, 14.5, 40, 6, 2, lin(g, 0, 14, 0, 21, name === 'templo' ? '#8a6a44' : name === 'cripta' ? '#9a7a45' : '#8a80a6', name === 'templo' ? '#3f2d18' : name === 'cripta' ? '#4a3418' : '#32284c')); ink(g, th.ink, 1.5);
  for (const x of [-15, -5, 5, 15]) circ(g, x, 17.5, 1.3, 'rgba(255,240,220,.75)');
  g.restore();
}

function frame(g, W, H, th, name) {
  const [a, b, c] = th.frame, E = 13;
  g.beginPath(); g.rect(-E, -E, W + E * 2, H + E * 2); g.rect(0, 0, W, H);
  g.fillStyle = lin(g, 0, -E, W, H + E, a, b, a); g.fill('evenodd');
  if (name === 'templo') {                                  // marco de piedra tallada
    for (let x = 0; x < W; x += 24) for (const y of [-E + 3, H + 3]) { box(g, x + 3, y, 18, 7, 2, 'rgba(255,230,180,.14)'); seg(g, x + 5, y + 8, x + 19, y + 8, 'rgba(0,0,0,.3)', 1.4); }
    for (let y = 0; y < H; y += 24) for (const x of [-E + 3, W + 3]) { box(g, x, y + 3, 7, 18, 2, 'rgba(255,230,180,.14)'); seg(g, x + 8, y + 5, x + 8, y + 19, 'rgba(0,0,0,.3)', 1.4); }
  } else if (name === 'mina') {
    for (let x = 14; x < W; x += 58) for (const y of [-E / 2, H + E / 2]) { seg(g, x, y - 2, x + 30, y - 1, 'rgba(255,205,150,.3)', 1.2); seg(g, x + 8, y + 3, x + 40, y + 3, 'rgba(0,0,0,.45)', 1.2); }
  } else if (name === 'torre') {
    for (let x = 10; x < W; x += 30) for (const y of [-E / 2, H + E / 2]) { circ(g, x, y, 2.6, '#b9bdd0'); circ(g, x + .7, y + .7, 1.2, 'rgba(0,0,0,.4)'); }
    for (let y = 10; y < H; y += 30) for (const x of [-E / 2, W + E / 2]) { circ(g, x, y, 2.6, '#b9bdd0'); circ(g, x + .7, y + .7, 1.2, 'rgba(0,0,0,.4)'); }
  } else if (name === 'cripta') {
    for (let x = 6; x < W; x += 22) for (const y of [-E / 2, H + E / 2]) poly(g, [x, y + 3, x + 5, y - 3, x + 10, y + 3], 'rgba(255,224,150,.4)');
    for (let y = 6; y < H; y += 22) for (const x of [-E / 2, W + E / 2]) poly(g, [x - 3, y, x + 3, y + 5, x - 3, y + 10], 'rgba(255,224,150,.4)');
  }
  box(g, -E, -E, W + E * 2, H + E * 2, 9); ink(g, c, 4);
  g.strokeStyle = name === 'mina' ? '#c98d5a' : '#e8b04a'; g.lineWidth = 2.2; g.strokeRect(-5.5, -5.5, W + 11, H + 11);
  g.strokeStyle = th.ink; g.lineWidth = 2.4; g.strokeRect(-.5, -.5, W + 1, H + 1);
  for (const [x, y] of [[-6, -6], [W + 6, -6], [-6, H + 6], [W + 6, H + 6]]) {
    if (name === 'torre') { gear(g, x, y, 15, 10, x + y, '#d8a447', '#5d3a08'); g.beginPath(); g.arc(x, y, 15, 0, TAU); ink(g, 'rgba(36,20,4,.0)', 1); }
    else if (name === 'mina') { box(g, x - 10, y - 10, 20, 20, 4, lin(g, x - 10, y - 10, x + 10, y + 10, '#8f90b0', '#3f3f5c')); ink(g, c, 2); circ(g, x, y, 3, '#c7c8e0'); }
    else { circ(g, x, y, 10.5, rad(g, x - 3, y - 3, 1, 13, '#fff0b4', '#e2a53c', '#7d4c0c')); ink(g, c, 2); circ(g, x, y, 3.4, name === 'templo' ? '#4fbf72' : name === 'cripta' ? '#2fc7b4' : '#5d3a08'); }
  }
}

/* ============================================================
   COLGANTES: lianas, cadenas, estandartes y faroles que
   cuelgan según la gravedad (solo adorno)
   ============================================================ */
class Hanging {
  constructor(s) {
    this.theme = nameOf(s); this.items = [];
    for (const t of s.torches) this.add(t.x, t.cy * T + (wallAt(s, t.cx, t.cy - 1) ? 0 : 6), 2, 9, 'lantern', t.x);
    const busy = new Set([...s.rings, ...s.gems, ...s.torches, ...s.fruits].map(o => o.cx + ',' + o.cy));
    busy.add(s.chest.cx + ',' + s.chest.cy);
    const spots = [];
    for (let y = 1; y < s.H - 1; y++) for (let x = 1; x < s.W - 1; x++)
      if (!wallAt(s, x, y) && wallAt(s, x, y - 1) && s.grid[y - 1][x] !== 'J' && !busy.has(x + ',' + y)) spots.push([x, y]);
    spots.sort((a, b) => hash(a[0], a[1], s.i + 71) - hash(b[0], b[1], s.i + 71));
    const kind = { templo: 'vine', mina: 'chain', torre: 'weight', palacio: 'banner', cripta: 'banner' }[this.theme];
    const chosen = spread(spots, kind === 'vine' ? 7 : 4, kind === 'vine' ? 2 : 3);
    for (const [x, y] of chosen) {
      const room = !wallAt(s, x, y + 1) ? 2 : 1, h = hash(x, y, s.i);
      const n = kind === 'banner' ? 5 : room > 1 ? 5 + (h * 4 | 0) : 4;
      this.add(x * T + 8 + hash(y, x) * 24, y * T + 1, n, kind === 'banner' ? 9 : 8.5, kind, h);
    }
  }
  add(x, y, n, len, kind, seed) {
    this.items.push({ kind, len, seed, p: Array.from({ length: n + 1 }, (_, i) => ({ x, y: y + i * len, px: x, py: y + i * len })) });
  }
  update(s, dt, pushers) {
    const gx = Math.sin(s.ang) * SIM.GRAV * dt * dt, gy = Math.cos(s.ang) * SIM.GRAV * dt * dt;
    for (const it of this.items) {
      const p = it.p, damp = it.kind === 'banner' ? .965 : .985;
      for (let i = 1; i < p.length; i++) {
        const q = p[i], vx = (q.x - q.px) * damp, vy = (q.y - q.py) * damp;
        q.px = q.x; q.py = q.y; q.x += vx + gx; q.y += vy + gy;
        for (const o of pushers) {                                  // la baba y las rocas los apartan
          const dx = q.x - o.x, dy = q.y - o.y, d = Math.hypot(dx, dy), min = o.r + 3;
          if (d < min && d > .01) { q.x += dx / d * (min - d) * .6; q.y += dy / d * (min - d) * .6; }
        }
      }
      for (let k = 0; k < 4; k++) for (let i = 1; i < p.length; i++) {
        const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - it.len) / d;
        const wa = i === 1 ? 0 : .5, wb = i === 1 ? 1 : .5;
        a.x += dx * f * wa; a.y += dy * f * wa; b.x -= dx * f * wb; b.y -= dy * f * wb;
      }
      for (let i = 1; i < p.length; i++) {
        const q = p[i], cx = Math.floor(q.x / T), cy = Math.floor(q.y / T);
        if (SIM.solid(s, cx, cy)) { q.x = q.px; q.y = q.py; }
      }
    }
  }
  // focos de luz de los faroles
  lights(t) {
    return this.items.filter(i => i.kind === 'lantern').map(i => { const e = i.p[i.p.length - 1]; return [e.x, e.y, 125 + Math.sin(t * 9 + i.seed) * 5, 1]; });
  }
  draw(g, t, behind) {
    for (const it of this.items) {
      if ((it.kind === 'lantern') === behind) continue;
      HANG[it.kind](g, it, t, this.theme);
    }
  }
}

const trace = (g, p) => { g.beginPath(); g.moveTo(p[0].x, p[0].y); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2); g.lineTo(p[p.length - 1].x, p[p.length - 1].y); };
function chain(g, p, col, dark) {
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], an = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    g.beginPath(); g.ellipse(mx, my, Math.hypot(b.x - a.x, b.y - a.y) * .62, i % 2 ? 3 : 1.2, an, 0, TAU);
    ink(g, dark, 3); ink(g, col, 1.4);
  }
}
const HANG = {
  vine(g, it) {
    const p = it.p;
    g.lineCap = 'round';
    trace(g, p); ink(g, '#173318', 4.4); trace(g, p); ink(g, '#4f8c34', 2.2);
    for (let i = 1; i < p.length; i++) {
      const a = Math.atan2(p[i].y - p[i - 1].y, p[i].x - p[i - 1].x), side = i % 2 ? 1 : -1;
      const len = 9 + hash(i, it.seed * 100) * 5;
      g.save(); g.translate(p[i].x, p[i].y); g.rotate(a + side * 1.05);
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .55, -len * .5, len, 0); g.quadraticCurveTo(len * .55, len * .5, 0, 0);
      g.fillStyle = i % 3 ? '#77bb42' : '#a0d857'; g.fill(); ink(g, '#1c3c18', 1.1); seg(g, 1, 0, len * .75, 0, 'rgba(30,70,20,.6)', .8);
      g.restore();
    }
    const e = p[p.length - 1];
    if (it.seed > .55) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; circ(g, e.x + Math.cos(a) * 3, e.y + Math.sin(a) * 3, 2.7, it.seed > .8 ? '#ffb7dd' : '#fff0a8'); } circ(g, e.x, e.y, 2, '#f09a2a'); }
    g.lineCap = 'butt';
  },
  chain(g, it) {
    const p = it.p;
    chain(g, p, '#8f90b8', '#171028');
    const e = p[p.length - 1], d = p[p.length - 2], a = Math.atan2(e.y - d.y, e.x - d.x) - Math.PI / 2;
    g.save(); g.translate(e.x, e.y); g.rotate(a);
    if (it.seed > .5) { glow(g, 0, 8, 24, '90,225,255', .5); crystal(g, 0, 1, Math.PI / 2, 17, 9, false); }
    else { g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 6); g.arc(-4, 8, 4, -.2, Math.PI * .95); ink(g, '#171028', 4.6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 6); g.arc(-4, 8, 4, -.2, Math.PI * .95); ink(g, '#c9cbe6', 2.2); }
    g.restore();
  },
  weight(g, it) {
    const p = it.p;
    chain(g, p, '#d8a447', '#23130a');
    const e = p[p.length - 1], d = p[p.length - 2], a = Math.atan2(e.y - d.y, e.x - d.x) - Math.PI / 2;
    g.save(); g.translate(e.x, e.y); g.rotate(a);
    if (it.seed > .5) { box(g, -5.5, 0, 11, 15, [2, 2, 6, 6], lin(g, -6, 0, 6, 0, '#7a5214', '#ffe39a', '#c8902f', '#6a430c')); ink(g, '#23130a', 1.5); seg(g, -5, 4, 5, 4, 'rgba(70,40,5,.7)', 1.2); }
    else gear(g, 0, 9, 10, 9, it.seed * 9, '#c8902f', '#3a2306');
    g.restore();
  },
  banner(g, it, t, theme) {
    const p = it.p, w = 8.5;
    const side = i => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; return [-dy / l * w, dx / l * w]; };
    const L = [], R = [];
    for (let i = 0; i < p.length; i++) { const [nx, ny] = side(i); L.push([p[i].x + nx, p[i].y + ny]); R.push([p[i].x - nx, p[i].y - ny]); }
    const e = p[p.length - 1], d = p[p.length - 2];
    g.beginPath(); g.moveTo(L[0][0], L[0][1]);
    for (const [x, y] of L.slice(1)) g.lineTo(x, y);
    g.lineTo(e.x + (e.x - d.x) * -.55, e.y + (e.y - d.y) * -.55);
    for (const [x, y] of R.slice().reverse()) g.lineTo(x, y);
    g.closePath();
    g.fillStyle = theme === 'cripta' ? (it.seed > .5 ? '#1d8f86' : '#b8532a') : it.seed > .5 ? '#7a2e8c' : '#9c2a58'; g.fill(); ink(g, '#1a0c30', 2);
    g.beginPath(); g.moveTo((L[0][0] + p[0].x) / 2, (L[0][1] + p[0].y) / 2); for (let i = 1; i < p.length - 1; i++) g.lineTo((L[i][0] + p[i].x) / 2, (L[i][1] + p[i].y) / 2); ink(g, '#e8b04a', 1.3);
    g.beginPath(); g.moveTo((R[0][0] + p[0].x) / 2, (R[0][1] + p[0].y) / 2); for (let i = 1; i < p.length - 1; i++) g.lineTo((R[i][0] + p[i].x) / 2, (R[i][1] + p[i].y) / 2); ink(g, '#e8b04a', 1.3);
    const m = p[2]; circ(g, m.x, m.y, 4.6, '#f4b23a'); ink(g, '#1a0c30', 1.2); sparkle(g, m.x, m.y, 4, '#fff4c8');
    seg(g, p[0].x - 11, p[0].y, p[0].x + 11, p[0].y, '#1a0c30', 5); seg(g, p[0].x - 11, p[0].y, p[0].x + 11, p[0].y, '#e8b04a', 2.6);
  },
  lantern(g, it, t, theme) {
    const p = it.p, e = p[p.length - 1], d = p[p.length - 2], a = Math.atan2(e.y - d.y, e.x - d.x) - Math.PI / 2;
    chain(g, p, '#d0a04a', '#1c1004');
    g.save(); g.translate(e.x, e.y); g.rotate(a);
    const cold = theme === 'mina';
    glow(g, 0, 11, 38, cold ? '90,225,255' : '255,168,60', .5 + .08 * Math.sin(t * 11 + it.seed));
    poly(g, [-9, 6, -4.5, .5, 4.5, .5, 9, 6], lin(g, -9, 0, 9, 0, '#ffdf8a', '#c98a24', '#7c500f')); ink(g, '#241504', 1.5);
    box(g, -7, 6, 14, 13, 2, cold ? rad(g, 0, 13, 1, 11, '#f0ffff', '#6fe6ff', '#1f7ac0') : rad(g, 0, 13, 1, 11, '#fffbe0', '#ffc645', '#d86a1c')); ink(g, '#241504', 1.5);
    const f = Math.sin(t * 13 + it.seed) * .8;
    g.beginPath(); g.moveTo(f, 8); g.quadraticCurveTo(3.6, 13, 2.4, 15.5); g.quadraticCurveTo(0, 18, -2.4, 15.5); g.quadraticCurveTo(-3.6, 13, f, 8); g.fillStyle = '#fffbe0'; g.fill();
    seg(g, -3.6, 6, -3.6, 19, 'rgba(70,35,5,.75)', 1.2); seg(g, 3.6, 6, 3.6, 19, 'rgba(70,35,5,.75)', 1.2);
    box(g, -8.5, 19, 17, 3.6, 1.5, '#dca038'); ink(g, '#241504', 1.4);
    circ(g, 0, 25, 2.2, '#dca038'); ink(g, '#241504', 1);
    g.restore();
  },
};

return { M, THEMES, themeOf, nameOf, wallAt, makeSky, skyFx, renderRoom, Hanging, gear, crystal, leafShape };
})();
