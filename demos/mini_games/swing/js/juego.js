/* ============================================================
   JUEGO: estados, bucle, cámara, sucesos, controles y menús
   ============================================================ */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const wrap = $('juego'), cv = $('lienzo'), g = cv.getContext('2d');
const { TAU, clamp, lerp, mk, hash, glow } = U;
const { T } = SIM, M = MUNDOS.M, LAST = SIM.LEVELS.length - 1;
const fmt = t => t.toFixed(1).replace('.', ',') + ' s';
document.documentElement.lang = 'es';

/* ---------- progreso guardado en este navegador ---------- */
const KEY = 'bababotin-3';
const prog = { v: 0, stars: [], best: [], music: true, fx: true, shake: true, speed: 1, last: 0 };
try { Object.assign(prog, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch (e) {} };
// las 16 salas de la versión anterior ocupan ahora otros números: el progreso se pasa por nombre
const ANTES = ['El primer golpe', 'Las poleas', 'La gran roca', 'El jardín de las polillas', 'Dinamita', 'La sierra', 'Sin ataduras', 'La veta profunda',
  'Corrientes', 'Los resortes', 'Engranajes', 'El campanario', 'La guardia de moco', 'Escupidores', 'Dos cerrojos', 'El gran botín'];
if (prog.v !== 2) {
  const nuevo = n => SIM.LEVELS.findIndex(L => L.name === n), stars = [], best = [];
  ANTES.forEach((n, i) => { const k = nuevo(n); if (k >= 0) { if (prog.stars[i]) stars[k] = prog.stars[i]; if (prog.best[i]) best[k] = prog.best[i]; } });
  const k = nuevo(ANTES[prog.last | 0]);
  prog.stars = stars; prog.best = best; prog.last = k >= 0 ? k : 0; prog.v = 2; save();
}
// la estatuilla de cada mundo es tuya cuando has superado su última sala
const FINALES = SIM.WORLDS.map((_, w) => SIM.LEVELS.reduce((a, L, i) => L.w === w ? i : a, -1));
const estatuillas = () => FINALES.map(i => (prog.stars[i] || 0) > 0);
let estatuillaNueva = -1;

/* ---------- estado ---------- */
const keys = { left: 0, right: 0, up: 0, down: 0, cut: 0 };
let screen = 'portada', S = null, level = 0, room = null, sky = null, skyKey = '';
let jelly, ropeFx, parts, hang, idol, mate, prizeK = 0, gates = [], stains = [], padHits = new Map(), ropePts = null;
const MATE = { vx: 0, vy: 0, ang: 0, contact: true, nx: 0, ny: -1, tied: false, taut: false, piv: [] };
let time = 0, shake = 0, deadT = 0, winT = -1, winTime = 0, winFrom = null, drag = null, iris = null, winchA = 0;
let hintT = 0, cardT = 0, tickT = 0, emberT = 0, introT = 0, shownTime = '', shownGems = -1;
let overview = false, roomDirty = false, view = null, reelNow = 0;
const cam = { x: 0, y: 0, k: 1 }, prev = { x: 0, y: 0, ang: 0, cx: 0, cy: 0, k: 1 };
let touch = matchMedia('(pointer: coarse)').matches;
const attract = () => screen === 'portada' || screen === 'salas' || screen === 'coleccion';
const theme = () => MUNDOS.nameOf(S);

/* ---------- tamaño y cámara ---------- */
let quality = 1, lento = 0, lentoN = 0;       // la resolución baja sola si el dispositivo va lento y vuelve a subir cuando hay holgura
function resize() {
  const W = wrap.clientWidth || 360, H = wrap.clientHeight || 600;
  const base = Math.min(window.devicePixelRatio || 1, 2);
  let dpr = base * quality;
  if (W * H * dpr * dpr > 4.2e6) dpr = Math.sqrt(4.2e6 / (W * H));
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  wrap.classList.toggle('tactil', touch);
  pie();
  const portrait = H > W * 1.05;
  const top = W < 600 ? 100 : H < 520 ? 52 : 70;
  const bottom = touch ? (portrait ? 110 : 8) : 30;
  const aw = touch && !portrait ? W - 230 : W, ah = H - top - bottom;
  view = { W, H, dpr, base, aw, ah, cx: W / 2, cy: top + ah / 2, portrait };
  skyKey = '';
  if (S) { Object.assign(cam, camTarget()); Object.assign(prev, { cx: cam.x, cy: cam.y, k: cam.k }); buildRoom(); if (screen === 'juego') ajustaNombre(); }
}

function camTarget() {
  const W = S.W * T, H = S.H * T, diag = Math.hypot(W + M * 2, H + M * 2);
  const vs = Math.min(view.aw, view.ah);
  const fit = Math.min(vs / (diag * .93), view.aw / (W + M * 2 + 12), view.ah / (H + M * 2 + 12));
  if (attract()) {
    const k = Math.min(view.W, view.H) / (diag * .9);
    return { x: W / 2, y: H / 2, k };
  }
  const follow = clamp(Math.max(vs / 500, fit), .55, 2.3);
  if (overview || introT > 0 || fit >= follow * .9) return { x: W / 2, y: H / 2, k: fit };
  const f = clamp((diag - vs / follow * .85) / diag, 0, .82);
  return { x: W / 2 + (S.x - W / 2) * f, y: H / 2 + (S.y - H / 2) * f, k: follow };
}

// libera al momento la memoria de un lienzo que ya no se usa (los móviles se quedan sin ella con facilidad)
function suelta(c) { try { if (c) { c.width = 1; c.height = 1; } } catch (e) { /* nada */ } }
function buildRoom() {
  const W = S.W * T + M * 2, H = S.H * T + M * 2, vs = Math.min(view.aw, view.ah);
  let k = clamp(Math.max(vs / 500, cam.k) * view.dpr, .6, 2.6);
  const tope = touch ? 3.6e6 : 5.5e6;
  if (W * H * k * k > tope) k = Math.sqrt(tope / (W * H));
  const vieja = room && room.canvas;
  let nueva = null;
  for (let intento = 0; !nueva; intento++) {      // si el navegador no da memoria para el lienzo se prueba con menos resolución
    try { nueva = MUNDOS.renderRoom(S, k); } catch (e) { if (intento >= 3) throw e; k *= .72; }
  }
  room = nueva; room.k = k;
  if (vieja && vieja !== room.canvas) suelta(vieja);
  const c = room.canvas.getContext('2d');
  for (const st of stains) stamp(c, st);
}
function stamp(c, st) {
  c.save(); c.setTransform(room.k, 0, 0, room.k, M * room.k, M * room.k); c.globalAlpha = .88;
  ART.splatShape(c, st.x, st.y, st.r, st.rot, st.color, st.light, st.line);
  c.restore();
}
function addStain(p) {
  if (stains.length > 90) return;
  const green = p.color === '#8ada3a';
  const st = { x: p.x, y: p.y, r: p.size * (1 + Math.random() * .5), rot: Math.random() * TAU, color: p.color, light: green ? '#b6f066' : '#ff8cc0', line: green ? '#1c4a10' : '#6a1048' };
  stains.push(st);
  stamp(room.canvas.getContext('2d'), st);
}

function skyFor() {
  const key = theme() + cv.width + 'x' + cv.height;
  if (key !== skyKey) {
    const viejo = sky;
    try { sky = MUNDOS.makeSky(theme(), cv.width, cv.height, view.dpr); }
    catch (e) { if (!viejo) throw e; try { console.warn('[Baba Botín] cielo: ' + e.message); } catch (e2) { /* sin consola */ } }
    skyKey = key;
    if (viejo && viejo !== sky) suelta(viejo);
  }
  return sky;
}

/* ---------- carga de sala ---------- */
// reduce la tipografía del nombre hasta que cabe en la placa (pantallas estrechas)
function ajustaNombre() {
  const b = $('hudNombre'); b.style.fontSize = '';
  for (let k = 0; k < 9 && b.clientWidth && b.scrollWidth > b.clientWidth + 1; k++) b.style.fontSize = (parseFloat(getComputedStyle(b).fontSize) - 1) + 'px';
}
function load(i) {
  level = i; S = SIM.newGame(i);
  gates = ART.gateGroups(S); stains = []; padHits = new Map(); overview = false;
  jelly = new ART.Jelly(); ropeFx = new ART.RopeFx(); parts = new ART.Particles(); hang = new MUNDOS.Hanging(S);
  idol = new IDOLO.Idol(); idol.kind = SIM.LEVELS[i].w; mate = new ART.Jelly(); prizeK = 0; document.body.dataset.modo = S.mode === 'idolo' ? 'idolo' : 'cuerda';
  winchA = 0; deadT = 0; winT = -1; shake = 0; drag = null; shownTime = ''; shownGems = -1; reelNow = 0;
  introT = attract() ? 0 : .9;
  Object.assign(cam, camTarget());
  Object.assign(prev, { x: S.x, y: S.y, ang: S.ang, cx: cam.x, cy: cam.y, k: cam.k });
  buildRoom();
  for (let k = 0; k < 40; k++) hang.update(S, 1 / 60, []);
  ropePts = ropeFx.points(S, S.x, S.y);
  $('aviso').classList.remove('ver');
  const L = SIM.LEVELS[i];
  $('hudNum').innerHTML = `<span class="hm">Mundo ${L.w + 1} · </span>Sala ${i + 1}`;
  $('hudNombre').textContent = L.name;
  $('hud').dataset.mundo = theme();
  const box = $('hudGemas'); box.textContent = '';
  for (const q of S.gems) {
    const c = mk(56, 56), x = c.getContext('2d'); x.scale(2, 2); ART.drawGem(x, q.kind, 14, 14, .92, 0);
    c.className = 'falta'; box.append(c);
  }
  $('bMapa').setAttribute('aria-pressed', 'false');
}

function banner(i) {
  const L = SIM.LEVELS[i], W = SIM.WORLDS[L.w];
  $('cMundo').textContent = `${W.name} · Sala ${i + 1}`;
  $('cNombre').textContent = L.name;
  $('cNuevo').hidden = !L.nuevo;
  if (L.nuevo) { $('cNuevoTxt').textContent = L.nuevo[1]; icon($('cIcono'), L.nuevo[0]); }
  const el = $('cartel'); el.dataset.mundo = W.theme; el.classList.remove('ver'); void el.offsetWidth; el.classList.add('ver');
  cardT = L.nuevo ? 2.8 : 2;
}
// dibujito de la novedad de cada sala
function icon(c, kind) {
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.scale(c.width / 44, c.width / 44); x.translate(22, 22);
  const s = { t: 0, open: { red: false, blue: false }, openT: {}, i: level };
  if (kind === 'roca') ART.drawRock(x, { x: 0, y: 0, rot: 0 }, 0, 'templo');
  else if (kind === 'polilla') ART.drawMoth(x, 0, 1, .12, 1, 0);
  else if (kind === 'bomba') ART.drawBomb(x, { x: 0, y: 4, rot: 0, fuse: null }, 0, 0);
  else if (kind === 'sierra') ART.drawSaw(x, 0, 0, 0);
  else if (kind === 'fruta') ART.drawFruit(x, 0, 2, 0, 0);
  else if (kind === 'ventilador') { x.translate(-20, -20); ART.drawFan(x, { cx: 0, cy: 0, x: 20, y: 20, dx: 0, dy: -1 }, .1, MUNDOS.THEMES.torre); }
  else if (kind === 'resorte') { x.translate(-20, -20); ART.drawPad(x, 0, 0, null, 0); }
  else if (kind === 'erizo') ART.drawUrchin(x, { x: 0, y: 0, rot: 0 }, 0, 0, { x: 30, y: 40 });
  else if (kind === 'idolo') { x.scale(1.02, 1.02); x.translate(0, -.5); IDOLO.figure(x, { t: 1, kind: SIM.LEVELS[level].w }); }
  else if (kind === 'zona') IDOLO.zoneIcon(x);
  else if (kind === 'parpadeo') IDOLO.zoneIcon(x, true);
  else if (kind === 'escupidor') { x.translate(-24, -20); ART.drawSpitter(x, { cx: 0, cy: 0, x: 20, y: 20, dx: 1, dy: 0, phase: 2.2 }, 0, s, MUNDOS.THEMES.palacio); }
  else { ART.drawButton(x, { x: -10, y: 8, side: 'd', color: 'red', heavy: false, pressed: false, t: 0 }, s, 0); ART.drawButton(x, { x: 11, y: -6, side: 'd', color: 'blue', heavy: false, pressed: false, t: 0 }, s, 0); }
}

// la barra de teclas ocupa una o dos líneas según el ancho: el aviso de ayuda se coloca siempre justo encima
function pie() { const t = $('teclas'); wrap.style.setProperty('--pie', (t.hidden ? 6 : t.offsetHeight + 6) + 'px'); }
const hint = (text, secs = 8) => { $('pista').textContent = text; pie(); $('pista').classList.add('ver'); hintT = secs; };
function toast(text) { const a = $('aviso'); a.textContent = text; a.classList.remove('ver'); void a.offsetWidth; a.classList.add('ver'); }

/* ---------- pantallas ---------- */
function show(name) {
  screen = name;
  for (const id of ['portada', 'salas', 'coleccion', 'pausa', 'victoria']) $(id).hidden = id !== name;
  if (name !== 'coleccion') COLECCION.parar();
  const inGame = name === 'juego' || name === 'pausa' || name === 'victoria';
  $('hud').hidden = !inGame;
  $('mandos').hidden = !(name === 'juego' && touch);
  $('teclas').hidden = !(name === 'juego' && !touch);
  if (name !== 'juego') { $('pista').classList.remove('ver'); $('cartel').classList.remove('ver'); hintT = 0; cardT = 0; $('aire').hidden = true; }
  for (const k in keys) keys[k] = 0;
  for (const b of $('mandos').querySelectorAll('button')) b.classList.remove('on');
  drag = null;
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const activo = !navigator.userActivation || navigator.userActivation.hasBeenActive;
  if (name !== 'juego' && activo) { const b = $(name).querySelector('.principal'); if (b) b.focus({ preventScroll: true }); }
}

// cierre y apertura circular entre pantallas (la sala espera a estar entera a la vista antes de moverse)
const IRIS_IN = .26, IRIS_OUT = .3;
function transition(fn) {
  if (iris && !iris.done) { iris.fn = fn; return; }   // lo último que se pide es lo que manda
  iris = { t: 0, fn, done: false };
}
function start(i) {
  transition(() => { screen = 'juego'; load(i); show('juego'); ajustaNombre(); banner(i); prog.last = i; save(); });
}
function restart() {
  if (attract()) return;
  transition(() => { screen = 'juego'; load(level); introT = 0; Object.assign(cam, camTarget()); show('juego'); });
}
function demo() {
  load(SIM.LEVELS[prog.last] ? SIM.LEVELS.findIndex(l => l.w === SIM.LEVELS[prog.last].w) : 0);
}
function toTitle() { transition(() => { screen = 'portada'; demo(); show('portada'); }); }
function toMap() { transition(() => { screen = 'salas'; demo(); buildMap(); show('salas'); }); }
// la vitrina: con una estatuilla nueva (animación) o para mirarla
function abreColeccion(nuevo, alAcabar) {
  transition(() => { screen = 'coleccion'; demo(); show('coleccion'); COLECCION.abrir({ nuevo, alAcabar }); });
}

/* ---------- mapa de salas ---------- */
function buildMap() {
  const list = $('mundos'); list.textContent = '';
  const next = SIM.LEVELS.findIndex((_, j) => !prog.stars[j]), tiene = estatuillas();
  SIM.WORLDS.forEach((W, w) => {
    const sec = document.createElement('section'); sec.className = 'mundo'; sec.dataset.mundo = W.theme;
    const stars = SIM.LEVELS.reduce((a, L, i) => a + (L.w === w ? prog.stars[i] || 0 : 0), 0);
    const count = SIM.LEVELS.filter(L => L.w === w).length;
    sec.innerHTML = `<header><h3>${W.name}</h3><p>${W.sub}</p><b>★ ${stars}/${count * 3}</b></header>`;
    const ins = mk(88, 96); ins.className = 'insignia'; ins.setAttribute('role', 'img'); ins.setAttribute('aria-label', tiene[w] ? `Estatuilla conseguida: ${IDOLO.NAMES[w]}` : 'Estatuilla sin conseguir');
    { const x = ins.getContext('2d'); x.translate(44, 48); x.scale(2, 2); if (tiene[w]) IDOLO.figure(x, { kind: w, t: 0 }); else IDOLO.silhouette(x, w, 'rgba(170,150,255,.38)'); }
    sec.querySelector('header').prepend(ins);
    const grid = document.createElement('div'); grid.className = 'rejilla';
    SIM.LEVELS.forEach((L, i) => {
      if (L.w !== w) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tarjeta' + (i === (next < 0 ? 0 : next) ? ' principal' : '');
      const c = mk(200, 168); thumbnail(c, i);
      const name = document.createElement('span'); name.textContent = `${i + 1}. ${L.name}`;
      const st = document.createElement('span'); st.className = 'mini';
      for (let k = 0; k < 3; k++) { const e = document.createElement('i'); e.textContent = '★'; if (k < (prog.stars[i] || 0)) e.className = 'on'; st.append(e); }
      st.setAttribute('aria-label', `${prog.stars[i] || 0} de 3 estrellas`);
      b.append(c, name, st);
      b.onclick = () => { sound('click'); start(i); };
      grid.append(b);
    });
    sec.append(grid); list.append(sec);
  });
  const total = prog.stars.reduce((a, b) => a + (b || 0), 0);
  $('totalEstrellas').textContent = `★ ${total} / ${(LAST + 1) * 3}`;
}
function thumbnail(c, i) {
  const s = SIM.newGame(i), W = s.W * T + M * 2, H = s.H * T + M * 2;
  const k = Math.min(c.width / W, c.height / H), x = c.getContext('2d');
  const r = MUNDOS.renderRoom(s, k);
  x.translate((c.width - W * k) / 2, (c.height - H * k) / 2);
  x.drawImage(r.canvas, 0, 0, W * k, H * k);
  x.scale(k, k); x.translate(M, M);
  drawWorld(x, s, 0, 0, null);
  if (s.noRope) { x.save(); x.translate(s.x, s.y + 8); IDOLO.figure(x, { t: 0, kind: SIM.LEVELS[s.i].w }); x.restore(); }
  else {
    ART.drawRope(x, [s.anchor, { x: s.x, y: s.y }], 0);
    ART.drawWinch(x, s, s.anchor, 0);
    new ART.Jelly().draw(x, s, s.x, s.y, { t: 0, ang: 0, air: 9 });
  }
}

function sound(name, arg) { try { SFX.init(); SFX.play(name, arg); } catch (e) { /* sin sonido */ } }

/* ---------- sucesos de la física ---------- */
function burst(x, y, rgb, n, speed, size) {
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + Math.random() * .5, v = speed * (.4 + Math.random() * .8);
    parts.add({ type: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4, life: .45 + Math.random() * .4, size: size * (.6 + Math.random()), rgb });
  }
}
function dust(x, y, nx, ny, n, big = 1) {
  for (let i = 0; i < n; i++) {
    const side = (Math.random() - .5) * 150 * big;
    parts.add({ type: 'dust', x, y, vx: -ny * side + nx * 30 * Math.random(), vy: nx * side + ny * 30 * Math.random(), drag: 5, life: .35 + Math.random() * .35, size: (2 + Math.random() * 2.5) * big });
  }
}
function goo(x, y, n, speed, colors, grav = .7) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = speed * (.25 + Math.random());
    parts.add({ type: 'drop', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, grav, drag: 1.4, life: .8 + Math.random() * .7, size: 2 + Math.random() * 4.2, color: colors[i % colors.length] });
  }
}
const PINK = ['#ff70b0', '#e43e8a', '#ff9cc8'], GREEN = ['#8ada3a', '#8ada3a', '#8ada3a'];
// la estatua se rompe en trozos de oro
function shatter(x, y, why) {
  const gold = ['#ffe27a', '#f4b935', '#c47d12', '#fff3b0'];
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * TAU, v = 60 + Math.random() * 230;
    parts.add({ type: 'debris', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, grav: .8, drag: 1.4, life: 1 + Math.random() * .6, size: 2 + Math.random() * 2.6, vr: (Math.random() - .5) * 18, rot: Math.random() * TAU, color: gold[i % 4] });
  }
  for (let i = 0; i < 5; i++) { const a = Math.random() * TAU, v = 50 + Math.random() * 150; parts.add({ type: 'coin', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, grav: .8, drag: .8, life: 1.2, size: 3.6, vr: 9 }); }
  burst(x, y, why === 'zona' ? '255,90,110' : '255,214,110', 16, 210, 3.2);
  parts.add({ type: 'flash', x, y, size: 90, life: .3, rgb: why === 'zona' ? '255,70,100' : '255,210,100' });
  parts.add({ type: 'ring', x, y, size: 10, grow: 52, life: .4, rgb: why === 'zona' ? '255,110,130' : '255,226,150' });
}
const screenOf = (x, y) => {
  const c = Math.cos(S.ang), s = Math.sin(S.ang), dx = x - cam.x, dy = y - cam.y;
  return { x: view.cx + (dx * c - dy * s) * cam.k, y: view.cy + (dx * s + dy * c) * cam.k };
};
// la gema vuela hasta su hueco del marcador
function fly(j, kind, x, y) {
  const slot = $('hudGemas').children[j]; if (!slot || !slot.animate) return;
  const from = screenOf(x, y), box = wrap.getBoundingClientRect(), to = slot.getBoundingClientRect();
  const c = mk(64, 64), cx = c.getContext('2d'); cx.scale(2, 2); ART.drawGem(cx, kind, 16, 16, 1, 0);
  c.className = 'volando'; wrap.append(c);
  const dx = to.left + to.width / 2 - box.left, dy = to.top + to.height / 2 - box.top;
  const at = (px, py, s) => `translate(${px - 16}px, ${py - 16}px) scale(${s})`;
  c.animate([{ transform: at(from.x, from.y, 1) }, { transform: at((from.x + dx) / 2 + 40, Math.min(from.y, dy) - 30, 1.7), offset: .45 }, { transform: at(dx, dy, .8) }],
    { duration: 650, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' }).onfinish = () => { c.remove(); };
}

function onEvent(ev) {
  switch (ev.e) {
    case 'hit':
      if (S.noRope) { SFX.play('clink', ev.v); idol.kick(ev.nx, ev.ny, Math.min(260, ev.v * .5)); if (ev.v > 170) burst(ev.x, ev.y, '255,214,110', 5, 80, 1.8); }
      else { SFX.play('hit', ev.v); jelly.kick(ev.nx, ev.ny, Math.min(260, ev.v * .5)); if (ev.v > 330) jelly.squint = .22; }
      dust(ev.x, ev.y, ev.nx, ev.ny, ev.v > 300 ? 8 : 4);
      if (ev.v > 450) shake = Math.max(shake, 4);
      break;
    case 'thud':
      SFX.play('thud', ev); dust(ev.x, ev.y, ev.nx, ev.ny, ev.kind === 'rock' ? 10 : 5, ev.kind === 'rock' ? 1.4 : 1);
      if (ev.kind === 'rock') shake = Math.max(shake, clamp(ev.v / 90, 2, 7));
      break;
    case 'boing':
      SFX.play('boing'); padHits.set(ev.cx + ',' + ev.cy, { t: 0, nx: ev.nx, ny: ev.ny });
      if (Math.hypot(S.x - ev.x, S.y - ev.y) < 22) jelly.kick(ev.nx, ev.ny, 230);
      burst(ev.x, ev.y, '150,255,230', 6, 90, 2.2);
      break;
    case 'snap': {
      const P = S.piv[S.piv.length - 1], d = Math.hypot(S.x - P.x, S.y - P.y) || 1;
      SFX.play('snap'); jelly.kick((S.x - P.x) / d, (S.y - P.y) / d, -Math.min(170, ev.v * .32));
      ropeFx.twang = Math.min(6, ev.v / 75);
      break;
    }
    case 'wrap': { SFX.play('wrap'); const P = S.piv[S.piv.length - 1]; burst(P.x, P.y, '255,214,120', 4, 50, 2.2); break; }
    case 'cut': case 'snip': {
      const snip = ev.e === 'snip';
      SFX.play(snip ? 'snip' : 'cut'); ropeFx.cut(ev, S.x, S.y); jelly.kick(0, 1, 110);
      const at = snip ? ev : { x: S.x, y: S.y - 14 };
      for (let i = 0; i < 12; i++) parts.add({ type: 'fiber', x: at.x, y: at.y, vx: (Math.random() - .5) * 200, vy: (Math.random() - .5) * 200, vr: 9, grav: .5, life: .7, size: 2.6, rot: Math.random() * 6 });
      if (snip) { toast('¡Cuerda cortada!'); burst(ev.x, ev.y, '255,230,170', 16, 170, 3); shake = 6; }
      if (!prog.cutHint) { prog.cutHint = true; save(); hint('Sin cuerda te queda poco aire. Gira la sala para rodar y toca una argolla.', 6); }
      break;
    }
    case 'tie':
      SFX.play('tie'); parts.add({ type: 'ring', x: ev.x, y: ev.y, size: 8, grow: 34, life: .45, rgb: '255,218,130' }); burst(ev.x, ev.y, '255,214,120', 8, 90, 2.6);
      jelly.happy = .5;
      break;
    case 'gem': {
      const rgb = ART.GEMS[ev.kind].glow;
      SFX.play('gem', ev.n); jelly.happy = 1; burst(ev.x, ev.y, rgb, 18, 150, 3.6);
      parts.add({ type: 'ring', x: ev.x, y: ev.y, size: 6, grow: 34, life: .5, rgb });
      parts.add({ type: 'flash', x: ev.x, y: ev.y, size: 44, life: .28, rgb });
      fly(ev.j, ev.kind, ev.x, ev.y);
      if (ev.n === S.gems.length) { toast(S.noRope ? '¡El saco está listo!' : '¡Jaula abierta!'); SFX.play('ready'); }
      break;
    }
    case 'button': SFX.play('button'); parts.add({ type: 'ring', x: ev.x, y: ev.y, size: 8, grow: 28, life: .4, rgb: ART.DOOR[ev.color].glow }); break;
    case 'door':
      SFX.play('door'); shake = 6; toast('La reja se abre');
      for (const c of S.gates) if (c.color === ev.color) for (let i = 0; i < 9; i++) parts.add({ type: 'dust', x: c.x + (Math.random() - .5) * 38, y: c.y + (Math.random() - .5) * 38, vx: (Math.random() - .5) * 40, vy: (Math.random() - .5) * 40, drag: 2, life: .9, size: 2 + Math.random() * 3 });
      break;
    case 'light': SFX.play('light'); parts.add({ type: 'text', x: ev.x, y: ev.y - 26, vy: -14, life: .9, text: '¡Mecha!', color: '#ffd27a' }); break;
    case 'boom': {
      SFX.play('boom'); shake = 15;
      parts.add({ type: 'flash', x: ev.x, y: ev.y, size: 190, life: .35, rgb: '255,200,110' });
      parts.add({ type: 'ring', x: ev.x, y: ev.y, size: 14, grow: 92, life: .42, rgb: '255,236,190' });
      for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 260; parts.add({ type: 'fire', x: ev.x, y: ev.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4.5, life: .25 + Math.random() * .35, size: 4 + Math.random() * 6 }); }
      for (let i = 0; i < 16; i++) { const a = Math.random() * TAU, v = 20 + Math.random() * 110; parts.add({ type: 'smoke', x: ev.x, y: ev.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, grav: -.08, drag: 2.6, life: .8 + Math.random() * .8, size: 6 + Math.random() * 8, rgb: '40,30,56' }); }
      burst(ev.x, ev.y, '255,190,80', 18, 330, 4);
      stains.push({ x: ev.x, y: ev.y, r: 24, rot: Math.random() * TAU, color: 'rgba(16,8,20,.5)', light: 'rgba(16,8,20,.35)', line: 'rgba(0,0,0,0)' });
      roomDirty = true;
      break;
    }
    case 'crumble': {
      const col = MUNDOS.themeOf(S).debris;
      for (let i = 0; i < 16; i++) parts.add({ type: 'debris', x: ev.x + (Math.random() - .5) * 34, y: ev.y + (Math.random() - .5) * 34, vx: (Math.random() - .5) * 340, vy: (Math.random() - .5) * 340, vr: (Math.random() - .5) * 18, grav: .8, drag: .8, life: 1 + Math.random() * .8, size: 2.5 + Math.random() * 5, color: col[i % col.length] });
      dust(ev.x, ev.y, 0, -1, 14, 2);
      roomDirty = true;
      break;
    }
    case 'respawn': SFX.play('tie'); for (let i = 0; i < 10; i++) parts.add({ type: 'smoke', x: ev.x, y: ev.y, vx: (Math.random() - .5) * 90, vy: (Math.random() - .5) * 90, drag: 3, life: .6, size: 4 + Math.random() * 4, rgb: '210,200,240' }); break;
    case 'fruit':
      SFX.play('fruit'); burst(ev.x, ev.y, '255,180,90', 14, 120, 3);
      parts.add({ type: 'text', x: ev.x, y: ev.y - 14, vx: -Math.sin(S.ang) * 36, vy: -Math.cos(S.ang) * 36, life: 1, text: '+ aire', color: '#ffe0a8' });
      jelly.happy = .8;
      break;
    case 'spit': SFX.play('spit'); for (let i = 0; i < 5; i++) parts.add({ type: 'dust', x: ev.x, y: ev.y, vx: ev.dx * 60 + (Math.random() - .5) * 60, vy: ev.dy * 60 + (Math.random() - .5) * 60, drag: 4, life: .35, size: 2.5, rgb: '190,255,120' }); break;
    case 'splat': SFX.play('splat'); parts.add({ type: 'splat', x: ev.x, y: ev.y, size: 9, life: .7, rot: Math.random() * TAU, color: '#6cc02e', light: '#a9ea5c', line: '#16420c' }); goo(ev.x, ev.y, 6, 120, GREEN); break;
    case 'squish':
      SFX.play('squish'); shake = 4; goo(ev.x, ev.y, 18, 210, GREEN);
      parts.add({ type: 'splat', x: ev.x, y: ev.y, size: 16, life: 1, rot: Math.random() * TAU, color: '#6cc02e', light: '#a9ea5c', line: '#16420c' });
      parts.add({ type: 'text', x: ev.x, y: ev.y - 18, vy: -20, life: .9, text: '¡Chof!', color: '#d8ff9a' });
      break;
    case 'die': {
      SFX.play(S.noRope ? 'shatter' : 'die'); shake = 10; deadT = .001;
      toast({ spike: '¡Plof! Pinchos', moth: '¡Te pilló la polilla!', air: 'Sin aire', saw: '¡Zas! La sierra', urchin: '¡Un erizo!', boom: '¡Bum!', spit: '¡Moco va!', zona: '¡Zona prohibida!' }[ev.why]);
      if (S.noRope) shatter(S.x, S.y, ev.why);
      else {
        parts.add({ type: 'splat', x: S.x, y: S.y, size: 18, life: 1.3, rot: Math.random() * TAU });
        goo(S.x, S.y, 30, 260, PINK);
      }
      break;
    }
    case 'win': {
      SFX.play('win'); winT = 0; winTime = S.t; winFrom = { x: S.x, y: S.y };
      break;
    }
  }
}

function victory() {
  const t = winTime || S.t, [three, two] = SIM.LEVELS[level].par;   // el tiempo cuenta hasta tocar el cofre

  const stars = 1 + (t <= two) + (t <= three), record = !prog.best[level] || t < prog.best[level];
  const primera = !(prog.stars[level] > 0);
  prog.stars[level] = Math.max(prog.stars[level] || 0, stars);
  if (record) prog.best[level] = +t.toFixed(2);
  save();
  const worldEnd = level === LAST || SIM.LEVELS[level + 1].w !== SIM.LEVELS[level].w;
  $('vTitulo').textContent = level === LAST ? '¡El golpe perfecto!' : worldEnd ? '¡Mundo superado!' : '¡Botín conseguido!';
  $('vTiempo').textContent = fmt(t); $('vMejor').textContent = fmt(prog.best[level]);
  $('vRecord').hidden = !record;
  const total = prog.stars.reduce((a, b) => a + (b || 0), 0);
  $('vPar').textContent = level === LAST ? `Llevas ${total} de ${(LAST + 1) * 3} estrellas.` : `Dos estrellas en menos de ${two} s, tres en menos de ${three} s.`;
  estatuillaNueva = worldEnd && primera ? SIM.LEVELS[level].w : -1;
  $('bSiguiente').textContent = estatuillaNueva >= 0 ? 'Ver la estatuilla' : level === LAST ? 'Ver el mapa' : 'Siguiente sala';
  show('victoria');
  [...$('vEstrellas').children].forEach((el, k) => {
    el.classList.remove('on');
    if (k < stars) setTimeout(() => { if (screen === 'victoria') { el.classList.add('on'); SFX.play('star', k); } }, 250 + k * 280);
  });
}

/* ---------- actualización a 60 Hz ---------- */
function input() {
  let rot = keys.right - keys.left;
  if (!rot && drag) rot = clamp((drag.target - S.ang) * 5, -1, 1);
  return { rot: rot * prog.speed, reel: keys.down - keys.up, cut: !!keys.cut };
}

function update(dt) {
  time += dt;
  const velo = !!iris;                       // con el iris puesto la sala espera: el primer paso útil es el siguiente
  if (iris) {
    iris.t += dt;
    if (!iris.done && iris.t >= IRIS_IN) { iris.done = true; iris.fn(); }
    if (iris.t >= IRIS_IN + IRIS_OUT) iris = null;
  }
  Object.assign(prev, { x: S.x, y: S.y, ang: S.ang, cx: cam.x, cy: cam.y, k: cam.k });
  if (screen === 'pausa') return;
  for (const b of S.bodies) { b.px = b.x; b.py = b.y; }

  let inp = null;
  if (attract()) {                                                    // demostración de fondo
    const L = SIM.LEVELS[S.i];
    SIM.step(S, { rot: Math.cos(time * .55) * .28, reel: S.len < Math.max(150, L.len) ? 1 : 0, cut: false });
    for (const q of S.gems) q.got = false;
    S.events.length = 0;
    if (S.state !== 'play') demo();
  } else if (screen === 'juego' && S.state === 'play' && !velo) {
    inp = input();
    if (inp.rot || inp.reel || inp.cut) introT = 0;
    const before = S.len;
    SIM.step(S, inp);
    for (const ev of S.events.splice(0)) onEvent(ev);
    tickT -= dt;
    if (S.tied && inp.reel && Math.abs(S.len - before) > .5 && tickT <= 0) { SFX.play('tick'); tickT = .075; }
  }
  reelNow = inp ? inp.reel : 0;
  if (S.state !== 'play') S.t += dt;                     // polillas, sierras y animaciones siguen vivas
  if (introT > 0 && screen === 'juego' && !iris) introT -= dt;

  const gx = Math.sin(S.ang) * SIM.GRAV, gy = Math.cos(S.ang) * SIM.GRAV;
  if (S.mode === 'idolo') { idol.update(S, dt); mate.update(MATE, dt, 0); } else { jelly.update(S, dt, reelNow); ropeFx.update(S, dt); }
  prizeK += ((S.gems.every(q => q.got) ? 1 : 0) - prizeK) * Math.min(1, dt * 4.5);
  const pushers = [{ x: S.x, y: S.y, r: S.state === 'dead' ? 0 : S.r || SIM.R }, ...S.bodies];
  hang.update(S, dt, pushers);
  parts.update(dt, gx, gy, (px, py) => SIM.solid(S, Math.floor(px / T), Math.floor(py / T)), addStain);
  for (const [k, h] of padHits) { h.t += dt; if (h.t > .7) padHits.delete(k); }
  if (roomDirty) { roomDirty = false; buildRoom(); gates = ART.gateGroups(S); }
  ambient(dt);

  if (deadT > 0) { deadT += dt; if (deadT > 1.15 && screen === 'juego' && !iris) { deadT = 0; restart(); } }
  if (winT >= 0) {
    const was = winT; winT += dt;
    if (was < .5 && winT >= .5) {
      SFX.play('hit', 260); SFX.play('coins'); shake = 4;
      for (let i = 0; i < 30; i++) {
        const spread = (Math.random() - .5) * 280, up = 150 + Math.random() * 270;
        parts.add({ type: 'coin', x: S.chest.x, y: S.chest.y - 8, vx: -Math.sin(S.ang) * up + Math.cos(S.ang) * spread, vy: -Math.cos(S.ang) * up - Math.sin(S.ang) * spread, grav: .75, drag: .6, life: 1.5, size: 4.4, vr: 8 + Math.random() * 9, rot: Math.random() * 3 });
      }
      for (let i = 0; i < 46; i++) {
        const spread = (Math.random() - .5) * 420, up = 100 + Math.random() * 380;
        parts.add({ type: 'confetti', x: S.chest.x, y: S.chest.y - 10, vx: -Math.sin(S.ang) * up + Math.cos(S.ang) * spread, vy: -Math.cos(S.ang) * up - Math.sin(S.ang) * spread, grav: .28, drag: 1.8, life: 1.8, size: 2.6 + Math.random() * 2, vr: 7 + Math.random() * 8, rot: Math.random() * 6, color: ['#ff70b0', '#ffc44d', '#5ff0dc', '#ac7aff', '#fff'][i % 5] });
      }
      burst(S.chest.x, S.chest.y - 10, '255,210,90', 22, 170, 3.8);
    }
    if (was < 1.6 && winT >= 1.6 && screen === 'juego') victory();
  }
  shake *= Math.exp(-dt * 9); if (shake < .1) shake = 0;
  if (hintT > 0) { hintT -= dt; if (hintT <= 0) $('pista').classList.remove('ver'); }
  if (cardT > 0) { cardT -= dt; if (cardT <= 0) { $('cartel').classList.remove('ver'); hint(SIM.LEVELS[level].hint, 9); } }

  const t = camTarget(), a = 1 - Math.exp(-dt * (overview ? 6 : 3.6));
  cam.x += (t.x - cam.x) * a; cam.y += (t.y - cam.y) * a; cam.k += (t.k - cam.k) * a;
  if (screen === 'juego') hud();
}

// brasas, luciérnagas, goteras, vapor y sueño
function ambient(dt) {
  emberT -= dt;
  if (emberT > 0) return;
  emberT = .13;
  const ux = -Math.sin(S.ang), uy = -Math.cos(S.ang), lamps = hang.lights(time);
  if (lamps.length) {
    const [x, y] = lamps[Math.random() * lamps.length | 0];
    parts.add({ type: 'spark', x, y, vx: ux * 24 + (Math.random() - .5) * 16, vy: uy * 24 + (Math.random() - .5) * 16, drag: .3, life: .9, size: 1.3, rgb: theme() === 'mina' ? '110,220,255' : '255,160,60' });
  }
  if (S.zones.length) {
    const z = S.zones[Math.random() * S.zones.length | 0];
    parts.add({ type: 'spark', x: z.x + Math.random() * T, y: z.y + T * (.3 + Math.random() * .6), vx: ux * 34 + (Math.random() - .5) * 16, vy: uy * 34 + (Math.random() - .5) * 16, drag: .3, life: .9, size: 1.3, rgb: '255,90,110' });
  }
  if (Math.random() < .3) {
    const x = T + Math.random() * (S.W - 2) * T, y = T + Math.random() * (S.H - 2) * T;
    if (!SIM.solid(S, x / T | 0, y / T | 0)) {
      const th = theme();
      if (th === 'templo') parts.add({ type: 'spark', x, y, vx: (Math.random() - .5) * 20, vy: (Math.random() - .5) * 20, drag: .2, life: 1.6, size: 1.2, rgb: '190,255,110' });
      else if (th === 'mina') parts.add({ type: 'spark', x, y, life: 1.1, size: 1.4, rgb: Math.random() < .5 ? '110,230,255' : '255,130,220' });
      else parts.add({ type: 'dust', x, y, vx: ux * 9, vy: uy * 9, drag: .2, life: 1.8, size: 1, rgb: th === 'torre' ? '255,214,170' : '214,200,255' });
    }
  }
  if (jelly.idle > 7 && S.state === 'play' && screen === 'juego' && Math.random() < .12)
    parts.add({ type: 'text', x: S.x + 16, y: S.y - 16, vx: ux * 18 + 8, vy: uy * 18, drag: .4, life: 1.4, size: 13, text: 'z', color: '#e6dcff' });
}

function hud() {
  const t = fmt(S.t); if (t !== shownTime && S.state === 'play') { shownTime = t; $('hudTiempo').textContent = t; }
  const n = S.gems.filter(q => q.got).length;
  if (n !== shownGems) {
    shownGems = n;
    let j = 0; for (const c of $('hudGemas').children) c.className = S.gems[j++].got ? 'llega' : 'falta';
    $('hudGemas').setAttribute('aria-label', `${n} de ${S.gems.length} gemas`);
  }
  const air = !S.tied && !S.noRope && S.state === 'play';
  $('aire').hidden = !air;
  if (air) { const q = clamp(S.air / SIM.AIR, 0, 1); $('aireBarra').style.width = q * 100 + '%'; $('aire').classList.toggle('poco', S.air < SIM.AIR * .34); }
}

/* ---------- dibujo ---------- */
// todo lo que hay en la sala salvo la baba, la cuerda y las partículas
function drawWorld(x, s, t, ang, live) {
  const th = MUNDOS.themeOf(s), groups = live ? gates : ART.gateGroups(s);
  for (const f of s.fans) ART.drawWind(x, f, t);
  if (live) hang.draw(x, t, true);
  for (const m of s.saws) if (m.moving) ART.drawTrack(x, m);
  for (const gate of groups) ART.drawGate(x, s, gate);
  for (let y = 0; y < s.H; y++) for (let cx = 0; cx < s.W; cx++) if (s.grid[y][cx] === 'J') ART.drawPad(x, cx, y, padHits.get(cx + ',' + y), t);
  for (const f of s.fans) ART.drawFan(x, f, t, th);
  for (const p of s.spitters) ART.drawSpitter(x, p, t, s, th);
  for (const b of s.buttons) ART.drawButton(x, b, s, t);
  s.rings.forEach((o, j) => { if (j) ART.drawRing(x, s, o, t, live && !s.tied && o !== s.lock); });
  IDOLO.zones(x, s, t);
  const all = s.gems.every(q => q.got), open = winT < 0 || !live ? 0 : clamp((winT - .42) / .3, 0, 1), ready = live ? prizeK : +all;
  if (s.mode === 'idolo') {
    x.save(); x.translate(s.chest.x, s.chest.y); IDOLO.sack(x, { t, ready, cheer: open, side: s.chest.side, mate }); x.restore();
  } else {
    ART.shadow(x, s.chest.x, s.chest.y + 2, 15, ang, .26);
    x.save(); x.translate(s.chest.x, s.chest.y); IDOLO.prize(x, ready, open, t, SIM.LEVELS[s.i].w); x.restore();
  }
  for (const f of s.fruits) if (!f.got) ART.drawFruit(x, f.x, f.y, t, ang);
  for (const q of s.gems) if (!q.got) {
    const b = Math.sin(t * 2.6 + q.x * .05) * 2.6, ux = -Math.sin(ang), uy = -Math.cos(ang), gx = q.x + ux * b, gy = q.y + uy * b;
    glow(x, gx, gy, 25, ART.GEMS[q.kind].glow, .55);
    ART.shadow(x, q.x, q.y + 3, 8, ang, .2);
    x.save(); x.translate(gx, gy); x.rotate(-ang); ART.drawGem(x, q.kind, 0, 0, 1.08, t); x.restore();
  }
}

function drawBodies(x, t, ang, alpha, target) {
  for (const b of S.bodies) {
    const bx = lerp(b.px ?? b.x, b.x, alpha), by = lerp(b.py ?? b.y, b.y, alpha), o = { ...b, x: bx, y: by };
    ART.shadow(x, bx, by, b.r, ang);
    if (b.kind === 'rock') ART.drawRock(x, o, ang, theme());
    else if (b.kind === 'bomb') ART.drawBomb(x, o, ang, t);
    else ART.drawUrchin(x, o, t, ang, target);
  }
}

function render(alpha) {
  const { W, H, dpr } = view;
  if (reinicio) { reinicio = false; if (g.reset) g.reset(); }       // tras un fallo a mitad de fotograma se limpia todo el estado del lienzo
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0; g.filter = 'none';
  g.drawImage(skyFor(), 0, 0);
  const ang = lerp(prev.ang, S.ang, alpha), k = lerp(prev.k, cam.k, alpha);
  const camX = lerp(prev.cx, cam.x, alpha), camY = lerp(prev.cy, cam.y, alpha);
  MUNDOS.skyFx(theme(), g, cv.width, cv.height, dpr, time, ang);

  const amp = prog.shake ? shake : 0;
  const sx = amp ? (Math.random() - .5) * amp * 1.6 : 0, sy = amp ? (Math.random() - .5) * amp * 1.6 : 0;
  const cx = view.cx + sx, cy = (attract() ? H / 2 : view.cy) + sy;
  g.setTransform(dpr * k, 0, 0, dpr * k, dpr * cx, dpr * cy);
  g.rotate(ang);
  g.translate(-camX, -camY);
  const RW = S.W * T, RH = S.H * T;
  glow(g, RW / 2, RH / 2, Math.hypot(RW, RH) * .7, '4,1,14', .7);
  g.imageSmoothingQuality = 'high';
  g.drawImage(room.canvas, -M, -M, RW + M * 2, RH + M * 2);

  const x = lerp(prev.x, S.x, alpha), y = lerp(prev.y, S.y, alpha), live = S.state !== 'dead';
  drawWorld(g, S, time, ang, true);
  drawBodies(g, time, ang, alpha, { x, y });
  for (const w of S.saws) { const p = w.moving ? SIM.patrolPos(w, S.t) : w; ART.shadow(g, p.x, p.y, 15, ang, .3); ART.drawSaw(g, p.x, p.y, S.t); }

  // cuerda, torno y poleas
  if (S.noRope) ropePts = null;
  else {
    ropePts = ropeFx.points(S, x, y);
    ART.drawRope(g, ropePts, S.len * .9);
    if (!S.tied && S.anchor !== S.lock) ART.drawRing(g, S, S.anchor, time, true);
    if (S.tied && S.piv[0].x === S.anchor.x && S.piv[0].y === S.anchor.y) winchA = -S.len / 9;
    ART.drawWinch(g, S, S.anchor, winchA);
    if (S.tied) for (let i = 1; i < S.piv.length; i++) ART.drawPulley(g, S.piv[i].x, S.piv[i].y);
  }

  if (live) {
    let jx = x, jy = y, scale = 1;
    if (winT >= 0) {
      const u = clamp(winT / .5, 0, 1), e = u * u * (3 - 2 * u), hop = Math.sin(u * Math.PI) * 38;
      jx = lerp(winFrom.x, S.chest.x, e) - Math.sin(ang) * hop;
      jy = lerp(winFrom.y, S.chest.y - 6, e) - Math.cos(ang) * hop;
      scale = 1 - clamp((u - .55) / .45, 0, 1) * .93;
      jelly.happy = 1;
    }
    if (scale > .1) {
      ART.shadow(g, jx, jy, (S.noRope ? 13 : 15) * scale, ang, .32);
      if (S.noRope) { glow(g, jx, jy, 34, '255,205,80', .36); idol.draw(g, jx, jy, { t: time, scale }); }
      else {
        glow(g, jx, jy, 36, S.air < SIM.AIR * .34 && !S.tied ? '150,120,255' : '255,100,175', .3);
        jelly.draw(g, S, jx, jy, { t: time, ang, air: S.tied ? SIM.AIR : S.air, airMax: SIM.AIR, scale, rope: ropePts });
      }
    }
    if (!S.tied && !S.noRope && winT < 0) {
      const q = clamp(S.air / SIM.AIR, 0, 1), a0 = -Math.PI / 2 - ang;
      g.beginPath(); g.arc(jx, jy, 27, 0, TAU); g.strokeStyle = 'rgba(10,6,30,.55)'; g.lineWidth = 6; g.stroke();
      g.beginPath(); g.arc(jx, jy, 27, a0, a0 + q * TAU); g.strokeStyle = q > .35 ? '#5ff0dc' : '#ff6f7f'; g.lineWidth = 3.5; g.lineCap = 'round'; g.stroke(); g.lineCap = 'butt';
    }
  }
  for (const m of S.moths) { const p = SIM.patrolPos(m, S.t); ART.shadow(g, p.x, p.y + 4, 9, ang, .25); ART.drawMoth(g, p.x, p.y, time, p.dir, ang); }
  for (const q of S.balls) ART.drawBall(g, q, time);
  hang.draw(g, time, false);

  // penumbra y claros de luz
  const th = MUNDOS.themeOf(S), all = S.gems.every(q => q.got);
  const lights = [[x, y, 140, 1], ...(S.anchor ? [[S.anchor.x, S.anchor.y, 85, .75]] : []), [S.chest.x, S.chest.y - 6, all ? 115 : 66, all ? 1 : .7], ...hang.lights(time), ...room.lights];
  for (const q of S.gems) if (!q.got) lights.push([q.x, q.y, 56, .85]);
  for (const z of S.zones) lights.push([z.x + T / 2, z.y + T / 2, 56, .7]);
  for (const o of S.rings) lights.push([o.x, o.y, 56, .7]);
  for (const f of S.fruits) if (!f.got) lights.push([f.x, f.y, 52, .85]);
  for (const m of S.moths) { const p = SIM.patrolPos(m, S.t); lights.push([p.x, p.y, 54, .8]); }
  for (const w of S.saws) { const p = w.moving ? SIM.patrolPos(w, S.t) : w; lights.push([p.x, p.y, 50, .7]); }
  for (const b of S.bodies) lights.push([b.x, b.y, b.fuse !== null && b.kind === 'bomb' ? 130 : 44, b.fuse !== null && b.kind === 'bomb' ? 1 : .55]);
  for (const b of S.balls) lights.push([b.x, b.y, 36, .7]);
  for (const b of S.buttons) lights.push([b.x, b.y, 48, .75]);
  for (const p of S.spikes) lights.push([p.x + 20, p.y + 20, 40, .55]);
  for (const f of S.fans) if (f.len) lights.push([f.x + f.dx * 40, f.y + f.dy * 40, 66, .6]);
  for (const c of S.gates) if (!S.open[c.color]) lights.push([c.x, c.y, 52, .8]);
  ART.lighting(g, RW, RH, th.shade, screen === 'portada' ? th.dark * .6 : th.dark, lights);

  g.globalCompositeOperation = 'lighter';
  for (const [lx, ly] of hang.lights(time)) glow(g, lx, ly, 74, theme() === 'mina' ? '10,60,90' : '96,50,10', .55);
  g.globalCompositeOperation = 'source-over';
  parts.draw(g, ang);

  // cierre circular entre salas
  if (iris) {
    const u = iris.t < IRIS_IN ? 1 - iris.t / IRIS_IN : clamp((iris.t - IRIS_IN) / IRIS_OUT, 0, 1);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.beginPath(); g.rect(0, 0, W, H); g.arc(W / 2, view.cy, Math.hypot(W, H) * u * u, 0, TAU, true);
    g.fillStyle = '#07051a'; g.fill('evenodd');
  }
}

/* ---------- tamaño cambiante ---------- */
let resizeT = 0;
function reencuadra() {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => { if (view && (wrap.clientWidth !== view.W || wrap.clientHeight !== view.H || Math.min(window.devicePixelRatio || 1, 2) !== view.base)) reajusta(); }, 120);
}

