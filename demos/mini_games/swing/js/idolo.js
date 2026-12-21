/* ============================================================
   LA ESTATUA DORADA, EL SACO CON LA BABA Y LAS ZONAS PROHIBIDAS
   ============================================================ */
const IDOLO = (() => {
'use strict';
const { TAU, clamp, lerp, lerpAng, mix, circ, oval, poly, box, ink, seg, lin, rad, sparkle, glow } = U;
const { T } = SIM;

const LINE = '#33200a';                                        // contorno del oro
const G = { hi: '#fffadc', light: '#ffe987', mid: '#f4b935', dark: '#c47d12', deep: '#7c4707' };
const SACK = { light: '#ecc98f', mid: '#c99f62', dark: '#8f6634', line: '#3b230d' };

/* ---------- la estatuilla: origen en su centro, la base apoya en y = +12,5 ---------- */
function plinth(g) {
  box(g, -11, 8.2, 22, 4.8, 2, lin(g, 0, 8, 0, 13, G.mid, G.deep)); ink(g, LINE, 1.8);
  seg(g, -8.4, 9.4, 8.4, 9.4, 'rgba(255,248,200,.8)', 1.1);
  poly(g, [0, 9.9, 1.5, 10.8, 0, 11.7, -1.5, 10.8], G.deep);
}
// gema tallada: color claro, color medio, color oscuro
function jewel(g, x, y, r, c1, c2, c3) {
  poly(g, [x, y - r, x + r * .9, y - r * .1, x, y + r, x - r * .9, y - r * .1], rad(g, x - r * .3, y - r * .4, r * .1, r * 1.4, c1, c2, c3)); ink(g, 'rgba(20,10,0,.85)', .7);
  circ(g, x - r * .32, y - r * .38, r * .22, 'rgba(255,255,255,.95)');
}
const NAMES = ['El jaguar dorado', 'El minero dorado', 'El búho de relojería', 'El duque dorado', 'El faraón dorado'];
const GEMS = [['#c9ffe0', '#28d37a', '#0a6b3c'], ['#d4ecff', '#3d9bff', '#123f9a'], ['#fff0b8', '#ffb02e', '#a35a00'], ['#ffd3da', '#ff3b5c', '#9a0f30'], ['#ffd3da', '#ff3b5c', '#9a0f30']];

/* ---------- 0: el jaguar dorado (templo) ---------- */
function jaguar(g, o) {
  const t = o.t || 0, look = o.look || 0, E = GEMS[0];
  plinth(g);
  // cola enroscada
  g.beginPath(); g.moveTo(6.4, 8); g.bezierCurveTo(13.6, 7.6, 14, -1.6, 9.6, -2.4); ink(g, LINE, 5.4);
  g.beginPath(); g.moveTo(6.4, 8); g.bezierCurveTo(13.6, 7.6, 14, -1.6, 9.6, -2.4); ink(g, G.mid, 3.2);
  circ(g, 9.6, -2.4, 1.7, G.dark); ink(g, LINE, 1);
  // cuerpo sentado
  g.beginPath(); g.moveTo(-5, -2.4); g.bezierCurveTo(-11, 2.4, -10, 8.8, -7, 8.8); g.lineTo(7, 8.8); g.bezierCurveTo(10, 8.8, 11, 2.4, 5, -2.4); g.closePath();
  g.fillStyle = lin(g, -10, 0, 10, 0, G.light, G.mid, G.dark); g.fill(); ink(g, LINE, 1.9);
  seg(g, -7.6, 1, -8.2, 6.6, 'rgba(255,252,215,.8)', 1.5);
  // rosetas
  for (const [x, y] of [[-5.6, 3], [-1.8, 5.4], [2.6, 2.8], [5.8, 6], [-3.6, .2], [.8, 7.4]]) { circ(g, x, y, 1.45, G.deep); circ(g, x, y, .5, G.light); }
  // patas delanteras
  for (const s of [-1, 1]) { oval(g, s * 3.2, 7.2, 2.5, 1.9, 0, G.light); ink(g, LINE, 1.2); seg(g, s * 3.2, 6.2, s * 3.2, 8.3, 'rgba(124,71,7,.5)', .6); }
  // orejas
  for (const s of [-1, 1]) {
    poly(g, [s * 3.2, -10.4, s * 6.9, -9.9, s * 6.6, -15.2], lin(g, 0, -15, 0, -9, G.light, G.mid)); ink(g, LINE, 1.6);
    poly(g, [s * 4.4, -10.7, s * 6.2, -10.5, s * 6.1, -13.3], G.deep);
  }
  // cabeza
  oval(g, 0, -6.2, 6.8, 5.7, 0, rad(g, -1.8, -8.6, 1, 8, G.hi, G.light, G.mid)); ink(g, LINE, 1.8);
  for (const [x, y, r] of [[-3.2, -10.2, .8], [3.2, -10.2, .8], [0, -11.2, .7], [-5.6, -6.4, .6], [5.6, -6.4, .6]]) circ(g, x, y, r, G.deep);
  // ojos de esmeralda
  for (const s of [-1, 1]) {
    const ex = s * 2.9 + look * .6, ey = -7;
    oval(g, ex, ey, 1.9, 1.5, s * -.25, rad(g, ex - .5, ey - .5, .1, 2.2, E[0], E[1], E[2])); ink(g, LINE, .9);
    oval(g, ex + look * .35, ey, .45, 1.1, 0, '#0b1d10');
    circ(g, ex - .6, ey - .6, .45, '#fff');
  }
  // hocico
  oval(g, 0, -3.8, 3.4, 2.3, 0, G.hi); ink(g, LINE, 1.1);
  poly(g, [-1.1, -5.2, 1.1, -5.2, 0, -3.9], '#6b2b12'); ink(g, LINE, .6);
  g.beginPath(); g.moveTo(0, -3.9); g.lineTo(0, -2.9); g.moveTo(-1.8, -2.1); g.quadraticCurveTo(0, -3.4, 1.8, -2.1); ink(g, '#4a2208', .8);
  for (const s of [-1, 1]) { seg(g, s * 2.6, -4, s * 6.8, -4.6, 'rgba(255,250,215,.85)', .55); seg(g, s * 2.6, -3.2, s * 6.6, -2.8, 'rgba(255,250,215,.85)', .55); }
  oval(g, -3.4, -10.6, 2, .8, -.5, 'rgba(255,255,235,.85)');
  const k = Math.pow(Math.max(0, Math.sin(t * 2.1 + 1)), 8);
  if (k > .02) sparkle(g, 6, -11, 3.2 * k, `rgba(255,255,255,${.5 + .5 * k})`);
}

/* ---------- 1: el minero dorado (mina) ---------- */
function minero(g, o) {
  const t = o.t || 0, look = o.look || 0, E = GEMS[1];
  plinth(g);
  // pico al hombro
  seg(g, -8.6, 9, 8.4, -9.2, LINE, 3.6); seg(g, -8.6, 9, 8.4, -9.2, '#b9812d', 2);
  g.beginPath(); g.moveTo(3.2, -10.6); g.quadraticCurveTo(9.4, -15.2, 13.6, -8.4); g.lineTo(11.6, -8); g.quadraticCurveTo(9, -11.6, 5.6, -8.4); g.closePath();
  g.fillStyle = lin(g, 3, -15, 13, -8, G.hi, G.light, G.dark); g.fill(); ink(g, LINE, 1.5);
  // cuerpo con peto y cinturón
  g.beginPath(); g.moveTo(-5.4, -1.2); g.lineTo(-8, 8.6); g.lineTo(8, 8.6); g.lineTo(5.4, -1.2); g.closePath();
  g.fillStyle = lin(g, -8, 0, 8, 0, G.light, G.mid, G.dark); g.fill(); ink(g, LINE, 1.9);
  seg(g, -3.2, -1, -3.8, 8.4, G.deep, 1.2); seg(g, 3.2, -1, 3.8, 8.4, G.deep, 1.2);
  box(g, -7.2, 4.4, 14.4, 2.2, .8, G.deep); ink(g, LINE, 1.1); box(g, -1.8, 4, 3.6, 3, .8, G.hi); ink(g, LINE, 1);
  // brazos y manos sobre el mango
  for (const s of [-1, 1]) { oval(g, s * 7.4, 3.2, 2.1, 3.6, s * .18, rad(g, s * 7, 2, .2, 4.6, G.light, G.mid, G.dark)); ink(g, LINE, 1.3); }
  circ(g, 6.2, -1.2, 1.8, G.light); ink(g, LINE, 1.1);
  // cara con barba
  g.beginPath(); g.moveTo(-5, -4.6); g.bezierCurveTo(-5.6, 1.4, -2, 3.6, 0, 3.6); g.bezierCurveTo(2, 3.6, 5.6, 1.4, 5, -4.6); g.closePath();
  g.fillStyle = lin(g, -5, 0, 5, 0, G.mid, G.dark); g.fill(); ink(g, LINE, 1.5);
  for (const dx of [-2.6, 0, 2.6]) seg(g, dx, -.8, dx * .8, 2.4, 'rgba(255,240,170,.5)', .6);
  oval(g, 0, -5.8, 4.6, 4.2, 0, rad(g, -1.4, -7.4, 1, 6.2, G.hi, G.light, G.mid)); ink(g, LINE, 1.4);
  oval(g, 0, -2.6, 4.4, 1.8, 0, G.dark); ink(g, LINE, 1); // bigote
  for (const s of [-1, 1]) {
    const ex = s * 1.9 + look * .5, ey = -6.2;
    circ(g, ex, ey, 1.35, rad(g, ex - .4, ey - .4, .1, 1.8, E[0], E[1], E[2])); ink(g, LINE, .7);
    circ(g, ex - .45, ey - .45, .4, '#fff');
    seg(g, ex - 1.4, ey - 1.9, ex + 1.4, ey - 2.2, 'rgba(42,22,4,.9)', .9);
  }
  poly(g, [-.7, -5, .7, -5, 0, -3.5], G.dark);
  // casco con farol
  g.beginPath(); g.moveTo(-7, -7.6); g.quadraticCurveTo(-7, -15.4, 0, -15.4); g.quadraticCurveTo(7, -15.4, 7, -7.6); g.lineTo(8.6, -6.8); g.lineTo(-8.6, -6.8); g.closePath();
  g.fillStyle = lin(g, -7, -15, 7, -7, G.hi, G.mid, G.dark); g.fill(); ink(g, LINE, 1.9);
  seg(g, -8.2, -6.9, 8.2, -6.9, 'rgba(255,250,215,.7)', 1);
  seg(g, 0, -15.2, 0, -8, 'rgba(124,71,7,.55)', 1.2);
  glow(g, 0, -11.2, 9, '255,236,150', .55 + .15 * Math.sin(t * 3));
  circ(g, 0, -11.2, 2.5, rad(g, -.5, -11.8, .2, 2.8, '#fff', '#fff3a8', '#e8a62a')); ink(g, LINE, 1.1);
  oval(g, -3.6, -13.2, 2.1, .8, -.7, 'rgba(255,255,235,.85)');
  const k = Math.pow(Math.max(0, Math.sin(t * 2.1 + 1)), 8);
  if (k > .02) sparkle(g, -5.6, -9.6, 3 * k, `rgba(255,255,255,${.5 + .5 * k})`);
}

/* ---------- 2: el búho de relojería (torre) ---------- */
function cog(g, x, y, r, teeth, fill) {
  g.beginPath();
  for (let i = 0; i < teeth * 2; i++) { const a = i * Math.PI / teeth, rr = i % 2 ? r * .74 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fillStyle = fill; g.fill(); ink(g, LINE, 1);
}
function buho(g, o) {
  const t = o.t || 0, look = o.look || 0, E = GEMS[2];
  plinth(g);
  // cuerpo de huevo
  oval(g, 0, 1.8, 8.8, 10.4, 0, lin(g, -9, 0, 9, 0, G.light, G.mid, G.dark)); ink(g, LINE, 1.9);
  // alas plegadas
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(s * 7.4, -3.6); g.bezierCurveTo(s * 11.6, 1, s * 10.4, 7.6, s * 6, 9); g.bezierCurveTo(s * 6, 4, s * 5.6, -.4, s * 7.4, -3.6); g.closePath();
    g.fillStyle = s > 0 ? G.dark : G.mid; g.fill(); ink(g, LINE, 1.3);
    for (let i = 0; i < 3; i++) seg(g, s * (6.2 + i * .9), 2 + i * 2.2, s * (9.2 - i * .4), 3 + i * 2, 'rgba(255,240,170,.6)', .7);
  }
  // pecho con engranaje
  oval(g, 0, 4, 5.2, 5.4, 0, rad(g, -1, 2, 1, 7, G.hi, G.light, G.mid)); ink(g, LINE, 1.2);
  const rot = t * .5;
  g.save(); g.translate(0, 4.2); g.rotate(rot); cog(g, 0, 0, 3.5, 8, G.deep); circ(g, 0, 0, 1.3, G.light); ink(g, LINE, .8); g.restore();
  for (const [x, y] of [[-3.2, 7.6], [3.2, 7.6]]) seg(g, x, y, x + (x > 0 ? 1 : -1) * .1, y + 1, LINE, 1);
  // orejas
  for (const s of [-1, 1]) { poly(g, [s * 3.4, -9.4, s * 8.2, -9.2, s * 7, -15.6], lin(g, 0, -15, 0, -9, G.light, G.mid)); ink(g, LINE, 1.6); seg(g, s * 5.6, -10.4, s * 6.4, -13.4, 'rgba(124,71,7,.6)', .8); }
  // cara con disco facial
  oval(g, 0, -5.6, 8, 5.9, 0, rad(g, -2, -8.2, 1, 9, G.hi, G.light, G.mid)); ink(g, LINE, 1.8);
  // ojos grandes: aro de latón, iris ámbar
  for (const s of [-1, 1]) {
    const ex = s * 3.7, ey = -5.8;
    circ(g, ex, ey, 3.6, lin(g, ex - 3, ey - 3, ex + 3, ey + 3, G.hi, G.dark)); ink(g, LINE, 1.3);
    circ(g, ex, ey, 2.7, '#fff6d8'); ink(g, 'rgba(124,71,7,.7)', .6);
    circ(g, ex + look * .5, ey, 2.15, rad(g, ex - .6 + look * .5, ey - .7, .2, 2.6, E[0], E[1], E[2]));
    circ(g, ex + look * .8, ey, 1.05, '#1b0e02');
    circ(g, ex - .5 + look * .5, ey - .8, .55, '#fff');
  }
  poly(g, [-1.1, -4.6, 1.1, -4.6, 0, -2], lin(g, 0, -5, 0, -2, G.hi, G.dark)); ink(g, LINE, 1);
  oval(g, -4.2, -10.4, 2.4, .9, -.35, 'rgba(255,255,235,.85)');
  const k = Math.pow(Math.max(0, Math.sin(t * 2.1 + 1)), 8);
  if (k > .02) sparkle(g, 6.2, -9.4, 3.2 * k, `rgba(255,255,255,${.5 + .5 * k})`);
}

/* ---------- 3: el duque dorado (palacio) ---------- */
function duque(g, o) {
  const t = o.t || 0, look = o.look || 0, E = GEMS[3];
  plinth(g);
  // capa
  g.beginPath(); g.moveTo(-6.4, -2.8); g.bezierCurveTo(-12.6, 2, -12, 8.8, -10.6, 8.8); g.lineTo(10.6, 8.8); g.bezierCurveTo(12, 8.8, 12.6, 2, 6.4, -2.8); g.closePath();
  g.fillStyle = lin(g, -12, 0, 12, 0, G.dark, G.mid, G.deep); g.fill(); ink(g, LINE, 1.9);
  for (let i = 0; i < 6; i++) circ(g, -9.5 + i * 3.8, 8, 1, G.hi);
  // túnica
  g.beginPath(); g.moveTo(-5, -2); g.lineTo(-6.6, 8.6); g.lineTo(6.6, 8.6); g.lineTo(5, -2); g.closePath();
  g.fillStyle = lin(g, -6, 0, 6, 0, G.light, G.mid, G.dark); g.fill(); ink(g, LINE, 1.7);
  seg(g, 0, -1.6, 0, 8.4, 'rgba(124,71,7,.55)', 1);
  for (const y of [1.2, 3.8, 6.4]) { circ(g, 0, y, .95, G.hi); ink(g, LINE, .6); }
  // cuello de armiño
  for (let i = -3; i <= 3; i++) { circ(g, i * 2, -2.4 + Math.abs(i) * .35, 1.75, G.hi); ink(g, LINE, .8); }
  // cara
  oval(g, 0, -6.6, 4.8, 5.2, 0, rad(g, -1.6, -8.6, 1, 7, G.hi, G.light, G.mid)); ink(g, LINE, 1.4);
  for (const s of [-1, 1]) {
    const ex = s * 2 + look * .5, ey = -7.2;
    circ(g, ex, ey, 1.2, rad(g, ex - .3, ey - .4, .1, 1.6, E[0], E[1], E[2])); ink(g, LINE, .7);
    circ(g, ex - .4, ey - .45, .35, '#fff');
    seg(g, ex - 1.5, ey - 1.8, ex + 1.5, ey - 2.2 - s * .3, 'rgba(42,22,4,.9)', .85);
  }
  poly(g, [-.6, -6, .6, -6, 0, -4.4], G.dark);
  // bigote enroscado
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(0, -3.9); g.bezierCurveTo(s * 2.4, -3, s * 5, -3.2, s * 5.8, -5); ink(g, LINE, 3);
    g.beginPath(); g.moveTo(0, -3.9); g.bezierCurveTo(s * 2.4, -3, s * 5, -3.2, s * 5.8, -5); ink(g, G.dark, 1.5);
    circ(g, s * 5.8, -5.3, .9, G.dark); ink(g, LINE, .6);
  }
  // corona con tres puntas y rubí
  g.beginPath(); g.moveTo(-5.6, -10.2); g.lineTo(-6.6, -16.2); g.lineTo(-3, -13.4); g.lineTo(0, -17.6); g.lineTo(3, -13.4); g.lineTo(6.6, -16.2); g.lineTo(5.6, -10.2); g.closePath();
  g.fillStyle = lin(g, -6, -17, 6, -10, G.hi, G.mid, G.dark); g.fill(); ink(g, LINE, 1.8);
  box(g, -5.8, -11, 11.6, 2.4, .8, G.dark); ink(g, LINE, 1.1);
  for (const [x, y] of [[-6.6, -16.4], [0, -17.9], [6.6, -16.4]]) { circ(g, x, y, 1.05, G.hi); ink(g, LINE, .8); }
  jewel(g, 0, -9.9, 1.8, E[0], E[1], E[2]);
  oval(g, -3.4, -14.4, 1.7, .7, -.7, 'rgba(255,255,235,.85)');
  const k = Math.pow(Math.max(0, Math.sin(t * 2.1 + 1)), 8);
  if (k > .02) sparkle(g, 4.6, -13.2, 3 * k, `rgba(255,255,255,${.5 + .5 * k})`);
}

// 4: el faraón dorado (cripta) — la de siempre
function faraon(g, o = {}) {
  const t = o.t || 0, look = o.look || 0, tone = o.tone ?? 1;
  plinth(g);

  // cuerpo
  g.beginPath();
  g.moveTo(-6, -2.6); g.quadraticCurveTo(-10, 3.4, -8.6, 8.6); g.lineTo(8.6, 8.6); g.quadraticCurveTo(10, 3.4, 6, -2.6); g.closePath();
  g.fillStyle = lin(g, -9, 0, 9, 0, G.light, G.mid, G.dark); g.fill(); ink(g, LINE, 1.9);
  seg(g, -6.9, .8, -7.5, 6.6, 'rgba(255,252,215,.8)', 1.6);
  seg(g, 7.2, 2, 7.6, 7, 'rgba(124,71,7,.35)', 1.6);

  // brazos cruzados sobre el pecho
  for (const s of [-1, 1]) {
    seg(g, s * 6.2, .4, -s * 3.2, 5.6, LINE, 5.4);
    seg(g, s * 6.2, .4, -s * 3.2, 5.6, s > 0 ? G.mid : G.light, 3.3);
    seg(g, s * 5.2, -.1, -s * 2.4, 4.4, 'rgba(255,252,215,.55)', .9);
    circ(g, -s * 3.6, 5.7, 1.9, s > 0 ? G.mid : G.light); ink(g, LINE, 1.1);
  }

  // collar ancho
  g.beginPath(); g.arc(0, -3.6, 6.7, .1 * Math.PI, .9 * Math.PI); ink(g, LINE, 4.6);
  g.beginPath(); g.arc(0, -3.6, 6.7, .1 * Math.PI, .9 * Math.PI); ink(g, G.light, 2.8);
  for (let i = 0; i < 5; i++) { const a = (.2 + i * .15) * Math.PI; circ(g, Math.cos(a) * 6.7, -3.6 + Math.sin(a) * 6.7, .85, i === 2 ? '#e6405e' : G.deep); }

  // tocado: cúpula y dos pliegues caídos
  g.beginPath();
  g.moveTo(-7.7, -6.6); g.quadraticCurveTo(-8.2, -14.9, 0, -14.9); g.quadraticCurveTo(8.2, -14.9, 7.7, -6.6);
  g.quadraticCurveTo(9.6, -3.4, 8.8, -.2); g.lineTo(5.3, -1.2); g.lineTo(5, -6.2);
  g.lineTo(-5, -6.2); g.lineTo(-5.3, -1.2); g.lineTo(-8.8, -.2); g.quadraticCurveTo(-9.6, -3.4, -7.7, -6.6); g.closePath();
  g.fillStyle = lin(g, -9, -14, 9, -1, G.light, G.mid, G.dark); g.fill(); ink(g, LINE, 1.9);
  for (let k = -3; k <= 3; k++) {
    const a = -Math.PI / 2 + k * .3;
    seg(g, Math.cos(a) * 5, -7.4 + Math.sin(a) * 5, Math.cos(a) * 7.8, -7.4 + Math.sin(a) * 7.5, 'rgba(124,71,7,.5)', .9);
  }
  for (const s of [-1, 1]) for (const y of [-4.9, -3.2, -1.7]) seg(g, s * 5.5, y, s * (8.4 + (y + 5) * .1), y - .1, 'rgba(124,71,7,.5)', .85);

  // cara
  g.beginPath(); g.ellipse(0, -6.5, 4.5, 5.2, 0, 0, TAU);
  g.fillStyle = rad(g, -1.5, -8.6, 1, 7, G.hi, G.light, G.mid); g.fill(); ink(g, LINE, 1.3);
  for (const s of [-1, 1]) {
    const ex = s * 1.95 + look * .55, ey = -7.1;
    oval(g, ex, ey, 1.6, 1.08, s * .12, '#2a1604');
    seg(g, ex + s * 1.4, ey - .1, ex + s * 3.1, ey - .7, '#2a1604', .95);
    circ(g, ex - .5, ey - .42, .44, '#fff');
    seg(g, ex - 1.5, ey - 2.1, ex + 1.5, ey - 2.4, 'rgba(42,22,4,.85)', .9);
  }
  seg(g, 0, -6.3, -.2, -4.9, 'rgba(124,71,7,.75)', .9);
  g.beginPath(); g.arc(0, -5.5, 1.8, .2 * Math.PI, .8 * Math.PI); ink(g, '#2a1604', 1);

  // rubí en la frente
  poly(g, [0, -13.9, 1.6, -12.2, 0, -10.5, -1.6, -12.2], rad(g, -.3, -12.6, .2, 2.2, '#ffd3da', '#ff3b5c', '#9a0f30')); ink(g, '#4a0614', .9);
  circ(g, -.45, -12.6, .42, '#fff');

  // brillos
  oval(g, -4.4, -12.1, 2.5, 1, -.72, 'rgba(255,255,235,.9)');
  seg(g, -7.4, -4.4, -7.8, -1.9, 'rgba(255,250,215,.75)', 1.2);
  const k = Math.pow(Math.max(0, Math.sin(t * 2.1 + 1)), 8);
  if (k > .02) sparkle(g, 5.6, -11.2, 3.4 * k, `rgba(255,255,255,${.5 + .5 * k})`);
}

const FIG = [jaguar, minero, buho, duque, faraon];
// kind = mundo (0..4); gold < 1 la dibuja como silueta sin descubrir
function figure(g, o = {}) {
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  FIG[o.kind ?? 4](g, o);
  g.restore();
}
const silCache = new Map();
function silhouette(g, kind, color = 'rgba(28,20,62,.92)', res = 8) {
  const key = kind + ':' + res + ':' + color; let c = silCache.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = 40 * res; c.height = 44 * res;
    const x = c.getContext('2d'); x.scale(res, res); x.translate(20, 22); figure(x, { kind, t: 0 });
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    silCache.set(key, c);
  }
  g.drawImage(c, -20, -22, 40, 44);
}

