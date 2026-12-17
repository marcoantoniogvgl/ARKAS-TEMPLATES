/* Pixel art propio generado por código, a 1 píxel de detalle. Personajes sin brazos ni piernas. */
MT.art = {
  canvas(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'));
    return c;
  },

  brush(g) {
    const rect = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const oval = (cx, cy, rx, ry, color) => {
      for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
        const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / (ry + 0.4)) ** 2)));
        if (half > 0) rect(cx - half, y, half * 2, 1, color);
      }
    };
    /* bola con contorno, sombra y brillo */
    const ball = (cx, cy, r, mid, dark, light) => {
      oval(cx, cy, r + 1, r + 1, '#120d1c');
      oval(cx, cy, r, r, dark);
      oval(cx - 1, cy - 1, r - 1, r - 1, mid);
      oval(cx - r / 3, cy - r / 2.5, Math.max(1, r / 3), Math.max(1, r / 4), light);
    };
    return { rect, oval, ball };
  },

  skins: {
    crew:     { skin: ['#f6c39a', '#d99a72', '#ffe0c2'], coat: null,      beard: '#6b4226' },
    rookie:   { skin: ['#eab084', '#c6855c', '#ffd0aa'], coat: '#7f8c4f', beard: '#c9732f' },
    bones:    { skin: ['#ece8d2', '#b9b39a', '#ffffff'], coat: null,      beard: null },
    skeleton: { skin: ['#ece8d2', '#b9b39a', '#ffffff'], coat: '#4a4458', beard: null },
    navy:     { skin: ['#f4c7a1', '#d29d78', '#ffe6cf'], coat: '#c1121f', beard: '#d9d9d9' },
    ghost:    { skin: ['#a8f0df', '#6cc4b6', '#e0fff7'], coat: '#3f8f95', beard: null },
    ember:    { skin: ['#6a4a40', '#442e2a', '#8f6a58'], coat: '#2b2024', beard: '#ff7b25' },
    voodoo:   { skin: ['#8fbf6a', '#5f8f48', '#c4e8a0'], coat: '#4b2e5e', beard: null },
    smuggler: { skin: ['#e8b98a', '#c08a60', '#ffd9b3'], coat: '#2c6e49', beard: '#3a2412' },
    cursed:   { skin: ['#c9d6c0', '#93a58c', '#eef7e8'], coat: '#5a2a6e', beard: '#2b1a38' },
    admiral:  { skin: ['#f6c39a', '#d99a72', '#ffe0c2'], coat: '#c9962a', beard: '#f2f2f2' },
    boss:     { skin: ['#9bc4a0', '#6a9575', '#cdeacb'], coat: '#241a33', beard: '#15101c' },
  },

  shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
    return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
  },

  faces: ['idle', 'blink', 'aim', 'attack', 'hurt', 'scared', 'happy', 'dizzy'],

  /** 40x48: cuerpo de una pieza (sin brazos ni piernas), cara expresiva, ropa y sombrero pirata. */
  pirate(cls, skinName, teamColor, face) {
    const s = this.skins[skinName], coat = s.coat || teamColor, ink = '#17111f', gold = '#ffc43d', bone = '#f4ecd8';
    const [mid, dark, light] = s.skin;
    face = face || 'idle';
    if (cls === 'crew') cls = 'explorer';
    return this.canvas(40, 48, (g) => {
      const { rect, oval } = this.brush(g);
      const rx = cls === 'brute' ? 17 : cls === 'explorer' ? 14.5 : 15.5;
      const cx = 20, cy = 31, ry = 16, top = cy - ry, bot = cy + ry, cap = 9;
      // cuerpo cilíndrico de extremos curvos
      const half = (y, e = 0) => {
        const d = y < top + cap ? top + cap - y : y > bot - cap ? y - (bot - cap) : 0;
        return d <= 0 ? Math.round(rx + e) : Math.round((rx + e) * Math.sqrt(Math.max(0, 1 - (d / (cap + e + 0.4)) ** 2)));
      };
      for (let y = top - 1; y <= bot + 1; y++) { const w = half(y, 1); if (w > 0) rect(cx - w, y, w * 2, 1, ink); }
      const striped = cls === 'explorer' || cls === 'brute';
      for (let y = cy - ry; y <= cy + ry; y++) {
        const w = half(y), cloth = y >= 36;
        let base = mid, side = dark, shine = light;
        if (cloth) {
          base = striped && Math.floor((y - 36) / 2) % 2 === 0 ? bone : coat;
          side = base === bone ? '#c4b79c' : this.shade(coat, 0.62);
          shine = base === bone ? '#ffffff' : this.shade(coat, 1.35);
        }
        rect(cx - w, y, w * 2, 1, base); rect(cx + w - 4, y, 4, 1, side); rect(cx - w + 1, y, 2, 1, shine);
      }
      // chaleco o casaca con solapas y botones
      if (!striped) {
        for (let i = 0; i < 6; i++) { rect(cx - 8 + i, 36 + i, 3, 1, gold); rect(cx + 5 - i, 36 + i, 3, 1, gold); rect(cx - 5 + i, 36 + i, 10 - i * 2, 1, bone); }
        for (const y of [37, 40, 43]) { rect(cx - 11, y, 2, 2, gold); rect(cx + 9, y, 2, 2, gold); }
      } else {
        for (let y = 36; y < 45; y++) { const w = half(y); rect(cx - w, y, 6, 1, '#4a2b17'); rect(cx + w - 6, y, 6, 1, '#3a2110'); rect(cx - w + 5, y, 1, 1, gold); }
      }
      // fajín y hebilla de calavera
      for (let y = 42; y < 45; y++) { const w = half(y); rect(cx - w, y, w * 2, 1, y === 42 ? this.shade(teamColor, 1.3) : teamColor); }
      rect(cx - 4, 40, 8, 7, ink); rect(cx - 3, 41, 6, 5, gold); rect(cx - 2, 42, 4, 2, ink); rect(cx - 1, 42, 2, 1, gold); rect(cx - 1, 45, 2, 1, ink);
      if (cls === 'gunner') for (let i = 0; i < 20; i++) { rect(8 + i, 34 + i * 0.55, 3, 3, '#4a2b17'); if (i % 4 === 0) rect(9 + i, 34 + i * 0.55, 2, 2, gold); }

      // ---- cara ----
      const iris = skinName === 'ghost' || skinName === 'ember' ? '#fff3b0' : '#ffffff';
      const patch = cls === 'captain' || skinName === 'boss';
      const line = (x1, y1, x2, y2, c) => { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)); for (let i = 0; i <= n; i++) rect(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, 1, 1, c || ink); };
      const eye = (x) => {
        if (face === 'blink') { rect(x, 28, 6, 1, ink); return; }
        if (face === 'happy') { line(x, 29, x + 3, 26); line(x + 3, 26, x + 6, 29); return; }
        if (face === 'hurt') { line(x, 25, x + 5, 30); line(x + 5, 25, x, 30); line(x + 1, 25, x + 5, 29); return; }
        if (face === 'dizzy') { rect(x, 25, 6, 6, ink); rect(x + 1, 26, 4, 4, iris); rect(x + 2, 27, 2, 2, ink); rect(x + 3, 27, 1, 1, iris); return; }
        const big = face === 'scared' ? 1 : 0;
        rect(x - big, 25 - big, 6 + big * 2, 6 + big * 2, ink); rect(x + 1 - big, 26 - big, 4 + big * 2, 4 + big * 2, iris);
        if (face === 'scared') rect(x + 2, 27, 1, 1, ink);
        else { rect(x + 2, 27, 2, 3, ink); rect(x + 2, 27, 1, 1, '#fff'); }
      };
      if ((skinName === 'skeleton' || skinName === 'bones') && !['blink', 'happy', 'hurt'].includes(face)) {
        const r = face === 'scared' ? 4.5 : 3.5;
        oval(15, 27, r, r, ink); oval(25, 27, r, r, ink);
        const glow = face === 'attack' || face === 'aim' ? '#ff2a2a' : '#ff8080';
        rect(15, 27, 2, 2, glow); rect(25, 27, 2, 2, glow);
      } else {
        eye(12);
        if (patch) { rect(22, 25, 7, 7, ink); rect(23, 26, 2, 1, '#4a3f5c'); line(8, 22, 34, 30); }
        else eye(22);
      }
      // cejas
      const brow = { aim: 2, attack: 3, scared: -2, hurt: -2, happy: -1 }[face] || 0;
      line(11, 23 - Math.max(0, brow) + (brow < 0 ? 0 : 0), 17, 23 + Math.max(0, brow) - Math.max(0, -brow));
      if (!patch) line(29, 23 - Math.max(0, brow), 23, 23 + Math.max(0, brow) - Math.max(0, -brow));
      // nariz
      oval(20, 31, 2.5, 2, dark); rect(19, 30, 1, 1, light);
      // boca
      if (face === 'attack') { oval(20, 37, 6, 4, ink); rect(16, 34, 9, 2, '#fff'); rect(22, 34, 2, 2, gold); oval(20, 39, 3, 1, '#d1495b'); }
      else if (face === 'scared') { oval(20, 37, 4, 4, ink); oval(20, 38, 2, 2, '#7a2230'); }
      else if (face === 'happy') { rect(13, 34, 14, 2, ink); oval(20, 36, 6, 3, ink); rect(15, 35, 10, 2, '#fff'); rect(22, 35, 2, 2, gold); }
      else if (face === 'hurt') { for (let x = 15; x < 26; x += 2) { rect(x, 36 + ((x / 2) % 2 | 0), 2, 2, ink); } }
      else if (face === 'dizzy') { oval(20, 36, 4, 2, ink); rect(21, 37, 3, 3, '#d1495b'); }
      else if (face === 'aim') { rect(15, 35, 11, 3, ink); rect(16, 36, 9, 1, '#fff'); rect(23, 36, 2, 1, gold); }
      else { rect(16, 35, 9, 2, '#7a2230'); rect(15, 34, 2, 1, ink); rect(17, 35, 2, 1, '#fff'); rect(22, 35, 2, 1, gold); }
      if (face === 'dizzy') for (const [x, y] of [[6, 20], [32, 18], [34, 26]]) { rect(x, y, 3, 1, '#ffd60a'); rect(x + 1, y - 1, 1, 3, '#ffd60a'); }
      if (face === 'scared' || face === 'hurt') { rect(31, 24, 2, 3, '#8ecae6'); rect(32, 23, 1, 1, '#8ecae6'); }

      // ---- barba, cicatriz, aros ----
      if (s.beard && (cls === 'brute' || cls === 'captain')) {
        const b = s.beard, bd = this.shade(b, 0.65);
        rect(12, 33, 6, 2, b); rect(23, 33, 6, 2, b); rect(10, 34, 3, 3, b); rect(28, 34, 3, 3, b); // bigotazo
        for (let x = 9; x < 32; x++) { const len = cls === 'brute' ? 7 : 5, edge = Math.abs(x - 20) / 11; rect(x, 40 - edge * 4, 1, len - edge * 3 + (x % 3), x % 3 === 0 ? bd : b); }
        if (cls === 'brute') for (const x of [14, 25]) { rect(x, 45, 2, 3, b); rect(x, 46, 2, 1, gold); }
      } else if (skinName !== 'skeleton' && skinName !== 'bones' && skinName !== 'ghost') {
        if (cls === 'gunner') { line(12, 35, 17, 33, '#3a2110'); line(28, 35, 23, 33, '#3a2110'); rect(17, 33, 7, 1, '#3a2110'); }
        else for (let i = 0; i < 14; i++) rect(12 + ((i * 7) % 17), 38 + (i % 3), 1, 1, dark);
      }
      if (cls === 'explorer' || cls === 'gunner') { line(9, 27, 13, 34, '#a8524a'); rect(9, 30, 3, 1, '#a8524a'); }
      if (cls === 'brute') { oval(20, 33, 2, 1, gold); rect(19, 32, 2, 1, ink); }
      for (const x of cls === 'brute' ? [3, 34] : [4]) { rect(x, 31, 3, 1, gold); rect(x, 34, 3, 1, gold); rect(x - 1, 32, 1, 2, gold); rect(x + 3, 32, 1, 2, gold); }

      // ---- sombreros ----
      const skull = (x, y) => { rect(x, y, 6, 4, bone); rect(x + 1, y + 4, 4, 1, bone); rect(x + 1, y + 1, 1, 2, ink); rect(x + 4, y + 1, 1, 2, ink); line(x - 2, y + 5, x + 7, y + 8, bone); line(x + 7, y + 5, x - 2, y + 8, bone); };
      if (cls === 'captain') {
        for (let i = 0; i < 8; i++) { rect(30 + i * 0.7, 12 - i * 1.5, 4, 3, i % 2 ? teamColor : this.shade(teamColor, 1.4)); }
        oval(20, 12, 12, 11, ink); oval(20, 12, 11, 10, '#2b2438'); rect(12, 5, 6, 2, '#4a3f5c');
        for (let x = 1; x < 39; x++) { const lift = Math.pow(Math.abs(x - 20) / 19, 3) * 8; rect(x, 17 - lift, 1, 6, ink); rect(x, 18 - lift, 1, 3, '#2b2438'); rect(x, 21 - lift, 1, 1, gold); }
        skull(17, 7);
      } else if (cls === 'explorer') {
        oval(20, 19, 14, 8, ink); oval(20, 19, 13, 7, teamColor); rect(7, 19, 26, 4, teamColor); rect(7, 22, 26, 1, this.shade(teamColor, 0.6)); rect(6, 23, 28, 1, ink);
        for (const [x, y] of [[12, 15], [19, 13], [27, 17], [15, 20], [23, 20]]) rect(x, y, 2, 2, bone);
        rect(32, 20, 6, 4, teamColor); rect(34, 24, 3, 6, this.shade(teamColor, 0.75)); rect(37, 23, 3, 4, teamColor);
      } else if (cls === 'brute') {
        oval(20, 17, 13, 7, ink); oval(20, 17, 12, 6, '#2b2438'); rect(7, 18, 26, 4, '#2b2438'); rect(7, 21, 26, 1, teamColor); skull(17, 13);
        rect(3, 19, 5, 3, '#2b2438'); rect(2, 22, 2, 6, '#2b2438');
      } else {
        for (let x = 3; x < 37; x++) { const top = 6 + Math.pow(Math.abs(x - 20) / 17, 2) * 14; rect(x, top - 1, 1, 22 - top, ink); rect(x, top, 1, 20 - top, '#3d405b'); rect(x, top + 1, 1, 1, gold); }
        rect(5, 20, 30, 3, ink); oval(20, 15, 3, 3, teamColor); rect(19, 14, 2, 2, bone);
        rect(33, 24, 5, 2, '#c9a066'); rect(37, 22, 2, 2, '#ffd60a');
      }
      if (skinName === 'boss') for (const x of [12, 19, 26]) { rect(x, 0, 3, 6, gold); rect(x + 1, 0, 1, 1, '#fff'); }
      // el capitán lleva su loro
      if (cls === 'captain' && skinName !== 'boss') { oval(5, 40, 4, 5, ink); oval(5, 40, 3, 4, '#2ec46b'); oval(5, 36, 3, 2, '#e63946'); rect(1, 36, 2, 2, gold); rect(5, 35, 1, 1, ink); rect(6, 44, 2, 3, '#3a86ff'); }
    });
  },

  /** Bandera pirata que queda donde cae un tripulante. */
  flag(teamColor, frame) {
    return this.canvas(30, 40, (g) => {
      const { rect, oval } = this.brush(g);
      rect(3, 2, 3, 38, '#3a2110'); rect(3, 2, 1, 38, '#8a5a32'); oval(4, 2, 2, 2, '#ffc43d');
      for (let x = 0; x < 23; x++) {
        const y = 4 + Math.round(Math.sin(x / 5 + frame * 2.1) * (x / 12));
        const len = x > 19 && x % 2 ? 12 : 16;
        rect(6 + x, y, 1, len, '#17111f'); rect(6 + x, y + len - 3, 1, 3, teamColor);
      }
      const y = 7 + Math.round(Math.sin(2 + frame * 2.1));
      rect(13, y, 8, 5, '#f4ecd8'); rect(14, y + 5, 6, 2, '#f4ecd8'); rect(14, y + 2, 2, 2, '#17111f'); rect(18, y + 2, 2, 2, '#17111f');
      for (let i = 0; i < 10; i++) { rect(12 + i, y + 6 + i * 0.3, 1, 1, '#f4ecd8'); rect(21 - i, y + 6 + i * 0.3, 1, 1, '#f4ecd8'); }
      oval(5, 38, 5, 2, '#4a3a30');
    });
  },

  /** frame 0 cerrado · 1 entreabierto · 2 abierto */
  openChest(ground, frame) {
    return this.canvas(44, 40, (g) => {
      const { rect, oval } = this.brush(g);
      const lift = [0, 5, 12][frame];
      if (frame === 2) { rect(7, 2, 30, 11, '#2a1608'); rect(9, 4, 26, 8, '#5c3114'); rect(12, 2, 3, 10, '#ffb703'); rect(30, 2, 3, 10, '#ffb703'); }
      rect(8, 21, 28, 15, '#2a1608'); rect(9, 22, 26, 13, '#7a431c');
      if (lift) { rect(10, 20, 24, 4, '#ffd60a'); for (const x of [13, 19, 27]) oval(x, 20, 3, 2, '#fff3b0'); }
      if (frame < 2) { rect(8, 14 - lift, 28, 9, '#2a1608'); rect(9, 15 - lift, 26, 7, '#9a5a28'); rect(11, 15 - lift, 22, 1, '#d08a48'); rect(19, 20 - lift, 6, 3, '#ffd60a'); }
      rect(9, 24, 26, 2, '#ffb703'); for (const x of [12, 30]) rect(x, 22, 3, 13, '#ffb703'); rect(19, 24, 6, 6, '#ffd60a'); rect(21, 26, 2, 3, '#2a1608');
      oval(22, 39, 22, 6, ground[1]); oval(18, 39, 14, 4, ground[0]);
    });
  },

  balloon() {
    return this.canvas(34, 46, (g) => {
      const { rect, oval } = this.brush(g);
      oval(17, 15, 15, 15, '#120d1c'); oval(17, 15, 14, 14, '#c1121f');
      oval(17, 15, 8, 14, '#f4ecd8'); oval(17, 15, 3, 14, '#c1121f'); oval(10, 8, 3, 4, 'rgba(255,255,255,0.5)');
      rect(13, 12, 9, 6, '#17111f'); rect(15, 14, 2, 2, '#f4ecd8'); rect(18, 14, 2, 2, '#f4ecd8'); rect(15, 19, 5, 2, '#17111f');
      for (let i = 0; i < 8; i++) { rect(8 + i * 0.4, 28 + i, 1, 1, '#c9a066'); rect(25 - i * 0.4, 28 + i, 1, 1, '#c9a066'); }
      rect(10, 35, 15, 11, '#120d1c'); rect(11, 36, 13, 9, '#8a481f'); rect(11, 38, 13, 2, '#2b2b38'); rect(11, 43, 13, 1, '#2b2b38');
      rect(22, 32, 1, 4, '#c9b79c'); rect(21, 30, 3, 3, '#ffd60a');
    });
  },

  /** Relleno decorativo bajo una plataforma elevada (no interactúa): se ve más oscuro y al fondo. */
  support(w, h, style, ground) {
    return this.canvas(w, h, (g) => {
      const { rect, oval } = this.brush(g);
      const noise = (x, y) => Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      if (style === 'posts') {
        for (const x of [4, w - 12]) {
          rect(x, 0, 8, h, '#2a180c'); rect(x + 1, 0, 6, h, '#5c3a1f'); rect(x + 1, 0, 2, h, '#7a502c');
          for (let y = 14; y < h; y += 34) { rect(x - 1, y, 10, 4, '#2a180c'); rect(x, y + 1, 8, 2, '#c9a066'); }
        }
        for (let y = 20; y < h - 40; y += 60) for (let i = 0; i < w - 16; i++) { rect(8 + i, y + (i * 44) / (w - 16), 2, 3, '#3a2312'); rect(8 + i, y + 44 - (i * 44) / (w - 16), 2, 3, '#3a2312'); }
      } else {
        for (let y = 0; y < h; y += 2) {
          const taper = Math.min(w * 0.2, y * 0.22), wob = Math.sin(y / 13) * 4 + noise(1, y >> 3) * 6;
          const left = Math.round(taper + wob), width = Math.max(14, Math.round(w - left * 2 + Math.sin(y / 9) * 3));
          rect(left, y, width, 2, ground[1]); rect(left, y, 3, 2, 'rgba(255,255,255,0.12)'); rect(left + width - 5, y, 5, 2, 'rgba(0,0,0,0.3)');
        }
        for (let i = 0; i < (w * h) / 700; i++) {
          const x = w * 0.25 + noise(i, 2) * w * 0.5, y = 8 + noise(i, 7) * (h - 16);
          oval(x, y, 3 + noise(i, 5) * 5, 3, i % 3 ? ground[0] : 'rgba(0,0,0,0.3)');
        }
        g.globalCompositeOperation = 'source-atop';
        rect(0, 0, w, h, 'rgba(25,14,45,0.42)');
        g.globalCompositeOperation = 'source-over';
      }
      rect(0, 0, w, 6, 'rgba(0,0,0,0.28)');
    });
  },

  /** Adornos sobre el terreno (solo decoración). */
  ornament(kind) {
    return this.canvas(28, 28, (g) => {
      const { rect, oval } = this.brush(g);
      const k = '#17111f';
      if (kind === 'bush') { for (const [x, y, r] of [[8, 22, 6], [18, 21, 7], [13, 18, 6]]) { oval(x, y, r, r, '#1f6b3f'); oval(x - 1, y - 2, r - 2, r - 3, '#3fae62'); } rect(10, 17, 2, 2, '#ff5d8f'); rect(20, 20, 2, 2, '#ffd60a'); }
      else if (kind === 'fern') { for (const dx of [-11, -6, 0, 6, 11]) for (let i = 0; i < 14; i++) rect(14 + (dx * i) / 14, 27 - i * (1.4 - Math.abs(dx) / 18) + (i * i) / 40, 2, 3, i % 2 ? '#2f8f4e' : '#57c26a'); }
      else if (kind === 'rocks') { oval(9, 24, 7, 5, '#4d4657'); oval(8, 23, 5, 3, '#6f667c'); oval(20, 25, 5, 4, '#4d4657'); oval(19, 24, 3, 2, '#6f667c'); }
      else if (kind === 'skull') { oval(14, 21, 6, 5, '#e9e2c8'); rect(11, 24, 7, 4, '#e9e2c8'); rect(11, 20, 3, 3, k); rect(16, 20, 3, 3, k); rect(13, 26, 1, 2, k); rect(16, 26, 1, 2, k); rect(2, 26, 8, 2, '#cfc7ac'); rect(19, 25, 8, 2, '#cfc7ac'); }
      else if (kind === 'cannon') { for (let i = 0; i < 16; i++) rect(6 + i, 18 - i * 0.35, 2, 7, '#34323f'); rect(8, 18, 12, 1, '#6c697c'); oval(10, 23, 5, 5, '#4a2b17'); oval(10, 23, 2, 2, '#ffc43d'); }
      else if (kind === 'balls') { for (const [x, y] of [[8, 24], [16, 24], [12, 18]]) { oval(x, y, 4, 4, '#26242f'); rect(x - 2, y - 2, 2, 1, '#8d8aa0'); } }
      else if (kind === 'bollard') { rect(9, 14, 10, 14, '#4a2b17'); rect(10, 14, 3, 14, '#8a5a32'); rect(8, 12, 12, 4, '#2a180c'); for (let y = 18; y < 25; y += 2) rect(7, y, 14, 1, '#c9a066'); }
      else if (kind === 'rope') { for (let i = 0; i < 4; i++) { oval(14, 25 - i * 2, 9 - i, 3, '#8a6d3b'); oval(14, 24 - i * 2, 7 - i, 1.5, '#d8b777'); } }
      else if (kind === 'anchor') { rect(13, 6, 3, 20, '#6c697c'); rect(8, 10, 13, 2, '#6c697c'); oval(14, 5, 3, 3, '#6c697c'); oval(14, 5, 1, 1, k); rect(5, 19, 3, 6, '#6c697c'); rect(21, 19, 3, 6, '#6c697c'); rect(7, 24, 15, 3, '#6c697c'); }
      else if (kind === 'shell') { oval(12, 25, 6, 4, '#f2a7a0'); for (const x of [8, 11, 14]) rect(x, 22, 1, 6, '#c9706a'); rect(20, 24, 5, 3, '#ffe0b5'); }
      else if (kind === 'mushroom') { rect(9, 21, 3, 7, '#e9e2c8'); oval(10, 20, 6, 4, '#b04ad8'); rect(8, 18, 2, 2, '#fff'); rect(19, 24, 2, 4, '#e9e2c8'); oval(20, 23, 4, 3, '#4ad8c0'); }
      else if (kind === 'crystal') { for (const [x, h] of [[8, 12], [14, 20], [20, 14]]) for (let i = 0; i < h; i++) { const w = Math.min(6, i + 1); rect(x - w / 2, 28 - h + i, w, 1, '#2bb6a0'); rect(x - w / 2, 28 - h + i, 2, 1, '#b8fff3'); } }
      else if (kind === 'embers') { oval(14, 26, 11, 3, '#2a1a1c'); for (const [x, y] of [[8, 25], [13, 24], [19, 26]]) rect(x, y, 3, 2, '#ff7b25'); rect(13, 24, 2, 1, '#ffd60a'); }
      else if (kind === 'coral') { for (const [x, dx] of [[8, -0.3], [14, 0], [19, 0.35]]) for (let i = 0; i < 15; i++) { rect(x + dx * i, 27 - i, 3, 1, '#d94aa8'); if (i === 8) rect(x + dx * i + (dx > 0 ? -4 : 3), 24 - i, 2, 5, '#ff8fd0'); } }
      else if (kind === 'cattail') { for (const [x, h] of [[8, 18], [14, 24], [20, 15]]) { rect(x, 28 - h, 2, h, '#3f7a3a'); rect(x - 1, 28 - h - 5, 4, 8, '#6a4224'); rect(x, 28 - h - 5, 1, 8, '#9a6a3c'); } }
      else if (kind === 'stump') { rect(7, 14, 14, 14, '#4a3420'); rect(8, 14, 3, 14, '#6a4a2c'); oval(14, 14, 7, 3, '#8a6a42'); oval(14, 14, 4, 1.5, '#5a4020'); rect(5, 25, 4, 3, '#4a3420'); rect(19, 25, 4, 3, '#4a3420'); rect(16, 11, 5, 3, '#3f7a3a'); }
      else if (kind === 'tomb') { rect(8, 10, 12, 18, '#8a8a7c'); oval(14, 10, 6, 6, '#8a8a7c'); rect(9, 10, 3, 18, '#b4b4a4'); rect(13, 10, 2, 7, '#4a4a42'); rect(11, 12, 6, 2, '#4a4a42'); rect(6, 26, 16, 2, '#5a5a50'); rect(8, 24, 3, 2, '#3f7a3a'); }
      else if (kind === 'cross') { rect(13, 8, 3, 20, '#5a3f26'); rect(8, 12, 13, 3, '#5a3f26'); rect(13, 8, 1, 20, '#8a6a42'); rect(11, 26, 7, 2, '#3a2a18'); }
      else if (kind === 'bones') { rect(5, 25, 12, 2, '#e4dcc2'); oval(5, 25, 2, 2, '#e4dcc2'); oval(17, 26, 2, 2, '#e4dcc2'); for (const x of [14, 17, 20, 23]) rect(x, 21, 1, 6, '#cfc7ac'); rect(13, 20, 12, 1, '#e4dcc2'); }
      else if (kind === 'deadtree') { rect(13, 10, 3, 18, '#2a1d12'); for (const [dx, dy, l] of [[-5, 4, 8], [3, 0, 9], [-3, -2, 6], [4, 8, 7]]) for (let i = 0; i < l; i++) rect(14 + (dx > 0 ? i : -i), 12 + dy - i * 0.7, 2, 2, '#2a1d12'); rect(13, 10, 1, 18, '#4a3624'); }
      else if (kind === 'lantern') { rect(13, 8, 2, 20, '#2a180c'); rect(8, 8, 8, 2, '#2a180c'); rect(7, 10, 2, 3, '#2a180c'); rect(5, 13, 6, 8, '#2a180c'); rect(6, 14, 4, 6, '#ffcf6a'); rect(7, 15, 2, 3, '#fff3b0'); }
      else if (kind === 'buoy') { oval(14, 22, 8, 7, '#e63946'); oval(14, 22, 4, 3, 'rgba(0,0,0,0)'); for (const x of [8, 20]) rect(x - 1, 17, 4, 10, '#f4ecd8'); oval(14, 22, 3, 2, '#2a1a10'); rect(11, 16, 6, 2, 'rgba(255,255,255,0.4)'); }
      else if (kind === 'banner') { rect(6, 4, 2, 24, '#4a2b17'); for (let i = 0; i < 14; i++) rect(8 + i, 5 + Math.sin(i / 2) * 1.2, 1, 12 - i * 0.25, '#b3202e'); oval(14, 10, 2, 2, '#f4ecd8'); rect(13, 12, 3, 2, '#f4ecd8'); }
      else if (kind === 'spears') { for (const [x, l] of [[7, 22], [13, 26], [19, 22]]) { rect(x, 28 - l, 2, l, '#5a3f26'); rect(x - 1, 28 - l - 5, 4, 3, '#cfd6e6'); rect(x, 28 - l - 7, 2, 3, '#cfd6e6'); } rect(5, 22, 18, 2, '#2a180c'); }
      else if (kind === 'brazier') { rect(12, 18, 4, 10, '#2a180c'); rect(8, 16, 12, 4, '#3a3a46'); rect(8, 15, 12, 1, '#6c697c'); oval(14, 12, 5, 6, '#ff7b25'); oval(14, 13, 3, 4, '#ffd60a'); rect(9, 26, 10, 2, '#2a180c'); }
      else if (kind === 'column') { rect(8, 8, 12, 20, '#d8d0c0'); rect(9, 8, 2, 20, '#fff'); rect(17, 8, 3, 20, '#a8a090'); rect(6, 4, 16, 4, '#e8e0d0'); rect(6, 26, 16, 2, '#e8e0d0'); rect(11, 6, 6, 1, '#c9a24a'); for (let y = 12; y < 26; y += 4) rect(12, y, 1, 3, 'rgba(0,0,0,0.12)'); rect(11, 8, 4, 2, 'rgba(0,0,0,0)'); }
      else if (kind === 'urn') { oval(14, 21, 7, 7, '#c9a24a'); rect(11, 12, 6, 6, '#c9a24a'); rect(9, 11, 10, 2, '#e8c870'); rect(10, 18, 8, 1, '#7a5a1a'); rect(10, 21, 2, 4, 'rgba(255,255,255,0.4)'); }
      else if (kind === 'shield') { oval(14, 18, 8, 9, '#c9a24a'); oval(14, 18, 6, 7, '#b3202e'); rect(13, 12, 2, 12, '#f4ecd8'); rect(9, 17, 10, 2, '#f4ecd8'); rect(12, 25, 4, 3, '#4a2b17'); }
      else if (kind === 'laurel') { for (let i = 0; i < 9; i++) { oval(8 + i * 1.2, 24 - i * 2, 3, 2, '#4a8a3c'); oval(20 - i * 1.2, 24 - i * 2, 3, 2, '#5aa84a'); } rect(13, 22, 2, 6, '#c9a24a'); oval(14, 8, 3, 2, '#ffd166'); }
      else { rect(12, 10, 3, 18, '#4a2b17'); oval(13, 8, 4, 5, '#ff7b25'); oval(13, 9, 2, 3, '#ffd60a'); rect(10, 12, 7, 3, '#2a180c'); } // antorcha
    });
  },

  /** El lienzo sobresale 6 px por arriba (hierba, piedras). */
  /** style: 'brick' muelle · 'wood' casco de barco · 'sand' estratos de arena · 'stone' roca irregular */
  platform(w, h, type, ground, style) {
    return this.canvas(w, h + 6, (g) => {
      const { rect, oval } = this.brush(g);
      const noise = (x, y) => Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      g.translate(0, 6);
      if (type === 'rock') {
        rect(0, 0, w, h, style === 'brick' || style === 'wood' ? ground[1] : ground[0]);
        if (style === 'sand') {
          for (let y = 10; y < h; y += 2) for (let x = 0; x < w; x += 4) {
            if (Math.sin(y / 7 + Math.sin(x / 31) * 1.6) > 0.55) rect(x, y, 4, 2, ground[1]);
            const n = noise(x, y);
            if (n > 0.93) rect(x, y, 2, 2, 'rgba(255,255,255,0.35)'); else if (n < 0.04) rect(x, y, 3, 2, 'rgba(90,55,20,0.45)');
          }
        } else if (style === 'stone') {
          for (let y = 4; y < h; y += 15) for (let x = (y % 2) * 9; x < w; x += 19) {
            const n = noise(x, y), px = x + n * 8, py = y + noise(y, x) * 7, rx = 5 + n * 6;
            const { oval } = this.brush(g);
            if (px - rx < 2 || px + rx > w - 2) continue;
            oval(px, py + 1, rx, 5, ground[1]); oval(px, py, rx - 1, 4, ground[0]);
            rect(px - rx / 2, py - 3, rx, 1, 'rgba(255,255,255,0.16)');
          }
        } else if (style === 'wood') {
          for (let y = 6; y < h; y += 12) {
            rect(0, y, w, 10, ground[0]); rect(0, y, w, 2, 'rgba(255,220,170,0.2)');
            for (let x = (y * 5) % 48; x < w; x += 48) { rect(x, y, 2, 10, ground[1]); rect(x + 4, y + 4, 2, 2, '#2b2b38'); }
          }
        } else if (style === 'mud') {
          for (let y = 8; y < h; y += 2) for (let x = 0; x < w; x += 4) if (Math.sin(y / 8 + Math.sin(x / 23) * 1.8) > 0.35) rect(x, y, 4, 2, ground[1]);
          for (let i = 0; i < 3 + w / 90; i++) { const y0 = 12 + noise(i, 4) * (h - 20), x0 = noise(i, 9) * w, ln = 30 + noise(i, 2) * 60; for (let x = 0; x < ln && x0 + x < w - 2; x += 2) rect(x0 + x, y0 + Math.sin(x / 9 + i) * 4 + x * 0.1, 2, 2, '#26190c'); }
          for (let i = 0; i < w / 26; i++) { const x = 6 + noise(i, 8) * (w - 12), y = 14 + noise(i, 3) * (h - 22); oval(x, y, 4 + noise(i, 6) * 5, 3, '#1a1409'); rect(x - 2, y - 3, 3, 1, 'rgba(160,200,120,0.4)'); }
        } else if (style === 'cliff') {
          for (let y = 4, row = 0; y < h; y += 15, row++) for (let x = (row % 2) * -17; x < w; x += 34 + noise(row, x) * 22) {
            const sw = 34 + noise(x, y) * 14;
            rect(x + 1, y + 1, sw - 2, 13, noise(y, x) > 0.5 ? ground[0] : ground[1]); rect(x + 1, y + 1, sw - 2, 2, 'rgba(255,255,255,0.18)'); rect(x + 1, y + 12, sw - 2, 2, 'rgba(0,0,0,0.3)');
            if (noise(x, row) > 0.6) for (let k = 0; k < 10; k++) rect(x + 6 + k * 2, y + 3 + k, 2, 2, 'rgba(0,0,0,0.28)');
          }
          for (let x = 0; x < w; x += 5) if (noise(x, 1) > 0.7) { oval(x, h - 4 - noise(x, 2) * 10, 2, 2, 'rgba(240,248,255,0.8)'); }
        } else if (style === 'bone') {
          for (let i = 0; i < w / 14; i++) oval(noise(i, 1) * w, 10 + noise(i, 2) * (h - 12), 5 + noise(i, 3) * 7, 3 + noise(i, 4) * 3, i % 2 ? ground[1] : 'rgba(0,0,0,0.25)');
          for (let i = 0; i < 2 + w / 55; i++) {
            const x = 6 + noise(i, 7) * (w - 24), y = 14 + noise(i, 5) * (h - 22), c = '#e4dcc2';
            if (i % 4 === 0) { oval(x + 4, y, 5, 4, c); rect(x + 1, y + 2, 7, 3, c); rect(x + 1, y - 1, 2, 2, '#17111f'); rect(x + 6, y - 1, 2, 2, '#17111f'); }
            else { rect(x, y, 11, 2, c); oval(x, y, 2, 2, c); oval(x + 11, y + 1, 2, 2, c); if (i % 3) rect(x + 3, y + 3, 7, 1, '#bfb69a'); }
          }
          for (let i = 0; i < w / 40; i++) { const x = noise(i, 11) * w, y = 12 + noise(i, 12) * (h - 20); for (let k = 0; k < 12; k++) rect(x + k, y + Math.sin(k) * 2 + k * 0.3, 2, 1, 'rgba(0,0,0,0.4)'); }
        } else if (style === 'castle') {
          for (let y = 4, row = 0; y < h; y += 13, row++) for (let x = (row % 2) * -13; x < w; x += 26) {
            const n = noise(x + 3, y);
            rect(x + 1, y + 1, 24, 11, n > 0.7 ? ground[1] : ground[0]); rect(x + 1, y + 1, 24, 2, 'rgba(255,255,255,0.16)'); rect(x + 1, y + 11, 24, 2, 'rgba(0,0,0,0.3)'); rect(x + 25, y + 1, 1, 11, 'rgba(0,0,0,0.28)');
            if (n < 0.08) rect(x + 10, y + 3, 4, 7, '#14100f');
            if (n > 0.9) rect(x + 4, y + 4, 8, 1, 'rgba(60,110,60,0.55)');
          }
        } else if (style === 'marble') {
          for (let y = 4, row = 0; y < h; y += 17, row++) for (let x = (row % 2) * -16; x < w; x += 32) {
            rect(x + 1, y + 1, 30, 15, noise(x, y) > 0.5 ? ground[0] : '#9a8a7a'); rect(x + 1, y + 1, 30, 2, 'rgba(255,255,255,0.3)'); rect(x + 1, y + 15, 30, 2, 'rgba(0,0,0,0.25)');
            for (let k = 0; k < 14; k++) rect(x + 4 + k * 1.8 + noise(x, row) * 5, y + 2 + k, 2, 1, 'rgba(110,90,130,0.38)');
          }
          for (let y = 12; y < h; y += 34) rect(0, y, w, 2, '#c9a24a');
          for (let x = 0; x < w; x += 8) rect(x, 6, 1, h, 'rgba(255,255,255,0.07)');
        } else if (style === 'crystal') {
          for (let i = 0; i < w / 18; i++) { const x = noise(i, 1) * w, y = 10 + noise(i, 2) * (h - 16); for (let k = 0; k < 16; k++) rect(x + k * 1.1, y + k * 0.7, 2, 2, ground[2]); }
          for (let i = 0; i < w / 22; i++) { const x = noise(i, 5) * w, y = 12 + noise(i, 6) * (h - 18); oval(x, y, 3 + noise(i, 7) * 4, 2 + noise(i, 8) * 4, i % 2 ? ground[1] : 'rgba(0,0,0,0.3)'); }
          for (let y = 14; y < h; y += 18) rect(0, y, w, 1, 'rgba(0,0,0,0.22)');
        } else if (style === 'basalt') {
          for (let x = 0; x < w; x += 15) {
            rect(x, 6, 14, h, (x / 15) % 2 ? ground[0] : ground[1]); rect(x, 6, 2, h, 'rgba(255,255,255,0.1)'); rect(x + 13, 6, 2, h, 'rgba(0,0,0,0.4)');
            if (noise(x, 4) > 0.45) { const y = 12 + noise(x, 9) * (h - 24); rect(x + 5, y, 2, 10, '#ff7b25'); rect(x + 6, y + 8, 4, 2, '#e0431a'); rect(x + 5, y + 3, 2, 3, '#ffd166'); }
          }
          for (let y = h - 14; y < h; y += 2) rect(0, y, w, 2, `rgba(255,90,20,${(y - h + 14) / 70})`);
        } else if (style === 'reef') {
          for (let i = 0; i < w / 12; i++) { const x = noise(i, 1) * w, y = 8 + noise(i, 2) * (h - 12); oval(x, y, 4 + noise(i, 3) * 6, 3 + noise(i, 4) * 3, i % 3 ? ground[1] : 'rgba(0,0,0,0.3)'); }
          for (let i = 0; i < w / 16; i++) { const x = noise(i, 6) * w, y = 10 + noise(i, 7) * (h - 14); oval(x, y, 2, 2, 'rgba(255,170,220,0.85)'); oval(x, y, 1, 1, '#7a2a6a'); }
          for (let y = 18; y < h; y += 20) for (let x = noise(y, 1) * 20; x < w; x += 24) rect(x, y, 14, 1, 'rgba(255,255,255,0.12)');
        } else for (let y = 0, row = 0; y < h; y += 14, row++) {
          for (let x = row % 2 ? -11 : 0; x < w; x += 22) {
            const n = noise(x, y);
            rect(x + 1, y + 1, 20, 12, ground[0]);
            rect(x + 2, y + 1, 18, 2, 'rgba(255,255,255,0.14)');
            rect(x + 2, y + 11, 18, 2, 'rgba(0,0,0,0.22)');
            if (n > 0.55) rect(x + 5 + n * 8, y + 5, 3, 2, 'rgba(0,0,0,0.25)');
          }
        }
        for (let y = 20; y < h; y += 2) rect(0, y, w, 2, `rgba(8,4,16,${Math.min(0.5, (y - 20) / 260)})`);
        rect(0, 0, w, 6, ground[2]); rect(0, 0, w, 2, 'rgba(255,255,255,0.4)');
        for (let x = 0; x < w; x += 3) {
          const n = noise(x, 3);
          rect(x, 6, 3, 1 + Math.floor(n * 6), ground[2]);
          if (n > 0.6) rect(x + 1, -Math.floor(n * 6), 1, Math.floor(n * 6), ground[2]);
        }
        rect(0, 0, 2, h, 'rgba(0,0,0,0.35)'); rect(w - 2, 0, 2, h, 'rgba(0,0,0,0.35)');
        // bordes redondeados y mordidos
        g.clearRect(0, 0, 4, 2); g.clearRect(0, 2, 2, 3); g.clearRect(w - 4, 0, 4, 2); g.clearRect(w - 2, 2, 2, 3);
        for (let y = 14; y < h; y += 17) { if (noise(2, y) > 0.45) g.clearRect(0, y, 2, 6); if (noise(y, 2) > 0.45) g.clearRect(w - 2, y + 5, 2, 6); }
        if (h <= 40) for (let x = 6; x < w - 6; x += 7) { const n = noise(x, h); g.clearRect(x, h - Math.floor(n * 7), 4, 8); }
      } else {
        rect(0, 0, w, h, '#8a5a32');
        rect(0, 0, w, 3, '#dba56b'); rect(0, 3, w, 5, '#b67c48');
        rect(0, 9, w, 1, '#4a2b17'); rect(0, h - 4, w, 4, '#4a2b17');
        for (let x = 3; x < w - 6; x += 7) { const n = noise(x, 9); rect(x, 12 + n * 5, 5, 1, '#6b4226'); rect(x + 2, 4 + n * 3, 3, 1, '#8a5a32'); }
        rect(0, 0, 2, h, '#3a2110'); rect(w - 2, 0, 2, h, '#3a2110');
        rect(4, 4, 2, 2, '#3a3a46'); rect(w - 7, 4, 2, 2, '#3a3a46');
      }
    });
  },

  crate() {
    return this.canvas(32, 32, (g) => {
      const { rect } = this.brush(g);
      rect(0, 0, 32, 32, '#3a2110'); rect(1, 1, 30, 30, '#9a6636');
      for (let y = 6; y < 26; y += 5) rect(5, y, 22, 1, '#7a4c26');
      for (let i = 0; i < 22; i++) { rect(5 + i, 5 + i, 3, 2, '#c68b55'); rect(5 + i, 7 + i, 3, 1, '#5b3517'); }
      for (const [x, y, w, h] of [[1, 1, 30, 5], [1, 26, 30, 5], [1, 1, 5, 30], [26, 1, 5, 30]]) { rect(x, y, w, h, '#b67c48'); rect(x, y, w, 1, '#e0ac72'); }
      for (const [x, y] of [[3, 3], [27, 3], [3, 27], [27, 27]]) { rect(x, y, 2, 2, '#3a3a46'); rect(x, y, 1, 1, '#c8c8d8'); }
    });
  },

  barrel() {
    return this.canvas(26, 32, (g) => {
      const { rect } = this.brush(g);
      for (let y = 0; y < 32; y++) {
        const w = 20 + Math.round(Math.sin((y / 31) * Math.PI) * 5);
        rect(13 - w / 2, y, w, 1, '#3a1c0c'); rect(14 - w / 2, y, w - 2, 1, '#8a481f');
        rect(14 - w / 2, y, 4, 1, '#b4682f'); rect(9 + w / 2, y, 3, 1, '#5c2c12');
      }
      for (const x of [8, 13, 18]) rect(x, 1, 1, 30, '#5c2c12');
      for (const y of [4, 25]) { rect(1, y, 24, 3, '#2b2b38'); rect(2, y, 22, 1, '#7d7d92'); }
      rect(7, 10, 12, 12, '#c1121f'); rect(8, 11, 10, 1, '#ff5964');
      rect(9, 12, 8, 6, '#f4ecd8'); rect(10, 14, 2, 2, '#17111f'); rect(14, 14, 2, 2, '#17111f'); rect(11, 18, 4, 3, '#f4ecd8');
    });
  },

  chest(ground) {
    return this.canvas(44, 32, (g) => {
      const { rect, oval } = this.brush(g);
      g.save(); g.translate(22, 18); g.rotate(-0.17); g.translate(-22, -18);
      rect(8, 4, 28, 24, '#2a1608'); rect(9, 8, 26, 19, '#7a431c'); rect(10, 5, 24, 4, '#9a5a28'); rect(11, 5, 22, 1, '#d08a48');
      rect(9, 13, 26, 2, '#ffb703'); rect(9, 13, 26, 1, '#ffe08a');
      for (const x of [12, 30]) { rect(x, 5, 3, 22, '#ffb703'); rect(x, 5, 1, 22, '#ffe08a'); }
      rect(19, 12, 6, 7, '#ffd60a'); rect(21, 14, 2, 3, '#2a1608');
      g.restore();
      oval(22, 31, 22, 9, ground[1]); oval(18, 31, 14, 7, ground[0]);
      for (const [x, y] of [[4, 27], [33, 26], [15, 28], [28, 29]]) { rect(x, y, 4, 3, ground[1]); rect(x, y, 3, 1, 'rgba(255,255,255,0.3)'); }
      rect(37, 8, 1, 5, '#fff'); rect(35, 10, 5, 1, '#fff');
    });
  },

  /** Iconos y proyectiles (24x24). */
  weapon(id) {
    return this.canvas(24, 24, (g) => {
      const { rect, oval, ball } = this.brush(g);
      const ink = '#120d1c';
      if (id === 'balloon') {
        oval(12, 8, 9, 8, ink); oval(12, 8, 8, 7, '#c1121f'); oval(12, 8, 3, 7, '#f4ecd8');
        for (let i = 0; i < 4; i++) { rect(7 + i, 14 + i, 1, 1, '#c9a066'); rect(17 - i, 14 + i, 1, 1, '#c9a066'); }
        rect(8, 17, 9, 7, ink); rect(9, 18, 7, 5, '#8a481f'); rect(9, 20, 7, 1, '#2b2b38');
      } else if (id === 'keg') {
        rect(5, 3, 14, 19, ink); rect(6, 4, 12, 17, '#8a481f'); rect(7, 4, 2, 17, '#b4682f'); rect(6, 7, 12, 2, '#2b2b38'); rect(6, 17, 12, 2, '#2b2b38');
        rect(9, 10, 6, 5, '#f4ecd8'); rect(10, 11, 1, 2, ink); rect(13, 11, 1, 2, ink); rect(11, 0, 1, 4, '#c9b79c'); rect(12, 0, 3, 2, '#ffd60a');
      } else if (id === 'urchin') {
        for (let a = 0; a < 12; a++) { const x = Math.cos((a * Math.PI) / 6), y = Math.sin((a * Math.PI) / 6); for (let r = 6; r < 11; r++) rect(12 + x * r, 13 + y * r, 1, 1, '#5a4a7a'); }
        ball(12, 13, 6, '#3b2d5c', '#221836', '#9a86c8'); rect(12, 2, 1, 5, '#c9b79c'); rect(11, 0, 3, 3, '#ffd60a'); rect(12, 1, 1, 1, '#fff');
      } else if (id === 'pearls') {
        ball(7, 15, 4, '#f1e9ff', '#b8a9d6', '#fff'); ball(16, 15, 4, '#ffe3ec', '#d6a5b8', '#fff'); ball(12, 7, 4, '#e3fbff', '#9fcbd6', '#fff');
      } else if (id === 'comet') {
        for (let i = 0; i < 8; i++) rect(1 + i, 3 + i, 4, 3, ['#ff5400', '#ffb703'][i % 2]);
        ball(14, 14, 7, '#565a72', '#2c2e40', '#c4c8e0'); rect(14, 16, 4, 1, '#8d91ac');
      } else if (id === 'thunder') {
        rect(5, 6, 13, 16, ink); rect(6, 7, 11, 14, '#d00000'); rect(7, 7, 3, 14, '#ff4d4d'); rect(6, 9, 11, 2, '#ffd60a'); rect(6, 18, 11, 2, '#ffd60a');
        rect(12, 11, 3, 3, '#fff3b0'); rect(10, 13, 3, 2, '#fff3b0'); rect(9, 15, 2, 2, '#fff3b0');
        rect(12, 3, 1, 4, '#c9b79c'); rect(13, 2, 3, 1, '#c9b79c'); rect(15, 0, 3, 3, '#ffd60a');
      } else if (id === 'crab') {
        for (const x of [3, 6, 17, 20]) rect(x, 17, 2, 5, '#9d0208');
        ball(5, 8, 3, '#e5383b', '#9d0208', '#ff9a9c'); ball(19, 8, 3, '#e5383b', '#9d0208', '#ff9a9c');
        oval(12, 15, 10, 6, ink); oval(12, 15, 9, 5, '#e5383b'); rect(6, 12, 8, 2, '#ff7578');
        for (const x of [8, 14]) { rect(x, 7, 3, 4, '#fff'); rect(x + 1, 8, 1, 2, ink); }
        rect(9, 17, 6, 1, ink);
      } else if (id === 'lantern') {
        rect(9, 1, 6, 2, '#c9a066'); rect(11, 3, 2, 3, '#c9a066'); rect(6, 6, 12, 3, ink); rect(7, 7, 10, 1, '#c9a066');
        rect(6, 9, 12, 10, ink); rect(7, 9, 10, 10, '#1d6b52'); oval(12, 15, 4, 4, '#80ffb0'); oval(12, 15, 2, 3, '#eaffea');
        rect(9, 9, 1, 10, '#c9a066'); rect(14, 9, 1, 10, '#c9a066'); rect(5, 19, 14, 3, ink); rect(6, 20, 12, 1, '#c9a066');
      } else if (id === 'anvil') {
        rect(2, 5, 20, 7, ink); rect(3, 6, 18, 5, '#7d8299'); rect(3, 6, 18, 1, '#c4c8e0'); rect(0, 7, 3, 3, '#7d8299');
        rect(8, 12, 9, 6, ink); rect(9, 12, 7, 6, '#565a72'); rect(4, 18, 17, 5, ink); rect(5, 19, 15, 3, '#7d8299');
      } else if (id === 'bolt') {
        const pts = [[15, 1], [8, 11], [13, 11], [7, 23], [18, 9], [12, 9], [17, 1]];
        for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; for (let k = 0; k <= 8; k++) rect(x1 + ((x2 - x1) * k) / 8 - 1, y1 + ((y2 - y1) * k) / 8, 3, 2, ink); }
        for (let y = 3; y < 21; y++) rect(12 - (y > 10 ? 3 : 0) + (y < 10 ? 2 : 0), y, 3, 1, y % 5 ? '#ffe45e' : '#fff');
        rect(12, 9, 4, 2, '#fff');
      } else if (id === 'cannon') {
        ball(12, 12, 9, '#565a72', '#2a2a38', '#b8bdd8'); rect(8, 6, 4, 2, '#d8dcf0'); rect(13, 0, 2, 4, '#c9a066'); rect(14, 0, 3, 1, '#ffd166');
      } else if (id === 'dynamite') {
        for (const x of [5, 10, 15]) { rect(x - 1, 6, 6, 16, ink); rect(x, 7, 4, 14, '#d62828'); rect(x, 7, 1, 14, '#ff6b6b'); rect(x, 12, 4, 3, '#f4ecd8'); }
        rect(12, 1, 1, 5, '#c9a066'); rect(11, 0, 3, 2, '#ffd166');
      } else if (id === 'grapes') {
        for (const [x, y] of [[8, 14], [16, 14], [12, 7]]) ball(x, y, 5, '#3a3a4a', '#1c1c28', '#8a8aa8');
        rect(11, 1, 2, 3, '#c9a066'); rect(10, 0, 4, 1, '#ffd166');
      } else if (id === 'harpoon') {
        for (let i = 0; i < 17; i++) rect(2 + i, 20 - i, 3, 3, ink); for (let i = 0; i < 16; i++) rect(3 + i, 20 - i, 1, 2, '#c9a066');
        rect(17, 2, 6, 5, ink); rect(18, 3, 4, 3, '#dfe7f2'); rect(14, 5, 3, 3, '#dfe7f2'); rect(18, 7, 3, 3, '#dfe7f2'); rect(1, 19, 4, 4, '#6b4226');
      } else if (id === 'bone') {
        for (let i = 0; i < 18; i++) { rect(3 + i, 19 - i, 4, 3, ink); }
        for (let i = 0; i < 18; i++) { rect(4 + i, 19 - i, 2, 2, '#f4ecd8'); }
        for (const [x, y] of [[1, 18], [3, 21], [17, 1], [20, 3]]) { rect(x, y, 4, 4, ink); rect(x + 1, y + 1, 2, 2, '#f4ecd8'); }
      } else if (id === 'broadside') {
        for (const [x, y] of [[6, 16], [12, 11], [18, 6]]) { ball(x, y, 4, '#565a72', '#2a2a38', '#b8bdd8'); rect(x - 8, y - 1, 4, 2, '#ffb347'); rect(x - 10, y, 3, 1, '#ffd166'); }
      } else if (id === 'lavabomb') {
        ball(12, 12, 9, '#d6401a', '#5a1608', '#ffb347'); rect(7, 8, 4, 1, '#ffe08a'); rect(11, 13, 5, 1, '#3a0d05'); rect(9, 16, 1, 3, '#3a0d05'); rect(14, 6, 1, 4, '#3a0d05'); rect(12, 0, 2, 3, '#ffd166');
      } else if (id === 'skull') {
        oval(12, 10, 9, 8, ink); oval(12, 10, 8, 7, '#f4ecd8'); rect(7, 16, 10, 5, ink); rect(8, 16, 8, 4, '#f4ecd8');
        rect(7, 8, 4, 4, ink); rect(13, 8, 4, 4, ink); rect(11, 13, 2, 2, ink); for (const x of [9, 11, 13]) rect(x, 18, 1, 3, ink);
      } else if (id === 'tentacle') {
        for (let y = 23; y > 2; y--) { const x = 8 + Math.round(Math.sin(y / 3) * 3) + (y < 8 ? (8 - y) : 0), w = 3 + Math.floor(y / 6); rect(x - 1, y, w + 2, 1, ink); rect(x, y, w, 1, '#8e56b8'); if (y % 4 === 0) rect(x + w - 1, y, 1, 1, '#f0a8e0'); }
      } else if (id === 'rum') {
        rect(9, 1, 6, 5, ink); rect(10, 2, 4, 3, '#c9a066'); rect(6, 6, 12, 17, ink); rect(7, 7, 10, 15, '#1f7a3a'); rect(7, 7, 2, 15, '#4cc46e');
        rect(8, 12, 8, 6, '#f4ecd8'); rect(10, 13, 4, 2, ink); rect(10, 16, 4, 1, '#c1121f');
      } else if (id === 'sable') {
        for (let i = 0; i < 14; i++) { const y = 17 - i + Math.round((i * i) / 40); rect(7 + i, y - 3, 3, 4, ink); rect(7 + i, y - 2, 2, 2, '#dfe7f2'); rect(7 + i, y - 2, 1, 1, '#fff'); }
        rect(4, 14, 7, 3, '#ffb703'); rect(8, 17, 3, 3, '#ffb703'); rect(2, 17, 5, 5, '#6b4226'); rect(1, 21, 3, 2, '#ffb703');
      } else if (id === 'blunderbuss') {
        rect(1, 13, 8, 7, '#6b4226'); rect(2, 14, 7, 2, '#a06a3b'); rect(8, 10, 10, 6, '#7d8299'); rect(8, 10, 10, 1, '#c4c8e0');
        rect(17, 8, 4, 10, '#ffb703'); rect(20, 6, 3, 14, '#ffb703'); rect(21, 9, 2, 8, ink); rect(10, 16, 3, 4, '#3a3a46');
      } else if (id === 'jelly') {
        oval(12, 9, 9, 8, ink); oval(12, 9, 8, 7, '#ff6ec7'); oval(9, 6, 3, 2, '#ffc2e8'); rect(3, 12, 18, 3, ink); rect(4, 11, 16, 3, '#ff6ec7');
        for (const x of [5, 9, 13, 17]) for (let y = 14; y < 23; y++) rect(x + (Math.floor(y / 3) % 2), y, 2, 1, '#d94aa8');
        rect(8, 9, 2, 3, ink); rect(14, 9, 2, 3, ink);
      } else if (id === 'shell') {
        oval(12, 13, 11, 10, ink); oval(12, 13, 10, 9, '#2ec4b6'); oval(12, 11, 7, 6, '#7ae8dc');
        for (let a = -3; a <= 3; a++) for (let r = 0; r < 10; r++) rect(12 + a * r * 0.28, 22 - r * 1.7, 1, 2, '#117a73');
        rect(7, 20, 11, 3, '#ffb703');
      } else if (id === 'jump') {
        for (let i = 0; i < 8; i++) { rect(11 - i, 3 + i, 2 + i * 2, 1, '#2d8f2d'); }
        rect(8, 10, 8, 11, '#2d8f2d'); rect(9, 5, 3, 3, '#9ef01a'); rect(9, 10, 3, 10, '#9ef01a');
      } else { // pellet
        ball(12, 12, 3, '#ffd166', '#c88a1c', '#fff');
      }
    });
  },

  water(w, h, color, phase) {
    return this.canvas(w, h, (g) => {
      for (let x = 0; x < w; x += 2) {
        const t = (x / 128) * Math.PI * 2;
        const y = 8 + Math.round(Math.sin(t + phase) * 4 + Math.sin(t * 3 + phase) * 1.5);
        g.fillStyle = color; g.fillRect(x, y, 2, h - y);
        g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x, y, 2, 2);
        g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, y + 4, 2, 2);
        if ((x * 7) % 64 < 8) g.fillRect(x, y + 16 + (x % 13), 2, 1);
        g.fillStyle = 'rgba(0,10,30,0.18)'; g.fillRect(x, y + 34, 2, h);
        if (Math.sin(x * 0.21 + phase * 3) > 0.82) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(x, y - 2, 4, 2); } // espuma de la cresta
        if (Math.sin(x * 0.13 + y) > 0.9) { g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(x, y + 24, 5, 1); }           // reflejos
      }
      const grad = g.createLinearGradient ? g.createLinearGradient(0, 8, 0, h) : null;
      if (grad) { grad.addColorStop(0, 'rgba(255,255,255,0.08)'); grad.addColorStop(1, 'rgba(0,8,24,0.45)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = grad; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
    });
  },
};