/* ---------- bucle ---------- */
let last = 0, acc = 0, frame = 0, trabajo = 0, calma = 0, espera = 4, reinicio = false;
function reajusta() { try { resize(); } catch (e) { fallo(e); } }
// la resolución baja solo si la pantalla va de verdad lenta (menos de ~26 fps: a 30 fps no se toca) y sube de nuevo tras un rato tranquilo; la espera crece para no oscilar
function calidad(raw, coste) {
  if (screen !== 'juego' || document.hidden || !(raw > 0 && raw < 250)) { lento = 0; lentoN = 0; trabajo = 0; return; }
  lento += raw; trabajo += coste;
  if (++lentoN < 90) return;
  const media = lento / lentoN;
  lento = 0; lentoN = 0; trabajo = 0;
  if (media > 38 && quality > .66) { quality = Math.max(.66, quality * .85); calma = 0; espera = Math.min(espera + 4, 16); reajusta(); }
  else if (media < 24 && quality < 1) { if (++calma >= espera) { calma = 0; quality = Math.min(1, quality / .85); if (quality > .995) { quality = 1; espera = 4; } reajusta(); } }
  else calma = 0;
}
function loop(now) {
  requestAnimationFrame(loop);               // lo primero: si algo falla en este fotograma, el siguiente llega igual
  const t0 = performance.now(), raw = now - last;
  const dt = Math.min(.1, Math.max(0, raw / 1000)); last = now; acc += dt;
  let n = 0;
  while (acc >= 1 / 60 && n < 6) { try { update(1 / 60); } catch (e) { fallo(e); } acc -= 1 / 60; n++; }
  if (n === 6) acc = 0;
  try { render(screen === 'pausa' ? 1 : clamp(acc * 60, 0, 1)); } catch (e) { fallo(e); reinicio = true; }
  try {
    SFX.schedule(S ? MUNDOS.nameOf(S) : 'templo'); SFX.rumble(screen === 'juego' && S.state === 'play' ? Math.min(1, Math.abs(S.angV) / 2.2) : 0);
    SFX.wind(screen === 'juego' && S.fans.length ? clamp(1.2 - Math.min(...S.fans.map(f => Math.hypot(S.x - f.x, S.y - f.y))) / 200, 0, 1) : 0);
  } catch (e) { /* sin sonido */ }
  calidad(raw, performance.now() - t0);
  if ((++frame & 7) === 0 && view && Math.min(window.devicePixelRatio || 1, 2) !== view.base) reajusta();   // la ventana pasó a otra pantalla o cambió el zoom
}