/* ---------- la estatua que se mueve (la protagonista de las salas sin cuerda) ---------- */
class Idol {
  constructor() { this.kind = 4; this.up = 0; this.lean = 0; this.look = 0; this.sq = 0; this.vsq = 0; this.wob = 0; this.vwob = 0; this.ground = 0; this.hurt = 0; }
  kick(nx, ny, p) { this.vsq += p * .0055; this.vwob += (nx >= 0 ? 1 : -1) * p * .004; }
  update(s, dt) {
    const grounded = s.contact;
    this.ground = clamp(this.ground + (grounded ? dt * 10 : -dt * 7), 0, 1);
    const target = grounded ? Math.atan2(s.nx, -s.ny) : -s.ang;          // apoya la base en el suelo o en la pared
    this.up = lerpAng(this.up, target, 1 - Math.exp(-dt * (grounded ? 18 : 5)));
    const c = Math.cos(this.up), sn = Math.sin(this.up), vt = s.vx * c + s.vy * sn;
    this.lean += (clamp(vt / 1700, -.15, .15) - this.lean) * Math.min(1, dt * 8);
    this.look += (clamp(vt / 150, -1, 1) - this.look) * Math.min(1, dt * 7);
    this.vsq += (-this.sq * 420 - this.vsq * 15) * dt; this.sq = clamp(this.sq + this.vsq * dt, -.12, .3);
    this.vwob += (-this.wob * 300 - this.vwob * 7.5) * dt; this.wob = clamp(this.wob + this.vwob * dt, -.45, .45);
  }
  draw(g, x, y, o) {
    const sc = o.scale ?? 1;
    g.save(); g.translate(x, y); g.rotate(this.up + this.wob + this.lean); g.scale(sc, sc);
    g.translate(0, 12.5); g.scale(1 + this.sq * .55, 1 - this.sq); g.translate(0, -12.5);
    figure(g, { t: o.t, look: this.look, kind: this.kind });
    g.restore();
  }
}

