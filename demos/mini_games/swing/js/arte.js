/* ============================================================
   ACTORES: la baba, objetos, cuerda, partículas y luz
   ============================================================ */
const ART = (() => {
'use strict';
const { TAU, clamp, lerp, lerpAng, mk, hash, mix, circ, oval, poly, box, ink, seg, lin, rad, blobPath, sparkle, glow } = U;
const { T, R } = SIM;
const solidAt = (s, x, y) => SIM.solid(s, Math.floor(x / T), Math.floor(y / T));

/* sombra proyectada hacia donde tira la gravedad */
function shadow(g, x, y, r, ang, a = .3) {
  oval(g, x + Math.sin(ang) * 5.5, y + Math.cos(ang) * 5.5, r * 1.04, r * 1.04, 0, `rgba(5,2,16,${a})`);
}

/* ============================================================
   LA BABA: contorno blando con muelles
   ============================================================ */
const SKIN = ['#ffe1ef', '#ff76b4', '#e53c8b', '#a3185f'];
const CHOKE = ['#e9ddff', '#ab8cff', '#7152d0', '#3d248a'];

class Jelly {
  constructor() {
    this.n = 30; this.r0 = 16;
    this.r = new Float64Array(this.n).fill(16); this.v = new Float64Array(this.n);
    this.face = 0; this.spin = 0; this.st = 0; this.sd = 0; this.blink = 0; this.next = 2.2;
    this.lx = 0; this.ly = 0; this.pvx = 0; this.pvy = 0; this.speed = 0;
    this.squint = 0; this.happy = 0; this.idle = 0; this.ground = 0; this.walk = 0; this.strain = 0;
    this.pom = { x: 0, y: -24, vx: 0, vy: 0 };
  }
  // golpe: aplasta en la dirección (nx,ny) y ensancha en la perpendicular
  kick(nx, ny, p) {
    for (let i = 0; i < this.n; i++) { const a = i / this.n * TAU, d = Math.cos(a) * nx + Math.sin(a) * ny; this.v[i] -= p * (2 * d * d - 1); }
  }
  update(s, dt, reel) {
    const n = this.n, r = this.r, v = this.v;
    for (let k = 0; k < 4; k++) {
      const h = dt / 4;
      for (let i = 0; i < n; i++) v[i] += (-430 * (r[i] - this.r0) - 9.5 * v[i] + 1500 * (r[(i + n - 1) % n] + r[(i + 1) % n] - 2 * r[i])) * h;
      for (let i = 0; i < n; i++) r[i] += v[i] * h;
    }
    let m = 0; for (let i = 0; i < n; i++) m += r[i]; m /= n;          // conserva el volumen
    for (let i = 0; i < n; i++) r[i] = clamp(r[i] + (this.r0 - m) * .7, 9, 23);

    const speed = this.speed = Math.hypot(s.vx, s.vy), up = -s.ang;
    const ux = -Math.sin(s.ang), uy = -Math.cos(s.ang);
    const grounded = s.contact && s.nx * ux + s.ny * uy > .6;
    this.ground = clamp(this.ground + (grounded ? dt * 8 : -dt * 6), 0, 1);
    this.walk += speed * dt * (grounded ? .09 : 0);
    if (s.tied) {
      let target = up;
      if (s.taut) { const P = s.piv[s.piv.length - 1]; target = Math.atan2(P.x - s.x, -(P.y - s.y)); }
      if (grounded && !s.taut) target = up;
      this.face = lerpAng(this.face, target, 1 - Math.exp(-dt * 12)); this.spin = 0;
    } else {                                                            // suelta, rueda
      if (s.contact) this.spin = (s.nx * s.vy - s.ny * s.vx) / R; else this.spin *= Math.exp(-dt * .5);
      this.face += this.spin * dt;
      if (speed < 30) this.face = lerpAng(this.face, up, 1 - Math.exp(-dt * 5));
    }
    this.st += (clamp((speed - 170) / 2500, 0, .17) - this.st) * Math.min(1, dt * 12);
    if (speed > 60) this.sd = Math.atan2(s.vy, s.vx);
    const c = Math.cos(-this.face), sn = Math.sin(-this.face);
    this.lx += (clamp((s.vx * c - s.vy * sn) / 210, -1, 1) - this.lx) * Math.min(1, dt * 8);
    this.ly += (clamp((s.vx * sn + s.vy * c) / 260, -1, 1) - this.ly) * Math.min(1, dt * 8);
    this.next -= dt; if (this.next < 0) { this.blink = .14; this.next = 1.6 + Math.random() * 3; }
    this.blink = Math.max(0, this.blink - dt);
    this.squint = Math.max(0, this.squint - dt); this.happy = Math.max(0, this.happy - dt);
    this.idle = speed < 14 && !reel ? this.idle + dt : 0;
    this.strain += ((reel < 0 ? 1 : 0) - this.strain) * Math.min(1, dt * 9);
    // el pompón del gorro cuelga de un muelle
    const top = this.radiusAt(this.face - Math.PI / 2) + 7.5, p = this.pom;
    const tx = Math.sin(this.face) * top, ty = -Math.cos(this.face) * top;
    const dvx = s.vx - this.pvx, dvy = s.vy - this.pvy; this.pvx = s.vx; this.pvy = s.vy;
    p.vx += ((tx - p.x) * 330 - p.vx * 11) * dt - dvx * .22; p.vy += ((ty - p.y) * 330 - p.vy * 11) * dt - dvy * .22;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const ex = p.x - tx, ey = p.y - ty, e = Math.hypot(ex, ey);
    if (e > 7) { p.x = tx + ex / e * 7; p.y = ty + ey / e * 7; }
  }
  radiusAt(a) { const i = Math.round((((a % TAU) + TAU) % TAU) / TAU * this.n) % this.n; return this.r[i]; }

  // o = {t, ang, air, dead, scale, rope}
  draw(g, s, x, y, o) {
    const n = this.n, pts = [], scale = o.scale ?? 1;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, ca = Math.cos(a), sa = Math.sin(a);
      let r = this.r[i];
      if (s && scale === 1 && solidAt(s, x + ca * r, y + sa * r)) {          // se aplasta contra la pared
        let lo = 0, hi = r;
        for (let k = 0; k < 6; k++) { const mid = (lo + hi) / 2; if (solidAt(s, x + ca * mid, y + sa * mid)) hi = mid; else lo = mid; }
        r = lo;
      }
      pts.push(ca * r, sa * r);
    }
    const am = o.airMax ?? 9, q = clamp((am * .5 - (o.air ?? am)) / (am * .44), 0, 1), fast = this.speed > 430;
    const col = SKIN.map((c, i) => q ? mix(c, CHOKE[i], q) : c), line = q > .5 ? '#221452' : '#4d0a36';
    g.save(); g.translate(x, y); g.scale(scale, scale);

    // pies cuando está apoyada
    if (this.ground > .05 && !o.dead) {
      g.save(); g.rotate(this.face); g.globalAlpha = this.ground;
      for (const sx of [-1, 1]) {
        const step = Math.max(0, Math.sin(this.walk * 2 + (sx > 0 ? Math.PI : 0))) * 2.6 * Math.min(1, this.speed / 60);
        oval(g, sx * 7, this.radiusAt(this.face + Math.PI / 2) - 1.5 - step, 6, 3.8, 0, col[2]); ink(g, line, 2);
      }
      g.restore();
    }

    if (this.st > .004) { g.rotate(this.sd); g.scale(1 + this.st, 1 - this.st * .62); g.rotate(-this.sd); }
    // cuerpo, iluminado desde arriba a la izquierda de la pantalla
    const lc = Math.cos(-o.ang), ls = Math.sin(-o.ang), hx = -6 * lc + 8 * ls, hy = -6 * ls - 8 * lc;
    blobPath(g, pts); g.fillStyle = rad(g, hx, hy, 1, 29, col[0], col[1], col[2], col[3]); g.fill();
    g.save(); blobPath(g, pts); g.clip(); g.rotate(-o.ang);
    circ(g, 3, 4, 8.5, 'rgba(150,6,90,.17)');                                   // núcleo
    oval(g, 3, 4, 5.5, 5, 0, 'rgba(120,4,74,.13)');
    g.beginPath(); g.arc(-1.5, -2.5, 14.2, .25, 1.75); ink(g, 'rgba(255,214,240,.55)', 2.6);   // luz de rebote
    for (const [bx, by, br, sp] of [[-8.5, 7.5, 2.1, 1.4], [8, 8, 1.4, 2.2], [10.4, -2, 1.1, 1.7]]) { g.beginPath(); g.arc(bx, by + Math.sin(o.t * sp + bx) * 1.6, br, 0, TAU); ink(g, 'rgba(255,255,255,.6)', .9); }
    g.restore();
    blobPath(g, pts); ink(g, line, 2.6);
    g.save(); g.rotate(-o.ang);
    oval(g, -7.4, -8.6, 5.2, 2.7, -.68, 'rgba(255,255,255,.92)'); circ(g, -11.3, -2.6, 1.35, 'rgba(255,255,255,.8)');
    g.restore();

    // cara
    g.save(); g.rotate(this.face);
    const flap = Math.sin(o.t * 16) * 2.6 * Math.min(1, this.speed / 220), side = this.lx > .25 ? -1 : 1;
    g.save(); g.scale(side, 1);
    g.beginPath(); g.moveTo(13, -3.5); g.quadraticCurveTo(19, -7.5 + flap, 26, -5 + flap); g.lineTo(20, -1.6 + flap * .5); g.quadraticCurveTo(24, 1.5 - flap, 22.5, 6.5 - flap * .6); g.quadraticCurveTo(16.5, 2.5, 13, .5); g.closePath();
    g.fillStyle = '#2b1d4e'; g.fill(); ink(g, '#140b28', 1); g.restore();
    g.beginPath(); g.moveTo(-15.6, -5.6); g.quadraticCurveTo(0, -9.8, 15.6, -5.6); g.quadraticCurveTo(16.8, 0, 13, 2.8);
    g.quadraticCurveTo(7, 5, 2.6, 1.7); g.quadraticCurveTo(0, -.2, -2.6, 1.7); g.quadraticCurveTo(-7, 5, -13, 2.8); g.quadraticCurveTo(-16.8, 0, -15.6, -5.6); g.closePath();
    g.fillStyle = lin(g, 0, -9, 0, 4, '#3b2a66', '#22143f'); g.fill(); ink(g, '#140b28', 1);
    g.beginPath(); g.moveTo(-13, -6); g.quadraticCurveTo(0, -9.3, 13, -6); ink(g, 'rgba(170,150,245,.6)', 1);
    for (const sx of [-1, 1]) {
      const ex = sx * 6, ey = -2.1;
      if (o.dead) { seg(g, ex - 2.5, ey - 2.5, ex + 2.5, ey + 2.5, '#fff', 2); seg(g, ex + 2.5, ey - 2.5, ex - 2.5, ey + 2.5, '#fff', 2); }
      else if (this.happy > 0) { g.beginPath(); g.arc(ex, ey + 2, 3.3, Math.PI * 1.12, Math.PI * 1.88); ink(g, '#fff', 2.2); }
      else if (this.squint > 0) { g.beginPath(); g.moveTo(ex - sx * 2.8, ey - 2.4); g.lineTo(ex + sx * 1.8, ey); g.lineTo(ex - sx * 2.8, ey + 2.4); ink(g, '#fff', 1.9); }
      else {
        const w = fast ? 1.16 : 1, lid = this.idle > 7 ? .55 : q > .45 ? .34 : this.strain * .28;
        g.save(); g.translate(ex, ey); g.scale(1, this.blink > 0 ? .13 : 1);
        oval(g, 0, 0, 4 * w, 4.6 * w, 0, '#fff'); ink(g, '#130a28', .8);
        g.save(); oval(g, 0, 0, 4 * w, 4.6 * w, 0); g.clip();
        circ(g, this.lx * 1.7, this.ly * 1.9, fast ? 1.7 : 2.6, '#1a0d36'); circ(g, this.lx * 1.7 - .9, this.ly * 1.9 - 1, .95, '#fff'); circ(g, this.lx * 1.7 + .9, this.ly * 1.9 + 1, .45, '#fff');
        if (lid > .02) { g.beginPath(); g.moveTo(-5, -6); g.lineTo(5, -6); g.lineTo(5, -4.6 + lid * 9 - sx * this.strain * 1.6); g.lineTo(-5, -4.6 + lid * 9 + sx * this.strain * 1.6); g.closePath(); g.fillStyle = col[2]; g.fill(); ink(g, line, 1.1); }
        g.restore(); g.restore();
      }
    }
    const puff = q > .35;
    for (const sx of [-1, 1]) {
      if (puff) { circ(g, sx * 10.6, 6.2, 3.6 + q * 1.4, col[1]); ink(g, line, 1.2); }
      oval(g, sx * 10.8, 5.6, 2.9, 1.8, 0, 'rgba(255,20,100,.45)');
    }
    g.lineCap = 'round';
    if (o.dead) { g.beginPath(); g.moveTo(-3.4, 9.6); g.quadraticCurveTo(0, 6, 3.4, 9.6); ink(g, '#4a0a34', 1.8); }
    else if (this.happy > 0) { g.beginPath(); g.arc(0, 5.4, 4.6, 0, Math.PI); g.closePath(); g.fillStyle = '#55083a'; g.fill(); ink(g, '#3a0428', 1); oval(g, 0, 8.2, 2.6, 1.4, 0, '#ff8fbc'); }
    else if (puff) { g.beginPath(); g.moveTo(-3, 8.2); g.quadraticCurveTo(-1.5, 6.6, 0, 8.2); g.quadraticCurveTo(1.5, 9.8, 3, 8.2); ink(g, '#241050', 1.6); }
    else if (fast) { oval(g, 0, 7.9, 2.3, 3, 0, '#55083a'); }
    else if (this.strain > .5) { box(g, -3.6, 6, 7.2, 3.6, 1.4, '#fff'); ink(g, '#3a0428', 1.1); seg(g, 0, 6, 0, 9.6, '#3a0428', .8); }
    else if (this.idle > 7) oval(g, 0, 8, 1.7, 1.5 + Math.abs(Math.sin(o.t * 1.6)) * 1.1, 0, '#55083a');
    else { g.beginPath(); g.moveTo(-3.4, 6.8); g.quadraticCurveTo(.2, 10, 3.8, 6.2); ink(g, '#4a0a34', 1.8); }
    g.lineCap = 'butt';
    // gorro
    const top = this.radiusAt(this.face - Math.PI / 2);
    g.translate(0, -top + 5.4); g.rotate(-.1);
    g.beginPath(); g.moveTo(-10.2, 0); g.bezierCurveTo(-10.8, -9, -5.5, -12.8, .5, -12.8); g.bezierCurveTo(8.2, -12.8, 11.2, -7, 10.2, 0); g.closePath();
    g.fillStyle = lin(g, -10, -12, 10, 0, '#7483fb', '#444bb6', '#28286c'); g.fill(); ink(g, '#140c38', 1.9);
    g.beginPath(); g.moveTo(-4.5, -10.8); g.quadraticCurveTo(-7, -6, -6.8, -2); ink(g, 'rgba(255,255,255,.36)', 1.7);
    g.beginPath(); g.moveTo(2.5, -12.2); g.quadraticCurveTo(6.5, -8, 6, -2); ink(g, 'rgba(10,6,40,.3)', 1.3);
    box(g, -11.8, -3, 23.6, 6, 2.9, '#4fe3d2'); ink(g, '#140c38', 1.7);
    for (let i = -8; i <= 8; i += 4) seg(g, i, -2, i - .4, 2.1, 'rgba(8,88,96,.6)', 1.1);
    g.restore();
    // pompón
    const p = this.pom;
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; circ(g, p.x + Math.cos(a) * 2.9, p.y + Math.sin(a) * 2.9, 2.2, '#140c38'); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; circ(g, p.x + Math.cos(a) * 2.6, p.y + Math.sin(a) * 2.6, 1.6, '#fff3dc'); }
    circ(g, p.x, p.y, 3.2, '#fff8ea'); circ(g, p.x - 1, p.y - 1, 1.2, '#fff');
    g.restore();

    if (s && s.tied && o.rope && scale === 1 && !o.dead) this.arms(g, x, y, o.rope, col, line);
  }

  // bracitos agarrados a la cuerda
  arms(g, x, y, rope, col, line) {
    const L = R + 13;
    let hx = rope[0].x, hy = rope[0].y;
    for (let i = rope.length - 2; i >= 0; i--) {
      const a = rope[i + 1], b = rope[i];
      if (Math.hypot(b.x - x, b.y - y) >= L) {
        let lo = 0, hi = 1;
        for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; if (Math.hypot(a.x + (b.x - a.x) * m - x, a.y + (b.y - a.y) * m - y) < L) lo = m; else hi = m; }
        hx = a.x + (b.x - a.x) * hi; hy = a.y + (b.y - a.y) * hi; break;
      }
    }
    const d = Math.hypot(hx - x, hy - y); if (d < 12) return;
    const ux = (hx - x) / d, uy = (hy - y) / d, a0 = Math.atan2(uy, ux);
    g.lineCap = 'round';
    for (const sx of [-1, 1]) {
      const a = a0 + sx * 1.12, px = x + Math.cos(a) * 12.5, py = y + Math.sin(a) * 12.5;
      const ex = hx + -uy * sx * 2.6 - ux * (sx > 0 ? 4 : 0), ey = hy + ux * sx * 2.6 - uy * (sx > 0 ? 4 : 0);
      const cx = x + Math.cos(a) * (d * .9), cy = y + Math.sin(a) * (d * .9);
      for (const [w, c] of [[7, line], [3.8, col[1]]]) { g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(cx, cy, ex, ey); ink(g, c, w); }
      circ(g, ex, ey, 3.9, col[1]); ink(g, line, 1.8); circ(g, ex - 1.2, ey - 1.2, 1.1, 'rgba(255,255,255,.75)');
    }
    g.lineCap = 'butt';
  }
}