/* ---------- controles ---------- */
const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', Space: 'cut' };
function toggleMap() {
  if (screen !== 'juego') return;
  overview = !overview; introT = 0;
  $('bMapa').setAttribute('aria-pressed', overview);
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (screen === 'coleccion') { if (COLECCION.tecla(e.code)) e.preventDefault(); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (screen === 'juego' && S.state === 'play') show('pausa'); else if (screen === 'pausa') show('juego'); else if (screen === 'salas') { screen = 'portada'; show('portada'); }
    e.preventDefault(); return;
  }
  if (e.code === 'KeyR' && (screen === 'juego' || screen === 'pausa' || screen === 'victoria')) { if (!e.repeat) restart(); return; }
  if (screen !== 'juego') return;
  if (e.code === 'KeyM' || e.code === 'KeyZ') { if (!e.repeat) toggleMap(); return; }
  const k = KEYS[e.code];
  if (k) { e.preventDefault(); SFX.init(); keys[k] = 1; }
});
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) { keys[k] = 0; if (screen === 'juego') e.preventDefault(); } });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (screen === 'juego' && S.state === 'play') show('pausa'); } else reencuadra(); });

for (const b of $('mandos').querySelectorAll('button')) {
  const set = v => { keys[b.dataset.k] = v; b.classList.toggle('on', !!v); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); SFX.init(); set(1); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) b.addEventListener(ev, () => set(0));
  b.addEventListener('contextmenu', e => e.preventDefault());
}

