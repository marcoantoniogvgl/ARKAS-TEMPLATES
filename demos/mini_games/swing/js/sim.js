/* ============================================================
   FÍSICA DE BABA BOTÍN
   Sin DOM: la usan el juego y las pruebas automáticas.

   - La sala gira: en coordenadas de la sala solo cambia la gravedad.
   - La cuerda es geométrica: tramos rectos desde la argolla que se
     enrollan y desenrollan en las esquinas convexas.
   - La baba es un péndulo real: al tensarse la cuerda se anula la
     velocidad radial y se conserva la tangencial.
   - Rocas, bombas y erizos son cuerpos con masa que chocan entre sí.
   ============================================================ */
const SIM = (() => {
'use strict';
const DATA = typeof NIVELES !== 'undefined' ? NIVELES : require('./niveles.js');
const { WORLDS, LEVELS } = DATA;

const T = 40;
const R = 14;               // radio de la baba
const GRAV = 1100;          // px/s²
const DT = 1 / 240;         // paso de física
const AIRDRAG = 0.45;       // rozamiento del aire (1/s)
const OFF = 3;              // separación de la cuerda respecto a la esquina
const MINFREE = 24;         // cuerda libre mínima al recoger
const REEL_IN = 145, REEL_OUT = 185;
const ROT_MAX = 2.3, ROT_ACC = 12, ROT_BRAKE = 19;      // giro de la sala: velocidad máxima (rad/s) y aceleraciones
const VMAX = 760;
const WMAX = 6.5;           // giro máximo alrededor del enganche (rad/s)
const AIR = 4;              // segundos sin cuerda
const WIND = 1650, FANRANGE = 4;
const SPIT_PERIOD = 2.8, SPIT_SPEED = 250, BALL_R = 7;
const BOOM_R = 80, FUSE = 3;
// la estatua dorada: pesa, rebota poco y resbala con facilidad (mu: rozamiento; se queda quieta solo en pendientes suaves)
const IDOL = { r: 12, m: 3, e: .08, bounce: 300, mu: .40 };
const ZP = 3, ZON = 1.5;            // campos intermitentes: periodo y tiempo encendidos (z y y van en oposición)
const zoneOn = (z, t) => !z.blink || (t + z.off) % ZP < ZON;

// e: rebote en la piedra · roll: rodadura · wind: cuánto lo mueve el aire · bounce: salida mínima de un resorte
const KIND = {
  rock:   { r: 16, m: 5,   e: .12, drag: .3,  roll: .25, wind: .3, bounce: 240 },
  bomb:   { r: 13, m: 1.6, e: .35, drag: .3,  roll: .5,  wind: 1,  bounce: 370 },
  urchin: { r: 13, m: 2,   e: .25, drag: .35, roll: .8,  wind: .9, bounce: 340 },
};
const SOLID_CH = '#XJ6482%';

/* ---------- utilidades ---------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const cross = (ax, ay, bx, by) => ax * by - ay * bx;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function solid(s, x, y) {
  if (x < 0 || y < 0 || x >= s.W || y >= s.H) return true;
  const c = s.grid[y][x];
  if (c === '.') return false;
  if (c === 'D') return !s.open.red;
  if (c === 'E') return !s.open.blue;
  return true;
}

// Esquinas convexas donde la cuerda puede enrollarse.
function findCorners(s) {
  const out = [];
  for (let vy = 1; vy < s.H; vy++) for (let vx = 1; vx < s.W; vx++) {
    const tl = solid(s, vx - 1, vy - 1), tr = solid(s, vx, vy - 1);
    const bl = solid(s, vx - 1, vy), br = solid(s, vx, vy);
    const n = tl + tr + bl + br;
    const add = (dx, dy) => out.push({ x: vx * T + dx * OFF, y: vy * T + dy * OFF, vx: vx * T, vy: vy * T, dx, dy });
    if (n === 1) {
      if (tl) add(1, 1); if (tr) add(-1, 1); if (bl) add(1, -1); if (br) add(-1, -1);
    } else if (n === 2 && tl && br) { add(1, -1); add(-1, 1); }
    else if (n === 2 && tr && bl) { add(-1, -1); add(1, 1); }
  }
  return out;
}

// Alcance de cada ventilador: casillas libres que tiene delante.
function fanLength(s, f) {
  let n = 0;
  while (n < FANRANGE && !solid(s, f.cx + f.dx * (n + 1), f.cy + f.dy * (n + 1))) n++;
  return n;
}

// La sala ha cambiado (reja abierta o muro roto): rehacer esquinas, cuerda y corrientes.
function refresh(s) {
  s.corners = findCorners(s);
  const same = p => s.corners.find(c => c.x === p.x && c.y === p.y);
  s.piv = s.piv.filter((p, k) => k === 0 || same(p));
  for (let k = 1; k < s.piv.length; k++) s.piv[k].c = same(s.piv[k]);
  for (const f of s.fans) f.len = fanLength(s, f);
}

/* ---------- patrullas (polillas y sierras móviles) ---------- */
function makePatrol(s, map, x, y, axis, range, speed, idx) {
  const free = (a, b) => b >= 0 && b < s.H && a >= 0 && a < s.W && s.grid[b][a] === '.' && map[b][a] !== '^';
  const dx = axis === 'H' ? 1 : 0, dy = 1 - dx;
  let lo = 0, hi = 0;
  while (lo > -range && free(x + dx * (lo - 1), y + dy * (lo - 1))) lo--;
  while (hi < range && free(x + dx * (hi + 1), y + dy * (hi + 1))) hi++;
  const mid = (lo + hi) / 2 * T, amp = Math.max(1, (hi - lo) / 2 * T);
  const base = Math.asin(clamp(-mid / amp, -1, 1));
  return { axis, x0: x * T + T / 2, y0: y * T + T / 2, mid, amp, w: speed / amp, ph: idx % 2 ? Math.PI - base : base };
}
function patrolPos(m, t) {
  const off = m.mid + m.amp * Math.sin(m.w * t + m.ph);
  const dir = Math.cos(m.w * t + m.ph) >= 0 ? 1 : -1;
  return m.axis === 'H' ? { x: m.x0 + off, y: m.y0, dir } : { x: m.x0, y: m.y0 + off, dir };
}

/* ---------- creación de la partida ---------- */
function makeBody(kind, x, y) {
  const k = KIND[kind];
  return { kind, x, y, vx: 0, vy: 0, r: k.r, m: k.m, rot: 0, spin: 0, fuse: null, dead: false, contact: false, nx: 0, ny: -1, lastThud: -1 };
}

function newGame(i) {
  const L = LEVELS[i], map = L.map, H = map.length, W = map[0].length;
  const s = {
    i, W, H, gems: [], rings: [], moths: [], saws: [], spikes: [], zones: [], torches: [], gates: [],
    mode: L.mode === 'idolo' ? 'idolo' : 'cuerda', noRope: false, e: .3, bounce: 440,
    buttons: [], fruits: [], bodies: [], balls: [], spitters: [], fans: [], respawns: [],
    chest: null, anchor: null, open: { red: false, blue: false }, openT: { red: 0, blue: 0 },
    t: 0, ang: 0, angV: 0, state: 'play', why: '',
    x: 0, y: 0, vx: 0, vy: 0, r: R, m: 1,
    tied: true, taut: false, air: AIR, cutHeld: false, lock: null,
    contact: false, nx: 0, ny: -1,
    events: [], lastHit: -1, lastSnap: -1,
    len: L.len, max: L.max, piv: null, corners: null,
  };
  s.grid = map.map(row => [...row].map(ch => SOLID_CH.includes(ch) || ch === 'D' || ch === 'E' ? ch : '.'));
  const wall = (x, y) => x < 0 || y < 0 || x >= W || y >= H || SOLID_CH.includes(s.grid[y][x]);
  let start = null;

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = map[y][x], px = x * T + T / 2, py = y * T + T / 2, p = { x: px, y: py, cx: x, cy: y };
    switch (ch) {
      case 'A': s.anchor = p; break;
      case 'O': s.rings.push(p); break;
      case '*': s.gems.push({ ...p, got: false, kind: s.gems.length % 5 }); break;
      case 't': s.torches.push(p); break;
      case 'D': case 'E': s.gates.push({ ...p, color: ch === 'D' ? 'red' : 'blue' }); break;
      case 'C': {
        const side = wall(x, y + 1) ? 'd' : wall(x, y - 1) ? 'u' : wall(x - 1, y) ? 'l' : wall(x + 1, y) ? 'r' : 'd';
        s.chest = L.mode === 'idolo' ? { x: px, y: py, cx: x, cy: y, side } : { x: px, y: y * T + T - 13, cx: x, cy: y, side };
        break;
      }
      case 'I': start = p; break;
      case 'Z': s.zones.push({ x: x * T, y: y * T, cx: x, cy: y }); break;
      case 'z': case 'y': s.zones.push({ x: x * T, y: y * T, cx: x, cy: y, blink: true, off: ch === 'z' ? 0 : ZON }); break;
      case 'F': s.fruits.push({ ...p, got: false }); break;
      case 'R': s.bodies.push(makeBody('rock', px, py)); break;
      case 'Q': s.bodies.push(Object.assign(makeBody('bomb', px, py), { home: { x: px, y: py } })); break;
      case 'U': s.bodies.push(makeBody('urchin', px, py)); break;
      case 'H': case 'V': s.moths.push(makePatrol(s, map, x, y, ch, 2, 62, s.moths.length)); break;
      case 'S': s.saws.push({ ...p, moving: false }); break;
      case 'h': case 'v': s.saws.push({ ...p, moving: true, ...makePatrol(s, map, x, y, ch.toUpperCase(), 3, 70, s.saws.length) }); break;
      case '6': case '4': case '8': case '2': {
        const [dx, dy] = { 6: [1, 0], 4: [-1, 0], 8: [0, -1], 2: [0, 1] }[ch];
        s.fans.push({ cx: x, cy: y, x: px, y: py, dx, dy, len: 0 });
        break;
      }
      case '%': {
        const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => !wall(x + a, y + b)) || [1, 0];
        const phase = .5 + (s.spitters.length * 1.3) % 2;
        s.spitters.push({ cx: x, cy: y, x: px, y: py, dx, dy, phase, n: 0 });
        break;
      }
      case '^': {
        const side = wall(x, y + 1) ? 'd' : wall(x, y - 1) ? 'u' : wall(x - 1, y) ? 'l' : wall(x + 1, y) ? 'r' : 'm';
        s.spikes.push({ x: x * T, y: y * T, side });
        break;
      }
      case 'B': case 'W': case 'b': case 'w': {
        const side = wall(x, y + 1) ? 'd' : wall(x - 1, y) ? 'l' : wall(x + 1, y) ? 'r' : 'u';
        const d = { d: [0, 1], l: [-1, 0], r: [1, 0], u: [0, -1] }[side];
        s.buttons.push({ x: px + d[0] * 13, y: py + d[1] * 13, side, color: ch === 'B' || ch === 'W' ? 'red' : 'blue', heavy: ch === 'W' || ch === 'w', pressed: false, t: 0 });
        break;
      }
    }
  }
  if (s.mode === 'idolo') {                 // sin cuerda: lo que se mueve es la estatua
    s.noRope = true; s.tied = false; s.anchor = null;
    Object.assign(s, { r: IDOL.r, m: IDOL.m, e: IDOL.e, bounce: IDOL.bounce });
    s.x = start.x; s.y = start.y;
    s.piv = [{ x: s.x, y: s.y, s: 0 }]; s.corners = [];
  } else {
    s.rings.unshift(s.anchor);
    s.piv = [{ x: s.anchor.x, y: s.anchor.y, s: 0 }];
    s.x = s.anchor.x; s.y = s.anchor.y + L.len - 1;
    s.corners = findCorners(s);
  }
  for (const f of s.fans) f.len = fanLength(s, f);
  return s;
}