/* ============================================================
   CUERDA (solo dibujo: la física está en sim.js)
   ============================================================ */
const NODES = 18;
function pushOut(s, p) {
  const cx = Math.floor(p.x / T), cy = Math.floor(p.y / T);
  if (!SIM.solid(s, cx, cy)) return;
  let best = null;
  for (const [d, nx, ny] of [[p.x - cx * T, -1, 0], [cx * T + T - p.x, 1, 0], [p.y - cy * T, 0, -1], [cy * T + T - p.y, 0, 1]])
    if (!SIM.solid(s, cx + nx, cy + ny) && (!best || d < best[0])) best = [d, nx, ny];
  if (best) { p.x += best[1] * (best[0] + 1); p.y += best[2] * (best[0] + 1); }
}
const straight = (a, b) => Array.from({ length: NODES }, (_, i) => {
  const u = i / (NODES - 1), x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u;
  return { x, y, px: x, py: y };
});
function relax(s, nodes, len, pinEnd, gx, gy, dt) {
  for (let i = 1; i < NODES - (pinEnd ? 1 : 0); i++) {
    const p = nodes[i], vx = (p.x - p.px) * .955, vy = (p.y - p.py) * .955;
    p.px = p.x; p.py = p.y; p.x += vx + gx * dt * dt; p.y += vy + gy * dt * dt;
  }
  const d0 = len / (NODES - 1);
  for (let it = 0; it < 14; it++) {
    for (let i = 1; i < NODES; i++) {
      const a = nodes[i - 1], b = nodes[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d <= d0 || !d) continue;
      const wa = i === 1 ? 0 : 1, wb = pinEnd && i === NODES - 1 ? 0 : 1;
      if (!(wa + wb)) continue;
      const f = (d - d0) / d / (wa + wb);
      a.x += dx * f * wa; a.y += dy * f * wa; b.x -= dx * f * wb; b.y -= dy * f * wb;
    }
    if (it % 5 === 4) for (let i = 1; i < NODES - (pinEnd ? 1 : 0); i++) pushOut(s, nodes[i]);
  }
}