// arrastrar en círculo gira la sala
const angleAt = e => { const r = cv.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - view.cy, e.clientX - r.left - view.cx); };
cv.addEventListener('pointerdown', e => {
  if (screen !== 'juego' || S.state !== 'play') return;
  SFX.init(); introT = 0;
  drag = { id: e.pointerId, last: angleAt(e), target: S.ang };
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
});
cv.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const a = angleAt(e); let d = a - drag.last;
  if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
  drag.last = a; drag.target += d;
});
for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, e => { if (drag && e.pointerId === drag.id) drag = null; });
addEventListener('touchstart', () => { if (!touch) { touch = true; resize(); if (screen === 'juego') { $('mandos').hidden = false; $('teclas').hidden = true; } } }, { passive: true });

/* ---------- botones ---------- */
const SPEEDS = [[.7, 'Suave'], [1, 'Normal'], [1.3, 'Rápido']];
function syncOptions() {
  SFX.set('music', prog.music); SFX.set('fx', prog.fx);
  for (const b of document.querySelectorAll('[data-op]')) {
    const on = prog[b.dataset.op];
    b.classList.toggle('no', !on); b.setAttribute('aria-pressed', !!on);
  }
  const sp = SPEEDS.find(v => v[0] === prog.speed) || SPEEDS[1];
  $('bGiro').textContent = 'Giro: ' + sp[1].toLowerCase();
}
for (const b of document.querySelectorAll('[data-op]')) b.onclick = () => { SFX.init(); prog[b.dataset.op] = !prog[b.dataset.op]; save(); syncOptions(); SFX.play('click'); b.blur(); };
$('bGiro').onclick = () => { sound('click'); const i = SPEEDS.findIndex(v => v[0] === prog.speed); prog.speed = SPEEDS[(i + 1) % SPEEDS.length][0]; save(); syncOptions(); };
$('bJugar').onclick = () => { sound('click'); const i = SIM.LEVELS.findIndex((_, j) => !prog.stars[j]); start(i < 0 ? 0 : i); };
$('bSalas').onclick = () => { sound('click'); screen = 'salas'; buildMap(); show('salas'); };
$('bVolver').onclick = () => { sound('click'); screen = 'portada'; show('portada'); };
$('bPausa').onclick = () => { sound('click'); if (screen === 'juego' && S.state === 'play') show('pausa'); else if (screen === 'pausa') show('juego'); };
$('bMapa').onclick = () => { sound('click'); $('bMapa').blur(); toggleMap(); };
$('bReiniciar').onclick = () => { sound('click'); $('bReiniciar').blur(); restart(); };
$('bSeguir').onclick = () => { sound('click'); show('juego'); };
$('bRepetirP').onclick = () => { sound('click'); restart(); };
$('bSalasP').onclick = () => { sound('click'); toMap(); };
$('bInicio').onclick = () => { sound('click'); toTitle(); };
$('bSiguiente').onclick = () => {
  sound('click');
  const lv = level, despues = () => { if (lv === LAST) toMap(); else start(lv + 1); };   // demo() cambia `level`, por eso se guarda aquí
  if (estatuillaNueva >= 0) abreColeccion(estatuillaNueva, despues); else despues();
};
$('bColeccion').onclick = () => { sound('click'); abreColeccion(-1, toTitle); };
$('bColeccionM').onclick = () => { sound('click'); abreColeccion(-1, toMap); };
$('bRepetir').onclick = () => { sound('click'); restart(); };
$('bSalasV').onclick = () => { sound('click'); toMap(); };