/* ---------- la estatua como premio sobre su pedestal (salas con cuerda) ----------
   origen en el centro de la casilla del premio; el suelo está en y = +13
   ready: 0 = enjaulada, 1 = libre · open: 0..1 al ganar */
function prize(g, ready, open, t, kind = 4) {
  const rd = clamp(ready, 0, 1);
  if (rd > .02) {
    glow(g, 0, -10, (50 + 6 * Math.sin(t * 4)) * rd, '255,198,70', .72 * rd);
    g.save(); g.translate(0, -10); g.rotate(t * .55);
    for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); poly(g, [-2.8, -44, 0, -9, 2.8, -44], `rgba(255,226,140,${.22 * rd})`); }
    g.restore();
  }
  g.save(); g.lineJoin = 'round';
  // pedestal de piedra
  box(g, -15, 4.6, 30, 8.4, [1, 1, 3, 3], lin(g, 0, 4.6, 0, 13, '#cfc7e0', '#6c6488')); ink(g, '#1d1838', 1.8);
  seg(g, -12, 9, 12, 9, 'rgba(29,24,56,.35)', 1);
  poly(g, [0, 6.6, 2.1, 8.8, 0, 11, -2.1, 8.8], 'rgba(255,214,110,.9)'); ink(g, '#5b3708', .8);
  box(g, -16.5, 2.2, 33, 3.4, 1.4, lin(g, 0, 2.2, 0, 5.6, '#f0eaff', '#a39cc0')); ink(g, '#1d1838', 1.6);
  // la estatua, que flota un poco cuando está libre y sube al ganar
  const rise = open * 15, bob = rd * Math.sin(t * 3) * 1.1;
  g.save(); g.translate(0, 2.4 - 12.5 * .88 - rise - rd * 2.5 - bob); g.scale(.88, .88);
  if (open > 0) g.rotate(Math.sin(open * Math.PI * 2) * .25);
  figure(g, { t, look: 0, kind });
  g.restore();
  if (rd > .3) {
    const k = Math.pow(Math.max(0, Math.sin(t * 2.6)), 10);
    if (k > .03) sparkle(g, 9, -22 - rise, 4.2 * k, `rgba(255,255,255,${.6 * rd + .4 * k})`);
  }
  // jaula con candado
  if (rd < .98) {
    g.save(); g.globalAlpha = 1 - rd; g.translate(0, -rd * 26);
    const bars = [-12.2, -4.1, 4.1, 12.2];
    for (const x of bars) { g.beginPath(); g.moveTo(x, 2.4); g.quadraticCurveTo(x * 1.04, -20, x * .2, -29); ink(g, '#1d1838', 3); }
    for (const x of bars) { g.beginPath(); g.moveTo(x, 2.4); g.quadraticCurveTo(x * 1.04, -20, x * .2, -29); ink(g, '#cdd3ee', 1.3); }
    g.beginPath(); g.ellipse(0, -19, 9.4, 2, 0, 0, Math.PI); ink(g, '#1d1838', 2.6); g.beginPath(); g.ellipse(0, -19, 9.4, 2, 0, 0, Math.PI); ink(g, '#aab2d6', 1.2);
    circ(g, 0, -30, 2.6, '#cdd3ee'); ink(g, '#1d1838', 1.4);
    box(g, -14.4, 1.4, 28.8, 2.6, 1.2, lin(g, 0, 1.4, 0, 4, '#cdd3ee', '#6f7699')); ink(g, '#1d1838', 1.5);
    g.beginPath(); g.arc(0, -3.4, 3.8, Math.PI, 0); ink(g, '#1d1838', 3.6); g.beginPath(); g.arc(0, -3.4, 3.8, Math.PI, 0); ink(g, '#e2e6fa', 1.9);
    box(g, -5.6, -3.4, 11.2, 8.6, 2.2, lin(g, -5, 0, 5, 0, '#ffe98c', '#c4861a')); ink(g, '#5b3708', 1.4);
    circ(g, 0, .1, 1.5, '#4a2a06'); poly(g, [-.7, .6, .7, .6, 1.2, 3.4, -1.2, 3.4], '#4a2a06');
    g.restore();
  }
  g.restore();
}

