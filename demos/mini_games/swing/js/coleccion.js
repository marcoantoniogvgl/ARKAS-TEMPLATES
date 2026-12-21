/* ============================================================
   LA COLECCIÓN: la vitrina con las cinco estatuillas doradas
   Se abre entre un mundo y el siguiente (la estatuilla nueva baja a su
   hornacina) y también desde la portada y el mapa de salas.
   ============================================================ */
const COLECCION = (() => {
'use strict';
const { TAU, clamp, smooth, mk, circ, oval, box, ink, lin, rad, sparkle, glow } = U;

const N = 5, NW = 150, NH = 262, PW = 116, PH = 34, S = 4.3;   // hornacina, pedestal y tamaño de la estatuilla
const ROMANO = ['I', 'II', 'III', 'IV', 'V'];
const TEXTOS = [
  'Guardián del templo del musgo. Sus ojos son dos esmeraldas.',
  'Lleva siglos picando oro. Sus ojos son dos zafiros.',
  'Cuenta las horas con un reloj en el pecho. Sus ojos son de ámbar.',
  'Un noble con corona y bigote. Sus ojos son dos rubíes.',
  'El guardián de la cripta dorada. Lleva tres mil años esperando a un ladrón con buena puntería.',
];
const T_CAE = .9, T_TOCA = 2.3, T_TEXTO = 2.65, T_BOTON = 3.6;       // hitos de la animación, en segundos
const CONFETI = ['#ffc44d', '#ff70b0', '#5ff0dc', '#9a86ff', '#fff3e4', '#ffe08a'];

let ui = null, cv = null, c = null;
let abierta = false, raf = 0, ultimo = 0, tt = 0, reloj = 0;
let lay = null, fondo = null, fondoKey = '';
let modo = { nuevo: -1, final: false, fin: null };
let tiene = [false, false, false, false, false];
let elegida = -1, salto = [9, 9, 9, 9, 9], ev = {}, parts = [], sacudida = 0, sobre = -1, ultimoSon = -1;
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- disposición: cinco en fila, o tres y dos en pantallas estrechas ---------- */
function disposicion(alta) {
  const n = [];
  if (!alta) {
    const x0 = (900 - (N * NW + (N - 1) * 22)) / 2;
    for (let i = 0; i < N; i++) n.push({ x: x0 + i * (NW + 22), y: 38 });
    return { alta, W: 900, H: 384, n };
  }
  const x1 = (560 - (3 * NW + 2 * 28)) / 2, x2 = (560 - (2 * NW + 28)) / 2, y2 = 38 + NH + 12 + 32 + 30;
  for (let i = 0; i < 3; i++) n.push({ x: x1 + i * (NW + 28), y: 38 });
  for (let i = 0; i < 2; i++) n.push({ x: x2 + i * (NW + 28), y: y2 });
  return { alta, W: 560, H: y2 + NH + 12 + 32 + 38, n };
}
const centro = i => { const p = lay.n[i]; return { x: p.x + NW / 2, y: p.y, pie: p.y + NH - 8 - PH }; };
const arco = (g, x, y, w, h) => { const r = w / 2; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + r); g.arc(x + r, y + r, r, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); };

/* ---------- la pared de la vitrina (se dibuja una vez por tamaño) ---------- */
function pared(g, W, H) {
  g.fillStyle = lin(g, 0, 0, 0, H, '#1f1556', '#140d3b', '#0c0827'); g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,196,77,.06)'; g.lineWidth = 1.2;
  for (let y = -20; y < H + 40; y += 40) for (let x = (y / 40 & 1) ? 0 : 20; x < W + 40; x += 40) {
    g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x + 20, y); g.lineTo(x, y + 20); g.lineTo(x - 20, y); g.closePath(); g.stroke();
  }
  g.fillStyle = rad(g, W / 2, H * .42, W * .15, W * .72, 'rgba(120,86,220,.22)', 'rgba(120,86,220,0)'); g.fillRect(0, 0, W, H);
  g.fillStyle = rad(g, W / 2, H / 2, Math.min(W, H) * .5, Math.max(W, H) * .8, 'rgba(0,0,0,0)', 'rgba(3,1,12,.55)'); g.fillRect(0, 0, W, H);
  box(g, 7, 7, W - 14, H - 14, 24); ink(g, '#0d0828', 11);
  box(g, 7, 7, W - 14, H - 14, 24); ink(g, lin(g, 0, 0, 0, H, '#fff2b8', '#ffc44d', '#c27a12', '#ffd86b', '#a35f0b'), 6.5);
  box(g, 14.5, 14.5, W - 29, H - 29, 18); ink(g, 'rgba(255,242,190,.28)', 1.6);
  for (const [x, y] of [[20, 20], [W - 20, 20], [20, H - 20], [W - 20, H - 20]]) { circ(g, x, y, 4.2, rad(g, x - 1, y - 1, .5, 5, '#fff6c2', '#ffc44d', '#a35f0b')); ink(g, '#5e340a', 1.2); }
}
function preparaFondo() {
  const key = lay.W + 'x' + cv.width;
  if (fondo && fondoKey === key) return;
  fondoKey = key; fondo = mk(cv.width, cv.height);
  const g = fondo.getContext('2d'); g.setTransform(cv.width / lay.W, 0, 0, cv.width / lay.W, 0, 0);
  pared(g, lay.W, lay.H);
}