/* ---------- arranque ---------- */
new ResizeObserver(reencuadra).observe(wrap);
addEventListener('orientationchange', reencuadra);
addEventListener('pageshow', reencuadra);
if (window.visualViewport) visualViewport.addEventListener('resize', reencuadra);

COLECCION.init({ pantalla: $('coleccion'), vitrina: document.querySelector('.vitrina'), lienzo: $('lienzoCol'), titulo: $('colTitulo'), sub: $('colSub'),
  nombre: $('colNombre'), texto: $('colTexto'), seguir: $('bColSeguir'), tiene: estatuillas, sonido: (n, a) => sound(n, a) });

let booted = false;
function boot(data) {
  if (booted) return; booted = true;
  try { resize(); } catch (e) { fallo(e); }
  try { syncOptions(); } catch (e) { fallo(e); }
  try {
    if (data && data.playing && SIM.LEVELS[data.level]) { screen = 'juego'; load(data.level); introT = 0; show('juego'); }
    else { screen = 'portada'; demo(); show('portada'); }
  } catch (e) { fallo(e); screen = 'portada'; try { show('portada'); } catch (e2) { /* se verá el aviso */ } }
  requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
}
const hot = window.claude && window.claude.hot;
try { if (hot && hot.snapshot) hot.snapshot(() => ({ level, playing: screen === 'juego' || screen === 'pausa' })); } catch (e) { /* sin actualización en caliente */ }
// el visor puede devolver el estado anterior al actualizar la página; si no contesta, se arranca igual
let pedido = false;
const go = () => {
  if (pedido) return; pedido = true;
  const desde = d => boot(d || {});
  try { if (hot && typeof hot.ready === 'function') hot.ready(desde); else desde(hot && hot.data); } catch (e) { desde({}); }
  setTimeout(() => desde(hot && hot.data), 1500);
};
// espera a la tipografía para que los textos del lienzo salgan bien
try { (document.fonts && document.fonts.load ? document.fonts.load("15px 'Lilita One'").then(go, go) : go()); } catch (e) { go(); }
setTimeout(go, 800);
/*PRUEBAS*/
})();