/* ---------- el saco con la baba que espera la estatua ----------
   origen en el centro de la casilla; o = {t, ready 0..1, cheer 0..1, side, mate: Jelly} */
function sack(g, o) {
  const t = o.t, rd = clamp(o.ready, 0, 1), cheer = o.cheer || 0, mate = o.mate;
  g.save(); g.rotate({ d: 0, u: Math.PI, l: Math.PI / 2, r: -Math.PI / 2 }[o.side || 'd']); g.lineJoin = 'round'; g.lineCap = 'round';
  if (rd > .02) {
    glow(g, 0, -8, (54 + 6 * Math.sin(t * 4)) * rd, '255,198,70', .6 * rd);
    g.save(); g.translate(0, -8); g.rotate(t * .5);
    for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); poly(g, [-2.6, -42, 0, -9, 2.6, -42], `rgba(255,226,140,${.2 * rd})`); }
    g.restore();
  }
  const open = rd > .45, e = clamp((rd - .45) / .55, 0, 1), nh = open ? lerp(6.5, 10.5, e) : 5, ny = open ? -10 : -12.4, ry = open ? lerp(1.6, 3.8, e) : 0;
  const body = (front) => {
    g.beginPath();
    g.moveTo(-nh, ny); g.quadraticCurveTo(-nh - 3.5, -4, -15.6, 4.6); g.quadraticCurveTo(-18, 14.6, -11, 19.4);
    g.quadraticCurveTo(0, 21.8, 11, 19.4); g.quadraticCurveTo(18, 14.6, 15.6, 4.6); g.quadraticCurveTo(nh + 3.5, -4, nh, ny);
    if (front) g.ellipse(0, ny, nh, ry, 0, 0, Math.PI); else g.closePath();
  };
  if (open) {                                                    // interior y borde de atrás
    g.beginPath(); g.ellipse(0, ny, nh, ry, 0, 0, TAU); g.fillStyle = rad(g, 0, ny, 0, nh, '#ffd98a', '#4a2a10', '#24130a'); g.fill();
    g.beginPath(); g.ellipse(0, ny, nh, ry, 0, Math.PI, TAU); ink(g, SACK.line, 4.4);
    g.beginPath(); g.ellipse(0, ny, nh, ry, 0, Math.PI, TAU); ink(g, SACK.light, 2.4);
    // la baba asoma, saluda y salta cuando ganas
    if (mate) {
      const pop = e * e * (3 - 2 * e), hop = cheer ? Math.abs(Math.sin(t * 9)) * 7 * cheer : 0;
      const by = lerp(ny + 11, ny - 5.5, pop) - hop;
      g.save(); g.beginPath(); g.rect(-30, -60, 60, 60 + ny + 1.5 + ry); g.clip();
      for (const s of [-1, 1]) {
        const wave = cheer ? -1 : (s > 0 ? Math.sin(t * 7) * .5 - .2 : 0), ex = s * 11.6, ey = by - 7 - 6 * (cheer ? 1.1 : s > 0 ? 1 : .35) + wave * 3;
        seg(g, s * 7, by - 1, ex, ey + 2, '#5a0b3d', 6.2); seg(g, s * 7, by - 1, ex, ey + 2, '#ff76b4', 4);
        circ(g, ex, ey, 3.3, '#ff76b4'); ink(g, '#5a0b3d', 1.5); circ(g, ex - 1, ey - 1, .9, 'rgba(255,255,255,.85)');
      }
      mate.happy = Math.max(mate.happy, cheer ? 1 : .08);
      mate.draw(g, null, 0, by, { t, ang: 0, air: 9, scale: .64 });
      g.restore();
    }
  }
  // cuerpo de arpillera
  body(open);
  g.fillStyle = lin(g, -17, 0, 17, 6, SACK.light, SACK.mid, SACK.dark); g.fill();
  g.save(); body(open); g.clip();
  for (let y = -12; y < 22; y += 3.2) seg(g, -20, y + Math.sin(y) * .3, 20, y - 1, 'rgba(90,52,16,.13)', .8);
  for (let x = -18; x < 20; x += 3.4) seg(g, x, -14, x + 1.2, 24, 'rgba(90,52,16,.1)', .8);
  oval(g, -9, 5, 3.6, 9, .22, 'rgba(255,248,215,.5)');
  g.beginPath(); g.ellipse(0, 22, 17, 5.5, 0, 0, TAU); g.fillStyle = 'rgba(60,32,8,.28)'; g.fill();
  // parche cosido con el signo del botín
  g.save(); g.translate(1, 7.6); g.rotate(-.07);
  box(g, -6.4, -5.8, 12.8, 11.6, 1.6, lin(g, 0, -6, 0, 6, '#f0d6a2', '#c9a064')); ink(g, SACK.line, 1.1);
  g.setLineDash([1.6, 1.4]); g.beginPath(); g.rect(-5.2, -4.6, 10.4, 9.2); ink(g, 'rgba(70,40,10,.7)', .7); g.setLineDash([]);
  g.font = "13px 'Lilita One', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#7c4707'; g.fillText('$', 0, .6);
  g.restore();
  g.restore();
  body(open); ink(g, SACK.line, 2);
  if (open) { g.beginPath(); g.ellipse(0, ny, nh, ry, 0, 0, Math.PI); ink(g, SACK.line, 4.4); g.beginPath(); g.ellipse(0, ny, nh, ry, 0, 0, Math.PI); ink(g, SACK.light, 2.4); }
  else {                                                         // cuello atado con una cuerda y un candado
    g.beginPath(); g.moveTo(-5.4, -12.2); g.lineTo(-8.8, -19.4); g.lineTo(-3.4, -16); g.lineTo(0, -21); g.lineTo(3.4, -16); g.lineTo(8.8, -19.4); g.lineTo(5.4, -12.2); g.closePath();
    g.fillStyle = lin(g, -9, -20, 9, -12, SACK.light, SACK.mid); g.fill(); ink(g, SACK.line, 1.8);
    box(g, -6.6, -14.2, 13.2, 3.8, 1.6, lin(g, 0, -14, 0, -10, '#8a4a22', '#4a230c')); ink(g, '#1d0e04', 1.4);
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 5.8, -12.4, 3.6, 2.2, s * .5, 0, TAU); ink(g, '#1d0e04', 2.6); g.beginPath(); g.ellipse(s * 5.8, -12.4, 3.6, 2.2, s * .5, 0, TAU); ink(g, '#b4682e', 1.4); }
    circ(g, 0, -12.2, 2.2, '#b4682e'); ink(g, '#1d0e04', 1.2);
    seg(g, 1, -11, 3.4, -4, '#1d0e04', 3.2); seg(g, 1, -11, 3.4, -4, '#b4682e', 1.6);
    seg(g, -1, -11, -3.2, -5, '#1d0e04', 3.2); seg(g, -1, -11, -3.2, -5, '#b4682e', 1.6);
    // ojitos que miran por una rendija
    const bl = Math.sin(t * .8) > .94;
    box(g, -6, -1.6, 12, 4.6, 2.3, '#24130a');
    if (!bl) for (const s of [-1, 1]) { circ(g, s * 2.8, .7, 1.7, '#fff'); circ(g, s * 2.8 + Math.sin(t * 1.3) * .5, .8, .9, '#24130a'); }
    else seg(g, -4.5, .7, 4.5, .7, '#fff', .8);
  }
  g.restore();
}