// copia independiente (la usa el solucionador automático)
function clone(s) {
  const n = Object.assign({}, s), copy = a => a.map(o => ({ ...o }));
  n.piv = copy(s.piv); n.gems = copy(s.gems); n.fruits = copy(s.fruits); n.buttons = copy(s.buttons);
  n.bodies = copy(s.bodies); n.balls = copy(s.balls); n.spitters = copy(s.spitters); n.fans = copy(s.fans);
  n.open = { ...s.open }; n.openT = { ...s.openT }; n.events = [];
  return n;
}

/* ---------- cuerda ---------- */
function usedLen(s) {
  let l = 0;
  for (let k = 1; k < s.piv.length; k++) l += Math.hypot(s.piv[k].x - s.piv[k - 1].x, s.piv[k].y - s.piv[k - 1].y);
  return l;
}
const freeLen = s => s.len - usedLen(s);

// El extremo libre ha barrido de A a B: enrolla en las esquinas atravesadas, por orden.
function sweep(s, ax, ay, bx, by, skip) {
  for (let it = 0; it < 6; it++) {
    const P = s.piv[s.piv.length - 1];
    const d1x = ax - P.x, d1y = ay - P.y, d2x = bx - P.x, d2y = by - P.y;
    const z = cross(d1x, d1y, d2x, d2y);
    if (Math.abs(z) < 1e-7) return;
    const sg = z > 0 ? 1 : -1, ex = bx - ax, ey = by - ay;
    const sideP = cross(ex, ey, P.x - ax, P.y - ay);
    let best = null, bestA = 1e9, bestD = 0;
    for (const c of s.corners) {
      if (c === skip) continue;
      const cx = c.x - P.x, cy = c.y - P.y, d = cx * cx + cy * cy;
      if (d < 1) continue;
      const a1 = cross(d1x, d1y, cx, cy) * sg; if (a1 < 0) continue;
      if (cross(cx, cy, d2x, d2y) * sg < 0) continue;
      if (cross(ex, ey, c.x - ax, c.y - ay) * sideP < 0) continue;
      const a = Math.atan2(a1, d1x * cx + d1y * cy);
      if (a < bestA - 1e-6 || (a < bestA + 1e-6 && d > bestD)) { best = c; bestA = a; bestD = d; }
    }
    if (!best) return;
    s.piv.push({ x: best.x, y: best.y, s: sg, c: best });
    const cx = best.x - P.x, cy = best.y - P.y, den = cross(cx, cy, ex, ey);
    if (Math.abs(den) < 1e-9) return;
    const u = clamp(cross(cx, cy, P.x - ax, P.y - ay) / den, 0, 1);
    ax += ex * u; ay += ey * u;
  }
}

