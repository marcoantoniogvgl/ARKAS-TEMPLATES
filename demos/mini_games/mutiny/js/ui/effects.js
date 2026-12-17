/* Sistema de partículas propio: avanza con el paso físico (se detiene en pausa),
   tiene un máximo y se dibuja en píxeles gordos sobre dos lienzos. */
MT.FX = class {
  constructor(scene) {
    this.items = [];
    this.back = scene.add.graphics().setDepth(-9); // ambiente
    this.front = scene.add.graphics().setDepth(10);
  }

  add(p) {
    const low = MT.Settings && MT.Settings.low;
    if (low && !p.front && Math.random() < 0.6) return;
    if (this.items.length >= (low ? 260 : 700)) this.items.shift();
    this.items.push(Object.assign({ vx: 0, vy: 0, g: 0, drag: 1, alpha: 1, grow: 0, age: 0 }, p, { front: !!p.front }));
  }

  burst(x, y, radius, lava) {
    const r = Math.random;
    if (lava) return this.lavaBurst(x, y, radius);
    this.add({ x, y, size: radius * 1.5, life: 7, color: 0xffffff, round: true, front: true });
    this.add({ x, y, size: radius * 0.4, grow: radius * 0.14, life: 14, color: 0xfff3b0, ring: true, front: true });
    // bola de fuego en capas
    [[0xd00000, 1], [0xff7b25, 0.72], [0xffd166, 0.46], [0xfff8d6, 0.22]].forEach(([color, k]) => {
      for (let i = 0; i < 9; i++) {
        const a = r() * Math.PI * 2, d = r() * radius * 0.42 * (1.2 - k);
        this.add({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * 1.4, vy: Math.sin(a) * 1.4 - 0.4, drag: 0.92,
          size: radius * k * (0.35 + r() * 0.3), grow: -0.5, life: 20 + r() * 14, color, round: true, front: true });
      }
    });
    for (let i = 0; i < radius / 3; i++) {
      const a = r() * Math.PI * 2, s = 3 + r() * (radius / 14);
      this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, g: 0.22, size: 3 + r() * 3, life: 30 + r() * 30,
        color: [0xffd60a, 0xff7b25, 0x3a2a2a][i % 3], front: true });
    }
    for (let i = 0; i < 14; i++) {
      this.add({ x: x + (r() - 0.5) * radius, y: y + (r() - 0.5) * radius * 0.6, vx: (r() - 0.5) * 0.8, vy: -0.4 - r() * 0.9,
        size: 10 + r() * radius * 0.2, grow: 0.25, life: 70 + r() * 50, color: i % 2 ? 0x4a4458 : 0x7d778c, alpha: 0.65, round: true, front: true });
    }
  }

  /** Estallido de lava: todo en rojos y naranjas oscuros, con gotas incandescentes. */
  lavaBurst(x, y, radius) {
    const r = Math.random;
    this.add({ x, y, size: radius * 1.3, life: 7, color: 0xff8a5c, round: true, front: true });
    this.add({ x, y, size: radius * 0.4, grow: radius * 0.14, life: 14, color: 0xff3b0a, ring: true, front: true });
    [[0x5a0000, 1], [0xb00000, 0.78], [0xe01a00, 0.55], [0xff4d00, 0.32]].forEach(([color, k]) => {
      for (let i = 0; i < 9; i++) {
        const a = r() * Math.PI * 2, d = r() * radius * 0.42 * (1.2 - k);
        this.add({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * 1.4, vy: Math.sin(a) * 1.4 - 0.4, drag: 0.92,
          size: radius * k * (0.35 + r() * 0.3), grow: -0.5, life: 20 + r() * 14, color, round: true, front: true });
      }
    });
    for (let i = 0; i < radius / 2; i++) {
      const a = r() * Math.PI * 2, s = 3 + r() * (radius / 12);
      this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 3, g: 0.2, size: 3 + r() * 4, life: 40 + r() * 40, round: true,
        color: [0xff1a00, 0xc40000, 0xff5a00, 0x8b0000][i % 4], front: true });
    }
    for (let i = 0; i < 12; i++) {
      this.add({ x: x + (r() - 0.5) * radius, y: y + (r() - 0.5) * radius * 0.6, vx: (r() - 0.5) * 0.8, vy: -0.4 - r() * 0.9,
        size: 10 + r() * radius * 0.2, grow: 0.25, life: 70 + r() * 40, color: i % 2 ? 0x3a0d0d : 0x5a1a14, alpha: 0.6, round: true, front: true });
    }
  }

  scatter(n, x, y, colors, opts) {
    for (let i = 0; i < n; i++) {
      this.add(Object.assign({ x, y, vx: (Math.random() - 0.5) * opts.spread, vy: -Math.random() * opts.up, g: 0.2,
        size: 2 + Math.random() * 3, life: 25 + Math.random() * 30, color: colors[i % colors.length], front: true }, opts.extra));
    }
  }
  splash(x) { this.scatter(28, x, MT.CONFIG.waterY, [0xbde0fe, 0xffffff], { spread: 6, up: 8 }); }
  dust(x, y) { this.scatter(10, x, y, [0xe9d8a6, 0xc9b79c], { spread: 3, up: 2 }); }
  debris(x, y) { this.scatter(10, x, y, [0xa06a3b, 0x6b4226, 0xdba56b], { spread: 7, up: 5 }); }
  treasure(x, y) { this.scatter(30, x, y, [0xffd60a, 0xffffff, 0xffb703], { spread: 4, up: 6, extra: { life: 60 } }); }
  trail(x, y, color) { this.add({ x, y, vy: -0.3, size: 5, grow: 0.15, life: 22, color, alpha: 0.55, round: true, front: true }); }

  /** Estela del sable. */
  slash(x, y, angle, range) {
    for (let i = -14; i <= 14; i++) {
      const a = angle + (i / 14) * 0.95;
      for (const k of [1, 0.82]) {
        this.add({ x: x + Math.cos(a) * range * k, y: y + Math.sin(a) * range * k, size: k === 1 ? 6 : 3,
          life: 9 + (i + 14) / 3, color: k === 1 ? 0xffffff : 0x9fd8ff, front: true });
      }
    }
  }

  step() {
    this.items = this.items.filter((p) => {
      p.age++;
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.g;
      p.x += p.vx; p.y += p.vy;
      p.size += p.grow;
      return p.age < p.life && p.size > 0.5;
    });
  }

  draw() {
    this.back.clear(); this.front.clear();
    for (const p of this.items) {
      const g = p.front ? this.front : this.back;
      const alpha = p.alpha * Math.min(1, (1.6 * (p.life - p.age)) / p.life);
      const snap = (v) => Math.round(v / 2) * 2;
      if (p.ring) {
        g.fillStyle(p.color, alpha);
        for (let i = 0; i < 40; i++) g.fillRect(snap(p.x + Math.cos(i / 6.366) * p.size), snap(p.y + Math.sin(i / 6.366) * p.size), 4, 4);
      } else if (p.round) {
        g.fillStyle(p.color, alpha);
        const r = p.size / 2, step = Math.max(2, snap(r / 5));
        for (let y = -r; y < r; y += step) {
          const half = Math.sqrt(Math.max(0, r * r - (y + step / 2) ** 2));
          g.fillRect(snap(p.x - half), snap(p.y + y), snap(half * 2), step);
        }
      } else {
        g.fillStyle(p.color, alpha).fillRect(snap(p.x), snap(p.y), p.size, p.h || p.size);
      }
    }
  }
};

MT.effects = {
  floatText(scene, x, y, text, color) {
    const t = scene.add.text(x, y, text, { fontSize: '14px', fontStyle: 'bold', color, stroke: '#000', strokeThickness: 4, resolution: 2 })
      .setOrigin(0.5).setDepth(11);
    scene.tweens.add({ targets: t, y: y - 30, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
  },
};