class RopeFx {
  constructor() { this.nodes = null; this.key = ''; this.twang = 0; this.phase = 0; this.loose = null; }
  cut(ev, x, y) {
    const from = ev.piv[ev.piv.length - 1];
    this.loose = { fixed: ev.piv, len: ev.free, nodes: straight(from, { x: from.x + (x - from.x) * .9, y: from.y + (y - from.y) * .9 }) };
    this.nodes = null;
  }
  update(s, dt) {
    const gx = Math.sin(s.ang) * SIM.GRAV, gy = Math.cos(s.ang) * SIM.GRAV;
    this.twang *= Math.exp(-dt * 8); this.phase += dt * 62;
    if (!s.tied) { if (this.loose) relax(s, this.loose.nodes, this.loose.len, false, gx, gy, dt); return; }
    this.loose = null;
    const P = s.piv[s.piv.length - 1], free = SIM.freeLen(s), d = Math.hypot(s.x - P.x, s.y - P.y);
    const key = P.x + ',' + P.y;
    if (!this.nodes || key !== this.key || free - d < 2) {
      this.nodes = straight(P, s); this.key = key; this.taut = true; return;
    }
    this.taut = false;
    const a = this.nodes[0], b = this.nodes[NODES - 1];
    a.x = P.x; a.y = P.y; b.x = s.x; b.y = s.y;
    relax(s, this.nodes, free, true, gx, gy, dt);
  }
  // puntos que hay que dibujar; (x,y) = posición interpolada de la baba
  points(s, x, y) {
    if (!s.tied) return this.loose ? this.loose.fixed.concat(this.loose.nodes.slice(1)) : null;
    const P = s.piv[s.piv.length - 1], end = { x, y };
    if (!this.nodes || this.taut) {
      if (this.twang < .4) return s.piv.concat(end);
      const l = Math.hypot(x - P.x, y - P.y) || 1, nx = -(y - P.y) / l, ny = (x - P.x) / l;
      const mid = Array.from({ length: 11 }, (_, i) => {
        const u = (i + 1) / 12, w = Math.sin(u * Math.PI) * Math.sin(this.phase) * this.twang;
        return { x: P.x + (x - P.x) * u + nx * w, y: P.y + (y - P.y) * u + ny * w };
      });
      return s.piv.concat(mid, end);
    }
    return s.piv.concat(this.nodes.slice(1, -1), end);
  }
}

function drawRope(g, pts, offset) {
  if (!pts || pts.length < 2) return;
  const path = () => {
    g.beginPath(); g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  };
  g.lineCap = 'round'; g.lineJoin = 'round';
  path(); ink(g, '#2e1705', 6);
  path(); ink(g, '#d29a52', 3.8);
  g.setLineDash([2.4, 4.2]); g.lineDashOffset = offset; path(); ink(g, '#ffe6b0', 2.2);
  g.lineDashOffset = offset + 3.3; path(); ink(g, 'rgba(120,70,20,.55)', 1.3); g.setLineDash([]);
  g.lineCap = 'butt';
}
// poleas donde la cuerda dobla
function drawPulley(g, x, y) {
  circ(g, x, y, 4.6, rad(g, x - 1.4, y - 1.4, .5, 5.5, '#fff2bc', '#e0a23a', '#80500e')); ink(g, '#231402', 1.5);
  circ(g, x, y, 1.4, '#4a2c04');
}

/* ============================================================
   OBJETOS
   ============================================================ */
const mountSide = (s, o) => {
  const x = o.cx, y = o.cy, w = MUNDOS.wallAt;
  return w(s, x, y - 1) ? 'u' : w(s, x - 1, y) ? 'l' : w(s, x + 1, y) ? 'r' : w(s, x, y + 1) ? 'd' : null;
};
const TURN = { u: 0, r: Math.PI / 2, d: Math.PI, l: -Math.PI / 2 };

function drawWinch(g, s, o, spin) {
  g.save(); g.translate(o.x, o.y);
  const side = mountSide(s, o);
  if (side) {
    g.save(); g.rotate(TURN[side]);
    poly(g, [-12.5, -20, -5.5, -20, 2.5, 0, -3.2, 0], '#6e5b96'); ink(g, '#171030', 1.5);
    poly(g, [5.5, -20, 12.5, -20, 3.2, 0, -2.5, 0], '#8c77b8'); ink(g, '#171030', 1.5);
    box(g, -16, -22, 32, 7, 2.5, lin(g, 0, -22, 0, -15, '#ffe9a6', '#b0741c')); ink(g, '#171030', 1.5);
    circ(g, -11.4, -18.5, 1.6, '#5b3708'); circ(g, 11.4, -18.5, 1.6, '#5b3708');
    g.restore();
  }
  g.rotate(spin);
  circ(g, 0, 0, 12.6, rad(g, -4, -4, 1, 16, '#fff0b4', '#e5a53a', '#7a4a0e')); ink(g, '#23150a', 2);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; circ(g, 10.4 * Math.cos(a), 10.4 * Math.sin(a), 1.15, '#6d430c'); }
  circ(g, 0, 0, 8.2, '#b98a48'); ink(g, '#3a2208', 1.2);
  for (const r of [6.6, 4.8]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); ink(g, 'rgba(84,52,18,.75)', .8); }
  g.setLineDash([2.2, 2.6]); g.beginPath(); g.arc(0, 0, 5.7, 0, TAU); ink(g, '#f0cf8c', 1.5); g.setLineDash([]);
  circ(g, 0, 0, 3.7, rad(g, -1, -1, .5, 4.5, '#fff6d0', '#d9962f')); ink(g, '#23150a', 1.2);
  seg(g, -2, 0, 2, 0, '#6d430c', 1.3);
  g.restore();
}

