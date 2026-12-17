/* Balística pura (sin Phaser): trayectoria dibujada y cálculos de la IA.
   Reproduce la integración de Matter.js. */
MT.ballistics = {
  /** Velocidad a partir del arrastre. max: velocidad a plena potencia. */
  launchVelocity(from, to, max, min) {
    const C = MT.CONFIG;
    const dx = to.x - from.x, dy = to.y - from.y, dist = Math.hypot(dx, dy);
    if (dist < 1) return { x: 0, y: 0, power: 0 };
    const power = Math.min(1, dist / C.dragForMaxPower);
    const low = min === undefined ? C.minThrow : min;
    const speed = Math.min(C.maxBodySpeed, low + (max - low) * power);
    return { x: (dx / dist) * speed, y: (dy / dist) * speed, power };
  },

  /** Simula un vuelo contra rectángulos {x,y,w,h} y círculos de personajes.
      opts: radius, frictionAir, wind, bounce, steps, rects, targets, record
      Devuelve { x, y, hit: 'terrain'|'target'|'water'|'out'|'none', onTop, steps, points } */
  simulate(origin, velocity, opts) {
    const C = MT.CONFIG;
    const r = opts.radius || 4, fa = opts.frictionAir || 0, wind = opts.wind || 0;
    const rects = opts.rects || [], targets = opts.targets || [], max = opts.steps || 240;
    let x = origin.x, y = origin.y, vx = velocity.x, vy = velocity.y;
    const points = [];
    let bounces = 0;
    const done = (hit, step, onTop) => ({ x, y, hit, onTop: !!onTop, steps: step, bounces, points });
    for (let i = 0; i < max; i++) {
      vx = vx * (1 - fa) + wind;
      vy = vy * (1 - fa) + C.gravity;
      const s = Math.hypot(vx, vy);
      if (s > C.maxBodySpeed) { vx *= C.maxBodySpeed / s; vy *= C.maxBodySpeed / s; }
      const px = x, py = y;
      x += vx; y += vy;
      if (y > C.waterY) return done('water', i);
      if (x < -60 || x > C.width + 60) return done('out', i);
      for (const t of targets) if (Math.hypot(t.x - x, t.y - y) < r + 13) return done('target', i);
      for (const b of rects) {
        if (x + r <= b.x || x - r >= b.x + b.w || y + r <= b.y || y - r >= b.y + b.h) continue;
        const fromTop = py + r <= b.y + 0.5, fromBottom = py - r >= b.y + b.h - 0.5;
        if (fromTop) y = b.y - r; else if (fromBottom) y = b.y + b.h + r; else x = px;
        if (!opts.bounce) return done('terrain', i, fromTop);
        if (Math.hypot(vx, vy) > 1.5) bounces++;
        if (fromTop || fromBottom) { vy = -vy * opts.bounce; vx *= 0.8; } else vx = -vx * opts.bounce;
        break;
      }
      if (opts.record) points.push({ x, y });
    }
    return done('none', max);
  },
};