// Si la baba vuelve al otro lado de una esquina, la cuerda se desenrolla.
function unwrap(s) {
  let popped = false;
  for (let it = 0; it < 8 && s.piv.length > 1; it++) {
    const C = s.piv[s.piv.length - 1], P = s.piv[s.piv.length - 2];
    const z = cross(C.x - P.x, C.y - P.y, s.x - C.x, s.y - C.y);
    if (z * C.s >= -0.5) break;
    s.piv.pop(); popped = true;
    const ux = C.x - P.x, uy = C.y - P.y, ul = Math.hypot(ux, uy) || 1;
    const bl = Math.hypot(s.x - P.x, s.y - P.y);
    sweep(s, P.x + ux / ul * bl, P.y + uy / ul * bl, s.x, s.y, C.c);
  }
  return popped;
}

// ¿El segmento atraviesa el interior de la casilla? (recorte de Liang-Barsky)
function crosses(ax, ay, bx, by, x, y) {
  const dx = bx - ax, dy = by - ay, L = x * T + 1, U = y * T + 1, W = T - 2;
  let t0 = 0, t1 = 1;
  const p = [-dx, dx, -dy, dy], q = [ax - L, L + W - ax, ay - U, U + W - ay];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return false; continue; }
    const r = q[i] / p[i];
    if (p[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return t1 > t0;
}

// Red de seguridad: si el último tramo roza un bloque, lo rodea por la esquina más cercana.
function repair(s) {
  for (let it = 0; it < 3; it++) {
    const P = s.piv[s.piv.length - 1], bx = s.x, by = s.y;
    const x0 = Math.floor(Math.min(P.x, bx) / T), x1 = Math.floor(Math.max(P.x, bx) / T);
    const y0 = Math.floor(Math.min(P.y, by) / T), y1 = Math.floor(Math.max(P.y, by) / T);
    let best = null, bd = 16;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!solid(s, x, y) || !crosses(P.x, P.y, bx, by, x, y)) continue;
      for (const c of s.corners) {
        if ((c.vx !== x * T && c.vx !== x * T + T) || (c.vy !== y * T && c.vy !== y * T + T)) continue;
        if (Math.hypot(c.x - P.x, c.y - P.y) < 1) continue;
        const dx = bx - P.x, dy = by - P.y;
        const u = clamp(((c.x - P.x) * dx + (c.y - P.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        const d = Math.hypot(c.x - P.x - dx * u, c.y - P.y - dy * u);
        if (d < bd) { bd = d; best = c; }
      }
    }
    if (!best) return;
    const sg = cross(best.x - P.x, best.y - P.y, bx - best.x, by - best.y) < 0 ? -1 : 1;
    s.piv.push({ x: best.x, y: best.y, s: sg, c: best });
  }
}

// Restricción de la cuerda. Devuelve la velocidad con la que dio el tirón.
function pull(s) {
  const P = s.piv[s.piv.length - 1], r = Math.max(2, freeLen(s));
  let dx = s.x - P.x, dy = s.y - P.y;
  const d = Math.hypot(dx, dy);
  if (d <= r) return 0;
  dx /= d; dy /= d;
  s.x = P.x + dx * r; s.y = P.y + dy * r;
  const vr = s.vx * dx + s.vy * dy;
  if (vr <= 0) return 0;
  const e = vr > 150 ? 0.16 : 0;   // un pequeño rebote elástico en los tirones fuertes
  s.vx -= (1 + e) * vr * dx; s.vy -= (1 + e) * vr * dy;
  return vr;
}

/* ---------- colisiones círculo / casillas ---------- */
const newInfo = () => ({ touch: false, nx: 0, ny: 0, v: 0, px: 0, py: 0, hx: 0, hy: 0, boing: null });

function collide(s, b, r, e, bounce, info) {
  for (let it = 0; it < 2; it++) {
    const cx = Math.floor(b.x / T), cy = Math.floor(b.y / T);
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
      if (!solid(s, x, y)) continue;
      const L = x * T, U = y * T;
      const qx = clamp(b.x, L, L + T), qy = clamp(b.y, U, U + T);
      let dx = b.x - qx, dy = b.y - qy;
      const d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      let pen;
      if (d2 > 1e-12) {
        // evita tropezar con las juntas entre dos bloques seguidos
        if (dx && dy && (solid(s, x + Math.sign(dx), y) || solid(s, x, y + Math.sign(dy)))) continue;
        const d = Math.sqrt(d2); dx /= d; dy /= d; pen = r - d;
      } else {
        let best = null;
        for (const f of [[b.x - L, -1, 0], [L + T - b.x, 1, 0], [b.y - U, 0, -1], [U + T - b.y, 0, 1]])
          if (!solid(s, x + f[1], y + f[2]) && (!best || f[0] < best[0])) best = f;
        if (!best) continue;
        dx = best[1]; dy = best[2]; pen = best[0] + r;
      }
      b.x += dx * pen; b.y += dy * pen;
      info.touch = true; info.nx = dx; info.ny = dy;
      const vn = b.vx * dx + b.vy * dy;
      if (vn >= 0) continue;
      const pad = x >= 0 && y >= 0 && x < s.W && y < s.H && s.grid[y][x] === 'J';
      if (pad && vn < -35) {                       // resorte: devuelve con fuerza
        const out = Math.max(-vn * .92, bounce);
        b.vx += (out - vn) * dx; b.vy += (out - vn) * dy;
        info.boing = { x: qx, y: qy, nx: dx, ny: dy, cx: x, cy: y };
      } else {
        const k = vn < -130 ? e : 0;
        b.vx -= (1 + k) * vn * dx; b.vy -= (1 + k) * vn * dy;
        if (-vn > info.v) { info.v = -vn; info.px = qx; info.py = qy; info.hx = dx; info.hy = dy; }
      }
    }
  }
}

// choque entre dos círculos con masa; devuelve la velocidad del impacto o -1 si no se tocan
function pair(a, b, e) {
  let dx = b.x - a.x, dy = b.y - a.y;
  const min = a.r + b.r, d2 = dx * dx + dy * dy;
  if (d2 >= min * min) return -1;
  const d = Math.sqrt(d2) || .01;
  dx /= d; dy /= d;
  const pen = min - d, ia = 1 / a.m, ib = 1 / b.m, sum = ia + ib;
  a.x -= dx * pen * ia / sum; a.y -= dy * pen * ia / sum;
  b.x += dx * pen * ib / sum; b.y += dy * pen * ib / sum;
  const rel = (b.vx - a.vx) * dx + (b.vy - a.vy) * dy;
  if (rel >= 0) return 0;
  const j = -(1 + (rel < -90 ? e : 0)) * rel / sum;
  a.vx -= j * ia * dx; a.vy -= j * ia * dy;
  b.vx += j * ib * dx; b.vy += j * ib * dy;
  return -rel;
}

/* ---------- ventiladores ---------- */
function windAt(s, x, y) {
  let ax = 0, ay = 0;
  for (const f of s.fans) {
    if (!f.len) continue;
    const u = (x - f.x) * f.dx + (y - f.y) * f.dy - T / 2, v = Math.abs((x - f.x) * f.dy - (y - f.y) * f.dx);
    const reach = f.len * T;
    if (u < -2 || u > reach || v > T / 2 + 3) continue;
    const k = WIND * (1 - .4 * Math.max(0, u) / reach);
    ax += f.dx * k; ay += f.dy * k;
  }
  return ax || ay ? { x: ax, y: ay } : null;
}

function forces(s, o, gx, gy, drag, windK, vmax) {
  let ax = gx, ay = gy;
  const w = s.fans.length && windAt(s, o.x, o.y);
  if (w) { ax += w.x * windK; ay += w.y * windK; drag += 1.1 * windK; }
  o.vx += ax * DT; o.vy += ay * DT;
  const k = 1 - drag * DT; o.vx *= k; o.vy *= k;
  const sp = Math.hypot(o.vx, o.vy);
  if (sp > vmax) { o.vx *= vmax / sp; o.vy *= vmax / sp; }
}

/* ---------- bombas ---------- */
function light(s, b) {
  if (b.kind !== 'bomb' || b.fuse !== null || b.dead) return;
  b.fuse = FUSE; s.events.push({ e: 'light', x: b.x, y: b.y });
}
function squish(s, b) {
  if (b.dead) return;
  b.dead = true; s.events.push({ e: 'squish', x: b.x, y: b.y });
}
function shove(o, from, power) {
  const dx = o.x - from.x, dy = o.y - from.y, d = Math.hypot(dx, dy) || 1;
  const p = power * Math.max(0, 1 - d / 180) / Math.sqrt(o.m);
  o.vx += dx / d * p; o.vy += dy / d * p;
}
function explode(s, bomb) {
  bomb.dead = true;
  s.events.push({ e: 'boom', x: bomb.x, y: bomb.y });
  let changed = false;
  const bx = Math.floor(bomb.x / T), by = Math.floor(bomb.y / T);
  for (let y = by - 2; y <= by + 2; y++) for (let x = bx - 2; x <= bx + 2; x++) {
    if (x < 0 || y < 0 || x >= s.W || y >= s.H || s.grid[y][x] !== 'X') continue;
    if (Math.hypot(x * T + T / 2 - bomb.x, y * T + T / 2 - bomb.y) > BOOM_R) continue;
    if (!changed) s.grid = s.grid.map(row => row.slice());
    s.grid[y][x] = '.'; changed = true;
    s.events.push({ e: 'crumble', x: x * T + T / 2, y: y * T + T / 2, cx: x, cy: y });
  }
  for (const o of s.bodies) {
    if (o.dead) continue;
    const d = dist(o, bomb);
    if (o.kind === 'urchin' && d < 96) { squish(s, o); continue; }
    if (o.kind === 'bomb' && d < 96) o.fuse = Math.min(o.fuse ?? 9, .18);
    shove(o, bomb, 750);
  }
  s.balls = s.balls.filter(q => dist(q, bomb) > 96);
  // mientras queden muros agrietados, otra bomba aparece en su sitio
  if (bomb.home && s.grid.some(row => row.includes('X'))) s.respawns = s.respawns.concat([{ t: s.t + 1.6, x: bomb.home.x, y: bomb.home.y }]);
  if (dist(s, bomb) < 66) die(s, 'boom'); else shove(s, bomb, 620);
  if (changed) refresh(s);
}

/* ---------- un paso ---------- */
function substep(s, inp) {
  s.t += DT;

  // la sala gira con inercia, no de golpe
  const want = inp.rot * ROT_MAX;
  const rate = (want !== 0 && want * s.angV >= 0) ? ROT_ACC : ROT_BRAKE;
  s.angV += clamp(want - s.angV, -rate * DT, rate * DT);
  s.ang += s.angV * DT;

  const gx = Math.sin(s.ang) * GRAV, gy = Math.cos(s.ang) * GRAV;
  forces(s, s, gx, gy, AIRDRAG, 1, VMAX);
  for (const b of s.bodies) { const k = KIND[b.kind]; forces(s, b, gx, gy, k.drag, k.wind, 850); }

  if (inp.cut && !s.cutHeld && s.tied) cut(s);
  s.cutHeld = !!inp.cut;

  if (s.tied && inp.reel) {
    const used = usedLen(s), r0 = s.len - used;
    if (inp.reel < 0) { if (r0 > MINFREE) s.len = Math.max(used + MINFREE, s.len - REEL_IN * DT); }
    else if (s.len < s.max) s.len = Math.min(s.max, s.len + REEL_OUT * DT);
    const r1 = s.len - used;
    if (r1 < r0 && s.taut && r1 > 30) {   // conservación del momento angular
      const P = s.piv[s.piv.length - 1];
      let nx = s.x - P.x, ny = s.y - P.y;
      const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
      const vr = s.vx * nx + s.vy * ny, boost = Math.min(1.01, r0 / r1);
      s.vx = vr * nx + (s.vx - vr * nx) * boost;
      s.vy = vr * ny + (s.vy - vr * ny) * boost;
    }
  }

  const ox = s.x, oy = s.y;
  s.x += s.vx * DT; s.y += s.vy * DT;
  for (const b of s.bodies) { b.x += b.vx * DT; b.y += b.vy * DT; }

  const info = newInfo();
  collide(s, s, s.r, s.e, s.bounce, info);
  for (const b of s.bodies) solidContact(s, b);
  bodyPairs(s);

  if (s.tied) {
    const snap = pull(s);
    collide(s, s, s.r, s.e, s.bounce, info);
    const n = s.piv.length;
    if (!unwrap(s)) sweep(s, ox, oy, s.x, s.y);
    repair(s);
    if (s.piv.length > n) s.events.push({ e: 'wrap' });
    pull(s);
    collide(s, s, s.r, s.e, s.bounce, info);
    const P = s.piv[s.piv.length - 1];
    const d = Math.hypot(s.x - P.x, s.y - P.y), r = freeLen(s);
    s.taut = d >= r - 1;
    if (d > r + 1.2) s.len += d - r;       // una pared impide recoger más
    if (s.taut && d > 1) {                 // con poca cuerda no debe girar como una peonza
      const tx = -(s.y - P.y) / d, ty = (s.x - P.x) / d;
      const vt = s.vx * tx + s.vy * ty, max = WMAX * Math.max(d, MINFREE);
      if (Math.abs(vt) > max) { const excess = (vt - Math.sign(vt) * max) * 25 * DT; s.vx -= tx * excess; s.vy -= ty * excess; }
      if (d < 70) { const k = vt * 3 * (1 - d / 70) * DT; s.vx -= tx * k; s.vy -= ty * k; }   // y se calma pronto
    }
    if (snap > 190 && s.t - s.lastSnap > 0.3) { s.events.push({ e: 'snap', v: snap }); s.lastSnap = s.t; }
  } else if (s.noRope) {
    s.taut = false;
  } else {
    s.taut = false;
    s.air -= DT;
    if (s.air <= 0) die(s, 'air');
    for (const o of s.rings) {
      const d = dist(s, o);
      if (o === s.lock) { if (d > R + 16) s.lock = null; continue; }
      if (d < R + 8 && s.state === 'play') {
        s.tied = true; s.piv = [{ x: o.x, y: o.y, s: 0 }]; s.len = Math.max(d + 2, 46);
        s.events.push({ e: 'tie', x: o.x, y: o.y });
        break;
      }
    }
  }

  // rozamiento al rodar o arrastrarse
  s.contact = info.touch;
  if (info.touch) {
    s.nx = info.nx; s.ny = info.ny;
    if (s.mode === 'idolo') grip(s, info, gx, gy);
    else {
      const vn = s.vx * info.nx + s.vy * info.ny;
      const f = 1 - 1.1 * DT;
      s.vx = vn * info.nx + (s.vx - vn * info.nx) * f;
      s.vy = vn * info.ny + (s.vy - vn * info.ny) * f;
    }
  }
  if (info.boing) s.events.push({ e: 'boing', ...info.boing });
  else if (info.v > 130 && s.t - s.lastHit > 0.09) {
    s.events.push({ e: 'hit', v: info.v, x: info.px, y: info.py, nx: info.hx, ny: info.hy });
    s.lastHit = s.t;
  }

  if (s.spitters.length || s.balls.length) spit(s, gx, gy);
  if (s.respawns.length) respawn(s);
  let gone = false;
  for (const b of s.bodies) if (b.fuse !== null && !b.dead && (b.fuse -= DT) <= 0) explode(s, b);
  interact(s);
  for (const b of s.bodies) if (b.dead) gone = true;
  if (gone) s.bodies = s.bodies.filter(b => !b.dead);
}

// rozamiento de Coulomb: la estatua se queda quieta si la pendiente es suave y se desliza si no
function grip(s, info, gx, gy) {
  const gn = Math.max(0, -(gx * info.nx + gy * info.ny));
  const vn = s.vx * info.nx + s.vy * info.ny, tx = s.vx - vn * info.nx, ty = s.vy - vn * info.ny;
  const v = Math.hypot(tx, ty);
  if (v < 1e-6) return;
  const dv = IDOL.mu * Math.max(gn, 120) * DT, k = v <= dv ? 0 : (v - dv) / v;
  s.vx = vn * info.nx + tx * k; s.vy = vn * info.ny + ty * k;
}

function respawn(s) {
  const r = s.respawns[0];
  if (s.t < r.t || Math.hypot(s.x - r.x, s.y - r.y) < 44 || s.bodies.some(o => !o.dead && Math.hypot(o.x - r.x, o.y - r.y) < 30)) return;
  s.respawns = s.respawns.slice(1);
  s.bodies = s.bodies.concat([Object.assign(makeBody('bomb', r.x, r.y), { home: { x: r.x, y: r.y } })]);
  s.events.push({ e: 'respawn', x: r.x, y: r.y });
}

// choques de rocas, bombas y erizos con la piedra
function solidContact(s, b) {
  const k = KIND[b.kind], info = newInfo();
  collide(s, b, b.r, k.e, k.bounce, info);
  b.contact = info.touch;
  if (info.touch) {
    b.nx = info.nx; b.ny = info.ny;
    const vn = b.vx * info.nx + b.vy * info.ny, f = 1 - k.roll * DT;
    b.vx = vn * info.nx + (b.vx - vn * info.nx) * f;
    b.vy = vn * info.ny + (b.vy - vn * info.ny) * f;
    b.spin = (info.nx * b.vy - info.ny * b.vx) / b.r;
  }
  b.rot += b.spin * DT;
  if (info.boing) s.events.push({ e: 'boing', ...info.boing });
  if (info.v > 210 && s.t - b.lastThud > .12) {
    s.events.push({ e: 'thud', kind: b.kind, v: info.v, x: info.px, y: info.py, nx: info.hx, ny: info.hy });
    b.lastThud = s.t;
  }
}

// choques entre la baba y los cuerpos, y de los cuerpos entre sí
function bodyPairs(s) {
  const list = s.bodies;
  if (!list.length) return;
  let moved = false;
  for (const b of list) {
    if (b.dead) continue;
    const dx = b.x - s.x, dy = b.y - s.y, min = s.r + b.r;
    if (dx * dx + dy * dy >= min * min) continue;
    if (b.kind === 'urchin') die(s, 'urchin');
    const v = pair(s, b, .2);
    light(s, b);
    moved = true;
    if (v > 150 && s.t - s.lastHit > .09) {
      const d = Math.hypot(dx, dy) || 1;
      s.events.push({ e: 'hit', v, x: s.x + dx / d * s.r, y: s.y + dy / d * s.r, nx: -dx / d, ny: -dy / d });
      s.lastHit = s.t;
    }
  }
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if (a.dead || b.dead) continue;
    const v = pair(a, b, .2);
    if (v < 0) continue;
    moved = true;
    if (v > 110) {   // una roca aplasta a un erizo
      if (a.kind === 'urchin' && b.kind === 'rock') squish(s, a);
      if (b.kind === 'urchin' && a.kind === 'rock') squish(s, b);
    }
  }
  if (moved) {   // que los empujones no metan a nadie en la piedra
    collide(s, s, s.r, 0, s.bounce, newInfo());
    for (const b of list) collide(s, b, b.r, 0, KIND[b.kind].bounce, newInfo());
  }
}