function drawRing(g, s, o, t, invite) {
  g.save(); g.translate(o.x, o.y);
  if (invite) {
    glow(g, 0, 0, 36, '255,200,90', .7);
    const p = (t * 1.1) % 1; g.beginPath(); g.arc(0, 0, 11 + p * 19, 0, TAU); ink(g, `rgba(255,218,130,${1 - p})`, 2.8);
  }
  const side = mountSide(s, o);
  if (side) {
    g.save(); g.rotate(TURN[side]);
    box(g, -3.2, -20, 6.4, 13, 2, '#8c77b8'); ink(g, '#171030', 1.5);
    box(g, -11, -22, 22, 6, 2, lin(g, 0, -22, 0, -16, '#ffe9a6', '#b0741c')); ink(g, '#171030', 1.5);
    g.restore();
  }
  g.beginPath(); g.arc(0, 0, 9, 0, TAU); ink(g, '#23150a', 7);
  g.beginPath(); g.arc(0, 0, 9, 0, TAU); ink(g, '#f5ba48', 4);
  g.beginPath(); g.arc(0, 0, 9, 3.4, 5.1); ink(g, '#fff3c6', 1.8);
  g.restore();
}

/* ---------- cofre (origen en su centro; el suelo está en y=+13) ---------- */
function drawChest(g, ready, open, t) {
  if (ready) {
    glow(g, 0, -3, 46 + 5 * Math.sin(t * 4), '255,198,70', .68);
    g.save(); g.translate(0, -3); g.rotate(t * .6);
    for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); poly(g, [-2.8, -42, 0, -8, 2.8, -42], 'rgba(255,224,140,.22)'); }
    g.restore();
  }
  const up = open >= .3;
  if (up) {
    const top = -6 - 13 * open;
    g.beginPath(); g.moveTo(-15.5, -2); g.lineTo(-17, top + 6); g.quadraticCurveTo(-15.5, top, -7, top); g.lineTo(7, top); g.quadraticCurveTo(15.5, top, 17, top + 6); g.lineTo(15.5, -2); g.closePath();
    g.fillStyle = lin(g, 0, top, 0, -2, '#f0b36a', '#8a4b22'); g.fill(); ink(g, '#2a1406', 1.9);
    g.beginPath(); g.moveTo(-12.6, -2); g.lineTo(-13.6, top + 7); g.quadraticCurveTo(-12.5, top + 3, -6, top + 3); g.lineTo(6, top + 3); g.quadraticCurveTo(12.5, top + 3, 13.6, top + 7); g.lineTo(12.6, -2); g.closePath();
    g.fillStyle = lin(g, 0, top, 0, -2, '#a93a66', '#4a1230'); g.fill(); ink(g, '#3a1a0a', 1);
    for (const x of [-7, 0, 7]) seg(g, x, top + 5, x, -4, 'rgba(255,170,200,.18)', 1.6);
    for (const x of [-15, 15]) circ(g, x, top + 7, 1.3, '#ffe9a0');
  }
  box(g, -16, -2, 32, 15, [1, 1, 4, 4], lin(g, 0, -2, 0, 13, '#c0763a', '#6f3b1b')); ink(g, '#2a1406', 1.9);
  seg(g, -5.5, -1, -5.5, 12, 'rgba(48,20,4,.65)', 1.2); seg(g, 5.5, -1, 5.5, 12, 'rgba(48,20,4,.65)', 1.2);
  if (open > 0) {
    glow(g, 0, -8, 40 * open, '255,224,110', .7);
    box(g, -15, -5, 30, 5, 2, '#33180a');
    for (let i = 0; i < 12; i++) {
      const x = -12.4 + i * 2.26, y = -2.8 - Math.sin(i * 1.9) * 1.6 - (i > 2 && i < 9 ? 2.6 : 0) * open;
      circ(g, x, y, 3.2, '#ffc93e'); ink(g, '#8a5a0e', .9); circ(g, x - .9, y - .9, 1, '#fff4c2');
    }
  }
  if (!up) {
    g.save(); g.translate(0, -2 - open * 12);
    g.beginPath(); g.moveTo(-16, 0); g.lineTo(-16, -5); g.quadraticCurveTo(-15, -12.5, -6, -12.5); g.lineTo(6, -12.5); g.quadraticCurveTo(15, -12.5, 16, -5); g.lineTo(16, 0); g.closePath();
    g.fillStyle = lin(g, 0, -12, 0, 0, '#e09c58', '#94531f'); g.fill(); ink(g, '#2a1406', 1.9);
    seg(g, -7, -8.5, 7, -8.5, 'rgba(48,20,4,.45)', 1);
    for (const x of [-12, 8.4]) { box(g, x, -11.6, 3.6, 11.6, 1, lin(g, x, 0, x + 3.6, 0, '#ffeaa0', '#d4941f')); ink(g, '#5b3708', .8); }
    g.restore();
  }
  for (const x of [-12, 8.4]) {
    box(g, x, -2, 3.6, 15, 1, lin(g, x, 0, x + 3.6, 0, '#ffeaa0', '#d4941f')); ink(g, '#5b3708', .8);
    circ(g, x + 1.8, 10, 1, '#6b440a'); circ(g, x + 1.8, 2, 1, '#6b440a');
  }
  box(g, -16.5, -3.6, 33, 3.6, 1, lin(g, 0, -3.6, 0, 0, '#fff0ac', '#c4861a')); ink(g, '#5b3708', .9);
  if (open <= 0) {
    if (ready) {
      box(g, -4.6, -4.4, 9.2, 9.6, 2, '#ffe57e'); ink(g, '#5b3708', 1.2);
      circ(g, 0, -.8, 1.8, '#4a2a06'); poly(g, [-.9, 0, .9, 0, 1.6, 3.4, -1.6, 3.4], '#4a2a06');
    } else {
      g.beginPath(); g.arc(0, -2.6, 4.2, Math.PI, 0); ink(g, '#1d1838', 3.8); g.beginPath(); g.arc(0, -2.6, 4.2, Math.PI, 0); ink(g, '#cfd5f0', 2);
      box(g, -6.2, -2.6, 12.4, 10.4, 2.5, lin(g, -6, 0, 6, 0, '#e0e5fa', '#7a80a8')); ink(g, '#1d1838', 1.5);
      circ(g, 0, 1.8, 1.8, '#262040'); poly(g, [-.8, 2.4, .8, 2.4, 1.4, 5.6, -1.4, 5.6], '#262040');
    }
  }
}

/* ---------- gemas talladas ---------- */
const GEMS = [
  { hi: '#ecfeff', mid: '#62e6f4', low: '#1a8fc0', edge: '#0a3458', glow: '90,230,255', pts: [-6, -10, 6, -10, 12, -2.5, 0, 12, -12, -2.5], cy: -2 },
  { hi: '#ffd9e2', mid: '#ff4d72', low: '#b91846', edge: '#4e061c', glow: '255,75,115', pts: [0, -12, 10.6, -6, 10.6, 6, 0, 12, -10.6, 6, -10.6, -6], cy: 0 },
  { hi: '#dcffe9', mid: '#3ee28c', low: '#108c52', edge: '#033d26', glow: '60,240,140', pts: [-5, -11.5, 5, -11.5, 9.8, -6.5, 9.8, 6.5, 5, 11.5, -5, 11.5, -9.8, 6.5, -9.8, -6.5], cy: 0 },
  { hi: '#ecdfff', mid: '#ac7aff', low: '#6230c8', edge: '#240f5a', glow: '175,125,255', pts: [0, -13.5, 8.6, -5, 8.6, 6, 0, 12.5, -8.6, 6, -8.6, -5], cy: 0 },
  { hi: '#fff5c8', mid: '#ffc23a', low: '#d4700a', edge: '#562802', glow: '255,188,60', pts: [0, -13, 6, -5, 10.4, 3, 7, 10, 0, 12.6, -7, 10, -10.4, 3, -6, -5], cy: 2 },
];
function drawGem(g, kind, x, y, s, t) {
  const c = GEMS[kind % 5], p = c.pts, n = p.length / 2, k = .5;
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round';
  poly(g, p); ink(g, c.edge, 4.2);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = p[2 * i], ay = p[2 * i + 1], bx = p[2 * j], by = p[2 * j + 1];
    const mx = (ax + bx) / 2, my = (ay + by) / 2 - c.cy, lit = (-mx * .55 - my * .83) / (Math.hypot(mx, my) || 1);
    poly(g, [ax, ay, bx, by, bx * k, (by - c.cy) * k + c.cy, ax * k, (ay - c.cy) * k + c.cy], lit > .45 ? c.hi : lit > -.3 ? c.mid : c.low);
    ink(g, 'rgba(255,255,255,.4)', .7);
  }
  const inner = []; for (let i = 0; i < n; i++) inner.push(p[2 * i] * k, (p[2 * i + 1] - c.cy) * k + c.cy);
  poly(g, inner, lin(g, -5, -6, 6, 7, c.hi, c.mid, c.mid, c.low));
  poly(g, [-4.2, c.cy - 3.6, -1.4, c.cy - 4.6, -4, c.cy + .6], 'rgba(255,255,255,.85)');
  const tw = Math.sin(t * 2.3 + kind * 1.9 + x * .07);
  if (tw > .8) sparkle(g, 6, -7, (tw - .8) * 40, '#fff');
  g.lineJoin = 'miter'; g.restore();
}

