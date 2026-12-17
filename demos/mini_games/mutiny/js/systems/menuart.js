/* Arte de los menús: texturas de madera y pergamino, mapa del mundo y barquito. Todo procedural. */
MT.WORLD = {
  dock: { x: 5, y: 46 },
  port: { x: 13, y: 66 }, island: { x: 25, y: 82 }, warship: { x: 36, y: 62 }, cave: { x: 47, y: 82 }, volcano: { x: 57, y: 58 },
  swamp: { x: 67, y: 82 }, lighthouse: { x: 77, y: 62 }, graveyard: { x: 91, y: 80 }, fortress: { x: 83, y: 38 }, kraken: { x: 91, y: 15 }, arena: { x: 58, y: 22 },
};
MT.WORLD_ORDER = ['port', 'island', 'warship', 'cave', 'volcano', 'swamp', 'lighthouse', 'graveyard', 'fortress', 'kraken'];

MT.menuArt = {
  noise(x, y, k) { return Math.abs(Math.sin(x * 12.9898 + y * 78.233 + (k || 0) * 3.1) * 43758.5453) % 1; },

  tiles() {
    const art = MT.art, n = this.noise;
    const wood = art.canvas(96, 64, (g) => {
      const { rect } = art.brush(g);
      const tones = ['#6b4022', '#5e3719', '#74482a', '#5a3318'];
      for (let row = 0; row < 4; row++) {
        const y = row * 16;
        rect(0, y, 96, 16, tones[row]);
        for (let i = 0; i < 40; i++) rect(Math.floor(n(i, row) * 96), y + 1 + Math.floor(n(row, i, 2) * 13), 6 + Math.floor(n(i, row, 5) * 18), 1, n(i, row, 9) > 0.5 ? '#4a2b17' : '#83532f');
        rect(0, y + 15, 96, 1, '#2e1a0d'); rect(0, y, 96, 1, '#8a5a34');
        const join = ((row * 37) % 70) + 10;
        rect(join, y, 1, 16, '#2e1a0d');
        for (const nx of [join - 6, join + 6]) { rect(nx, y + 6, 3, 3, '#1c0f06'); rect(nx, y + 6, 1, 1, '#c9a066'); }
      }
    });
    const parch = art.canvas(64, 64, (g) => {
      const { rect } = art.brush(g);
      rect(0, 0, 64, 64, '#ead9b0');
      for (let i = 0; i < 260; i++) {
        const x = Math.floor(n(i, 1) * 64), y = Math.floor(n(i, 2) * 64);
        rect(x, y, 1 + (n(i, 3) > 0.8 ? 1 : 0), 1, n(i, 4) > 0.5 ? '#dcc796' : '#f3e6c4');
      }
      for (let i = 0; i < 6; i++) rect(Math.floor(n(i, 7) * 60), Math.floor(n(i, 8) * 60), 3, 2, '#d2b97f');
    });
    return { wood, parch };
  },

  /** Pone las texturas como variables CSS. */
  apply() {
    const t = this.tiles();
    if (!t.wood.toDataURL) return;
    const root = document.documentElement && document.documentElement.style;
    if (!root || !root.setProperty) return;
    root.setProperty('--tex-wood', `url(${t.wood.toDataURL()})`);
    root.setProperty('--tex-parch', `url(${t.parch.toDataURL()})`);
  },

  ship() {
    return MT.art.canvas(28, 26, (g) => {
      const { rect } = MT.art.brush(g);
      const ink = '#17111f';
      rect(13, 2, 1, 17, ink); rect(14, 3, 10, 12, ink); rect(15, 4, 8, 10, '#f4ecd8'); rect(16, 6, 6, 1, '#d6c8a8'); rect(16, 10, 5, 1, '#d6c8a8');
      rect(18, 6, 2, 2, ink); rect(17, 8, 4, 1, ink); // calavera en la vela
      rect(4, 5, 8, 11, ink); rect(5, 6, 6, 8, '#f4ecd8'); rect(7, 8, 2, 2, ink);
      rect(13, 0, 6, 3, '#e63946'); rect(13, 0, 1, 3, ink);
      rect(2, 19, 24, 3, ink); rect(3, 18, 22, 4, '#7a4a26'); rect(4, 22, 20, 2, ink); rect(5, 22, 18, 1, '#4a2b17');
      for (const x of [7, 12, 17]) rect(x, 19, 2, 2, '#c9963f');
      rect(0, 17, 3, 3, '#7a4a26'); rect(25, 17, 3, 3, '#7a4a26');
    });
  },

  /** Mapa del tesoro de los siete mares con los seis destinos. */
  worldMap(W = 320, H = 180, arena = false) {
    const art = MT.art, n = this.noise;
    return art.canvas(W, H, (g) => {
      const { rect, oval } = art.brush(g);
      const ink = '#3a2412', px = (k) => [Math.round((MT.WORLD[k].x * W) / 100), Math.round((MT.WORLD[k].y * H) / 100)];
      rect(0, 0, W, H, '#e6d19c');
      for (let i = 0; i < 900; i++) rect(Math.floor(n(i, 1) * W), Math.floor(n(i, 2) * H), 1 + (n(i, 3) > 0.85 ? 2 : 0), 1, n(i, 4) > 0.5 ? '#d9c28a' : '#f0dfb2');
      // mar: lavado azul verdoso con orilla irregular, rejilla de latitud y longitud
      for (let y = 6; y < H - 6; y++) {
        const m = 6 + Math.round(Math.sin(y / 5) * 1.6 + n(y, 21) * 2);
        for (let x = m; x < W - m; x += 1) { const a = 0.2 + n(x, y, 3) * 0.06; g.fillStyle = `rgba(62,128,150,${a.toFixed(2)})`; g.fillRect(x, y, 1, 1); }
      }
      for (let x = 20; x < W; x += 40) for (let y = 8; y < H - 8; y += 3) rect(x, y, 1, 1, 'rgba(58,36,18,0.25)');
      for (let y = 20; y < H; y += 40) for (let x = 8; x < W - 8; x += 3) rect(x, y, 1, 1, 'rgba(58,36,18,0.25)');
      // olas dibujadas a tinta
      for (let i = 0; i < 90; i++) {
        const x = Math.floor(n(i, 11) * (W - 16)), y = Math.floor(n(i, 12) * (H - 6));
        rect(x, y, 2, 1, '#8c6a43'); rect(x + 2, y - 1, 2, 1, '#8c6a43'); rect(x + 4, y, 2, 1, '#8c6a43'); rect(x + 6, y - 1, 2, 1, '#8c6a43');
      }
      // ruta de puntos
      const route = ['dock'].concat(MT.WORLD_ORDER).map((k) => px(k));
      for (let i = 0; i < route.length - 1; i++) {
        const [x1, y1] = route[i], [x2, y2] = route[i + 1], len = Math.hypot(x2 - x1, y2 - y1);
        for (let d = 0; d < len; d += 5) {
          const t = d / len, bend = Math.sin(t * Math.PI) * (i % 2 ? 9 : -9);
          rect(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + bend, 2, 2, '#b3202a');
        }
      }
      const land = (cx, cy, rx, ry, c1, c2) => { oval(cx + 2, cy + 4, rx + 9, ry + 7, 'rgba(190,230,220,0.5)'); oval(cx + 3, cy + 3, rx + 3, ry + 3, 'rgba(30,70,90,0.35)'); oval(cx, cy, rx + 5, ry + 4, 'rgba(225,245,235,0.55)'); oval(cx, cy, rx + 1, ry + 1, ink); oval(cx, cy, rx, ry, c1); oval(cx - 2, cy - 1, rx * 0.6, ry * 0.55, c2); };
      const tree = (x, y) => { rect(x, y, 1, 5, '#5a3a1a'); rect(x - 3, y - 2, 7, 2, '#2f8a44'); rect(x - 2, y - 3, 5, 1, '#46b05a'); };
      // puerto
      { const [x, y] = px('port'); land(x, y, 21, 9, '#b79a5b', '#cdb274');
        for (const dx of [-12, -4, 5, 12]) { rect(x + dx, y - 5, 6, 5, ink); rect(x + dx + 1, y - 4, 4, 4, '#a1522f'); rect(x + dx, y - 8, 6, 3, '#7a2a1f'); }
        rect(x + 15, y - 17, 1, 13, ink); rect(x + 16, y - 16, 6, 5, '#f4ecd8'); }
      // isla tropical
      { const [x, y] = px('island'); land(x, y, 22, 9, '#d9b072', '#ecca8e'); tree(x - 10, y - 4); tree(x, y - 6); tree(x + 9, y - 3);
        rect(x + 13, y + 1, 4, 3, '#4a2b17'); rect(x + 14, y + 1, 2, 1, '#ffc43d'); rect(x - 16, y - 1, 3, 3, '#f4ecd8'); }
      // barco de guerra
      { const [x, y] = px('warship'); land(x, y + 4, 19, 6, '#8a6a43', '#a9875a');
        rect(x - 14, y, 28, 6, ink); rect(x - 13, y + 1, 26, 4, '#7a4a26'); rect(x - 9, y - 14, 1, 14, ink); rect(x + 2, y - 11, 1, 11, ink);
        rect(x - 8, y - 13, 9, 9, '#f4ecd8'); rect(x + 3, y - 10, 7, 7, '#f4ecd8'); rect(x - 6, y - 9, 5, 1, '#c9bda0'); rect(x - 10, y - 15, 5, 2, '#e63946');
        for (const dx of [-8, -2, 4, 10]) rect(x + dx, y + 3, 2, 2, ink); }
      // cueva con calavera
      { const [x, y] = px('cave'); land(x, y, 21, 10, '#6c7a8f', '#8b99ad');
        oval(x, y - 2, 9, 8, ink); oval(x, y - 1, 8, 7, '#1c2433'); rect(x - 8, y + 1, 16, 5, '#1c2433');
        rect(x - 4, y - 4, 8, 5, '#f4ecd8'); rect(x - 3, y - 3, 2, 2, ink); rect(x + 1, y - 3, 2, 2, ink); rect(x - 2, y + 1, 4, 1, '#f4ecd8');
        for (const dx of [-14, 12]) { rect(x + dx, y - 6, 3, 8, '#5ee0c1'); rect(x + dx + 1, y - 8, 1, 2, '#bff5e6'); } }
      // volcán
      { const [x, y] = px('volcano'); land(x, y + 6, 22, 7, '#4a3d3a', '#6b5a55');
        for (let i = 0; i < 20; i++) { rect(x - 15 + i * 0.8, y - 2 - i * 0.2 + (i > 10 ? (i - 10) * 0.2 : 0) + 8 - i * 0.7, 30 - i * 1.6, 1, i % 4 === 0 ? ink : '#5a4742'); }
        for (let r = 0; r < 18; r++) { const w = 4 + r; rect(x - w, y - 14 + r, w * 2, 1, r === 0 ? ink : r < 4 ? '#ff7b25' : '#4a3d3a'); }
        rect(x - 4, y - 15, 8, 2, '#ffd166');
        for (const [dx, dy, r] of [[-3, -22, 4], [3, -28, 5], [-1, -34, 6]]) oval(x + dx, y + dy, r, r - 1, '#8a8480'); }
      // kraken
      { const [x, y] = px('kraken'); land(x, y, 17, 9, '#5b3a82', '#7a52a8');
        oval(x, y - 3, 8, 7, ink); oval(x, y - 3, 7, 6, '#b07cd8'); rect(x - 4, y - 5, 3, 3, '#fff'); rect(x + 2, y - 5, 3, 3, '#fff'); rect(x - 3, y - 4, 1, 2, ink); rect(x + 3, y - 4, 1, 2, ink);
        for (let t = 0; t < 4; t++) { const bx = x - 12 + t * 8; for (let k = 0; k < 9; k++) rect(bx + Math.sin(k / 2 + t) * 3, y + 3 + k, 3, 2, k % 3 === 0 ? ink : '#8e5bc0'); }
        for (let a = 0; a < 3; a++) oval(x + (a - 1) * 6, y + 14 + (a % 2), 4, 1, '#b07cd8'); }
      // pantano
      { const [x, y] = px('swamp'); land(x, y, 21, 9, '#4f6a3a', '#6d8c4a');
        for (const dx of [-12, -2, 9]) { rect(x + dx, y - 12, 2, 12, '#2a2418'); rect(x + dx - 4, y - 10, 5, 1, '#2a2418'); rect(x + dx + 2, y - 8, 5, 1, '#2a2418'); rect(x + dx - 3, y - 12, 4, 2, '#3f8a44'); }
        for (const dx of [-16, 4, 15]) oval(x + dx, y + 3, 3, 1, '#9fd06a'); }
      // faro
      { const [x, y] = px('lighthouse'); land(x, y + 3, 19, 7, '#6b6f80', '#8c93a8');
        rect(x - 4, y - 18, 9, 20, ink); rect(x - 3, y - 17, 7, 18, '#f4ecd8'); for (const yy of [-14, -8, -2]) rect(x - 3, y + yy, 7, 3, '#c1121f');
        rect(x - 5, y - 22, 11, 5, ink); rect(x - 4, y - 21, 9, 3, '#ffd166'); rect(x - 2, y - 26, 5, 4, '#7a2a1f');
        for (let k = 0; k < 12; k++) rect(x + 6 + k, y - 20 + (k % 2), 2, 1, '#fff3b0'); }
      // cementerio de barcos
      { const [x, y] = px('graveyard'); land(x, y + 2, 20, 8, '#4d5a50', '#6a7a6c');
        for (const [dx, f] of [[-9, 1], [8, -1]]) { rect(x + dx, y - 10, 2, 14, ink); rect(x + dx + f * 2, y - 8, 7 * f, 1, ink); for (let k = 0; k < 14; k++) rect(x + dx - f * 3 + k * f, y + 2 + (k % 4 === 0 ? 1 : 0), 2, 3, '#6b4a2a'); }
        for (const dx of [-15, 14]) { rect(x + dx, y - 2, 2, 7, '#e8e0cc'); rect(x + dx - 2, y, 6, 2, '#e8e0cc'); } }
      // fortaleza
      { const [x, y] = px('fortress'); land(x, y + 4, 21, 8, '#8a7a6a', '#a89a82');
        rect(x - 18, y - 6, 36, 12, ink); rect(x - 17, y - 5, 34, 10, '#9c8c76');
        for (const dx of [-18, 11]) { rect(x + dx, y - 16, 8, 22, ink); rect(x + dx + 1, y - 15, 6, 20, '#b0a088'); for (let k = 0; k < 3; k++) rect(x + dx + k * 3, y - 19, 2, 3, '#b0a088'); }
        rect(x - 4, y - 2, 8, 8, ink); rect(x - 3, y - 1, 6, 7, '#2a2418'); rect(x - 2, y - 22, 1, 7, ink); rect(x - 1, y - 22, 6, 4, '#c9962a'); }
      if (arena) { // isla secreta: el duelo de capitanes
        const [x, y] = px('arena'), [kx, ky] = px('kraken');
        for (let d = 0; d < Math.hypot(x - kx, y - ky); d += 5) { const t = d / Math.hypot(x - kx, y - ky); rect(kx + (x - kx) * t, ky + (y - ky) * t + Math.sin(t * Math.PI) * -7, 2, 2, '#b3202a'); }
        land(x, y, 20, 9, '#d9b04a', '#f2d37a');
        oval(x, y - 2, 13, 6, ink); oval(x, y - 2, 12, 5, '#a8863a'); oval(x, y - 2, 9, 3, '#e8cf8a');
        for (const dx of [-1, 1]) for (let k = 0; k < 14; k++) rect(x - 7 + k + (dx > 0 ? 0 : 0), y - 18 + (dx > 0 ? k : 13 - k), 2, 2, k % 3 ? '#dfe7f2' : ink);
        rect(x - 1, y - 21, 3, 3, '#e63946'); rect(x - 1, y - 22, 3, 1, ink);
      }
      // barquitos y monstruo marino decorativos
      for (const [bx, by] of [[Math.round(W * 0.3), Math.round(H * 0.34)], [Math.round(W * 0.7), Math.round(H * 0.9)]]) {
        rect(bx, by, 9, 2, ink); rect(bx + 1, by - 1, 7, 1, '#7a4a26'); rect(bx + 4, by - 8, 1, 8, ink); rect(bx + 5, by - 7, 4, 5, '#f4ecd8');
      }
      { const sx = Math.round(W * 0.2), sy = Math.round(H * 0.07);
        for (let k = 0; k < 4; k++) { oval(sx + k * 7, sy + (k % 2) * -4 + 3, 4, 4, ink); oval(sx + k * 7, sy + (k % 2) * -4 + 3, 3, 3, '#3f8a62'); }
        oval(sx + 29, sy - 3, 4, 3, ink); rect(sx + 28, sy - 4, 1, 1, '#fff'); }
      // brújula
      { const cx = Math.round(W * 0.11), cy = Math.round(H * 0.2);
        for (let k = -20; k <= 20; k++) { rect(cx + k, cy, 1, 1, 'rgba(58,36,18,0.5)'); rect(cx, cy + k, 1, 1, 'rgba(58,36,18,0.5)'); rect(cx + k * 0.7, cy + k * 0.7, 1, 1, 'rgba(58,36,18,0.35)'); rect(cx + k * 0.7, cy - k * 0.7, 1, 1, 'rgba(58,36,18,0.35)'); }
        oval(cx, cy, 13, 13, ink); oval(cx, cy, 12, 12, '#f1e2b8'); oval(cx, cy, 9, 9, '#e2cd98');
        for (let i = -12; i <= 12; i++) { rect(cx + i, cy, 1, 1, ink); rect(cx, cy + i, 1, 1, ink); }
        for (let i = 0; i < 11; i++) { rect(cx - i * 0.5, cy - i, Math.max(1, 6 - i / 2), 1, i < 5 ? '#b3202a' : ink); }
        rect(cx - 1, cy - 17, 3, 3, '#b3202a'); }
      // bordes quemados y marco
      for (let d = 0; d < 14; d++) {
        const a = Math.pow((14 - d) / 14, 1.6) * 0.55;
        g.fillStyle = `rgba(74,43,23,${a.toFixed(3)})`;
        g.fillRect(0, d, W, 1); g.fillRect(0, H - 1 - d, W, 1); g.fillRect(d, 0, 1, H); g.fillRect(W - 1 - d, 0, 1, H);
      }
      rect(3, 3, W - 6, 1, ink); rect(3, H - 4, W - 6, 1, ink); rect(3, 3, 1, H - 6, ink); rect(W - 4, 3, 1, H - 6, ink);
    });
  },
};