// escupidores y sus bolas de moco
function spit(s, gx, gy) {
  for (const p of s.spitters) {
    const n = Math.floor((s.t + p.phase) / SPIT_PERIOD);
    if (n <= p.n) continue;
    p.n = n;
    const x = p.x + p.dx * (T / 2 + BALL_R + 1), y = p.y + p.dy * (T / 2 + BALL_R + 1);
    s.balls.push({ x, y, vx: p.dx * SPIT_SPEED, vy: p.dy * SPIT_SPEED, r: BALL_R, m: .5, life: 4 });
    s.events.push({ e: 'spit', x, y, dx: p.dx, dy: p.dy });
  }
  if (!s.balls.length) return;
  for (const q of s.balls) {
    forces(s, q, gx * .7, gy * .7, .15, .8, 700);
    q.x += q.vx * DT; q.y += q.vy * DT; q.life -= DT;
    const cx = Math.floor(q.x / T), cy = Math.floor(q.y / T);
    for (let y = cy - 1; y <= cy + 1 && q.life > 0; y++) for (let x = cx - 1; x <= cx + 1; x++) {
      if (!solid(s, x, y)) continue;
      const dx = q.x - clamp(q.x, x * T, x * T + T), dy = q.y - clamp(q.y, y * T, y * T + T);
      if (dx * dx + dy * dy < q.r * q.r) { q.life = 0; s.events.push({ e: 'splat', x: q.x, y: q.y }); break; }
    }
    if (q.life <= 0) continue;
    if (dist(s, q) < s.r + q.r - 2) { q.life = 0; die(s, 'spit'); s.events.push({ e: 'splat', x: q.x, y: q.y }); }
    else for (const b of s.bodies) if (!b.dead && dist(b, q) < b.r + q.r) { q.life = 0; s.events.push({ e: 'splat', x: q.x, y: q.y }); break; }
  }
  s.balls = s.balls.filter(q => q.life > 0);
}