/* ---------- zonas prohibidas: un campo rojo entre emisores (los intermitentes se apagan y avisan antes de volver) ---------- */
function zones(g, s, t) {
  if (!s.zones || !s.zones.length) return;
  const wall = (x, y) => SIM.solid(s, x, y);
  const live = [], idle = [];
  for (const z of s.zones) {
    if (SIM.zoneOn(z, s.t)) live.push(z);
    else { const u = (s.t + z.off) % SIM.ZP, warn = SIM.ZP - u < .55 ? 1 - (SIM.ZP - u) / .55 : 0; idle.push({ z, warn }); }
  }
  const pulse = .5 + .5 * Math.sin(t * 3.4);
  // casillas apagadas: solo un contorno tenue (y un parpadeo justo antes de encenderse)
  for (const { z, warn } of idle) {
    const f = warn > 0 ? (Math.sin(t * 26) > 0 ? .5 + .4 * warn : .08) : .1;
    g.fillStyle = `rgba(255,70,100,${f * .55})`; g.fillRect(z.x, z.y, T, T);
    g.save(); g.strokeStyle = `rgba(255,110,130,${.22 + f * .6})`; g.lineWidth = 1.4; g.setLineDash([4, 5]); g.strokeRect(z.x + 1.5, z.y + 1.5, T - 3, T - 3); g.restore();
  }
  if (live.length) {
    const set = new Set(live.map(z => z.cx + ',' + z.cy)), has = (x, y) => set.has(x + ',' + y);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const z of live) { x0 = Math.min(x0, z.x); y0 = Math.min(y0, z.y); x1 = Math.max(x1, z.x + T); y1 = Math.max(y1, z.y + T); }
    g.save();
    g.beginPath(); for (const z of live) g.rect(z.x, z.y, T, T); g.clip();
    g.fillStyle = `rgba(88,0,26,${.5 + .06 * pulse})`; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (const z of live) {
      const f = g.createLinearGradient(0, z.y, 0, z.y + T);
      f.addColorStop(0, 'rgba(255,64,92,.08)'); f.addColorStop(.5, `rgba(255,64,92,${.2 + .1 * pulse})`); f.addColorStop(1, 'rgba(255,64,92,.08)');
      g.fillStyle = f; g.fillRect(z.x, z.y, T, T);
    }
    const gap = 15, off = (t * 16) % gap, h = y1 - y0;
    g.lineWidth = 5.2; g.strokeStyle = 'rgba(255,92,112,.23)'; g.beginPath();
    for (let x = x0 - h - gap; x < x1 + gap; x += gap) { g.moveTo(x + off, y1); g.lineTo(x + off + h, y0); }
    g.stroke();
    g.lineWidth = 1; g.strokeStyle = 'rgba(255,196,204,.2)'; g.beginPath();
    for (let x = x0 - h - gap; x < x1 + gap; x += gap) { g.moveTo(x + off + 3.4, y1); g.lineTo(x + off + h + 3.4, y0); }
    g.stroke();
    for (const z of live) {
      const p = ((t * .9 + (z.cx * 7 + z.cy * 13) % 10 * .1) % 1);
      g.fillStyle = `rgba(255,214,220,${.45 * Math.sin(p * Math.PI)})`; g.fillRect(z.x, z.y + p * T - 1, T, 2);
    }
    g.restore();
    g.save(); g.lineCap = 'round';
    const edges = [];
    for (const z of live) {
      const cx = z.cx, cy = z.cy;
      if (!has(cx, cy - 1) && !wall(cx, cy - 1)) edges.push([z.x, z.y, z.x + T, z.y]);
      if (!has(cx, cy + 1) && !wall(cx, cy + 1)) edges.push([z.x, z.y + T, z.x + T, z.y + T]);
      if (!has(cx - 1, cy) && !wall(cx - 1, cy)) edges.push([z.x, z.y, z.x, z.y + T]);
      if (!has(cx + 1, cy) && !wall(cx + 1, cy)) edges.push([z.x + T, z.y, z.x + T, z.y + T]);
    }
    g.globalCompositeOperation = 'lighter';
    g.beginPath(); for (const e of edges) { g.moveTo(e[0], e[1]); g.lineTo(e[2], e[3]); }
    g.lineWidth = 7; g.strokeStyle = `rgba(255,40,70,${.2 + .1 * pulse})`; g.stroke();
    g.globalCompositeOperation = 'source-over';
    g.beginPath(); for (const e of edges) { g.moveTo(e[0], e[1]); g.lineTo(e[2], e[3]); }
    g.lineWidth = 2.2; g.strokeStyle = '#ff5d73'; g.setLineDash([7, 5]); g.lineDashOffset = -t * 22; g.stroke(); g.setLineDash([]);
    g.lineWidth = .9; g.strokeStyle = '#ffe3e6'; g.stroke();
    g.restore();
  }
  // emisores en las paredes que tocan el campo (apagados cuando el campo está apagado)
  for (const z of s.zones) {
    const on = SIM.zoneOn(z, s.t);
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      if (!wall(z.cx + dx, z.cy + dy)) continue;
      const mx = z.x + T / 2 + dx * (T / 2 - 1.6), my = z.y + T / 2 + dy * (T / 2 - 1.6);
      g.save(); g.translate(mx, my); g.rotate(Math.atan2(dy, dx) + Math.PI / 2);
      box(g, -8, -3.6, 16, 6, 2.2, lin(g, 0, -4, 0, 2, '#6f6788', '#2b2347')); ink(g, '#120c26', 1.4);
      circ(g, 0, -.4, 2.1, on ? `rgba(255,${70 + 90 * pulse | 0},${96 + 60 * pulse | 0},1)` : '#5a2a3c'); ink(g, '#2a0612', .8);
      if (on) circ(g, -.6, -1, .6, '#fff');
      g.restore();
    }
  }
}

