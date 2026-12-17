/* Fondos propios para los mapas con tema (pantano, faro, cementerio, fortaleza, isla de los capitanes):
   cada uno pinta su horizonte y su primer plano, y tiene sus animaciones (luciérnagas, haz del faro, fuegos fatuos, banderas...). */
Object.assign(MT.Scenery.prototype, {
  paintThemed(layer) {
    const th = this.map.theme;
    const fn = { far: this.themeFar, mid: this.themeMid }[layer];
    return MT.art.canvas(1000, 450, (g) => fn.call(this, th, g, MT.art.brush(g)));
  },

  /** Haz de luz que se desvanece poco a poco hasta ser transparente (sin corte al final). */
  beam(x, y, dir, len, spread, tilt, alpha, color) {
    const g = this.lights, N = 26, c = color || 0xfff3b0;
    for (let i = 0; i < N; i++) {
      const u0 = i / N, u1 = (i + 1) / N, fade = Math.pow(1 - u0, 2.2);
      const x0 = x + dir * len * u0, x1 = x + dir * len * u1, h0 = 5 + spread * u0, h1 = 5 + spread * u1, c0 = y + tilt * u0, c1 = y + tilt * u1;
      g.fillStyle(c, alpha * fade).fillTriangle(x0, c0 - h0, x1, c1 - h1, x1, c1 + h1).fillTriangle(x0, c0 - h0, x1, c1 + h1, x0, c0 + h0);
      g.fillStyle(c, alpha * fade * 0.6).fillTriangle(x0, c0 - h0 * 0.4, x1, c1 - h1 * 0.4, x1, c1 + h1 * 0.4).fillTriangle(x0, c0 - h0 * 0.4, x1, c1 + h1 * 0.4, x0, c0 + h0 * 0.4);
    }
  },

  /** Torre de piedra con almenas (fortaleza y coliseo). */
  tower(b, x, base, w, h, roof, stone) {
    const { rect } = b;
    rect(x - w / 2, base - h, w, h, stone);
    for (let y = base - h + 6; y < base; y += 8) { rect(x - w / 2, y, w, 1, 'rgba(0,0,0,0.25)'); for (let k = (y / 8) % 2 ? 0 : 5; k < w; k += 10) rect(x - w / 2 + k, y, 1, 8, 'rgba(0,0,0,0.2)'); }
    rect(x - w / 2, base - h, 3, h, 'rgba(255,255,255,0.14)'); rect(x + w / 2 - 4, base - h, 4, h, 'rgba(0,0,0,0.3)');
    for (let k = 0; k < w; k += 8) rect(x - w / 2 + k, base - h - 6, 5, 6, stone); // almenas
    if (roof) for (let i = 0; i < 26; i++) { const ww = (w + 8) * (1 - i / 26); rect(x - ww / 2, base - h - 6 - i, ww, 1, i % 4 ? roof : 'rgba(0,0,0,0.3)'); }
    rect(x - 3, base - h * 0.55, 6, 12, '#14100f'); rect(x - 2, base - h * 0.55 + 2, 4, 6, '#ffb347'); // ventana iluminada
  },

  themeFar(th, g, b) {
    const { rect, oval } = b, m = this.map, noise = (i, s) => this.noise(i, s);
    const water = m.water;
    const ridge = (from, to, base, h, col, seed) => this.ridge(g, from, to, base, h, col, seed);
    if (th === 'swamp') {
      ridge(0, 1000, 318, 70, '#274a30', 2); ridge(0, 620, 318, 44, '#1d3a26', 6);
      this.paintSea(g, 318);
      // manglares y cipreses con raíces arqueadas y musgo colgante
      for (let i = 0; i < 11; i++) {
        const x = 30 + i * 92 + noise(i, 3) * 40, h = 70 + noise(i, 4) * 60, y = 322;
        rect(x - 4, y - h, 8, h, '#2b2418'); rect(x - 4, y - h, 2, h, '#4a3d26');
        for (const s of [-1, 1]) for (let r = 0; r < 18; r++) rect(x + s * (4 + r * 0.9), y - 12 + (r * r) / 22 - r * 0.2, 2, 8 + r * 0.4, '#2b2418');
        for (let k = 0; k < 9; k++) { const mx = x - 24 + k * 6, ml = 12 + noise(i * 9 + k, 5) * 26; rect(mx, y - h + 2, 1, ml, 'rgba(160,190,110,0.55)'); rect(mx, y - h + 2 + ml, 1, 2, 'rgba(200,220,140,0.8)'); }
        for (const [dx, dy, rr] of [[0, -h - 8, 26], [-20, -h + 2, 20], [22, -h + 4, 20], [-8, -h - 20, 18], [12, -h - 18, 17]]) oval(x + dx, y + dy, rr, rr * 0.62, noise(i + dx, 9) > 0.5 ? '#2f6a3a' : '#25552f');
        oval(x, y + 6, 22, 3, 'rgba(10,30,20,0.5)'); // reflejo
      }
      // cabaña sobre pilotes
      rect(612, 258, 70, 5, '#3a2c1c'); rect(618, 232, 58, 26, '#5a432a'); for (let i = 0; i < 6; i++) rect(618 + i * 10, 232, 1, 26, 'rgba(0,0,0,0.3)');
      for (let i = 0; i < 24; i++) rect(610 + i * 3.2 - (i > 12 ? 0 : 0), 224 + Math.abs(i - 12) * 0.9, 4, 9, i % 2 ? '#3d2f1d' : '#2f2416');
      rect(636, 240, 12, 12, '#0e0a06'); rect(638, 242, 8, 8, '#ffcf6a');
      for (const x of [616, 640, 664]) rect(x, 263, 4, 59, '#2b2015');
      // nenúfares, troncos y burbujas
      for (let i = 0; i < 60; i++) { const x = noise(i, 21) * 1000, y = 330 + noise(i, 22) * 110; oval(x, y, 5 + noise(i, 23) * 7, 1.6 + noise(i, 24) * 2, i % 5 ? '#3f8a45' : '#e8a2c4'); }
      for (const [x, y, w] of [[200, 352, 70], [480, 380, 90], [800, 360, 60]]) { rect(x, y, w, 5, '#3a2c1c'); rect(x, y, w, 1, '#5a432a'); rect(x + w - 3, y - 1, 3, 7, '#6a6a4a'); }
      for (let y = 280; y < 330; y += 4) rect(0, y, 1000, 3, `rgba(160,210,130,${0.025 + (y - 280) / 1400})`);
    } else if (th === 'lighthouse') {
      ridge(0, 480, 318, 56, '#222c4f', 3); ridge(500, 1000, 318, 40, '#1c2543', 5);
      this.paintSea(g, 318);
      // acantilado rocoso y faro rayado
      for (let x = 600; x < 860; x += 2) { const d0 = Math.abs(x - 730) / 130; const y = 322 - 46 * Math.pow(1 - Math.min(1, d0), 0.7) + Math.sin(x / 5) * 2; rect(x, y, 2, 324 - y, x < 730 ? '#3d3f54' : '#2a2c3e'); }
      for (let i = 0; i < 40; i++) rect(610 + noise(i, 31) * 240, 285 + noise(i, 32) * 35, 8, 2, 'rgba(255,255,255,0.08)');
      const tx = 730, ty = 278;
      for (let i = 0; i < 110; i++) { const w = 26 - i * 0.1; rect(tx - w / 2, ty - i, w, 1, Math.floor(i / 14) % 2 ? '#c5453f' : '#f1e6d2'); rect(tx - w / 2, ty - i, 3, 1, 'rgba(255,255,255,0.3)'); rect(tx + w / 2 - 4, ty - i, 4, 1, 'rgba(0,0,0,0.28)'); }
      rect(tx - 20, ty - 114, 40, 5, '#252a3a'); rect(tx - 18, ty - 118, 36, 5, '#3b4157');
      rect(tx - 11, ty - 134, 22, 16, '#1b2030'); rect(tx - 9, ty - 132, 18, 12, '#fff3b0');
      for (let i = 0; i < 12; i++) rect(tx - 14 + i * 0.9, ty - 134 - i, 28 - i * 1.8, 1, '#a0332f'); rect(tx - 1, ty - 152, 2, 8, '#252a3a');
      rect(tx - 4, ty - 70, 8, 12, '#14100f'); rect(tx - 3, ty - 68, 6, 8, '#ffcf6a');
      oval(tx, 322, 130, 6, 'rgba(255,255,255,0.35)'); // espuma
      // barco naufragado y rocas sueltas
      for (const [x, y, s] of [[120, 322, 1], [300, 326, 0.7], [930, 324, 0.8]]) { oval(x, y, 26 * s, 12 * s, '#2a2c3e'); oval(x - 4, y - 4, 16 * s, 7 * s, '#3d3f54'); oval(x, y + 5, 30 * s, 3, 'rgba(255,255,255,0.4)'); }
      rect(404, 296, 3, 30, '#2a2218'); rect(392, 304, 28, 2, '#2a2218'); rect(388, 322, 36, 5, '#3a2c1c');
    } else if (th === 'graveyard') {
      ridge(0, 1000, 318, 44, '#1d3532', 4);
      this.paintSea(g, 318);
      for (let y = 270; y < 330; y += 3) rect(0, y, 1000, 3, `rgba(150,230,190,${0.02 + (y - 270) / 1500})`);
      // casco de barco con costillas al aire
      for (let i = 0; i < 12; i++) { const x = 90 + i * 17, hh = 60 - Math.abs(i - 5.5) * 3.2; rect(x, 322 - hh, 4, hh, '#3a2c1c'); rect(x, 322 - hh, 1, hh, '#5a432a'); }
      rect(80, 318, 220, 6, '#2a2015'); rect(76, 262, 6, 60, '#2a2015'); rect(76, 262, 74, 3, '#2a2015'); for (let k = 0; k < 8; k++) rect(150 - k * 3, 265 + k * 3, 2, 14, 'rgba(220,220,200,0.5)'); // mástil y vela rota
      // banco de arena con cruces y lápidas
      for (let x = 470; x < 780; x += 2) { const d0 = Math.abs(x - 625) / 155; const y = 324 - 18 * Math.pow(1 - Math.min(1, d0), 0.6); rect(x, y, 2, 326 - y, '#5a5a4e'); rect(x, y, 2, 2, '#7d8070'); }
      for (const [x, k] of [[500, 0], [530, 1], [565, 0], [610, 1], [650, 0], [690, 1], [725, 0]]) {
        const y = 314 - (k ? 0 : 3);
        if (k) { rect(x, y - 18, 3, 22, '#9a9a8a'); rect(x - 7, y - 12, 17, 3, '#9a9a8a'); rect(x, y - 18, 1, 22, '#c8c8b8'); }
        else { oval(x + 4, y - 8, 8, 10, '#8a8a7c'); rect(x - 4, y - 8, 16, 14, '#8a8a7c'); rect(x + 1, y - 10, 6, 1, '#555'); rect(x + 3, y - 12, 2, 6, '#555'); }
      }
      rect(590, 262, 4, 56, '#1a1410'); for (const [dx, dy, l] of [[-18, -10, 22], [4, -22, 20], [-22, -30, 18], [8, -38, 16]]) rect(592 + (dx < 0 ? dx : 0), 290 + dy, Math.abs(l), 3, '#1a1410');
      // proa hundida a la derecha
      for (let i = 0; i < 70; i++) rect(850 + i * 0.8, 322 - i * 0.9, 80 - i * 0.5, 1, i % 6 ? '#3a2c1c' : '#2a2015'); rect(905, 250, 4, 40, '#2a2015');
    } else if (th === 'fortress') {
      ridge(0, 1000, 318, 50, '#4c5470', 3);
      this.paintSea(g, 318);
      for (let x = 160; x < 860; x += 2) { const y = 322 - 24 * Math.sin(((x - 160) / 700) * Math.PI) ** 0.5; rect(x, y, 2, 324 - y, x % 8 < 4 ? '#58607a' : '#525a74'); } // base rocosa
      for (const [x, h, w, roof] of [[250, 120, 38, '#6a2a2a'], [420, 90, 34, '#2a3a6a'], [580, 150, 44, '#6a2a2a'], [740, 100, 36, '#2a3a6a']]) this.tower(b, x, 300, w, h, roof, '#8a90a8');
      for (let x = 190; x < 800; x += 2) if (!(x > 410 && x < 430)) rect(x, 262, 2, 38, '#7b829c');
      for (let x = 190; x < 800; x += 14) rect(x, 256, 8, 6, '#7b829c');
      for (let y = 266; y < 300; y += 8) { rect(190, y, 610, 1, 'rgba(0,0,0,0.22)'); }
      oval(420, 300, 14, 20, '#14100f'); rect(406, 300, 28, 22, '#14100f'); // portón
      for (const x of [330, 500, 670]) { rect(x, 276, 24, 6, '#202530'); rect(x + 20, 274, 6, 10, '#202530'); } // cañones
      for (const [x, h] of [[250, 120], [420, 90], [580, 150], [740, 100]]) rect(x - 1, 300 - h - 54, 3, 26, '#2a2a2a'); // astas en la punta de cada torre
      for (let i = 0; i < 40; i++) rect(180 + noise(i, 41) * 640, 300 + noise(i, 42) * 20, 10, 2, 'rgba(255,255,255,0.12)');
      oval(500, 322, 330, 5, 'rgba(255,255,255,0.3)');
    } else if (th === 'arena') {
      ridge(0, 1000, 318, 30, '#5a3f52', 3);
      this.paintSea(g, 318);
      const L = 150, R = 850, stone = '#c9b08a', lit = '#e8d3ac', shade = '#a88e68', dark = '#241519';
      // podio de piedra que arranca del mar
      rect(L - 10, 312, R - L + 20, 12, '#8d7656'); rect(L - 10, 312, R - L + 20, 2, lit); for (let x = L - 10; x < R + 10; x += 20) rect(x, 314, 1, 10, 'rgba(0,0,0,0.3)');
      // tres pisos de arcos entre pilastras, cada uno con su cornisa
      const tiers = [[266, 46, 16], [224, 42, 14], [190, 34, 0]];
      tiers.forEach(([y0, h, arch], ti) => {
        rect(L, y0, R - L, h, stone);
        for (let y = y0 + 3; y < y0 + h; y += 7) rect(L, y, R - L, 1, 'rgba(0,0,0,0.12)');
        for (let x = L; x < R; x += 24) { // pilastras
          rect(x, y0, 6, h, lit); rect(x + 5, y0, 1, h, shade);
          if (arch) { // arco con luz cálida y público
            const ax = x + 8, aw = 14;
            oval(ax + aw / 2, y0 + 10 + arch / 2, aw / 2, arch / 2 + 2, dark); rect(ax, y0 + 10 + arch / 2, aw, h - 10 - arch / 2, dark);
            rect(ax + 2, y0 + h - 8, aw - 4, 2, '#6a2a1a');
            for (let k = 0; k < 4; k++) rect(ax + 2 + k * 3, y0 + h - 14 + (k % 2) * 3, 2, 3, ['#e63946', '#ffd166', '#4cc9f0', '#80ed99'][(k + ((x / 24) | 0) + ti) % 4]);
          } else { // ático: ventanas cuadradas y estandartes
            rect(x + 10, y0 + 8, 10, 14, dark); rect(x + 12, y0 + 10, 6, 6, '#ffb347');
            if (((x - L) / 24) % 3 === 1) { rect(x + 8, y0 + 3, 14, 24, '#8a1f2f'); rect(x + 8, y0 + 3, 14, 2, '#ffd166'); oval(x + 15, y0 + 13, 4, 4, '#f1e6d2'); for (let k = 0; k < 14; k += 4) rect(x + 8 + k, y0 + 27, 3, 4, '#8a1f2f'); }
          }
        }
        rect(L - 4, y0 - 5, R - L + 8, 5, lit); rect(L - 4, y0 - 1, R - L + 8, 2, shade); // cornisa
        for (let x = L - 4; x < R + 4; x += 10) rect(x, y0 - 3, 4, 2, 'rgba(0,0,0,0.18)');
      });
      // almenas del remate
      for (let x = L; x < R; x += 14) rect(x, 183, 8, 7, lit);
      // torres redondas de los extremos
      for (const cx of [L - 6, R + 6]) {
        rect(cx - 18, 168, 36, 156, stone); rect(cx - 18, 168, 5, 156, lit); rect(cx + 13, 168, 5, 156, shade);
        for (let y = 176; y < 322; y += 8) rect(cx - 18, y, 36, 1, 'rgba(0,0,0,0.15)');
        rect(cx - 22, 160, 44, 8, lit); for (let k = 0; k < 44; k += 10) rect(cx - 22 + k, 152, 6, 8, lit);
        rect(cx - 4, 220, 8, 16, dark); rect(cx - 2, 224, 4, 8, '#ffb347');
      }
      // astas de las banderas, clavadas en lo alto de las torres
      for (const cx of [L - 6, R + 6]) rect(cx - 1, 100, 3, 54, '#4a3420');
      oval(500, 322, 410, 4, 'rgba(255,255,255,0.22)');
    }
  },

  themeMid(th, g, b) {
    const { rect, oval } = b, noise = (i, s) => this.noise(i, s);
    const c = this.map.hills[1];
    if (th === 'swamp') {
      for (let i = 0; i < 22; i++) { // juncos y espadañas
        const x = i * 46 + noise(i, 1) * 20, h = 38 + noise(i, 2) * 44;
        for (let k = 0; k < 3; k++) { rect(x + k * 4, 446 - h + k * 6, 2, h - k * 6, i % 3 ? '#1b3a25' : '#233f2a'); }
        if (i % 3 === 0) { rect(x + 3, 446 - h - 8, 4, 14, '#4a3420'); rect(x + 4, 446 - h - 8, 1, 14, '#6a4a2a'); }
      }
      for (let i = 0; i < 14; i++) { const x = 20 + i * 76 + noise(i, 5) * 30, l = 16 + noise(i, 6) * 40; rect(x, 0, 2, l, 'rgba(40,70,40,0.75)'); for (let k = 0; k < l; k += 5) rect(x - 2 + (k % 10 ? 2 : 0), k, 3, 2, 'rgba(90,130,70,0.7)'); }
    } else if (th === 'lighthouse') {
      for (const [x, w, h] of [[-10, 120, 70], [140, 80, 40], [800, 110, 55], [930, 90, 80]]) { for (let k = 0; k < h; k += 2) { const ww = w * (0.55 + (k / h) * 0.45); rect(x + w / 2 - ww / 2, 450 - h + k, ww, 2, k % 8 ? '#232535' : '#2d3045'); } oval(x + w / 2, 448, w / 2, 4, 'rgba(255,255,255,0.35)'); }
      for (let i = 0; i < 6; i++) { rect(60 + i * 160, 430 - noise(i, 4) * 10, 2, 20, '#3a2c1c'); }
    } else if (th === 'graveyard') {
      for (let i = 0; i < 18; i++) { // huesos, anclas y maderos del fondo marino
        const x = i * 58 + noise(i, 1) * 24, y = 446 - noise(i, 2) * 14;
        if (i % 4 === 0) { rect(x, y - 36, 3, 36, '#1a1410'); rect(x - 8, y - 32, 19, 3, '#1a1410'); oval(x + 1, y - 4, 10, 5, '#1a1410'); }
        else if (i % 4 === 1) { rect(x, y - 3, 22, 3, '#d8d4c0'); oval(x, y - 2, 3, 3, '#d8d4c0'); oval(x + 22, y - 2, 3, 3, '#d8d4c0'); }
        else rect(x, y - 10, 5, 12 + noise(i, 3) * 10, '#2a2015');
      }
      oval(500, 448, 520, 7, 'rgba(120,230,170,0.18)');
    } else if (th === 'fortress') {
      for (let i = 0; i < 25; i++) rect(i * 42, 424 + (i % 2) * 2, 36, 26, i % 3 ? '#4c526a' : '#444a60'), rect(i * 42, 424, 36, 3, '#6a7290');
      for (const x of [20, 900]) { rect(x, 0, 60, 70, '#8a1f2f'); for (let k = 0; k < 10; k++) rect(x + k * 6, 70 + (k % 2) * 2, 6, 8 - (k % 3) * 2, '#8a1f2f'); oval(x + 30, 30, 10, 12, '#f1e6d2'); rect(x + 25, 40, 10, 6, '#f1e6d2'); } // pendones con calavera
    } else if (th === 'arena') {
      for (let i = 0; i < 16; i++) { const x = i * 66 + noise(i, 1) * 20; oval(x, 452, 40 + noise(i, 2) * 20, 12 + noise(i, 3) * 6, i % 2 ? '#a89070' : '#bca27c'); }
      for (const [x, h] of [[30, 100], [920, 120]]) { for (let k = 0; k < h; k += 2) rect(x - 11, 450 - h + k, 22, 2, k % 20 < 2 ? '#b9a07a' : '#d8c19a'); rect(x - 14, 450 - h - 6, 28, 7, '#e8d3ac'); }
      rect(0, 440, 1000, 10, '#d0b98f');
    }
  },

  /** Animaciones propias de cada tema. */
  animateTheme(t, offset, fx) {
    const th = this.map.theme, g = this.lights, r = Math.random;
    const far = (x, y) => [-200 + offset + x * 2, y * 2];
    const flag = (px, py, w, h, color, ph) => { for (let i = 0; i < w; i += 3) g.fillStyle(color, 1).fillRect(px + i, py + Math.sin(t / 9 + i * 0.22 + ph) * (2 + i * 0.12), 3, h - i * 0.2); };
    const flame = (px, py, s) => { g.fillStyle(0xff7b25, 0.9).fillRect(px - 3 * s, py - 6 * s - Math.sin(t / 3 + px) * 2, 6 * s, 8 * s); g.fillStyle(0xffd166, 0.95).fillRect(px - 1.5 * s, py - 3 * s - Math.sin(t / 2.4 + px) * 2, 3 * s, 5 * s); };
    if (th === 'swamp') {
      const [lx, ly] = far(642, 246); g.fillStyle(0xffcf6a, 0.28 + 0.18 * Math.sin(t / 7)).fillCircle(lx, ly, 30);
      if (fx && t % 4 === 0) fx.add({ x: r() * 1600, y: 380 + r() * 450, vx: (r() - 0.5) * 0.6, vy: (r() - 0.5) * 0.5, life: 180, size: 3, color: 0xd9ff7a, alpha: 0.9, round: true });
      if (fx && t % 24 === 0) fx.add({ x: r() * 1600, y: 850, vx: 0, vy: -0.8, life: 40, size: 5, color: 0x9ad0a0, alpha: 0.5, round: true });
    } else if (th === 'lighthouse') {
      const [x, y] = far(730, 152), a = Math.sin(t / 85), dir = Math.sign(a || 1), len = 900;
      this.beam(x, y, dir, len, 80, a * 24, 0.2 * Math.abs(a) + 0.03);
      g.fillStyle(0xfff3b0, 0.9).fillRect(x - 8, y - 6, 16, 12);
      if (fx) { fx.add({ x: r() * 1700, y: -10, vx: -3, vy: 12, life: 40, size: 1, h: 10, color: 0xa9c7e8, alpha: 0.5 }); if (t % 90 === 0) fx.add({ x: 1280 + r() * 160, y: 830, vx: 0, vy: -4, g: 0.15, life: 40, size: 6, color: 0xffffff, round: true }); }
    } else if (th === 'graveyard') {
      for (let i = 0; i < 7; i++) {
        const [x, y] = far(120 + i * 120, 270 + (i % 3) * 18), a = 0.12 + 0.12 * Math.sin(t / 25 + i * 1.4);
        g.fillStyle(0x80ffcf, a).fillCircle(x + Math.sin(t / 40 + i) * 10, y - ((t / 2 + i * 30) % 60), 10 + (i % 3) * 3);
      }
      const [lx, ly] = far(626, 250); g.fillStyle(0x80ffcf, 0.3 + 0.2 * Math.sin(t / 9)).fillRect(lx - 3, ly - 6, 6, 9); // farol de fuego fatuo
      if (fx && t % 6 === 0) fx.add({ x: r() * 1600, y: 600 + r() * 240, vx: 0.2, vy: -0.5, life: 150, size: 3, color: 0x80ffcf, alpha: 0.7, round: true });
    } else if (th === 'fortress') {
      for (const [x, c, ph, h] of [[250, 0xe63946, 0, 120], [420, 0xffd166, 1.5, 90], [580, 0xe63946, 3, 150], [740, 0xffd166, 4.5, 100]]) { const [px, py] = far(x, 300 - h - 54); flag(px + 3, py + 2, 38, 18, c, ph); }
      for (const x of [190, 800]) { const [px, py] = far(x, 262); flame(px, py, 1.6); g.fillStyle(0xffb347, 0.12).fillCircle(px, py, 28); }
      if (fx && t % 140 === 0) { const [px, py] = far(330 + 170 * ((t / 140) % 3 | 0), 276); fx.add({ x: px, y: py, vx: 0, vy: 0, size: 22, grow: -1, life: 8, color: 0xfff3b0, round: true }); for (let i = 0; i < 5; i++) fx.add({ x: px + i * 6, y: py, vx: 0.7, vy: -0.4, size: 10, grow: 0.3, life: 80, color: 0xcfd6e6, alpha: 0.6, round: true }); }
    } else if (th === 'arena') {
      for (const [x, c, ph] of [[144, 0xe63946, 0], [856, 0xffd166, 2]]) { const [px, py] = far(x + 2, 102); flag(px, py, 40, 24, c, ph); g.fillStyle(0xffffff, 0.9).fillRect(px + 12, py + 7, 6, 6); }
      for (const x of [144, 856]) { const [px, py] = far(x, 262); flame(px, py, 1.7); g.fillStyle(0xffb347, 0.14).fillCircle(px, py, 34); }
      if (fx && t % 5 === 0) fx.add({ x: 300 + r() * 1000, y: 560 + r() * 60, vx: (r() - 0.5) * 0.6, vy: -1.4 - r(), g: 0.02, life: 90, size: 3, color: [0xffd166, 0xe63946, 0x4cc9f0, 0x80ed99][(t / 5 | 0) % 4], round: true });
    } else if (this.decor === 'ship' && fx && t % 11 === 0) {
      fx.add({ x: 300 + r() * 1000, y: 800, vx: 0.4, vy: -0.8, size: 9, grow: 0.2, life: 120, color: 0x808896, alpha: 0.3, round: true });
    }
  },
});