function drawFruit(g, x, y, t, ang) {
  const bob = Math.sin(t * 3 + x * .1) * 1.8;
  g.save(); g.translate(x, y); g.rotate(-ang); g.translate(0, bob);
  glow(g, 0, 0, 24, '255,170,90', .55);
  circ(g, 0, 1, 10.5, rad(g, -3.5, -2.5, 1, 14, '#fff0b0', '#ffaa3c', '#e0522c')); ink(g, '#4a1606', 2);
  g.beginPath(); g.moveTo(0, -8.5); g.quadraticCurveTo(-2.4, -1, 0, 6); ink(g, 'rgba(150,40,10,.5)', 1.3);
  seg(g, 0, -9, 1.5, -13.5, '#4a2a0c', 2.4);
  g.beginPath(); g.moveTo(1, -10.5); g.quadraticCurveTo(7, -17, 13, -11.5); g.quadraticCurveTo(7, -6.5, 1, -10.5); g.fillStyle = '#6fd25a'; g.fill(); ink(g, '#14401a', 1.4);
  oval(g, -4.4, -3.2, 3.2, 2, -.7, 'rgba(255,255,255,.85)');
  g.restore();
}

function drawMoth(g, x, y, t, dir, ang) {
  g.save(); g.translate(x, y); g.rotate(-ang);
  glow(g, 0, 0, 32, '205,90,255', .36);
  g.translate(0, Math.sin(t * 7 + x * .05) * 1.4);
  const flap = .38 + .62 * Math.abs(Math.sin(t * 14 + x * .02));
  for (const side of [-1, 1]) {
    g.save(); g.scale(side * flap, 1);
    g.beginPath(); g.moveTo(2, -3); g.bezierCurveTo(6, -16, 20, -18, 20, -8.5); g.bezierCurveTo(20, -1, 10, 2.5, 2, 1); g.closePath();
    g.fillStyle = lin(g, 2, 0, 20, -12, '#4e2278', '#c052da', '#ffb25b'); g.fill(); ink(g, '#210c34', 1.5);
    seg(g, 3, -2, 15, -12, 'rgba(40,10,60,.5)', .8); seg(g, 3, -1, 17, -5, 'rgba(40,10,60,.5)', .8);
    circ(g, 13, -9, 3.8, '#210c34'); circ(g, 13, -9, 2.5, '#ffd45e'); circ(g, 12.6, -9.4, 1.1, '#210c34');
    g.beginPath(); g.moveTo(2, 1); g.bezierCurveTo(13, .5, 16, 11, 10, 12.6); g.bezierCurveTo(4.5, 13, 2, 8, 1, 4); g.closePath();
    g.fillStyle = lin(g, 2, 2, 14, 12, '#40196a', '#a548c8'); g.fill(); ink(g, '#210c34', 1.5);
    circ(g, 9, 7.6, 2, '#ffb25b');
    g.restore();
  }
  oval(g, 0, 4, 4.4, 8.4, 0, '#6c3880'); ink(g, '#210c34', 1.4);
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-3.8, 4 + i * 2.8); g.quadraticCurveTo(0, 5.8 + i * 2.8, 3.8, 4 + i * 2.8); ink(g, '#ffb25b', 1.1); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; circ(g, Math.cos(a) * 4.4, -3.5 + Math.sin(a) * 4.4, 2, '#4e2462'); }
  circ(g, 0, -3.5, 5.6, '#552868'); ink(g, '#210c34', 1.1);
  for (const sx of [-2.5, 2.5]) { glow(g, sx, -4, 6, '255,70,90', 1); circ(g, sx, -4, 1.9, '#ff6472'); circ(g, sx - .5 + dir * .4, -4.5, .7, '#fff'); }
  for (const sx of [-1, 1]) {
    g.beginPath(); g.moveTo(sx * 2, -8); g.quadraticCurveTo(sx * 3.5, -16, sx * 9.5, -15.5); ink(g, '#c78ad8', 1.2);
    circ(g, sx * 9.5, -15.5, 1.7, '#ffc46e');
  }
  g.restore();
}

/* ---------- roca ---------- */
const ROCK = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU, r = 16.6 * (.92 + hash(i, 5) * .15); return [Math.cos(a) * r, Math.sin(a) * r]; });
const ROCK_COL = { templo: ['#d8d2b0', '#948d72', '#4f4a3a'], mina: ['#c3b4e4', '#77649f', '#3b2c5c'], torre: ['#d9cfc2', '#948678', '#4d423a'], palacio: ['#cfd2ee', '#8489b4', '#434766'], cripta: ['#e6d3a4', '#a78a58', '#5a4524'] };
function drawRock(g, b, ang, theme) {
  const [hi, mid, lo] = ROCK_COL[theme];
  g.save(); g.translate(b.x, b.y);
  const lx = -Math.cos(ang) * .55 - Math.sin(ang) * .83, ly = Math.sin(ang) * .55 - Math.cos(ang) * .83;
  g.save(); g.rotate(b.rot);
  poly(g, ROCK.flat());
  g.restore();
  g.fillStyle = lin(g, lx * 17, ly * 17, -lx * 17, -ly * 17, hi, mid, lo); g.fill(); ink(g, '#1b1426', 2.6);
  g.rotate(b.rot);
  poly(g, [...ROCK[1], ...ROCK[2], ...ROCK[3], 2, 3], 'rgba(0,0,0,.14)');
  poly(g, [...ROCK[6], ...ROCK[7], ...ROCK[8], -2, -3], 'rgba(255,255,255,.16)');
  g.beginPath(); g.moveTo(...ROCK[4]); g.lineTo(-3, 4); g.lineTo(1, -2); g.lineTo(8, -4); ink(g, 'rgba(30,20,40,.55)', 1.4);
  g.beginPath(); g.moveTo(1, -2); g.lineTo(-2, -9); ink(g, 'rgba(30,20,40,.4)', 1.1);
  for (let i = 0; i < 7; i++) circ(g, (hash(i, 9) - .5) * 20, (hash(i, 12) - .5) * 20, .7 + hash(i, 15), 'rgba(20,10,30,.28)');
  if (theme === 'templo') for (let i = 0; i < 7; i++) circ(g, -9 + hash(i, 3) * 13, -12 + hash(i, 4) * 6, 1.8 + hash(i, 7) * 2.4, i % 2 ? '#6da83d' : '#93cc50');
  g.restore();
}

