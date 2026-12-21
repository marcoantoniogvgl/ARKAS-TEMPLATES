/* ============================================================
   SONIDO Y MÚSICA sintetizados (sin archivos)
   ============================================================ */
const SFX = (() => {
'use strict';
let ac = null, fx, music, noiseBuf, rumbleG, windG, nextT = 0, stepN = 0, tune = '';
const on = { fx: true, music: true };
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

function init() {
  try {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ac = new C();
      const out = ac.createDynamicsCompressor(); out.connect(ac.destination);
      fx = ac.createGain(); fx.gain.value = on.fx ? .75 : 0; fx.connect(out);
      music = ac.createGain(); music.gain.value = on.music ? .3 : 0; music.connect(out);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // roce de piedra mientras la sala gira
      const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160;
      rumbleG = ac.createGain(); rumbleG.gain.value = 0;
      src.connect(f); f.connect(rumbleG); rumbleG.connect(fx); src.start();
      // silbido de los ventiladores
      const air = ac.createBufferSource(); air.buffer = noiseBuf; air.loop = true;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = .8;
      windG = ac.createGain(); windG.gain.value = 0;
      air.connect(bp); bp.connect(windG); windG.connect(fx); air.start(0, .5);
    }
    if (ac.state === 'suspended') { const r = ac.resume(); if (r && r.catch) r.catch(() => {}); }
  } catch (e) { ac = null; }
}

function env(node, bus, vol, dur, t, attack) {
  const g = ac.createGain();
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  node.connect(g); g.connect(bus);
}
function tone(f, dur, o = {}) {
  const t = o.t ?? ac.currentTime + (o.delay || 0), osc = ac.createOscillator();
  osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  env(osc, o.bus || fx, o.vol || .2, dur, t, o.attack || .006);
  osc.start(t); osc.stop(t + dur + .03);
}
function noise(dur, o = {}) {
  const t = o.t ?? ac.currentTime + (o.delay || 0), src = ac.createBufferSource(), f = ac.createBiquadFilter();
  src.buffer = noiseBuf; f.type = o.type || 'lowpass'; f.Q.value = o.q || 1;
  f.frequency.setValueAtTime(o.freq || 800, t);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  src.connect(f); env(f, o.bus || fx, o.vol || .2, dur, t, .004);
  src.start(t, Math.random() * .4); src.stop(t + dur + .03);
}

const sounds = {
  tick: () => { tone(1350 + Math.random() * 180, .028, { type: 'square', vol: .03 }); noise(.018, { type: 'highpass', freq: 3200, vol: .05 }); },
  hit: v => { const k = Math.min(1, (v - 110) / 450); noise(.13, { freq: 240 + k * 520, vol: .1 + k * .34 }); tone(200 - k * 60, .15, { to: 70, vol: .08 + k * .22 }); },
  snap: () => { tone(175, .36, { type: 'triangle', to: 132, vol: .2 }); tone(352, .2, { to: 296, vol: .07 }); },
  wrap: () => tone(940, .05, { type: 'triangle', to: 610, vol: .06 }),
  cut: () => { noise(.09, { type: 'bandpass', freq: 3600, q: 2, vol: .4 }); tone(720, .2, { type: 'sawtooth', to: 140, vol: .06 }); },
  tie: () => { tone(392, .11, { type: 'triangle', vol: .2 }); tone(587, .18, { type: 'triangle', vol: .2, delay: .08 }); },
  gem: n => { const base = [76, 79, 83, 84, 88][(n - 1) % 5]; [0, 7, 12].forEach((st, i) => tone(hz(base + st), .5 - i * .08, { vol: .17 - i * .035, delay: i * .055 })); },
  door: () => { noise(.85, { freq: 230, to: 80, vol: .55 }); [0, .18, .36, .54].forEach(d => tone(118, .08, { type: 'square', to: 58, vol: .09, delay: d })); tone(hz(64), .5, { type: 'triangle', vol: .16, delay: .72 }); },
  die: () => { noise(.34, { freq: 1300, to: 110, vol: .45 }); tone(430, .52, { type: 'sawtooth', to: 52, vol: .12 }); },
  win: () => { [72, 76, 79, 84].forEach((m, i) => tone(hz(m), .3, { type: 'triangle', vol: .22, delay: i * .1 })); [72, 76, 79, 84].forEach(m => tone(hz(m), .95, { vol: .09, delay: .45 })); for (let i = 0; i < 10; i++) tone(hz(96 + (i * 5) % 12), .08, { vol: .045, delay: .5 + i * .06 }); },
  star: n => { tone(hz(74 + n * 4), .36, { type: 'triangle', vol: .22 }); tone(hz(86 + n * 4), .36, { vol: .09, delay: .03 }); },
  click: () => tone(520, .07, { type: 'triangle', to: 790, vol: .17 }),
  boom: () => { noise(.9, { freq: 900, to: 50, vol: .9 }); tone(120, .7, { to: 28, vol: .6 }); noise(.16, { type: 'highpass', freq: 1800, vol: .3 }); tone(60, .9, { type: 'triangle', to: 30, vol: .35, delay: .05 }); },
  light: () => { noise(.5, { type: 'highpass', freq: 4200, vol: .16 }); tone(880, .09, { type: 'square', vol: .05 }); tone(1180, .09, { type: 'square', vol: .05, delay: .09 }); },
  crumble: () => { noise(.35, { freq: 500, to: 120, vol: .4 }); },
  boing: () => { tone(170, .26, { to: 520, vol: .26 }); tone(340, .18, { type: 'triangle', to: 760, vol: .08, delay: .02 }); },
  thud: ev => { const k = Math.min(1, (ev.v - 200) / 450); if (ev.kind === 'rock') { tone(95, .22, { to: 45, vol: .2 + k * .3 }); noise(.18, { freq: 380, vol: .15 + k * .25 }); } else tone(210, .09, { type: 'triangle', to: 120, vol: .08 + k * .1 }); },
  snip: () => { noise(.14, { type: 'bandpass', freq: 5200, q: 3, vol: .6 }); tone(1500, .16, { type: 'sawtooth', to: 260, vol: .11 }); },
  button: () => { tone(300, .06, { type: 'square', vol: .12 }); tone(620, .14, { type: 'triangle', vol: .2, delay: .06 }); noise(.05, { type: 'highpass', freq: 2500, vol: .12 }); },
  fruit: () => { [67, 71, 74, 79].forEach((m, i) => tone(hz(m), .16, { type: 'triangle', vol: .18, delay: i * .045 })); noise(.09, { freq: 700, vol: .18 }); },
  spit: () => { tone(520, .16, { type: 'sawtooth', to: 130, vol: .07 }); noise(.09, { type: 'bandpass', freq: 800, q: 2, vol: .2 }); },
  splat: () => { noise(.13, { freq: 900, to: 200, vol: .22 }); },
  squish: () => { noise(.24, { freq: 1600, to: 160, vol: .4 }); tone(260, .22, { to: 70, vol: .2 }); tone(700, .12, { to: 300, vol: .07, delay: .05 }); },
  ready: () => { [79, 83, 86, 91].forEach((m, i) => tone(hz(m), .42, { vol: .12, delay: .12 + i * .07 })); },
  clink: v => { const k = Math.min(1, (v - 110) / 450); tone(1850 + Math.random() * 260, .26, { type: 'triangle', to: 1520, vol: .05 + k * .12 }); tone(3150, .14, { vol: .02 + k * .05 }); tone(190 - k * 40, .1, { to: 90, vol: .06 + k * .12 }); noise(.05, { type: 'highpass', freq: 3600, vol: .05 + k * .1 }); },
  shatter: () => { noise(.38, { type: 'bandpass', freq: 3800, to: 500, q: 1.2, vol: .5 }); tone(95, .3, { type: 'sawtooth', to: 40, vol: .16 }); tone(150, .34, { to: 52, vol: .3 }); [0, 1, 2, 3, 4, 5].forEach(i => tone(1500 + Math.random() * 2400, .16, { vol: .05, delay: .03 + i * .04 })); },
  coins: () => { for (let i = 0; i < 14; i++) tone(hz(91 + (i * 7) % 11), .07, { type: 'square', vol: .028, delay: i * .045 + Math.random() * .02 }); },
};
function play(name, arg) { if (ac && on.fx && ac.state === 'running') sounds[name](arg); }
function rumble(x) { if (ac && rumbleG) rumbleG.gain.setTargetAtTime(x * .32, ac.currentTime, .05); }
function wind(x) { if (ac && windG) windG.gain.setTargetAtTime(x * .12, ac.currentTime, .1); }

/* ---- música: una pieza corta para cada mundo ---- */
// acorde por compás (nota raíz y tercera), bajo, melodía y percusión
const TUNES = {
  palacio: { bpm: 106, swing: .16, root: [45, 45, 41, 40, 45, 48, 38, 40], third: [3, 3, 4, 4, 3, 4, 3, 4], lead: 'sine', perc: 'brush',
    bass: { 0: 0, 3: 12, 6: 7, 8: 12, 11: 't', 14: 7 },
    mel: { 0: 76, 3: 72, 6: 69, 8: 71, 10: 72, 28: 76, 32: 77, 35: 72, 38: 69, 40: 72, 48: 71, 51: 68, 54: 64, 60: 68, 62: 71, 64: 69, 66: 72, 68: 76, 72: 81, 75: 79, 78: 76, 80: 79, 83: 76, 86: 72, 88: 74, 90: 76, 96: 77, 99: 81, 102: 77, 104: 74, 112: 76, 115: 74, 118: 71, 120: 68, 124: 64 } },
  cripta: { bpm: 98, swing: .08, root: [45, 45, 46, 45, 45, 41, 46, 40], third: [4, 4, 4, 3, 4, 4, 4, 4], lead: 'marimba', perc: 'wood',
    bass: { 0: 0, 3: 12, 6: 7, 8: 12, 11: 't', 14: 7 },
    mel: { 0: 76, 3: 77, 6: 76, 8: 73, 10: 70, 12: 69, 16: 73, 19: 74, 22: 73, 24: 70, 26: 69, 28: 70, 32: 77, 35: 76, 38: 74, 40: 73, 42: 70, 44: 69, 48: 70, 51: 73, 54: 76, 56: 74, 58: 73, 60: 70, 64: 76, 67: 77, 70: 76, 72: 73, 74: 70, 76: 69, 80: 73, 83: 74, 86: 76, 88: 77, 90: 76, 92: 74, 96: 77, 99: 76, 102: 73, 104: 70, 106: 69, 108: 70, 112: 73, 115: 70, 118: 69, 120: 70, 122: 73, 124: 76 } },
  templo: { bpm: 90, swing: .1, root: [38, 38, 43, 43, 36, 36, 45, 38], third: [3, 3, 4, 4, 4, 4, 3, 3], lead: 'marimba', perc: 'wood',
    bass: { 0: 0, 7: 7, 10: 12 },
    mel: { 0: 74, 4: 77, 6: 81, 12: 79, 16: 77, 20: 74, 24: 72, 32: 79, 36: 83, 38: 86, 44: 83, 48: 81, 52: 79, 64: 76, 68: 79, 70: 84, 76: 79, 80: 76, 84: 72, 96: 81, 98: 79, 100: 76, 104: 72, 112: 74, 118: 69, 120: 74 } },
  mina: { bpm: 80, swing: 0, root: [40, 40, 36, 36, 43, 43, 35, 35], third: [3, 3, 4, 4, 4, 4, 3, 3], lead: 'bell', perc: 'drip',
    bass: { 0: 0, 8: 7, 14: 't' },
    mel: { 0: 76, 6: 79, 10: 83, 22: 81, 32: 84, 38: 79, 42: 76, 54: 72, 64: 79, 70: 83, 74: 86, 86: 83, 96: 78, 102: 74, 106: 71, 118: 75 } },
  torre: { bpm: 116, swing: 0, root: [48, 45, 41, 43, 48, 52, 41, 43], third: [4, 3, 4, 4, 4, 3, 4, 4], lead: 'square', perc: 'tick',
    bass: { 0: 0, 4: 7, 8: 12, 12: 7 },
    mel: { 0: 72, 2: 76, 4: 79, 8: 76, 16: 69, 18: 72, 20: 76, 24: 72, 32: 65, 34: 69, 36: 72, 38: 77, 40: 76, 44: 72, 48: 67, 50: 71, 52: 74, 56: 79, 64: 84, 66: 83, 68: 79, 72: 76, 80: 83, 82: 79, 84: 76, 88: 71, 96: 77, 100: 76, 104: 72, 108: 69, 112: 74, 116: 71, 120: 67, 124: 71 } },
};
function beat(T, n, t) {
  const bar = n >> 4, s = n % 16, r = T.root[bar], th = T.third[bar], b = T.bass[s], m = T.mel[n];
  if (b !== undefined) tone(hz(r + (b === 't' ? th : b)), .3, { type: 'triangle', vol: .58, t, bus: music });
  if (T.perc === 'brush') { if (s === 4 || s === 12) noise(.07, { type: 'bandpass', freq: 2300, q: 5, vol: .55, t, bus: music }); if (s % 4 === 2) noise(.035, { type: 'highpass', freq: 7200, vol: .1, t, bus: music }); }
  else if (T.perc === 'wood') { if (s === 4 || s === 10 || s === 12) tone(s === 10 ? 620 : 820, .07, { type: 'triangle', to: 500, vol: .2, t, bus: music }); if (s % 2 === 0) noise(.03, { type: 'highpass', freq: 6000, vol: s % 4 ? .045 : .08, t, bus: music }); }
  else if (T.perc === 'drip') { if (s === 6 || s === 13) tone(s === 6 ? 1400 : 1050, .12, { to: s === 6 ? 2100 : 1600, vol: .07, t, bus: music }); if (s === 8) noise(.2, { freq: 260, vol: .3, t, bus: music }); }
  else { if (s % 4 === 0) tone(s % 8 ? 1900 : 2500, .025, { type: 'square', vol: .05, t, bus: music }); if (s === 4 || s === 12) noise(.06, { type: 'bandpass', freq: 1800, q: 3, vol: .4, t, bus: music }); }
  if (s === (T.perc === 'tick' ? 6 : 10) && bar % 2) [12, 12 + th, 19].forEach(i => tone(hz(r + i + 12), .2, { type: 'square', vol: .022, t, bus: music }));
  if (s === 0) [0, th, 7].forEach(i => tone(hz(r + i + 12), 1.6, { vol: .045, attack: .25, t, bus: music }));
  if (m) {
    if (T.lead === 'marimba') { tone(hz(m), .4, { vol: .24, t, bus: music }); tone(hz(m) * 4, .07, { vol: .04, t, bus: music }); }
    else if (T.lead === 'bell') { tone(hz(m), 1.2, { vol: .13, t, bus: music }); tone(hz(m) * 2.76, .5, { vol: .03, t, bus: music }); tone(hz(m), .8, { vol: .05, t: t + .28, bus: music }); }
    else if (T.lead === 'square') { tone(hz(m), .22, { type: 'square', vol: .055, t, bus: music }); tone(hz(m), .4, { vol: .12, t, bus: music }); }
    else { tone(hz(m), .55, { vol: .2, t, bus: music }); tone(hz(m + 12), .22, { type: 'triangle', vol: .045, t, bus: music }); }
  }
}
function schedule(theme) {
  if (!ac || ac.state !== 'running') return;
  const T = TUNES[theme] || TUNES.palacio;
  if (tune !== theme) { tune = theme; stepN = 0; }
  if (nextT < ac.currentTime) nextT = ac.currentTime + .06;
  const step = 60 / T.bpm / 4;
  while (nextT < ac.currentTime + .28) {
    if (on.music) beat(T, stepN, nextT);
    nextT += step * (stepN % 2 ? 1 - T.swing : 1 + T.swing);
    stepN = (stepN + 1) % 128;
  }
}
function set(kind, v) {
  on[kind] = v;
  if (ac) (kind === 'fx' ? fx : music).gain.value = v ? (kind === 'fx' ? .75 : .3) : 0;
}
return { init, play, rumble, wind, schedule, set, on };
})();