/* icono de la novedad «zonas prohibidas» (centrado, caja de 44 × 44) */
function zoneIcon(g, ghost) {
  g.save(); g.lineJoin = 'round'; if (ghost) g.globalAlpha = .55;
  g.beginPath(); g.rect(-15, -12, 30, 24); g.fillStyle = '#4a0a22'; g.fill();
  g.save(); g.beginPath(); g.rect(-15, -12, 30, 24); g.clip();
  g.lineWidth = 4.4; g.strokeStyle = 'rgba(255,92,112,.5)'; g.beginPath();
  for (let x = -40; x < 30; x += 10) { g.moveTo(x, 14); g.lineTo(x + 28, -14); }
  g.stroke();
  g.fillStyle = rad(g, 0, 0, 0, 22, 'rgba(255,120,140,.45)', 'rgba(255,60,90,0)'); g.fillRect(-15, -12, 30, 24);
  g.restore();
  g.beginPath(); g.moveTo(-15, -12); g.lineTo(15, -12); g.moveTo(-15, 12); g.lineTo(15, 12); g.lineWidth = 2.4; g.strokeStyle = '#ff5d73'; g.stroke();
  for (const s of [-1, 1]) { box(g, s * 17.4 - 3.4, -7, 6.8, 14, 2.2, lin(g, 0, -7, 0, 7, '#6f6788', '#2b2347')); ink(g, '#120c26', 1.4); circ(g, s * 17.4, 0, 2, '#ff6a82'); }
  g.restore();
}

return { figure, silhouette, Idol, prize, sack, zones, zoneIcon, G, NAMES, GEMS };
})();
