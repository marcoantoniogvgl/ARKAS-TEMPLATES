/* ============================================================
   AYUDAS DE DIBUJO compartidas
   ============================================================ */
const U = (() => {
'use strict';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = x => x * x * (3 - 2 * x);
const lerpAng = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; };

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const rng = seed => { let s = (Math.abs(seed | 0) % 2147483646) + 1; return () => (s = (s * 48271) % 2147483647) / 2147483647; };
const hash = (a, b = 0, c = 0) => {
  let h = Math.imul((a | 0) + 17, 374761393) ^ Math.imul((b | 0) + 31, 668265263) ^ Math.imul((c | 0) + 7, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// ruido suave de una dimensión
const noise = (x, seed = 0) => { const i = Math.floor(x); return lerp(hash(i, seed), hash(i + 1, seed), smooth(x - i)); };

const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const alpha = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`;

function circ(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } }
function oval(g, x, y, rx, ry, a, fill) { g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), a, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } }
function poly(g, p, fill) { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } }
function box(g, x, y, w, h, r, fill) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); if (fill) { g.fillStyle = fill; g.fill(); } }
function ink(g, color, w) { g.strokeStyle = color; g.lineWidth = w; g.stroke(); }
function seg(g, x0, y0, x1, y1, color, w) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); ink(g, color, w); }
function lin(g, x0, y0, x1, y1, ...stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; }
function rad(g, x, y, r0, r1, ...stops) { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; }
// curva cerrada suave que pasa entre los puntos dados [x0,y0,x1,y1,...]
function blobPath(g, p) {
  const n = p.length / 2, mx = i => (p[2 * i] + p[2 * ((i + 1) % n)]) / 2, my = i => (p[2 * i + 1] + p[2 * ((i + 1) % n) + 1]) / 2;
  g.beginPath(); g.moveTo(mx(n - 1), my(n - 1));
  for (let i = 0; i < n; i++) g.quadraticCurveTo(p[2 * i], p[2 * i + 1], mx(i), my(i));
  g.closePath();
}
function sparkle(g, x, y, r, color) {
  g.fillStyle = color; g.beginPath(); g.moveTo(x, y - r);
  g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill();
}
const glows = {};
function glow(g, x, y, r, color, a = 1) {
  let s = glows[color];
  if (!s) {
    s = glows[color] = mk(96, 96); const c = s.getContext('2d');
    c.fillStyle = rad(c, 48, 48, 0, 48, `rgba(${color},1)`, `rgba(${color},.38)`, `rgba(${color},0)`); c.fillRect(0, 0, 96, 96);
  }
  if (a <= 0 || r <= 0) return;
  const prev = g.globalAlpha; g.globalAlpha = prev * clamp(a, 0, 1); g.drawImage(s, x - r, y - r, r * 2, r * 2); g.globalAlpha = prev;
}

return { TAU, clamp, lerp, smooth, lerpAng, mk, rng, hash, noise, rgb, mix, alpha, circ, oval, poly, box, ink, seg, lin, rad, blobPath, sparkle, glow };
})();