/* ---------- bomba ---------- */
function drawBomb(g, b, ang, t) {
  const lit = b.fuse !== null, k = lit ? 1 - b.fuse / SIM.FUSE : 0;
  const flash = lit && Math.sin(t * (10 + k * 30)) > 0;
  const swell = lit && b.fuse < .5 ? 1 + (1 - b.fuse / .5) * .18 : 1;
  g.save(); g.translate(b.x, b.y); g.scale(swell, swell);
  if (lit) glow(g, 0, 0, 34, '255,90,40', .35 + k * .5);
  const lx = -Math.cos(ang) * 5 - Math.sin(ang) * 6, ly = Math.sin(ang) * 5 - Math.cos(ang) * 6;
  circ(g, 0, 0, 13, rad(g, lx, ly, 1, 19, flash ? '#ffd0c0' : '#8f93b8', flash ? '#e0442e' : '#34344e', flash ? '#70120c' : '#0e0c1c')); ink(g, '#06040e', 2.4);
  g.save(); g.rotate(-ang);
  oval(g, -5, -6, 4, 2.3, -.7, 'rgba(255,255,255,.75)'); g.restore();
  g.rotate(b.rot);
  // calavera pintada
  oval(g, 0, 1, 5.2, 4.6, 0, '#e9ecfa'); box(g, -2.8, 4, 5.6, 3.6, 1.2, '#e9ecfa');
  circ(g, -2.2, .8, 1.5, '#1a1830'); circ(g, 2.2, .8, 1.5, '#1a1830'); seg(g, -1, 5.2, -1, 7.4, '#1a1830', .8); seg(g, 1, 5.2, 1, 7.4, '#1a1830', .8);
  box(g, -4.6, -16.4, 9.2, 5.4, 1.6, lin(g, -5, 0, 5, 0, '#ffe9a0', '#c8902f', '#7a5214')); ink(g, '#1e1204', 1.5);
  g.beginPath(); g.moveTo(0, -16); g.quadraticCurveTo(1, -22, 6.5 - k * 3, -22 + k * 5); ink(g, '#23160a', 3); ink(g, '#e8d3a4', 1.5);
  if (lit) {
    const fx = 6.5 - k * 3, fy = -22 + k * 5;
    glow(g, fx, fy, 13, '255,210,90', 1);
    for (let i = 0; i < 4; i++) sparkle(g, fx + (hash(i, t * 40 | 0) - .5) * 8, fy + (hash(i + 9, t * 40 | 0) - .5) * 8, 3 + hash(i, t * 60 | 0) * 3, i % 2 ? '#fff7c0' : '#ffb030');
    circ(g, fx, fy, 2.2, '#fff');
  }
  g.restore();
}

/* ---------- erizo de moco ---------- */
function drawUrchin(g, b, t, ang, target) {
  g.save(); g.translate(b.x, b.y);
  glow(g, 0, 0, 27, '150,255,90', .26);
  g.save(); g.rotate(b.rot);
  for (let i = 0; i < 11; i++) {
    g.rotate(TAU / 11);
    const l = 17.5 + Math.sin(t * 7 + i * 2.1) * 1.2;
    poly(g, [-3.6, -9, 0, -l, 3.6, -9], lin(g, 0, -9, 0, -l, '#5fbf3d', '#e8ff9c')); ink(g, '#10300a', 1.6);
  }
  g.restore();
  circ(g, 0, 0, 12, rad(g, -4, -5, 1, 17, '#d8ff8f', '#69c63c', '#1f6a28')); ink(g, '#10300a', 2.2);
  g.rotate(-ang);
  oval(g, -4.5, -6.5, 3.4, 1.8, -.6, 'rgba(255,255,255,.75)');
  // ojos que te siguen (en coordenadas de la pantalla)
  const dx = target.x - b.x, dy = target.y - b.y, d = Math.hypot(dx, dy) || 1;
  const sx = (dx * Math.cos(ang) - dy * Math.sin(ang)) / d, sy = (dx * Math.sin(ang) + dy * Math.cos(ang)) / d;
  for (const s of [-1, 1]) {
    oval(g, s * 4.4, -1.4, 3.5, 3.7, 0, '#fff'); ink(g, '#10300a', 1.1);
    circ(g, s * 4.4 + sx * 1.3, -1.4 + sy * 1.3, 1.7, '#14210c'); circ(g, s * 4.4 + sx * 1.3 - .5, -1.9 + sy * 1.3, .55, '#fff');
    seg(g, s * 1, -4.6, s * 8.2, -6.8, '#10300a', 2.2);
  }
  g.beginPath(); g.moveTo(-5, 5.6); g.quadraticCurveTo(0, 3.6, 5, 5.6); g.quadraticCurveTo(0, 8, -5, 5.6); g.fillStyle = '#143a0c'; g.fill();
  poly(g, [-3, 4.9, -1.6, 7, -.6, 4.6], '#fff'); poly(g, [3, 4.9, 1.6, 7, .6, 4.6], '#fff');
  g.restore();
}

/* ---------- sierra ---------- */
function drawTrack(g, m) {
  const a = m.axis === 'H' ? [m.x0 + m.mid - m.amp, m.y0, m.x0 + m.mid + m.amp, m.y0] : [m.x0, m.y0 + m.mid - m.amp, m.x0, m.y0 + m.mid + m.amp];
  g.lineCap = 'round';
  seg(g, ...a, 'rgba(8,4,16,.6)', 9); seg(g, ...a, '#6b6f8c', 5); seg(g, ...a, '#20223a', 1.6);
  for (const [x, y] of [[a[0], a[1]], [a[2], a[3]]]) { circ(g, x, y, 5, '#8a8fb0'); ink(g, '#14121f', 1.6); }
  g.lineCap = 'butt';
}
function drawSaw(g, x, y, t) {
  glow(g, x, y, 30, '255,80,90', .25);
  g.save(); g.translate(x, y); g.rotate(t * 13);
  g.beginPath();
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU;
    g.lineTo(Math.cos(a) * 17.2, Math.sin(a) * 17.2);
    g.lineTo(Math.cos(a + .34) * 12.6, Math.sin(a + .34) * 12.6);
  }
  g.closePath(); g.fillStyle = rad(g, 0, 0, 2, 17, '#f4f6ff', '#aeb4cc', '#e9ecfa', '#767c98'); g.fill(); ink(g, '#171426', 1.7);
  for (const r of [9.6, 7]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); ink(g, 'rgba(40,40,70,.35)', 1); }
  for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); oval(g, 0, -7.6, 1.7, 2.6, 0, '#4a4e6a'); }
  g.restore();
  circ(g, x, y, 4.6, rad(g, x - 1, y - 1, .5, 5, '#ffc0c6', '#ff4f6d', '#8d1630')); ink(g, '#2a0610', 1.4);
  for (let i = 0; i < 3; i++) { const a = -t * 9 + i * 2.1; g.beginPath(); g.arc(x, y, 14.5, a, a + .5); ink(g, 'rgba(255,255,255,.55)', 1.3); }
}

/* ---------- ventilador y chorro ---------- */
function drawFan(g, f, t, th) {
  const X = f.cx * T, Y = f.cy * T;
  box(g, X + 1, Y + 1, T - 2, T - 2, 6, lin(g, X, Y, X + T, Y + T, '#a9b0cc', '#5d6284', '#33364e')); ink(g, th.ink, 2);
  g.save(); g.translate(f.x, f.y); g.rotate(Math.atan2(f.dy, f.dx));
  oval(g, 2, 0, 15, 15.5, 0, '#171828'); ink(g, '#8fe9ff', 1.6);
  g.save(); g.scale(.62, 1); g.rotate(t * 16);
  for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(12, -12, 14, -2); g.quadraticCurveTo(9, 3, 0, 0); g.fillStyle = '#c9f4ff'; g.fill(); ink(g, '#2a5a78', 1); }
  g.restore();
  circ(g, 2, 0, 3.6, '#ffc44d'); ink(g, '#3a2206', 1.2);
  for (const y of [-9, 0, 9]) seg(g, 11, y, 17, y, '#c9cee6', 2.2);
  seg(g, 17, -13, 17, 13, '#c9cee6', 2.6);
  g.restore();
}
function drawWind(g, f, t) {
  if (!f.len) return;
  const len = f.len * T;
  g.save(); g.translate(f.x, f.y); g.rotate(Math.atan2(f.dy, f.dx)); g.translate(T / 2, 0);
  g.fillStyle = lin(g, 0, 0, len, 0, 'rgba(160,230,255,.14)', 'rgba(160,230,255,0)'); g.fillRect(0, -17, len, 34);
  g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const p = (t * (1.1 + hash(i, 2) * .7) + hash(i, 1)) % 1, x = p * len, y = -15 + hash(i, 3) * 30 + Math.sin(x * .07 + i) * 2.2;
    const a = Math.sin(p * Math.PI) * .75;
    seg(g, x, y, Math.min(len, x + 10 + hash(i, 4) * 14), y, `rgba(220,248,255,${a})`, 1.5);
  }
  g.lineCap = 'butt';
  g.restore();
}

