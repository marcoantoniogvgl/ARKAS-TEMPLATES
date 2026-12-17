/* Fondos por capas y animación ambiental, a media resolución y escalados x2.
   sky (fijo) → far (horizonte y mar lejano) → mid (primer paisaje) → elementos animados. */
MT.Scenery = class {
  constructor(scene, mapId) {
    const map = MT.MAPS[mapId];
    this.scene = scene;
    this.map = map;
    this.decor = map.theme ? 'themed' : map.decor;
    this.time = 0;
    this.layers = [];
    const tex = (key, make) => { if (!scene.textures.exists(key)) scene.textures.addCanvas(key, make()); return key; };
    this.tex = tex;
    const image = (key, depth) => scene.add.image(0, 0, key).setOrigin(0).setScale(2).setDepth(depth);

    image(tex(mapId + '-sky', () => this.paintSky()), -20);
    [['far', -17, 0.3, () => this.paintFar()], ['mid', -15, 0.16, () => this.paintMid()]].forEach(([name, depth, follow, paint]) => {
      const img = image(tex(`${mapId}-${name}`, map.theme ? () => this.paintThemed(name) : paint), depth).setPosition(-200, 0);
      this.layers.push({ img, follow });
    });

    const d = this.decor;
    this.clouds = [];
    if (d !== 'crystals') {
      tex('cloud', () => this.paintCloud());
      const dim = d === 'volcano' || d === 'tentacles' ? 0.25 : d === 'ship' ? 0.45 : 0.75;
      for (let i = 0; i < 8; i++) {
        const y = 60 + ((i * 97) % 250);
        const img = scene.add.image(0, y, 'cloud').setScale(2 + (i % 3)).setDepth(i % 2 ? -18 : -16).setAlpha(dim);
        this.clouds.push({ img, y, x: (i * 263) % 1700, speed: 0.1 + (i % 3) * 0.09 });
      }
    }

    // barcos lejanos que navegan y cabecean
    this.sailers = [];
    if (d === 'masts' || d === 'palms' || d === 'ship') {
      tex('far-ship', () => this.paintDecor('ship'));
      for (let i = 0; i < (d === 'ship' ? 3 : 2); i++) {
        const img = scene.add.image(0, 0, 'far-ship').setOrigin(0.5, 1).setScale(0.8 + i * 0.35).setDepth(-16.5 + i * 0.1).setAlpha(0.8);
        this.sailers.push({ img, x: 300 + i * 620, y: 668 + i * 24, speed: 0.12 + i * 0.07 });
      }
    }

    this.swayers = [];
    const place = (kind, x, y, scale, depth, amp, bob, alpha) => {
      tex(`prop-${kind}`, () => this.paintDecor(kind));
      const img = scene.add.image(x, y, `prop-${kind}`).setOrigin(0.5, 1).setScale(scale).setDepth(depth).setAlpha(alpha || 1);
      this.swayers.push({ img, x, y, amp, bob, phase: x / 97 });
    };
    if (d === 'masts') [380, 1230].forEach((x, i) => place('ship', x, 830 - i * 20, 3, -13, 0.025, 5, 0.6));
    if (d === 'ship') [330, 1270].forEach((x) => place('mast', x, 780, 4, -12, 0.015, 2, 0.65));
    if (d === 'palms') [40, 450, 770, 1060, 1570].forEach((x, i) => place('palm', x, 810, 2.6 + (i % 2) * 0.8, -12, 0.045, 0, 0.7));
    if (d === 'crystals') [180, 420, 830, 1180, 1450].forEach((x) => place('crystal', x, 860, 3, -12, 0, 0, 0.8));

    // detalles nuevos: setas luminosas, fortaleza obsidiana, medusas, niebla
    this.glows = [];
    this.swimmers = [];
    const glow = (kind, x, y, scale, depth, alpha, bob) => {
      tex(`prop-${kind}`, () => this.paintDecor(kind));
      const img = scene.add.image(x, y, `prop-${kind}`).setOrigin(0.5, 1).setScale(scale).setDepth(depth).setAlpha(alpha);
      this.glows.push({ img, x, y, alpha, bob: bob || 0, phase: x / 53 });
    };
    const fog = (rgb, count, y0, alpha, scale) => {
      tex('fog-' + rgb, () => this.paintFog(rgb));
      for (let i = 0; i < count; i++) {
        const img = scene.add.image(0, 0, 'fog-' + rgb).setScale(scale + (i % 3)).setDepth(-12.4).setAlpha(alpha);
        this.clouds.push({ img, y: y0 + ((i * 53) % 120), x: (i * 331) % 1700, speed: 0.12 + (i % 3) * 0.07 });
      }
    };
    if (d === 'crystals') {
      [90, 300, 610, 980, 1330, 1520].forEach((x, i) => glow('shroom', x, 862, 2.4 + (i % 3) * 0.7, -12.5, 0.95));
      fog('94,224,193', 6, 640, 0.35, 4);
    }
    if (d === 'volcano') {
      glow('spire', 120, 860, 3.2, -12.6, 0.95); glow('spire', 700, 860, 2.4, -12.6, 0.9); glow('spire', 1500, 860, 3.6, -12.6, 0.95);
      fog('255,120,40', 5, 700, 0.25, 4);
    }
    if (d === 'tentacles') {
      place('ship', 1500, 842, 3, -13, 0.03, 6, 0.5);
      fog('150,90,210', 5, 690, 0.3, 4);
    }

    this.birds = [];
    if (d === 'crystals') {
      tex('bat-a', () => this.paintBat(0)); tex('bat-b', () => this.paintBat(1));
      for (let i = 0; i < 6; i++) this.birds.push({ a: scene.add.image(0, 0, 'bat-a').setScale(2.4).setDepth(-13.5), b: scene.add.image(0, 0, 'bat-b').setScale(2.4).setDepth(-13.5),
        x: i * 290, y: 160 + ((i * 83) % 330), speed: 0.9 + i * 0.22 });
    }
    if (d === 'masts' || d === 'palms' || d === 'ship') {
      tex('bird-a', () => this.paintBird(0)); tex('bird-b', () => this.paintBird(1));
      for (let i = 0; i < 5; i++) {
        this.birds.push({ a: scene.add.image(0, 0, 'bird-a').setScale(2).setDepth(-14), b: scene.add.image(0, 0, 'bird-b').setScale(2).setDepth(-14),
          x: i * 350, y: 130 + ((i * 55) % 220), speed: 0.7 + i * 0.18 });
      }
    }
    this.lights = scene.add.graphics().setDepth(-14.5);
    this.flash = scene.add.graphics().setDepth(-14);
    this.lightning = 0;
  }

  noise(a, b) { return Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1; }

  mix(a, b, t) {
    const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
    return `rgb(${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t)).join(',')})`;
  }

  paintSky() {
    const m = this.map, d = this.decor;
    return MT.art.canvas(800, 450, (g) => {
      const bands = 60;
      for (let i = 0; i < bands; i++) {
        const t = i / (bands - 1);
        g.fillStyle = t < 0.55 ? this.mix(m.sky[0], m.sky[1], t / 0.55) : this.mix(m.sky[1], m.sky[2], Math.min(1, (t - 0.55) / 0.3));
        g.fillRect(0, Math.floor((i * 450) / bands), 800, 9);
        // tramado entre bandas
        for (let x = (i % 2) * 2; x < 800; x += 4) g.fillRect(x, Math.floor((i * 450) / bands) - 2, 2, 2);
      }
      const { oval, rect } = MT.art.brush(g);
      if (d === 'crystals') return;
      if (d !== 'palms') for (let i = 0; i < 150; i++) {
        const x = (this.noise(i, 1) * 800) | 0, y = (this.noise(i, 2) * 170) | 0;
        rect(x, y, 1, 1, `rgba(255,255,255,${0.25 + this.noise(i, 3) * 0.6})`);
        if (i % 19 === 0) { rect(x - 1, y, 3, 1, '#fff'); rect(x, y - 1, 1, 3, '#fff'); }
      }
      const sunY = d === 'masts' ? 250 : d === 'palms' ? 90 : 105;
      const body = d === 'tentacles' ? '#d8c8ff' : d === 'volcano' ? '#ff9a5c' : d === 'ship' ? '#dfe6f5' : '#ffe9b0';
      if (d !== 'volcano') [[62, 0.07], [50, 0.1], [39, 0.18]].forEach(([r, a]) => oval(560, sunY, r, r, `rgba(255,235,200,${a})`));
      oval(560, sunY, 29, 29, body);
      if (d !== 'palms') { oval(570, sunY - 9, 7, 6, 'rgba(0,0,0,0.1)'); oval(549, sunY + 10, 5, 4, 'rgba(0,0,0,0.1)'); oval(566, sunY + 13, 3, 3, 'rgba(0,0,0,0.1)'); }
      // jirones de nube
      for (let i = 0; i < 26; i++) {
        const x = this.noise(i, 5) * 800, y = 150 + this.noise(i, 6) * 150, w = 30 + this.noise(i, 7) * 90;
        rect(x, y, w, 2, 'rgba(255,255,255,0.13)'); rect(x + 10, y + 2, w * 0.6, 1, 'rgba(255,255,255,0.1)');
      }
    });
  }

  /** Mar del horizonte con destellos. */
  paintSea(g, top) {
    const water = this.map.water.split(',').map(Number);
    const { rect } = MT.art.brush(g);
    for (let y = top; y < 450; y += 3) {
      const t = (y - top) / (450 - top);
      rect(0, y, 1000, 3, `rgb(${water.map((v) => Math.round(v * (1.15 - t * 0.55))).join(',')})`);
    }
    rect(0, top, 1000, 1, 'rgba(255,240,210,0.65)');
    for (let i = 0; i < 520; i++) {
      const y = top + 2 + Math.pow(this.noise(i, 11), 1.6) * (448 - top), x = this.noise(i, 12) * 1000;
      const sunPath = Math.abs(x - 660) < 40 + (y - top);
      rect(x, y, 2 + ((y - top) / 14), 1, sunPath ? 'rgba(255,236,170,0.75)' : 'rgba(255,255,255,0.22)');
    }
  }

  /** Silueta irregular de montaña o roca. */
  ridgeY(x, from, to, base, height, seed) {
    const t = (x - from) / (to - from);
    return base - Math.sin(t * Math.PI) ** 0.8 * height * (0.8 + 0.2 * Math.sin(x / 19 + seed)) - Math.sin(x / 6 + seed) * 2;
  }

  ridge(g, from, to, base, height, color, seed) {
    const { rect } = MT.art.brush(g);
    for (let x = from; x < to; x += 2) {
      const y = this.ridgeY(x, from, to, base, height, seed);
      rect(x, y, 2, base - y + 2, color);
      rect(x, y, 2, 2, 'rgba(255,255,255,0.2)');
      if (this.noise(x, seed) > 0.8) rect(x, y + 6 + this.noise(seed, x) * (base - y) * 0.6, 3, 6, 'rgba(0,0,0,0.16)');
    }
  }

  paintFar() {
    const [c1] = this.map.hills, d = this.decor;
    return MT.art.canvas(1000, 450, (g) => {
      const { rect, oval } = MT.art.brush(g);
      if (d === 'crystals') {
        const nz = (i, s) => this.noise(i, s), cl = (v) => Math.max(0, Math.min(1, v));
        // roca de fondo con gradiente y claraboya en el techo por donde entra la luz
        for (let y = 0; y < 450; y += 2) rect(0, y, 1000, 2, this.mix('#050f16', '#103040', cl(y / 340)));
        for (let x = 0; x < 1000; x += 2) {
          const hole = Math.max(0, 1 - Math.abs(x - 520) / 130);
          const ceil = Math.round(62 + Math.sin(x / 37) * 18 + Math.sin(x / 11) * 5 - hole * 90);
          if (ceil > 0) { rect(x, 0, 2, ceil, '#07161e'); rect(x, ceil - 2, 2, 3, hole ? '#4f9aa0' : '#16424f'); }
        }
        // dos paredes de roca estratificada, una tras otra
        [[190, '#0a2330', 3, 26], [235, '#0e3140', 7, 20]].forEach(([base, col, seed, amp]) => {
          for (let x = 0; x < 1000; x += 2) {
            const y = base + Math.sin(x / 53 + seed) * amp + Math.sin(x / 17 + seed) * 6 + nz(x, seed) * 4;
            rect(x, y, 2, 330 - y, col); rect(x, y, 2, 2, 'rgba(120,230,220,0.16)');
            if (nz(x, seed + 1) > 0.84) rect(x, y + 10 + nz(seed, x) * 60, 3, 8, 'rgba(0,0,0,0.25)');
          }
        });
        // columnas y arcos en ruinas a los lados, medio comidos por la gruta
        [[150, 1], [850, -1]].forEach(([cx, f]) => {
          for (let k = 0; k < 2; k++) { // dos pilares, uno roto
            const x = cx + k * 46 * f, h = k ? 70 : 128;
            for (let y = 0; y < h; y += 2) { rect(x - 9, 322 - h + y, 18, 2, y % 14 < 2 ? '#0b2430' : '#1d4452'); rect(x - 9, 322 - h + y, 4, 2, 'rgba(160,240,230,0.18)'); }
            rect(x - 12, 322 - h - 5, 24, 6, '#27566a');
            if (k) for (let i = 0; i < 6; i++) rect(x - 9 + i * 3, 322 - h - 9 - (i % 2) * 3, 3, 5, '#1d4452');
          }
          for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI; rect(cx + f * (23 - Math.cos(a) * 23) - 3, 322 - 128 - 5 - Math.sin(a) * 18, 7, 6, i % 5 ? '#1d4452' : '#0b2430'); } // arco a medio caer
          for (let s = 0; s < 5; s++) rect(cx - 34 + (f < 0 ? 0 : 0), 322 - s * 3, 100 - s * 8, 3, s % 2 ? '#1a3d4a' : '#22505e'); // escalones
        });
        // ===== gran calavera de piedra en ruinas =====
        const SX = 500, SY = 212;
        const inSkull = (x, y) => {
          const dx = (x - SX) / 130, dy = (y - SY) / 130;
          if (y <= SY + 8) return dx * dx + dy * dy <= 1;
          return Math.abs(x - SX) < 130 - (y - SY - 8) * 0.52 && y <= 320;
        };
        const broken = (x, y) => (x > SX + 14 && y < 80 + (x - SX - 14) * 0.98 + Math.sin(x * 0.7) * 5) || (x < SX - 92 && y < 150 - (SX - 92 - x) * 0.35 - 6 + Math.sin(x) * 3);
        const eyeL = (x, y) => ((x - 456) / 31) ** 2 + ((y - 210) / 35) ** 2 <= 1, eyeR = (x, y) => ((x - 544) / 31) ** 2 + ((y - 210) / 35) ** 2 <= 1;
        const nose = (x, y) => y > 238 && y < 270 && Math.abs(x - SX) < (y - 236) * 0.46;
        for (let y = 76; y <= 322; y += 2) for (let x = SX - 132; x <= SX + 132; x += 2) {
          if (!inSkull(x, y) || broken(x, y)) continue;
          if (eyeL(x, y) || eyeR(x, y) || nose(x, y)) { rect(x, y, 2, 2, '#020709'); continue; }
          const light = cl(0.75 - (x - SX) / 330 - (y - 76) / 420), row = Math.floor(y / 14), joint = y % 14 < 2 || (x + (row % 2) * 11) % 24 < 2;
          let c = this.mix('#1d3a46', '#86a9ae', light);
          if (joint) c = this.mix('#0a1a22', '#3b5d68', light);
          else if (nz(x * 0.5, y * 0.5) > 0.82) c = this.mix('#10252e', '#5a8089', light);
          if (y < 168 && nz(x * 0.3, y * 0.7) > 0.86) c = '#3d7048'; // musgo
          if (!inSkull(x + 4, y) || !inSkull(x - 4, y) || !inSkull(x, y - 4) || broken(x + 4, y - 4)) c = this.mix(c, '#06141b', 0.55);
          rect(x, y, 2, 2, c);
        }
        // borde roto: sección hueca y piezas caídas
        for (let x = SX + 14; x < SX + 120; x += 2) { const y = 80 + (x - SX - 14) * 0.98 + Math.sin(x * 0.7) * 5; if (inSkull(x, y + 4)) { rect(x, y + 2, 2, 5, '#050e14'); if (nz(x, 3) > 0.5) rect(x, y + 7, 2, 4, '#0b222c'); } }
        // grietas
        [[476, 96, 11], [448, 150, 13], [566, 150, 10], [590, 210, 9], [430, 250, 7]].forEach(([cx, cy, n], k) => {
          let x = cx, y = cy; for (let i = 0; i < n; i++) { rect(x, y, 3, 5, '#04101a'); rect(x + 3, y, 1, 5, 'rgba(160,230,230,0.2)'); x += (nz(i, k) - 0.45) * 9; y += 5; }
        });
        // luz fantasmal en las cuencas
        for (const ex of [456, 544]) { oval(ex, 214, 17, 20, '#0b4a52'); oval(ex, 216, 11, 14, '#1fb8a6'); oval(ex, 218, 5, 7, '#c9fff2'); }
        // runas brillantes en la frente
        for (let k = 0; k < 7; k++) { const rx = SX - 36 + k * 12; rect(rx, 124 + (k % 2) * 7, 3, 9, '#38e0c4'); rect(rx - 2, 128 + (k % 2) * 7, 7, 2, '#38e0c4'); }
        // mandíbula: boca oscura y dientes desiguales
        rect(SX - 78, 274, 156, 46, '#020709');
        for (let k = 0; k < 9; k++) { if (nz(k, 77) < 0.2) continue; const tx = SX - 74 + k * 17, th = 22 + nz(k, 3) * 14 - (k === 4 ? 12 : 0); rect(tx, 276, 12, th, '#9daaa1'); rect(tx, 276, 3, th, '#bbc7bd'); rect(tx + 9, 276, 3, th, '#596a63'); rect(tx, 276 + th - 3, 12, 3, '#687a71'); }
        // enredaderas colgando de la calavera
        for (let i = 0; i < 16; i++) { const vx = SX - 118 + nz(i, 91) * 236, vl = 14 + nz(i, 92) * 56, vy = SY - 130 * Math.sqrt(Math.max(0, 1 - ((vx - SX) / 130) ** 2)); if (broken(vx, vy + 4) || vy < 70) continue; rect(vx, vy, 2, vl, '#2d6a3e'); for (let k = 0; k < vl; k += 8) rect(vx + 2, vy + k, 5, 3, '#3f8a52'); }
        // escombros en la orilla
        [[300, 316, 40, 14], [372, 320, 26, 10], [640, 314, 44, 16], [700, 320, 30, 10], [560, 322, 22, 7]].forEach(([bx, by, bw, bh], i) => {
          oval(bx, by, bw, bh, '#142e3a'); oval(bx - bw * 0.2, by - bh * 0.3, bw * 0.7, bh * 0.5, '#2b5666');
          for (let k = 0; k < 3; k++) rect(bx - bw * 0.6 + k * bw * 0.4, by - bh * 0.4 - (i + k) % 2 * 3, bw * 0.3, 2, 'rgba(0,0,0,0.3)');
        });
        // cristales luminosos al pie de las paredes
        for (let i = 0; i < 22; i++) { const x = nz(i, 5) * 1000, h = 14 + nz(i, 6) * 30; if (Math.abs(x - 500) < 150) continue; for (let k = 0; k < h; k += 2) rect(x - (h - k) / 7, 322 - k, (h - k) / 3.5 + 2, 2, k % 6 ? '#2bd6bb' : '#a6fff0'); }
        // estalactitas del frente
        for (let x = 6; x < 1000; x += 28 + nz(x, 2) * 22) { const l = 24 + nz(x, 1) * 80; for (let i = 0; i < l; i += 2) { const k = (1 - i / l) * 13 + 1; rect(x - k / 2, 55 + i + Math.sin(x / 40) * 10, k, 2, '#050f16'); } }
        for (let i = 0; i < 120; i++) rect(nz(i, 1) * 1000, 300 + nz(i, 2) * 150, 2, 2, 'rgba(120,255,225,0.25)');
        return;
      }
      this.paintSea(g, 318);
      if (d === 'volcano') {
        const CX = 520, W = 340, H = 235, BASE = 330, TOP = BASE - H;
        const flank = (y) => W * Math.pow(Math.max(0, (BASE - y) / H), 0) * (1 - Math.pow((BASE - y) / H, 0.62)); // semiancho en y
        // columna de ceniza: nubes apiladas iluminadas por abajo por la lava
        for (let i = 0; i < 26; i++) {
          const u = i / 25, y = TOP - 8 - u * 120, x = CX + 20 + Math.sin(u * 4) * 26 + u * u * 140, r = 22 + Math.sin(u * 3.1) * 8 + u * 46;
          oval(x, y, r * 1.1, r * 0.78, '#1d1214'); oval(x - 2, y - 3, r, r * 0.7, i % 2 ? '#2e1c1f' : '#3a2428');
          oval(x - r * 0.25, y + r * 0.22, r * 0.6, r * 0.28, `rgba(255,${110 + (1 - u) * 80 | 0},40,${0.55 * (1 - u)})`);
        }
        for (let i = 0; i < 12; i++) oval(CX + 160 + this.noise(i, 41) * 260, 30 + this.noise(i, 42) * 70, 40 + this.noise(i, 43) * 50, 14 + this.noise(i, 44) * 10, 'rgba(40,24,26,0.75)');
        // volcán secundario a la izquierda y torre de roca a la derecha
        for (let x = 0; x < 300; x += 2) { const d0 = Math.abs(x - 120) / 170; if (d0 < 1) { const y = 330 - 110 * Math.pow(1 - d0, 1.7); rect(x, y, 2, 331 - y, x < 120 ? '#3d1a1c' : '#2a1215'); } }
        rect(100, 220, 40, 4, '#ff6b1a'); rect(108, 218, 24, 2, '#ffd166');
        for (let x = 760; x < 1000; x += 2) { const d0 = Math.abs(x - 880) / 120; if (d0 < 1) { const y = 330 - 150 * Math.pow(1 - d0, 0.9) + Math.sin(x / 5) * 4; rect(x, y, 2, 331 - y, x < 880 ? '#34171a' : '#241013'); } }
        // el volcán principal: laderas cóncavas con estratos y roca oscura
        for (let y = TOP; y < BASE; y++) {
          const w = flank(y), depth = (y - TOP) / H;
          for (let x = Math.round(CX - w); x < CX + w; x += 2) {
            const side = (x - CX) / Math.max(1, w), lit = 1 - Math.abs(side) * 0.5;
            const nz = this.noise(x * 0.5, y * 0.5);
            const base = side < 0 ? this.mix('#5a2220', '#2b1114', depth * 0.9) : this.mix('#44181a', '#1c0b0e', depth * 0.9);
            rect(x, y, 2, 1, nz > 0.86 ? this.mix('#1a0a0c', '#4a1c1c', lit) : base);
          }
          if (y % 17 === 0) rect(CX - w, y, w * 2, 1, 'rgba(0,0,0,0.25)');
        }
        for (let i = 0; i < 70; i++) { // peñascos en las laderas
          const y = TOP + 20 + this.noise(i, 51) * (H - 30), w = flank(y), x = CX + (this.noise(i, 52) - 0.5) * 1.7 * w;
          oval(x, y, 4 + this.noise(i, 53) * 7, 3 + this.noise(i, 54) * 4, '#190a0c'); rect(x - 2, y - 3, 4, 1, 'rgba(255,140,80,0.25)');
        }
        // ríos de lava: cauces que serpentean por la ladera hasta el mar
        [[-0.55, 0], [-0.1, 1.7], [0.3, 3.1], [0.7, 4.4], [-0.85, 5.2]].forEach(([sd, ph]) => {
          for (let y = TOP + 6; y < BASE + 2; y++) {
            const w = flank(Math.min(y, BASE - 1)), u = (y - TOP) / H;
            const x = CX + sd * w * (0.35 + u * 0.65) + Math.sin(y / 8 + ph) * (3 + u * 5), th = 2 + u * 3.4;
            rect(x - th - 1, y, th * 2 + 2, 1, '#6b0d08'); rect(x - th, y, th * 2, 1, '#e01a00'); rect(x - th * 0.45, y, th * 0.9, 1, y % 5 ? '#ff8a1f' : '#ffe08a');
          }
        });
        // delta de lava y vapor en la orilla
        oval(CX, BASE + 2, 190, 9, 'rgba(255,90,20,0.6)'); oval(CX, BASE + 1, 120, 5, 'rgba(255,200,90,0.7)');
        for (let i = 0; i < 30; i++) rect(CX - 200 + this.noise(i, 61) * 400, BASE + 3 + this.noise(i, 62) * 24, 6 + this.noise(i, 63) * 14, 1, 'rgba(255,170,70,0.55)');
        // castillo de obsidiana al pie de la ladera izquierda
        [[20, 34], [34, 52], [52, 40], [70, 62], [90, 30]].forEach(([x, h]) => { rect(x + 200, 330 - h, 10, h, '#0f070a'); rect(x + 198, 330 - h - 4, 14, 4, '#0f070a'); rect(x + 204, 330 - h + 8, 2, 4, '#ff9a1f'); });
        return;
      }
      if (d === 'tentacles') {
        // el Kraken asoma al fondo: manto con relieve, ojos hundidos y brazos enroscados
        const body = (cx, cy, rx, ry, c) => { for (let y = -ry; y <= 0; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); rect(cx - w, cy + y, w * 2, 1, c); } };
        body(500, 322, 142, 150, '#2a1650'); body(500, 322, 136, 144, '#9068dc');
        for (let y = 0; y < 140; y += 2) { const w = Math.round(130 * Math.sqrt(1 - ((y - 140) / 144) ** 2)); rect(500 - w, 178 + y, Math.max(2, w * 0.45), 2, y < 30 ? '#a07ae0' : '#8862cc'); }
        for (let i = 0; i < 90; i++) { const x = 400 + this.noise(i, 3) * 200, y = 190 + this.noise(i, 4) * 120; if (Math.abs(x - 500) < 120 * Math.sqrt(Math.max(0, 1 - ((y - 322) / 144) ** 2))) oval(x, y, 3 + this.noise(i, 5) * 3, 2 + this.noise(i, 6) * 2, i % 3 ? '#9570d6' : '#5a3a96'); }
        for (let i = 0; i < 6; i++) rect(396 + i * 4, 205 + i * 9, 208 - i * 8, 2, 'rgba(220,190,255,0.3)');
        for (const ex of [458, 542]) { // cuencas oculares con párpado
          oval(ex, 236, 26, 22, '#1a0c2e'); oval(ex, 236, 22, 18, '#3a2266');
          for (let k = 0; k < 10; k++) rect(ex - 26 + k * 2, 214 + Math.abs(k - 5) * 0.8, 6, 3, '#a07ae0');
        }
        const arm = (x0, dir, len, scaleW, seed) => { // brazo cónico en espiral con ventosas
          for (let i = 0; i < len; i++) {
            const u = i / len, x = x0 + dir * (Math.sin(u * 5 + seed) * 16 + u * 80 * (seed % 2 ? 1 : 0.4)), y = 330 - u * (170 + (seed % 3) * 30) - Math.cos(u * 4) * 8;
            const w = Math.max(3, (1 - u) * 28 * scaleW + 3);
            oval(x, y, w + 2, w * 0.62 + 2, '#1c0f30'); oval(x, y, w, w * 0.62, i % 2 ? '#7a52c0' : '#8a62d0');
            if (i % 5 === 0 && w > 6) { oval(x + dir * w * 0.35, y + 2, 2.6, 1.8, '#e3a5d8'); oval(x - dir * w * 0.25, y + 3, 2, 1.4, '#c789c4'); }
          }
        };
        rect(340, 322, 320, 8, 'rgba(255,255,255,0.2)'); rect(380, 330, 240, 3, 'rgba(255,255,255,0.12)');
        [[130, 1], [820, -1], [900, 1]].forEach(([x, f]) => { // barcos naufragados
          for (let i = 0; i < 70; i++) rect(x + i * f, 300 + i * 0.28 - Math.sin(i / 22) * 10, 2, 26 - i * 0.2, '#1c0f30');
          for (let i = 0; i < 90; i++) rect(x + 28 * f + i * 0.22 * f, 300 - i, 3, 2, '#1c0f30');
          rect(x + 20 * f, 240, 44, 3, '#1c0f30'); for (let i = 0; i < 22; i += 3) rect(x + 24 * f + (i % 7), 244 + i, 26 - i, 2, '#38245a');
        });
        return;
      }
      if (d === 'ship') {
        // flota enemiga en el horizonte
        [90, 240, 760, 900].forEach((x, i) => {
          for (let r = 0; r < 12; r++) rect(x + r * 2, 312 + r, 64 - r * 4, 1, '#1b2338');
          for (const dx of [18, 40]) { rect(x + dx, 262 + (i % 2) * 8, 2, 52, '#1b2338'); for (let k = 0; k < 28; k++) rect(x + dx - 11 + Math.sin(k / 9) * 2, 272 + k, 20, 1, k % 9 ? '#46527a' : '#37405f'); }
        });
        this.ridge(g, 380, 640, 318, 34, '#2b3552', 2);
        return;
      }
      // islas lejanas
      this.ridge(g, 10, 330, 320, d === 'palms' ? 96 : 72, c1, 1);
      this.ridge(g, 700, 1010, 320, 110, c1, 4);
      this.ridge(g, 430, 560, 320, 40, c1, 6);
      if (d === 'masts') { // pueblo en la ladera y faro
        for (let i = 0; i < 34; i++) {
          const x = 735 + (i % 12) * 20 + this.noise(i, 2) * 9, y = 300 - Math.sin(((x - 700) / 310) * Math.PI) * 70 * this.noise(i, 5);
          const w = 14 + this.noise(i, 3) * 8;
          rect(x, y, w, 18, i % 3 ? '#5b3d63' : '#6d4a66');
          for (let r = 0; r < 7; r++) rect(x - 1 + r, y - r, w + 2 - r * 2, 1, '#38233f');
          rect(x + 3, y + 5, 3, 4, '#ffd166'); if (i % 2) rect(x + w - 6, y + 8, 3, 4, '#ffb347');
        }
        for (let i = 0; i < 80; i++) { const w = 16 - i * 0.08; rect(500 - w / 2, 282 - i, w, 1, Math.floor(i / 13) % 2 ? '#d9707a' : '#f3dcc4'); }
        rect(492, 192, 16, 11, '#2f1d3a'); rect(495, 194, 10, 8, '#fff3b0'); rect(490, 188, 20, 4, '#2f1d3a');
      } else { // palmeras diminutas y cascada
        for (let i = 0; i < 26; i++) {
          const x = 50 + this.noise(i, 7) * 250 + (i % 2) * 660, y = 300 - this.noise(i, 8) * 40;
          rect(x, y - 16, 2, 18, '#2c5e46'); for (const [dx, dy] of [[-8, 2], [-5, -4], [0, -5], [5, -4], [8, 2]]) rect(x + dx - 2, y - 17 + dy, 6, 3, '#2c6b4a');
        }
        // cascada: brota de una grieta justo bajo la cresta más alta y baja pegada a la roca
        const top = Math.round(Math.max(...[878, 884, 890, 896].map((x) => this.ridgeY(x, 700, 1010, 320, 110, 4)))) + 8;
        const wc = this.map.water; // cascada difuminada y del color del agua del mapa
        rect(879, top - 3, 18, 3, '#2c5e46');
        for (let y = top; y < 320; y += 2) { const sw = Math.round(Math.sin(y / 9) * 1.2), fade = 0.18 + 0.22 * Math.min(1, (y - top) / 30); rect(879 + sw, y, 18, 2, `rgba(${wc},${fade * 0.55})`); rect(881 + sw, y, 14, 2, `rgba(${wc},${fade})`); rect(884 + sw + (y % 6), y, 3, 2, `rgba(255,255,255,${fade * 0.5})`); }
        oval(888, 320, 20, 4, `rgba(${this.map.water},0.45)`); oval(888, 319, 12, 2, 'rgba(255,255,255,0.3)');
      }
    });
  }

  paintMid() {
    const c2 = this.map.hills[1], d = this.decor;
    return MT.art.canvas(1000, 450, (g) => {
      const { rect, oval } = MT.art.brush(g);
      if (d === 'crystals') {
        for (let x = 20; x < 1000; x += 46) {
          const len = 30 + this.noise(x, 1) * 110, w = 14 + this.noise(x, 2) * 18;
          for (let i = 0; i < len; i += 2) { const k = w * (1 - i / len) + 2; rect(x - k / 2, i, k, 2, c2); rect(x - k / 2, i, 2, 2, '#1b4a58'); }
        }
        for (let x = 40; x < 1000; x += 110) {
          const h = 40 + this.noise(x, 4) * 70;
          for (let i = 0; i < h; i += 2) { const k = 8 + (i / h) * 34; rect(x - k / 2, 450 - h + i, k, 2, c2); rect(x - k / 2, 450 - h + i, 3, 2, '#1b4a58'); }
          oval(x + 20, 440 - h * 0.4, 5, 8, '#2bd6bb'); rect(x + 18, 434 - h * 0.4, 2, 6, '#d6fff7');
        }
        return;
      }
      if (d === 'masts') { // almacenes, grúas y muelle
        for (let i = 0; i < 9; i++) {
          const x = i * 118 + 10, w = 62 + this.noise(i, 1) * 34, h = 55 + this.noise(i, 2) * 55, y = 392 - h;
          rect(x, y, w, h + 60, c2); for (let r = 0; r < 18; r++) rect(x - 5 + r * 2, y - r, w + 10 - r * 4, 1, '#2e1d42');
          for (let wy = y + 10; wy < 380; wy += 20) for (let wx = x + 8; wx < x + w - 10; wx += 18) rect(wx, wy, 7, 9, this.noise(wx, wy) > 0.55 ? '#ffc46b' : '#2a1b3c');
        }
        for (const x of [190, 760]) { rect(x, 240, 5, 160, '#2e1d42'); rect(x - 8, 244, 70, 4, '#2e1d42'); rect(x + 56, 248, 1, 52, '#2e1d42'); rect(x + 48, 300, 17, 14, '#2e1d42'); }
        rect(0, 392, 1000, 6, '#3a2430'); for (let x = 10; x < 1000; x += 34) rect(x, 398, 6, 52, '#2c1a26');
        return;
      }
      if (d === 'palms') { // selva densa
        for (let i = 0; i < 90; i++) {
          const x = this.noise(i, 1) * 1000, side = Math.abs(x - 500) / 500;
          const y = 420 - this.noise(i, 2) * 40 - side * 45, r = 14 + this.noise(i, 3) * 20;
          oval(x, y, r, r * 0.75, c2); oval(x - 4, y - 5, r * 0.65, r * 0.4, '#3a8f67');
        }
        rect(0, 420, 1000, 30, c2);
        return;
      }
      if (d === 'ship') return;
      if (d === 'volcano') { // columnas de basalto con grietas incandescentes y cataratas de lava
        for (let i = 0; i < 17; i++) {
          const x = i * 60 - 10 + this.noise(i, 1) * 14, w = 38 + this.noise(i, 3) * 20, h = 60 + this.noise(i, 2) * 90 + (i % 4 === 1 ? 50 : 0);
          for (let k = 0; k < h; k += 2) {
            const taper = k < 14 ? (14 - k) * 0.5 : 0;
            rect(x - w / 2 + taper, 440 - h + k, w - taper * 2, 2, c2); rect(x - w / 2 + taper, 440 - h + k, 5, 2, 'rgba(255,255,255,0.12)'); rect(x + w / 2 - taper - 6, 440 - h + k, 6, 2, 'rgba(0,0,0,0.25)');
          }
          rect(x - w / 2 + 3, 440 - h, w - 6, 3, 'rgba(255,255,255,0.14)');
          for (let k = 14; k < h - 4; k += 6) { const cx = x - w / 4 + this.noise(k, i) * w / 2; rect(cx, 440 - h + k, 2, 7, k % 12 ? '#ff6b1a' : '#ffd166'); rect(cx + 2, 440 - h + k + 5, 5, 1, '#e01a00'); }
          if (i % 5 === 2) for (let y = 440 - h + 4; y < 440; y++) { rect(x + w / 2 - 6 + Math.sin(y / 7) * 2, y, 5, 1, y % 4 ? '#e01a00' : '#ffd166'); } // catarata de lava
        }
      } else {
      for (let i = 0; i < 12; i++) {
        const x = i * 92 + this.noise(i, 1) * 40, h = 40 + this.noise(i, 2) * 100;
        for (let k = 0; k < h; k += 2) {
          const w = 10 + (k / h) * 62 + Math.sin(k / 5 + i) * 3;
          rect(x - w / 2, 440 - h + k, w, 2, c2); rect(x - w / 2, 440 - h + k, 3, 2, 'rgba(255,255,255,0.14)');
        }
        if (i % 3 === 0) { oval(x, 440 - h + 30, 4, 4, '#b07cd8'); }
      }
      }
      rect(0, 436, 1000, 14, c2);
    });
  }

  paintCloud() {
    return MT.art.canvas(80, 30, (g) => {
      const { oval, rect } = MT.art.brush(g);
      const puffs = [[20, 19, 17, 8], [37, 13, 16, 12], [55, 17, 17, 10], [66, 22, 12, 6], [11, 23, 10, 5]];
      puffs.forEach(([x, y, rx, ry]) => oval(x, y, rx, ry, '#b9a9cc'));
      puffs.forEach(([x, y, rx, ry]) => oval(x - 1, y - 2, rx - 2, ry - 2, '#eee7f4'));
      puffs.forEach(([x, y, rx, ry]) => oval(x - 3, y - 4, rx - 7, Math.max(2, ry - 6), '#ffffff'));
      rect(8, 26, 62, 2, '#a493b8');
    });
  }

  paintBat(frame) {
    return MT.art.canvas(12, 8, (g) => {
      g.fillStyle = '#120a24';
      g.fillRect(5, 3, 2, 3); g.fillRect(5, 2, 1, 1); g.fillRect(6, 2, 1, 1);
      for (let i = 0; i < 5; i++) { const y = frame ? 4 - Math.floor(i / 2) : 2 + Math.floor(i / 2); g.fillRect(4 - i, y, 1, 2); g.fillRect(7 + i, y, 1, 2); }
    });
  }

  paintFog(rgb) {
    return MT.art.canvas(200, 60, (g) => {
      const { oval } = MT.art.brush(g);
      for (let i = 0; i < 16; i++) oval(20 + this.noise(i, 31) * 160, 18 + this.noise(i, 32) * 26, 16 + this.noise(i, 33) * 26, 7 + this.noise(i, 34) * 9, `rgba(${rgb},0.16)`);
    });
  }

  paintBird(frame) {
    return MT.art.canvas(12, 8, (g) => {
      g.fillStyle = '#2a2238';
      g.fillRect(5, 3, 3, 2);
      for (let i = 0; i < 5; i++) { const y = frame ? 3 + Math.floor(i / 2) : 3 - Math.floor(i / 2); g.fillRect(5 - i, y, 1, 1); g.fillRect(7 + i, y, 1, 1); }
    });
  }

  paintDecor(kind) {
    const size = { ship: [90, 110], mast: [90, 130], palm: [80, 100], tentacle: [68, 150], crystal: [50, 40], shroom: [40, 36], fort: [100, 80], spire: [60, 90], jelly: [24, 34] }[kind];
    return MT.art.canvas(size[0], size[1], (g) => {
      const { rect, oval } = MT.art.brush(g);
      const dark = '#241a33';
      if (kind === 'ship' || kind === 'mast') {
        const h = size[1];
        rect(43, 8, 4, h - 20, dark);
        rect(46, 0, 22, 13, '#17111f'); rect(54, 3, 6, 5, '#f4ecd8'); rect(55, 5, 1, 2, dark); rect(58, 5, 1, 2, dark); rect(52, 9, 10, 1, '#f4ecd8');
        [[18, 60, 30], [55, 76, 34]].forEach(([y, w, sh]) => {
          rect(45 - w / 2, y, w, 3, dark);
          for (let i = 0; i < sh; i++) { const sw = w - 8 + Math.sin((i / sh) * Math.PI) * 10; rect(45 - sw / 2, y + 3 + i, Math.round(sw), 1, i % 8 === 0 ? '#9c8f86' : '#d6c9b2'); rect(45 + sw / 2 - 8, y + 3 + i, 8, 1, '#a99a8c'); }
        });
        if (kind === 'ship') for (let i = 0; i < 18; i++) {
          rect(5 + i * 1.3, h - 18 + i, 80 - i * 2.6, 1, i % 5 === 0 ? '#7a4c26' : '#4a2b17');
          if (i === 6) for (let x = 20; x < 70; x += 10) rect(x, h - 12, 4, 3, '#ffc46b');
        }
        for (let i = 0; i < 70; i++) { rect(45 - i * 0.6, 12 + i * 1.3, 1, 1, dark); rect(45 + i * 0.6, 12 + i * 1.3, 1, 1, dark); }
      } else if (kind === 'palm') {
        for (let y = 28; y < 100; y++) { const x = 36 + Math.sin((y - 28) / 40) * 8; rect(x, y, 7, 1, y % 6 === 0 ? '#4a2f1a' : '#7a512c'); rect(x, y, 2, 1, '#a06f3f'); }
        for (const [dx, dy] of [[-34, 10], [-28, -16], [-6, -24], [22, -18], [34, 6], [16, 20], [-18, 22]]) {
          for (let t = 0; t <= 1; t += 0.03) { const x = 40 + dx * t, y = 28 + dy * t + 14 * t * t, w = Math.round(8 * (1 - t)) + 1; rect(x - w / 2, y - 2, w, 5, '#1f7a45'); rect(x - w / 2, y - 2, w, 2, '#3fae62'); }
        }
        oval(37, 31, 4, 4, '#5a3a1c'); oval(45, 32, 4, 4, '#5a3a1c');
      } else if (kind === 'shroom') {
        for (const [x, h, r, c1, c2] of [[10, 20, 9, '#ff6ec7', '#ffd0f0'], [24, 28, 11, '#5ee0c1', '#d0fff4'], [33, 14, 6, '#b07cd8', '#ecd0ff']]) {
          rect(x - 1, 36 - h, 3, h, '#c9d6e0'); oval(x, 36 - h, r, r * 0.65, '#17111f'); oval(x, 36 - h, r - 1, r * 0.65 - 1, c1);
          rect(x - r / 2, 36 - h - 2, 3, 2, c2); rect(x + 2, 36 - h - 1, 2, 2, c2);
        }
      } else if (kind === 'fort') {
        const ob = '#120c14';
        rect(0, 62, 100, 18, ob); rect(0, 74, 100, 6, '#ff5a1a');
        for (const [x, w, h] of [[6, 16, 46], [30, 12, 58], [46, 20, 70], [70, 14, 52], [86, 12, 40]]) {
          rect(x, 62 - h, w, h, ob); for (let i = 0; i < w; i += 4) rect(x + i, 62 - h - 4, 2, 4, ob);
          for (let y = 62 - h + 8; y < 58; y += 12) rect(x + w / 2 - 1, y, 3, 5, '#ff9a1f');
          rect(x + w / 2 - 1, 62 - h - 12, 2, 8, ob);
        }
        rect(52, 4, 1, 6, '#c1121f'); rect(53, 4, 6, 3, '#c1121f');
      } else if (kind === 'spire') { // aguja de obsidiana con grietas de lava
        for (const [x, w, h] of [[10, 18, 60], [26, 22, 88], [44, 16, 50]]) {
          for (let i = 0; i < h; i++) { const k = w * (1 - Math.pow(i / h, 1.4)) + 2; rect(x - k / 2 + 12, 90 - h + i, k, 1, '#0e0709'); rect(x - k / 2 + 12, 90 - h + i, 2, 1, '#3a1a22'); }
          for (let i = 10; i < h - 6; i += 9) { rect(x + 8 + (i % 3), 90 - h + i, 2, 6, i % 18 ? '#ff6b1a' : '#ffd166'); }
        }
        oval(30, 88, 26, 3, 'rgba(255,90,20,0.7)');
      } else if (kind === 'jelly') {
        oval(12, 10, 10, 8, '#17061f'); oval(12, 10, 9, 7, '#b07cd8'); oval(9, 7, 4, 2, '#ecd0ff'); rect(3, 14, 18, 2, '#17061f');
        for (const x of [5, 9, 13, 17]) for (let y = 16; y < 32; y++) rect(x + Math.round(Math.sin(y / 3 + x) * 2), y, 2, 1, y % 5 ? '#7a52a8' : '#d0a5ff');
      } else if (kind === 'tentacle') {
        const H = size[1];
        const cx = (y) => 34 + Math.sin(y / 20) * 11 + (y < 30 ? (30 - y) * 0.9 : 0); // se enrosca en la punta
        for (let y = H - 1; y >= 0; y--) {
          const u = 1 - y / H, w = Math.max(3, 15 * (1 - u * 0.78)), x = cx(y);
          oval(x, y, w + 2, 3, dark); oval(x, y, w + 0.5, 2.4, u > 0.5 ? '#6b3f96' : '#5a3380');
          rect(x - w, y, w * 0.55, 1, '#9261c0'); rect(x + w * 0.45, y, w * 0.5, 1, '#43266a');
          if (y % 8 === 0) { oval(x - w * 0.4, y, Math.max(1.4, w * 0.2), 1.6, '#f0b4e4'); oval(x + w * 0.35, y + 3, Math.max(1.2, w * 0.17), 1.4, '#d99ad0'); }
        }
        oval(cx(2), 3, 4, 3, '#9261c0');
      } else {
        [[10, 22], [24, 38], [38, 28]].forEach(([x, h]) => { for (let i = 0; i < h; i++) { const w = Math.min(10, i + 2); rect(x - w / 2, 40 - h + i, w, 1, '#2bb6a0'); rect(x - w / 2, 40 - h + i, 3, 1, '#a8fff0'); } });
      }
    });
  }

  /** Luces animadas: faro, ojos del Kraken, lava, haces de la gruta, relámpagos. */
  animateLights(t, offset) {
    const g = this.lights, d = this.decor, far = (x, y) => [-200 + offset + x * 2, y * 2];
    g.clear();
    this.flash.clear();
    if (d === 'masts') {
      const [x, y] = far(500, 197), a = Math.sin(t / 70), len = 520;
      this.beam(x, y, Math.sign(a || 1), len + 120, 60, a * 20, 0.2 * Math.abs(a) + 0.02);
      g.fillStyle(0xfff3b0, 0.9).fillRect(x - 6, y - 5, 12, 10);
    } else if (d === 'tentacles') {
      const blink = t % 260 < 12;
      // manto que respira y manchas bioluminiscentes que laten
      const [mx, my] = far(500, 250), br = Math.sin(t / 40);
      g.fillStyle(0xc9a8ff, 0.05 + 0.03 * br).fillEllipse(mx, my, 520 + br * 14, 360 + br * 10);
      for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.4; g.fillStyle(0xf0b4ff, 0.18 + 0.15 * Math.sin(t / 22 + i * 1.3)).fillCircle(mx + Math.cos(a) * (60 + i * 18), my - 90 + Math.sin(a * 1.7) * 60, 5 + (i % 3) * 2); }
      // brazos vivos: ondulan, se enroscan y asoman del mar con ventosas
      [[380, -0.5, 430, 0, 15], [320, -0.95, 400, 1.3, 13], [430, -0.2, 330, 2.6, 12], [620, 0.5, 430, 3.9, 15], [680, 0.95, 400, 5.2, 13], [570, 0.2, 330, 0.7, 12]].forEach(([bx, lean, L, seed, w0]) => {
        const [ax, ay] = far(bx, 356), n = 26, pts = [];
        let ang = -Math.PI / 2 + lean, px = ax, py = ay;
        for (let i = 0; i <= n; i++) {
          const u = i / n;
          ang += Math.sin(t / 34 + u * 4.2 + seed) * 0.1 * (0.4 + u) + (u > 0.7 ? Math.sign(lean || 1) * 0.16 * (u - 0.7) * 5 : 0) - (u < 0.5 ? lean * 0.045 : 0);
          pts.push({ x: px, y: py, w: w0 * 2 * Math.pow(1 - u, 0.8) + 3, u });
          px += Math.cos(ang) * (L / n); py += Math.sin(ang) * (L / n);
        }
        pts.forEach((q) => g.fillStyle(0x140828, 1).fillCircle(q.x, q.y, q.w + 2.5));
        pts.forEach((q) => g.fillStyle(q.u > 0.5 ? 0x8a5ccc : 0x7a4fc0, 1).fillCircle(q.x, q.y, q.w));
        pts.forEach((q) => g.fillStyle(0xb894ee, 0.85).fillCircle(q.x - q.w * 0.3, q.y - q.w * 0.2, q.w * 0.34));
        pts.forEach((q) => g.fillStyle(0x4a2680, 0.65).fillCircle(q.x + q.w * 0.32, q.y + q.w * 0.25, q.w * 0.4));
        pts.forEach((q, i) => { if (i > 2 && i % 2 === 0) { const r = Math.max(1.6, q.w * 0.22); g.fillStyle(0xf3b6e6, 0.95).fillCircle(q.x + q.w * 0.35, q.y, r).fillCircle(q.x - q.w * 0.35, q.y + 2, r * 0.85); } });
        g.fillStyle(0xffffff, 0.35).fillRect(ax - w0 * 2.4, ay - 2, w0 * 4.8, 3); // espuma donde nace
      });
      for (const dx of [-42, 42]) {
        const [x, y] = far(500 + dx / 1, 235);
        g.fillStyle(0xffd60a, 0.25).fillCircle(x, y, 30);
        g.fillStyle(0xffd60a, 1).fillRect(x - 16, y - (blink ? 2 : 10), 32, blink ? 4 : 20);
        if (!blink) g.fillStyle(0x17061f, 1).fillRect(x - 4 + Math.sin(t / 90) * 7, y - 10, 8, 20);
      }
    } else if (d === 'volcano') {
      const [x, y] = far(520, 97);
      if (t % 240 > 200 && t % 6 < 3) { // relámpago volcánico dentro de la columna de ceniza
        let bx = x + 30, by = y - 20;
        for (let k = 0; k < 7; k++) { const nx = bx + (this.noise(k, t >> 3) - 0.4) * 50, ny = by - 34; this.flash.lineStyle(3, 0xffe9b0).lineBetween(bx, by, nx, ny); bx = nx; by = ny; }
      }
      g.fillStyle(0xff4d00, 0.12 + Math.sin(t / 24) * 0.05).fillRect(0, 760, 1600, 140); // la lava tiñe el mar
    } else if (d === 'crystals') {
      for (let i = 0; i < 4; i++) {
        const [x] = far(430 + i * 55, 0);
        g.fillStyle(0xbffcf0, 0.05 + Math.sin(t / 50 + i * 2) * 0.025).fillTriangle(x, 120, x + 34, 120, x + 120 + Math.sin(t / 90 + i) * 30, 840);
      }
    }
    if (d === 'tentacles') { // remolino al pie del Kraken
      for (let k = 0; k < 3; k++) for (let a = 0; a < 12; a += 0.5) {
        const r = 14 + a * 16, a0 = a + t / 45 + k * 2.1, a1 = a0 + 0.5, r1 = r + 8;
        g.lineStyle(3, 0xb07cd8, 0.35 - a * 0.02).lineBetween(800 + Math.cos(a0) * r * 2.4, 848 + Math.sin(a0) * r * 0.22, 800 + Math.cos(a1) * r1 * 2.4, 848 + Math.sin(a1) * r1 * 0.22);
      }
    }
    if (d === 'ship' || d === 'tentacles' || this.map.theme === 'lighthouse') {
      if (!this.lightning && Math.random() < (d === 'tentacles' ? 0.005 : 0.003)) this.lightning = 18;
      if (this.lightning) {
        this.lightning--;
        if (this.lightning === 17) this.boltX = 200 + Math.random() * 1200;
        if (this.lightning > 8 || this.lightning % 4 < 2) {
          this.flash.fillStyle(0xdbe8ff, 0.2).fillRect(0, 0, 1600, 900);
          let x = this.boltX;
          for (let y = 0; y < 620; y += 28) { const nx = x + (this.noise(y, this.boltX) - 0.5) * 44; this.flash.lineStyle(4, 0xffffff).lineBetween(x, y, nx, y + 28); x = nx; }
        }
      }
    }
  }

  step(fx) {
    const t = ++this.time, d = this.decor;
    this.clouds.forEach((c) => { c.x += c.speed + Math.abs(this.map.wind) * 20; if (c.x > 1850) c.x = -180; c.img.setPosition(c.x, c.y); });
    this.sailers.forEach((s, i) => {
      s.x = (s.x + s.speed) % 1850;
      s.img.setPosition(s.x - 100, s.y + Math.sin(t / 45 + i) * 3).setRotation(Math.sin(t / 60 + i * 2) * 0.04);
    });
    this.swayers.forEach((s) => s.img.setRotation(Math.sin(t / 55 + s.phase) * s.amp).setPosition(s.x, s.y + Math.sin(t / 40 + s.phase) * s.bob));
    this.birds.forEach((b, i) => {
      b.x = (b.x + b.speed) % 1750;
      const y = b.y + Math.sin(t / 30 + i) * 14, up = Math.floor((t + i * 9) / 14) % 2;
      b.a.setPosition(b.x - 60, y).setAlpha(up ? 0 : 1); b.b.setPosition(b.x - 60, y).setAlpha(up ? 1 : 0);
    });
    this.swimmers.forEach((j) => { // pulsan para propulsarse, suben al contraer y se dejan caer despacio
      const beat = Math.sin(t / 14 + j.phase), push = Math.max(0, beat);
      j.x += j.vx; if (j.x > 1750) j.x = -120; if (j.x < -120) j.x = 1750;
      j.y += -push * 0.9 + 0.32; if (j.y < 660) j.y += 0.8; if (j.y > 830) j.y -= 1.2;
      j.img.setPosition(j.x + (this.offset || 0) * 0.3, j.y).setScale(j.size * (1 + beat * 0.16), j.size * (1 - beat * 0.2)).setAlpha(0.72 + 0.2 * Math.sin(t / 25 + j.phase));
      if (fx && push > 0.95 && t % 3 === 0) fx.add({ x: j.x, y: j.y + 20, vx: 0, vy: -0.3, size: 3, life: 26, color: 0xd9a5ff, alpha: 0.6, round: true });
    });
    this.glows.forEach((o) => o.img.setAlpha(o.alpha * (0.78 + 0.22 * Math.sin(t / 22 + o.phase))).setPosition(o.x, o.y + (o.bob ? Math.sin(t / 50 + o.phase) * o.bob : 0)));
    if (t % (MT.Settings && MT.Settings.low ? 6 : 2) === 0) { this.animateLights(t, this.offset || 0); this.animateTheme(t, this.offset || 0, fx); }
    if (!fx) return;
    const r = Math.random;
    if (d === 'ship' && t % 170 === 0) { // la flota enemiga dispara en el horizonte
      const x = 150 + r() * 1300, y = 690 + r() * 40;
      fx.add({ x, y, vx: 0, vy: 0, size: 26, grow: -1, life: 8, color: 0xfff3b0, round: true });
      for (let i = 0; i < 5; i++) fx.add({ x: x + i * 6, y, vx: 0.6, vy: -0.5, size: 12, grow: 0.3, life: 70, color: 0xcfd6e6, alpha: 0.6, round: true });
      fx.add({ x: x + 200 * (r() > 0.5 ? 1 : -1), y: 820, vx: 0, vy: -4, g: 0.15, life: 40, size: 5, color: 0xffffff, round: true });
    }
    if (d === 'ship' || d === 'tentacles') for (let i = 0; i < 2; i++) fx.add({ x: r() * 1700, y: r() * 500, vx: -3, vy: 11, life: 40, size: 1, h: 9, color: d === 'ship' ? 0xa9c7e8 : 0xd0a5ff, alpha: 0.5 });
    if (d === 'crystals' && t % 36 === 0) { const x = r() * 1600, y = 80 + r() * 200; fx.add({ x, y, vx: 0, vy: 2, g: 0.18, life: 80, size: 2, color: 0x9ff5e6 }); }
    else if (d === 'volcano') {
      if (t % 3 === 0) fx.add({ x: r() * 1600, y: 860, vx: r() - 0.5, vy: -1 - r() * 2, life: 220, size: 3, color: r() > 0.5 ? 0xff7b25 : 0xffd166 });
      if (t % 4 === 0) fx.add({ x: r() * 1700, y: -10, vx: -0.4 - r() * 0.6, vy: 0.8 + r() * 0.7, life: 700, size: 2, color: 0x8a7f86, alpha: 0.6 });
      if (t % 20 === 0) fx.add({ x: r() * 1600, y: 850, vx: 0, vy: -1.5 - r() * 2, g: 0.06, life: 50, size: 4, color: 0xff7b25, round: true });
    } else if (d === 'crystals' && t % 5 === 0) fx.add({ x: r() * 1600, y: 850, vx: (r() - 0.5) * 0.3, vy: -0.8 - r(), life: 300, size: 3, color: 0x9ff5e6, alpha: 0.6 });
    else if (d === 'tentacles' && t % 130 === 0) { const x = 150 + r() * 1300; for (let i = 0; i < 16; i++) fx.add({ x, y: 848, vx: (r() - 0.5) * 3, vy: -3 - r() * 5, g: 0.2, life: 60, size: 3, round: true, color: 0xd9a5ff }); }
    else if (d === 'tentacles' && t % 6 === 0) fx.add({ x: r() * 1600, y: 200 + r() * 600, vx: (r() - 0.5) * 0.5, vy: -0.3, life: 160, size: 2, color: 0xd9a5ff });
    else if (d === 'palms') {
      if (t % 25 === 0) fx.add({ x: r() * 1600, y: 250 + r() * 300, vx: 0.8, vy: 0.4, life: 220, size: 3, color: 0x6fcf6a });
      if (t % 5 === 0) fx.add({ x: 1560 + (this.offset || 0) + r() * 24, y: 632 + r() * 8, vx: (r() - 0.5) * 1.5, vy: -r(), g: 0.05, life: 30, size: 3, color: 0xffffff, alpha: 0.35 });
    } else if (d === 'masts' && t % 9 === 0) fx.add({ x: r() * 1600, y: 600 + r() * 220, vx: (r() - 0.5) * 0.4, vy: -0.15, life: 140, size: 2, color: 0xffe28a });
    if (t % 3 === 0) fx.add({ x: r() * 1600, y: 660 + r() * 200, vx: 0, vy: 0, life: 36, size: 5, h: 2, color: 0xffffff, alpha: 0.45 });
  }

  /** Paralaje: las capas lejanas acompañan a la cámara. */
  follow(focusX) {
    const dx = focusX - MT.CONFIG.width / 2;
    this.layers.forEach((l) => l.img.setPosition(-200 + dx * l.follow, 0));
    this.offset = dx * 0.3;
  }
};