function cut(s) {
  s.tied = false; s.taut = false; s.air = AIR;
  s.lock = s.rings.find(o => dist(s, o) < R + 16) || null;
  s.events.push({ e: 'cut', piv: s.piv.map(p => ({ x: p.x, y: p.y })), free: Math.max(8, freeLen(s) - R) });
}

// una sierra corta la cuerda por el tramo k, en el punto (x,y)
function sever(s, k, x, y) {
  const piv = s.piv.slice(0, k + 1).map(p => ({ x: p.x, y: p.y }));
  s.tied = false; s.taut = false; s.air = AIR;
  s.lock = s.rings.find(o => dist(s, o) < R + 16) || null;
  s.events.push({ e: 'snip', piv, free: Math.max(6, Math.hypot(x - piv[k].x, y - piv[k].y) - 4), x, y });
}

function spikeHit(k, x, y, r) {
  if (k.side === 'm') return Math.hypot(x - k.x - 20, y - k.y - 20) < r + 11;
  const box = { d: [3, 20, 37, 40], u: [3, 0, 37, 20], l: [0, 3, 20, 37], r: [20, 3, 40, 37] }[k.side];
  const qx = clamp(x, k.x + box[0], k.x + box[2]), qy = clamp(y, k.y + box[1], k.y + box[3]);
  return Math.hypot(x - qx, y - qy) < r;
}