/* ---------- resorte de gelatina ---------- */
function drawPad(g, cx, cy, hit, t, th) {
  const X = cx * T, Y = cy * T;
  const k = hit ? Math.sin(hit.t * 34) * Math.exp(-hit.t * 7) : 0;
  const nx = hit ? hit.nx : 0, ny = hit ? hit.ny : -1;
  g.save(); g.translate(X + 20, Y + 20);
  const sx = 1 + (nx ? -Math.abs(k) * .22 : k * .18), sy = 1 + (ny ? -Math.abs(k) * .22 : k * .18);
  g.translate(-nx * k * 4, -ny * k * 4); g.scale(sx, sy);
  box(g, -19.5, -19.5, 39, 39, 12, lin(g, -20, -20, 20, 20, '#c9fff2', '#46d8c0', '#12806f')); ink(g, '#06352f', 2.4);
  box(g, -13.5, -13.5, 27, 27, 9, 'rgba(255,255,255,.14)'); ink(g, 'rgba(220,255,246,.55)', 1.2);
  oval(g, -8, -11, 7, 3.4, -.55, 'rgba(255,255,255,.85)'); circ(g, -14, -3, 1.7, 'rgba(255,255,255,.8)');
  for (const [bx, by, r, sp] of [[6, 7, 3, 1.3], [-7, 9, 1.8, 2.1], [9, -5, 1.4, 1.7]]) { g.beginPath(); g.arc(bx, by + Math.sin(t * sp + bx) * 1.8, r, 0, TAU); ink(g, 'rgba(255,255,255,.6)', 1); }
  g.restore();
}

/* ---------- escupidor ---------- */
function drawSpitter(g, p, t, s, th) {
  const wait = SIM.SPIT_PERIOD - ((s.t + p.phase) % SIM.SPIT_PERIOD);   // segundos para el siguiente
  const charge = wait < .7 ? 1 - wait / .7 : 0, after = SIM.SPIT_PERIOD - wait < .25 ? 1 - (SIM.SPIT_PERIOD - wait) / .25 : 0;
  const X = p.cx * T, Y = p.cy * T;
  box(g, X + 1.5, Y + 1.5, T - 3, T - 3, 7, lin(g, X, Y, X + T, Y + T, '#7d6a9a', '#4a3a68', '#2a1e44')); ink(g, th.ink, 2);
  g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.dy, p.dx));
  const sw = 1 + charge * .16 - after * .1;
  g.scale(sw, sw);
  for (let i = 0; i < 7; i++) {
    const a = -1.75 + i * .583;
    g.save(); g.rotate(a); oval(g, 14, 0, 8, 4.6, 0, i % 2 ? '#9b4fd0' : '#b867e8'); ink(g, '#22083a', 1.4); g.restore();
  }
  circ(g, 8, 0, 13, rad(g, 4, -5, 1, 17, '#b7f56a', '#57a836', '#235c22')); ink(g, '#10300a', 2);
  const open = 3 + charge * 5.5 + after * 4;
  oval(g, 13.5, 0, open * .75, open, 0, '#2a0b33'); ink(g, '#10300a', 1.5);
  for (const sy of [-1, 1]) poly(g, [13, sy * open, 18, sy * (open - 3.6), 15.5, sy * (open - .5)], '#fff');
  if (charge > .2) { glow(g, 14, 0, 14, '170,255,90', charge); circ(g, 13.5, 0, charge * 3.6, '#d8ff7a'); }
  g.restore();
}
function drawBall(g, q, t) {
  const v = Math.hypot(q.vx, q.vy) || 1, a = Math.atan2(q.vy, q.vx), k = 1 + Math.min(.5, v / 700);
  glow(g, q.x, q.y, 18, '170,255,80', .5);
  for (let i = 3; i > 0; i--) circ(g, q.x - q.vx / v * i * 6, q.y - q.vy / v * i * 6, q.r - i * 1.5, `rgba(130,215,60,${.5 - i * .13})`);
  oval(g, q.x, q.y, q.r * k, q.r / k, a, rad(g, q.x - 2, q.y - 2, 1, 10, '#f0ffc0', '#8ada3a', '#2f7a20')); ink(g, '#123808', 1.8);
  circ(g, q.x - 2, q.y - 2.4, 1.7, 'rgba(255,255,255,.85)');
}

/* ---------- botones y rejas ---------- */
const DOOR = { red: { hi: '#ffb98a', mid: '#f0503c', low: '#8e1426', glow: '255,110,70' }, blue: { hi: '#bfe8ff', mid: '#3a8dff', low: '#15338c', glow: '80,170,255' } };
function drawButton(g, b, s, t) {
  const c = DOOR[b.color], down = b.pressed ? clamp((s.t - b.t) * 9, 0, 1) : 0;
  g.save(); g.translate(b.x, b.y); g.rotate({ d: 0, l: Math.PI / 2, u: Math.PI, r: -Math.PI / 2 }[b.side]);
  glow(g, 0, -1, 27, b.pressed ? '110,255,150' : c.glow, b.pressed ? .45 : .42 + .18 * Math.sin(t * 5));
  const h = 11 - down * 7.5;
  g.beginPath(); g.ellipse(0, 3.5, b.heavy ? 12.5 : 10.5, h, 0, Math.PI, 0); g.closePath();
  g.fillStyle = b.pressed ? lin(g, 0, 0, 0, 4, '#b4ffc4', '#2aa85c') : lin(g, 0, -8, 0, 4, c.hi, c.mid, c.low); g.fill(); ink(g, '#23102a', 1.7);
  if (!b.pressed) oval(g, -4, -3.6, 3.4, 1.9, -.5, 'rgba(255,255,255,.75)');
  if (b.heavy && !b.pressed) { poly(g, [-4, 0, -2.6, -4.4, 1.6, -5, 4.4, -2, 3.2, 1, -2, 1.4], '#d9d4c8'); ink(g, '#23102a', 1.1); }
  box(g, b.heavy ? -15.5 : -13.5, 3, b.heavy ? 31 : 27, 5, 2, lin(g, 0, 3, 0, 8, b.heavy ? '#c9cde6' : '#ffe08a', b.heavy ? '#4c5076' : '#96601a')); ink(g, '#23102a', 1.5);
  g.restore();
}
// casillas de reja contiguas del mismo color
function gateGroups(s) {
  const left = s.gates.slice(), out = [];
  while (left.length) {
    const group = [left.pop()];
    for (let i = 0; i < group.length; i++) for (let j = left.length - 1; j >= 0; j--)
      if (left[j].color === group[i].color && Math.abs(left[j].cx - group[i].cx) + Math.abs(left[j].cy - group[i].cy) === 1) group.push(left.splice(j, 1)[0]);
    const xs = group.map(c => c.cx), ys = group.map(c => c.cy);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1;
    const horiz = w > 1 ? true : h > 1 ? false : MUNDOS.wallAt(s, x0 - 1, y0) && MUNDOS.wallAt(s, x0 + 1, y0);
    out.push({ x: x0 * T, y: y0 * T, w: w * T, h: h * T, horiz, color: group[0].color, cells: group });
  }
  return out;
}
function drawGate(g, s, gate) {
  const c = DOOR[gate.color], open = s.open[gate.color];
  let p = open ? clamp((s.t - s.openT[gate.color]) / .8, 0, 1) : 0; p = p * p * (3 - 2 * p);
  const { x, y, w, h, horiz } = gate;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.translate(x + w / 2, y + h / 2);
  if (horiz) g.translate(-p * (w - 3), 0); else g.translate(0, -p * (h - 3));
  g.fillStyle = 'rgba(8,5,26,.45)'; g.fillRect(-w / 2, -h / 2, w, h);
  const n = Math.max(3, Math.round(w / 13)), step = w / n;
  for (let i = 0; i < n; i++) {
    const bx = -w / 2 + step * (i + .5);
    box(g, bx - 3.2, -h / 2 - 2, 6.4, h - 7, 1.5, lin(g, bx - 3.2, 0, bx + 3.2, 0, '#e4e8fa', '#7b80a8', '#353858')); ink(g, '#110c2a', 1.5);
    poly(g, [bx - 4.6, h / 2 - 10, bx, h / 2 + .5, bx + 4.6, h / 2 - 10], lin(g, bx - 4.6, 0, bx + 4.6, 0, '#eef0fd', '#7d82a6')); ink(g, '#110c2a', 1.4);
  }
  for (const yy of [-h / 2 + 6, h / 2 - 17]) {
    box(g, -w / 2 - 1, yy, w + 2, 7, 1.5, lin(g, 0, yy, 0, yy + 7, c.hi, c.mid, c.low)); ink(g, '#110c2a', 1.5);
    for (let i = 0; i < n; i++) circ(g, -w / 2 + step * (i + .5), yy + 3.5, 1.6, '#fff2c0');
  }
  g.restore();
  if (p < 1) {
    const cx = x + w / 2, cy = y + h / 2 - 2;
    g.globalAlpha = 1 - p;
    glow(g, cx, cy, 21, open ? '110,255,150' : c.glow, .75);
    circ(g, cx, cy, 9.5, lin(g, cx, cy - 9, cx, cy + 9, '#ffe7a0', '#b47a20')); ink(g, '#241504', 1.7);
    circ(g, cx, cy, 5.4, open ? '#4fe08a' : c.mid); circ(g, cx - 1.7, cy - 1.8, 1.6, 'rgba(255,255,255,.85)');
    g.globalAlpha = 1;
  }
}