/* ---------- una hornacina con su pedestal y su placa ---------- */
function nombreCorto(i) { return IDOLO.NAMES[i]; }
function nicho(i, estado) {   // estado: 'oro' | 'sombra' | 'vacio'
  const { x, y } = lay.n[i], cx = x + NW / 2, p = centro(i), oro = estado === 'oro', lit = estado !== 'sombra';
  // fondo de la hornacina
  arco(c, x, y, NW, NH);
  c.fillStyle = lit ? rad(c, cx, y + 120, 6, 200, '#8a6ce6', '#42309c', '#170f48') : rad(c, cx, y + 120, 6, 200, '#2c2174', '#171043', '#0a0726');
  c.fill();
  c.save(); arco(c, x, y, NW, NH); c.clip();
  for (let k = 0; k < 10; k++) { c.fillStyle = k & 1 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.035)'; c.fillRect(x + k * NW / 10, y, NW / 10, NH); }
  if (lit) {                                   // foco de luz desde arriba
    c.globalCompositeOperation = 'lighter';
    c.beginPath(); c.moveTo(cx - 12, y); c.lineTo(cx + 12, y); c.lineTo(cx + NW * .5, p.pie + PH); c.lineTo(cx - NW * .5, p.pie + PH); c.closePath();
    c.fillStyle = lin(c, 0, y, 0, p.pie, 'rgba(255,236,170,.26)', 'rgba(255,220,130,.04)'); c.fill();
    glow(c, cx, p.pie - 60, 118, '255,222,140', .3 + .06 * Math.sin(reloj * 2 + i));
    c.globalCompositeOperation = 'source-over';
  }
  c.fillStyle = lin(c, 0, y + NH - 90, 0, y + NH, 'rgba(0,0,0,0)', 'rgba(0,0,0,.5)'); c.fillRect(x, y + NH - 90, NW, 90);
  arco(c, x, y, NW, NH); ink(c, 'rgba(4,2,16,.6)', 20);                                 // sombra interior del arco
  c.restore();
  arco(c, x, y, NW, NH); ink(c, '#0d0828', 9);
  arco(c, x, y, NW, NH); ink(c, lin(c, x, y, x, y + NH, '#fff2b8', '#ffc44d', '#b36f10'), 5);
  arco(c, x + 5, y + 5, NW - 10, NH - 5); ink(c, 'rgba(255,242,190,.2)', 1.3);

  // pedestal de mármol
  const px = cx - PW / 2, suelo = p.pie + PH;
  box(c, px - 9, suelo - 11, PW + 18, 11, 3, lin(c, px, 0, px + PW, 0, '#d7c9a3', '#f1e6c6', '#a99a74')); ink(c, '#4a3a22', 2);
  box(c, px, p.pie, PW, PH - 9, 4, lin(c, px, 0, px + PW, 0, '#ece1c2', '#fff7e0', '#b7a77f')); ink(c, '#4a3a22', 2);
  oval(c, cx, p.pie + .5, PW / 2 - 2, 4.5, 0, '#fffbe9'); ink(c, '#8a7a52', 1.2);
  seg2(px + 8, p.pie + 12, px + PW - 8, p.pie + 12, 'rgba(160,140,100,.5)', 1.2);

  // la estatuilla (o su sombra)
  if (estado === 'sombra') {
    const s = S * 1.05, my = p.pie - 13 * S - 4;
    c.save(); c.translate(cx, my); c.scale(s, s); IDOLO.silhouette(c, i, 'rgba(170,150,255,.34)'); c.restore();
    c.save(); c.translate(cx, my); c.scale(S, S); IDOLO.silhouette(c, i, 'rgba(9,5,30,.96)'); c.restore();
    c.font = "400 " + (Math.round(40) | 0) + "px 'Lilita One', Impact, sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 6; c.strokeStyle = 'rgba(9,5,30,.9)'; c.strokeText('?', cx, my + 8);
    c.fillStyle = 'rgba(255,196,77,.62)'; c.fillText('?', cx, my + 8);
  } else if (oro) estatua(i, 0, 0, 0, 1);

  // la placa con el nombre
  const pw = NW - 4, ph = 31, qx = x + 2, qy = y + NH + 12;
  box(c, qx, qy, pw, ph, 9, lit ? lin(c, 0, qy, 0, qy + ph, '#ffe595', '#ffc33d', '#d98f17') : lin(c, 0, qy, 0, qy + ph, '#3b2f82', '#251b5c'));
  ink(c, lit ? '#5e340a' : '#4b3d9a', 2.5);
  box(c, qx + 3, qy + 3, pw - 6, 7, 4, lit ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.07)');
  const txt = lit ? nombreCorto(i) : 'Mundo ' + ROMANO[i];
  let tam = lay.alta ? 18 : 16; c.font = `400 ${tam}px 'Lilita One', Impact, sans-serif`;
  while (c.measureText(txt).width > pw - 16 && tam > 9) c.font = `400 ${--tam}px 'Lilita One', Impact, sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = lit ? '#4a2806' : '#8c7bd2'; c.fillText(txt, x + NW / 2, qy + ph / 2 + 1);
  c.textBaseline = 'alphabetic';
  // selección
  if (i === elegida && estado === 'oro' && (modo.nuevo < 0 || ev.boton)) {
    arco(c, x - 7, y - 7, NW + 14, NH + 7); c.setLineDash([7, 7]); c.lineDashOffset = -reloj * 14; ink(c, 'rgba(255,243,228,.85)', 2.4); c.setLineDash([]);
  }
}
function seg2(x0, y0, x1, y1, col, w) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); ink(c, col, w); }

// una estatuilla dorada sobre su pedestal (con salto, balanceo y aplastamiento opcionales)
function estatua(i, dx, dy, rot, sq) {
  const p = centro(i), s = salto[i];
  let hop = 0, sqs = sq;
  if (s < 1.1) { hop = Math.abs(Math.sin(s * 9.5)) * 26 * Math.exp(-s * 3.2); sqs *= 1 - .08 * Math.exp(-s * 6) * Math.cos(s * 22); }
  c.save();
  c.translate(p.x + dx, p.pie + 1 + dy - hop);
  c.rotate(rot); c.scale(1 / sqs, sqs);
  c.translate(0, -13 * S);
  c.scale(S, S);
  const resp = 1 + .012 * Math.sin(reloj * 1.7 + i * 1.3);
  c.scale(1 / resp, resp);
  IDOLO.figure(c, { kind: i, t: reloj + i * 2.1, look: Math.sin(reloj * .6 + i * 1.9) });
  c.restore();
}

/* ---------- partículas ---------- */
function impacto() {
  const i = modo.nuevo, p = centro(i), x = p.x, y = p.pie - 6;
  sacudida = 1;
  for (let k = 0; k < 26; k++) {
    const a = -Math.PI * (.06 + .88 * Math.random()), v = 170 + Math.random() * 330;
    parts.push({ k: 'chispa', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1 + Math.random() * .8, max: 1.8, r: 2.4 + Math.random() * 3.4, col: Math.random() < .3 ? '#fff6c2' : '#ffd24d' });
  }
  for (let k = 0; k < 9; k++) {
    const a = -Math.PI * (.14 + .72 * Math.random()), v = 190 + Math.random() * 260;
    parts.push({ k: 'moneda', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 2.2, max: 2.2, ang: Math.random() * TAU, giro: 8 + Math.random() * 8, tam: 8 + Math.random() * 3 });
  }
  parts.push({ k: 'anillo', x, y: p.pie - 40, vida: .75, max: .75, de: 20, a: 230 });
  parts.push({ k: 'anillo', x, y: p.pie - 40, vida: .75, max: .75, de: 12, a: 150, espera: .12 });
}
function confeti(n) {
  for (let k = 0; k < n; k++) parts.push({ k: 'confeti', x: Math.random() * lay.W, y: -14 - Math.random() * 60, vx: (Math.random() - .5) * 60, vy: 120 + Math.random() * 150, ang: Math.random() * TAU, giro: (Math.random() - .5) * 12, fase: Math.random() * TAU, col: CONFETI[Math.random() * CONFETI.length | 0], vida: 9, max: 9, w: 6 + Math.random() * 5 });
}
function mover(dt) {
  // brillos sueltos sobre las estatuillas ya conseguidas
  for (let i = 0; i < N; i++) {
    if (!visible(i) || Math.random() > dt * 1.1) continue;
    const p = centro(i);
    parts.push({ k: 'brillo', x: p.x + (Math.random() - .5) * 90, y: p.pie - 13 * S - 44 + Math.random() * 100 - 30, vida: .85, max: .85, r: 4 + Math.random() * 5 });
  }
  if (modo.final && tt > T_TOCA && tt < T_TOCA + 4.5) confeti(Math.ceil(dt * 60));
  for (let i = parts.length - 1; i >= 0; i--) {
    const q = parts[i];
    if (q.espera > 0) { q.espera -= dt; continue; }
    q.vida -= dt;
    if (q.k === 'chispa') { q.vy += 950 * dt; q.vx *= 1 - dt * .7; q.x += q.vx * dt; q.y += q.vy * dt; }
    else if (q.k === 'moneda') {
      q.vy += 1250 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.ang += q.giro * dt;
      const piso = lay.n[modo.nuevo >= 0 ? modo.nuevo : 0].y + NH - 14;
      if (q.y > piso && q.vy > 0) { q.y = piso; q.vy *= -.42; q.vx *= .7; q.giro *= .6; }
    } else if (q.k === 'confeti') { q.fase += dt * 3; q.x += (q.vx + Math.sin(q.fase) * 40) * dt; q.y += q.vy * dt; q.ang += q.giro * dt; if (q.y > lay.H + 20) q.vida = 0; }
    if (q.vida <= 0) parts.splice(i, 1);
  }
}
function dibujaParts() {
  for (const q of parts) {
    if (q.espera > 0) continue;
    const f = clamp(q.vida / q.max, 0, 1);
    if (q.k === 'chispa') { c.globalAlpha = Math.min(1, f * 2.2); sparkle(c, q.x, q.y, q.r * (1.2 + f), q.col); }
    else if (q.k === 'brillo') { const s = Math.sin(f * Math.PI); c.globalAlpha = s; sparkle(c, q.x, q.y, q.r * (.4 + s), '#fffbe0'); }
    else if (q.k === 'anillo') { const u = 1 - f; c.globalAlpha = (1 - u) * .9; circ(c, q.x, q.y, q.de + u * q.a); ink(c, '#ffe58a', 7 * (1 - u) + 1); }
    else if (q.k === 'moneda') {
      const w = Math.abs(Math.cos(q.ang)); c.globalAlpha = Math.min(1, f * 3);
      oval(c, q.x, q.y, q.tam * Math.max(.16, w), q.tam, 0, '#ffcb4a'); ink(c, '#7c4707', 1.8);
      oval(c, q.x - q.tam * .18 * w, q.y - q.tam * .22, q.tam * .3 * Math.max(.16, w), q.tam * .45, 0, 'rgba(255,250,210,.8)');
    } else if (q.k === 'confeti') {
      c.globalAlpha = Math.min(1, f * 4); c.save(); c.translate(q.x, q.y); c.rotate(q.ang); c.scale(1, Math.cos(q.fase * 2));
      c.fillStyle = q.col; c.fillRect(-q.w / 2, -q.w * .3, q.w, q.w * .6); c.restore();
    }
    c.globalAlpha = 1;
  }
}

/* ---------- la animación de la estatuilla nueva ---------- */
function nuevaEstatua() {
  const i = modo.nuevo, p = centro(i);
  if (tt < T_CAE) return;
  let dy, rot = 0, sq = 1;
  if (tt < T_TOCA) {
    const u = (tt - T_CAE) / (T_TOCA - T_CAE), e = Math.pow(u, 1.7);
    dy = -(1 - e) * (p.pie + 150); rot = Math.sin(u * 10) * .16 * (1 - u * .6);
    // la cuerda de la baba, que la baja desde arriba
    const hy = p.pie + dy - 13 * S - 17 * S;
    c.strokeStyle = 'rgba(255,230,160,.9)'; c.lineWidth = 2.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(p.x, -12); c.quadraticCurveTo(p.x + Math.sin(u * 9) * 14, hy * .5, p.x + Math.sin(rot) * 4, hy); c.stroke();
    glow(c, p.x, p.pie + dy - 13 * S, 80 + 40 * u, '255,225,140', .35 * u);
  } else {
    const d = tt - T_TOCA;
    if (d > 1.4) return;
    dy = -Math.abs(Math.sin(d * 12)) * 10 * Math.exp(-d * 6.5); sq = 1 - .22 * Math.exp(-d * 8) * Math.cos(d * 24); rot = Math.sin(d * 20) * .05 * Math.exp(-d * 6);
    const fl = Math.exp(-d * 5);
    glow(c, p.x, p.pie - 60, 230, '255,246,205', fl);
    // la cuerda se recoge hacia arriba
    if (d < .5) {
      const hy = p.pie - 13 * S - 17 * S - (d / .5) * (d / .5) * (p.pie + 80);
      c.strokeStyle = `rgba(255,230,160,${1 - d * 2})`; c.lineWidth = 2.2; c.beginPath(); c.moveTo(p.x, -12); c.quadraticCurveTo(p.x + Math.sin(d * 40) * 8, hy * .5, p.x, hy); c.stroke();
    }
  }
  estatua(i, 0, dy, rot, sq);
}

/* ---------- dibujo de cada fotograma ---------- */
function visible(i) { return tiene[i] && !(i === modo.nuevo && tt < T_TOCA + 1.4); }
function dibuja(dt) {
  const k = cv.width / lay.W;
  c.setTransform(k, 0, 0, k, 0, 0);
  c.clearRect(0, 0, lay.W, lay.H);
  c.save();
  if (sacudida > 0) { sacudida = Math.max(0, sacudida - dt * 3.2); c.translate((Math.random() - .5) * 7 * sacudida, (Math.random() - .5) * 7 * sacudida); }
  c.drawImage(fondo, 0, 0, lay.W, lay.H);
  for (let i = 0; i < N; i++) {
    const nueva = i === modo.nuevo;
    nicho(i, !tiene[i] || (nueva && tt < T_TOCA) ? 'sombra' : (nueva && tt < T_TOCA + 1.4 ? 'vacio' : 'oro'));
  }
  if (modo.nuevo >= 0) {
    const dim = (smooth(clamp(tt / .5, 0, 1)) * .82) * (1 - smooth(clamp((tt - T_BOTON) / .7, 0, 1)));
    const p = centro(modo.nuevo);
    if (dim > 0) { c.fillStyle = rad(c, p.x, p.pie - 80, 70, Math.max(lay.W, lay.H) * .62, 'rgba(3,1,14,0)', `rgba(3,1,14,${dim})`); c.fillRect(0, 0, lay.W, lay.H); }
    const foco = smooth(clamp((tt - .45) / .7, 0, 1)) * (1 - smooth(clamp((tt - T_BOTON) / .7, 0, 1)));
    if (foco > 0) {    // cono de luz sobre la hornacina elegida
      c.save(); c.globalCompositeOperation = 'lighter';
      c.beginPath(); c.moveTo(p.x - 20, 0); c.lineTo(p.x + 20, 0); c.lineTo(p.x + 110, p.pie + PH); c.lineTo(p.x - 110, p.pie + PH); c.closePath();
      c.fillStyle = lin(c, 0, 0, 0, p.pie + PH, `rgba(255,240,190,${.34 * foco})`, `rgba(255,225,150,${.1 * foco})`); c.fill();
      c.restore();
    }
    nuevaEstatua();
    if (tt > T_TOCA + 1.4) glow(c, p.x, p.pie - 70, 150, '255,214,110', .16 + .1 * Math.sin(reloj * 3));
  }
  if (modo.final && tt > T_TOCA + .5) for (let i = 0; i < N; i++) { const p = centro(i); glow(c, p.x, p.pie - 70, 135, '255,214,110', .1 + .08 * Math.sin(reloj * 3 + i)); }
  dibujaParts();
  c.restore();
}

/* ---------- tamaño del lienzo ---------- */
function ajusta(forzar) {
  const alta = ui.pantalla.clientWidth < 640 || ui.pantalla.clientWidth / Math.max(1, ui.pantalla.clientHeight) < .95;
  if (!lay || lay.alta !== alta) lay = disposicion(alta);
  const resto = ui.vitrina.offsetHeight - cv.offsetHeight;
  const maxH = Math.max(160, ui.pantalla.clientHeight - resto - 44);
  const ancho = Math.max(220, Math.min(ui.vitrina.clientWidth || 600, maxH * lay.W / lay.H, 940));
  const css = Math.round(ancho), cssH = Math.round(ancho * lay.H / lay.W), dpr = Math.min(devicePixelRatio || 1, 2.5);
  const px = Math.round(css * dpr);
  cv.style.width = css + 'px'; cv.style.height = cssH + 'px';
  if (forzar || cv.width !== px) { cv.width = px; cv.height = Math.round(px * lay.H / lay.W); }
  preparaFondo();
}

/* ---------- textos de la pantalla ---------- */
function textos() {
  const n = tiene.filter(Boolean).length, i = modo.nuevo;
  const mostrar = (t, sub, nombre, texto) => { ui.titulo.textContent = t; ui.sub.textContent = sub; ui.nombre.textContent = nombre; ui.texto.textContent = texto; };
  if (i >= 0) {
    if (modo.final) mostrar('¡Colección completa!', 'Has reunido las cinco estatuillas doradas.', IDOLO.NAMES[i], TEXTOS[i]);
    else mostrar('¡Estatuilla nueva!', `Mundo ${ROMANO[i]} completado · ${n} de ${N} estatuillas`, IDOLO.NAMES[i], TEXTOS[i]);
  } else {
    mostrar('Tu colección', `${n} de ${N} estatuillas · Toca una para verla`, '', n ? 'Cada mundo esconde una estatuilla dorada.' : 'Supera el último pasillo de cada mundo para conseguir su estatuilla dorada.');
    if (elegida >= 0) elige(elegida, true);
  }
}
function elige(i, mudo) {
  elegida = i;
  if (tiene[i]) { ui.nombre.textContent = IDOLO.NAMES[i]; ui.texto.textContent = TEXTOS[i]; if (!mudo) salto[i] = 0; }
  else {
    let fin = -1; SIM.LEVELS.forEach((L, j) => { if (L.w === i) fin = j; });
    ui.nombre.textContent = 'Estatuilla ' + ROMANO[i] + ' · todavía no';
    ui.texto.textContent = `Termina la sala ${fin + 1}, «${SIM.LEVELS[fin].name}», para conseguirla.`;
  }
}

/* ---------- bucle ---------- */
function eventos() {
  if (modo.nuevo < 0) return;
  if (!ev.toca && tt >= T_TOCA) { ev.toca = true; impacto(); ui.sonido('clink', 560); }
  const notas = [[T_TOCA + .12, 0], [T_TOCA + .34, 1], [T_TOCA + .56, 2]];
  for (const [t, n] of notas) if (!ev['n' + n] && tt >= t) { ev['n' + n] = true; ui.sonido('star', n); }
  if (modo.final && !ev.win && tt >= T_TOCA + .9) { ev.win = true; ui.sonido('win'); }
  if (!ev.texto && tt >= T_TEXTO) { ev.texto = true; for (const e of [ui.titulo, ui.sub, ui.nombre.parentNode]) e.classList.remove('oculto'); }
  if (!ev.boton && tt >= T_BOTON) { ev.boton = true; ui.seguir.hidden = false; try { ui.seguir.focus({ preventScroll: true }); } catch (e) { /* sin foco */ } ajusta(); }
}
function bucle(now) {
  if (!abierta) return;
  const dt = Math.min(.05, Math.max(0, (now - ultimo) / 1000)); ultimo = now;
  tt += dt; reloj += dt;
  for (let i = 0; i < N; i++) salto[i] += dt;
  eventos(); mover(dt); dibuja(dt);
  if ((ultimoSon = (ultimoSon + dt)) > .6) { ultimoSon = 0; ajusta(); }
  raf = requestAnimationFrame(bucle);
}

/* ---------- abrir y cerrar ---------- */
function abrir(o = {}) {
  tiene = ui.tiene();
  const nuevo = o.nuevo ?? -1;
  modo = { nuevo, final: nuevo >= 0 && tiene.every(Boolean), fin: o.alAcabar || null };
  elegida = nuevo >= 0 ? nuevo : -1; salto = [9, 9, 9, 9, 9]; ev = {}; parts = []; sacudida = 0; tt = 0; ultimoSon = 0;
  const anim = nuevo >= 0;
  for (const e of [ui.titulo, ui.sub, ui.nombre.parentNode]) e.classList.toggle('oculto', anim);
  ui.seguir.hidden = anim;
  ui.seguir.textContent = anim ? 'Continuar' : 'Volver';
  textos();
  abierta = true; lay = null; fondo = null; ajusta(true);
  if (anim && quieto()) { tt = T_BOTON + 1.5; ev = { toca: true, n0: true, n1: true, n2: true, win: true }; }   // sin movimiento: se ve ya colocada
  ultimo = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(bucle);
}
function parar() { abierta = false; cancelAnimationFrame(raf); }
function saltar() { if (modo.nuevo >= 0 && tt < T_BOTON) { if (tt < T_TOCA) tt = T_TOCA; else { tt = T_BOTON; ev.n0 = ev.n1 = ev.n2 = ev.win = true; } } }
function seguir() { const f = modo.fin; parar(); if (f) f(); }

// teclado: flechas para recorrer la vitrina, Escape o Intro para salir
function tecla(code) {
  if (!abierta) return false;
  if (code === 'Escape') { if (modo.nuevo >= 0 && tt < T_BOTON) saltar(); else if (modo.nuevo < 0 || ev.boton) seguir(); return true; }
  if ((code === 'ArrowRight' || code === 'ArrowLeft') && (modo.nuevo < 0 || ev.boton)) {
    const d = code === 'ArrowRight' ? 1 : -1; elige(((elegida < 0 ? (d > 0 ? -1 : 0) : elegida) + d + N) % N); ui.sonido('click'); return true;
  }
  if ((code === 'Space' || code === 'Enter') && modo.nuevo >= 0 && tt < T_BOTON) { saltar(); return true; }
  return false;
}

function punto(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * lay.W, y: (e.clientY - r.top) / r.height * lay.H }; }
function nichoEn(p) { for (let i = 0; i < N; i++) { const q = lay.n[i]; if (p.x >= q.x - 6 && p.x <= q.x + NW + 6 && p.y >= q.y - 6 && p.y <= q.y + NH + 46) return i; } return -1; }
function init(refs) {
  ui = refs; cv = ui.lienzo; c = cv.getContext('2d');
  cv.addEventListener('pointerdown', e => {
    if (!abierta || !lay) return;
    if (modo.nuevo >= 0 && tt < T_BOTON) { saltar(); return; }
    const i = nichoEn(punto(e)); if (i >= 0) { elige(i); ui.sonido(tiene[i] ? 'star' : 'click', 1); }
  });
  cv.addEventListener('pointermove', e => { if (!abierta || !lay) return; const i = nichoEn(punto(e)); if (i !== sobre) { sobre = i; cv.style.cursor = i >= 0 ? 'pointer' : 'default'; } });
  ui.seguir.addEventListener('click', () => { ui.sonido('click'); seguir(); });
  addEventListener('resize', () => { if (abierta) ajusta(true); });
}

return { init, abrir, parar, tecla, abierta: () => abierta };
})();