function interact(s) {
  if (s.state !== 'play') return;
  for (const k of s.spikes) {
    if (spikeHit(k, s.x, s.y, s.r - 3)) die(s, 'spike');
    for (const b of s.bodies) if (b.kind === 'urchin' && !b.dead && spikeHit(k, b.x, b.y, b.r - 3)) squish(s, b);
  }
  for (const m of s.moths) {
    const p = patrolPos(m, s.t);
    if (Math.hypot(s.x - p.x, s.y - p.y) < s.r + 9) die(s, 'moth');
  }
  for (const w of s.saws) {
    const p = w.moving ? patrolPos(w, s.t) : w;
    if (Math.hypot(s.x - p.x, s.y - p.y) < s.r + 12) die(s, 'saw');
    for (const b of s.bodies) if (b.kind === 'urchin' && !b.dead && Math.hypot(b.x - p.x, b.y - p.y) < b.r + 12) squish(s, b);
    if (!s.tied || s.state !== 'play') continue;
    for (let k = 0; k < s.piv.length; k++) {
      const a = s.piv[k], b = k + 1 < s.piv.length ? s.piv[k + 1] : s;
      const dx = b.x - a.x, dy = b.y - a.y;
      const u = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      const qx = a.x + dx * u, qy = a.y + dy * u;
      if (Math.hypot(p.x - qx, p.y - qy) < 11) { sever(s, k, qx, qy); break; }
    }
  }
  for (const z of s.zones) {               // zonas prohibidas
    if (!zoneOn(z, s.t)) continue;
    const qx = clamp(s.x, z.x + 3, z.x + T - 3), qy = clamp(s.y, z.y + 3, z.y + T - 3);
    if (Math.hypot(s.x - qx, s.y - qy) < s.r - 2) { die(s, 'zona'); break; }
  }
  if (s.state !== 'play') return;

  for (let j = 0; j < s.gems.length; j++) {
    const g = s.gems[j];
    if (!g.got && Math.hypot(s.x - g.x, s.y - g.y) < s.r + 9) {
      g.got = true;
      s.events.push({ e: 'gem', j, x: g.x, y: g.y, kind: g.kind, n: s.gems.filter(q => q.got).length });
    }
  }
  if (!s.tied) for (const f of s.fruits) {
    if (!f.got && Math.hypot(s.x - f.x, s.y - f.y) < s.r + 11) { f.got = true; s.air = AIR; s.events.push({ e: 'fruit', x: f.x, y: f.y }); }
  }
  for (const btn of s.buttons) {
    if (btn.pressed) continue;
    let hit = (!btn.heavy || s.mode === 'idolo') && Math.hypot(s.x - btn.x, s.y - btn.y) < s.r + 9;
    if (!hit) hit = s.bodies.some(b => !b.dead && (!btn.heavy || b.kind === 'rock') && Math.hypot(b.x - btn.x, b.y - btn.y) < b.r + 9);
    if (!hit) continue;
    btn.pressed = true; btn.t = s.t;
    s.events.push({ e: 'button', x: btn.x, y: btn.y, color: btn.color });
    if (!s.open[btn.color] && s.buttons.every(o => o.color !== btn.color || o.pressed)) {
      s.open[btn.color] = true; s.openT[btn.color] = s.t;
      s.events.push({ e: 'door', color: btn.color });
      refresh(s);
    }
  }
  if (Math.hypot(s.x - s.chest.x, s.y - s.chest.y) < (s.mode === 'idolo' ? s.r + 10 : R + 13) && s.gems.every(g => g.got)) {
    s.state = 'won';
    s.events.push({ e: 'win' });
  }
}

function die(s, why) {
  if (s.state !== 'play') return;
  s.state = 'dead'; s.why = why;
  s.events.push({ e: 'die', why });
}

// un fotograma de 1/60 s. inp = {rot:-1..1, reel:-1|0|1, cut:bool}
function step(s, inp) { for (let k = 0; k < 4 && s.state === 'play'; k++) substep(s, inp); }

return { T, R, IDOL, ZP, ZON, zoneOn, AIR, GRAV, FUSE, SPIT_PERIOD, KIND, WORLDS, LEVELS, newGame, step, clone, solid, freeLen, usedLen, patrolPos, windAt };
})();

if (typeof module !== 'undefined') module.exports = SIM;