/* ============================================================
   PARTÍCULAS
   ============================================================ */
class Particles {
  constructor() { this.a = []; }
  add(p) { if (this.a.length < 600) this.a.push(Object.assign({ vx: 0, vy: 0, grav: 0, drag: 1, life: 1, age: 0, size: 3, rot: 0, vr: 0 }, p)); }
  update(dt, gx, gy, solid, onStick) {
    for (const p of this.a) {
      p.age += dt; p.rot += p.vr * dt;
      if (p.stuck) continue;
      const k = Math.exp(-p.drag * dt);
      p.vx = (p.vx + gx * p.grav * dt) * k; p.vy = (p.vy + gy * p.grav * dt) * k;
      const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
      if ((p.type === 'drop' || p.type === 'debris') && solid && solid(nx, ny)) {
        if (p.type === 'drop') {                        // la gota se queda pegada a la piedra
          p.stuck = true; p.life = p.age + .1; p.rot = solid(nx, p.y) ? Math.PI / 2 : 0;
          if (onStick) onStick(p);
          continue;
        }
        if (solid(nx, p.y)) p.vx *= -.4; else p.vy *= -.4;
        p.vx *= .7; p.vy *= .7; p.vr *= .5;
        continue;
      }
      p.x = nx; p.y = ny;
    }
    this.a = this.a.filter(p => p.age < p.life);
  }
  draw(g, ang) {
    for (const p of this.a) {
      const q = clamp(1 - p.age / p.life, 0, 1);
      switch (p.type) {
        case 'spark': glow(g, p.x, p.y, p.size * 2.6 * q, p.rgb, .7 * q); sparkle(g, p.x, p.y, p.size * (.4 + q), `rgba(255,255,255,${q})`); break;
        case 'drop': {
          const r = p.size * (.35 + q * .65), v = Math.hypot(p.vx, p.vy), a = Math.atan2(p.vy, p.vx), sx = 1 + Math.min(1, v / 260);
          oval(g, p.x, p.y, r * sx, r / Math.sqrt(sx), a, p.color); ink(g, '#4a0a34', 1.2);
          circ(g, p.x - r * .3, p.y - r * .3, r * .24, 'rgba(255,255,255,.8)');
          break;
        }
        case 'splat': {
          const e = Math.min(1, p.age / .12), Rr = p.size * (1 - Math.pow(1 - e, 3));
          g.globalAlpha = Math.min(1, q * 2.2);
          splatShape(g, p.x, p.y, Rr, p.rot, p.color || '#e43e8a', p.light || '#ff70b0', p.line || '#4a0a34');
          g.globalAlpha = 1;
          break;
        }
        case 'dust': circ(g, p.x, p.y, p.size * (1.8 - q), `rgba(${p.rgb || '200,196,232'},${.42 * q})`); break;
        case 'smoke': circ(g, p.x, p.y, p.size * (2.4 - q * 1.6), `rgba(${p.rgb},${.55 * q * q})`); break;
        case 'fire': glow(g, p.x, p.y, p.size * (2.6 - q), '255,150,40', q); circ(g, p.x, p.y, p.size * q, q > .6 ? '#fff6b0' : '#ff8a2a'); break;
        case 'coin': {
          const w = Math.abs(Math.cos(p.rot)) * p.size + .6; g.globalAlpha = Math.min(1, q * 3);
          oval(g, p.x, p.y, w, p.size, 0, '#ffca40'); ink(g, '#8a5a0e', 1.1); oval(g, p.x, p.y, w * .45, p.size * .55, 0, '#fff0b0'); g.globalAlpha = 1; break;
        }
        case 'fiber': g.save(); g.translate(p.x, p.y); g.rotate(p.rot); seg(g, -p.size, 0, p.size, 0, `rgba(245,206,140,${q})`, 1.6); g.restore(); break;
        case 'debris': {
          g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = Math.min(1, q * 3);
          const s = p.size; poly(g, [-s, -s * .6, s * .4, -s, s, s * .3, -s * .2, s], p.color); ink(g, '#1a1024', 1.3);
          g.globalAlpha = 1; g.restore(); break;
        }
        case 'leaf': g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = Math.min(1, q * 3); MUNDOS.leafShape(g, -p.size, 0, 0, p.size * 2, p.size * .7, p.color); g.globalAlpha = 1; g.restore(); break;
        case 'confetti': g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.cos(p.age * 11 + p.rot)); g.globalAlpha = Math.min(1, q * 3); g.fillStyle = p.color; g.fillRect(-p.size, -p.size * .6, p.size * 2, p.size * 1.2); g.globalAlpha = 1; g.restore(); break;
        case 'ring': g.beginPath(); g.arc(p.x, p.y, p.size + (1 - q) * p.grow, 0, TAU); ink(g, `rgba(${p.rgb},${q})`, 3 * q + .5); break;
        case 'flash': glow(g, p.x, p.y, p.size * (1.2 - q * .2), p.rgb, q); break;
        case 'text': {
          g.save(); g.translate(p.x, p.y); g.rotate(-ang); g.font = `${p.size || 15}px 'Lilita One', sans-serif`; g.textAlign = 'center';
          g.globalAlpha = Math.min(1, q * 2.5); g.lineJoin = 'round'; g.strokeStyle = '#1a1040'; g.lineWidth = 4; g.strokeText(p.text, 0, 0); g.fillStyle = p.color; g.fillText(p.text, 0, 0);
          g.restore(); g.globalAlpha = 1; break;
        }
      }
    }
  }
}
function splatShape(g, x, y, R, rot, color, light, line) {
  g.beginPath();
  for (let i = 0; i <= 18; i++) {
    const a = rot + i / 18 * TAU, r = R * (i % 2 ? .55 : .95 + .45 * ((i * 7) % 5) / 4);
    const b = rot + (i - .5) / 18 * TAU, rb = R * .78;
    if (!i) g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else g.quadraticCurveTo(x + Math.cos(b) * rb, y + Math.sin(b) * rb, x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.closePath(); g.fillStyle = color; g.fill(); ink(g, line, 2);
  oval(g, x, y, R * .55, R * .48, rot, light); oval(g, x - R * .22, y - R * .24, R * .16, R * .1, -.6, 'rgba(255,255,255,.7)');
}

/* ============================================================
   LUZ: penumbra con claros alrededor de lo que brilla
   ============================================================ */
let lightMap = null, lg = null;
function lighting(g, W, H, shade, dark, lights) {
  const k = 4, pad = 8, w = Math.ceil((W + pad * 2) / k), h = Math.ceil((H + pad * 2) / k);
  if (!lightMap || lightMap.width !== w || lightMap.height !== h) { lightMap = mk(w, h); lg = lightMap.getContext('2d'); }
  lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, w, h);
  lg.fillStyle = `rgba(${shade},${dark})`; lg.fillRect(0, 0, w, h);
  lg.globalCompositeOperation = 'destination-out';
  for (const [x, y, r, a] of lights) {
    const cx = (x + pad) / k, cy = (y + pad) / k, rr = r / k;
    lg.fillStyle = rad(lg, cx, cy, 0, rr, `rgba(0,0,0,${a})`, `rgba(0,0,0,${a * .72})`, 'rgba(0,0,0,0)');
    lg.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
  }
  g.drawImage(lightMap, -pad, -pad, w * k, h * k);
}

return {
  shadow, Jelly, RopeFx, Particles, drawRope, drawPulley, drawWinch, drawRing, drawChest, GEMS, drawGem, drawFruit,
  drawMoth, drawRock, drawBomb, drawUrchin, drawSaw, drawTrack, drawFan, drawWind, drawPad, drawSpitter, drawBall,
  drawButton, DOOR, gateGroups, drawGate, splatShape, lighting, glow,
};
})();
