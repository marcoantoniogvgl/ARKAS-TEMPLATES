'use strict';
// ============ BASE: constantes, utilidades y controles ============
const VW = 480, VH = 270, TS = 16, ROWS = 17;          // VW x VH: interfaz
const CW = 480, CH = 270, ZOOM = VW / CW, LH = ROWS * TS; // CW x CH: lo que ve la cámara

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const approach = (v, obj, d) => v < obj ? Math.min(v + d, obj) : Math.max(v - d, obj);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[(Math.random() * arr.length) | 0];
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const easeOutBack = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

// Generador con semilla: el arte y los decorados salen siempre iguales
function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  return [c, x];
}

// Almacenamiento que nunca rompe el juego
const store = {
  get(k, def) { try { const v = localStorage.getItem('derrumbe.' + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem('derrumbe.' + k, JSON.stringify(v)); } catch (e) { } }
};

// ---------- Controles ----------
const held = new Set(), pressed = new Set();
let lastDevice = 'keys';

const KEYMAP = {
  solo: [{
    left: ['ArrowLeft', 'KeyA', 'TouchLeft', 'P0left'], right: ['ArrowRight', 'KeyD', 'TouchRight', 'P0right'],
    down: ['ArrowDown', 'KeyS', 'TouchDown', 'P0down'],
    jump: ['Space', 'ArrowUp', 'KeyW', 'KeyZ', 'KeyK', 'TouchJump', 'P0jump'],
    act: ['KeyX', 'KeyJ', 'ShiftLeft', 'ShiftRight', 'KeyE', 'TouchAct', 'P0act']
  }],
  duo: [
    { left: ['ArrowLeft', 'TouchLeft', 'P0left'], right: ['ArrowRight', 'TouchRight', 'P0right'], down: ['ArrowDown', 'TouchDown', 'P0down'],
      jump: ['ArrowUp', 'TouchJump', 'P0jump'], act: ['ShiftRight', 'Period', 'Numpad0', 'Enter', 'TouchAct', 'P0act'] },
    { left: ['KeyA', 'P1left'], right: ['KeyD', 'P1right'], down: ['KeyS', 'P1down'],
      jump: ['KeyW', 'Space', 'P1jump'], act: ['KeyG', 'KeyE', 'P1act'] }
  ]
};

function readInput(i, duo) {
  const m = duo ? KEYMAP.duo[i] : KEYMAP.solo[0];
  const h = a => a.some(k => held.has(k)), p = a => a.some(k => pressed.has(k));
  return { left: h(m.left), right: h(m.right), down: h(m.down), jump: h(m.jump),
           jumpP: p(m.jump), downP: p(m.down), actP: p(m.act) };
}

const anyPressed = (...codes) => codes.some(k => pressed.has(k));
const menuKeys = {
  up: () => anyPressed('ArrowUp', 'KeyW', 'P0up', 'P1up'),
  down: () => anyPressed('ArrowDown', 'KeyS', 'P0down', 'P1down', 'TouchDown'),
  left: () => anyPressed('ArrowLeft', 'KeyA', 'P0left', 'P1left', 'TouchLeft'),
  right: () => anyPressed('ArrowRight', 'KeyD', 'P0right', 'P1right', 'TouchRight'),
  ok: () => anyPressed('Enter', 'Space', 'KeyZ', 'P0jump', 'P1jump', 'TouchJump', 'NumpadEnter'),
  back: () => anyPressed('Escape', 'Backspace', 'P0act', 'P1act', 'TouchAct'),
  pause: () => anyPressed('Escape', 'KeyP', 'P0start', 'P1start', 'TouchPause')
};

function keyDown(code) { if (!held.has(code)) pressed.add(code); held.add(code); }
function keyUp(code) { held.delete(code); }

addEventListener('keydown', e => {
  if (/^(Arrow|Space)/.test(e.code) || e.code === 'Backspace') e.preventDefault();
  lastDevice = 'keys';
  Audio8.unlock();
  if (!e.repeat) keyDown(e.code);
});
addEventListener('keyup', e => keyUp(e.code));
addEventListener('blur', () => { held.clear(); if (typeof autoPause === 'function') autoPause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && typeof autoPause === 'function') autoPause(); });

// Botones táctiles: se puede deslizar el dedo de un botón a otro
const touchBox = document.getElementById('tactil');
const fingers = new Map();
function refreshTouch() {
  for (const b of touchBox.querySelectorAll('button')) {
    const k = b.dataset.k, on = [...fingers.values()].includes(k);
    b.classList.toggle('on', on);
    if (on) keyDown(k); else keyUp(k);
  }
}
function fingerAt(e) {
  const el = document.elementFromPoint(e.clientX, e.clientY);
  return el && el.dataset ? el.dataset.k || null : null;
}
touchBox.addEventListener('pointerdown', e => {
  e.preventDefault(); Audio8.unlock(); lastDevice = 'touch';
  const k = fingerAt(e);
  if (k) { fingers.set(e.pointerId, k); try { e.target.releasePointerCapture(e.pointerId); } catch (_) { } refreshTouch(); }
});
addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, fingerAt(e)); refreshTouch(); } });
for (const ev of ['pointerup', 'pointercancel'])
  addEventListener(ev, e => { if (fingers.delete(e.pointerId)) refreshTouch(); });
if (matchMedia('(pointer: coarse)').matches) { touchBox.classList.add('visible'); lastDevice = 'touch'; }

// Mando (API Gamepad)
const padPrev = [{}, {}];
function pollPads() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (let i = 0; i < 2; i++) {
    const p = pads[i];
    if (!p) continue;
    const b = n => p.buttons[n] && p.buttons[n].pressed;
    const now = {
      left: b(14) || p.axes[0] < -.45, right: b(15) || p.axes[0] > .45,
      up: b(12) || p.axes[1] < -.6, down: b(13) || p.axes[1] > .6,
      jump: b(0), act: b(1) || b(2), start: b(9)
    };
    for (const k in now) {
      if (now[k] && !padPrev[i][k]) { keyDown('P' + i + k); lastDevice = 'pad'; Audio8.unlock(); }
      else if (!now[k] && padPrev[i][k]) keyUp('P' + i + k);
    }
    padPrev[i] = now;
  }
}
// ============ AUDIO: efectos y música chiptune sintetizados ============
const Audio8 = (() => {
  let ac = null, master, sfxBus, musBus, noiseBuf, timer = null;
  let track = null, trackName = null, step = 0, nextT = 0, tempoMul = 1;
  const cfg = store.get('audio', { music: true, sfx: true });

  function init() {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return false;
    ac = new A();
    const comp = ac.createDynamicsCompressor();
    comp.connect(ac.destination);
    master = ac.createGain(); master.gain.value = .9; master.connect(comp);
    sfxBus = ac.createGain(); sfxBus.gain.value = cfg.sfx ? 1 : 0; sfxBus.connect(master);
    musBus = ac.createGain(); musBus.gain.value = cfg.music ? .55 : 0; musBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(schedule, 25);
    return true;
  }

  function tone(f, f2, dur, type = 'square', vol = .1, when = 0, bus = sfxBus, attack = .005) {
    if (!ac) return;
    const t = ac.currentTime + when;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + dur + .02);
  }

  function noise(dur, vol, f, f2, type = 'lowpass', when = 0, bus = sfxBus) {
    if (!ac) return;
    const t = ac.currentTime + when;
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf;
    fl.type = type;
    fl.frequency.setValueAtTime(f, t);
    fl.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(bus);
    s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  }

  const arp = (notes, gap, dur, type, vol) => notes.forEach((f, i) => tone(f, f, dur, type, vol, i * gap));

  const FX = {
    jump: () => tone(240, 520, .13, 'square', .07),
    jump2: () => { tone(380, 880, .14, 'square', .07); noise(.1, .08, 3000, 800, 'highpass'); },
    wall: () => { tone(300, 640, .12, 'square', .07); noise(.06, .12, 900, 300); },
    land: () => noise(.07, .14, 500, 120),
    step: () => noise(.035, .045, 900, 400),
    pound: () => { tone(160, 40, .25, 'triangle', .3); noise(.25, .3, 900, 80); },
    stomp: () => { tone(520, 140, .14, 'square', .1); noise(.1, .2, 1200, 200); },
    gem: k => { const f = 880 * Math.pow(2, Math.min(k || 0, 12) / 12); tone(f, f, .07, 'square', .045); tone(f * 1.5, f * 1.5, .14, 'square', .04, .05); },
    ruby: () => arp([784, 988, 1175, 1568], .05, .16, 'square', .05),
    relic: () => { arp([523, 659, 784, 1047, 784, 1047, 1319], .08, .28, 'triangle', .14); },
    power: () => arp([392, 494, 587, 784, 988], .055, .14, 'square', .06),
    heart: () => arp([659, 784, 1319], .09, .22, 'triangle', .14),
    hurt: () => { tone(340, 80, .25, 'sawtooth', .12); noise(.15, .2, 2000, 300); },
    death: () => { arp([494, 440, 370, 294, 220], .09, .16, 'square', .08); noise(.4, .15, 1000, 80, 'lowpass', .1); },
    check: () => arp([523, 784, 1047], .1, .3, 'triangle', .13),
    crumble: () => noise(.22, .16, 700, 90),
    crack: () => noise(.06, .18, 2400, 600, 'bandpass'),
    boom: () => { tone(120, 28, .55, 'triangle', .45); noise(.6, .55, 2600, 60); },
    fuse: () => noise(.3, .06, 5000, 3000, 'highpass'),
    spring: () => { tone(180, 720, .22, 'triangle', .22); tone(360, 1440, .18, 'square', .03, .03); },
    bonk: () => { tone(220, 110, .09, 'square', .1); tone(1320, 1760, .1, 'square', .03, .05); },
    bat: () => tone(1700, 900, .12, 'sawtooth', .025),
    fire: () => noise(.6, .12, 500, 2200, 'bandpass'),
    clank: () => { tone(1250, 1180, .12, 'square', .03); tone(1870, 1800, .08, 'square', .02); },
    rumble: () => { noise(.9, .28, 220, 60); tone(60, 35, .8, 'sawtooth', .08); },
    throw: () => noise(.12, .12, 600, 2400, 'bandpass'),
    splash: () => noise(.45, .28, 1800, 200),
    roar: () => { tone(110, 55, .9, 'sawtooth', .2); tone(116, 50, .9, 'sawtooth', .14); noise(.8, .25, 700, 100); },
    drip: () => tone(900, 1700, .09, 'sine', .05),
    build: () => { noise(.09, .05, 420, 140); tone(150, 90, .07, 'triangle', .05); },
    coin: k => { const f = 1180 * Math.pow(2, Math.min(k || 0, 12) / 24); tone(f, f, .045, 'square', .03); tone(f * 1.33, f * 1.33, .09, 'square', .03, .035); },
    letter: () => arp([659, 880, 1109, 1319], .06, .22, 'triangle', .14),
    chest: () => { noise(.12, .2, 900, 200); arp([523, 784, 1047, 1568], .06, .16, 'square', .05); },
    clock: () => { for (let i = 0; i < 4; i++) tone(i % 2 ? 1500 : 1100, i % 2 ? 1500 : 1100, .05, 'square', .05, i * .12); },
    life: () => arp([523, 659, 784, 659, 1047, 1319], .07, .16, 'square', .06),
    cart: () => noise(.06, .06, 1500, 700, 'bandpass'),
    crash: () => { noise(.5, .5, 3000, 100); tone(200, 40, .4, 'sawtooth', .15); tone(1600, 300, .25, 'square', .05); },
    door: () => { tone(200, 140, .25, 'triangle', .2); noise(.3, .15, 500, 120); },
    slam: () => { noise(.25, .35, 800, 80); tone(90, 40, .2, 'triangle', .3); },
    dart: () => noise(.08, .1, 4000, 1500, 'highpass'),
    sel: () => tone(660, 660, .05, 'square', .05),
    ok: () => arp([660, 990], .05, .09, 'square', .06),
    pause: () => arp([520, 390], .07, .1, 'square', .05),
    revive: () => arp([440, 660, 880, 1320], .05, .12, 'triangle', .13),
    win: () => { arp([523, 659, 784, 1047], .11, .2, 'square', .08); arp([0, 0, 0, 0].map((_, i) => [1319, 1175, 1319, 1568][i]), .11, .5, 'triangle', .08); tone(1568, 1568, .8, 'square', .06, .48); },
    over: () => arp([392, 370, 349, 262], .22, .34, 'triangle', .16)
  };

  // ---- Música: patrones de semicorcheas ('.' silencio, '-' prolonga) ----
  const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const freq = n => 440 * Math.pow(2, (SEMI[n.slice(0, -1)] - 9) / 12 + (+n.slice(-1) - 4));
  function seq(bars) {
    const t = bars.join(' ').trim().split(/\s+/), out = [];
    for (let i = 0; i < t.length; i++) {
      if (t[i] === '.' || t[i] === '-') { out.push(null); continue; }
      let len = 1;
      while (t[i + len] === '-') len++;
      out.push({ f: freq(t[i]), len });
    }
    return out;
  }
  const SONGS = {
    title: { bpm: 96, leadType: 'square', leadVol: .045,
      lead: ['E5 - - - C5 - - - A4 - - - C5 - D5 -', 'C5 - - - A4 - - - F4 - - - . . . .', 'E5 - - - G5 - - - E5 - D5 - C5 - - -', 'D5 - - - - - - - B4 - - - D5 - - -'],
      bass: ['A2 - - - . . E3 - A2 - - - . . E3 -', 'F2 - - - . . C3 - F2 - - - . . C3 -', 'C3 - - - . . G3 - C3 - - - . . G3 -', 'G2 - - - . . D3 - G2 - - - . . D3 -'],
      arp: ['A3 . C4 . E4 . C4 . A3 . C4 . E4 . C4 .', 'F3 . A3 . C4 . A3 . F3 . A3 . C4 . A3 .', 'C4 . E4 . G4 . E4 . C4 . E4 . G4 . E4 .', 'G3 . B3 . D4 . B3 . G3 . B3 . D4 . B3 .'],
      drums: 'k...h...k...h.h.' },
    mine: { bpm: 132, leadType: 'square', leadVol: .045,
      lead: ['D5 . F5 . A5 - . G5 . F5 . . E5 . D5 .', 'C5 . E5 . G5 - . . . E5 . . C5 - - .', 'A#4 . D5 . F5 - . E5 . D5 . . C5 . A#4 .', 'A4 - . C#5 . E5 - . A5 - - . . . . .'],
      bass: ['D2 . D3 . . D2 . D3 D2 . D3 . . D2 F2 .', 'C2 . C3 . . C2 . C3 C2 . C3 . . C2 E2 .', 'A#1 . A#2 . . A#1 . A#2 A#1 . A#2 . . A#1 D2 .', 'A1 . A2 . . A1 . A2 A1 . A2 . . G2 C#2 .'],
      arp: ['. . A3 . . . F3 . . . A3 . . . F3 .', '. . G3 . . . E3 . . . G3 . . . E3 .', '. . F3 . . . D3 . . . F3 . . . D3 .', '. . E3 . . . C#3 . . . E3 . . . C#3 .'],
      drums: 'k..hs..hk.khs..h' },
    crystal: { bpm: 104, leadType: 'bell', leadVol: .07,
      lead: ['B5 - . . G5 - . . E5 - . . F#5 - G5 -', 'E5 - . . C5 - . . G5 - - - . . . .', 'D6 - . . B5 - . . G5 - . . A5 - B5 -', 'A5 - - - F#5 - - - D5 - - - . . . .'],
      bass: ['E2 - - - - - - - B2 - - - E3 - - -', 'C2 - - - - - - - G2 - - - C3 - - -', 'G2 - - - - - - - D3 - - - G3 - - -', 'D2 - - - - - - - A2 - - - D3 - - -'],
      arp: ['E4 G4 B4 E5 B4 G4 E4 G4 B4 E5 B4 G4 E4 G4 B4 G4', 'C4 E4 G4 C5 G4 E4 C4 E4 G4 C5 G4 E4 C4 E4 G4 E4', 'G3 B3 D4 G4 D4 B3 G3 B3 D4 G4 D4 B3 G3 B3 D4 B3', 'D4 F#4 A4 D5 A4 F#4 D4 F#4 A4 D5 A4 F#4 D4 F#4 A4 F#4'],
      drums: 'k.h...h.s.h...h.' },
    magma: { bpm: 150, leadType: 'sawtooth', leadVol: .032,
      lead: ['E4 . E4 . G4 . E4 . A4 . E4 . A#4 A4 G4 .', 'F4 . F4 . A4 . F4 . C5 . A4 . F4 G4 A4 .', 'E5 - . D5 . B4 - . E5 . G5 . F#5 . D5 .', 'D5 . C5 . A4 . F4 . E4 - - - . . . .'],
      bass: ['E2 . E2 E2 . E2 E2 . E2 . E2 E2 . E2 G2 .', 'F2 . F2 F2 . F2 F2 . F2 . F2 F2 . F2 A2 .', 'E2 . E2 E2 . E2 E2 . G2 . G2 G2 . G2 B2 .', 'D2 . D2 D2 . D2 D2 . F2 . F2 . D#2 . D#2 .'],
      arp: ['. . B3 . . . B3 . . . B3 . . . B3 .', '. . C4 . . . C4 . . . C4 . . . C4 .', '. . B3 . . . B3 . . . D4 . . . D4 .', '. . A3 . . . A3 . . . C4 . . . B3 .'],
      drums: 'k.h.p.hkk.h.p.hh' },
    surface: { bpm: 124, leadType: 'square', leadVol: .04,
      lead: ['G5 - E5 - C5 - E5 - G5 - A5 - G5 - - -', 'F5 - D5 - B4 - D5 - F5 - G5 - F5 - - -', 'E5 - C5 - A4 - C5 - E5 - F5 - E5 - D5 -', 'C5 - - - G4 - - - C5 - E5 - G5 - - -'],
      bass: ['C3 - . . G3 - . . C3 - . . G3 - . .', 'G2 - . . D3 - . . G2 - . . D3 - . .', 'A2 - . . E3 - . . A2 - . . E3 - . .', 'F2 - . . C3 - . . G2 - . . G3 - . .'],
      arp: ['. . E4 . . . G4 . . . E4 . . . G4 .', '. . D4 . . . G4 . . . D4 . . . G4 .', '. . C4 . . . E4 . . . C4 . . . E4 .', '. . C4 . . . F4 . . . D4 . . . F4 .'],
      drums: 'k...h.s.k.k.h.s.' },
    ice: { bpm: 100, leadType: 'bell', leadVol: .065,
      lead: ['A5 - - - E5 - - - F5 - - - C6 - B5 -', 'A5 - - - - - - - G5 - - - E5 - - -', 'F5 - - - A5 - - - D6 - - - C6 - B5 -', 'G#5 - - - B5 - - - E5 - - - - - . .'],
      bass: ['A2 - - - - - - - F2 - - - - - - -', 'C2 - - - - - - - G2 - - - - - - -', 'D2 - - - - - - - A2 - - - - - - -', 'E2 - - - - - - - E2 - - - B2 - - -'],
      arp: ['A4 . C5 . E5 . C5 . F4 . A4 . C5 . A4 .', 'C4 . E4 . G4 . E4 . G3 . B3 . D4 . B3 .', 'D4 . F4 . A4 . F4 . A3 . C4 . E4 . C4 .', 'E4 . G#4 . B4 . G#4 . E4 . G#4 . B4 . E5 .'],
      drums: 'h...h...h.h.h...' },
    ruins: { bpm: 112, leadType: 'square', leadVol: .038,
      lead: ['D5 - . D#5 F#5 - . D#5 D5 - . . A4 - . .', 'D5 - . D#5 F#5 - G5 - A5 - . G5 F#5 - D#5 -', 'G5 - . F#5 D#5 - . D5 C5 - . . D5 - . .', 'F#5 - D#5 - D5 - C5 - D5 - - - . . . .'],
      bass: ['D2 . . D2 . . A2 . D2 . . D2 . . D#2 .', 'D2 . . D2 . . A2 . D2 . . D2 . . F#2 .', 'G2 . . G2 . . D3 . C2 . . C2 . . G2 .', 'A2 . . A2 . . A2 . D2 . . D2 . . D2 .'],
      arp: ['. . A3 . . . F#3 . . . A3 . . . F#3 .', '. . A3 . . . F#3 . . . A3 . . . F#3 .', '. . A#3 . . . G3 . . . G3 . . . D#3 .', '. . C#4 . . . A3 . . . A3 . . . F#3 .'],
      drums: 'k..pk.s.k..pk.s.' },
    abyss: { bpm: 140, leadType: 'sawtooth', leadVol: .03,
      lead: ['C4 - . . B3 - . . C4 - . D#4 . . D4 .', 'C4 - . . B3 - . . G3 - - - . . . .', 'F4 - . . E4 - . . F4 - . G#4 . . G4 .', 'D#4 - . D4 . C4 . B3 C4 - - - . . . .'],
      bass: ['C2 C2 . C2 . C2 C2 . C2 C2 . C2 . C2 B1 .', 'C2 C2 . C2 . C2 C2 . G1 G1 . G1 . G1 B1 .', 'F2 F2 . F2 . F2 F2 . F2 F2 . F2 . F2 E2 .', 'D#2 D#2 . D2 . C2 C2 . C2 . G1 . C2 . . .'],
      arp: ['G4 . . . D#4 . . . G4 . . . D#4 . . .', 'G4 . . . D#4 . . . D4 . . . B3 . . .', 'C5 . . . G#4 . . . C5 . . . G#4 . . .', 'G4 . . . D#4 . . . D4 . . . C4 . . .'],
      drums: 'k.hsk.hkk.hsk.pp' },
    ending: { bpm: 112, leadType: 'square', leadVol: .045,
      lead: ['E5 - G5 - C6 - - - B5 - G5 - E5 - - -', 'D5 - G5 - B5 - - - A5 - G5 - D5 - - -', 'C5 - E5 - A5 - - - G5 - E5 - C5 - - -', 'F5 - E5 - D5 - - - E5 - - - - - . .'],
      bass: ['C3 - - - G2 - - - C3 - - - G2 - - -', 'G2 - - - D3 - - - G2 - - - D3 - - -', 'A2 - - - E3 - - - A2 - - - E3 - - -', 'F2 - - - C3 - - - G2 - - - G2 - - -'],
      arp: ['C4 . E4 . G4 . E4 . C4 . E4 . G4 . E4 .', 'B3 . D4 . G4 . D4 . B3 . D4 . G4 . D4 .', 'A3 . C4 . E4 . C4 . A3 . C4 . E4 . C4 .', 'A3 . C4 . F4 . C4 . B3 . D4 . G4 . D4 .'],
      drums: 'k...s...k.k.s...' }
  };
  const compiled = {};

  function schedule() {
    if (!ac || !track || ac.state !== 'running') return;
    const dt = 60 / (track.bpm * tempoMul) / 4;
    if (nextT < ac.currentTime) nextT = ac.currentTime + .02;
    while (nextT < ac.currentTime + .12) {
      const when = nextT - ac.currentTime;
      const l = track.lead[step % track.lead.length];
      if (l) {
        if (track.leadType === 'bell') {
          tone(l.f, l.f, l.len * dt + .35, 'sine', track.leadVol, when, musBus);
          tone(l.f * 2.01, l.f * 2.01, .25, 'sine', track.leadVol * .35, when, musBus);
        } else tone(l.f, l.f, l.len * dt * .95, track.leadType, track.leadVol, when, musBus, .012);
      }
      const b = track.bass[step % track.bass.length];
      if (b) tone(b.f, b.f, b.len * dt * .9, 'triangle', .16, when, musBus);
      const a = track.arp[step % track.arp.length];
      if (a) tone(a.f, a.f, dt * .8, 'square', .018, when, musBus);
      const d = track.drums[step % track.drums.length];
      if (d === 'k') tone(140, 40, .12, 'sine', .32, when, musBus);
      if (d === 's' || d === 'p') noise(.11, .12, 1900, 900, 'bandpass', when, musBus);
      if (d === 'h' || d === 'p') noise(.03, .05, 8000, 7000, 'highpass', when, musBus);
      step++;
      nextT += dt;
    }
  }

  return {
    cfg,
    unlock() { if (!ac && !init()) return; if (ac.state === 'suspended') ac.resume(); },
    sfx(name, arg) { if (ac && cfg.sfx && FX[name]) FX[name](arg); },
    music(name) {
      if (name === trackName) return;
      trackName = name; tempoMul = 1; step = 0;
      if (!name) { track = null; return; }
      if (!compiled[name]) {
        const s = SONGS[name];
        compiled[name] = { bpm: s.bpm, leadType: s.leadType, leadVol: s.leadVol, lead: seq(s.lead), bass: seq(s.bass), arp: seq(s.arp), drums: s.drums };
      }
      track = compiled[name];
    },
    tempo(m) { tempoMul = m; },
    duck(on) { if (musBus) musBus.gain.value = cfg.music ? (on ? .2 : .55) : 0; },
    toggle(k) {
      cfg[k] = !cfg[k]; store.set('audio', cfg);
      if (ac) { sfxBus.gain.value = cfg.sfx ? 1 : 0; musBus.gain.value = cfg.music ? .55 : 0; }
    }
  };
})();
// ============ FUENTE PIXEL 5x7 ============
const GLYPHS = {
  A: [14,17,17,31,17,17,17], B: [30,17,17,30,17,17,30], C: [14,17,16,16,16,17,14], D: [30,17,17,17,17,17,30],
  E: [31,16,16,30,16,16,31], F: [31,16,16,30,16,16,16], G: [14,17,16,23,17,17,14], H: [17,17,17,31,17,17,17],
  I: [14,4,4,4,4,4,14], J: [7,2,2,2,2,18,12], K: [17,18,20,24,20,18,17], L: [16,16,16,16,16,16,31],
  M: [17,27,21,21,17,17,17], N: [17,17,25,21,19,17,17], O: [14,17,17,17,17,17,14], P: [30,17,17,30,16,16,16],
  Q: [14,17,17,17,21,18,13], R: [30,17,17,30,20,18,17], S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4],
  U: [17,17,17,17,17,17,14], V: [17,17,17,17,17,10,4], W: [17,17,17,21,21,21,10], X: [17,17,10,4,10,17,17],
  Y: [17,17,10,4,4,4,4], Z: [31,1,2,4,8,16,31],
  '0': [14,17,19,21,25,17,14], '1': [4,12,4,4,4,4,14], '2': [14,17,1,2,4,8,31], '3': [31,2,4,2,1,17,14],
  '4': [2,6,10,18,31,2,2], '5': [31,16,30,1,1,17,14], '6': [6,8,16,30,17,17,14], '7': [31,1,2,4,8,8,8],
  '8': [14,17,17,14,17,17,14], '9': [14,17,17,15,1,2,12],
  '.': [0,0,0,0,0,12,12], ',': [0,0,0,0,12,4,8], ':': [0,12,12,0,12,12,0], '!': [4,4,4,4,4,0,4],
  '?': [14,17,1,2,4,0,4], '¡': [4,0,4,4,4,4,4], '¿': [4,0,4,8,16,17,14], '-': [0,0,0,31,0,0,0],
  '+': [0,4,4,31,4,4,0], '/': [0,1,2,4,8,16,0], '(': [2,4,8,8,8,4,2], ')': [8,4,2,2,2,4,8],
  "'": [4,4,8,0,0,0,0], '"': [10,10,10,0,0,0,0], '×': [0,17,10,4,10,17,0], '%': [24,25,2,4,8,19,3],
  '·': [0,0,0,4,0,0,0], '←': [0,4,8,31,8,4,0], '→': [0,4,2,31,2,4,0], '↑': [4,14,21,4,4,4,0],
  '↓': [0,4,4,4,21,14,4], '♥': [0,10,31,31,14,4,0], '★': [4,4,31,14,14,10,17], '◆': [0,4,14,31,14,4,0],
  '=': [0,0,31,0,31,0,0], '▶': [16,24,28,30,28,24,16], '◀': [1,3,7,15,7,3,1]
};
const ACCENTS = { 'Á': ['A', 'a'], 'É': ['E', 'a'], 'Í': ['I', 'a'], 'Ó': ['O', 'a'], 'Ú': ['U', 'a'], 'Ü': ['U', 'u'], 'Ñ': ['N', 'n'] };
const ACCENT_PIX = { a: [[3,-2],[2,-1]], u: [[1,-2],[3,-2]], n: [[1,-1],[2,-2],[3,-1],[4,-2]] };

function textWidth(s, scale = 1) {
  let w = 0;
  for (const ch of s.toUpperCase()) w += ch === ' ' ? 4 : 6;
  return Math.max(0, w - 1) * scale;
}

const textCache = new Map();
function textSprite(str, color, outline, grad) {
  const key = str + '|' + color + '|' + outline + '|' + (grad || '');
  let c = textCache.get(key);
  if (c) return c;
  const [cv, x] = makeCanvas(textWidth(str) + 2, 11);
  const [mask, mx] = makeCanvas(textWidth(str) + 2, 11);
  mx.fillStyle = '#fff';
  let px = 1;
  for (const ch of str) {
    if (ch === ' ') { px += 4; continue; }
    const acc = ACCENTS[ch], rows = GLYPHS[acc ? acc[0] : ch] || GLYPHS['?'];
    for (let r = 0; r < 7; r++)
      for (let b = 0; b < 5; b++)
        if (rows[r] & (16 >> b)) mx.fillRect(px + b, 3 + r, 1, 1);
    if (acc) for (const [ax, ay] of ACCENT_PIX[acc[1]]) mx.fillRect(px + ax, 3 + ay, 1, 1);
    px += 6;
  }
  const tint = col => {
    const [t, tx] = makeCanvas(mask.width, mask.height);
    tx.drawImage(mask, 0, 0);
    tx.globalCompositeOperation = 'source-in';
    if (Array.isArray(col)) {
      const g = tx.createLinearGradient(0, 3, 0, 10);
      g.addColorStop(0, col[0]); g.addColorStop(.5, col[0]); g.addColorStop(.55, col[1]); g.addColorStop(1, col[1]);
      tx.fillStyle = g;
    } else tx.fillStyle = col;
    tx.fillRect(0, 0, t.width, t.height);
    return t;
  };
  if (outline) {
    const o = tint(outline);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (dx || dy) x.drawImage(o, dx, dy);
  }
  x.drawImage(tint(grad || color), 0, 0);
  if (textCache.size > 500) textCache.clear();
  textCache.set(key, cv);
  return cv;
}

// y = parte superior de las mayúsculas
function drawText(ctx, str, x, y, { color = '#fff4d6', outline = '#1a0f24', scale = 1, align = 'left', grad = null, alpha = 1 } = {}) {
  str = String(str).toUpperCase();
  const spr = textSprite(str, color, outline, grad);
  const w = textWidth(str, scale);
  if (align === 'center') x -= w / 2; else if (align === 'right') x -= w;
  if (alpha !== 1) ctx.globalAlpha = alpha;
  ctx.drawImage(spr, Math.round(x) - scale, Math.round(y) - 3 * scale, spr.width * scale, spr.height * scale);
  if (alpha !== 1) ctx.globalAlpha = 1;
}
// ============ SPRITES ============
const INK = '#1b0f22';

function makeSprite(rows, pal, outline = INK) {
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const [c, x] = makeCanvas(w + 2, h + 2);
  const solid = (i, j) => j >= 0 && j < h && i >= 0 && i < rows[j].length && !!pal[rows[j][i]];
  for (let j = -1; j <= h; j++)
    for (let i = -1; i <= w; i++) {
      if (solid(i, j)) x.fillStyle = pal[rows[j][i]];
      else if (outline && (solid(i - 1, j) || solid(i + 1, j) || solid(i, j - 1) || solid(i, j + 1))) x.fillStyle = outline;
      else continue;
      x.fillRect(i + 1, j + 1, 1, 1);
    }
  return c;
}
function flipX(src) {
  const [c, x] = makeCanvas(src.width, src.height);
  x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0);
  return c;
}
function tinted(src, color) {
  const [c, x] = makeCanvas(src.width, src.height);
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return c;
}
function pixelSprite(w, h, fn, outline = INK) {
  const rows = [], pal = {}, keys = new Map();
  for (let j = 0; j < h; j++) {
    let s = '';
    for (let i = 0; i < w; i++) {
      const col = fn(i, j);
      if (!col) { s += '.'; continue; }
      if (!keys.has(col)) { const k = String.fromCharCode(0x100 + keys.size); keys.set(col, k); pal[k] = col; }
      s += keys.get(col);
    }
    rows.push(s);
  }
  return makeSprite(rows, pal, outline);
}

// ---------- El minero ----------
const MINER_HEAD = [
  '....YYYYY.....', '..YYHHYYYY....', '.YHHHYYYYYY...', '.YHHYYYYYYGG..', '.YYYYYYYYYGLL.', 'OOOOOOOOOOGLL.',
  'OOOOOOOOOOOOOO', '.hhSssssssss..', '.hhsssweSswes.', '.hSssseeSsees.', '..Ssnnsssssns.', '...SShhhhhhh..'];
const FACE_BLINK = ['.hhsssssSssss.', '.hSssseeSsees.'];
const FACE_HURT = ['.hhsseseSeses.', '.hSssseSssess.'];
const BODY = {
  idle: ['...rrbrrbrr...', '..RrrbbbbbrrR.', '..gRbbybbybRg.', '...BbbbbbbbB..'],
  runA: ['...rrbrrbrr...', '.gRrrbbbbbrR..', '...RbbybbybRg.', '...BbbbbbbbB..'],
  runB: ['...rrbrrbrr...', '...RrbbbbbrrRg', '.gRRbbybbybB..', '...BbbbbbbbB..'],
  up: ['.g.rrbrrbrr.g.', '..RrrbbbbbrrR.', '....bbybbyb...', '...BbbbbbbbB..'],
  wall: ['...rrbrrbrrrg.', '..RrrbbbbbrRR.', '..gRbbybbybB..', '...BbbbbbbbB..'],
  cheer: ['gRrrrbrrbrrrRg', '...rrbbbbbrr..', '....bbybbyb...', '...BbbbbbbbB..']
};
const LEGS = {
  idle: ['...Bbb..bbB...', '...kkk..kkk...', '..KKKK..kkkk..'],
  r0: ['...BBB..bbb...', '..KKK....kkk..', '.KKK......kkk.'],
  r1: ['....BB..bb....', '...KKK..bkk...', '...KK....kkk..'],
  r2: ['......bbb.....', '.....KKbb.....', '....KKKkkkk...'],
  r3: ['...bbb..BBB...', '..kkk....KKK..', '.kkk......KKK.'],
  r4: ['....bb..BB....', '...kkk..BKK...', '...kk....KKK..'],
  r5: ['......BBB.....', '.....kkBB.....', '....kkkKKKK...'],
  jump: ['...BBB..bbb...', '..KKK....bkkk.', '.........kk...'],
  fall: ['...BB....bb...', '..KKK....kkk..', '..KK......kk..'],
  wall: ['...BBbbbbb....', '.....KKkkkk...', '....KKK.kkk...']
};

function composeMiner(body, legs, { bob = 0, face = null, back = false } = {}) {
  const g = Array.from({ length: 20 }, () => Array(14).fill('.'));
  const put = (rows, y) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') g[y + j][i] = ch; }));
  put(LEGS[legs], 17);
  put(BODY[body], 13);
  const head = MINER_HEAD.slice();
  if (face) { head[8] = face[0]; head[9] = face[1]; }
  if (back) {                                                   // de espaldas: pelo en lugar de cara y la luz no se ve
    head[3] = '.YHHYYYYYYYY..'; head[4] = '.YYYYYYYYYYYY.'; head[5] = 'OOOOOOOOOOOOOO';
    head[7] = '.hhhhhhhhhhhh.'; head[8] = '.hhhhhhhhhhhh.'; head[9] = '.hhhhhhhhhhhh.'; head[10] = '..hhhhhhhhhh..'; head[11] = '...hhhhhhhh...';
  }
  put(head, 1 + bob);
  return g.map(r => r.join(''));
}

const MINER_PAL = [
  { Y: '#ffcb2f', H: '#fff19c', O: '#d9811c', G: '#a9aec4', L: '#fffdf0', s: '#ffcaa0', S: '#dd9470', w: '#ffffff', e: '#2a1533', n: '#ff8a78', h: '#8b4a28',
    r: '#ee5a3a', R: '#ad2f2c', b: '#3f74db', B: '#2a4c9c', y: '#ffd84a', k: '#8a5230', K: '#55301d', g: '#f6e6c4' },
  { Y: '#46dcc0', H: '#c6fff0', O: '#1f9a8e', G: '#a9aec4', L: '#fffdf0', s: '#e0a47a', S: '#b7754f', w: '#ffffff', e: '#2a1533', n: '#f07c6c', h: '#2e1c14',
    r: '#8ad03f', R: '#4f8a26', b: '#8a5ad0', B: '#5a3794', y: '#ffd84a', k: '#8a5230', K: '#55301d', g: '#f6e6c4' }
];

function buildMiner(pal) {
  const f = (b, l, o) => { const s = makeSprite(composeMiner(b, l, o), pal); return [s, flipX(s)]; };
  return {
    idle: [f('idle', 'idle'), f('idle', 'idle', { bob: 1 })],
    blink: f('idle', 'idle', { face: FACE_BLINK }),
    run: [f('runA', 'r0'), f('runA', 'r1', { bob: 1 }), f('idle', 'r2'), f('runB', 'r3'), f('runB', 'r4', { bob: 1 }), f('idle', 'r5')],
    jump: f('up', 'jump'), fall: f('up', 'fall'), wall: f('wall', 'wall'),
    hurt: f('up', 'fall', { face: FACE_HURT }),
    back: f('idle', 'idle', { back: true }),
    cheer: [f('cheer', 'idle', { face: FACE_BLINK }), f('cheer', 'jump', { face: FACE_BLINK })]
  };
}

// ---------- Enemigos ----------
const BAT_PAL = { m: '#4f2f86', M: '#8057c4', B: '#3a2064', p: '#8e62c8', e: '#ff5470', f: '#ffffff' };
const BAT_ROWS = [
  ['.m..............m.', '.mm....B..B....mm.', '.mMm...BBBB...mMm.', '.mMMm.BpBBBB.mMMm.', '.mMMMmBBBBBBmMMMm.', '..mMMMBeBBeBMMMm..', '...mmmBBBBBBmmm...', '......Bf..fB......', '.......BBBB.......'],
  ['.......B..B.......', '.......BBBB.......', '......BpBBBB......', 'mmmmmmBBBBBBmmmmmm', 'mMMMMMBeBBeBMMMMMm', '.mMmMmBBBBBBmMmMm.', '..m.m.Bf..fB.m.m..', '.......BBBB.......'],
  ['.......B..B.......', '.......BBBB.......', '......BpBBBB......', '...mmmBBBBBBmmm...', '..mMMMBeBBeBMMMm..', '.mMMMmBBBBBBmMMMm.', '.mMMm.Bf..fB.mMMm.', '.mMm...BBBB...mMm.', '.mm............mm.']
];
const BEETLE_PAL = { S: '#e6e2f4', A: '#c2463f', a: '#ee8a72', d: '#6d2130', h: '#3d2638', w: '#ffffff', e: '#1b0f22', l: '#2a1826' };
const BEETLE_ROWS = [
  '...S...S...S....', '...SS..SS..SS...', '..AAAAAAAAAAA...', '.AaaAAAdAAAAAA..', 'AaaAAAAdAAAAAhh.', 'AaAAAAAdAAAAhhhh', 'AAAAAAAdAAAAhwwh', 'AAAAAAAdAAAAhweh', '.ddddddddddddhh.'];
const BEETLE_LEGS = [['..ll..ll...ll...', '.ll..ll...ll....'], ['..ll..ll...ll...', '...ll..ll...ll..']];
const SPIDER_PAL = { B: '#6a4a96', p: '#a884d8', e: '#ff4a5e', f: '#ffffff', l: '#8a6ab8' };
const SPIDER_ROWS = [
  ['.l....l..l....l.', '..l...lBBl...l..', '..l..lBBBBl..l..', '...llBppBBBll...', '..l.BppBBBBB.l..', '.l.lBeeBBeeBl.l.', '.l..BeBBBBeB..l.', 'l...lBfBBfBl...l', 'l.....B..B.....l'],
  ['......l..l......', '.ll...lBBl...ll.', 'l..l.lBBBBl.l..l', '....lBppBBBl....', '..llBppBBBBBll..', '.l..BeeBBeeB..l.', 'l...BeBBBBeB...l', 'l...lBfBBfBl...l', '.....l.BB.l.....']
];

// ---------- Objetos ----------
const ITEM_ART = {
  gem: [['..ggggg..', '.gWWgggg.', 'gWWggggGG', 'gWgggGGGG', '.ggggGGG.', '..ggGGG..', '...gGG...', '....G....'], { g: '#3ff2c8', W: '#e4fff8', G: '#17a58e' }],
  ruby: [['...rrrrr...', '..rWWrrRR..', '.rWrrrrRRR.', 'rrrrrrrRRRR', 'RrrrrrrRRRR', '.RrrrrRRRR.', '..RrrRRRR..', '...RrRRR...', '....RRR....', '.....R.....'], { r: '#ff4f7d', W: '#ffe0ea', R: '#b81f55' }],
  relic: [['...yyyyy...', '..yWWyyyy..', '.yWyyyyyyo.', '.ooooooooo.', '..yeyyyey..', '..yyyyyyy..', '..yyoooyy..', '...yyyyy...', '.oyyyyyyyo.', 'yy.yyyyy.yy', '...yyyyy...', '..oo...oo..', '.ooooooooo.'], { y: '#ffd23a', W: '#fff7b8', o: '#c98a14', e: '#47e0ff' }],
  heart: [['.rr...rr.', 'rWWr.rrrr', 'rWrrrrrRr', 'rrrrrrrRr', '.rrrrrRR.', '..rrrRR..', '...rRR...', '....R....'], { r: '#ff4d5e', W: '#ffd5da', R: '#b51f3c' }],
  shield: [['.....c.....', '..bbcccbb..', '.bWWbcbbbb.', '.bWbbcbbBb.', '.cccccccccc', '.bbbbcbbBb.', '.bbbbcbBBb.', '..bbbcBBb..', '...bbcBb...', '....bcb....', '.....c.....'], { b: '#4aa8ff', W: '#d8f0ff', B: '#1f62c4', c: '#fff1a8' }],
  boots: [['..ww.......', '.wWWw.kkk..', 'wWWw..kKk..', '.wWw..kKk..', '..ww..kKk..', '......kKkk.', '.....kkKkkk', '.....kkkkkk', '.....yyyyyy'], { w: '#dff6ff', W: '#ffffff', k: '#d9702e', K: '#ffa24a', y: '#5a2e1a' }],
  magnet: [['...rrrrr...', '..rrrrrrr..', '.rrrRRRrrr.', '.rrR...Rrr.', '.rrR...Rrr.', '.rrR...Rrr.', '.rrR...Rrr.', '.www...www.', '.wgg...ggw.'], { r: '#ff4d5e', R: '#b51f3c', w: '#f4f4ff', g: '#a9aec4' }],
  dynamite: [['.......yy..', '......f.y..', '.....f.....', '.rrr.rrr...', '.rWr.rWrrrr', '.rrr.rrrrWr', '.kkkkkkkkkk', '.rrr.rrrrrr', '.rrR.rrRrrR', '.RRR.RRRRRR'], { y: '#fff27a', f: '#c9a070', r: '#e8433a', W: '#ffb0a0', R: '#99202a', k: '#3a2a2a' }]
};

ITEM_ART.coin = [['..yyyy..', '.yYYyyo.', 'yYyyyyyo', 'yYyooyyo', 'yyyooyyo', 'yyyyyyyo', '.yyyyyo.', '..oooo..'], { y: '#ffd23a', Y: '#fff6b0', o: '#c98a14' }];
ITEM_ART.ingot = [['..yyyyyyyy..', '.yWWWyyyyyo.', 'yWyyyyyyyyyo', 'oyyyyyyyyyoo', 'oooooooooooo'], { y: '#ffd23a', W: '#fffbe0', o: '#b87814' }];
ITEM_ART.diamond = [['...wwwwww..', '..wWWccWWw.', '.wWccccccWw', 'wcccccccccb', '.bcccccccb.', '..bcccccb..', '...bcccb...', '....bcb....', '.....b.....'], { w: '#ffffff', W: '#e4f8ff', c: '#6fd8ff', b: '#2a8ad0' }];
ITEM_ART.chest = [['..tttttttttt..', '.tBBBBBBBBBBt.', 'tBbbbbbbbbbbbt', 'tbbbbbbbbbbbbt', 'tyyyyyyyyyyyyt', 'tbbbbyYYybbbbt', 'tbbbbyYYybbbbt', 'tbbbbbbbbbbbbt', 'tbbbbbbbbbbbbt', 'tttttttttttttt'], { t: '#6e3e22', b: '#b87440', B: '#e0a866', y: '#ffd23a', Y: '#fff19c' }];
ITEM_ART.chestOpen = [['.tttttttttt.', 'tBBBBBBBBBBt', 'tbbbbbbbbbbt', '.tttttttttt.', '..gyyGyyGy..', 'tyyyyyyyyyyt', 'tyGyyyGyyyGt', 'tbbbbbbbbbbt', 'tbbbbbbbbbbt', 'tttttttttttt'], { t: '#6e3e22', b: '#b87440', B: '#e0a866', y: '#ffd23a', G: '#fff19c', g: '#fffbe0' }];
ITEM_ART.shovel = [['.........hh.', '........hHHh', '.........hh.', '........hh..', '.......hH...', '......hh....', '.....hh.....', '....bBBb....', '...bBwwBb...', '..bBwBBBBb..', '..bBBBBBb...', '...bbbbb....'], { h: '#a8693a', H: '#e0a866', b: '#555a78', B: '#aeb4d0', w: '#f4f6ff' }];
ITEM_ART.feather = [['......ww.', '.....wWWw', '....wWWWw', '...wWWWww', '..wWWWww.', '.wWWWww..', 'wWWwww...', 'cwww.....', 'c........'], { w: '#bfefff', W: '#ffffff', c: '#6a8ab0' }];

const MUSHROOM_ROWS = [
  '.......rrrrrr.......', '....rrwwwrrrrrrr....', '..rrwwwwwrrrrrwwrr..', '.rrrwwwwrrrrrwwwwrr.',
  'rrrrrwwrrrrrrrwwrrrr', 'rrwwrrrrrrrrrrrrrrrr', 'rrwwrrrrRRRRrrrrwwrr', 'RRRRRRRRRRRRRRRRRRRR',
  '.OOoOOoOOoOOoOOoOOo.', '......tttttTTT......', '.....ttttttTTTT.....', '.....tttttTTTTT.....'];

// Piedra facetada: contorno irregular, caras con distinta luz y grietas que giran con ella
function rockSprite(size, seed, angle, pal, rough = .26) {
  const rng = mulberry(seed * 97 + 11), R = size / 2 - .5, ca = Math.cos(-angle), sa = Math.sin(-angle);
  const n = 9, radii = Array.from({ length: n }, () => 1 - rng() * rough);
  const cells = Array.from({ length: 7 }, (_, k) => [(k ? Math.cos(k * 1.05 + rng()) : 0) * R * (.35 + rng() * .45), (k ? Math.sin(k * 1.05 + rng()) : 0) * R * (.35 + rng() * .45), rng() - .5]);
  const [crack, dark, base, mid, light] = pal;
  return pixelSprite(size, size, (i, j) => {
    const dx = i - R, dy = j - R, u = dx * ca - dy * sa, v = dx * sa + dy * ca, r = Math.hypot(u, v);
    const sector = ((Math.atan2(v, u) / (Math.PI * 2) * n) % n + n) % n, k = Math.floor(sector), f = sector - k;
    if (r > R * lerp(radii[k], radii[(k + 1) % n], f) + .3) return null;
    let d1 = 1e9, d2 = 1e9, cell = null;
    for (const c of cells) { const d = Math.hypot(u - c[0], v - c[1]); if (d < d1) { d2 = d1; d1 = d; cell = c; } else if (d < d2) d2 = d; }
    if (d2 - d1 < .9 && cell[2] > -.2) return crack;
    const l = -(dx * .55 + dy * .75) / R + cell[2] * .7;
    return l > .72 ? light : l > .22 ? mid : l > -.3 ? base : dark;
  });
}


function letterSprite(ch) {
  const g = GLYPHS[ch], rows = ['ppppppppp', 'pqqqqqqqp'];
  for (let r = 0; r < 7; r++) { let s = 'pq'; for (let b = 0; b < 5; b++) s += (g[r] & (16 >> b)) ? 'y' : 'q'; rows.push(s + 'qp'); }
  rows.push('pqqqqqqqp', 'ppppppppp');
  return makeSprite(rows, { p: '#e8b030', q: '#3a2a5c', y: '#fff19c' });
}
// Rata: cuerpo alargado, hocico rosa, cola fina y patas que alternan
function ratSprite(f) {
  return pixelSprite(17, 9, (i, j) => {
    const bx = (i - 8) / 6.4, by = (j - 4.6) / 3.2;
    if (bx * bx + by * by <= 1) return by < -.35 ? '#b8a6b4' : by > .45 ? '#6a5868' : '#8f7d8b';
    const hx = (i - 13.4) / 3.1, hy = (j - 5) / 2.5;
    if (hx * hx + hy * hy <= 1) return i === 14 && j === 4 ? '#ff4a5e' : i >= 16 ? '#f0a0ae' : '#a89aa6';
    if ((i === 11 || i === 12) && j === 1) return '#f0a0ae';
    if (i === 12 && j === 2) return '#f0a0ae';
    if (i <= 2 && j >= 4 && j <= 5) return '#f0a0ae';
    if (i === 0 && j === 3) return '#f0a0ae';
    if (j === 8 && (f ? (i === 4 || i === 5 || i === 11 || i === 12) : (i === 3 || i === 4 || i === 12 || i === 13))) return '#6a5868';
    if (j === 7 && (f ? (i === 5 || i === 11) : (i === 4 || i === 12))) return '#6a5868';
    return null;
  });
}
function cartBodySprite() {
  return pixelSprite(24, 10, (i, j) => {
    if (j === 0) return '#e6e8f6';
    if (j === 1) return '#9fa3bc';
    if (j === 9) return i > 1 && i < 22 ? '#4a3a4a' : null;
    if (i === 0 || i === 23) return j < 3 ? '#9fa3bc' : null;
    if (i === 4 || i === 11 || i === 19) return j === 2 ? '#e6e8f6' : '#6d6a80';
    if (j === 5) return '#6e3e22';
    if ((i === 2 || i === 21) && (j === 3 || j === 7)) return '#e6e8f6';
    return j < 5 ? (j === 2 ? '#d9995a' : '#b87440') : '#9a5e34';
  });
}
function cartWheelSprite(f) {
  return pixelSprite(9, 9, (i, j) => {
    const dx = i - 4, dy = j - 4, r = Math.hypot(dx, dy);
    if (r > 4.3) return null;
    if (r > 3.3) return '#c4c6de';
    if (r < 1.2) return '#ffcb2f';
    return Math.abs(Math.sin((Math.atan2(dy, dx) - f * Math.PI / 8) * 2)) < .38 ? '#f0f0ff' : '#4a4660';
  });
}

let SPR = null;
function buildSprites() {
  const item = {};
  for (const k in ITEM_ART) item[k] = makeSprite(ITEM_ART[k][0], ITEM_ART[k][1]);
  const beetle = BEETLE_LEGS.map(l => { const s = makeSprite([...BEETLE_ROWS, ...l], BEETLE_PAL); return [s, flipX(s)]; });
  item.life = makeSprite(MINER_HEAD.slice(0, 7), MINER_PAL[0]);                 // 1 vida = un casco de minero
  [...'MINA'].forEach((ch, i) => { item['letter' + (i + 1)] = letterSprite(ch); });
  item.clock = pixelSprite(11, 11, (i, j) => {
    const dx = i - 5, dy = j - 5.5, r = Math.hypot(dx, dy);
    if (j <= 1 && (i === 1 || i === 2 || i === 8 || i === 9)) return '#ff4d5e';
    if (r > 5.2) return null;
    if (r > 4.2) return '#4aa8ff';
    if ((i === 5 && j >= 3 && j <= 5) || (j === 6 && i >= 5 && i <= 7)) return '#1b0f22';
    return '#ffffff';
  });
  SPR = {
    miner: MINER_PAL.map(buildMiner),
    rat: [0, 1].map(f => { const r = ratSprite(f); return [r, flipX(r)]; }),
    cartBody: cartBodySprite(),
    cartWheel: [0, 1, 2, 3].map(cartWheelSprite),
    bat: BAT_ROWS.map(r => makeSprite(r, BAT_PAL)),
    beetle,
    spider: SPIDER_ROWS.map(r => makeSprite(r, SPIDER_PAL)),
    item,
    head: MINER_PAL.map(p => makeSprite(MINER_HEAD, p)),
    mushroom: {
      red: makeSprite(MUSHROOM_ROWS, { r: '#ff4f66', w: '#fff4e4', R: '#b8234c', O: '#ffc9b0', o: '#d98c7c', t: '#f6e2c6', T: '#c59e88' }),
      cyan: makeSprite(MUSHROOM_ROWS, { r: '#2fc4ff', w: '#f4ffff', R: '#1f66c8', O: '#bff4ff', o: '#76bfe0', t: '#ece8ff', T: '#a596d0' })
    },
    // sierra: 12 dientes en gancho y tres agujeros que delatan el giro
    saw: [0, 1, 2, 3, 4, 5, 6, 7].map(f => {
      const rot = f / 8 * Math.PI * 2 / 3;
      return pixelSprite(26, 26, (i, j) => {
        const dx = i - 12.5, dy = j - 12.5, r = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
        const tooth = (((an - rot) / (Math.PI * 2) * 12) % 1 + 1) % 1;
        if (r > 9.2 + (1 - tooth) * 3.6) return null;
        if (r < 2) return '#2a1c2c';
        if (r < 4.2) return dx + dy < -1 ? '#ff7a74' : '#c22f40';
        if (r < 5.2) return '#3b2f45';
        for (let k = 0; k < 3; k++) { const h = rot + k * 2.0944; if (Math.hypot(dx - Math.cos(h) * 7, dy - Math.sin(h) * 7) < 1.5) return '#3b2f45'; }
        if (r > 9.6) return tooth < .25 ? '#ffffff' : '#d6d9ea';
        const sheen = Math.cos((an + .9) * 2);
        return sheen > .7 ? '#e9ecfa' : sheen > .1 ? '#b4b8cf' : sheen > -.6 ? '#9397b2' : '#767a97';
      });
    }),
    // bola de pinchos: esfera iluminada desde arriba a la izquierda
    ball: pixelSprite(28, 28, (i, j) => {
      const dx = i - 13.5, dy = j - 13.5, r = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
      const k = Math.round(an / (Math.PI / 4)) * (Math.PI / 4), along = Math.cos(an - k) * r, across = Math.sin(an - k) * r;
      if (r <= 8.6) {
        const nx = dx / 8.6, ny = dy / 8.6, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), l = -.55 * nx - .6 * ny + .58 * nz;
        if (l > .93) return '#ffffff';
        if (Math.abs(r - 5.6) < .6 && Math.round((an + Math.PI) / (Math.PI / 6)) % 2) return l > .3 ? '#d8daea' : '#8a8ca8';   // remaches
        return l > .78 ? '#c3c6de' : l > .52 ? '#9094b0' : l > .22 ? '#6a6c8a' : l > -.1 ? '#4c4a66' : '#34304a';
      }
      if (along > 7.5 && along < 13.8 && Math.abs(across) < (13.9 - along) * .52) return (Math.cos(k) + Math.sin(k)) * -1 + (across < 0 ? .5 : -.5) > 0 ? '#eef0fb' : '#9a9cb8';
      return null;
    }),
    ring: makeSprite(['.bbb.', 'b...a', 'b...a', 'aaaaa'], { a: '#77738e', b: '#d3d5e8' }),
    bar: makeSprite(['b', 'b', 'a', 'a'], { a: '#77738e', b: '#c4c6dc' }),
    fireball: [0, 1].map(f => pixelSprite(14, 14, (i, j) => {
      const dx = i - 6.5, dy = j - 6.5, r = Math.hypot(dx, dy), wob = Math.sin(Math.atan2(dy, dx) * 5 + f * Math.PI) * .6;
      if (r > 6 + wob) return null;
      const l = Math.hypot(dx + 1.5, dy + 1.8);
      return l < 2.2 ? '#fff6b8' : l < 4 ? '#ffc93a' : r < 4.8 ? '#ff8a1f' : '#e03a10';
    }, '#5a120c')),
  };
}

// Rocas rodantes y escombros: del color de la tierra de cada planta
const boulderCache = {};
function boulderSet(theme) {
  if (boulderCache[theme]) return boulderCache[theme];
  const [base, mid, light, dark, edge] = THEMES[theme].rock;
  return (boulderCache[theme] = [0, 1, 2, 3, 4, 5, 6, 7].map(f => rockSprite(30, 5, f / 8 * Math.PI * 2, [edge, dark, base, mid, light], .06)));
}
// ============ BLOQUES Y TEMAS ============
const T = { AIR: 0, ROCK: 1, WOOD: 2, CRACK: 3, ICE: 4, VEIN: 5, USED: 6, TNT: 7, LAVA: 8, SPIKE: 9, CSPIKE: 10, RSPIKE: 11, MUSH: 12, SOFT: 13, CONVL: 14, CONVR: 15, RAIL: 16, WATER: 17, SAND: 18, FAKE: 19 };
const SOLID = new Set([T.ROCK, T.CRACK, T.ICE, T.VEIN, T.USED, T.TNT, T.SOFT, T.CONVL, T.CONVR, T.SAND]);
const ONEWAY = new Set([T.WOOD, T.RAIL]);          // solo se pisan desde arriba

// rock: [base, medio, luz, sombra, borde] · top: hierba, musgo o nieve · water: de la espuma al fondo
const THEMES = {
  surface: {
    rock: ['#8a5a36', '#9d6b41', '#cd9a62', '#633c24', '#2c170c'], top: ['#55b53c', '#b6f46a', '#2f7f31'], tuft: true,
    ambient: null, lamp: '255,236,190', dust: '#d2ad82', mush: 'red', water: ['#f2ffff', '#9fe8ff', '#56c4f4', '#2f97da', '#2577bd', '#1b5a9a', '#14447a']
  },
  mine: {
    rock: ['#96573a', '#ac6a44', '#dc9a62', '#6c3a2a', '#2a1018'], top: ['#7fbf35', '#e0ff6a', '#47802a'], tuft: true,
    ambient: 'rgba(22,8,34,.40)', lamp: '255,214,140', dust: '#c9a27c', mush: 'red', water: ['#f2ffff', '#9fe8ff', '#56c4f4', '#2f97da', '#2577bd', '#1b5a9a', '#14447a']
  },
  shroom: {
    rock: ['#4a3b6e', '#5b4b84', '#8f7dbd', '#32274e', '#130d22'], top: ['#2fc6a2', '#b8ffdc', '#1b6e66'], tuft: true,
    ambient: 'rgba(10,6,36,.42)', lamp: '190,255,220', dust: '#9f8fc8', mush: 'cyan', water: ['#e8fff4', '#8fffd0', '#3fe0b0', '#1fae98', '#178684', '#10606a', '#0b4452']
  },
  crystal: {
    rock: ['#4c4e92', '#6064b4', '#939ae8', '#34316a', '#120e30'], top: ['#43c3d6', '#d2fdff', '#2876a3'],
    ambient: 'rgba(6,4,40,.45)', lamp: '190,230,255', dust: '#8fa0d8', mush: 'cyan', water: ['#eef4ff', '#a8c8ff', '#6f94f0', '#4a68d0', '#3a4eaa', '#2a3884', '#1e2764']
  },
  ice: {
    rock: ['#5f7ea6', '#7597bd', '#b7daf2', '#40597e', '#142340'], top: ['#e4f4ff', '#ffffff', '#9ac4e6'],
    ambient: 'rgba(8,16,48,.34)', lamp: '215,240,255', dust: '#d8ecff', mush: 'cyan', water: ['#ffffff', '#c8f0ff', '#84d0f4', '#4aa4da', '#3684bc', '#266598', '#1a4a78']
  },
  ruins: {
    rock: ['#9b7a48', '#af8e58', '#e4c686', '#6f5230', '#2b1d0e'], top: ['#66903a', '#b8d860', '#40621f'], tuft: true, brick: true,
    ambient: 'rgba(30,14,10,.40)', lamp: '255,205,120', dust: '#d8bc86', mush: 'red', water: ['#f2ffff', '#9fe8ff', '#56c4f4', '#2f97da', '#2577bd', '#1b5a9a', '#14447a']
  },
  magma: {
    rock: ['#52394a', '#674a5a', '#94697a', '#352231', '#12080e'], top: ['#b5432a', '#ffa23e', '#6b2318'],
    ambient: 'rgba(20,3,8,.34)', lamp: '255,190,130', dust: '#8a6a6a', mush: 'red', water: ['#fff9c4', '#ffd23c', '#ff9c22', '#f4600f', '#dc430e', '#bd2f0e', '#9a1f0f']
  },
  abyss: {
    rock: ['#2f2540', '#3d3152', '#66527f', '#1d162b', '#06030c'], top: ['#7a2456', '#ff5f96', '#451332'],
    ambient: 'rgba(3,0,10,.52)', lamp: '255,170,200', dust: '#8a7aa8', mush: 'red', water: ['#ffd8f0', '#ff78c0', '#d03a90', '#9a2274', '#72185c', '#500f46', '#340930']
  }
};

function paintTile(fn, w = TS, h = TS) {
  const [c, x] = makeCanvas(w, h);
  const px = (i, j, col, pw = 1, ph = 1) => { x.fillStyle = col; x.fillRect(i, j, pw, ph); };
  fn(px, x);
  return c;
}

function stones(px, rng, rock, n) {
  const [, mid, light, dark] = rock;
  for (let k = 0; k < n; k++) {
    const big = k === 0, cx = 2 + rng() * 12, cy = 3 + rng() * 10;
    const rx = (big ? 2.6 : 1.4) + rng() * (big ? 2 : 1.4), ry = (big ? 1.9 : 1) + rng() * (big ? 1.3 : .8);
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 16; i++) {
        const u = (i - cx) / rx, v = (j - cy) / ry, d = u * u + v * v;
        if (d > 1.45) continue;
        if (d > 1) { if (u + v > .7) px(i, j, dark); continue; }          // sombra bajo la piedra
        px(i, j, d > .42 && u + v < -.55 ? light : d > .5 && u + v > .55 ? dark : mid);
      }
  }
  for (let k = 0; k < 6; k++) { const i = (rng() * 15) | 0, j = (rng() * 15) | 0; px(i, j, dark); if (rng() < .5) px(i, j + 1, light); }
}

// sillería: dos hiladas de bloques tallados
function bricks(px, rng, rock, variant) {
  const [base, mid, light, dark] = rock;
  for (let row = 0; row < 2; row++) {
    const y = row * 8, cut = (row * 7 + variant * 3) % 12 + 2;
    for (const [x0, w] of [[0, cut], [cut, 16 - cut]]) {
      const tone = rng() < .35 ? mid : base;
      px(x0, y, tone, w, 7); px(x0, y, light, w, 1); px(x0, y, light, 1, 6);
      px(x0, y + 7, dark, w, 1); px(x0 + w - 1, y, dark, 1, 8);
      if (rng() < .5) { const i = x0 + 2 + ((rng() * Math.max(1, w - 5)) | 0); px(i, y + 3, dark, 2, 1); px(i + 1, y + 4, dark, 1, 1); px(i, y + 4, light); }
    }
  }
}
// mask: 1 arriba, 2 derecha, 4 abajo, 8 izquierda (hay vecino sólido)
function rockTile(th, mask, variant) {
  const rng = mulberry(variant * 977 + mask * 131 + 5);
  const [base, , light, dark, edge] = th.rock, [ta, tb, tc] = th.top;
  const up = mask & 1, right = mask & 2, down = mask & 4, left = mask & 8;
  return paintTile((px, x) => {
    px(0, 0, base, 16, 16);
    if (th.brick) bricks(px, rng, th.rock, variant); else stones(px, rng, th.rock, 3 + (variant % 3));
    if (!down) { px(0, 13, dark, 16, 2); px(0, 15, edge, 16, 1); for (let i = 1; i < 15; i += 2 + ((rng() * 3) | 0)) px(i, 12, dark); }
    if (!left) { px(0, 0, edge, 1, 16); px(1, 0, light, 1, 16); }
    if (!right) { px(15, 0, edge, 1, 16); px(14, 0, dark, 1, 16); }
    if (!up) {
      let d = 4;
      for (let i = 0; i < 16; i++) {
        if (i % 3 === 0) d = 3 + ((rng() * 3) | 0);
        const h = d + (rng() < .18 ? 2 : 0);
        px(i, 0, tb); px(i, 1, ta, 1, h - 1); px(i, h - 1, tc); px(i, h, tc); px(i, h + 1, dark);
        if (rng() < .3) px(i, 1, tb);
        if (rng() < .2) px(i, 2, tc);
      }
      if (!left) { px(0, 0, edge, 1, 6); px(1, 0, tb, 1, 4); }
      if (!right) px(15, 0, edge, 1, 6);
    }
    const corner = (cx, cy, sx, sy) => {
      x.clearRect(cx, cy, 1, 1); x.clearRect(cx + sx, cy, 1, 1); x.clearRect(cx, cy + sy, 1, 1);
      px(cx + sx * 2, cy, edge); px(cx + sx, cy + sy, edge); px(cx, cy + sy * 2, edge);
    };
    if (!up && !left) corner(0, 0, 1, 1);
    if (!up && !right) corner(15, 0, -1, 1);
    if (!down && !left) corner(0, 15, 1, -1);
    if (!down && !right) corner(15, 15, -1, -1);
  });
}

function woodTile(leftW, rightW, variant) {
  const rng = mulberry(variant * 31 + 7);
  return paintTile(px => {
    px(0, 0, '#24101a', 16, 7);
    px(0, 1, '#f0bd72', 16, 1); px(0, 2, '#c98a45', 16, 3); px(0, 5, '#8a5528', 16, 1);
    for (let i = 0; i < 5; i++) px((rng() * 13) | 0, 2 + ((rng() * 3) | 0), '#a86c34', 3, 1);
    px(variant * 4 + 2, 1, '#8a5528', 1, 5);
    px(2, 3, '#4a2c1c'); px(13, 3, '#4a2c1c');
    const brace = (x0, dir) => {
      px(x0, 7, '#24101a', 3, 8); px(x0 + 1, 7, '#8a5528', 1, 7);
      for (let k = 0; k < 6; k++) px(x0 + 1 + dir * (k + 2), 12 - k, '#6e4222', 2, 1);
    };
    if (!leftW) { px(0, 1, '#24101a', 1, 5); brace(1, 1); }
    if (!rightW) { px(15, 1, '#24101a', 1, 5); brace(12, -1); }
  });
}

function crackTile(stage) {
  return paintTile(px => {
    px(0, 0, '#24101a', 16, 16); px(1, 1, '#d8a266', 14, 14); px(1, 1, '#f6d29a', 14, 2); px(1, 13, '#9a6838', 14, 2);
    px(13, 3, '#b98350', 2, 10); px(3, 5, '#c08a54', 3, 2); px(9, 10, '#c08a54', 4, 2);
    const line = pts => pts.forEach(([i, j]) => px(i, j, '#5a3218'));
    line([[8,1],[8,2],[7,3],[7,4],[8,5],[9,6],[9,7],[8,8],[7,9],[7,10],[6,11],[6,12]]);
    line([[1,8],[2,8],[3,9],[4,9],[5,10]]);
    if (stage) line([[10,7],[11,6],[12,6],[13,5],[14,5],[6,9],[5,8],[4,6],[3,4],[2,3],[10,10],[11,12],[12,14],[9,3],[11,2],[5,13],[4,14]]);
  });
}
// Hielo: losa continua; el brillo se repite cada 3 bloques para que no parezca una cuadrícula
const ICE_ROWS = ['#f4feff', '#d9f7ff', '#b7ebff', '#9fe0ff', '#8ed6fd', '#82ccf9', '#76c2f4', '#6bb8ef', '#61aee9', '#58a3e2', '#5099da', '#498fd2', '#4385c9', '#3d7bc0', '#3570b4', '#24508c'];
function iceTile(leftI, rightI, variant) {
  const rng = mulberry(variant * 71 + 9);
  return paintTile((px, x) => {
    ICE_ROWS.forEach((c, j) => px(0, j, c, 16, 1));
    for (let i = 0; i < 16; i++) {
      const wx = i + variant * 16;
      px(i, 0, '#ffffff', 1, 1 + Math.round(1 + Math.sin(wx * .52) * .7 + Math.sin(wx * 1.31) * .5));   // escarcha
      for (let j = 4; j < 13; j++) {
        const d = (wx + j) % 48;
        if (d === 8 || d === 9) px(i, j, 'rgba(240,253,255,.85)');
        else if (d === 13 || d === 33) px(i, j, 'rgba(240,253,255,.45)');
      }
    }
    for (let k = 0; k < 4; k++) { const i = 2 + ((rng() * 12) | 0), j = 6 + ((rng() * 7) | 0); px(i, j, 'rgba(255,255,255,.7)'); px(i + 1, j + 1, 'rgba(30,80,150,.35)'); }
    if (!leftI) { px(0, 1, '#1d3f78', 1, 15); px(1, 3, 'rgba(255,255,255,.75)', 1, 10); x.clearRect(0, 0, 1, 1); px(1, 0, '#8fd6ff'); }
    if (!rightI) { px(15, 1, '#1d3f78', 1, 15); px(14, 3, 'rgba(20,70,140,.45)', 1, 11); x.clearRect(15, 0, 1, 1); px(14, 0, '#8fd6ff'); }
  });
}
function icicles(variant) {
  const rng = mulberry(variant * 37 + 3);
  return paintTile(px => {
    for (let k = 0; k < 4; k++) {
      const i = 1 + k * 4 + ((rng() * 2) | 0), len = 2 + ((rng() * 6) | 0);
      for (let j = 0; j < len; j++) { const w = j < len * .45 ? 2 : 1; px(i, j, j > len - 2 ? '#ffffff' : '#9fdcff', w, 1); }
      px(i, 0, '#d9f7ff', 2, 1);
    }
  }, 16, 8);
}
// Veta de oro: bloque biselado con un filón en diagonal
function veinTile(used, th) {
  const [base, mid, light, dark, edge] = used ? ['#5a4a58', '#675666', '#8b7a88', '#3f3040', '#1c1020'] : th.rock;
  return paintTile(px => {
    px(0, 0, edge, 16, 16); px(1, 1, base, 14, 14); px(1, 1, light, 14, 1); px(1, 2, mid, 14, 1); px(1, 1, light, 1, 13); px(14, 2, dark, 1, 13); px(1, 13, dark, 14, 2);
    px(3, 4, dark, 2, 1); px(10, 11, dark, 3, 1); px(11, 3, mid, 2, 1);
    const path = [[2, 11], [3, 10], [4, 10], [5, 9], [6, 8], [7, 8], [8, 7], [9, 6], [10, 6], [11, 5], [12, 4], [13, 4]];
    if (used) {
      for (const [i, j] of path) { px(i, j, '#24142a', 1, 2); px(i, j + 2, '#8b7a88'); }
      return;
    }
    for (const [i, j] of path) { px(i, j - 1, '#6e3a12'); px(i, j, '#e89a16'); px(i, j + 1, '#ffd23a'); px(i, j + 2, '#6e3a12'); }
    const nugget = (i, j, shape) => shape.forEach((r, dj) => [...r].forEach((c, di) => {
      if (c !== '.') px(i + di, j + dj, { o: '#6e3a12', y: '#ffd23a', Y: '#e89a16', W: '#fffbe0' }[c]);
    }));
    nugget(5, 5, ['.ooo..', 'oWWyo.', 'oWyyyo', 'oyyYYo', '.oYYo.', '..oo..']);
    nugget(1, 9, ['.oo.', 'oWyo', 'oyYo', '.oo.']);
    nugget(10, 2, ['.oo.', 'oWyo', 'oyYo', '.oo.']);
    nugget(11, 9, ['.o.', 'oWo', 'oYo', '.o.']);
    px(3, 3, '#ffd23a'); px(12, 12, '#e89a16');
  });
}
function tntTile(flash) {
  return paintTile(px => {
    px(0, 0, '#24101a', 16, 16); px(1, 1, flash ? '#ffd9c8' : '#e2463a', 14, 14); px(1, 1, flash ? '#fff' : '#ff7a5c', 14, 2);
    for (const i of [1, 5, 10, 14]) px(i, 3, flash ? '#ffb09a' : '#b02a30', 1, 12);
    px(1, 5, '#f6e3b8', 14, 7); px(1, 4, '#6e3a20', 14, 1); px(1, 12, '#6e3a20', 14, 1);
    const L = { T: ['111', '010', '010', '010', '010'], N: ['101', '111', '111', '111', '101'] };
    [['T', 2], ['N', 6], ['T', 11]].forEach(([ch, ox]) => L[ch].forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') px(ox + i, 6 + j, '#7a1420'); })));
  });
}
// Roca frágil: piedras sueltas apiladas (se rompe a pisotones o con dinamita)
function softTile(th, variant = 0) {
  const rng = mulberry(91 + variant * 17);
  const [, mid, light, dark, edge] = th.rock;
  const pts = [[3, 3], [11, 2], [13, 10], [6, 8], [2, 13], [9, 14]].map(([i, j]) => [i + rng() * 3 - 1.5, j + rng() * 3 - 1.5, rng()]);
  return paintTile(px => {
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 16; i++) {
        let d1 = 1e9, d2 = 1e9, c = null;
        for (const q of pts) { const d = Math.hypot(i - q[0], j - q[1]); if (d < d1) { d2 = d1; d1 = d; c = q; } else if (d < d2) d2 = d; }
        const gap = d2 - d1, side = (i - c[0]) + (j - c[1]);
        let col = c[2] > .5 ? light : mid;
        if (side < -2.6) col = c[2] > .5 ? '#ffffff55' : light; else if (side > 2.4) col = c[2] > .5 ? mid : dark;
        if (gap < 1.15) col = edge;
        px(i, j, c[2] > .5 ? light : mid); px(i, j, col);
      }
    px(0, 0, edge, 16, 1); px(0, 15, edge, 16, 1); px(0, 0, edge, 1, 16); px(15, 0, edge, 1, 16);
    px(7, 4, '#fff2'); px(8, 5, edge); px(9, 6, edge); px(9, 7, edge);
  });
}

// Arena: granos sueltos y ondas; se cava con la pala
function sandTile(th, v = 0) {
  const rng = mulberry(311 + v * 13), cols = ['#e2c07a', '#d0a95e', '#f4dd9e', '#b48c48', '#fff2c4'];
  return paintTile(px => {
    px(0, 0, cols[0], 16, 16);
    for (let j = 2; j < 16; j += 5) for (let i = 0; i < 16; i++) px(i, j + Math.round(Math.sin((i + v * 5 + j * 2) * .55)), cols[1]);
    for (let k = 0; k < 40; k++) px(Math.floor(rng() * 16), Math.floor(rng() * 16), cols[1 + Math.floor(rng() * 4)]);
    px(0, 0, cols[2], 16, 1); px(0, 1, cols[4], 16, 1);
    px(0, 15, cols[3], 16, 1); px(0, 0, cols[3], 1, 16); px(15, 0, cols[3], 1, 16);
    px(0, 0, '#7a5a2a', 1, 1); px(15, 0, '#7a5a2a', 1, 1); px(0, 15, '#7a5a2a', 1, 1); px(15, 15, '#7a5a2a', 1, 1);
  });
}

function convTile(dir, frame) {
  return paintTile(px => {
    px(0, 0, '#140c14', 16, 16); px(0, 1, '#6d6a80', 16, 5); px(0, 1, '#b8b6cc', 16, 1);
    for (let i = 0; i < 16; i++) if (((i - dir * frame * 2 + 32) % 8) < 4) px(i, 2, '#ffcb2f', 1, 3);
    px(0, 7, '#3a3448', 16, 8); px(0, 7, '#57506a', 16, 1);
    for (const cx of [2, 10]) { px(cx, 9, '#a9a6bc', 4, 4); px(cx + 1, 10, '#3a3448', 2, 2); px(cx + 1 + (frame % 2), 10, '#e8e6f8'); }
  });
}
function spikeTile(height) {
  return paintTile(px => {
    px(0, 13, '#24101a', 16, 3); px(1, 14, '#77738c', 14, 1);
    if (height <= 0) { for (const i of [2, 7, 12]) px(i, 13, '#cfd0e2', 2, 1); return; }
    for (const cx of [2, 8, 13]) {
      for (let k = 0; k < height; k++) {
        const w = 1 + Math.floor(k / height * 4), j = 13 - height + k, x0 = cx - Math.floor(w / 2);
        px(x0 - 1, j, '#24101a', w + 2, 1); px(x0, j, '#9a9cb6', w, 1); px(x0, j, '#f4f6ff', Math.max(1, w >> 1), 1);
      }
      px(cx, 12 - height, '#24101a');
    }
  });
}
// Lava: 16 fotogramas con costras que derivan; se repite cada 3 bloques
const LAVA_PLATES = [[4, 7, 6, 1.8, 1], [23, 11, 7, 2.4, 1], [37, 6.5, 4, 1.5, 1], [12, 17, 6, 1.8, -1], [31, 20, 7, 2.2, -1], [44, 25, 6, 2, 1], [20, 27, 5, 2, -1]];
const LAVA_GLINTS = [[9, 4, -1], [29, 3, -1], [44, 9, -1], [18, 8, 1], [35, 14, 1], [3, 22, -1]];
function lavaFrames(surface, phase) {
  return Array.from({ length: 16 }, (_, f) => paintTile(px => {
    const ph = f / 16 * Math.PI * 2, TAU = Math.PI * 2, wrap = v => ((v % 48) + 72) % 48 - 24;
    for (let i = 0; i < 16; i++) {
      const wx = i + phase * 16;
      const top = surface ? Math.round(3.6 + Math.sin(TAU * wx / 24 + ph) * 1.3 + Math.sin(TAU * wx / 9.6 - ph * 2) * .6) : 0;
      for (let j = top; j < 16; j++) {
        const d = surface ? j - top : j + 13;
        let col = d === 0 ? '#fff9c4' : d === 1 ? '#ffd23c' : d === 2 ? '#ff9c22' : d < 7 ? '#f4600f' : d < 13 ? '#dc430e' : d < 21 ? '#bd2f0e' : '#9a1f0f';
        if (d > 2) {
          for (const [cx, cy, rx, ry, dir] of LAVA_PLATES) {
            const u = wrap(wx - cx - dir * f * 3) / rx, v = (d - cy) / ry, e = u * u + v * v;
            if (e < 1) col = v < -.25 ? '#a92a10' : '#741512';
            else if (e < 1.8 && col[1] !== '7') col = '#ff8418';
          }
          for (const [gx, gy, dir] of LAVA_GLINTS)
            if (d === gy && Math.abs(wrap(wx - gx - dir * f * 3)) < 2.5) col = '#ffc02e';
        }
        px(i, j, col);
      }
    }
  }));
}
// Agua: 16 fotogramas con ondas y reflejos
function waterFrames(surface, phase, pal) {
  return Array.from({ length: 16 }, (_, f) => paintTile(px => {
    const ph = f / 16 * Math.PI * 2, TAU = Math.PI * 2;
    for (let i = 0; i < 16; i++) {
      const wx = i + phase * 16;
      const top = surface ? Math.round(3.4 + Math.sin(TAU * wx / 24 + ph) * 1.2 + Math.sin(TAU * wx / 9.6 - ph * 2) * .7) : 0;
      for (let j = top; j < 16; j++) {
        const d = surface ? j - top : j + 13;
        let col = d === 0 ? pal[0] : d === 1 ? pal[1] : d < 4 ? pal[2] : d < 8 ? pal[3] : d < 13 ? pal[4] : d < 21 ? pal[5] : pal[6];
        if (d === 5 && Math.sin(TAU * (wx + f * 3) / 16) > .55) col = pal[1];
        if (d === 10 && Math.sin(TAU * (wx - f * 3) / 24) > .7) col = pal[2];
        if (d === 17 && Math.sin(TAU * (wx + f * 1.5) / 12) > .8) col = pal[3];
        px(i, j, col);
      }
    }
  }));
}
// Viaducto de madera: traviesa con dos raíles y aspas debajo
function railTile(leftR, rightR) {
  return paintTile(px => {
    px(0, 3, '#24101a', 16, 6); px(0, 4, '#c98a45', 16, 1); px(0, 5, '#a8693a', 16, 2); px(0, 7, '#6e4222', 16, 1);
    for (let k = 0; k < 7; k++) { px(k + 2, 9 + k, '#6e4222', 2, 1); px(12 - k, 9 + k, '#8a5528', 2, 1); }
    px(0, 8, '#24101a', 3, 8); px(1, 8, '#8a5528', 1, 8);
    if (!rightR) { px(13, 8, '#24101a', 3, 8); px(14, 8, '#8a5528', 1, 8); }
    if (!leftR) px(0, 3, '#24101a', 1, 6);
  });
}
// Matas que asoman por encima del suelo
function tuftTile(th, v) {
  const [a, b, c] = th.top, rng = mulberry(v * 53 + 17);
  return paintTile(px => {
    for (let k = 0; k < 4 + (v % 2); k++) {
      const x0 = 1 + ((rng() * 13) | 0), h = 2 + ((rng() * 4) | 0);
      px(x0, 8 - h, k % 2 ? b : a, 1, h); px(x0 + (rng() < .5 ? 1 : -1), 8 - Math.max(1, h - 2), c, 1, Math.max(1, h - 2));
    }
  }, 16, 8);
}
// resplandor que sube de la superficie
function lavaGlow() {
  const [c, x] = makeCanvas(16, 22), g = x.createLinearGradient(0, 0, 0, 22);
  g.addColorStop(0, 'rgba(255,90,10,0)'); g.addColorStop(1, 'rgba(255,130,30,.42)');
  x.fillStyle = g; x.fillRect(0, 0, 16, 22);
  return c;
}

function buildTiles(themeName) {
  const th = THEMES[themeName];
  const rock = [];
  for (let m = 0; m < 16; m++) rock.push([0, 1, 2, 3, 4, 5, 6, 7].map(v => rockTile(th, m, v)));
  return {
    th, rock,
    wood: [0, 1, 2, 3].map(e => [0, 1, 2].map(v => woodTile(e & 1, e & 2, v))),
    crack: [crackTile(0), crackTile(1)],
    ice: [0, 1, 2, 3].map(e => [0, 1, 2].map(v => iceTile(e & 1, e & 2, v))), icicles: [0, 1, 2].map(icicles),
    vein: veinTile(false, th), used: veinTile(true, th),
    tnt: [tntTile(false), tntTile(true)],
    soft: [0, 1, 2].map(v => softTile(th, v)), sand: [0, 1, 2].map(v => sandTile(th, v)),
    convL: [0, 1, 2, 3].map(f => convTile(-1, f)), convR: [0, 1, 2, 3].map(f => convTile(1, f)),
    spikes: spikeTile(9), spikesDown: (() => { const s = spikeTile(9); const [c, x] = makeCanvas(16, 16); x.translate(0, 16); x.scale(1, -1); x.drawImage(s, 0, 0); return c; })(),
    rspike: [0, 3, 9].map(spikeTile),
    lavaTop: [0, 1, 2].map(k => lavaFrames(true, k)), lavaBody: [0, 1, 2].map(k => lavaFrames(false, k)), lavaGlow: lavaGlow(),
    waterTop: [0, 1, 2].map(k => waterFrames(true, k, th.water)), waterBody: [0, 1, 2].map(k => waterFrames(false, k, th.water)),
    rail: [0, 1, 2, 3].map(e => railTile(e & 1, e & 2)), tufts: th.tuft ? [0, 1, 2, 3].map(v => tuftTile(th, v)) : null
  };
}

// Sombreado del interior de la roca: degradado entre las cuatro esquinas de cada bloque
const shadeCache = new Map();
function shadeTile(a, b, c, d) {                 // esquinas en cuartos (0..12): arriba-izq, arriba-der, abajo-izq, abajo-der
  const key = a + 13 * (b + 13 * (c + 13 * d));
  let cv = shadeCache.get(key);
  if (cv) return cv;
  const [canvas, x] = makeCanvas(TS, TS), img = x.createImageData(TS, TS);
  for (let j = 0; j < TS; j++)
    for (let i = 0; i < TS; i++) {
      const u = (i + .5) / TS, v = (j + .5) / TS;
      const val = ((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v) / 12;
      const grain = (((i * 37 + j * 91 + i * j * 13) % 17) / 17 - .5) * .07;
      const alpha = val <= .02 ? 0 : clamp(Math.round((val * .68 + grain) * 14) / 14, 0, .68);
      const k = (j * TS + i) * 4;
      img.data[k] = 9; img.data[k + 1] = 2; img.data[k + 2] = 16; img.data[k + 3] = Math.round(alpha * 255);
    }
  x.putImageData(img, 0, 0);
  shadeCache.set(key, canvas);
  return canvas;
}
// ============ FONDOS CON PARALAJE Y DECORADOS ============
const BGW = 960;

function periodic(rng, amps) {
  const ph = amps.map(() => rng() * 6.283);
  return x => amps.reduce((s, [f, a], i) => s + Math.sin(x / BGW * 6.283 * f + ph[i]) * a, 0);
}
function wrapDraw(x0, w, fn) { fn(x0); if (x0 < w) fn(x0 + BGW); if (x0 > BGW - w) fn(x0 - BGW); }

function caveShape(x, rng, color, rim, topBase, botBase, rough) {
  const a = periodic(rng, [[3, rough], [7, rough * .6], [19, rough * .3], [47, rough * .12]]);
  const b = periodic(rng, [[2, rough], [5, rough * .7], [23, rough * .3], [53, rough * .12]]);
  for (let i = 0; i < BGW; i += 2) {
    const t = Math.round(topBase + a(i)), u = Math.round(botBase + b(i));
    x.fillStyle = color; x.fillRect(i, 0, 2, t); x.fillRect(i, u, 2, VH - u);
    if (rim) { x.fillStyle = rim; x.fillRect(i, t - 2, 2, 2); x.fillRect(i, u, 2, 2); }
  }
}
function spire(x, cx, base, len, w, dir, color, light) {
  for (let j = 0; j < len; j++) {
    const hw = Math.max(1, Math.round(w * Math.pow(1 - j / len, 1.3)));
    const y = dir > 0 ? base + j : base - j;
    wrapDraw(cx - hw, hw * 2, px => {
      x.fillStyle = color; x.fillRect(px, y, hw * 2, 1);
      if (light) { x.fillStyle = light; x.fillRect(px, y, Math.max(1, hw >> 1), 1); }
    });
  }
}
function shard(x, bx, by, h, w, lean, col, lite, dir = 1) {      // dir -1: cuelga del techo
  for (let j = 0; j < h; j++) {
    const hw = Math.max(1, Math.round(w * Math.min(1, (h - j) / (h * .3))));
    const cx = Math.round(bx + lean * j);
    wrapDraw(cx - hw, hw * 2, px => {
      x.fillStyle = col; x.fillRect(px, by - j * dir, hw * 2, 1);
      x.fillStyle = lite; x.fillRect(px, by - j * dir, Math.max(1, hw >> 1), 1);
      x.fillRect(px + hw * 2 - 1, by - j * dir, 1, 1);
    });
  }
}
function glowSpot(x, cx, cy, r, rgb, alpha) {
  wrapDraw(cx - r, r * 2, px => {
    const g = x.createRadialGradient(px + r, cy, 0, px + r, cy, r);
    g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g; x.fillRect(px, cy - r, r * 2, r * 2);
  });
}

// haces de luz y destellos de las grutas
function drawCrystalLight(ctx, camX, time) {
  const WD = ctx.canvas.width, H = ctx.canvas.height, mod = (v, m) => ((v % m) + m) % m;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const x = mod(i * 190 + 60 - camX * .2, WD + 260) - 130, w = 20 + (i % 3) * 14, a = .05 + Math.sin(time * .7 + i * 1.9) * .022;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgba(120,200,255,${a * 1.7})`); g.addColorStop(1, 'rgba(120,200,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + w, -10); ctx.lineTo(x + w - 66, H); ctx.lineTo(x - 90, H); ctx.fill();
  }
  for (let i = 0; i < 22; i++) {
    const k = Math.pow(Math.max(0, Math.sin(time * 1.7 + i * 2.3)), 8);
    if (k < .08) continue;
    const x = Math.round(mod(i * 137 - camX * .12, WD)), y = 40 + (i * 71) % 150, arm = k > .6 ? 3 : 2;
    ctx.fillStyle = `rgba(200,240,255,${k * .8})`; ctx.fillRect(x - arm, y, arm * 2 + 1, 1); ctx.fillRect(x, y - arm, 1, arm * 2 + 1);
  }
  ctx.restore();
}

// Ídolo de piedra tallado en la pared del templo
function statue(x, cx, base) {
  const r = (i, j, w, h, c) => { x.fillStyle = c; x.fillRect(cx + i, base + j, w, h); };
  const body = '#451714', lit = '#642419', dim = '#2b0c0c';
  r(-44, -26, 88, 60, dim); r(-38, -34, 76, 10, body); r(-38, -34, 76, 2, lit);       // peana
  r(-30, -122, 60, 90, body); r(-30, -122, 4, 90, lit); r(18, -122, 12, 90, dim);     // cabeza
  r(-40, -140, 80, 20, body); r(-40, -140, 80, 3, lit); r(-28, -152, 56, 14, body); r(-28, -152, 56, 3, lit); r(-10, -162, 20, 12, body); r(-10, -162, 20, 3, lit);
  for (let k = -32; k <= 28; k += 12) r(k, -134, 6, 8, dim);
  r(-42, -110, 12, 44, body); r(30, -110, 12, 44, dim); r(-42, -110, 3, 44, lit);        // orejeras
  r(-26, -108, 52, 8, lit); r(-26, -100, 52, 3, dim);                                   // ceño
  for (const e of [-20, 6]) { r(e, -95, 14, 12, dim); r(e + 3, -92, 8, 6, '#ff7a1f'); r(e + 5, -91, 4, 3, '#ffd36a'); }
  r(-6, -96, 10, 32, lit); r(-9, -68, 16, 6, lit); r(-9, -62, 16, 3, dim);              // nariz
  r(-20, -54, 40, 16, dim); for (let k = -18; k < 18; k += 8) { r(k, -54, 5, 6, lit); r(k + 3, -44, 5, 6, body); }
  r(-24, -58, 48, 4, lit); r(-24, -38, 48, 3, lit);
}
let lavaFall = null;
function buildLavaFall() {
  const [c, x] = makeCanvas(24, 64), rng = mulberry(99), TAU = Math.PI * 2;
  for (let y = 0; y < 64; y++) {
    const wl = Math.round(Math.sin(y / 64 * TAU * 3) * 1.6 + Math.sin(y / 64 * TAU * 7 + 1) * .9), wr = Math.round(Math.sin(y / 64 * TAU * 4 + 2) * 1.6 + Math.sin(y / 64 * TAU * 9) * .8);
    const x0 = 5 + wl, x1 = 19 + wr;
    x.fillStyle = '#8a1c0a'; x.fillRect(x0 - 1, y, x1 - x0 + 2, 1);
    x.fillStyle = '#d8420f'; x.fillRect(x0, y, x1 - x0, 1);
    x.fillStyle = '#ff7a18'; x.fillRect(x0 + 3, y, x1 - x0 - 6, 1);
  }
  for (let k = 0; k < 34; k++) {                                     // regueros y coágulos
    const px = 6 + ((rng() * 11) | 0), py = (rng() * 64) | 0, len = 4 + ((rng() * 12) | 0), col = pick(['#ffd23a', '#ffb02a', '#ffb02a', '#9a220c', '#fff29a']);
    x.fillStyle = col;
    for (let j = 0; j < len; j++) x.fillRect(px, (py + j) % 64, col === '#9a220c' ? 3 : 2, 1);
  }
  return c;
}
function drawLavaFalls(ctx, scroll, time, offY) {
  if (!lavaFall) lavaFall = buildLavaFall();
  const WD = ctx.canvas.width;
  for (const [fx, top, sp] of [[130, 44, 46], [430, 66, 38], [760, 52, 54]]) {
    const sx = Math.round(((fx - scroll) % BGW + BGW) % BGW - 40);
    if (sx > WD + 30) continue;
    const y0 = top + offY, off = Math.floor(time * sp + fx) % 64;
    ctx.save(); ctx.beginPath(); ctx.rect(sx - 4, y0, 32, 300); ctx.clip();
    ctx.globalAlpha = .88;
    for (let y = y0 + off - 64; y < 290; y += 64) ctx.drawImage(lavaFall, sx, y);
    ctx.globalAlpha = 1; ctx.restore();
    ctx.fillStyle = 'rgba(255,110,30,.13)'; ctx.fillRect(sx - 8, y0, 40, 280); ctx.fillRect(sx - 1, y0, 26, 280);
    ctx.fillStyle = '#230809'; ctx.fillRect(sx - 4, y0 - 12, 32, 12); ctx.fillStyle = '#4a150f'; ctx.fillRect(sx - 7, y0 - 16, 38, 6); ctx.fillStyle = '#6b231a'; ctx.fillRect(sx - 7, y0 - 16, 38, 2);
    ctx.fillStyle = '#ffd23a'; ctx.fillRect(sx + 4, y0, 16, 2); ctx.fillStyle = '#fff29a'; ctx.fillRect(sx + 6 + Math.round(Math.sin(time * 9) * 2), y0, 8, 1);
  }
}

// ---------- Decorados del mundo ----------
let DECOR = null;
function buildDecor() {
  const S = makeSprite;
  const wood = { a: '#a8693a', b: '#d9995a', c: '#6e3e22', i: '#8b8798', I: '#c9c6da', k: '#3a2a3a', y: '#ffcb2f', Y: '#fff19c', r: '#d8533a', w: '#f4ead5', W: '#cbbd9c', g: '#76a63b', G: '#c8ea62', p: '#ff6fb0', x: '#4fe0ff', C: '#d8fbff', m: '#c05bff', M: '#efc4ff', o: '#ff8a2a', O: '#ffd36a', d: '#2c1e2a', D: '#56414e' };
  const mk = rows => S(rows, wood);
  DECOR = {
    grass: [mk(['.G....G', '.g.G..g', 'Gg.g.Gg', 'gggggGg']), mk(['...G..', 'G..g..', 'g.Gg.G', 'gggggg'])],
    flower: [mk(['.ppp.', 'ppYpp', '.ppp.', '..g..', '.gg..', '..gg.'])],
    pebbles: [mk(['...II..', '.IIiiI.', 'iiiikii']), mk(['.II..', 'IiiI.', 'iikiI'])],
    bone: [mk(['w........w', 'wwwwwwwwww', 'W........W'])],
    skull: [mk(['.wwwww.', 'wwwwwww', 'wkkwkkw', 'wkkwkkw', 'wwwkwww', '.WwWwW.'])],
    pickaxe: [mk(['..IIIIII..', 'IIiaaiiiI.', 'I..ac...iI', '....ac....', '.....ac...', '......ac..', '.......ac.'])],
    gold: [mk(['....Y...', '..Yyy.Y.', '.yyYyyy.', 'yyyyyyyy'])],
    shroom: [mk(['..rrr..', '.rwrrr.', 'rrrrwrr', '...w...', '..wW...']), mk(['.ooo.', 'oOooo', '..w..', '..W..'])],
    crystalS: [mk(['...C...', '...x...', '.C.xx..', '.xCxx.C', '.xxxxCx', 'xxxxxxx']), mk(['...M...', '...m...', '..Mmm.M', 'M.Mmm.m', 'mmmmmmm'])],
    glowshroom: [mk(['.xxxx...', 'xCxxxx..', '..w..xxx', '..w.xCxx', '..W...w.', '..W...W.'])],
    obsidian: [mk(['...D...', '...Dd..', '.D.Ddd.', '.DdDdd.', 'DDdDddd'])],
    ember: [mk(['..kkk...', '.kokkk..', 'kkoOokkk'])],
    roots: [mk(['ca.c.ac', 'a..c..a', 'a..a..c', 'c..a...', '...c...', '...c...']), mk(['a..a', 'c..a', '.a.c', '.a..', '.c..'])],
    vine: [mk(['.g.', '.g.', 'Gg.', '.g.', '.gG', '.g.', '.g.', 'Gg.', '.G.']), mk(['g..x', 'g..g', 'C..g', 'g..C', 'g...', 'x...'])],
    web: [S(['wWWWWWWWWWW', 'WwW..W...W.', 'W.wW.W.W...', 'W..wWWW....', 'WWWWw......', 'W..W.w.....', 'W.W...w....', 'WW.........', 'W..........'], { w: 'rgba(235,235,255,.55)', W: 'rgba(235,235,255,.3)' }, null)],
    drip: [mk(['DDDDDD', '.DDdd.', '..Dd..', '..Dd..', '..d...'])],
    chain: [mk(['.ii.', 'i..i', '.ii.', '.iI.', '.ii.', 'i..i', '.ii.', '.iI.', '.ii.', 'i..i', '.ii.', '.iI.', '.ii.'])],
    // colocados a mano
    crate: [mk(['bbbbbbbbbbbbbb', 'baaaaaaaaaaaac', 'bacaaaaaaaacac', 'baacaaaaaacaac', 'baaacaaaacaaac', 'baaaacaacaaaac', 'baaaaaccaaaaac', 'baaaaaccaaaaac', 'baaaacaacaaaac', 'baaacaaaacaaac', 'baacaaaaaacaac', 'bacaaaaaaaacac', 'baaaaaaaaaaaac', 'cccccccccccccc'])],
    barrel: [mk(['..bbbbbbbb..', '.baaaaaaaac.', '.iiiiiiiiii.', 'baabaaaacaac', 'baabaaaacaac', 'baabaaaacaac', 'baabaaaacaac', 'baabaaaacaac', '.iiiiiiiiii.', '.baaaaaaaac.', '..cccccccc..'])],
    cart: [mk([
      '.........yy.............', '....xx..yYYy....DDD.....', '...DxxDyyyyyDD.DDDDDrr..', '..DDDDDDyyDDDDDDDDrrrDD.',
      'IIIIIIIIIIIIIIIIIIIIIIII', 'kiIiiiiiiiiiiiiiiiiiiiik', '.kIiaaaaaaaaaaaaaaaaiik.', '.kIibbbbbbbbbbbbbbbbiik.',
      '.kiIiiiiiiiiiiiiiiiiiik.', '..kiiiiiiiiiiiiiiiiiik..', '..kkkkkkkkkkkkkkkkkkkk..', '...kIIk..........kIIk...',
      '..kIkkik........kIkkik..', '..kikkik........kikkik..', '...kiik..........kiik...'])],
    sign: [mk([
      'bbbbbbbbbbbbbbbb', 'bkaaaaaaaaaaaakc', 'baaaaaaaakaaaaac', 'baaaaaaaakkaaaac', 'baakkkkkkkkkaaac', 'baaaaaaaakkaaaac',
      'baaaaaaaakaaaaac', 'bkaaaaaaaaaaaakc', 'cccccccccccccccc', '......bac.......', '......bac.......', '......bac.......', '.....gbacg......'])],
    support: [supportSprite()],
    post: [mk(['.iii.', 'ikkki', '.kkk.', 'iOyOi', 'iyyyi', 'ikkki', '.iii.', '..a..', '..a..', '..a..', '..a..', '..a..', '..a..', '..a..', '..a..', '.cac.'])],
    postOff: [mk(['.iii.', 'ikkki', '.kkk.', 'ikdki', 'idddi', 'ikkki', '.iii.', '..a..', '..a..', '..a..', '..a..', '..a..', '..a..', '..a..', '..a..', '.cac.'])],
    torch: [mk(['.kk.', 'kiik', '.aa.', '.ac.', '.ac.', '.ac.'])],
    bigCrystal: [pixelCrystal('#2fb8e8', '#9df2ff', '#1c6aa8'), pixelCrystal('#b04fe0', '#efb8ff', '#6b259c')],
  };
  const P2 = { a: '#a8693a', b: '#d9995a', c: '#6e3e22', G: '#b6f46a', g: '#55b53c', d: '#2f7f31', r: '#ff5470', y: '#ffd23a', w: '#ffffff', W: '#c8e4fa', B: '#8fbbe0',
    x: '#9fe0ff', X: '#5aa8e0', o: '#c9783a', O: '#e89c58', k: '#7a3f1e', S: '#d8c08a', s: '#a8885a', t: '#6f5230', n: '#e8dcc0', N: '#b8a888', v: '#4a8a3a' };
  const m2 = rows => S(rows, P2);
  Object.assign(DECOR, {
    fence: [m2(['bb....bb....bb', 'ba....ba....ba', 'bbbbbbbbbbbbbb', 'ba....ba....ba', 'bbbbbbbbbbbbbb', 'ba....ba....ba', 'ca....ca....ca']),
            m2(['.bb....bb....bb.', '.ba....ba....ba.', 'bbbbbbbbbbbbbbbb', '.ba....ba....ba.', 'bbbbbbbbbbbbbbbb', '.ca....ca....ca.'])],
    bush: [m2(['....GGGG....', '..GGggGGgg..', '.GggGGgggGG.', 'GggggGGgrggG', 'ggdgggggggdg', '.ddgggdgggd.']),
           m2(['...GGG...GG..', '.GGggGGGggGG.', 'GgggGgggGgggG', 'gggdgggggdggg', '.ddddgggdddd.']),
           m2(['..GGGGG..', '.GggGgggG.', 'GggyggrggG', 'gggggggggg', '.dddgdddd.'])],
    snowmound: [m2(['....ww....', '..wwwwWw..', '.wwwwwwWWw', 'wwwWwwWWWB', 'WWWWWWWWBB']), m2(['...www...', '.wwwwwWw.', 'wwwWWwwWWw', 'WWWBWWWBBB'])],
    icicle: [m2(['wxxxxxw', '.xxxXx.', '.xxX...', '..xX...', '..xX...', '...X...']), m2(['.wxxxw.', '.xxxXx.', '..xxX..', '..xX...', '...X...'])],
    urn: [m2(['..kkkk..', '.kOOook.', '..kook..', '.kOoooK.', 'kOooooKk', 'kOoooooK', '.kOooKk.', '..kkkk..'])],
    stub: [m2(['.SSSSSSSS.', 'SSsSSSSssS', '.StSSStS..', '.SsSSSsS..', '.SsSSSsS..', '.SsSSSsS..', 'SSSSSSSSSS', 'sssssssssss'])],
    ribs: [m2(['...nn...', '..nNNn..', '.nN..Nn.', '.nN..Nn.', 'nN....Nn', 'nN....Nn', 'N......N'])],
    leaf: [m2(['..v..', '.vGv.', 'vGGgv', '.vgv.', '..a..'])]
  });
}
// Entibado: dos postes, viga, tornapuntas y farol colgando
function supportSprite() {
  return pixelSprite(52, 52, (i, j) => {
    const grain = (i * 7 + j * 3) % 11 === 0;
    if (j >= 13 && j < 24 && i >= 22 && i < 30) {                 // farol
      if (j === 13) return i >= 24 && i < 28 ? '#8b8798' : null;
      if (j === 14 || j === 22) return '#57506a';
      if (j === 23) return i >= 24 && i < 28 ? '#57506a' : null;
      if (i === 22 || i === 29 || i === 25) return '#2a1c2c';
      return Math.hypot(i - 25.5, j - 18) < 2.6 ? '#fff6c8' : '#ffb43a';
    }
    if (i >= 25 && i < 27 && j >= 8 && j < 13) return j % 2 ? '#8b8798' : '#57506a';
    if (j < 8) {                                                  // viga superior
      if ((i === 3 || i === 4 || i === 47 || i === 48) && (j === 3 || j === 4)) return j === 3 ? '#e6e8f6' : '#77738c';
      return j === 0 ? '#e0a866' : j === 7 ? '#4a2a1c' : j === 6 ? '#6e4024' : grain ? '#8a5430' : '#b07440';
    }
    for (const px of [5, 41]) if (i >= px && i < px + 6) {          // postes
      if (j === 10 && (i === px + 2 || i === px + 3)) return '#d3d5e8';
      return i === px ? '#c08450' : i >= px + 4 ? '#5a3420' : grain || j % 17 === 0 ? '#6e4024' : '#96603a';
    }
    const l = i - 11, r = 40 - i;                                  // tornapuntas
    if (j >= 8 && j < 21) {
      if (l >= 0 && l < 12 && Math.abs(l - (20 - j)) < 2) return l - (20 - j) < 0 ? '#b07440' : '#6e4024';
      if (r >= 0 && r < 12 && Math.abs(r - (20 - j)) < 2) return r - (20 - j) < 0 ? '#b07440' : '#6e4024';
    }
    return null;
  });
}
function pixelCrystal(col, lite, dark) {
  const shards = [[10, 22, 3.6, -.05], [4, 14, 2.6, -.28], [17, 16, 3, .25], [13, 9, 2, .5]];
  return pixelSprite(24, 24, (i, j) => {
    for (const [bx, h, w, lean] of shards) {
      const up = 23 - j;
      if (up >= h) continue;
      const hw = w * Math.min(1, (h - up) / (h * .32)), dx = i - (bx + lean * up);
      if (Math.abs(dx) <= hw) return dx < -hw * .35 ? lite : dx > hw * .45 ? dark : col;
    }
    return null;
  });
}

// Decorado automático sobre suelos y bajo techos
const FLOOR_DECOR = {
  surface: ['grass', 'grass', 'grass', 'flower', 'flower', 'bush', 'pebbles', 'leaf', 'shroom'],
  mine: ['grass', 'grass', 'pebbles', 'pebbles', 'flower', 'bone', 'skull', 'pickaxe', 'gold', 'shroom'],
  shroom: ['glowshroom', 'glowshroom', 'shroom', 'shroom', 'grass', 'pebbles', 'flower'],
  crystal: ['crystalS', 'crystalS', 'glowshroom', 'pebbles', 'shroom'],
  ice: ['snowmound', 'snowmound', 'pebbles', 'crystalS', 'bone'],
  ruins: ['pebbles', 'bone', 'skull', 'urn', 'urn', 'stub', 'grass', 'gold', 'pickaxe'],
  magma: ['bone', 'skull', 'obsidian', 'obsidian', 'ember', 'pebbles'],
  abyss: ['ribs', 'bone', 'skull', 'obsidian', 'ember', 'obsidian', 'pebbles']
};
const CEIL_DECOR = {
  surface: [], mine: ['roots', 'roots', 'web', 'drip'], shroom: ['roots', 'vine', 'vine', 'drip'], crystal: ['vine', 'vine', 'drip'],
  ice: ['icicle', 'icicle', 'icicle', 'drip'], ruins: ['vine', 'roots', 'web', 'chain'], magma: ['chain', 'drip', 'drip'], abyss: ['chain', 'chain', 'web', 'drip']
};
const DECOR_LIGHT = { crystalS: { r: 26, rgb: '120,220,255', a: .5 }, glowshroom: { r: 30, rgb: '80,230,255', a: .55 }, ember: { r: 22, rgb: '255,120,40', a: .5 } };
function autoDecor(world, name) {
  const rng = mulberry(world.w * 7 + name.length * 13 + name.charCodeAt(0)), out = [];
  const floor = FLOOR_DECOR[name], ceil = CEIL_DECOR[name];
  const ground = t => t === T.ROCK || t === T.SOFT;
  for (let y = 1; y < ROWS - 1; y++)
    for (let x = 0; x < world.w; x++) {
      const i = y * world.w + x;
      if (!ground(world.tiles[i])) continue;
      if (world.tiles[i - world.w] === T.AIR && !world.used.has(i - world.w) && rng() < .34) {
        const type = floor[(rng() * floor.length) | 0], spr = DECOR[type][(rng() * DECOR[type].length) | 0];
        const d = { x: x * TS + 8 - spr.width / 2 + ((rng() * 6) | 0) - 3, y: y * TS - spr.height + 2, spr, tx: x, ty: y };
        if (DECOR_LIGHT[type]) d.light = DECOR_LIGHT[type];
        if (type === 'leaf' || type === 'bush') d.sway = type === 'leaf';
        out.push(d);
      }
      if (ceil.length && world.tiles[i + world.w] === T.AIR && rng() < .2) {
        const type = ceil[(rng() * ceil.length) | 0], spr = DECOR[type][(rng() * DECOR[type].length) | 0];
        out.push({ x: x * TS + 8 - spr.width / 2, y: (y + 1) * TS - 2, spr, tx: x, ty: y, sway: type === 'vine' || type === 'chain' });
      }
    }
  return out;
}
// ============ PAISAJES: un fondo con tres planos y animaciones para cada planta ============
const BG_SKY = {
  mine: ['#1d1030', '#6a3550'], crystal: ['#080d2a', '#2a3078'], magma: ['#180609', '#74210a'], shroom: ['#0b0a26', '#1d4a54'],
  ice: ['#061330', '#4a86b4'], ruins: ['#1a0e0a', '#70492a'], abyss: ['#04020a', '#2c0a30']
};
// la superficie avanza por el día: mañana, mediodía, tarde, atardecer y anochecer
const SKIES = [
  { sky: ['#69b4ee', '#ffe8bc'], sun: [378, 176, '#fff6cc', '#ffd878'], far: ['#8fa4d0', '#b4c4e4'], mid: ['#6f9a86', '#4f7e5c'], near: ['#2f6a3a', '#24522c'], cloud: ['#ffffff', '#d8e8fa'] },
  { sky: ['#3f9ae8', '#cdefff'], sun: [330, 52, '#ffffff', '#fff2a8'], far: ['#7f9ccc', '#a9c0e6'], mid: ['#68a474', '#447e4a'], near: ['#2c7034', '#1f5426'], cloud: ['#ffffff', '#d2e6fc'] },
  { sky: ['#5590d8', '#ffdca0'], sun: [96, 96, '#fff2c0', '#ffc860'], far: ['#8c8cc0', '#b6acd4'], mid: ['#7e9466', '#56704a'], near: ['#43622e', '#2f4a22'], cloud: ['#fff6e8', '#f0d0c0'] },
  { sky: ['#4b3a86', '#ff9458'], sun: [120, 168, '#ffe8a0', '#ff8a40'], far: ['#7a4a80', '#a86890'], mid: ['#5c4264', '#3e2e4c'], near: ['#2e2038', '#20162a'], cloud: ['#ffc0a0', '#c26a8c'] },
  { sky: ['#161842', '#7a4478'], sun: [392, 70, '#f4f6ff', '#9ab0ff'], far: ['#35305e', '#4c427a'], mid: ['#282a4e', '#1c1e3c'], near: ['#141630', '#0e0f22'], cloud: ['#6a5a90', '#433a68'], night: true }
];

const blobRow = (x, cx, cy, rx, ry, col) => {                   // elipse de píxeles, que se repite en los bordes
  x.fillStyle = col;
  for (let j = -ry; j <= ry; j++) {
    const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / (ry + .5)) ** 2)));
    if (hw <= 0) continue;
    wrapDraw(cx - hw, hw * 2, px => x.fillRect(px, cy + j, hw * 2, 1));
  }
};
const wrect = (x, px, py, w, h, col) => { x.fillStyle = col; wrapDraw(px, w, q => x.fillRect(q, py, w, h)); };

// ---------- Superficie ----------
function mountains(x, rng, base, hMin, hMax, n, col, lite, snow) {
  for (let k = 0; k < n; k++) {
    const cx = Math.round(k * BGW / n + rng() * 90), h = Math.round(hMin + rng() * (hMax - hMin)), w = Math.round(h * (1.1 + rng() * .5));
    for (let i = -w; i <= w; i++) {
      const jag = Math.round(Math.sin(i * .21 + k) * 3 + Math.sin(i * .57 + k * 3) * 1.6);
      const top = base - Math.round(h * (1 - Math.abs(i) / w)) + jag;
      if (top >= VH) continue;
      wrect(x, cx + i, top, 1, VH - top, i < jag ? lite : col);
      if (snow) {
        const cap = base - Math.round(h * .66) + Math.round(Math.sin(i * .45 + k * 2) * 4 + Math.sin(i * .9) * 2);
        if (top < cap) wrect(x, cx + i, top, 1, cap - top, i < jag ? '#ffffff' : '#d6e2f6');
      }
    }
  }
}
function pine(x, cx, base, h, col, lite) {
  wrect(x, cx - 1, base - 5, 3, 7, '#3a2a20');
  for (let j = 0; j < h; j++) {
    const tier = j % Math.max(5, Math.round(h / 3));
    const hw = Math.max(1, Math.round((j / h) * h * .32 + tier * .45));
    wrect(x, cx - hw, base - 4 - h + j, hw * 2 + 1, 1, col);
    wrect(x, cx - hw, base - 4 - h + j, Math.max(1, hw >> 1), 1, lite);
  }
}
function house(x, px, base, w, h, night) {
  wrect(x, px, base - h, w, h, '#e8d4b0'); wrect(x, px + w - 5, base - h, 5, h, '#c4a884');
  for (let j = 0; j < 12; j++) wrect(x, px - 3 + j, base - h - j, w + 6 - j * 2, 1, j % 3 ? '#b0483c' : '#8a3430');
  wrect(x, px + 4, base - h + 5, 6, 6, night ? '#ffd86a' : '#4a6a9a'); wrect(x, px + 6, base - h + 5, 1, 6, '#5a3a28');
  wrect(x, px + w - 13, base - 11, 7, 11, '#6a4028');
  wrect(x, px + w - 9, base - h - 15, 4, 8, '#8a6a58');
}
function headframe(x, px, base) {                                // castillete de la mina
  const wood = '#5a3a2c', lit = '#7c5238';
  for (let j = 0; j < 70; j++) { wrect(x, px - 22 + Math.round(j * .28), base - j, 4, 1, wood); wrect(x, px + 18 - Math.round(j * .28), base - j, 4, 1, lit); }
  for (const j of [18, 40, 60]) wrect(x, px - 17 + Math.round(j * .26), base - j, 34 - Math.round(j * .52), 3, wood);
  wrect(x, px - 8, base - 76, 16, 5, lit); blobRow(x, px, base - 78, 8, 8, wood); blobRow(x, px, base - 78, 5, 5, '#9a7a5c'); blobRow(x, px, base - 78, 2, 2, wood);
  wrect(x, px, base - 76, 1, 76, '#3a2a2a');
}
function buildSurface(bg, far, mid, near, rng, R, variant) {
  const S = SKIES[variant];
  mountains(far, rng, 232, 90, 150, 7, S.far[0], S.far[1], !S.night);
  mountains(far, rng, 250, 46, 90, 11, S.mid[1], S.mid[0], false);
  // colinas con pinos, aldea y castillete
  const hill = periodic(rng, [[2, 12], [5, 8], [11, 4]]);
  const hy = i => Math.round(196 + hill(i));
  for (let i = 0; i < BGW; i += 2) { mid.fillStyle = S.mid[0]; mid.fillRect(i, hy(i), 2, VH - hy(i)); mid.fillStyle = S.far[1]; mid.fillRect(i, hy(i), 2, 1); }
  for (let k = 0; k < 90; k++) { const px = R(0, BGW) | 0; pine(mid, px, hy(px) + 4 + (R(0, 14) | 0), R(16, 30) | 0, S.mid[1], S.mid[0]); }
  for (const px of [118, 150, 184, 610, 640]) house(mid, px, hy(px) + 8, 24, 18, S.night || variant === 3);
  headframe(mid, 430, hy(430) + 8); house(mid, 455, hy(470) + 9, 30, 16, S.night);
  bg.anim.mills = [{ x: 292, y: hy(292) - 36 }, { x: 790, y: hy(790) - 36 }];
  for (const m of bg.anim.mills) {                              // torres de molino (las aspas se animan aparte)
    for (let j = 0; j < 44; j++) { const hw = 6 + Math.round(j / 9); wrect(mid, m.x - hw, m.y + j, hw * 2, 1, j % 8 === 7 ? '#c2a888' : '#e6d2b0'); wrect(mid, m.x + hw - 4, m.y + j, 4, 1, '#b89c7c'); }
    for (let j = 0; j < 9; j++) wrect(mid, m.x - 9 + j, m.y - j, 18 - j * 2, 1, '#a8443a');
    wrect(mid, m.x - 2, m.y + 24, 5, 7, '#6a4028');
  }
  // primer plano: arbustos y árboles
  const g = periodic(rng, [[3, 6], [9, 4], [23, 2]]);
  const gy = i => Math.round(238 + g(i));
  for (let i = 0; i < BGW; i += 2) { near.fillStyle = S.near[0]; near.fillRect(i, gy(i), 2, VH - gy(i)); }
  for (let k = 0; k < 16; k++) {                                // árboles de copa redonda
    const px = Math.round(k * 60 + R(0, 40)), base = gy(px) + 6, h = R(30, 54) | 0;
    wrect(near, px - 2, base - h, 5, h, '#4a3020'); wrect(near, px - 2, base - h, 2, h, '#6a4630');
    for (const [dx, dy, r] of [[0, -h - 6, 17], [-12, -h + 6, 12], [12, -h + 5, 12], [0, -h + 8, 13]]) blobRow(near, px + dx, base + dy, r, r - 2, S.near[1]);
    for (const [dx, dy, r] of [[-3, -h - 10, 11], [-14, -h + 3, 7], [8, -h + 1, 7]]) blobRow(near, px + dx, base + dy, r, r - 3, S.near[0]);
  }
  for (let k = 0; k < 60; k++) { const px = R(0, BGW) | 0; blobRow(near, px, gy(px) + 2, R(6, 14) | 0, R(4, 9) | 0, k % 3 ? S.near[0] : S.near[1]); }
  // (sin vallas en esta capa: al ser de paralaje quedaban flotando sobre el agua y los huecos; las vallas reales van en el suelo)
  for (let k = 0; k < 140; k++) { const px = R(0, BGW) | 0, h = R(2, 7) | 0; wrect(near, px, gy(px) - h + 2, 1, h, S.near[0]); }
  if (!S.night) for (let k = 0; k < 50; k++) { const px = R(0, BGW) | 0; wrect(near, px, gy(px) + (R(2, 20) | 0), 2, 2, pick(['#ffe26a', '#ff8ab4', '#ffffff', '#a8c8ff'])); }
  // nubes en su propia capa
  const [cc, c] = makeCanvas(BGW, 130);
  for (let k = 0; k < 11; k++) {
    const cx = R(0, BGW) | 0, cy = R(22, 100) | 0, s = R(.6, 1.3);
    const lobes = [[0, 0, 26, 9], [-20, 3, 16, 7], [22, 4, 18, 7], [-4, -7, 15, 9], [12, -4, 14, 8]];
    for (const [dx, dy, rx, ry] of lobes) blobRow(c, cx + Math.round(dx * s), cy + Math.round(dy * s) + 2, Math.round(rx * s), Math.round(ry * s), S.cloud[1]);
    for (const [dx, dy, rx, ry] of lobes) blobRow(c, cx + Math.round(dx * s) - 1, cy + Math.round(dy * s) - 1, Math.round(rx * s * .86), Math.round(ry * s * .8), S.cloud[0]);
  }
  bg.anim.clouds = cc;
}
function paintSurfaceSky(x, variant, rng) {
  const S = SKIES[variant], [sx, sy, core, glow] = S.sun;
  const g = x.createRadialGradient(sx, sy, 4, sx, sy, 120);
  g.addColorStop(0, glow); g.addColorStop(1, 'rgba(255,220,160,0)');
  x.globalAlpha = .65; x.fillStyle = g; x.fillRect(0, 0, VW, VH); x.globalAlpha = 1;
  if (S.night) {
    for (let k = 0; k < 110; k++) { x.fillStyle = k % 7 ? 'rgba(235,240,255,.7)' : '#ffffff'; x.fillRect((rng() * VW) | 0, (rng() * 150) | 0, 1, k % 11 ? 1 : 2); }
    blobRow(x, sx, sy, 15, 15, '#e8ecff'); blobRow(x, sx + 6, sy - 3, 12, 12, '#2a2650');          // luna menguante
  } else blobRow(x, sx, sy, 17, 17, core);
}

// ---------- Gruta de setas ----------
function giantShroom(x, cx, base, h, r, cap, lite, stem, gill) {
  for (let j = 0; j < h; j++) {
    const hw = Math.round(r * .16 + Math.pow(j / h, 3) * r * .14 + Math.sin(j * .09 + cx) * 1.5);
    wrect(x, cx - hw, base - h + j, hw * 2, 1, stem); wrect(x, cx - hw, base - h + j, Math.max(1, hw >> 1), 1, lite);
  }
  for (let j = 0; j <= r * .62; j++) {
    const hw = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / (r * .66)) ** 2)));
    wrect(x, cx - hw, base - h - j, hw * 2, 1, cap);
    if (j > r * .3) wrect(x, cx - Math.round(hw * .7), base - h - j, Math.round(hw * .45), 1, lite);
  }
  for (let i = -r + 3; i < r - 2; i += 4) wrect(x, cx + i, base - h + 1, 2, 3 + Math.round(Math.cos(i / r * 1.4) * 3), gill);
  wrect(x, cx - r, base - h, r * 2, 2, lite);
  for (const [dx, dy] of [[-.5, .22], [.1, .42], [.5, .2], [-.15, .12], [.3, .34]]) blobRow(x, cx + Math.round(dx * r), base - h - Math.round(dy * r), Math.max(1, r >> 3), Math.max(1, r >> 4), gill);
}
function buildShroom(bg, far, mid, near, rng, R, th) {
  for (let i = 0; i < 8; i++) glowSpot(far, R(0, BGW), R(80, 220), R(60, 130), pick(['60,220,190', '150,90,255']), .16);
  for (let i = 0; i < 9; i++) giantShroom(far, (i * 112 + R(0, 60)) | 0, 262, R(70, 170) | 0, R(26, 52) | 0, '#232052', '#2e2a66', '#1d1a44', '#27517a');
  caveShape(far, rng, '#171238', '#2a2460', 34, 232, 20);
  bg.anim.glows = [];
  for (let i = 0; i < 12; i++) {
    const cx = (i * 82 + R(0, 50)) | 0, h = R(30, 96) | 0, r = R(12, 30) | 0, base = 258;
    const [cap, lite, rgb] = pick([['#1f8a80', '#5fe8c8', '80,255,210'], ['#6a3a9a', '#c890ff', '190,120,255'], ['#a83a72', '#ff8ac0', '255,110,190']]);
    glowSpot(mid, cx, base - h - r * .3, r * 2.2, rgb, .2);
    giantShroom(mid, cx, base, h, r, cap, lite, '#4a4478', '#d8fff0');
    bg.anim.glows.push({ x: cx, y: base - h - r * .3, r: r * 1.7, rgb, ph: R(0, 6) });
  }
  for (let i = 0; i < 26; i++) {                                // raíces que cuelgan con puntas de luz
    let px = R(0, BGW), len = R(20, 90) | 0;
    for (let j = 0; j < len; j++) { wrect(mid, Math.round(px), j, j < len * .5 ? 2 : 1, 1, '#2c2456'); px += Math.sin(j * .12 + i) * .5; }
    wrect(mid, Math.round(px) - 1, len, 3, 3, i % 2 ? '#7fffd8' : '#d8a8ff');
  }
  caveShape(mid, rng, '#221c48', '#3a3272', 8, 256, 10);
  for (let i = 0; i < 16; i++) giantShroom(near, R(0, BGW) | 0, VH + 4, R(14, 52) | 0, R(9, 20) | 0, '#0e0b24', '#1a1640', '#0c0a20', '#143040');
  for (let i = 0; i < 14; i++) spire(near, R(0, BGW) | 0, 0, R(14, 50) | 0, R(5, 11) | 0, 1, '#0d0a22', '#1b1640');
  bg.anim.falls = [{ x: 210, top: 30 }, { x: 640, top: 46 }];
  for (const f of bg.anim.falls) { wrect(far, f.x - 9, f.top - 8, 22, 9, '#2a2460'); wrect(far, f.x - 9, f.top - 8, 22, 2, '#3c3484'); }
}

// ---------- Hielo ----------
function buildIce(bg, far, mid, near, rng, R) {
  for (let i = 0; i < 9; i++) glowSpot(far, R(0, BGW), R(60, 220), R(60, 120), pick(['150,220,255', '120,255,210', '190,170,255']), .13);
  for (let i = 0; i < 16; i++) { const bx = R(0, BGW); for (let k = 0; k < 3; k++) shard(far, bx + k * 14 - 14, 250, R(50, 150) | 0, R(8, 16) | 0, R(-.14, .14), '#2a5484', '#4a80b4'); }
  caveShape(far, rng, '#143056', '#3a6ea4', 38, 232, 20);
  for (const [fx, w, top] of [[170, 46, 34], [560, 64, 28], [820, 34, 50]]) {          // cascadas congeladas
    for (let i = 0; i < w; i += 3) {
      const h = 200 + Math.round(Math.sin(i * 1.7) * 14) - top;
      wrect(far, fx + i, top + Math.round(Math.abs(Math.sin(i)) * 6), 3, h, i % 9 === 0 ? '#bfe8ff' : i % 6 === 0 ? '#86c0ea' : '#5c98c8');
      wrect(far, fx + i, top + h - 3, 2, 8 + Math.round(Math.abs(Math.cos(i * 2.1)) * 12), '#7ab4e0');
    }
    wrect(far, fx - 6, top - 6, w + 12, 10, '#d8f2ff'); wrect(far, fx - 2, top + 3, w + 4, 3, '#a8d8f8');
  }
  for (let i = 0; i < 26; i++) {                                // carámbanos gigantes
    const bx = R(0, BGW) | 0, len = R(24, 92) | 0, w = R(4, 10) | 0;
    spire(mid, bx, 0, len, w, 1, '#3f72a8', '#9fd4f8');
    wrect(mid, bx - 1, 4, 1, Math.round(len * .5), '#e8faff');
  }
  for (let i = 0; i < 6; i++) {                                 // columnas de hielo
    const cx = (i * 170 + R(0, 90)) | 0;
    for (let j = 0; j < VH; j++) {
      const hw = Math.round(9 + Math.pow(Math.abs(j - 150) / 130, 2) * 14);
      wrect(mid, cx - hw, j, hw * 2, 1, '#2c5c90'); wrect(mid, cx - hw, j, 4, 1, '#5e98cc'); wrect(mid, cx + hw - 3, j, 3, 1, '#1f4470');
    }
  }
  caveShape(mid, rng, '#1c4272', '#8cc4ee', 10, 250, 12);
  for (let i = 0; i < 22; i++) spire(near, R(0, BGW) | 0, 0, R(16, 60) | 0, R(3, 9) | 0, 1, '#0c2142', '#2c5890');
  for (let i = 0; i < 24; i++) { const cx = R(0, BGW) | 0, r = R(14, 34) | 0; blobRow(near, cx, VH + 2, r, (r * .5) | 0, '#0f2a50'); blobRow(near, cx - 3, VH - (r * .45 | 0) + 1, (r * .55) | 0, 3, '#3a6aa4'); }
  bg.anim.aurora = true;
}

// ---------- Ruinas ----------
function column(x, cx, top, w, col, lit, dim, broken) {
  const y0 = broken ? top + 30 : top;
  wrect(x, cx - w / 2, y0, w, VH - y0, col); wrect(x, cx - w / 2, y0, 3, VH - y0, lit); wrect(x, cx + w / 2 - 5, y0, 5, VH - y0, dim);
  for (let k = -w / 2 + 6; k < w / 2 - 7; k += 6) wrect(x, cx + k, y0 + 6, 2, VH - y0, dim);
  for (let j = y0 + 34; j < VH; j += 40) wrect(x, cx - w / 2, j, w, 2, dim);
  if (broken) { for (let i = 0; i < w; i += 4) wrect(x, cx - w / 2 + i, y0 - ((i * 7) % 11), 4, 12, i < 6 ? lit : col); return; }
  wrect(x, cx - w / 2 - 5, y0 - 6, w + 10, 8, col); wrect(x, cx - w / 2 - 5, y0 - 6, w + 10, 2, lit);
  wrect(x, cx - w / 2 - 9, y0 - 14, w + 18, 8, col); wrect(x, cx - w / 2 - 9, y0 - 14, w + 18, 2, lit); wrect(x, cx - w / 2 - 9, y0 - 7, w + 18, 2, dim);
}
function buildRuins(bg, far, mid, near, rng, R) {
  for (let i = 0; i < 6; i++) glowSpot(far, R(0, BGW), R(90, 220), R(70, 140), '255,160,70', .15);
  for (const [cx, n] of [[190, 7], [690, 5]]) {                  // pirámides escalonadas con puerta encendida
    for (let k = 0; k < n; k++) {
      const w = (n - k) * 34 + 26, y = 250 - (k + 1) * 22;
      wrect(far, cx - w / 2, y, w, 23, '#4a321c'); wrect(far, cx - w / 2, y, w, 2, '#6a4a2a'); wrect(far, cx + w / 2 - 9, y + 2, 9, 21, '#38240f');
      for (let i = -w / 2 + 8; i < w / 2 - 12; i += 18) wrect(far, cx + i, y + 9, 9, 6, '#3a2612');
    }
    const top = 250 - n * 22;
    wrect(far, cx - 17, top - 24, 34, 24, '#4a321c'); wrect(far, cx - 20, top - 28, 40, 5, '#6a4a2a');
    glowSpot(far, cx, top - 10, 34, '255,170,60', .55); wrect(far, cx - 6, top - 16, 12, 16, '#ffcf6a'); wrect(far, cx - 4, top - 14, 8, 14, '#fff0b8');
    for (let j = 0; j < n * 22; j += 4) wrect(far, cx - 6, top + j, 12, 2, '#5e4224');
  }
  statue(far, 440, 258);
  caveShape(far, rng, '#33200f', '#5e4020', 32, 240, 14);
  bg.anim.torches = [];
  for (let i = 0; i < 7; i++) {
    const cx = (i * 138 + R(-20, 20)) | 0, broken = i % 3 === 2;
    column(mid, cx, R(46, 96) | 0, 30, '#6e4e2c', '#94703e', '#4a3018', broken);
    if (!broken) bg.anim.torches.push({ x: cx + 1, y: 150 });
    if (i % 2 === 0) for (let a = 0; a <= 1; a += .02) { const ax = cx + 18 + a * 100, ay = 62 - Math.sin(a * Math.PI) * 30; wrect(mid, Math.round(ax), Math.round(ay), 4, 11, a % .1 < .05 ? '#6e4e2c' : '#7c5a34'); }
  }
  for (const t of bg.anim.torches) { wrect(mid, t.x - 3, t.y, 7, 4, '#2a1a0c'); wrect(mid, t.x - 1, t.y + 3, 3, 8, '#3a2614'); }
  for (let i = 0; i < 34; i++) {                                // lianas
    let px = R(0, BGW), len = R(20, 120) | 0;
    for (let j = 0; j < len; j++) { wrect(mid, Math.round(px), j, 1, 1, '#2f4a1c'); if (j % 7 === 3) wrect(mid, Math.round(px) + (j % 14 < 7 ? 1 : -2), j, 2, 2, '#4a7228'); px += Math.sin(j * .08 + i * 2) * .35; }
  }
  caveShape(mid, rng, '#3c2816', '#6a4a28', 12, 252, 8);
  for (let i = 0; i < 9; i++) column(near, (i * 108 + R(0, 50)) | 0, R(180, 224) | 0, 22, '#1c1008', '#33200f', '#120a04', true);
  for (let i = 0; i < 22; i++) spire(near, R(0, BGW) | 0, 0, R(10, 34) | 0, R(5, 11) | 0, 1, '#1a0f08', '#2e1c0e');
}

// ---------- Abismo ----------
function skeleton(x, cx, base) {
  const bone = '#4a3a62', lit = '#6a548a';
  for (let i = 0; i < 180; i += 3) {                            // columna vertebral
    const y = base - 130 + Math.round(Math.sin(i / 60) * 16 + i * .12);
    blobRow(x, cx + i, y, 4, 4, bone); wrect(x, cx + i - 1, y - 7, 3, 4, bone);
  }
  for (let k = 0; k < 7; k++) {                                 // costillas
    const rx = cx + 24 + k * 22, top = base - 126 + k * 3, len = 110 - Math.abs(k - 3) * 9;
    for (let j = 0; j < len; j++) { const px = Math.round(rx - Math.sin(j / len * Math.PI * .9) * 26 + j * .08); wrect(x, px, top + j, j < len * .7 ? 5 : 3, 1, bone); wrect(x, px, top + j, 1, 1, lit); }
  }
  blobRow(x, cx - 30, base - 130, 30, 22, bone); blobRow(x, cx - 52, base - 118, 22, 12, bone);        // cráneo
  blobRow(x, cx - 34, base - 134, 8, 7, '#0a0412'); blobRow(x, cx - 34, base - 134, 3, 3, '#ff3a6a');
  for (let k = 0; k < 7; k++) { for (let j = 0; j < 10 - (k % 3) * 2; j++) wrect(x, cx - 70 + k * 8 + (j >> 2), base - 108 + j, Math.max(1, 4 - (j >> 1)), 1, lit); }
  for (let j = 0; j < 40; j++) wrect(x, cx - 20 + j, base - 150 - Math.round(Math.sin(j / 40 * Math.PI) * 18), Math.max(2, 8 - (j >> 3)), 4, bone);
}
function buildAbyss(bg, far, mid, near, rng, R) {
  for (let i = 0; i < 6; i++) glowSpot(far, R(0, BGW), R(220, 280), R(90, 160), '255,40,90', .18);
  for (let i = 0; i < 9; i++) glowSpot(far, R(0, BGW), R(40, 180), R(50, 100), '110,60,220', .12);
  for (let i = 0; i < 9; i++) {                                 // islas de roca flotantes
    const cx = (i * 110 + R(0, 60)) | 0, cy = R(50, 190) | 0, w = R(20, 56) | 0;
    for (let j = 0; j < w * .7; j++) { const hw = Math.round(w / 2 * (1 - (j / (w * .7)) ** .7)); wrect(far, cx - hw, cy + j, hw * 2, 1, '#1e1036'); }
    wrect(far, cx - w / 2, cy - 2, w, 3, '#3a2060'); if (i % 2) { wrect(far, cx - 2, cy - 14, 3, 12, '#2a1848'); wrect(far, cx - 7, cy - 12, 13, 3, '#2a1848'); }
  }
  skeleton(far, 300, 262); skeleton(far, 800, 290);
  caveShape(far, rng, '#10071c', '#32144a', 24, 246, 20);
  for (let i = 0; i < 12; i++) {                                // cadenas
    const cx = R(0, BGW) | 0, len = R(50, 190) | 0;
    for (let j = 0; j < len; j += 8) { wrect(mid, cx - 2, j, 5, 6, '#2e2044'); wrect(mid, cx, j + 2, 1, 2, '#05020a'); wrect(mid, cx - 1, j + 6, 3, 4, '#402c5e'); }
    wrect(mid, cx - 7, len, 15, 4, '#402c5e'); wrect(mid, cx - 7, len + 4, 3, 7, '#402c5e'); wrect(mid, cx + 5, len + 4, 3, 7, '#402c5e');
  }
  for (let i = 0; i < 24; i++) spire(mid, R(0, BGW) | 0, VH, R(40, 110) | 0, R(7, 16) | 0, -1, '#1b0c2c', '#3a1a52');
  for (let i = 0; i < 14; i++) spire(mid, R(0, BGW) | 0, 0, R(30, 90) | 0, R(6, 14) | 0, 1, '#1b0c2c', '#3a1a52');
  for (let i = 0; i < 18; i++) spire(near, R(0, BGW) | 0, VH, R(18, 60) | 0, R(5, 12) | 0, -1, '#080410', '#190c28');
  for (let i = 0; i < 18; i++) spire(near, R(0, BGW) | 0, 0, R(12, 48) | 0, R(4, 10) | 0, 1, '#080410', '#190c28');
  for (let i = 0; i < 10; i++) { const cx = R(0, BGW) | 0; wrect(near, cx, 260, 22, 3, '#3a2a48'); wrect(near, cx - 2, 258, 5, 7, '#3a2a48'); wrect(near, cx + 19, 258, 5, 7, '#3a2a48'); }
  bg.anim.eyes = Array.from({ length: 9 }, (_, i) => ({ x: (i * 107 + R(0, 60)) | 0, y: R(40, 190) | 0, ph: R(0, 9), s: R(1, 2.4) }));
}

// ---------- Mina, cristal y magma ----------
function buildMine(bg, far, mid, near, rng, R) {
  for (let i = 0; i < 5; i++) glowSpot(far, R(0, BGW), R(90, 180), R(70, 130), '255,150,80', .14);
  for (let i = 0; i < 9; i++) {                                 // galerías lejanas apuntaladas
    const bx = (i * 108 + R(0, 40)) | 0, top = R(80, 150) | 0;
    wrect(far, bx, top, 44, 210 - top, '#241028');
    wrect(far, bx - 3, top, 4, 210 - top, '#4a2a44'); wrect(far, bx + 43, top, 4, 210 - top, '#3a2036'); wrect(far, bx - 6, top - 5, 56, 6, '#52304a');
    glowSpot(far, bx + 22, top + 30, 30, '255,170,80', .22); wrect(far, bx + 21, top + 8, 2, 4, '#ffd27a');
  }
  caveShape(far, rng, '#341c3c', '#4c2a46', 40, 218, 22);
  for (let i = 0; i < 60; i++) wrect(far, R(0, BGW) | 0, R(60, 205) | 0, R(10, 40) | 0, 1, 'rgba(255,190,140,.07)');
  for (let k = 0; k < 6; k++) {                                 // entibado con faroles
    const bx = Math.round(k * 160 + R(0, 50)), top = Math.round(R(40, 80));
    const beam = (px, py, w, h) => { wrect(mid, px, py, w, h, '#4a2a2a'); wrect(mid, px, py, w > h ? w : 2, w > h ? 2 : h, '#73483e'); };
    beam(bx, top, 9, VH - top); beam(bx + 70, top + 4, 9, VH - top); beam(bx - 8, top - 7, 95, 9);
    for (let j = 0; j < 22; j++) { beam(bx + 9 + j, top + 26 - j, 3, 3); beam(bx + 67 - j, top + 30 - j, 3, 3); }
    for (const ox of [2, 72]) { wrect(mid, bx + ox + 1, top + 12, 2, 2, '#b9b0c0'); wrect(mid, bx + ox + 1, top + 90, 2, 2, '#b9b0c0'); }
    glowSpot(mid, bx + 40, top + 17, 40, '255,190,90', .48);
    wrect(mid, bx + 39, top + 2, 1, 9, '#1c0f18'); wrect(mid, bx + 35, top + 11, 9, 11, '#1c0f18'); wrect(mid, bx + 37, top + 13, 5, 7, '#ffcf6a'); wrect(mid, bx + 38, top + 14, 2, 3, '#fff6c8');
  }
  for (let px = 0; px < BGW; px += 4) wrect(mid, px, 182, 4, 4, '#4c2c30');
  wrect(mid, 0, 181, BGW, 1, '#8a5c62');
  for (let px = 12; px < BGW; px += 48) { wrect(mid, px, 186, 4, 80, '#432628'); for (let k = 0; k < 40; k += 2) wrect(mid, px + 4 + k, 188 + k, 2, 2, '#3b2126'); }
  for (let k = 0; k < 9; k++) {                                 // cuerdas con gancho y cubo
    const hx = Math.round(R(0, BGW)), len = Math.round(R(30, 100));
    for (let j = 0; j < len; j += 2) wrect(mid, hx, j, 1, 2, j % 4 ? '#5a3a40' : '#3e2632');
    if (k % 3) { wrect(mid, hx - 2, len, 5, 1, '#6a5062'); wrect(mid, hx + 2, len + 1, 1, 4, '#6a5062'); wrect(mid, hx - 1, len + 4, 3, 1, '#6a5062'); }
    else { wrect(mid, hx - 6, len, 13, 2, '#7a5660'); wrect(mid, hx - 5, len + 2, 11, 9, '#54363e'); wrect(mid, hx - 5, len + 5, 11, 1, '#7a5660'); }
  }
  for (let k = 0; k < 7; k++) {                                 // telarañas
    const wx = Math.round(R(0, BGW)), wy = Math.round(R(20, 90));
    mid.strokeStyle = 'rgba(230,220,255,.14)'; mid.lineWidth = 1; mid.beginPath();
    for (let a = 0; a <= 4; a++) { mid.moveTo(wx, wy); mid.lineTo(wx + Math.cos(a * .39) * 30, wy + Math.sin(a * .39) * 30); }
    for (let r = 8; r <= 28; r += 7) for (let a = 0; a < 4; a++) { mid.moveTo(wx + Math.cos(a * .39) * r, wy + Math.sin(a * .39) * r); mid.lineTo(wx + Math.cos((a + 1) * .39) * r, wy + Math.sin((a + 1) * .39) * r); }
    mid.stroke();
  }
  for (let i = 0; i < 30; i++) { const gx = R(0, BGW) | 0, gy = R(30, 165) | 0; wrect(mid, gx, gy, 2, 2, pick(['#d8a838', '#c86a58', '#48b898'])); wrect(mid, gx + 1, gy - 1, 1, 1, '#fff0c0'); }
  caveShape(mid, rng, '#472642', '#62364e', 16, 250, 14);
  for (let i = 0; i < 16; i++) spire(near, R(0, BGW) | 0, VH, R(22, 70) | 0, R(6, 13) | 0, -1, '#241020', '#40203a');
  for (let i = 0; i < 18; i++) spire(near, R(0, BGW) | 0, 0, R(16, 54) | 0, R(5, 11) | 0, 1, '#241020', '#40203a');
  bg.anim.carts = true;
}
function buildCrystal(bg, far, mid, near, rng, R) {
  for (let i = 0; i < 9; i++) glowSpot(far, R(0, BGW), R(70, 200), R(50, 110), pick(['80,220,255', '190,90,255', '80,255,200']), .15);
  for (let i = 0; i < 14; i++) { const bx = R(0, BGW); for (let k = 0; k < 3; k++) shard(far, bx + k * 12 - 12, 225, R(40, 110) | 0, R(5, 11) | 0, R(-.3, .3), '#1d2a66', '#2b3e8a'); }
  for (const [bx, h, w, lean, c, l] of [[120, 196, 21, .16, '#233c86', '#4a7ed0'], [148, 120, 13, .34, '#1e3076', '#3457a8'], [96, 100, 11, -.22, '#1e3076', '#3457a8'],
    [520, 176, 19, -.18, '#3a2a80', '#7a5cd0'], [492, 108, 12, -.36, '#2e2270', '#53409c'], [548, 92, 10, .26, '#2e2270', '#53409c'], [820, 156, 17, .1, '#1f4a7a', '#3c98c4']]) {
    glowSpot(far, bx + lean * h * .5, 228 - h * .55, 70, '90,170,255', .18);
    shard(far, bx, 232, h, w, lean, c, l);
  }
  caveShape(far, rng, '#111a44', '#242f74', 36, 220, 20);
  wrect(far, 0, 224, BGW, VH - 224, '#0c1648');                  // lago subterráneo
  for (let i = 0; i < 300; i++) wrect(far, R(0, BGW) | 0, (R(225, 266) | 0), R(3, 16) | 0, 1, pick(['#1d3274', '#2a4a92', '#4a7ac8']));
  wrect(far, 0, 224, BGW, 1, '#7fb6ee');
  for (let i = 0; i < 10; i++) {
    const bx = R(0, BGW), by = VH - R(8, 30), pink = rng() < .45;
    glowSpot(mid, bx, by - 24, 50, pink ? '255,90,210' : '70,225,255', .24);
    for (let k = 0; k < 4; k++) shard(mid, bx + k * 9 - 14, by + 4, R(18, 62) | 0, R(3, 7) | 0, (k - 1.5) * .22, pink ? '#6a2a78' : '#1f5f86', pink ? '#b055ba' : '#38a0c4');
  }
  for (let i = 0; i < 7; i++) spire(mid, R(0, BGW) | 0, 0, R(50, 130) | 0, R(8, 16) | 0, 1, '#1c2356', '#2c3676');
  for (let i = 0; i < 8; i++) {                                 // racimos colgando del techo
    const bx = 50 + i * 120 + R(-30, 30), pal = pick([['#1f6c92', '#6fe0fa', '70,225,255'], ['#7a2c86', '#e078e0', '220,110,255'], ['#1f8a7a', '#76f0d0', '90,255,200']]);
    glowSpot(mid, bx, 34, 46, pal[2], .22);
    for (let k = 0; k < 4; k++) shard(mid, bx + k * 8 - 12, 4, R(20, 56) | 0, R(3, 6) | 0, (k - 1.5) * .26, pal[0], pal[1], -1);
  }
  caveShape(mid, rng, '#1c2356', '#333f86', 12, 250, 14);
  for (let i = 0; i < 24; i++) spire(near, R(0, BGW) | 0, 0, R(14, 56) | 0, R(3, 9) | 0, 1, '#0b0e2a', '#1c2456');
  for (let i = 0; i < 16; i++) spire(near, R(0, BGW) | 0, VH, R(16, 46) | 0, R(5, 12) | 0, -1, '#0b0e2a', '#1c2456');
}
function buildMagma(bg, far, mid, near, rng, R) {
  for (let i = 0; i < 9; i++) glowSpot(far, R(0, BGW), R(170, 260), R(70, 150), '255,90,20', .25);
  caveShape(far, rng, '#2a0b0c', '#56190f', 40, 222, 26);
  for (let i = 0; i < 70; i++) {                                 // grietas al rojo
    let px = R(0, BGW), py = R(0, 1) < .5 ? R(0, 36) : R(224, 270);
    for (let k = 0; k < 14; k++) { wrect(far, px | 0, py | 0, 2, 1, k % 3 ? '#c23a12' : '#ff7a22'); px += R(-2, 3); py += R(.2, 1.8); }
  }
  for (const [cx, base] of [[250, 236], [640, 250]]) statue(far, cx, base);
  for (let i = 0; i < 60; i++) {
    const bx = Math.round(R(0, BGW)), h = Math.round(R(20, 90) * (rng() < .15 ? 1.4 : 1));
    wrect(mid, bx, VH - h, 13, h, '#35100f'); wrect(mid, bx, VH - h, 13, 3, '#62231a'); wrect(mid, bx, VH - h, 3, h, '#58201a'); wrect(mid, bx + 9, VH - h + 3, 4, h, '#220a0b');
  }
  for (let i = 0; i < 9; i++) spire(mid, R(0, BGW) | 0, 0, R(30, 100) | 0, R(9, 18) | 0, 1, '#3d1210', '#62221a');
  for (let i = 0; i < 18; i++) spire(near, R(0, BGW) | 0, 0, R(14, 52) | 0, R(5, 12) | 0, 1, '#17060a', '#2e0e12');
  for (let i = 0; i < 16; i++) spire(near, R(0, BGW) | 0, VH, R(16, 50) | 0, R(6, 14) | 0, -1, '#17060a', '#2e0e12');
  bg.anim.lavaLake = true;
}

function buildBackground(name, variant = 0) {
  const th = THEMES[name], rng = mulberry(name.length * 4211 + 17 + name.charCodeAt(0));
  const v = name === 'surface' ? variant % SKIES.length : 0;
  const [sky, sx] = makeCanvas(VW, VH);
  const cols = name === 'surface' ? SKIES[v].sky : BG_SKY[name];
  const g = sx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
  sx.fillStyle = g; sx.fillRect(0, 0, VW, VH);
  const layer = f => { const [c, x] = makeCanvas(BGW, VH); return { c, x, f }; };
  const far = layer(.1), mid = layer(.26), near = layer(.5);
  const R = (a, b) => a + rng() * (b - a);
  const bg = { name, variant: v, sky, layers: [far, mid, near], anim: {} };
  if (name === 'surface') { paintSurfaceSky(sx, v, rng); buildSurface(bg, far.x, mid.x, near.x, rng, R, v); }
  else ({ mine: buildMine, crystal: buildCrystal, magma: buildMagma, shroom: buildShroom, ice: buildIce, ruins: buildRuins, abyss: buildAbyss })[name](bg, far.x, mid.x, near.x, rng, R, th);
  return bg;
}

// ---------- Animaciones del fondo ----------
const RAY_COL = { mine: '255,205,140', shroom: '130,255,210', ice: '200,236,255', ruins: '255,214,140', abyss: '190,130,255', magma: '255,120,60' };
function drawRays(ctx, rgb, camX, time) {
  const WD = ctx.canvas.width, mod = (v, m) => ((v % m) + m) % m;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const x = mod(i * 230 + 110 - camX * .18, WD + 300) - 150, w = 16 + (i % 3) * 13, a = .075 + Math.sin(time * .6 + i * 2.1) * .028;
    const g = ctx.createLinearGradient(0, 0, 0, 230);
    g.addColorStop(0, `rgba(${rgb},${a * 1.8})`); g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + w, -10); ctx.lineTo(x + w - 58, 250); ctx.lineTo(x - 96, 250); ctx.fill();
    ctx.fillStyle = `rgba(${rgb},${a * 3.4})`; ctx.fillRect(Math.round(x - 1), 0, w + 2, 3);
  }
  ctx.restore();
}
const glowDots = new Map();
function glowDot(rgb) {
  let c = glowDots.get(rgb);
  if (c) return c;
  const [cv, x] = makeCanvas(64, 64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${rgb},.9)`); g.addColorStop(.5, `rgba(${rgb},.3)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  glowDots.set(rgb, cv);
  return cv;
}
function scrollX(x, scroll, margin = 60) {                       // posición en pantalla de algo pintado en una capa
  const sx = ((x - scroll) % BGW + BGW) % BGW;
  return sx > BGW - margin ? sx - BGW : sx;
}
function drawBackAnim(ctx, bg, i, camX, time, offY) {
  const a = bg.anim, scroll = camX * bg.layers[i].f, WD = ctx.canvas.width;
  if (bg.name === 'surface' && i === 1) {                       // aspas de los molinos
    for (const m of a.mills) {
      const sx = Math.round(scrollX(m.x, scroll)), sy = m.y + offY + 4;
      if (sx > WD + 60) continue;
      for (let k = 0; k < 4; k++) {
        const an = time * .9 + k * Math.PI / 2, c = Math.cos(an), s = Math.sin(an);
        for (let r = 3; r < 34; r++) {
          ctx.fillStyle = '#6a4430'; ctx.fillRect(Math.round(sx + c * r), Math.round(sy + s * r), 2, 2);
          if (r > 9) { ctx.fillStyle = r % 6 < 3 ? '#f4ead6' : '#d8c8a8'; for (let w = 1; w < 7; w++) ctx.fillRect(Math.round(sx + c * r - s * w), Math.round(sy + s * r + c * w), 2, 2); }
        }
      }
      ctx.fillStyle = '#4a2e20'; ctx.fillRect(sx - 3, sy - 3, 6, 6);
    }
  }
  if (a.glows && i === 1) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const s of a.glows) {
      const sx = scrollX(s.x, scroll, s.r);
      if (sx > WD + s.r) continue;
      ctx.globalAlpha = .1 + Math.max(0, Math.sin(time * 1.4 + s.ph)) * .16;
      ctx.drawImage(glowDot(s.rgb), sx - s.r, s.y + offY - s.r, s.r * 2, s.r * 2);
    }
    ctx.restore();
  }
  if (a.falls && i === 0) for (const f of a.falls) {             // cascadas de agua luminosa
    const sx = Math.round(scrollX(f.x, scroll));
    if (sx > WD + 20) continue;
    ctx.fillStyle = 'rgba(90,230,210,.28)'; ctx.fillRect(sx - 5, f.top + offY, 13, 250);
    for (let k = 0; k < 40; k++) { const y = (time * (90 + (k % 5) * 14) + k * 37) % 230; ctx.fillStyle = k % 3 ? 'rgba(150,255,230,.55)' : 'rgba(230,255,250,.8)'; ctx.fillRect(sx - 4 + (k * 7) % 11, f.top + offY + y, 1, 4 + (k % 3) * 2); }
    for (let k = 0; k < 6; k++) { ctx.fillStyle = 'rgba(200,255,240,.3)'; ctx.fillRect(sx - 12 + k * 5 + Math.round(Math.sin(time * 6 + k)), 244 + offY + (k % 2), 4, 3); }
  }
  if (a.torches && i === 1) for (const t of a.torches) {
    const sx = Math.round(scrollX(t.x, scroll));
    if (sx > WD + 40) continue;
    const fl = Math.sin(time * 13 + t.x) * 1.4;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .34 + fl * .03; ctx.drawImage(glowDot('255,150,50'), sx - 34, t.y + offY - 38, 68, 68); ctx.restore();
    ctx.fillStyle = '#ff6a1f'; ctx.fillRect(sx - 3, t.y + offY - 7 + Math.round(fl * .5), 7, 7);
    ctx.fillStyle = '#ffb02e'; ctx.fillRect(sx - 2, t.y + offY - 9 + Math.round(fl), 5, 7);
    ctx.fillStyle = '#fff29a'; ctx.fillRect(sx - 1, t.y + offY - 5, 3, 4);
  }
  if (a.eyes && i === 0) for (const e of a.eyes) {               // ojos que acechan en la oscuridad
    const sx = Math.round(scrollX(e.x, scroll)), k = (time * .35 + e.ph) % 3;
    if (sx > WD + 20 || k > 1.6 || (k > .8 && k < .9)) continue;
    const s = Math.round(e.s);
    ctx.fillStyle = 'rgba(255,40,80,.22)'; ctx.fillRect(sx - 3, e.y + offY - 2, 8 + s * 5, s + 5);
    ctx.fillStyle = '#ff4a6a'; ctx.fillRect(sx, e.y + offY, s + 1, s); ctx.fillRect(sx + s * 4, e.y + offY, s + 1, s);
  }
  if (a.carts && i === 1) {                                      // vagonetas lejanas
    const sx = ((time * 46 - scroll) % (WD + 500) + WD + 500) % (WD + 500) - 120, y = 171 + offY;
    ctx.fillStyle = '#160a16'; ctx.fillRect(sx, y, 22, 8); ctx.fillRect(sx + 3, y + 8, 4, 3); ctx.fillRect(sx + 15, y + 8, 4, 3);
    ctx.fillStyle = '#5a3442'; ctx.fillRect(sx, y, 22, 2); ctx.fillStyle = '#d8a838'; ctx.fillRect(sx + 4, y - 2, 4, 2); ctx.fillRect(sx + 11, y - 3, 5, 3);
  }
}
function drawBackground(ctx, bg, camX, time, offY = 0) {
  const H = ctx.canvas.height, WD = ctx.canvas.width;
  ctx.drawImage(bg.sky, 0, 0);
  if (bg.anim.clouds) {
    const off = -Math.round((camX * .05 + time * 5) % BGW);
    ctx.drawImage(bg.anim.clouds, off, 0); ctx.drawImage(bg.anim.clouds, off + BGW, 0);
    for (let k = 0; k < 5; k++) {                                // pájaros
      const x = Math.round(((time * (16 + k * 2) + k * 61 - camX * .08) % (WD + 80) + WD + 80) % (WD + 80)) - 40, y = 44 + (k * 23) % 50 + Math.round(Math.sin(time * 2 + k) * 4), up = Math.sin(time * 9 + k * 2) > 0 ? -2 : 1;
      ctx.fillStyle = SKIES[bg.variant].night ? '#c8c0e8' : '#3a3a5c'; ctx.fillRect(x, y, 2, 1); ctx.fillRect(x - 3, y + up, 3, 1); ctx.fillRect(x + 2, y + up, 3, 1);
    }
  }
  if (bg.anim.aurora) {                                          // aurora boreal entre las grietas
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let x = 0; x < WD; x += 4) {
      const w = x + camX * .03, y = 34 + Math.sin(w * .017 + time * .5) * 14 + Math.sin(w * .041 - time * .8) * 7, h = 34 + Math.sin(w * .029 + time) * 16;
      ctx.fillStyle = `rgba(90,255,190,${.07 + Math.sin(w * .011 + time * .7) * .045})`; ctx.fillRect(x, y, 4, h);
      ctx.fillStyle = 'rgba(170,110,255,.06)'; ctx.fillRect(x, y - 16, 4, 20);
    }
    ctx.restore();
  }
  bg.layers.forEach((l, i) => {
    const off = -Math.round((camX * l.f) % BGW);
    ctx.drawImage(l.c, off, offY);
    if (off + BGW < WD) ctx.drawImage(l.c, off + BGW, offY);
    drawBackAnim(ctx, bg, i, camX, time, offY);
    if (bg.name === 'magma' && i === 0) drawLavaFalls(ctx, camX * l.f, time, offY);
    if (bg.name === 'crystal' && i === 1) drawCrystalLight(ctx, camX, time);
    if (i === 1 && RAY_COL[bg.name]) drawRays(ctx, RAY_COL[bg.name], camX, time);
  });
  if (bg.anim.lavaLake) {
    const g = ctx.createLinearGradient(0, H - 90, 0, H);
    g.addColorStop(0, 'rgba(255,90,20,0)'); g.addColorStop(1, `rgba(255,100,20,${.34 + Math.sin(time * 2) * .05})`);
    ctx.fillStyle = g; ctx.fillRect(0, H - 90, WD, 90);
  }
}
// ============ TRAMOS: piezas dibujadas a mano con las que se montan los niveles ============
// Filas 0 (techo) a 16 (fondo). El suelo normal tiene su superficie en la fila 13: lo que "pisa" va en la 12.
// Cada tramo empieza y acaba en suelo a esa altura, así que cualquier orden se puede recorrer.
// Bloques:  # roca  = madera  - viaducto con vía  % agrietado  I hielo  B veta  T caja TNT  X roca frágil (dinamita)
//           G arena (pala)  M seta  < > cintas  ~ lava  & agua  ^ v w pinchos (siempre fuera)
// Objetos:  o moneda  i lingote  f diamante  H cofre  g gema  r rubí  * ídolo  1234 letras M I N A
//           h corazón  l vida (casco)  s escudo  j botas  m imán  d cartuchos  U reloj  p pala  n pluma
// Bichos:   S babosa  A murciélago  K escarabajo  W araña  a rata  e espectro
// Trampas:  ! estalactita  O bola  Z z sierra  F llamarada  R roca rodante (delante)  Y roca rodante (por detrás)  L bola de lava  Q prensa  D lanzadardos
// Vagoneta: x escombros  _ viga  : murciélago de frente
// Varios:   P inicio  E salida  C farol  N cartel  t antorcha  c cristal  b barril  k caja  u seta de luz  y entibado  q carreta
const GY = 13;

class LevelBuilder {
  constructor(seed, theme, d) {
    this.g = []; this.w = 0; this.off = 0; this.signs = []; this.marks = {}; this.movers = []; this.tracks = []; this.shafts = []; this.starts = [];
    this.spots = { secret: [], letter: [], power: [], hard: [] };
    this.rng = mulberry(seed); this.theme = theme; this.surface = theme === 'surface'; this.d = d + (this.surface ? .32 : 0); this.cartLevel = false;
    this.liquid = { surface: '&', mine: '^', shroom: '&', crystal: '&', ice: '&', ruins: '^', magma: '~', abyss: '~' }[theme];
  }
  seg(w, roof, fn) {
    this.off = this.w; this.starts.push(this.off);
    for (let i = 0; i < w; i++) this.g.push(Array(ROWS).fill('.'));
    this.w += w;
    if (roof) for (let x = 0; x < w; x++) {
      const d = roof + (this.rng() < .3 ? 1 : 0) - (roof > 1 && this.rng() < .2 ? 1 : 0);
      this.fill(x, 0, 1, d, '#');
    }
    fn(this);
  }
  set(x, y, ch) { const c = this.g[this.off + x]; if (c && y >= 0 && y < ROWS) c[y] = ch; }
  fill(x, y, w, h, ch) { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) this.set(x + i, y + j, ch); }
  ground(x, w, top = GY) { this.fill(x, top, w, ROWS - top, '#'); }
  pit(x, w) { if (this.liquid === '^') this.fill(x, 16, w, 1, '^'); else this.fill(x, 15, w, ROWS - 15, this.liquid); }
  trestle(x, w) { this.fill(x, GY, w, 1, '-'); }
  track(x, w, y = GY) { this.tracks.push({ x0: this.off + x, x1: this.off + x + w, y }); }
  plat(x, y, w) { this.fill(x, y, w, 1, '='); }
  put(ch, ...pts) { for (let i = 0; i < pts.length; i += 2) this.set(pts[i], pts[i + 1], ch); }
  sign(x, y, text) { this.set(x, y, 'N'); this.signs.push({ x: this.off + x, y, text }); }
  mover(x, y, w, toX, toY, period, phase = 0) { this.movers.push({ x: this.off + x, y, w, tx: this.off + toX, ty: toY, period, phase }); }
  mark(name, x) { this.marks[name] = this.off + x; }
  line(x, y, n, ch = 'o') { for (let i = 0; i < n; i++) this.set(x + i, y, ch); }
  arc(x, y, n, ch = 'o') { for (let i = 0; i < n; i++) this.set(x + i, y - Math.round(Math.sin((i + .5) / n * Math.PI) * 1.8), ch); }
  secret(x, y) { this.spots.secret.push([this.off + x, y]); }
  hard(x, y) { this.spots.hard.push([this.off + x, y]); }              // ídolos que exigen precisión, ayuda o ingenio
  letter(x, y) { this.spots.letter.push([this.off + x, y]); }
  power(x, y) { this.spots.power.push([this.off + x, y]); }
  chance(p) { return this.rng() < p; }
  int(a, b) { return a + Math.floor(this.rng() * (b - a + 1)); }
  pick(arr) { return arr[Math.floor(this.rng() * arr.length)]; }
}

const CHUNKS = {
  // ---------- Comienzo, control y meta ----------
  inicio: { w: 22, fn(L) {
    L.ground(0, 22);
    L.put('P', 3, 12); L.put('t', 6, 10, 19, 10); L.put('b', 1, 12); L.put('k', 9, 12); L.put('y', 16, 12);
    L.arc(11, 11, 6); L.letter(13, 8); L.power(19, 11);
  } },
  farol: { w: 14, fn(L) {
    L.ground(0, 14);
    L.put('C', 7, 12); L.put('t', 11, 10); L.put('y', 2, 12);
    if (L.chance(.75 - L.d * .35)) L.put('h', 10, 11);
    L.arc(3, 10, 5); L.power(12, 11);
  } },
  despertar: { w: 18, fn(L) {
    L.ground(0, 18); L.put('h', 4, 11); L.put('s', 7, 11); L.put('t', 2, 10, 15, 10);
    L.sign(9, 12, 'Algo enorme ha despertado... ¡CORRE!');
    L.mark('beast', 10);
  } },
  meta: { w: 26, fn(L) {
    L.ground(0, 26);
    L.arc(4, 10, 7); L.put('t', 12, 10);
    L.put('E', 17, 12);
    const top = L.surface ? 6 : 3;
    L.fill(21, top, 5, GY - top, '#');                     // pared de roca tras la puerta
    L.letter(9, 8);
  } },

  // ---------- A pie ----------
  huecos: { w: 30, fn(L) {                                  // tres fosos cada vez más anchos
    L.ground(0, 5);
    let x = 5;
    for (let k = 0; k < 3; k++) {
      const gap = 2 + Math.floor(L.rng() * (1 + L.d * 1.7));
      L.pit(x, gap); L.arc(x - 1, 10, gap + 2);
      x += gap;
      const len = k < 2 ? 4 : 30 - x;
      L.ground(x, len);
      if (k === 1) L.letter(x + 1, 8);
      x += len;
    }
    L.secret(14, 9); L.power(2, 10);
    if (L.d > .55) L.put('A', 15, 6);
    if (L.d > .3) L.put('S', 27, 12);
  } },
  puente: { w: 30, fn(L) {                                  // puente podrido
    L.ground(0, 5); L.ground(25, 5); L.pit(5, 20);
    const s = L.d < .35 ? [[6, 3], [11, 3], [16, 3], [21, 3]] : L.d < .7 ? [[7, 3], [12, 2], [17, 2], [22, 2]] : [[7, 2], [12, 2], [17, 2], [22, 1]];
    for (const [x, w] of s) L.fill(x, GY, w, 1, '%');
    L.fill(13, 15, 4, 2, '#'); L.put('M', 13, 14); L.secret(16, 14);
    L.arc(7, 10, 4); L.arc(17, 10, 4); L.letter(14, 9); L.power(27, 10);
    if (!L.surface && L.d > .5) { L.fill(20, 0, 1, 3, '#'); L.put('!', 20, 3); }
  } },
  pinchos: { w: 30, fn(L) {
    L.ground(0, 30);
    const n = 2 + (L.d > .4 ? 1 : 0) + (L.d > .75 ? 1 : 0);
    let x = 4;
    for (let k = 0; k < n; k++) {
      const len = 2 + (L.rng() < L.d * .8 ? 1 : 0);
      L.fill(x, 12, len, 1, '^'); L.arc(x - 1, 11, len + 2);
      x += len + (n > 3 ? 3 : 4);
    }
    if (L.d > .3) L.put('A', 16, 6);
    if (L.d > .65) L.put('A', 8, 6);
    L.letter(28, 10); L.power(2, 10);
  } },
  babosas: { w: 30, fn(L) {
    L.ground(0, 30);
    L.fill(10, 11, 3, 2, '#'); L.fill(19, 10, 3, 3, '#');
    L.put('S', 6, 12, 16, 12); if (L.d > .35) L.put('S', 26, 12);
    if (L.d > .6) L.put('a', 15, 12);
    L.plat(13, 8, 4); L.line(13, 7, 4);
    L.letter(20, 7); L.power(11, 9);
  } },
  vetas: { w: 24, fn(L) {
    L.ground(0, 24);
    L.fill(7, 9, 4, 1, 'B'); L.fill(15, 9, 3, 1, 'B'); L.plat(3, 11, 2);
    L.put('g', 8, 7, 9, 7); L.line(15, 7, 3);
    L.secret(16, 6); L.put('K', 20, 12); L.letter(12, 9); L.power(1, 10);
  } },
  escarabajo: { w: 28, fn(L) {
    L.ground(0, 28);
    L.put('K', 9, 12); L.put('d', 7, 12); if (L.d > .4) L.put('K', 23, 12);
    L.fill(13, 14, 7, 2, '.'); L.fill(16, GY, 2, 1, 'X');
    L.put('g', 18, 15, 19, 15); L.secret(13, 15);
    L.sign(5, 12, '¡Caparazón duro! Salta y pulsa ABAJO para aplastarlo');
    L.arc(19, 10, 5); L.letter(21, 8); L.power(26, 10);
  } },
  setas: { w: 32, fn(L) {                                   // setas saltarinas sobre el foso
    L.ground(0, 6); L.ground(24, 8); L.pit(6, 18);
    const mw = L.d > .6 ? 2 : 3;
    for (const x of [9, 16]) { L.fill(x, 15, mw, 2, '#'); L.fill(x, 14, mw, 1, 'M'); }
    L.put('o', 10, 8, 11, 7, 17, 7, 18, 6);
    L.fill(20, 9, 3, 1, '#'); L.letter(21, 7);
    L.secret(13, 5); L.power(28, 10);
    if (L.d > .5) L.put('A', 13, 8);
  } },
  pilares: { w: 32, fn(L) {                                 // columnas sobre el vacío
    L.ground(0, 4); L.ground(28, 4); L.pit(4, 24);
    const hs = L.d < .3 ? [13, 12, 13, 12, 13] : [12, 11, 12, 10, 12];
    [6, 10, 15, 19, 24].forEach((x, k) => { L.fill(x, hs[k], 2, ROWS - hs[k], '#'); L.put('o', x, hs[k] - 3, x + 1, hs[k] - 3); });
    if (L.d > .5) L.put('A', 13, 5);
    if (L.d > .8) L.put('A', 22, 5);
    L.secret(11, 7); L.letter(17, 7); L.power(30, 10);
  } },
  torre: { w: 26, roof: 1, fn(L) {                          // plataformas hacia un ídolo
    L.ground(0, 26);
    L.plat(6, 11, 3); L.plat(11, 8, 3); L.plat(6, 5, 3); L.plat(13, 4, 4);
    L.secret(15, 3); L.put('o', 7, 10, 12, 7, 7, 4);
    L.put('S', 17, 12); if (L.d > .4) L.put('A', 19, 8);
    L.letter(12, 6); L.power(22, 11);
  } },
  escalera: { w: 30, fn(L) {
    L.ground(0, 6);
    L.fill(6, 12, 3, 5, '#'); L.fill(9, 11, 3, 6, '#'); L.fill(12, 10, 3, 7, '#');
    L.pit(15, 3);
    L.fill(18, 10, 3, 7, '#'); L.fill(21, 11, 3, 6, '#'); L.ground(24, 6);
    L.arc(14, 8, 5); L.put('S', 10, 10);
    if (L.d > .5) L.put('A', 16, 5);
    L.secret(16, 6); L.letter(7, 9); L.power(22, 9);
  } },
  cueva: { w: 28, fn(L) {                                   // fosos y murciélagos
    L.ground(0, 8); L.pit(8, 2); L.ground(10, 8); L.pit(18, 3); L.ground(21, 7);
    L.put('A', 9, 9, 19, 8); if (L.d > .5) L.put('A', 14, 6);
    if (L.d > .7) L.put('K', 24, 12);
    L.plat(12, 10, 3); L.secret(13, 6);
    L.arc(7, 10, 4); L.arc(17, 10, 5); L.letter(25, 10); L.power(11, 12);
  } },
  ratas: { w: 24, fn(L) {
    L.ground(0, 24); L.fill(11, 12, 2, 1, '#');
    L.put('a', 8, 12, 18, 12); if (L.d > .55) L.put('a', 21, 12);
    L.line(3, 11, 4); L.put('b', 15, 12);
    L.letter(11, 9); L.power(16, 10);
  } },
  tesoro: { w: 22, fn(L) {                                  // cofre en un altar
    L.ground(0, 22);
    L.fill(8, 11, 7, 2, '#');
    L.put('H', 11, 10); L.put('o', 8, 10, 9, 9, 13, 9, 14, 10); L.put('y', 3, 12); L.put('t', 5, 10, 18, 10);
    L.letter(11, 7); L.secret(17, 8);
  } },
  rocas: { w: 34, fn(L) {                                   // rocas rodantes
    L.ground(0, 34);
    L.put('R', 18, 12); if (L.d > .5) L.put('R', 30, 12);
    L.plat(9, 10, 3); L.plat(14, 7, 3); L.secret(15, 6);
    L.line(22, 9, 4); L.letter(10, 8); L.power(27, 10);
  } },
  ascensores: { w: 34, fn(L) {
    L.ground(0, 5); L.ground(30, 4); L.pit(5, 11); L.pit(19, 11);
    L.mover(6, 13, 3, 11, 13, 4.2);
    L.fill(16, 12, 3, 5, '#');
    L.mover(20, 12, 3, 25, 12, 4.2, .5);
    L.arc(8, 10, 5); L.line(17, 10, 2); L.arc(22, 9, 5);
    L.letter(17, 8); L.power(31, 10);
    if (L.d > .5) L.put('A', 13, 7);
    if (L.d > .75) L.put('A', 27, 6);
  } },
  estalactitas: { w: 26, fn(L) {
    L.ground(0, 26);
    for (let x = 5; x < 22; x += L.d > .5 ? 3 : 4) { L.fill(x, 0, 1, 3, '#'); L.put('!', x, 3); }
    L.line(8, 11, 3); L.line(15, 11, 3);
    if (L.d > .55) L.put('S', 18, 12);
    L.letter(12, 9); L.power(24, 10);
  } },
  chimenea: { w: 28, roof: 1, fn(L) {                       // trepar saltando entre paredes
    L.ground(0, 8); L.ground(10, 18);
    L.fill(3, 2, 2, 8, '#'); L.fill(8, 4, 2, 13, '#'); L.fill(10, 6, 4, 1, '#');
    L.sign(6, 12, 'Salta contra una pared y vuelve a saltar para trepar');
    L.put('o', 6, 9, 6, 7, 6, 5); L.secret(12, 4);
    if (L.d > .4) L.put('S', 20, 12);
    L.letter(6, 3); L.power(24, 11);
  } },
  polvorin: { w: 28, fn(L) {                                // pared frágil: se vuela con dinamita
    L.ground(0, 28);
    L.fill(10, 0, 8, 8, '#'); L.fill(13, 8, 2, 5, 'X');
    L.put('d', 5, 11); L.put('d', 8, 11); L.put('k', 7, 12);
    L.sign(3, 12, '¡Dinamita! Pulsa X para lanzarla. ABAJO + X la deja a tus pies');
    L.plat(20, 10, 4); L.line(20, 9, 4);
    if (L.d > .45) L.put('Z', 23, 12);
    L.letter(21, 7); L.power(26, 10);
  } },
  aranas: { w: 30, roof: 0, fn(L) {                         // techo bajo con arañas
    L.ground(0, 30);
    L.fill(5, 0, 20, 8, '#');
    L.put('W', 9, 8, 21, 8); if (L.d > .5) L.put('W', 15, 8);
    L.put('w', 12, 12, 13, 12); if (L.d > .4) L.put('w', 18, 12, 19, 12);
    L.put('o', 7, 11, 16, 11, 17, 10, 23, 11);
    L.letter(15, 10); L.secret(27, 9); L.power(2, 10);
  } },
  sierras: { w: 30, fn(L) {
    L.ground(0, 30);
    L.put('z', 7, 9, 22, 9); L.put('Z', 14, 12);
    L.plat(11, 10, 2); L.plat(16, 10, 2);
    if (L.d > .7) L.put('z', 27, 9);
    L.arc(12, 8, 5); L.letter(14, 6); L.power(2, 11);
  } },
  hielo: { w: 30, fn(L) {
    const g = L.d > .5 ? 3 : 2;
    L.ground(0, 6); L.ground(6, 10, 14); L.fill(6, GY, 10, 1, 'I');
    L.pit(16, g);
    L.ground(16 + g, 11 - g, 14); L.fill(16 + g, GY, 11 - g, 1, 'I'); L.ground(27, 3);
    if (L.d > .4) L.fill(10, 12, 2, 1, '^');
    L.put('S', 13, 12); if (L.d > .3) L.put('S', 23, 12);
    L.arc(15, 10, g + 2); L.letter(8, 9); L.power(25, 9); L.secret(11, 8);
  } },
  prensa: { w: 30, fn(L) {                                  // prensas de piedra
    L.ground(0, 30);
    L.put('Q', 7, 4, 15, 4); if (L.d > .4) L.put('Q', 23, 4);
    L.put('o', 11, 11, 12, 11, 19, 11, 20, 11);
    L.letter(12, 9); L.power(3, 11); L.secret(19, 9);
  } },
  dardos: { w: 28, fn(L) {                                  // lanzadardos
    L.ground(0, 28);
    L.fill(13, 11, 2, 2, '#'); L.put('D', 12, 12);
    L.fill(24, 11, 2, 2, '#'); if (L.d > .3) L.put('D', 23, 12);
    L.arc(10, 9, 6); L.arc(21, 9, 5); L.line(3, 11, 4);
    L.letter(14, 8); L.secret(19, 9); L.power(27, 10);
  } },
  pendulos: { w: 36, roof: 1, fn(L) {
    L.ground(0, 5); L.ground(31, 5); L.pit(5, 26);
    L.fill(7, 13, 3, 4, '#'); L.fill(13, 12, 3, 5, '#'); L.fill(19, 13, 3, 4, '#'); L.fill(25, 12, 3, 5, '#');
    L.put('O', 11, 4); if (L.d > .35) L.put('O', 23, 4);
    L.secret(14, 7); L.arc(7, 10, 3); L.put('g', 20, 11, 26, 9, 27, 9); L.letter(20, 8); L.power(33, 10);
  } },
  lava: { w: 30, fn(L) {
    L.ground(0, 9); L.pit(9, 3); L.ground(12, 6); L.pit(18, 4); L.ground(22, 8);
    if (L.liquid === '~') { L.put('L', 10, 15); if (L.d > .4) L.put('L', 20, 15); }
    L.put('S', 15, 12); if (L.d > .5) L.put('S', 26, 12);
    L.arc(8, 10, 5); L.arc(17, 10, 6); L.letter(15, 8); L.power(25, 10); L.secret(20, 8);
  } },
  cintas: { w: 32, fn(L) {                                  // cintas y géiseres
    L.ground(0, 32);
    L.fill(5, GY, 9, 1, '<'); L.fill(18, GY, 8, 1, '>');
    L.put('F', 10, 12, 21, 12); if (L.d > .45) L.put('F', 15, 12);
    L.put('o', 10, 9, 15, 9, 21, 9); L.line(27, 11, 3);
    if (L.d > .6) L.put('K', 28, 12);
    L.letter(16, 8); L.power(3, 11); L.secret(23, 8);
  } },

  // ---------- En vagoneta ----------
  c_inicio: { w: 26, fn(L) {
    L.ground(0, 26); L.track(0, 26);
    L.put('P', 5, 12); L.put('t', 3, 9); L.arc(14, 11, 7); L.letter(22, 9);
  } },
  c_llano: { w: 16, fn(L) { L.ground(0, 16); L.track(0, 16); L.arc(4, 11, 8); L.letter(8, 8); L.power(13, 10); } },
  c_hueco: { w: 20, fn(L) {
    const g = 2 + (L.rng() < L.d ? 1 : 0) + (L.d > .6 && L.rng() < .5 ? 1 : 0);
    L.ground(0, 8); L.ground(8 + g, 12 - g); L.pit(8, g);
    L.track(0, 8); L.track(8 + g, 12 - g);
    L.arc(7, 10, g + 2); L.letter(9, 8); L.power(16, 10);
  } },
  c_viaducto: { w: 30, fn(L) {                              // viaducto de madera con dos cortes
    const g = 2 + (L.d > .45 ? 1 : 0);
    L.ground(0, 4); L.ground(26, 4); L.pit(4, 22);
    L.trestle(4, 6); L.trestle(10 + g, 8 - g); L.trestle(18 + g, 8 - g);
    L.track(0, 10); L.track(10 + g, 8 - g); L.track(18 + g, 12 - g);
    L.arc(9, 10, g + 2); L.arc(17, 10, g + 2); L.letter(14, 9); L.secret(23, 9);
  } },
  c_estalac: { w: 26, fn(L) {                               // estalactitas largas: hay que agacharse (ABAJO), no se pueden saltar
    L.ground(0, 26); L.track(0, 26);
    const xs = L.d > .55 ? [6, 13, 20] : L.d > .25 ? [8, 18] : [12];
    for (const x of xs) { L.fill(x - 1, 0, 3, 8, '#'); L.put('_', x, 12); L.put('o', x + 2, 12, x - 2, 12); }
    L.arc(1, 10, 3); L.letter(23, 9); L.power(24, 11);
  } },
  c_colgantes: { w: 26, fn(L) {                             // bloques colgados de una cadena: se saltan o se pasa agachado
    L.ground(0, 26); L.track(0, 26);
    const xs = L.d > .55 ? [6, 12, 19] : [8, 18];
    for (const x of xs) { L.put('J', x, 11); L.arc(x - 1, 10, 4); }
    L.letter(23, 9); L.power(2, 11);
  } },
  c_pinchos: { w: 24, fn(L) {                               // pinchos sobre la vía
    L.ground(0, 24); L.track(0, 24);
    L.fill(7, 12, 2, 1, '^'); L.arc(6, 10, 4);
    L.fill(15, 12, L.d > .45 ? 3 : 2, 1, '^'); L.arc(14, 10, 5);
    L.letter(11, 10); L.power(21, 11);
  } },
  c_doble: { w: 24, fn(L) {                                 // dos montones de escombros seguidos
    L.ground(0, 24); L.track(0, 24);
    L.put('x', 7, 12, L.d > .4 ? 11 : 12, 12); L.arc(5, 10, 8);
    if (L.d > .6) L.put('x', 19, 12);
    L.letter(15, 10); L.power(21, 11);
  } },
  c_tunel: { w: 30, fn(L) {                                 // galería baja: agachado todo el rato
    L.ground(0, 30); L.track(0, 30);
    for (const x of [7, 11, 15, 19]) { L.fill(x - 1, 0, 3, 8, '#'); L.put('_', x, 12); }
    L.put('o', 9, 12, 13, 12, 17, 12, 21, 12); L.letter(25, 9); L.power(3, 11);
  } },
  c_mezcla: { w: 30, fn(L) {                                // estalactita, bloque colgante y escombros
    L.ground(0, 30); L.track(0, 30);
    L.fill(5, 0, 3, 8, '#'); L.put('_', 6, 12);
    L.put('J', 13, 11); L.arc(12, 10, 4);
    L.put('x', 21, 12); L.arc(19, 10, 6);
    if (L.d > .5) { L.fill(26, 0, 3, 8, '#'); L.put('_', 27, 12); }
    L.letter(16, 10); L.power(2, 11);
  } },
  c_rocas: { w: 22, fn(L) {
    L.ground(0, 22); L.track(0, 22);
    L.put('x', 9, 12); if (L.d > .35) L.put('x', 17, 12);
    L.arc(8, 10, 3); if (L.d > .35) L.arc(16, 10, 3); L.letter(4, 11); L.power(13, 11);
  } },
  c_bichos: { w: 26, fn(L) {
    L.ground(0, 26); L.track(0, 26);
    L.put(':', 14, 12); if (L.d > .5) L.put(':', 23, 12);
    L.line(4, 11, 3); L.letter(10, 9); L.secret(19, 9);
  } },
  c_escalon: { w: 22, fn(L) {                               // un escalón arriba y vuelta abajo
    L.ground(0, 7); L.ground(7, 8, 12); L.ground(15, 7);
    L.track(0, 7); L.track(7, 8, 12); L.track(15, 7);
    L.arc(5, 10, 4); L.line(10, 10, 3); L.letter(11, 8); L.power(19, 10);
  } },
  c_farol: { w: 14, fn(L) { L.ground(0, 14); L.track(0, 14); L.put('C', 6, 12); L.power(10, 11); } },
  c_fin: { w: 30, fn(L) {                                   // fin de la vía: la vagoneta se estrella
    L.ground(0, 12); L.pit(12, 3); L.ground(15, 15); L.track(0, 12);
    L.mark('cartEnd', 11);
    L.put('y', 23, 12); L.put('o', 13, 9, 14, 9, 15, 10); L.put('t', 20, 10);
  } }
};
// ============ TRAMOS NUEVOS: pala y arena, dinamita, bichos, trampas e ídolos difíciles ============
// L.secret = ídolo normal (se alcanza saltando). L.hard = ídolo difícil: exige precisión, rebotar en enemigos,
// subirse a una prensa o descubrir una pared falsa. Todo se comprueba con test/reach.js --chunks
Object.assign(CHUNKS, {
  // ---------- Pala y arena ----------
  pala: { w: 26, fn(L) {                                    // la pala está a la vista; la arena esconde un ídolo
    L.ground(0, 26);
    L.put('p', 3, 12); L.sign(6, 12, 'PALA: ponte sobre la arena y pulsa ABAJO para cavar');
    L.fill(14, 13, 2, 2, 'G'); L.fill(13, 15, 4, 1, '.');
    L.hard(14, 15); L.put('o', 13, 15, 15, 15, 16, 15);
    L.plat(19, 10, 3); L.line(19, 9, 3); L.letter(20, 8); L.power(23, 11);
    if (L.d > .5) L.put('S', 9, 12);
  } },
  excavacion: { w: 28, fn(L) {                              // dunas con tesoros enterrados en bolsas de aire
    L.ground(0, 28);
    L.put('p', 2, 12);
    L.fill(8, 10, 5, 3, 'G'); L.put('o', 10, 11); L.put('r', 10, 12);
    L.fill(15, 10, 5, 3, 'G'); L.put('o', 17, 11); L.put('.', 17, 12); L.hard(17, 12);
    L.put('g', 9, 9, 11, 9); L.line(16, 9, 3);
    if (L.d > .4) L.put('K', 23, 12);
    L.letter(23, 9); L.power(26, 10);
  } },

  // ---------- Dinamita ----------
  voladura: { w: 28, fn(L) {                                // búnker con un muro frágil: ábrelo con dinamita
    L.ground(0, 28);
    L.put('d', 3, 12, 5, 12); L.sign(7, 12, 'DINAMITA: pulsa X para lanzarla');
    L.fill(10, 11, 3, 2, '#'); L.fill(13, 9, 9, 4, '#'); L.fill(15, 10, 5, 2, '.'); L.fill(13, 10, 2, 2, 'X');
    L.fill(22, 11, 3, 2, '#');
    L.hard(17, 11); L.put('o', 16, 11, 18, 11, 19, 11); L.put('r', 15, 10);
    L.letter(17, 7); L.power(26, 10);
    if (L.d > .5) L.put('S', 25, 12);
  } },
  compuerta: { w: 26, fn(L) {                               // un muro frágil corta el camino: hay que volarlo
    L.ground(0, 26);
    L.put('d', 3, 12, 5, 12, 7, 12);
    L.sign(9, 12, 'Muro frágil: lánzale dinamita con X (ABAJO + X la deja a tus pies)');
    L.fill(14, 0, 3, 8, '#'); L.fill(14, 8, 3, 5, 'X');
    L.put('h', 19, 11); L.line(18, 12, 4); L.secret(21, 9); L.letter(23, 10); L.power(24, 11);
  } },

  // ---------- Bichos y trampas ----------
  jauria: { w: 34, roof: 1, fn(L) {                         // un montón de bichos y una escalera de plataformas hasta un ídolo
    L.ground(0, 34);
    L.put('S', 6, 12, 13, 12, 28, 12); L.put('a', 10, 12, 22, 12); if (L.d > .4) L.put('K', 18, 12);
    L.plat(12, 10, 3); L.plat(17, 7, 3); L.plat(22, 4, 3);
    L.line(12, 9, 3); L.line(17, 6, 3); L.hard(23, 3);
    if (L.d > .5) L.put('A', 15, 5);
    L.letter(29, 10); L.power(2, 11);
  } },
  murcielagos: { w: 30, fn(L) {                             // nido de murciélagos entre plataformas
    L.ground(0, 30);
    L.put('A', 6, 6, 11, 8, 17, 5, 23, 7); if (L.d > .5) L.put('A', 14, 9, 26, 6);
    L.plat(8, 10, 3); L.plat(15, 10, 3); L.plat(22, 10, 3);
    L.line(8, 9, 3); L.line(15, 9, 3); L.line(22, 9, 3);
    L.secret(16, 7); L.letter(26, 10); L.power(2, 11);
  } },
  fuegos: { w: 32, fn(L) {                                  // llamaradas altísimas: solo se pasa entre una y otra
    L.ground(0, 32);
    L.put('F', 7, 12, 14, 12, 21, 12); if (L.d > .5) L.put('F', 27, 12);
    L.line(10, 11, 2); L.line(17, 11, 2); L.line(24, 11, 2);
    L.secret(18, 9); L.letter(4, 10); L.power(29, 10);
  } },
  sierras_v: { w: 30, fn(L) {                               // sierras que suben y bajan junto a un muro
    L.ground(0, 30);
    L.put('z', 8, 10, 15, 10, 22, 10); if (L.d > .6) L.put('z', 26, 10);
    L.plat(11, 10, 2); L.plat(18, 10, 2);
    L.line(11, 9, 2); L.line(18, 9, 2); L.arc(8, 11, 3);
    L.secret(12, 7); L.letter(25, 10); L.power(2, 11);
  } },
  rocas_atras: { w: 30, fn(L) {                             // una roca gigante te persigue desde atrás
    L.ground(0, 30);
    L.put('Y', 3, 12);
    L.plat(10, 10, 3); L.plat(18, 10, 3); L.line(10, 9, 3); L.line(18, 9, 3);
    L.secret(14, 8); L.letter(23, 10); L.power(27, 11);
  } },

  // ---------- Ídolos difíciles ----------
  medusas: { w: 32, roof: 1, fn(L) {                        // salto sobre dos medusas hasta el ídolo (si fallas, caes al puente)
    L.ground(0, 5); L.ground(27, 5); L.pit(5, 22);
    L.fill(5, 13, 22, 1, '=');
    L.put('e', 11, 10); L.put('e', 15, 7); L.hard(16, 3);
    L.line(7, 11, 3); L.line(20, 11, 4);
    L.sign(2, 12, 'Las medusas se pisan: rebota sobre una y sobre la otra');
    L.letter(25, 10); L.power(29, 11);
  } },
  migas: { w: 34, fn(L) {                                   // bloques de una casilla: precisión. Abajo hay un puente seguro
    L.ground(0, 5); L.ground(29, 5); L.pit(5, 24);
    L.fill(5, 13, 24, 1, '=');
    [[8, 10], [12, 9], [16, 10], [20, 8], [24, 9]].forEach(([x, y]) => L.fill(x, y, 1, 1, '#'));
    L.hard(24, 8); L.put('o', 10, 8, 14, 7, 18, 8, 22, 6);
    if (L.d > .5) L.put('A', 18, 5);
    L.line(7, 12, 2); L.letter(30, 10); L.power(2, 11);
  } },
  muro_falso: { w: 30, fn(L) {                              // la roca parece maciza, pero se puede atravesar
    L.ground(0, 30);
    L.fill(9, 11, 3, 2, '#'); L.fill(12, 9, 12, 4, '#'); L.fill(15, 10, 7, 2, '.'); L.fill(12, 10, 3, 2, '+');
    L.fill(24, 11, 3, 2, '#');
    L.hard(18, 11); L.put('o', 16, 11, 20, 11, 17, 10, 19, 10);
    L.letter(18, 7); L.power(28, 11);
    if (L.d > .4) L.put('S', 5, 12);
  } },
  suelo_falso: { w: 30, fn(L) {                             // un trozo de suelo que no es de verdad
    L.ground(0, 30);
    L.fill(12, 13, 2, 1, '+'); L.fill(10, 14, 6, 2, '.');
    L.hard(13, 15); L.put('o', 11, 15, 15, 15, 12, 14, 14, 14);
    L.line(9, 11, 6); L.put('S', 22, 12);
    L.letter(20, 9); L.power(26, 10);
  } },
  prensa_idolo: { w: 22, roof: 1, fn(L) {                   // sube en la prensa: arriba del todo está el ídolo
    L.ground(0, 22);
    L.put('Q', 9, 6); L.hard(10, 3);
    L.line(4, 11, 3); L.line(14, 11, 3);
    L.sign(2, 12, 'Súbete a la prensa cuando baje');
    L.letter(18, 9); L.power(20, 11);
  } },

  // ---------- Saltos medidos: pinchos arriba y abajo ----------
  control_bajo: { w: 36, fn(L) {                            // pasillo bajo: hay que dar saltitos cortos
    L.ground(0, 36);
    L.fill(4, 0, 28, 10, '#');
    const zones = L.d > .5 ? [[9, 2], [16, 2], [23, 2]] : [[10, 2], [20, 2]];
    for (const [x, n] of zones) { L.fill(x, 12, n, 1, '^'); L.fill(x - 1, 9, n + 2, 1, 'v'); }
    L.line(6, 12, 2); L.line(13, 12, 2); L.line(19, 12, 1); L.line(28, 12, 2);
    L.hard(zones[1][0], 11);
    L.letter(2, 10); L.power(33, 11);
  } },
  control_mixto: { w: 40, fn(L) {                           // salto a tope sobre pinchos anchos y luego saltitos bajo techo de pinchos
    L.ground(0, 40);
    L.fill(9, 12, 4, 1, '^'); L.put('o', 8, 11, 12, 10, 11, 9); L.hard(10, 9);
    L.fill(18, 0, 18, 10, '#');
    L.fill(22, 12, 2, 1, '^'); L.fill(21, 9, 4, 1, 'v');
    if (L.d > .5) { L.fill(29, 12, 2, 1, '^'); L.fill(28, 9, 4, 1, 'v'); }
    L.line(19, 12, 2); L.line(26, 12, 2); L.line(33, 12, 2);
    L.letter(15, 10); L.power(38, 11);
  } }
});
// ============ NIVELES: 8 plantas de 5 niveles ============
// Cada nivel mezcla tramos de la bolsa de su planta y lleva 2-3 tramos "de firma" que lo distinguen de los demás.
const FLOORS = [
  { name: 'La superficie', theme: 'surface', music: 'surface', first: 'huecos',
    levels: ['Camino a la mina', 'Prados altos', 'El barranco', 'Campos de piedra', 'La boca de la mina'],
    pool: ['huecos', 'puente', 'pinchos', 'babosas', 'vetas', 'setas', 'pilares', 'torre', 'tesoro', 'ratas', 'escalera', 'cueva', 'jauria', 'migas', 'muro_falso', 'suelo_falso'],
    sig: [['c_pinchos', 'c_doble'], ['muro_falso', 'jauria'], ['migas', 'suelo_falso'], ['torre', 'jauria'], ['pilares', 'control_bajo']] },
  { name: 'La mina vieja', theme: 'mine', music: 'mine', first: 'escarabajo',
    levels: ['Raíles oxidados', 'Galería norte', 'El polvorín', 'Pozos gemelos', 'El montacargas'],
    pool: ['huecos', 'puente', 'escarabajo', 'polvorin', 'ascensores', 'estalactitas', 'vetas', 'rocas', 'ratas', 'torre', 'pinchos', 'tesoro', 'pala', 'excavacion', 'voladura', 'murcielagos', 'suelo_falso'],
    sig: [['c_estalac', 'c_colgantes'], ['pala', 'estalactitas'], ['voladura', 'compuerta'], ['excavacion', 'ascensores'], ['prensa_idolo', 'rocas_atras']] },
  { name: 'Gruta de setas', theme: 'shroom', music: 'crystal', first: 'setas',
    levels: ['Río de esporas', 'Jardín luminoso', 'Nido de arañas', 'Las grandes setas', 'La raíz madre'],
    pool: ['setas', 'aranas', 'huecos', 'babosas', 'chimenea', 'pilares', 'cueva', 'ascensores', 'torre', 'ratas', 'puente', 'medusas', 'murcielagos', 'muro_falso', 'excavacion'],
    sig: [['c_tunel', 'c_mezcla'], ['medusas', 'setas'], ['aranas', 'muro_falso'], ['setas', 'migas'], ['chimenea', 'jauria']] },
  { name: 'Cavernas de cristal', theme: 'crystal', music: 'crystal', first: 'ascensores',
    levels: ['Vía brillante', 'Galería azul', 'Lago oscuro', 'Aristas vivas', 'Corazón de cuarzo'],
    pool: ['ascensores', 'sierras', 'estalactitas', 'vetas', 'pilares', 'escalera', 'aranas', 'cueva', 'chimenea', 'escarabajo', 'tesoro', 'voladura', 'sierras_v', 'jauria', 'compuerta'],
    sig: [['c_colgantes', 'c_pinchos'], ['sierras', 'voladura'], ['medusas', 'estalactitas'], ['control_bajo', 'sierras_v'], ['prensa_idolo', 'muro_falso']] },
  { name: 'Galerías heladas', theme: 'ice', music: 'ice', first: 'hielo',
    levels: ['Trineo de hierro', 'Suelo de espejo', 'Carámbanos', 'La catedral blanca', 'Aliento helado'],
    pool: ['hielo', 'estalactitas', 'sierras', 'pilares', 'puente', 'setas', 'cueva', 'escalera', 'rocas', 'chimenea', 'polvorin', 'migas', 'pala', 'control_bajo', 'murcielagos'],
    sig: [['c_estalac', 'c_doble'], ['hielo', 'migas'], ['estalactitas', 'pala'], ['medusas', 'control_mixto'], ['rocas_atras', 'voladura']] },
  { name: 'Ruinas antiguas', theme: 'ruins', music: 'ruins', first: 'prensa',
    levels: ['La vía del rey', 'El patio hundido', 'Trampas del templo', 'Los martillos', 'La cripta'],
    pool: ['prensa', 'dardos', 'pendulos', 'polvorin', 'escalera', 'escarabajo', 'aranas', 'tesoro', 'pinchos', 'ratas', 'torre', 'vetas', 'prensa_idolo', 'control_bajo', 'compuerta', 'suelo_falso'],
    sig: [['c_mezcla', 'c_pinchos'], ['prensa', 'dardos'], ['control_bajo', 'pendulos'], ['prensa_idolo', 'muro_falso'], ['compuerta', 'aranas']] },
  { name: 'Corazón de magma', theme: 'magma', music: 'magma', first: 'lava',
    levels: ['Río de fuego', 'Las forjas', 'Puentes de ceniza', 'La caldera', 'El horno del mundo'],
    pool: ['lava', 'cintas', 'pendulos', 'prensa', 'sierras', 'rocas', 'pilares', 'puente', 'escalera', 'dardos', 'fuegos', 'sierras_v', 'control_mixto', 'rocas_atras'],
    sig: [['c_tunel', 'c_doble'], ['cintas', 'fuegos'], ['migas', 'lava'], ['control_mixto', 'sierras_v'], ['prensa_idolo', 'rocas_atras']] },
  { name: 'El abismo', theme: 'abyss', music: 'abyss', first: 'pendulos',
    levels: ['Caída sin fin', 'Huesos gigantes', 'La boca negra', 'El último túnel', 'La guarida'],
    pool: ['pendulos', 'sierras', 'lava', 'prensa', 'dardos', 'aranas', 'estalactitas', 'pilares', 'ascensores', 'chimenea', 'cintas', 'puente', 'fuegos', 'control_mixto', 'jauria', 'rocas_atras', 'medusas'],
    sig: [['c_mezcla', 'c_tunel', 'c_colgantes'], ['medusas', 'control_mixto'], ['muro_falso', 'fuegos'], ['compuerta', 'sierras_v'], ['prensa_idolo', 'migas', 'rocas_atras']] }
];

const CART_POOL = ['c_hueco', 'c_llano', 'c_rocas', 'c_estalac', 'c_escalon', 'c_hueco', 'c_viaducto', 'c_bichos', 'c_colgantes', 'c_pinchos', 'c_doble', 'c_tunel', 'c_mezcla'];
const CART_POOL_SURFACE = ['c_hueco', 'c_llano', 'c_rocas', 'c_escalon', 'c_hueco', 'c_viaducto', 'c_bichos', 'c_pinchos', 'c_doble'];

function pickChunks(L, pool, n) {
  const out = [];
  let bag = [];
  while (out.length < n) {
    if (!bag.length) {
      bag = pool.slice();
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(L.rng() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    }
    const c = bag.pop();
    if (c !== out[out.length - 1]) out.push(c);
  }
  return out;
}

function buildLevel(L, f, k) {
  const F = FLOORS[f], roof = L.surface ? 0 : 2, sig = F.sig[k];
  const add = name => { const c = CHUNKS[name]; L.seg(c.w, L.surface ? 0 : c.roof ?? roof, () => c.fn(L)); };
  // mezcla los tramos de firma entre los de la bolsa, repartidos por el nivel
  const mix = (list, names, first) => {
    const out = list.slice();
    names.forEach((nm, i) => { const lo = first ? 1 : 0, at = lo + Math.floor((out.length - lo) * (i + .5) / names.length) + L.int(-1, 1); out.splice(clamp(at, lo, out.length), 0, nm); });
    return out;
  };
  if (k === 0) {                                          // primer nivel de cada planta: 3/4 en vagoneta y el último cuarto a pie
    L.cartLevel = true;
    add('c_inicio');
    const pool = (f ? CART_POOL : CART_POOL_SURFACE).filter(c => !sig.includes(c));
    let list = pickChunks(L, pool, 12 + (f > 3 ? 1 : 0) - sig.length);
    list = mix(list, sig, true);
    list[0] = 'c_hueco';
    list.forEach((c, i) => { add(c); if (i === 3 || i === 8) add('c_farol'); });
    add('c_fin');
    if (f === 0) L.sign(19, 12, 'A pie: muévete con las flechas o con A y D, y salta con ESPACIO');
    add('farol');
    pickChunks(L, F.pool.filter(c => !CART_ONLY_FOOT_SKIP.has(c)), 2).forEach(add);
    add('meta');
  } else {
    add('inicio');
    let list = pickChunks(L, F.pool.filter(c => !sig.includes(c)), (k < 3 ? 9 : 10) - sig.length);
    if (k === 1) list[0] = F.first;
    list = mix(list, sig, true);
    list.forEach((c, i) => {
      if (i === 3 || i === 7) add('farol');
      if (k === 4 && i === 5 && f > 0) add('despertar');
      add(c);
    });
    add('meta');
  }
  if (f === 0 && k === 1) {
    L.off = 0;
    L.sign(6, 12, 'Muévete con las flechas o con A y D');
    L.sign(13, 12, 'Salta con ESPACIO. Mantén pulsado para llegar más alto');
  }
  furnish(L, f, k);
}
const CART_ONLY_FOOT_SKIP = new Set(['ascensores', 'rocas_atras']);    // tramos que no pegan justo después de bajar de la vagoneta

// Reparte n huecos de la lista a lo largo del nivel
function spreadPick(L, list, n) {
  const s = list.slice().sort((a, b) => a[0] - b[0]), out = [];
  for (let i = 0; i < n; i++) {
    const a = Math.floor(i * s.length / n), b = Math.floor((i + 1) * s.length / n);
    if (b > a) out.push(s[a + Math.floor(L.rng() * (b - a))]);
  }
  return out;
}

// Enemigos extra sobre los tramos llanos (más cuanto más difícil)
function sprinkle(L, f) {
  const marks = [];
  for (let x = 0; x < L.w; x++) for (let y = 0; y < ROWS; y++) { const c = L.g[x][y]; if (c === 'P' || c === 'C' || c === 'E' || c === 'N') marks.push(x); }
  const near = x => marks.some(m => Math.abs(m - x) < 8);
  const x0 = L.marks.cartEnd !== undefined ? L.marks.cartEnd + 14 : 26, x1 = L.w - 30;
  const chance = .34 + .55 * L.d, okc = c => c === '.' || c === 'o';
  const kinds = f === 0 ? ['S', 'S', 'a'] : f < 2 ? ['S', 'a', 'a'] : f < 4 ? ['S', 'a', 'K'] : ['S', 'a', 'K', 'K'];
  let x = x0;
  while (x < x1) {
    let n = 0;
    while (x + n < x1 && L.g[x + n][13] === '#' && okc(L.g[x + n][12]) && okc(L.g[x + n][11]) && okc(L.g[x + n][10])) n++;
    if (n >= 7) {
      const mid = x + (n >> 1);
      if (!near(mid) && L.rng() < chance) {
        L.g[mid][12] = L.pick(kinds);
        if (n >= 13 && L.rng() < chance * .8) L.g[x + 2][12] = L.pick(kinds);
      }
      x += n;
    } else x += n + 1;
  }
  if (f >= 1) for (let bx = x0 + 6; bx < x1; bx += 13 + L.int(0, 8))                   // murciélagos en el aire
    if (!near(bx) && L.g[bx][6] === '.' && L.g[bx][7] === '.' && L.rng() < .3 + .45 * L.d) L.g[bx][7] = 'A';
  // si el nivel se ha quedado corto de enemigos (p. ej. tramos de dinamita), también valen los tramos estrechos
  const foe = c => 'SAKWae'.includes(c);
  let have = 0;
  for (let xx = x0; xx < x1; xx++) for (let y = 0; y < ROWS; y++) if (foe(L.g[xx][y])) have++;
  const want = Math.round((x1 - x0) * (f === 0 ? .045 : .04));
  for (x = x0; x < x1 && have < want;) {
    let n = 0;
    while (x + n < x1 && L.g[x + n][13] === '#' && okc(L.g[x + n][12]) && okc(L.g[x + n][11]) && okc(L.g[x + n][10])) n++;
    if (n >= 4) {
      const mid = x + (n >> 1);
      let free = !near(mid);
      for (let d = -4; d <= 4; d++) if (foe(L.g[mid + d][12]) || foe(L.g[mid + d][7])) free = false;
      if (free) { L.g[mid][12] = L.pick(kinds); have++; }
      x += n;
    } else x += n + 1;
  }
}

// Ídolos, letras, mejoras, enemigos extra y claraboyas
function furnish(L, f, k) {
  const free = ([x, y]) => L.g[x] && L.g[x][y] === '.';
  const solidGlyph = c => '#=-%IBTXM<>G'.includes(c);
  const secret = L.spots.secret.filter(free), hard = L.spots.hard.filter(free), letters = L.spots.letter.filter(free);
  // un ídolo "normal" se coge con un salto: nunca queda a más de 4 casillas sobre lo que pisas
  const lower = ([x, y]) => {
    let gy = y + 1; while (gy < ROWS && !solidGlyph(L.g[x][gy])) gy++;
    let ny = Math.max(y, gy - 4);
    while (ny < gy && !free([x, ny])) ny++;
    return ny < gy ? [x, ny] : [x, y];
  };
  const nHard = Math.min(hard.length, f === 0 ? 1 : f < 4 ? 2 : 3);
  const picked = spreadPick(L, hard, nHard);
  const rest = 3 - picked.length, far = ([x]) => picked.every(([hx]) => Math.abs(hx - x) > 24);
  const all = secret.concat(letters).filter(far), main = secret.filter(far);
  const relics = picked.concat(spreadPick(L, main.length >= rest ? main : all, rest).map(lower));
  for (const [x, y] of relics) L.g[x][y] = '*';
  spreadPick(L, letters.filter(free), 4).forEach(([x, y], i) => L.g[x][y] = String(i + 1));
  const power = ['s', 'm', 'i', 'f'].concat(L.surface || k === 0 ? [] : ['U'], f > 0 ? ['d'] : [], f > 1 ? ['n', 'j'] : []);
  spreadPick(L, L.spots.power.filter(free), 5).forEach(([x, y], i) => L.g[x][y] = i === 2 && L.rng() < .5 ? 'l' : L.pick(power));
  sprinkle(L, f);
  if (f !== 1) return;                                    // los huecos de luz solo existen en la primera planta subterránea
  // claraboyas: rompen el techo y dejan entrar la luz
  for (let x = 26 + L.int(0, 8); x < L.w - 30; x += 18 + L.int(0, 9)) {
    let ok = true;
    for (let i = x; i < x + 3; i++) for (let y = 0; y < 8; y++) if (y < 4 ? L.g[i][y] !== '#' && L.g[i][y] !== '.' : L.g[i][y] !== '.') ok = false;
    if (!ok) continue;
    for (let i = x; i < x + 3; i++) for (let y = 0; y < 4; y++) L.g[i][y] = '.';
    L.shafts.push(x);
  }
}

const LEVELS = [];
FLOORS.forEach((F, f) => F.levels.forEach((name, k) => {
  const i = f * 5 + k, d = clamp((f + k * .3) / 7.4, 0, 1);
  LEVELS.push({ name, floor: f, k, theme: F.theme, music: F.music, seed: 101 + i * 37, diff: d, cart: k === 0,
    speed: 56 + 28 * d, cartSpeed: 126 + 40 * d, build: L => buildLevel(L, f, k) });
}));
// ============ MUNDO: mapa, montaje, derrumbe, partículas y cámara ============
let W = null;   // nivel actual

const TILE_CHARS = { '.': T.AIR, '#': T.ROCK, '=': T.WOOD, '-': T.RAIL, '%': T.CRACK, I: T.ICE, B: T.VEIN, T: T.TNT, '~': T.LAVA, '&': T.WATER, '^': T.SPIKE, v: T.CSPIKE, w: T.SPIKE, M: T.MUSH, X: T.SOFT, '<': T.CONVL, '>': T.CONVR, G: T.SAND, '+': T.FAKE };
const LEAD_TILES = 27;            // cuánto va montado el mundo por delante al empezar

function loadLevel(n) {
  const def = LEVELS[n], L = new LevelBuilder(def.seed, def.theme, def.diff);
  def.build(L);
  const w = L.w, tiles = new Uint8Array(w * ROWS), spawns = [], used = new Set();
  for (let x = 0; x < w; x++)
    for (let y = 0; y < ROWS; y++) {
      const ch = L.g[x][y], i = y * w + x;
      if (ch in TILE_CHARS) tiles[i] = TILE_CHARS[ch];
      else {
        tiles[i] = ch === 'L' ? T.LAVA : T.AIR;
        spawns.push({ ch, tx: x, ty: y, id: spawns.length });
        used.add(i);
      }
    }
  const start = spawns.find(s => s.ch === 'P');
  const cartEnd = L.marks.cartEnd !== undefined ? L.marks.cartEnd * TS : -1;
  const calm = def.theme === 'surface';                  // en la superficie no hay derrumbe: el mapa está entero desde el principio
  W = {
    n, def, w, tiles, orig: tiles.slice(), used, spawns, signs: L.signs, moverDefs: L.movers, tracks: L.tracks, calm,
    pw: w * TS, time: 0, playTime: 0, camX: 0, camY: 0, trauma: 0, freeze: 0,
    front: calm ? -1e6 : -10 * TS, build: calm ? (w + 1) * TS : (start.tx + LEAD_TILES) * TS, running: false, startDelay: 1.6, freezeT: 0,
    colT: new Float32Array(w).fill(-1), fallCol: 0, inCart: def.cart, cartEnd,
    crumble: new Map(), bumps: new Map(), reveal: new Float32Array(w * ROWS).fill(-9), revealCol: 0,
    particles: [], debris: [], texts: [], flashes: [], ambient: [],
    beastX: L.marks.beast !== undefined ? L.marks.beast * TS : Infinity, beast: false, beastT: 0,
    check: { x: start.tx * TS, y: start.ty * TS, id: -1 },
    taken: new Set(), keep: new Set(), dig: new Map(), cp: null, treasure: 0, letters: 0, lettersDone: false, relics: 0, relicsTotal: spawns.filter(s => s.ch === '*').length,
    treasureTotal: spawns.reduce((a, s) => a + (typeof treasureAt === 'function' ? treasureAt(s.ch) : 0), 0),
    exit: null, deaths: 0, done: false, combo: 0, comboT: 0
  };
  W.tileset = buildTiles(def.theme);
  W.bg = buildBackground(def.theme, def.k);
  if (W.beastX < Infinity) beastFor(def.theme);                     // el dragón de esta planta se dibuja ya, no cuando despierta
  computeDepth();
  W.shafts = L.shafts.map(x => {
    let y = 4;
    while (y < ROWS && !SOLID.has(rawTile(x + 1, y)) && !ONEWAY.has(rawTile(x + 1, y))) y++;
    return { x: x * TS, w: 3 * TS, floor: y * TS, ph: x * .7 };
  });
  W.decor = autoDecor(W, def.theme);
  placeDecor();
  spawnEntities(0);
  revealUpTo(Math.ceil(W.build / TS), true);
  snapCheck();
  return W;
}

function computeDepth() {
  const { w, orig } = W, depth = new Uint8Array(w * ROWS).fill(9);
  const q = [];
  for (let i = 0; i < w * ROWS; i++) if (!SOLID.has(orig[i]) && orig[i] !== T.FAKE) { depth[i] = 0; q.push(i); }
  for (let k = 0; k < q.length; k++) {
    const i = q[k], x = i % w, y = (i / w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx, b = y + dy;
      if (a < 0 || b < 0 || a >= w || b >= ROWS) continue;
      const j = b * w + a;
      if (depth[j] > depth[i] + 1) { depth[j] = depth[i] + 1; q.push(j); }
    }
  }
  W.depth = depth;
  // oscuridad en cada vértice de la cuadrícula (media de los cuatro bloques que lo tocan)
  const lv = [0, 0, 1.2, 2.2, 3], at = (x, y) => x < 0 || x >= w ? 3 : y < 0 || y >= ROWS ? -1 : lv[Math.min(4, depth[y * w + x])];
  W.corner = new Uint8Array((w + 1) * (ROWS + 1));
  for (let y = 0; y <= ROWS; y++)
    for (let x = 0; x <= w; x++) {
      const v = [at(x - 1, y - 1), at(x, y - 1), at(x - 1, y), at(x, y)].filter(n => n >= 0);
      W.corner[y * (w + 1) + x] = Math.round(v.reduce((a, b) => a + b, 0) / v.length * 4);
    }
}

function placeDecor() {
  const surface = W.def.theme === 'surface';
  const put = (s, type, variant = 0, light) => {
    const spr = DECOR[type][variant % DECOR[type].length];
    const d = { x: s.tx * TS + 8 - spr.width / 2, y: (s.ty + 1) * TS - spr.height + 1, spr, tx: s.tx, ty: s.ty + 1, type };
    if (light) d.light = light;
    W.decor.push(d);
    return d;
  };
  for (const s of W.spawns) {
    if (s.ch === 't') {
      if (surface) {                                    // las vallas se apoyan en el suelo (nunca flotan ni cuelgan sobre un foso)
        let gy = s.ty; while (gy < ROWS - 1 && !rawSolid(s.tx, gy)) gy++;
        if (gy < ROWS - 3 && rawSolid(s.tx, gy) && rawSolid(s.tx + 1, gy) && rawSolid(s.tx - 1, gy)) { put({ tx: s.tx, ty: gy - 1 }, 'fence', s.tx % 2); }
      }
      else { const d = put(s, 'torch', 0, { r: 74, rgb: '255,160,70', a: 1, flicker: true }); d.flame = true; d.tx = -1; d.col = s.tx; }
    }
    if (s.ch === 'c') put(s, 'bigCrystal', s.tx % 2, { r: 62, rgb: s.tx % 2 ? '210,120,255' : '90,210,255', a: .85 });
    if (s.ch === 'q') put(s, 'cart');
    if (s.ch === 'b') put(s, 'barrel');
    if (s.ch === 'k') put(s, 'crate');
    if (s.ch === 'u') put(s, 'glowshroom', 0, { r: 46, rgb: '80,235,255', a: .7 });
    if (s.ch === 'N') put(s, 'sign');
    if (s.ch === 'y') {
      if (surface) put(s, 'bush', s.tx % 3);
      else put(s, 'support', 0, { r: 56, rgb: '255,190,90', a: .95 }).ly = 19;
    }
  }
}

const idx = (tx, ty) => ty * W.w + tx;
const REVEAL_SOLID = .7;                                   // un bloque existe de verdad cuando casi ha llegado a su sitio
// Lo que aún no se ha montado no existe: si saltas antes de la cuenta, te caes
function tileAt(tx, ty) {
  if (tx < 0 || tx >= W.w) return T.ROCK;
  if (ty < 0 || ty >= ROWS) return T.AIR;
  const i = ty * W.w + tx;
  return W.reveal[i] < REVEAL_SOLID ? T.AIR : W.tiles[i];
}
function rawTile(tx, ty) {                                 // el mapa tal cual (dibujo y decorado)
  if (tx < 0 || tx >= W.w) return T.ROCK;
  if (ty < 0 || ty >= ROWS) return T.AIR;
  return W.tiles[ty * W.w + tx];
}
const rawSolid = (tx, ty) => { const t = rawTile(tx, ty); return SOLID.has(t) || t === T.FAKE; };      // la pared falsa se ve (y se dibuja) como roca
const solidAt = (tx, ty) => SOLID.has(tileAt(tx, ty));
const solidPx = (px, py) => solidAt(Math.floor(px / TS), Math.floor(py / TS));
function rectSolid(x, y, w, h) {
  for (let ty = Math.floor(y / TS); ty <= Math.floor((y + h - .001) / TS); ty++)
    for (let tx = Math.floor(x / TS); tx <= Math.floor((x + w - .001) / TS); tx++)
      if (solidAt(tx, ty)) return true;
  return false;
}
const rspikeLevel = () => 2;

// ---------- Efectos ----------
function burst(x, y, n, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = o.angle !== undefined ? o.angle + rnd(-o.spread, o.spread) : rnd(0, 6.283), s = rnd(o.min ?? 20, o.max ?? 90);
    W.particles.push({ x: x + rnd(-(o.jx || 2), o.jx || 2), y: y + rnd(-2, 2), vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      g: o.g ?? 300, life: rnd(o.life || .3, (o.life || .3) * 1.8), max: (o.life || .3) * 1.8, col: Array.isArray(o.col) ? pick(o.col) : o.col || '#fff',
      size: o.size || 2, glow: o.glow, drag: o.drag || 0 });
  }
}
const dustPuff = (x, y, n = 6, spread = 1) => burst(x, y, n, { col: [W.tileset.th.dust, '#f3dfc4'], min: 10, max: 45 * spread, g: -20, life: .22, size: 2, drag: 4, jx: 4 });
function floatText(x, y, text, color = '#fff4d6') { W.texts.push({ x, y, text, color, life: .9 }); }
function shake(a) { W.trauma = Math.min(1, W.trauma + a); }
function addDebris(img, x, y, vx, vy, sx = 0, sy = 0, sw = 16, sh = 16) {
  if (W.debris.length < 420) W.debris.push({ img, x, y, vx, vy, sx, sy, sw, sh, rot: 0, vr: rnd(-7, 7) });
}
function shatter(tx, ty, img, force = 1) {
  const x = tx * TS, y = ty * TS;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++)
    addDebris(img, x + 4 + a * 8, y + 4 + b * 8, (a * 2 - 1) * rnd(20, 90) * force, rnd(-160, -20) * force * (1 - b * .5), a * 8, b * 8, 8, 8);
}

// ---------- Bloques dinámicos ----------
const tileHash = (tx, ty) => { let h = Math.imul(tx, 374761393) ^ Math.imul(ty + 11, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
function tileImage(tx, ty, t = rawTile(tx, ty)) {
  const ts = W.tileset, i = idx(tx, ty);
  switch (t) {
    case T.ROCK: case T.FAKE: {
      const m = (rawSolid(tx, ty - 1) ? 1 : 0) | (rawSolid(tx + 1, ty) ? 2 : 0) | (rawSolid(tx, ty + 1) || ty === ROWS - 1 ? 4 : 0) | (rawSolid(tx - 1, ty) ? 8 : 0);
      return ts.rock[ty === 0 ? m | 1 : m][tileHash(tx, ty) & 7];
    }
    case T.WOOD: return ts.wood[(rawTile(tx - 1, ty) === T.WOOD ? 1 : 0) | (rawTile(tx + 1, ty) === T.WOOD ? 2 : 0)][tx % 3];
    case T.RAIL: return ts.rail[(rawTile(tx - 1, ty) === T.RAIL ? 1 : 0) | (rawTile(tx + 1, ty) === T.RAIL ? 2 : 0)];
    case T.CRACK: return ts.crack[W.crumble.has(i) ? 1 : 0];
    case T.ICE: return ts.ice[(rawTile(tx - 1, ty) === T.ICE ? 1 : 0) | (rawTile(tx + 1, ty) === T.ICE ? 2 : 0)][tx % 3];
    case T.VEIN: return ts.vein;
    case T.USED: return ts.used;
    case T.TNT: { const c = W.crumble.get(i); return ts.tnt[c && Math.floor(c.t * 12) % 2 ? 1 : 0]; }
    case T.SOFT: return ts.soft[tileHash(tx, ty) % 3];
    case T.SAND: return ts.sand[tileHash(tx, ty) % 3];
    case T.CONVL: return ts.convL[Math.floor(W.time * 10) % 4];
    case T.CONVR: return ts.convR[Math.floor(W.time * 10) % 4];
    case T.SPIKE: return ts.spikes;
    case T.CSPIKE: return ts.spikesDown;
    case T.RSPIKE: return ts.rspike[rspikeLevel()];
    case T.LAVA: return (rawTile(tx, ty - 1) === T.LAVA ? ts.lavaBody : ts.lavaTop)[tx % 3][(Math.floor(W.time * 7) + (ty * 3)) & 15];
    case T.WATER: return (rawTile(tx, ty - 1) === T.WATER ? ts.waterBody : ts.waterTop)[tx % 3][(Math.floor(W.time * 9) + (ty * 3)) & 15];
    default: return null;
  }
}

function touchCrack(tx, ty) {
  const i = idx(tx, ty);
  if (W.crumble.has(i)) return;
  W.crumble.set(i, { t: .42, kind: 'crack', tx, ty });
  Audio8.sfx('crack');
}
function igniteTNT(tx, ty, delay = 1) {
  const i = idx(tx, ty), c = W.crumble.get(i);
  if (c) { c.t = Math.min(c.t, delay); return; }
  W.crumble.set(i, { t: delay, kind: 'tnt', tx, ty });
  Audio8.sfx('fuse');
}
function breakTile(tx, ty, force = 1) {
  const t = tileAt(tx, ty);
  if (t === T.AIR) return;
  const img = tileImage(tx, ty, t);
  W.tiles[idx(tx, ty)] = T.AIR;
  W.crumble.delete(idx(tx, ty));
  if (img) shatter(tx, ty, img, force);
  dustPuff(tx * TS + 8, ty * TS + 8, 5);
}
function explode(x, y, radius = 50) {
  Audio8.sfx('boom'); shake(.75); W.freeze = Math.max(W.freeze, .05);
  W.flashes.push({ x, y, r: radius * 2.4, life: .35, max: .35 });
  burst(x, y, 34, { col: ['#fff3b0', '#ffb02e', '#ff6a1f', '#e8433a'], min: 40, max: 210, g: 80, life: .3, size: 3, glow: true, drag: 3 });
  burst(x, y, 18, { col: ['#6a5a66', '#8d7d86', '#4a3c48'], min: 20, max: 90, g: -60, life: .5, size: 4, drag: 3 });
  const r = Math.ceil(radius / TS), cx = Math.floor(x / TS), cy = Math.floor(y / TS);
  for (let ty = cy - r; ty <= cy + r; ty++)
    for (let tx = cx - r; tx <= cx + r; tx++) {
      if (Math.hypot(tx * TS + 8 - x, ty * TS + 8 - y) > radius + 6 || tx < 0 || tx >= W.w || ty < 0 || ty >= ROWS) continue;
      const t = tileAt(tx, ty);
      if (t === T.TNT) { if (Math.hypot(tx * TS + 8 - x, ty * TS + 8 - y) > 4) igniteTNT(tx, ty, .18); }
      else if (t === T.CRACK || t === T.SOFT || t === T.SAND || t === T.VEIN || t === T.USED || t === T.WOOD) {
        if (t === T.VEIN) popGems(tx * TS + 8, ty * TS, 3);
        breakTile(tx, ty, 1.5);
      }
    }
  blastEntities(x, y, radius);
}

// ---------- Derrumbe ----------
function collapseColumn(c) {
  for (let ty = 0; ty < ROWS; ty++) {
    const t = tileAt(c, ty), i = idx(c, ty);
    if (t !== T.AIR && t !== T.LAVA && t !== T.WATER) {
      const img = tileImage(c, ty, t);
      if (img && (t !== T.ROCK || (ty + c) % 2 === 0)) addDebris(img, c * TS + 8, ty * TS + 8, rnd(-50, 25), rnd(-70, 30) + (ty < 8 ? 40 : 0));
    }
    W.tiles[i] = T.AIR;
    W.crumble.delete(i);
  }
  W.fallCol = c + 1;
  W.decor = W.decor.filter(d => (d.col ?? d.tx) !== c);
  if (c % 2 === 0) { Audio8.sfx('crumble'); burst(c * TS, rnd(150, 240), 8, { col: [W.tileset.th.dust, '#5a4450'], min: 10, max: 60, g: -10, life: .6, size: 4, drag: 2 }); }
}

// El mundo se monta por delante y se hunde por detrás a un ritmo fijo, vayas donde vayas
const worldSpeed = () => W.inCart ? W.def.cartSpeed : W.def.speed * (W.beast ? 1.22 : 1);

function updateWorld(dt) {
  W.time += dt;
  if (!W.done) W.playTime += dt;
  const alive = activePlayers();
  const lead = alive.length ? Math.max(...alive.map(p => p.x)) : W.front + 200;

  if (W.running && !W.done && alive.length && !W.calm) {
    const v = worldSpeed();
    W.build = Math.min(W.pw + TS, W.build + v * dt);
    if (W.startDelay > 0) W.startDelay -= dt;
    else if (W.freezeT > 0) W.freezeT -= dt;
    else {
      W.front += v * dt;
      const lag = (W.beast ? 13 : W.inCart ? 7 : 19) * TS;        // en vagoneta el derrumbe va pegado a la cola
      if (lead - W.front > lag) W.front += v * dt * (W.beast ? .6 : .9);
    }
    if (!W.beast && lead > W.beastX) awakenBeast();
  }
  if (W.beast) W.beastT += dt;
  for (let c = W.fallCol; c < W.w && c * TS < W.front + 4; c++) {
    if (W.colT[c] < 0) W.colT[c] = 0;
  }
  for (let c = W.fallCol; c < W.w && W.colT[c] >= 0; c++) {
    W.colT[c] += dt;
    if (Math.random() < dt * 7) {
      let y = 0;
      while (y < 8 && solidAt(c, y)) y++;
      burst(c * TS + rnd(1, 15), y * TS, 2, { col: [W.tileset.th.dust, '#e8d2b8', '#6a4c50'], angle: 1.57, spread: .2, min: 20, max: 80, g: 260, life: .6, size: 2 });
    }
    if (W.colT[c] > (W.beast || W.inCart ? .2 : .55) && c === W.fallCol) collapseColumn(c);
  }
  if (W.running && !W.calm && W.front > W.fallCol * TS - 30 && Math.random() < dt * 3) shake(.06);
  for (const [i, v] of W.dig) { if (v - dt * .8 <= 0) W.dig.delete(i); else W.dig.set(i, v - dt * .8); }

  // Bloques agrietados y dinamita
  for (const [i, c] of W.crumble) {
    c.t -= dt;
    if (c.t <= 0) {
      W.crumble.delete(i);
      if (c.kind === 'crack') { breakTile(c.tx, c.ty, .6); Audio8.sfx('crumble'); }
      else { W.tiles[i] = T.AIR; explode(c.tx * TS + 8, c.ty * TS + 8, 52); }
    }
  }
  for (const [i, t] of W.bumps) { if (t - dt <= 0) W.bumps.delete(i); else W.bumps.set(i, t - dt); }
  if (W.comboT > 0 && (W.comboT -= dt) <= 0) W.combo = 0;
}

// Se ejecuta siempre (también en pantallas de pausa tras morir o ganar)
function updateEffects(dt) {
  for (const p of W.particles) { p.life -= dt; p.vy += p.g * dt; if (p.drag) { p.vx -= p.vx * p.drag * dt; p.vy -= p.vy * p.drag * dt; } p.x += p.vx * dt; p.y += p.vy * dt; }
  W.particles = W.particles.filter(p => p.life > 0);
  for (const d of W.debris) { d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; }
  W.debris = W.debris.filter(d => d.y < LH + 40);
  for (const t of W.texts) { t.life -= dt; t.y -= 26 * dt; }
  W.texts = W.texts.filter(t => t.life > 0);
  for (const f of W.flashes) f.life -= dt;
  W.flashes = W.flashes.filter(f => f.life > 0);
  W.trauma = Math.max(0, W.trauma - dt * 1.6);
  updateAmbient(dt);
  // Los bloques se montan a su ritmo, no según avance el minero
  revealUpTo(Math.floor((W.build + (W.inCart ? 2 : 3.2) * TS) / TS));
  for (let c = Math.max(0, Math.floor(W.camX / TS) - 2); c < W.revealCol; c++)
    for (let y = 0; y < ROWS; y++) {
      const i = idx(c, y), v = W.reveal[i];
      if (v > -9 && v < 1) {
        const nv = v + dt / (W.inCart ? .26 : .38);
        W.reveal[i] = nv;
        if (v < .8 && nv >= .8 && y > 0 && W.tiles[i] === T.ROCK && W.tiles[i - W.w] === T.AIR && Math.random() < .25) dustPuff(c * TS + 8, y * TS, 3);
      }
    }
}

function revealUpTo(col, instant) {
  for (; W.revealCol < Math.min(col, W.w); W.revealCol++) {
    for (let y = 0; y < ROWS; y++)
      W.reveal[idx(W.revealCol, y)] = instant ? 1 : -(y < 8 ? y : ROWS - y) * (W.inCart ? .03 : .045) - Math.random() * .15;
    if (!instant && W.revealCol % 3 === 0 && W.running) Audio8.sfx('build');
  }
}

function awakenBeast() {
  W.beast = true; W.beastT = 0;
  W.front = Math.max(W.front, W.check.x - 12 * TS);
  Audio8.sfx('roar'); Audio8.tempo(1.18); shake(1);
  G.banner = { text: '¡LA BESTIA!', t: 2.2 };
}

function updateAmbient(dt) {
  const name = W.def.theme;
  if (W.ambient.length < 50) {
    const a = { x: W.camX + rnd(0, CW), y: W.camY + rnd(0, CH), vx: rnd(-6, 6), vy: rnd(-5, 5), life: rnd(2, 6), t: 0, ph: rnd(0, 6) };
    if (name === 'magma' || name === 'abyss') { a.y = W.camY + rnd(120, CH + 10); a.vy = rnd(-34, -12); }
    if (name === 'shroom') { a.y = W.camY + rnd(80, CH); a.vy = rnd(-16, -5); }
    if (name === 'ice') { a.y = W.camY + rnd(-10, CH * .6); a.vy = rnd(12, 30); a.vx = rnd(-14, -2); }
    if (name === 'surface') { a.y = W.camY + rnd(20, CH * .8); a.vx = rnd(-22, -6); a.vy = rnd(2, 10); a.leaf = Math.random() < .3; }
    if (name === 'crystal' && Math.random() < .25) { a.drop = true; a.y = rnd(20, 60); a.vy = 40; a.vx = 0; }
    W.ambient.push(a);
  }
  for (const a of W.ambient) {
    a.t += dt;
    if (a.drop) a.vy += 300 * dt;
    a.x += (a.vx + (a.drop ? 0 : Math.sin(a.t * 1.7 + a.ph) * 5)) * dt; a.y += a.vy * dt;
    if (a.drop && solidPx(a.x, a.y)) { burst(a.x, a.y - 2, 3, { col: '#9fe8ff', min: 10, max: 40, life: .15, size: 1 }); a.t = 99; }
  }
  W.ambient = W.ambient.filter(a => a.t < a.life && a.y < LH + 20 && a.x > W.camX - 20 && a.x < W.camX + CW + 20);
}

function updateCamera(dt, snap) {
  const alive = activePlayers();
  if (!alive.length) return;
  const lead = Math.max(...alive.map(p => p.x)), back = Math.min(...alive.map(p => p.x));
  const face = alive.find(p => p.x === lead).face;
  let target = lead - CW * .40 + face * 22;
  if (alive.length > 1) target = Math.max(lead - CW * .72, (lead + back) / 2 - CW * .45);
  if (W.beast) target = lead - CW * .52;
  if (W.inCart) target = lead - CW * .28;
  const lo = Math.max(0, W.front - 5 * TS), hi = Math.max(lo, Math.min(W.pw - CW, W.build - CW + 176));
  target = clamp(target, lo, hi);
  W.camX = snap ? target : lerp(W.camX, target, Math.min(1, dt * (W.inCart ? 9 : 5)));
  const midY = alive.reduce((s, p) => s + p.y, 0) / alive.length;
  const ty = clamp(midY - CH * .7, 0, LH - CH);
  W.camY = snap ? ty : lerp(W.camY, ty, Math.min(1, dt * 3.5));
}

// Volver al último farol
function respawnLevel() {
  const c = W.check;
  W.inCart = W.def.cart && c.x < W.cartEnd;
  W.front = W.calm ? -1e6 : Math.max(-10 * TS, c.x - 12 * TS);
  W.build = W.calm ? (W.w + 1) * TS : c.x + LEAD_TILES * TS;
  W.tiles.set(W.orig); W.dig.clear();
  restoreCheck();
  const cut = W.calm ? 0 : Math.max(0, Math.floor((W.front - 2 * TS) / TS));
  for (let col = 0; col < cut; col++) for (let y = 0; y < ROWS; y++) W.tiles[idx(col, y)] = T.AIR;
  W.fallCol = cut; W.colT.fill(-1); W.crumble.clear(); W.bumps.clear();
  W.particles = []; W.debris = []; W.texts = []; W.flashes = [];
  W.running = false; W.startDelay = 1.3; W.freezeT = 0; W.beast = false;
  Audio8.tempo(1);
  W.decor = autoDecor(W, W.def.theme); placeDecor();
  W.decor = W.decor.filter(d => (d.col ?? d.tx) >= cut || (d.col ?? d.tx) < 0);
  spawnEntities(c.x - 8 * TS);
  W.camX = clamp(c.x - CW * .4, 0, W.pw - CW);
  W.camY = clamp(c.y - CH * .7, 0, LH - CH);
  W.revealCol = 0; W.reveal.fill(-9);
  revealUpTo(Math.ceil(W.build / TS), true);
}

// Lo recogido solo cuenta si llegas al siguiente farol: si mueres, vuelve a su sitio
function snapCheck() { W.cp = { taken: new Set(W.taken), treasure: W.treasure, relics: W.relics, letters: W.letters, lettersDone: W.lettersDone }; }
function restoreCheck() {
  const c = W.cp;
  if (!c) return;
  G.treasure = Math.max(G.treasureStart, G.treasure - (W.treasure - c.treasure));
  W.treasure = c.treasure; W.relics = c.relics; W.letters = c.letters; W.lettersDone = c.lettersDone;
  W.taken = new Set([...c.taken, ...W.keep]);
}
// ============ JUGADOR: físicas ============
const PH = {
  run: 118, acc: 950, dec: 1300, airAcc: 760, airDec: 420, iceAcc: 250, iceDec: 80,
  jump: 322, gUp: 895, gDown: 1380, maxFall: 320, coyote: .1, buffer: .13,
  wallSlide: 55, wallX: 150, wallY: 305, wallLock: .15, double: 292, pound: 440, mush: 392, mushHold: 472,
  cartJump: 318, cartAcc: 190, feather: 92
};
const CART_W = 12, CART_H = 22, CART_DUCK = 14;

function makePlayer(id, x, y) {
  const cart = !!(W && W.inCart), h = cart ? CART_H : 14, w = cart ? CART_W : 10;
  return { id, x: cart ? x - 1 : x, y: y + 14 - h, w, h, vx: 0, vy: 0, face: 1, onGround: false, ground: 0, coyote: 0, buf: 0, jumping: false, airJump: false,
    wall: 0, wallT: 0, lock: 0, pound: 0, poundT: 0, ride: -1, sx: 1, sy: 1, dist: 0, animT: 0, blink: 2, drop: 0,
    hp: 3, inv: 0, hurtT: 0, dead: false, deadT: 0, ghost: false, done: false, shield: false, boots: false, magnet: 0, dynamite: 0, throwCd: 0, dry: false, simTime: 0,
    cart, duck: false, feather: 0, shovel: false, derail: 0, roll: null, rideE: null, door: null, fade: 1 };
}

function moverAt(m, t) {
  const k = (1 - Math.cos(6.283 * (t / m.period + m.phase))) / 2;
  return { x: (m.x + (m.tx - m.x) * k) * TS, y: (m.y + (m.ty - m.y) * k) * TS, w: m.w * TS };
}

const setHeight = (p, h) => { p.y += p.h - h; p.h = h; };      // mantiene los pies en su sitio

// La vagoneta entra rodando desde el borde izquierdo de la pantalla en lugar de arrancar de golpe
function startRoll(p, fromX) { p.roll = { to: p.x, y: p.y }; p.x = fromX; p.vx = W.def.cartSpeed; p.onGround = true; }

// Error en la vagoneta: descarrila, se queda parada y el derrumbe te alcanza
function derailCart(p) {
  if (p.derail || p.dead || p.done) return;
  p.derail = .001; p.duck = false; setHeight(p, CART_H); p.hurtT = .5; p.vy = -150; p.onGround = false; p.jumping = false;
  Audio8.sfx('crash'); Audio8.sfx('hurt'); shake(.8);
  burst(p.x + 6, p.y + p.h, 22, { col: ['#ffe27a', '#ffffff', '#ff9a2a'], min: 40, max: 190, life: .45, glow: true });
  G.banner = { text: '¡DESCARRILAS!', t: 1.6 };
}
function derailStep(p, dt) {
  p.derail += dt; p.animT += dt;
  p.vx = approach(p.vx, 0, 540 * dt);
  p.vy = Math.min(p.vy + PH.gDown * dt, PH.maxFall);
  let nx = p.x + p.vx * dt; if (rectSolid(nx, p.y, p.w, p.h)) { nx = p.x; p.vx = 0; } p.x = nx;
  const ny = p.y + p.vy * dt;
  p.onGround = false;
  if (p.vy > 0 && rectSolid(p.x, ny, p.w, p.h)) { p.y = Math.floor((ny + p.h) / TS) * TS - p.h; p.vy = 0; p.onGround = true; }
  else p.y = ny;
  if (p.onGround && p.vx > 12 && Math.random() < dt * 40) burst(p.x + 6, p.y + p.h, 1, { col: ['#ffe27a', '#ffffff'], angle: 3.4, spread: .7, min: 20, max: 90, g: 120, life: .2, size: 1, glow: true });
  if (p.derail > (W.calm ? 1 : 1.9)) killPlayer(p);       // aunque el derrumbe tarde, la vagoneta ya no se mueve
}

// Prensas: sólidas por los lados y por debajo, pisables por arriba
function crusherAt(x, y, w, h, p) {
  for (const e of W.ents) {
    if (e.type !== 'crusher' || e.dead) continue;
    if (x + w <= e.x || x >= e.x + e.w || y + h <= e.y || y >= e.y + e.h) continue;
    if (p && p.y + p.h <= e.y + 3) continue;
    return e;
  }
  return null;
}

// Pala: pulsa ABAJO sobre arena y se va cavando
function digSand(p, dt) {
  const ty = Math.floor((p.y + p.h + 1) / TS), cx = Math.floor((p.x + p.w / 2) / TS);
  let tx = -1;
  for (const c of [cx, Math.floor(p.x / TS), Math.floor((p.x + p.w - .01) / TS)]) if (rawTile(c, ty) === T.SAND && W.reveal[idx(c, ty)] >= 1) { tx = c; break; }
  if (tx < 0) return;
  const i = idx(tx, ty), v = (W.dig.get(i) || 0) + dt / .38;
  p.x = approach(p.x, tx * TS + 3, 90 * dt);
  W.dig.set(i, v);
  if (Math.random() < dt * 45) burst(tx * TS + rnd(3, 13), ty * TS + 1, 1, { col: ['#f2dd9c', '#d0a95e', '#b48c48'], angle: -1.57, spread: .9, min: 20, max: 70, g: 260, life: .35, size: 1 });
  if ((W.digSnd = (W.digSnd || 0) - dt) <= 0) { W.digSnd = .13; Audio8.sfx('step'); }
  if (v >= 1) {
    W.dig.delete(i); W.tiles[i] = T.AIR; shatter(tx, ty, W.tileset.sand[0], .5);
    Audio8.sfx('crumble'); dustPuff(tx * TS + 8, ty * TS + 4, 8, 1.4); p.onGround = false;
  }
}

// El tramo en vagoneta termina: la vagoneta se estrella y el minero sale volando
function crashCart(p) {
  p.duck = false; setHeight(p, 14); p.x += 1; p.w = 10; p.cart = false;
  p.vx = 175; p.vy = -290; p.lock = .5; p.onGround = false; p.jumping = false; p.face = 1; p.sx = .8; p.sy = 1.25;
  if (p.dry) return;
  W.inCart = false;
  Audio8.sfx('crash'); shake(.9); W.freeze = Math.max(W.freeze, .1);
  W.ents.push({ type: 'wreck', x: p.x - 10, y: p.y + 4, w: 24, h: 10, vx: 95, vy: -170, rot: 0, vr: 7, t: 0, life: 3 });
  burst(p.x + 6, p.y + 14, 34, { col: ['#ffe27a', '#ffffff', '#ff9a2a', '#a8693a'], min: 40, max: 220, life: .5, glow: true });
  G.banner = { text: '¡HAS PERDIDO LA VAGONETA!', t: 2.8 };
}

function updatePlayer(p, inp, dt) {
  const fx = !p.dry, now = p.dry ? p.simTime : W.time;
  if (p.dead) { p.deadT += dt; if (!p.ghost) { p.vy += 700 * dt; p.y += p.vy * dt; p.x += p.vx * dt; } return; }
  if (p.done) { doorStep(p, dt); return; }
  if (p.roll) {                                           // entrada rodando desde el borde de la pantalla
    const r = p.roll, before = p.dist;
    p.animT += dt; p.vx = W.def.cartSpeed; p.vy = 0; p.x += p.vx * dt; p.dist += p.vx * dt; p.onGround = true; p.y = r.y;
    if (fx && Math.floor(p.dist / 30) !== Math.floor(before / 30)) Audio8.sfx('cart');
    if (p.x >= r.to) { p.x = r.to; p.roll = null; }
    return;
  }
  p.animT += dt; p.inv -= dt; p.hurtT -= dt; p.lock -= dt; p.throwCd -= dt; p.drop -= dt;
  if (p.magnet > 0) p.magnet -= dt;
  if (p.feather > 0) p.feather -= dt;
  const cart = p.cart;
  if (cart && p.derail) { derailStep(p, dt); return; }

  // Plataforma móvil bajo los pies
  if (p.ride >= 0) {
    const m = W.moverDefs[p.ride], a = moverAt(m, now - dt), b = moverAt(m, now);
    const nx = p.x + b.x - a.x;
    if (!rectSolid(nx, p.y, p.w, p.h - 1)) p.x = nx;
    p.y += b.y - a.y;
  }
  if (p.rideE) {                                          // encima de una prensa: sube y baja con ella
    const e = p.rideE;
    if (e.dead || p.x + p.w <= e.x || p.x >= e.x + e.w) p.rideE = null;
    else { p.y += e.dy || 0; if (fx && rectSolid(p.x, p.y, p.w, p.h)) { crushed(p); return; } }
  }

  // En vagoneta: avanza sola y solo se puede saltar y agacharse
  if (cart) {
    const wantDuck = inp.down && p.onGround;
    if (wantDuck && !p.duck) { p.duck = true; setHeight(p, CART_DUCK); }
    else if (!wantDuck && p.duck) { p.duck = false; setHeight(p, CART_H); }
  }
  const dir = cart ? 1 : p.lock > 0 ? 0 : (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  if (dir && !p.pound) p.face = dir;
  const under = p.onGround ? p.ground : 0;
  const onIce = under === T.ICE;

  // Velocidad horizontal
  if (cart) {
    p.vx = approach(p.vx, p.dry || W.running ? W.def.cartSpeed : 0, PH.cartAcc * dt);
  } else if (p.lock <= 0 && !p.pound) {
    let acc = p.onGround ? (onIce ? PH.iceAcc : dir ? PH.acc : PH.dec) : (dir ? PH.airAcc : PH.airDec);
    if (onIce && !dir) acc = PH.iceDec;
    if (p.onGround && dir && Math.sign(p.vx) === -dir && !onIce) { acc = PH.acc + PH.dec; if (fx && Math.abs(p.vx) > 70 && Math.random() < .3) dustPuff(p.x + 5, p.y + 14, 2); }
    p.vx = approach(p.vx, dir * PH.run, acc * dt);
  }

  // Temporizadores de salto
  p.coyote = p.onGround ? PH.coyote : p.coyote - dt;
  p.buf = inp.jumpP ? PH.buffer : p.buf - dt;
  p.wallT -= dt;
  if (p.wall && !p.onGround) { p.wallT = .1; p.wallSide = p.wall; }

  if (p.buf > 0) {
    if (p.coyote > 0) {                                   // salto normal
      p.vy = -(cart ? PH.cartJump : PH.jump); p.buf = 0; p.coyote = 0; p.jumping = true; p.onGround = false; p.ride = -1; p.sx = .74; p.sy = 1.3;
      if (fx) { Audio8.sfx('jump'); if (cart) burst(p.x + 6, p.y + p.h, 6, { col: ['#ffe27a', '#ffffff'], angle: 1.57, spread: 1.2, min: 20, max: 90, life: .2, glow: true }); else dustPuff(p.x + 5, p.y + 14, 5); }
    } else if (p.wallT > 0 && !p.pound && !cart) {        // salto de pared
      p.vy = -PH.wallY; p.vx = -p.wallSide * PH.wallX; p.face = -p.wallSide; p.lock = PH.wallLock; p.buf = 0; p.wallT = 0; p.jumping = true; p.sx = .8; p.sy = 1.22;
      if (fx) { Audio8.sfx('wall'); dustPuff(p.x + (p.wallSide > 0 ? 10 : 0), p.y + 10, 6); }
    } else if (p.boots && p.airJump) {                    // doble salto
      p.vy = -PH.double; p.airJump = false; p.buf = 0; p.jumping = true; p.pound = 0;
      if (fx) Audio8.sfx('jump2');
    }
  }
  if (p.jumping && p.vy < 0 && !inp.jump) { p.vy *= .46; p.jumping = false; }
  if (p.vy >= 0) p.jumping = false;

  // Golpe contra el suelo
  if (!p.onGround && inp.downP && !p.pound && p.ride < 0 && !cart) {
    p.pound = 1; p.poundT = .13; p.vx = 0; p.vy = 0; p.jumping = false;
    if (fx) Audio8.sfx('throw');
  }

  // Gravedad
  if (p.pound === 1) { p.vy = 0; if ((p.poundT -= dt) <= 0) { p.pound = 2; p.vy = PH.pound; p.sx = .72; p.sy = 1.32; } }
  else {
    let g = p.vy < 0 ? PH.gUp : PH.gDown;
    if (Math.abs(p.vy) < 40 && inp.jump && !p.onGround) g *= .55;
    if (p.feather > 0 && p.vy > 0) g *= .38;
    p.vy = Math.min(p.vy + g * dt, p.pound === 2 ? PH.pound : p.feather > 0 ? PH.feather : PH.maxFall);
    if (p.wall && p.vy > PH.wallSlide && !p.pound) {
      p.vy = PH.wallSlide;
      if (fx && Math.random() < dt * 22) dustPuff(p.x + (p.wall > 0 ? 10 : 0), p.y + 4, 1);
    }
  }

  // Movimiento horizontal (con cintas transportadoras)
  const conv = under === T.CONVL ? -55 : under === T.CONVR ? 55 : 0;
  let nx = p.x + (p.vx + conv) * dt;
  if (rectSolid(nx, p.y, p.w, p.h) || crusherAt(nx, p.y, p.w, p.h, p)) {
    // pequeño empujón para subir a un borde que casi alcanzamos (la vagoneta sube escalones de un bloque)
    let stepped = false;
    const maxUp = cart ? 17 : 4;
    if (cart || (p.vy >= -40 && !p.onGround)) for (let up = 1; up <= maxUp; up++)
      if (!rectSolid(nx, p.y - up, p.w, p.h) && !rectSolid(p.x, p.y - up, p.w, p.h) && !crusherAt(nx, p.y - up, p.w, p.h, p)) { p.y -= up; stepped = true; break; }
    if (!stepped) {
      const right = nx > p.x;
      nx = right ? Math.floor((nx + p.w) / TS) * TS - p.w : (Math.floor(nx / TS) + 1) * TS;
      if (fx) touchSides(p, right ? nx + p.w + 1 : nx - 1);
      if (cart && fx && p.vx > 20) hurtPlayer(p, nx + p.w + 6);
      p.vx = 0;
    }
  }
  const edge = p.dry ? 0 : W.camX - 2;                     // borde izquierdo de la pantalla
  nx = nx < edge && !rectSolid(edge, p.y, p.w, p.h) ? edge : nx;
  p.x = nx;

  // Movimiento vertical
  const prevBottom = p.y + p.h, wasGround = p.onGround, fallSpeed = p.vy;
  let ny = p.y + p.vy * dt;
  p.onGround = false; p.rideE = null;
  const l = Math.floor(p.x / TS), r = Math.floor((p.x + p.w - .001) / TS);
  if (p.vy < 0) {
    const ce = crusherAt(p.x, ny, p.w, p.h, p);
    if (ce && !rectSolid(p.x, ny, p.w, p.h)) { ny = ce.y + ce.h; p.vy = 0; if (fx) { p.sy = .8; p.sx = 1.18; Audio8.sfx('land'); } }
    else if (rectSolid(p.x, ny, p.w, p.h)) {
      // corrección de esquina: esquiva el borde en vez de darse un cabezazo
      let fixed = false;
      for (let d = 1; d <= 5 && !fixed; d++) for (const s of [-1, 1])
        if (!rectSolid(p.x + s * d, ny, p.w, p.h)) { p.x += s * d; fixed = true; break; }
      if (!fixed) {
        const ty = Math.floor(ny / TS);
        ny = (ty + 1) * TS; p.vy = 0;
        if (fx) headBump(p, ty);
      }
    }
  } else {
    const first = Math.floor((prevBottom - .01) / TS) + 1, last = Math.floor((ny + p.h) / TS);
    land: for (let ty = Math.max(first - 1, 0); ty <= last; ty++) {
      const top = ty * TS;
      if (top < prevBottom - .5 || top > ny + p.h) continue;
      let kind = 0, mush = -1, hit = [];
      for (let tx = l; tx <= r; tx++) {
        const t = tileAt(tx, ty);
        if (SOLID.has(t) || (ONEWAY.has(t) && p.drop <= 0)) { hit.push([tx, t]); if (!kind || tx === Math.floor((p.x + p.w / 2) / TS)) kind = t; }
        else if (t === T.MUSH) mush = tx;
      }
      if (mush >= 0 && !kind) {                            // seta
        const hold = inp.jump || p.pound === 2;
        ny = top - p.h; p.vy = -(p.pound === 2 ? PH.mushHold + 30 : hold ? PH.mushHold : PH.mush); p.pound = 0; p.jumping = false; p.airJump = true; p.sx = .7; p.sy = 1.35;
        if (fx) { Audio8.sfx('spring'); W.bumps.set(idx(mush, ty), .3); dustPuff(mush * TS + 8, top + 4, 8); }
        break;
      }
      if (!kind) continue;
      if (p.pound === 2 && fx) {                           // romper bloques frágiles
        const soft = hit.filter(([, t]) => t === T.CRACK || t === T.SOFT);
        for (const [tx, t] of hit) if (t === T.TNT) igniteTNT(tx, ty, .5);
        if (soft.length === hit.length) { for (const [tx] of soft) breakTile(tx, ty, 1); Audio8.sfx('pound'); shake(.25); break land; }
      }
      ny = top - p.h; p.vy = 0; p.onGround = true; p.ground = kind;
      if (fx) for (const [tx, t] of hit) { if (t === T.CRACK) touchCrack(tx, ty); if (t === T.TNT) igniteTNT(tx, ty, 1); }
      break;
    }
    if (!p.onGround) for (const e of W.ents) {              // prensas
      if (e.type !== 'crusher' || e.dead) continue;
      if (p.x + p.w > e.x + 1 && p.x < e.x + e.w - 1 && prevBottom <= e.y + 5 && ny + p.h >= e.y - .5) { ny = e.y - p.h; p.vy = 0; p.onGround = true; p.ground = T.ROCK; p.rideE = e; break; }
    }
    // plataformas móviles
    p.ride = -1;
    if (!p.onGround) for (let i = 0; i < W.moverDefs.length; i++) {
      const m = moverAt(W.moverDefs[i], now);
      if (p.x + p.w > m.x && p.x < m.x + m.w && prevBottom <= m.y + 4 && ny + p.h >= m.y - .5) {
        ny = m.y - p.h; p.vy = 0; p.onGround = true; p.ground = T.WOOD; p.ride = i; break;
      }
    }
    if (!p.onGround && wasGround && p.vy >= 0 && fallSpeed < 40) p.coyote = PH.coyote;
  }
  p.y = ny;
  if (p.onGround) {
    p.airJump = true; p.coyote = PH.coyote;
    if (!wasGround && fallSpeed > 90) {
      const k = Math.min(1, fallSpeed / 320);
      p.sx = 1 + .35 * k; p.sy = 1 - .32 * k;
      if (fx) { if (cart) burst(p.x + 6, p.y + p.h, 5, { col: ['#ffe27a', '#ffffff'], angle: 3.14, spread: 1.4, min: 20, max: 80, life: .2, glow: true }); else dustPuff(p.x + 5, p.y + 14, 4 + k * 8, 1 + k); Audio8.sfx('land'); }
    }
    if (p.pound === 2) { p.pound = 0; p.sx = 1.5; p.sy = .6; p.lock = .1; p.vx = 0; if (fx) { Audio8.sfx('pound'); shake(.4); dustPuff(p.x + 5, p.y + 14, 16, 2.2); shockwave(p); } }
    if (!cart && inp.down && inp.jumpP && ONEWAY.has(p.ground) && p.ride < 0) { p.drop = .22; p.y += 2; p.onGround = false; p.vy = 40; p.buf = 0; }
  }

  if (p.onGround && !cart && inp.down && fx) {
    if (p.shovel) digSand(p, dt);
    else if (p.ground === T.SAND && (W.shovelHint = (W.shovelHint || 0) - dt) <= 0) { W.shovelHint = 2.5; floatText(p.x + 5, p.y - 10, 'NECESITAS UNA PALA', '#ffe9b0'); }
  }

  // ¿Pegado a una pared?
  p.wall = 0;
  if (!cart && !p.onGround && dir && !p.pound && rectSolid(p.x + dir * 1.5, p.y + 2, p.w, p.h - 5)) p.wall = dir;
  if (!cart && !p.onGround && !p.wall) for (const s of [1, -1]) if (p.wallSide === s && rectSolid(p.x + s * 2.5, p.y + 2, p.w, p.h - 5)) p.wallT = Math.max(p.wallT, .02);

  // Fin de la vía: la vagoneta se estrella
  if (cart && W.cartEnd >= 0 && p.x + p.w / 2 >= W.cartEnd) crashCart(p);

  // Animación
  if (p.onGround && Math.abs(p.vx) > 8) {
    const before = Math.floor(p.dist / (cart ? 30 : 26));
    p.dist += Math.abs(p.vx) * dt;
    if (fx && Math.floor(p.dist / (cart ? 30 : 26)) !== before) {
      if (p.cart) { Audio8.sfx('cart'); if (Math.random() < .5) burst(p.x + 3 + Math.random() * 6, p.y + p.h, 2, { col: ['#ffe27a', '#ffffff'], angle: 3.4, spread: .7, min: 20, max: 70, g: 120, life: .18, size: 1, glow: true }); }
      else { Audio8.sfx('step'); dustPuff(p.x + 5 - p.face * 4, p.y + 14, 1); }
    }
  }
  p.sx += (1 - p.sx) * Math.min(1, dt * 11); p.sy += (1 - p.sy) * Math.min(1, dt * 11);
}

// El minero entra solo por la puerta (o sube a la vagoneta y se mete en el túnel)
function doorStep(p, dt) {
  p.animT += dt;
  const ex = W.exit, d = p.door || (p.door = { phase: 0, t: -(p.id || 0) * .35, x0: p.x, y0: p.y });
  d.t += dt;
  if (d.t < 0) return;
  const floorY = () => { for (let ty = Math.floor((p.y + p.h) / TS); ty < ROWS; ty++) { const t = tileAt(Math.floor((p.x + p.w / 2) / TS), ty); if (SOLID.has(t) || ONEWAY.has(t)) return ty * TS; } return LH; };
  const settle = () => {                                     // cae hasta el suelo y se queda pegado a él
    const fl = floorY();
    if (p.y + p.h < fl - .5) { p.vy = Math.min(p.vy + 900 * dt, 300); p.y = Math.min(p.y + p.vy * dt, fl - p.h); } else { p.vy = 0; p.y = fl - p.h; }
  };
  const cartKind = ex && ex.kind === 'cart';
  if (d.phase === 0) {                                       // camina hasta la puerta (o hasta la vagoneta)
    settle();
    const target = (ex ? ex.x : p.x) - p.w / 2 + (cartKind ? -40 : 0), dx = target - p.x;
    p.sx = p.sy = 1; p.wall = 0;
    const sp = Math.abs(dx) > 40 ? 118 : 78;
    if (Math.abs(dx) > 1.5) { p.face = Math.sign(dx); p.x += Math.sign(dx) * Math.min(Math.abs(dx), sp * dt); p.vx = Math.sign(dx) * sp; p.dist += sp * dt; if (Math.floor(p.dist / 22) !== Math.floor((p.dist - sp * dt) / 22)) Audio8.sfx('step'); }
    else { p.vx = 0; d.phase = 1; d.t = 0; d.x0 = p.x; d.y0 = p.y; if (!cartKind && !p.dry) Audio8.sfx('door'); }
  } else if (d.phase === 1) {
    if (cartKind) {                                          // salta dentro de la vagoneta
      const k = Math.min(1, d.t / .42);
      p.x = d.x0 + (ex.x - 27 - d.x0) * k; p.y = d.y0 - Math.sin(k * Math.PI) * 18 + k * 3;
      if (k >= 1) { d.phase = 2; d.t = 0; d.v = 20; d.inCart = true; Audio8.sfx('land'); shake(.25); }
    } else {                                                 // se da la vuelta y se adentra en la sombra
      p.face = 1; d.back = true; p.sx = p.sy = 1 - .26 * Math.min(1, d.t / .7); p.fade = Math.max(0, 1 - (d.t / .7) ** 2);     // se adentra en la puerta: más pequeño y más oscuro
      if (d.t > .7) { d.phase = 3; p.fade = 0; }
    }
  } else if (d.phase === 2) {                                // la vagoneta acelera hacia el túnel
    d.v += 240 * dt; p.x += d.v * dt; p.dist += d.v * dt; d.inCart = true;
    if (Math.floor(p.dist / 24) !== Math.floor((p.dist - d.v * dt) / 24)) Audio8.sfx('cart');
    if (p.x > ex.x - 4) p.fade = Math.max(0, 1 - (p.x - (ex.x - 4)) / 30);
    if (p.fade <= 0) d.phase = 3;
  }
}

function touchSides(p, px) {
  for (const oy of [2, p.h - 2]) {
    const tx = Math.floor(px / TS), ty = Math.floor((p.y + oy) / TS), t = tileAt(tx, ty);
    if (t === T.TNT) igniteTNT(tx, ty, 1);
    if (t === T.CRACK && !p.onGround) touchCrack(tx, ty);
  }
}
function headBump(p, ty) {
  const tx = Math.floor((p.x + p.w / 2) / TS), t = tileAt(tx, ty);
  p.sy = .8; p.sx = 1.18;
  if (t === T.VEIN) {
    W.tiles[idx(tx, ty)] = T.USED; W.bumps.set(idx(tx, ty), .2);
    Audio8.sfx('bonk'); popGems(tx * TS + 8, ty * TS - 4, 3);
  } else if (t === T.TNT) igniteTNT(tx, ty, 1);
  else if (t === T.CRACK) touchCrack(tx, ty);
  else if (t !== T.AIR) Audio8.sfx('land');
}

// Peligros de las casillas que toca el jugador
function tileHazard(p) {
  const box = { x: p.x + 1, y: p.y + 2, w: p.w - 2, h: p.h - 2 };
  for (let ty = Math.floor(box.y / TS); ty <= Math.floor((box.y + box.h) / TS); ty++)
    for (let tx = Math.floor(box.x / TS); tx <= Math.floor((box.x + box.w) / TS); tx++) {
      const t = tileAt(tx, ty), x = tx * TS, y = ty * TS;
      if (t === T.LAVA && overlap(box, { x, y: y + 6, w: TS, h: 10 })) return 'lava';
      if (t === T.WATER && overlap(box, { x, y: y + 7, w: TS, h: 9 })) return 'water';
      if (t === T.SPIKE && overlap(box, { x: x + 2, y: y + 7, w: 12, h: 9 })) return 'spike';
      if (t === T.CSPIKE && overlap(box, { x: x + 2, y, w: 12, h: 9 })) return 'spike';
      if (t === T.RSPIKE && rspikeLevel(p.dry ? p.simTime : W.time) === 2 && overlap(box, { x: x + 2, y: y + 6, w: 12, h: 10 })) return 'spike';
    }
  return null;
}

function hurtPlayer(p, fromX) {
  if (p.dead || p.inv > 0 || p.done || p.roll || p.derail) return;
  W.freeze = Math.max(W.freeze, .07); shake(.45);
  if (p.shield) {
    p.shield = false; p.inv = .6; Audio8.sfx('clank');
    if (p.cart) { p.vy = -150; p.onGround = false; p.jumping = false; }
    else { const away = fromX === undefined ? -p.face : Math.sign(p.x + 5 - fromX) || -p.face; p.vx = away * 125; p.vy = -215; p.lock = .24; p.pound = 0; p.ride = -1; p.onGround = false; p.jumping = false; }
    burst(p.x + 5, p.y + 6, 20, { col: ['#8fd0ff', '#ffffff'], min: 50, max: 160, life: .3, glow: true });
    return;
  }
  if (p.cart) { derailCart(p); return; }
  const away = fromX === undefined ? -p.face : Math.sign(p.x + 5 - fromX) || -p.face;
  p.vx = away * 125; p.vy = -215; p.lock = .24; p.pound = 0; p.ride = -1; p.onGround = false; p.jumping = false;
  p.hp--; p.inv = .85; p.hurtT = .35;
  if (p.hp <= 0) killPlayer(p);
  else { Audio8.sfx('hurt'); burst(p.x + 5, p.y + 6, 12, { col: ['#ff6a6a', '#ffd0d0'], min: 40, max: 130, life: .3 }); }
}
// Aplastado entre una prensa y el suelo o el techo: no hay escudo que valga
function crushed(p) {
  if (p.dead || p.done) return;
  floatText(p.x + 5, p.y - 8, '¡APLASTADO!', '#ff8a8a'); Audio8.sfx('slam');
  burst(p.x + 5, p.y + 7, 18, { col: ['#c8c4d8', '#8a8498', '#ff6a6a'], min: 30, max: 120, life: .35, size: 2 });
  p.shield = false; p.inv = 0; killPlayer(p);
}
function killPlayer(p) {
  if (p.dead || p.done) return;
  p.dead = true; p.deadT = 0; p.hp = 0; p.vy = -270; p.vx = -p.face * 40; p.pound = 0; p.ride = -1;
  p.y = Math.min(p.y, LH - 4);
  W.deaths++; shake(.7); W.freeze = Math.max(W.freeze, .12);
  Audio8.sfx('death');
  burst(p.x + 5, p.y + 7, 26, { col: ['#ff6a6a', '#ffcf6a', '#ffffff'], min: 40, max: 180, life: .4, glow: true });
}
// ============ ENEMIGOS, TRAMPAS Y OBJETOS ============
const ITEM_CHARS = { g: 'gem', r: 'ruby', '*': 'relic', h: 'heart', s: 'shield', j: 'boots', m: 'magnet', d: 'dynamite',
  o: 'coin', i: 'ingot', f: 'diamond', U: 'clock', p: 'shovel', n: 'feather', l: 'life' };
const MAGNETIC = new Set(['coin', 'gem', 'ruby', 'ingot', 'diamond', 'heart', 'dynamite']);
const TREASURE = { coin: 1, gem: 2, ruby: 5, ingot: 5, diamond: 20 };
const ENEMY_TYPES = new Set(['slime', 'bat', 'beetle', 'spider', 'rat', 'floater']);
const treasureAt = ch => TREASURE[ITEM_CHARS[ch]] || 0;

function spawnEntities(fromX) {
  const cut = W.fallCol * TS;
  W.ents = []; W.activeSign = null;
  for (const s of W.spawns) {
    const x = s.tx * TS, y = s.ty * TS, add = o => W.ents.push({ id: s.id, t: (s.id * .37) % 3, dead: false, ...o });
    if (ITEM_CHARS[s.ch]) {
      if (!W.taken.has(s.id) && x >= cut) add({ type: ITEM_CHARS[s.ch], item: true, x: x + 3, y: y + 3, w: 10, h: 11 });
    } else if (s.ch >= '1' && s.ch <= '4') {
      if (!W.taken.has(s.id) && x >= cut) add({ type: 'letter', spr: 'letter' + s.ch, n: +s.ch, item: true, x: x + 3, y: y + 2, w: 10, h: 12 });
    } else if (s.ch === 'H') {
      if (!W.taken.has(s.id) && x >= cut) add({ type: 'chest', x: x + 1, y: y + 6, w: 14, h: 10, open: false });
    } else if (s.ch === 'C') add({ type: 'check', x: x + 2, y: y - 4, w: 12, h: 20 });
    else if (s.ch === 'E') add({ type: 'exit', kind: W.def.k === 4 ? (W.def.floor === FLOORS.length - 1 ? 'final' : 'cart') : 'door', x: x + 2, y: y - 24, w: 28, h: 40 });
    else if (s.ch === 'N') add({ type: 'sign', x, y, w: 16, h: 16, text: W.signs.find(g => g.x === s.tx && g.y === s.ty).text });
    else if (x < fromX) continue;
    else if (s.ch === 'S') add({ type: 'slime', x: x + 2, y: y + 6, w: 12, h: 10, vx: -20, vy: 0, hop: 1 + (s.id % 3) * .5 });
    else if (s.ch === 'A') add({ type: 'bat', x: x + 1, y: y + 3, w: 14, h: 9, hx: x + 1, hy: y + 3, vx: 0, vy: 0 });
    else if (s.ch === 'K') add({ type: 'beetle', x: x + 1, y: y + 5, w: 15, h: 11, vx: -17, vy: 0, stun: 0 });
    else if (s.ch === 'W') add({ type: 'spider', x: x + 1, y: y + 1, w: 14, h: 10, top: y + 1, state: 0, wait: 0 });
    else if (s.ch === '!') add({ type: 'stalactite', x: x + 3, y, w: 10, h: 22, state: 0, vy: 0 });
    else if (s.ch === 'O') {                                // péndulo: la cadena cuelga siempre del techo
      let ty = s.ty; while (ty > 0 && !rawSolid(s.tx, ty - 1)) ty--;
      const ay = ty * TS, len = y - ay + 112;
      add({ type: 'ball', ax: x + 8, ay, len, amp: Math.min(1.12, Math.asin(Math.min(1, 101 / len))), x, y, w: 18, h: 18 });
    }
    else if (s.ch === 'Z' || s.ch === 'z') add({ type: 'saw', cx: x + 8, cy: y + 8, axis: s.ch === 'Z' ? 'x' : 'y', x, y, w: 16, h: 16 });
    else if (s.ch === 'F') {                                // llamarada: sube casi hasta el techo, no se salta ni con doble salto
      let ty = s.ty; while (ty > 0 && !rawSolid(s.tx, ty - 1)) ty--;
      add({ type: 'jet', x: x + 3, y, w: 10, h: 16, baseY: y + 16, reach: clamp(y + 16 - ty * TS, 128, 190), t: (s.tx % 7) * .3 });
    }
    else if (s.ch === 'R' || s.ch === 'Y') add({ type: 'roller', x, y, w: 24, h: 24, fired: false, back: s.ch === 'Y' });
    else if (s.ch === 'L') add({ type: 'bubble', x: x + 3, y: y + 8, w: 10, h: 10, base: y + 8, vy: 0, wait: (s.tx % 5) * .35 });
    else if (s.ch === 'e') add({ type: 'floater', x: x + 1, y: y + 2, w: 14, h: 12, bx: x + 1, by: y + 2 });     // medusa flotante: quieta en el aire, se pisa para rebotar
    else if (s.ch === 'a') add({ type: 'rat', x: x + 1, y: y + 8, w: 14, h: 8, vx: -36, vy: 0 });
    else if (s.ch === 'Q') {
      let gy = s.ty + 2; while (gy < ROWS && !rawSolid(s.tx, gy) && !rawSolid(s.tx + 1, gy)) gy++;
      add({ type: 'crusher', x, y, top: y, low: gy * TS - 32, dy: 0, w: 32, h: 32, ph: (s.id % 5) * .55 });
    }
    else if (s.ch === 'D') add({ type: 'turret', x, y, w: 16, h: 16, cd: .1 + (s.id % 3) * .18 });
    else if (s.ch === 'x') add({ type: 'rubble', x: x - 2, y: y + 3, w: 20, h: 13 });
    else if (s.ch === '_') {                                // estalactita larga que llega al techo: hay que agacharse, no se puede saltar
      let cy = s.ty; while (cy > 0 && !rawSolid(s.tx, cy - 1)) cy--;
      add({ type: 'cstal', x: x - 4, y: cy * TS, w: 24, h: y - cy * TS, cx: x + 8 });
    }
    else if (s.ch === 'J') {                                // bloque colgado de una cadena: se salta o se pasa agachado
      let cy = s.ty; while (cy > 0 && !rawSolid(s.tx, cy - 1)) cy--;
      add({ type: 'cblock', x, y, w: 16, h: 16, ay: cy * TS });
    }
    else if (s.ch === ':') add({ type: 'cbat', x, y: y - 12, base: y - 12, w: 14, h: 12 });
  }
}

function popGems(x, y, n, type = 'gem') {
  for (let i = 0; i < n; i++)
    W.ents.push({ type, item: true, popped: true, x: x - 5, y: y - 8, w: 10, h: 11, t: 0, vx: rnd(-55, 55), vy: rnd(-240, -170), life: 9 });
}
const SLIME_COL = {
  surface: ['#5fd35a', '#c2ff9e', '#2f8a3e'], mine: ['#5fd35a', '#c2ff9e', '#2f8a3e'], shroom: ['#b46aff', '#f0d4ff', '#6a2aa8'], crystal: ['#4fc8ff', '#d4f6ff', '#2468b8'],
  ice: ['#8fe8ff', '#f0ffff', '#3a9ad0'], ruins: ['#c8d44a', '#f4ffa0', '#7a8a26'], magma: ['#ff8a2a', '#ffe08a', '#b3401a'], abyss: ['#ff5fa0', '#ffd0e8', '#a01f66']
};

function stepWalker(e, dt, edges) {
  e.vy = Math.min(e.vy + 800 * dt, 300);
  let nx = e.x + e.vx * dt;
  if (rectSolid(nx, e.y, e.w, e.h - 1)) { e.vx = -e.vx; nx = e.x; }
  if (edges && e.ground) {
    const fx = e.vx > 0 ? nx + e.w : nx, t = tileAt(Math.floor(fx / TS), Math.floor((e.y + e.h + 4) / TS));
    if (!SOLID.has(t) && !ONEWAY.has(t)) { e.vx = -e.vx; nx = e.x; }
  }
  e.x = nx;
  const ny = e.y + e.vy * dt, ty = Math.floor((ny + e.h) / TS);
  e.ground = false;
  const under = [tileAt(Math.floor((e.x + 1) / TS), ty), tileAt(Math.floor((e.x + e.w - 1) / TS), ty)];
  if (e.vy > 0 && under.some(t => SOLID.has(t) || ONEWAY.has(t)) && e.y + e.h <= ty * TS + 3) { e.y = ty * TS - e.h; e.vy = 0; e.ground = true; }
  else e.y = ny;
}

function killEnemy(e, how) {
  if (e.dead) return;
  e.dead = true;
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  const col = { slime: SLIME_COL[W.def.theme].slice(0, 2), bat: ['#8057c4', '#3a2064'], beetle: ['#c2463f', '#e6e2f4'], spider: ['#635a86', '#ff3f55'], rat: ['#9a8a96', '#f0a0ae'], floater: SLIME_COL[W.def.theme].slice(0, 2) }[e.type];
  burst(cx, cy, 18, { col, min: 30, max: 140, life: .35, size: 3 });
  burst(cx, cy, 8, { col: '#ffffff', min: 60, max: 120, life: .12, glow: true });
  floatText(cx, cy - 10, how === 'pound' ? '¡CRAC!' : '¡POP!', '#ffe27a');
  popGems(cx, cy, e.type === 'beetle' ? 3 : e.type === 'rat' ? 1 : 2, 'coin');
}

function addTreasure(n) {
  W.treasure += n; G.treasure += n;
  while (G.treasure >= G.nextLife) { G.nextLife += 150; if (G.lives !== Infinity) G.lives = Math.min(9, G.lives + 1); Audio8.sfx('life'); G.banner = { text: '¡+1 VIDA POR TESORO!', t: 2 }; }
}
function collect(p, e) {
  e.dead = true;
  if (e.id !== undefined) W.taken.add(e.id);
  const cx = e.x + 5, cy = e.y + 5;
  const spark = col => burst(cx, cy, 10, { col: [col, '#ffffff'], min: 20, max: 80, g: 40, life: .25, glow: true });
  if (TREASURE[e.type]) {
    addTreasure(TREASURE[e.type]);
    if (e.type === 'coin') { Audio8.sfx('coin', W.combo++); W.comboT = 1.1; spark('#ffd23a'); }
    else if (e.type === 'gem') { Audio8.sfx('gem', W.combo++); W.comboT = 1.1; spark('#3ff2c8'); }
    else if (e.type === 'ruby') { Audio8.sfx('ruby'); spark('#ff4f7d'); floatText(cx, cy - 8, '+5', '#ff7a9d'); }
    else if (e.type === 'ingot') { Audio8.sfx('ruby'); spark('#ffd23a'); floatText(cx, cy - 8, '+5', '#ffe27a'); }
    else { Audio8.sfx('relic'); spark('#6fd8ff'); spark('#ffffff'); floatText(cx, cy - 8, '+20', '#aef0ff'); }
  }
  else if (e.type === 'relic') { W.relics++; Audio8.sfx('relic'); spark('#ffd23a'); spark('#fff7b8'); shake(.2); G.banner = { text: `¡ÍDOLO ENCONTRADO! ${W.relics}/${W.relicsTotal}`, t: 2.2 }; }
  else if (e.type === 'letter') {
    W.letters |= 1 << (e.n - 1); Audio8.sfx('letter'); spark('#fff19c'); floatText(cx, cy - 8, 'MINA'[e.n - 1], '#fff19c');
    if (W.letters === 15 && !W.lettersDone) { W.lettersDone = true; if (G.lives !== Infinity) G.lives = Math.min(9, G.lives + 1); Audio8.sfx('life'); G.banner = { text: '¡M-I-N-A! +1 VIDA', t: 2.6 }; burst(cx, cy, 30, { col: ['#fff19c', '#ffd23a', '#ffffff'], min: 40, max: 160, life: .5, glow: true }); }
  }
  else if (e.type === 'heart') { if (p.hp < 3) p.hp++; else if (G.lives !== Infinity) G.lives = Math.min(9, G.lives + 1); Audio8.sfx('heart'); spark('#ff4d5e'); floatText(cx, cy - 8, '+VIDA', '#ff8a94'); }
  else if (e.type === 'life') { if (e.id !== undefined) W.keep.add(e.id); if (G.lives !== Infinity) G.lives = Math.min(9, G.lives + 1); Audio8.sfx('life'); spark('#8affb0'); floatText(cx, cy - 10, '¡+1 VIDA!', '#a8ffc4'); }
  else {
    Audio8.sfx(e.type === 'clock' ? 'clock' : 'power'); spark('#8fd0ff');
    const names = { shield: 'ESCUDO', boots: 'DOBLE SALTO', magnet: 'IMÁN', dynamite: '3 CARTUCHOS (X)', clock: '¡TIEMPO DETENIDO!', shovel: 'PALA: ABAJO SOBRE LA ARENA', feather: 'PLUMA: CAES LENTO' };
    floatText(cx, cy - 10, names[e.type], '#aee8ff');
    if (e.type === 'shield') p.shield = true;
    if (e.type === 'boots') { p.boots = true; p.airJump = true; }
    if (e.type === 'magnet') p.magnet = 14;
    if (e.type === 'shovel') p.shovel = true;
    if (e.type === 'dynamite') p.dynamite = Math.min(9, p.dynamite + 3);
    if (e.type === 'clock') { W.freezeT = Math.max(W.freezeT, 7); G.banner = { text: 'EL DERRUMBE SE DETIENE', t: 2 }; }
    if (e.type === 'feather') p.feather = 14;
  }
}

function openChest(p, e) {
  e.open = true; if (e.id !== undefined) W.taken.add(e.id);
  Audio8.sfx('chest'); shake(.15);
  const cx = e.x + 7, cy = e.y;
  burst(cx, cy, 20, { col: ['#ffd23a', '#fff19c', '#ffffff'], angle: -1.57, spread: 1.1, min: 50, max: 170, g: 300, life: .5, glow: true });
  popGems(cx, cy, 6, 'coin'); popGems(cx, cy, 1, 'ruby'); popGems(cx, cy, 1, 'ingot');
  if (Math.random() < .5) W.ents.push({ type: pick(['heart', 'shield', 'magnet', 'feather', 'clock']), item: true, popped: true, x: cx - 5, y: cy - 8, w: 10, h: 11, t: 0, vx: rnd(-40, 40), vy: -230, life: 12 });
}

function throwDynamite(p, drop) {
  if (p.dynamite <= 0 || p.throwCd > 0) return;
  p.dynamite--; p.throwCd = .35;
  W.ents.push({ type: 'tnt', x: p.x + 2, y: p.y, w: 6, h: 9, t: 0, fuse: 1.05, vx: drop ? 0 : p.face * 150 + p.vx * .4, vy: drop ? 0 : -190 });
  Audio8.sfx('throw'); Audio8.sfx('fuse');
}

function blastEntities(x, y, r) {
  for (const e of W.ents) {
    if (e.dead) continue;
    const d = Math.hypot(e.x + e.w / 2 - x, e.y + e.h / 2 - y);
    if (d > r + 4) continue;
    if (ENEMY_TYPES.has(e.type)) killEnemy(e, 'pound');
    if (e.type === 'boulder') { e.dead = true; shatter(Math.floor(e.x / TS), Math.floor(e.y / TS), W.tileset.vein, 1.6); }
    if (e.type === 'stalactite' && !e.state) e.state = 1;
  }
  for (const p of activePlayers()) if (Math.hypot(p.x + 5 - x, p.y + 7 - y) < r - 12) hurtPlayer(p, x);
}

function shockwave(p) {
  for (const e of W.ents) {
    if (e.dead || !ENEMY_TYPES.has(e.type)) continue;
    if (Math.abs(e.x + e.w / 2 - (p.x + 5)) < 26 && Math.abs(e.y + e.h - (p.y + p.h)) < 14) killEnemy(e, 'pound');
  }
}

const near = e => e.x > W.camX - 64 && e.x < W.camX + CW + 48;
const rockCols = () => { const r = W.tileset.th.rock; return [r[0], r[1], r[2]]; };
function clearLine(x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
  for (let k = 1; k < n; k++) if (rawSolid(Math.floor(lerp(x0, x1, k / n) / TS), Math.floor(lerp(y0, y1, k / n) / TS))) return false;
  return true;
}

function updateEntities(dt) {
  const players = activePlayers(), lead = players.length ? Math.max(...players.map(p => p.x)) : 0;
  W.activeSign = null;
  for (const e of W.ents) {
    if (e.dead) continue;
    if (!near(e) && e.type !== 'ball' && e.type !== 'saw') continue;
    if ((e.cx ?? e.ax ?? e.x) > W.build - 2 && e.type !== 'exit') continue;          // aún no está montado
    e.t += dt;
    if (e.type !== 'exit' && e.type !== 'sign' && (e.cx ?? e.ax ?? e.x) < W.front - 8) { e.dead = true; continue; }
    switch (e.type) {
      case 'slime':
        if (e.ground && (e.hop -= dt) <= 0) { e.vy = -165; e.hop = 1.8; }
        stepWalker(e, dt, e.ground);
        break;
      case 'rat': stepWalker(e, dt, true); break;
      case 'floater': e.y = e.by + Math.sin(e.t * 2.2 + e.id) * 2.5; e.x = e.bx + Math.sin(e.t * 1.3 + e.id * 2) * 2; break;
      case 'crusher': {
        const ph = (e.t + e.ph) % 3.7, low = e.low;
        let y = e.top;
        if (ph < 1.7) y = e.top;
        else if (ph < 2.2) { y = e.top + Math.round(Math.sin(ph * 90) * 1.2); if (!e.warned) { e.warned = true; Audio8.sfx('crack'); } }
        else if (ph < 2.4) { y = lerp(e.top, low, (ph - 2.2) / .2); e.hit = false; }
        else if (ph < 2.95) { y = low; if (!e.hit) { e.hit = true; Audio8.sfx('slam'); shake(.35); dustPuff(e.x + 8, low + 32, 8, 1.6); dustPuff(e.x + 24, low + 32, 8, 1.6); } }
        else { y = lerp(low, e.top, (ph - 2.95) / .75); e.warned = false; }
        e.dy = y - e.y; e.y = y;
        break;
      }
      case 'turret': {
        e.cd -= dt;
        e.warn = e.cd < .4 && e.cd > 0;
        if (e.cd <= 0) { e.cd = 1.45; W.ents.push({ type: 'dart', x: e.x - 4, y: e.y + 6, w: 10, h: 3, vx: -118, t: 0 }); Audio8.sfx('dart'); burst(e.x, e.y + 7, 4, { col: ['#ffe27a', '#ffffff'], angle: 3.14, spread: .5, min: 20, max: 70, life: .12, size: 1, glow: true }); }
        break;
      }
      case 'dart':
        if (rectSolid(e.x + e.vx * dt, e.y, e.w, e.h)) { e.dead = true; burst(e.x, e.y + 1, 6, { col: ['#ffe27a', '#ffffff'], min: 20, max: 80, life: .15, size: 1, glow: true }); }
        else e.x += e.vx * dt;
        break;
      case 'cbat': e.x -= 24 * dt; e.y = e.base + Math.sin(e.t * 5) * 3; break;
      case 'wreck': {
        e.vy += 700 * dt; e.rot += e.vr * dt; e.life -= dt;
        const nx = e.x + e.vx * dt, ny = e.y + e.vy * dt;
        if (rectSolid(nx, e.y, e.w, e.h)) e.vx *= -.3; else e.x = nx;
        if (rectSolid(e.x, ny, e.w, e.h)) { e.vy = e.vy > 80 ? -e.vy * .35 : 0; e.vx *= .85; e.vr *= .8; } else e.y = ny;
        if (e.life <= 0 || e.y > LH) e.dead = true;
        break;
      }
      case 'beetle':
        if (e.stun > 0) { e.stun -= dt; const v = e.vx; e.vx = 0; stepWalker(e, dt); e.vx = v; }
        else stepWalker(e, dt, true);
        break;
      case 'bat': {
        const p = players.find(q => Math.abs(q.x - e.hx) < 84 && q.y > e.hy - 10);
        const tx = p ? p.x - 2 : e.hx + Math.sin(e.t * 1.3) * 26, ty = p ? p.y + 1 : e.hy + Math.sin(e.t * 3.1) * 9;
        const sp = p ? 46 : 60, dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;
        e.vx = lerp(e.vx, dx / d * Math.min(sp, d * 4), dt * 3); e.vy = lerp(e.vy, dy / d * Math.min(sp, d * 4), dt * 3);
        e.x += e.vx * dt; e.y += e.vy * dt;
        if (p && !e.seen) Audio8.sfx('bat');
        e.seen = !!p;
        break;
      }
      case 'spider': {
        if (e.state === 0 && players.some(p => Math.abs(p.x + 5 - (e.x + 7)) < 34 && p.y > e.y)) e.state = 1;
        else if (e.state === 1) { e.y += 125 * dt; if (solidPx(e.x + 7, e.y + e.h + 3) || e.y > e.top + 70) { e.state = 2; e.wait = .7; } }
        else if (e.state === 2) { if ((e.wait -= dt) <= 0) e.state = 3; }
        else if (e.state === 3) { e.y -= 34 * dt; if (e.y <= e.top) { e.y = e.top; e.state = 4; e.wait = .8; } }
        else if (e.state === 4 && (e.wait -= dt) <= 0) e.state = 0;
        break;
      }
      case 'stalactite':
        if (e.state === 0 && players.some(p => p.x + 5 - (e.x + 5) > -30 && p.x + 5 - (e.x + 5) < 16 && p.y > e.y)) { e.state = 1; e.wait = .34; Audio8.sfx('crack'); }
        else if (e.state === 1) { if ((e.wait -= dt) <= 0) e.state = 2; }
        else if (e.state === 2) {
          e.vy += 760 * dt; e.y += e.vy * dt;
          for (const q of W.ents) if (!q.dead && ENEMY_TYPES.has(q.type) && overlap(e, q)) {          // las estalactitas que caen también dañan a los enemigos
            killEnemy(q, 'pound'); e.dead = true; Audio8.sfx('crumble'); shake(.15);
            burst(e.x + 5, e.y + e.h - 3, 14, { col: [W.tileset.th.rock[1], W.tileset.th.rock[2], '#f0e0d0'], min: 30, max: 120, life: .3, size: 3 });
            break;
          }
          if (e.dead) break;
          if (solidPx(e.x + 5, e.y + e.h) || e.y > LH) {
            e.dead = true; Audio8.sfx('crumble'); shake(.2);
            burst(e.x + 5, e.y + e.h - 3, 16, { col: [W.tileset.th.rock[1], W.tileset.th.rock[2], '#f0e0d0'], min: 30, max: 130, life: .3, size: 3 });
          }
        }
        break;
      case 'ball': {
        const a = Math.sin(e.t * 1.75) * e.amp;
        e.x = e.ax + Math.sin(a) * e.len - 9; e.y = e.ay + Math.cos(a) * e.len - 9;
        break;
      }
      case 'saw': {
        const o = Math.sin(e.t * 1.6) * 46;
        e.x = e.cx - 8 + (e.axis === 'x' ? o : 0); e.y = e.cy - 8 + (e.axis === 'y' ? o : 0);
        if (Math.random() < dt * 14 && near(e)) burst(e.x + 8, e.y + 17, 1, { col: ['#ffe27a', '#ffffff'], angle: -1.57, spread: 1.2, min: 30, max: 90, life: .15, size: 1, glow: true });
        break;
      }
      case 'jet': {
        const ph = e.t % 2.8, was = e.on;
        e.warn = ph > 1.25 && ph < 1.75; e.on = ph >= 1.75;
        if (e.on && !was && near(e)) Audio8.sfx('fire');
        if (e.warn && Math.random() < dt * 25) burst(e.x + 5, e.baseY - 4, 1, { col: ['#ffb02e', '#ff6a1f'], angle: -1.57, spread: .5, min: 30, max: 70, life: .25, glow: true });
        if (e.on && Math.random() < dt * 60) burst(e.x + 5, e.baseY - rnd(10, e.reach), 1, { col: ['#ffd36a', '#ff6a1f'], angle: -1.57, spread: .8, min: 20, max: 80, g: -60, life: .25, glow: true });
        break;
      }
      case 'roller':
        if (e.back && !e.fired && lead > e.x + 2 * TS) {         // viene desde atrás, por donde acabas de pasar
          e.fired = true;
          let x0 = Math.max(W.camX - 30, W.front + 24), y0 = e.y - 3 * TS;
          for (let k = 0; k < 12; k++) { if (!rectSolid(x0, y0, 22, 22)) break; x0 += TS; }
          W.ents.push({ type: 'boulder', x: x0, y: y0, w: 22, h: 22, t: 0, vx: 108, vy: 0, rot: 0 });
          Audio8.sfx('rumble'); shake(.35); G.banner = { text: '¡UNA ROCA VIENE POR DETRÁS!', t: 1.8 };
        } else if (!e.back && !e.fired && lead > e.x - 12 * TS) {
          e.fired = true;
          W.ents.push({ type: 'boulder', x: e.x + 3 * TS, y: e.y - 3 * TS, w: 22, h: 22, t: 0, vx: -62, vy: 0, rot: 0 });
          Audio8.sfx('rumble'); shake(.35);
        }
        break;
      case 'boulder': {
        e.vy = Math.min(e.vy + 700 * dt, 340); e.rot += e.vx / 13 * dt;
        const nx = e.x + e.vx * dt;
        if (rectSolid(nx, e.y, e.w, e.h - 8)) {
          e.dead = true; Audio8.sfx('crumble'); shake(.3);
          burst(e.x + 11, e.y + 11, 30, { col: rockCols(), min: 30, max: 150, life: .4, size: 4 });
          break;
        }
        e.x = nx;
        const ny = e.y + e.vy * dt, ty = Math.floor((ny + e.h) / TS);
        if (e.vy > 0 && [3, 11, 19].some(o => solidAt(Math.floor((e.x + o) / TS), ty) || tileAt(Math.floor((e.x + o) / TS), ty) === T.WOOD)) {
          if (e.vy > 120) { Audio8.sfx('land'); shake(.18); dustPuff(e.x + 11, ty * TS, 8, 1.5); }
          e.y = ty * TS - e.h; e.vy = e.vy > 140 ? -e.vy * .28 : 0;
          if (Math.random() < dt * 14) dustPuff(e.x + 18, e.y + 22, 2);
        } else e.y = ny;
        if (e.y > LH + 30) e.dead = true;
        break;
      }
      case 'bubble':
        if (e.wait > 0) { e.wait -= dt; e.hidden = true; }
        else {
          if (e.hidden !== false) { e.hidden = false; e.vy = -315; burst(e.x + 5, e.base, 8, { col: ['#ffd36a', '#ff6a1f'], angle: -1.57, spread: .9, min: 30, max: 100, life: .25, glow: true }); }
          e.vy += 620 * dt; e.y += e.vy * dt;
          if (Math.random() < dt * 30) burst(e.x + 5, e.y + 5, 1, { col: ['#ffb02e', '#ff5a12'], min: 5, max: 20, g: 60, life: .2, glow: true });
          if (e.vy > 0 && e.y >= e.base) { e.y = e.base; e.wait = 1.5; e.hidden = true; }
        }
        break;
      case 'tnt': {
        e.vy += 620 * dt;
        const nx = e.x + e.vx * dt, ny = e.y + e.vy * dt;
        if (rectSolid(nx, e.y, e.w, e.h)) e.vx *= -.4; else e.x = nx;
        if (rectSolid(e.x, ny, e.w, e.h)) { e.vy = e.vy > 90 ? -e.vy * .3 : 0; e.vx *= .6; } else e.y = ny;
        if (Math.random() < dt * 30) burst(e.x + 3, e.y - 1, 1, { col: ['#fff3b0', '#ff9a2a'], min: 10, max: 40, life: .15, size: 1, glow: true });
        const hit = W.ents.some(o => !o.dead && ENEMY_TYPES.has(o.type) && overlap(o, e));
        if (e.t > e.fuse || hit) { e.dead = true; explode(e.x + 3, e.y + 4, 46); }
        break;
      }
      case 'sign':
        if (players.some(p => Math.abs(p.x + 5 - (e.x + 8)) < 30 && Math.abs(p.y - e.y) < 40)) W.activeSign = e;
        break;
    }
    if (e.popped && e.t > .5 && players.length) {          // las gemas sueltas vuelan hacia el minero
      const q = players.reduce((a, b) => Math.hypot(a.x - e.x, a.y - e.y) < Math.hypot(b.x - e.x, b.y - e.y) ? a : b);
      const k = Math.min(1, (e.t - .5) * 2.5);
      e.x = lerp(e.x, q.x, dt * 14 * k); e.y = lerp(e.y, q.y, dt * 14 * k);
    } else if (e.popped) {
      e.life -= dt; e.vy = Math.min(e.vy + 620 * dt, 300);
      const nx = e.x + e.vx * dt, ny = e.y + e.vy * dt;
      if (rectSolid(nx, e.y, e.w, e.h)) e.vx *= -.6; else e.x = nx;
      if (rectSolid(e.x, ny, e.w, e.h)) { e.vy = e.vy > 80 ? -e.vy * .45 : 0; e.vx *= .8; } else e.y = ny;
      if (e.life <= 0 || e.y > LH) e.dead = true;
    }
    if (e.item && !e.popped && MAGNETIC.has(e.type)) {          // imán: atrae el tesoro cercano si hay línea libre
      const p = players.find(q => q.magnet > 0 && Math.hypot(q.x + 5 - e.x - 5, q.y + 7 - e.y - 5) < 100 && clearLine(e.x + 5, e.y + 5, q.x + 5, q.y + 7));
      if (p) {
        const dx = p.x + 5 - e.x - 5, dy = p.y + 7 - e.y - 5, d = Math.hypot(dx, dy) || 1, sp = 140 + (100 - d) * 3.2;
        e.x += dx / d * Math.min(sp * dt, d); e.y += dy / d * Math.min(sp * dt, d);
        if (Math.random() < dt * 25) burst(e.x + 5, e.y + 5, 1, { col: ['#ff7a8a', '#ffffff'], min: 5, max: 20, life: .18, size: 1, glow: true });
      }
    }
  }
  W.ents = W.ents.filter(e => !e.dead);
}

// Contacto entre jugadores y todo lo demás
function interact(p, inp) {
  if (p.dead || p.done || p.roll) return;
  if (inp.actP) throwDynamite(p, inp.down);
  const hz = tileHazard(p);
  if (hz === 'lava') { Audio8.sfx('splash'); burst(p.x + 5, p.y + 12, 24, { col: ['#ffd36a', '#ff6a1f', '#ff3a12'], angle: -1.57, spread: 1, min: 40, max: 170, life: .4, glow: true }); killPlayer(p); return; }
  if (hz === 'water') { Audio8.sfx('splash'); burst(p.x + 5, p.y + p.h - 2, 24, { col: ['#ffffff', '#9fe8ff', '#56c4f4'], angle: -1.57, spread: 1, min: 40, max: 170, life: .4 }); killPlayer(p); return; }
  if (hz === 'spike') hurtPlayer(p);
  if (p.y > LH + 16 || p.x + p.w < W.front - 4 || p.x + p.w < W.camX - 6) { p.shield = false; killPlayer(p); return; }

  for (const e of W.ents) {
    if (e.dead) continue;
    switch (e.type) {
      case 'slime': case 'bat': case 'beetle': case 'spider': case 'floater': {
        if (!overlap(p, e)) break;
        const above = (p.vy > 30 || p.pound === 2) && p.y + p.h - e.y < 9;
        if (e.type === 'beetle' && e.stun > 0 && p.pound !== 2) { if (above) { p.vy = -200; p.airJump = true; e.stun = 2.6; } break; }
        if (above) {
          if (e.type === 'beetle' && p.pound !== 2) { e.stun = 2.6; Audio8.sfx('clank'); floatText(e.x + 7, e.y - 8, '¡ATURDIDO!', '#d8d4f0'); }
          else { killEnemy(e, p.pound === 2 ? 'pound' : 'stomp'); Audio8.sfx('stomp'); }
          W.freeze = Math.max(W.freeze, .055); shake(.18);
          if (p.pound === 2) { p.pound = 0; p.vy = -250; } else p.vy = inp.jump ? -335 : -225;
          p.airJump = true; p.jumping = false; p.sx = .8; p.sy = 1.22;
        } else hurtPlayer(p, e.x + e.w / 2);
        break;
      }
      case 'stalactite': if (e.state === 2 && overlap(p, e)) { hurtPlayer(p, e.x + 5); e.dead = true; } break;
      case 'chest': if (!e.open && overlap(p, e)) openChest(p, e); break;
      case 'crusher': if (e.dy > .25 && overlap(p, { x: e.x + 2, y: e.y + 6, w: e.w - 4, h: e.h - 6 })) crushed(p); break;      // solo mata si te aplasta
      case 'dart': if (overlap(p, e)) { e.dead = true; hurtPlayer(p, e.x + 5); burst(e.x, e.y, 8, { col: ['#ffe27a', '#ffffff'], min: 30, max: 90, life: .2, size: 1, glow: true }); } break;
      case 'rubble': if (overlap(p, e)) { e.dead = true; hurtPlayer(p, e.x + 10); Audio8.sfx('crumble'); shake(.3); burst(e.x + 10, e.y + 6, 24, { col: rockCols(), min: 40, max: 160, life: .4, size: 3 }); } break;
      case 'beam': if (overlap(p, e)) hurtPlayer(p, e.x + 12); break;
      case 'cstal': {
        const top = Math.max(p.y, e.y), bot = Math.min(p.y + p.h, e.y + e.h);
        if (bot > top) { const hw = 3 + 9 * (1 - (top - e.y) / e.h) ** 1.15; if (p.x + p.w > e.cx - hw + 1 && p.x < e.cx + hw - 1) hurtPlayer(p, e.cx); }
        break;
      }
      case 'cblock': if (overlap(p, { x: e.x + 1, y: e.y + 1, w: e.w - 2, h: e.h - 1 })) hurtPlayer(p, e.x + 8); break;
      case 'cbat': if (overlap(p, e)) { e.dead = true; hurtPlayer(p, e.x + 7); burst(e.x + 7, e.y + 6, 14, { col: ['#8057c4', '#3a2064', '#ffffff'], min: 30, max: 120, life: .3, size: 2 }); } break;
      case 'ball': if (Math.hypot(p.x + 5 - (e.x + 9), p.y + 7 - (e.y + 9)) < 14) hurtPlayer(p, e.x + 9); break;
      case 'saw': if (Math.hypot(p.x + 5 - (e.x + 8), p.y + 7 - (e.y + 8)) < 14) hurtPlayer(p, e.x + 8); break;
      case 'jet': if (e.on && overlap(p, { x: e.x, y: e.baseY - e.reach, w: 10, h: e.reach - 2 })) hurtPlayer(p, e.x + 5); break;
      case 'bubble': if (!e.hidden && overlap(p, { x: e.x + 1, y: e.y + 1, w: 8, h: 8 })) hurtPlayer(p, e.x + 5); break;
      case 'boulder': if (Math.hypot(p.x + 5 - (e.x + 11), p.y + 7 - (e.y + 11)) < 16) hurtPlayer(p, e.x + 11); break;
      case 'check':
        if (p.x + p.w >= e.x && e.tx === undefined && W.check.x < e.x - 4 && Math.abs(p.y - e.y) < 90) {
          W.check = { x: e.x - 2, y: e.y + 4, id: e.id }; snapCheck();
          p.hp = 3; Audio8.sfx('check'); floatText(e.x + 6, e.y - 6, '¡PUNTO DE CONTROL!', '#ffe27a');
          burst(e.x + 6, e.y + 4, 24, { col: ['#ffe27a', '#ffb02e', '#ffffff'], min: 20, max: 110, g: 60, life: .45, glow: true });
        }
        break;
      case 'exit': {                                     // con vagoneta basta pisar la vía para que se monte sola
        const zone = e.kind === 'cart' ? { x: e.x + 14 - 84, y: e.y + 8, w: 90, h: 38 } : { x: e.x + 8, y: e.y + 8, w: 12, h: 32 };
        if (overlap(p, zone)) reachExit(p, e);
        break;
      }
      default: if (e.item && (!e.popped || e.t > .28) && overlap(p, e)) collect(p, e);
    }
  }
}

// ---------- Dibujo ----------
// Babosa: cúpula de gelatina con núcleo, burbujas y ojos que miran hacia donde va
function drawSlime(ctx, cx, bottom, sx, sy, face = -1, t = 0, air = false) {
  const [c, lite, dark] = SLIME_COL[W.def.theme], w = 16 * sx, h = Math.max(7, Math.round(12 * sy));
  const hw = j => Math.max(2, Math.round(w / 2 * Math.sqrt(Math.max(0, 1 - Math.pow((j + .2) / h, 2.3))) * (j === 0 ? .94 : 1)));
  const r = (i, j, pw, ph, col) => { ctx.fillStyle = col; ctx.fillRect(cx + i, bottom - j - ph, pw, ph); };
  for (let j = 0; j < h; j++) r(-hw(j) - 1, j, hw(j) * 2 + 2, 1, INK);
  r(-hw(h - 1) + 1, h, Math.max(2, hw(h - 1) * 2 - 2), 1, INK);
  for (let j = 0; j < h; j++) {
    const a = hw(j);
    r(-a, j, a * 2, 1, j < 2 ? dark : c);
    if (j >= 2 && j < h - 1) { r(-a, j, 1, 1, dark); r(a - 1, j, 1, 1, lite); }
  }
  for (let j = 2; j < h * .55; j++) { const a = Math.round(hw(j) * .5 * (1 - j / h)); r(-a, j, a * 2, 1, dark); }     // núcleo
  for (let k = 0; k < 2; k++) { const f = (t * (.35 + k * .2) + k * .5) % 1; r((k ? 3 : -5), 2 + Math.floor(f * (h - 6)), 1, 1, lite); }
  r(-hw(h - 3) + 2, h - 3, 4, 1, lite); r(-hw(h - 4) + 1, h - 5, 1, 2, lite); r(-hw(h - 3) + 3, h - 2, 2, 1, '#ffffff');
  const ey = Math.round(h * .38), look = face > 0 ? 1 : -1;
  for (const ex of [-4, 2]) { r(ex + look, ey, 3, 4, INK); r(ex + look, ey + 1, 3, 2, '#ffffff'); r(ex + look + (look > 0 ? 1 : 0), ey + 1, 2, 2, INK); r(ex + look + (look > 0 ? 1 : 0), ey + 2, 1, 1, '#ffffff'); }
  if (air) r(look - 1, ey - 2, 3, 2, INK); else r(look - 1, ey - 1, 3, 1, dark);
}

function drawStalactite(ctx, x, y) {
  const th = W.tileset.th;
  for (let j = 0; j < 24; j++) {
    const hw = Math.max(1, Math.round(7 * Math.pow(1 - j / 24, 1.2)));
    ctx.fillStyle = th.rock[4]; ctx.fillRect(x - hw - 1, y + j, hw * 2 + 2, 1);
    ctx.fillStyle = th.rock[1]; ctx.fillRect(x - hw, y + j, hw * 2, 1);
    ctx.fillStyle = th.rock[2]; ctx.fillRect(x - hw, y + j, Math.max(1, hw >> 1), 1);
  }
  ctx.fillStyle = th.rock[4]; ctx.fillRect(x, y + 24, 1, 1);
}

function drawCheckpoint(ctx, x, feet, on) {
  const r = (i, j, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + i, feet + j, w, h); };
  r(-4, -3, 9, 3, INK); r(-3, -2, 7, 2, '#8b8798');
  r(-2, -31, 5, 29, INK); r(-1, -30, 3, 28, '#a8693a'); r(-1, -30, 1, 28, '#d9995a');
  r(-2, -34, 5, 4, INK); r(-1, -33, 3, 2, '#ffe27a');
  for (let k = 0; k < 14; k++) {                                    // banderín ondeante
    const wave = on ? Math.round(Math.sin(W.time * 7 - k * .55) * 1.6 * k / 14) : Math.round(k * .45);
    const h = Math.max(2, 10 - Math.floor(k * .55));
    r(2 + k, -29 + wave + Math.floor((10 - h) / 2) - 1, 1, h + 2, INK);
    r(2 + k, -29 + wave + Math.floor((10 - h) / 2), 1, h, on ? (k % 5 < 3 ? '#ffd23a' : '#ff9a2a') : '#7d7194');
  }
  r(-7, -24, 6, 9, INK); r(-6, -23, 4, 7, on ? '#ffcf5a' : '#4a3f5c'); r(-5, -22, 2, 4, on ? '#fff8d0' : '#6a5f7c');
}

// Arco de sillares de la salida (uno por tema)
const archCache = {};
function exitArch(th) {
  if (archCache[W.def.theme]) return archCache[W.def.theme];
  const [base, mid, light, dark] = th.rock;
  return (archCache[W.def.theme] = pixelSprite(46, 48, (i, j) => {
    const dx = i - 22.5, dy = j - 22, top = dy < 0, r = top ? Math.hypot(dx, dy) : Math.abs(dx);
    if (r > 22 || r <= 14) return null;
    const key = top && r > 14 && Math.abs(dx) < 3.6 && dy < -14;                     // dovela central
    if (key) return Math.abs(dx) > 2.6 || r > 21 ? '#8a5a12' : dx < 0 ? '#ffe27a' : '#e8a82a';
    const seam = top ? Math.abs(((Math.atan2(dy, dx) / (Math.PI / 7)) % 1 + 1) % 1 - .5) > .44 : j % 9 === 4;
    if (seam) return dark;
    const block = top ? Math.floor(Math.atan2(dy, dx) / (Math.PI / 7)) : Math.floor((j - 4) / 9);
    if (r > 20.6 || (!top && j % 9 === 5)) return light;
    if (r < 15.4) return dark;
    return ((i * 5 + j * 11) % 23 === 0) ? dark : block & 1 ? mid : base;
  }));
}

function drawExit(ctx, x, y, e) {
  const kind = e ? e.kind : 'door', last = kind === 'final', cartExit = kind === 'cart', cx = x + 14, floor = y + 40, top = floor - 47;
  const r = (i, j, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(cx + i, floor + j, w, h); };
  // hueco iluminado
  ctx.save(); ctx.beginPath(); ctx.moveTo(cx - 15, floor); ctx.lineTo(cx - 15, top + 23); ctx.arc(cx, top + 23, 15, Math.PI, 0); ctx.lineTo(cx + 15, floor); ctx.clip();
  const g = ctx.createLinearGradient(0, top + 8, 0, floor);
  if (cartExit) { g.addColorStop(0, '#05020a'); g.addColorStop(.6, '#120818'); g.addColorStop(1, '#2a1230'); }
  else if (last) { g.addColorStop(0, '#8fd2ff'); g.addColorStop(.65, '#ffeec0'); g.addColorStop(1, '#ffd58a'); }
  else { g.addColorStop(0, '#fffbe6'); g.addColorStop(.6, '#ffd97a'); g.addColorStop(1, '#f59a36'); }
  ctx.fillStyle = g; ctx.fillRect(cx - 16, top, 32, 48);
  if (last) {                                                        // el exterior: sol y colinas
    ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(cx + 5, floor - 26, 5, 0, 6.29); ctx.fill();
    for (let i = -15; i < 15; i++) { const h1 = 13 + Math.sin(i * .24 + 1) * 4, h2 = 7 + Math.sin(i * .31 + 4) * 3; r(i, -Math.round(h1), 1, Math.round(h1), '#6fb45a'); r(i, -Math.round(h2), 1, Math.round(h2), '#3f8440'); }
  } else if (cartExit) {                                              // el túnel se pierde en la oscuridad
    for (let k = 0; k < 6; k++) { r(-9 + k, -2 - k * 5, 18 - k * 2, 1, '#43304c'); r(-9 + k, -4 - k * 5, 2, 2, '#5a4062'); r(7 - k, -4 - k * 5, 2, 2, '#5a4062'); }
    for (let k = 0; k < 4; k++) r(-1, -8 - k * 7, 2, 2, `rgba(255,190,110,${.5 - k * .12})`);
  } else for (let k = 0; k < 5; k++) { r(-12 + k * 2, -3 - k * 4, 24 - k * 4, 2, '#fff0b8'); r(-12 + k * 2, -1 - k * 4, 24 - k * 4, 2, 'rgba(150,80,20,.55)'); }   // escalera
  if (!cartExit) for (let k = 0; k < 6; k++) r(-12 + (k * 11) % 24, -4 - Math.floor((W.time * 16 + k * 13) % 36), 1, 2, 'rgba(255,255,255,.85)');
  ctx.restore();
  const railOn = k => SOLID.has(rawTile(Math.floor((e.x + 14 + k) / TS), Math.round(floor / TS)));   // la vía cae con el suelo
  if (cartExit) {                                                     // vía hasta la boca del túnel
    for (let k = -11; k <= 1; k++) if (railOn(k * 8 + 1)) r(k * 8 - 2, -3, 6, 3, '#6e4222');
    for (let k = -90; k < 14; k += 8) if (railOn(k + 4)) { r(k, -5, 8, 2, INK); r(k, -5, 8, 1, '#c4c6dc'); r(k, -3, 8, 1, '#6d6a80'); }
  }
  ctx.drawImage(exitArch(W.tileset.th), cx - 23, top);
  r(-24, -3, 10, 3, INK); r(14, -3, 10, 3, INK); r(-23, -2, 8, 2, W.tileset.th.rock[2]); r(15, -2, 8, 2, W.tileset.th.rock[2]);
  // cartel colgado
  const sway = Math.round(Math.sin(W.time * 1.8));
  for (const ox of [-15, 14]) for (let k = 0; k < 3; k++) r(ox + (k ? sway : 0), -53 + k * 3, 1, 2, '#9a96ac');
  r(-23 + sway, -68, 46, 15, INK); r(-22 + sway, -67, 44, 13, '#b07440'); r(-22 + sway, -67, 44, 2, '#e0a866'); r(-22 + sway, -56, 44, 2, '#6e4024');
  r(-21 + sway, -62, 2, 2, '#e6e8f6'); r(19 + sway, -62, 2, 2, '#e6e8f6');
  drawText(ctx, cartExit ? (W.def.floor === 0 ? 'MINA' : 'BAJAR') : 'SALIDA', cx + sway, floor - 64, { align: 'center', color: '#fff3c0', outline: '#4a2412' });
  if (cartExit && !G.players.some(p => p.door && p.door.inCart) && railOn(-22)) drawCartRig(ctx, cx - 22, floor, 0);        // la vagoneta espera en la vía
}

// haces de luz que salen de la puerta (se pintan sobre la oscuridad)
function drawExitRays(ctx) {
  for (const e of W.ents) {
    if (e.type !== 'exit' || e.kind === 'cart') continue;
    const cx = Math.round(e.x - W.camX) + 14, cy = Math.round(e.y) + 24;
    if (cx < -90 || cx > CW + 90 || W.reveal[clamp(Math.floor((e.x + e.w / 2) / TS), 0, W.w - 1) + W.w * (ROWS - 1)] <= .7) continue;
    const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, 78);
    g.addColorStop(0, 'rgba(255,230,150,.2)'); g.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = g;
    for (let k = 0; k < 7; k++) {
      const a = k / 7 * 6.283 + W.time * .25, w = .17 + Math.sin(W.time * 1.7 + k * 2) * .05;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 78, a, a + w); ctx.fill();
    }
  }
}

// Estalactita larga (la base ancha cuelga del techo y acaba en punta) y bloque colgante, con los colores de la roca del nivel
const floaterCache = {};
function floaterSprite(theme, f) {                           // medusa de cueva: cúpula luminosa con cuatro tentáculos que ondulan
  const [c, hi, dk] = SLIME_COL[theme] || SLIME_COL.mine;
  return pixelSprite(14, 14, (i, j) => {
    const dx = i + .5 - 7, dy = j + .5 - 5.5;
    if (j <= 8 && dx * dx / 36 + (dy + 1) * (dy + 1) / 30 <= 1) {
      if (j === 3 && Math.abs(dx) < 3) return '#ffffff';
      if ((j === 5 || j === 6) && (Math.abs(dx - 2.4) < 1 || Math.abs(dx + 2.4) < 1)) return '#2a0a38';
      return dy < -2 ? hi : dy > 1.5 ? dk : c;
    }
    if (j >= 9 && j < 14) for (const cx of [2, 5, 8, 11]) if (i === cx + (((j + f) >> 1) & 1)) return j > 11 ? dk : c;
    return null;
  });
}
const stalCache = {}, hangBlock = {};
function stalSprite(h, rock) {
  const [base, mid, light, dark, edge] = rock;
  return pixelSprite(24, Math.max(8, h), (i, j) => {
    const t = j / h, hw = 2.2 + 9.8 * Math.pow(1 - t, 1.12) + Math.sin(j * .55) * .5, d = i + .5 - 12;
    if (Math.abs(d) > hw) return null;
    if (j < 1 || Math.abs(d) > hw - 1.1) return edge;
    if (j > h - 4) return light;
    if (d > hw * .3) return j % 17 < 2 ? edge : dark;
    if (d < -hw * .35) return j % 17 < 2 ? mid : Math.abs(d) < hw - 2.6 ? light : mid;
    return j % 17 < 2 ? dark : (i * 3 + j) % 11 === 0 ? mid : base;
  });
}
function hangBlockSprite(rock) {
  const [base, mid, light, dark, edge] = rock;
  return pixelSprite(16, 16, (i, j) => {
    if (i === 0 || j === 0 || i === 15 || j === 15) return edge;
    if (j === 1 || i === 1) return light;
    if (i === 14 || j === 14) return dark;
    if ((j >= 4 && j <= 5) || (j >= 10 && j <= 11)) return (i === 2 || i === 13) ? '#e6e8f6' : j % 2 ? '#3c3f58' : '#6e728f';        // flejes de hierro
    return (i * 7 + j * 3) % 13 === 0 ? mid : base;
  });
}

function drawEntity(ctx, e) {
  const x = Math.round(e.x - W.camX), y = Math.round(e.y);
  if (x > CW + 40 || x < -60) { if (e.type !== 'ball') return; }
  if (e.item) {
    const bob = e.popped ? 0 : Math.round(Math.sin(e.t * 3.5) * 2);
    const spr = SPR.item[e.spr || e.type];
    if (e.popped && e.life < 2 && Math.floor(e.life * 10) % 2) return;
    if (e.type === 'gem' || e.type === 'ruby' || e.type === 'coin') {
      const sw = Math.max(3, Math.round(spr.width * Math.abs(Math.cos(e.t * 2.4)) * .55 + spr.width * .45));
      ctx.drawImage(spr, x + 5 - Math.round(sw / 2), y + bob, sw, spr.height);
      if ((e.t % 1.7) < .14) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 7, y + bob - 2, 1, 7); ctx.fillRect(x + 4, y + bob + 1, 7, 1); }
    } else {
      if (e.type === 'relic' || e.type === 'letter' || e.type === 'life' || e.type === 'diamond' || e.type === 'ingot') {
        ctx.fillStyle = e.type === 'diamond' ? 'rgba(150,235,255,.6)' : e.type === 'life' ? 'rgba(150,255,190,.55)' : 'rgba(255,230,120,.5)';
        for (let i = 0; i < 6; i++) { const a = e.t * 1.6 + i * 1.047; ctx.fillRect(Math.round(x + 5 + Math.cos(a) * 12), Math.round(y + 6 + bob + Math.sin(a) * 12), 2, 2); }
      } else if (e.type !== 'heart') {
        ctx.fillStyle = e.type === 'helmet' ? 'rgba(255,220,100,.22)' : 'rgba(140,220,255,.2)'; ctx.beginPath(); ctx.arc(x + 5, y + 6 + bob, 10, 0, 6.29); ctx.fill();
        ctx.strokeStyle = e.type === 'helmet' ? 'rgba(255,236,150,.8)' : 'rgba(200,245,255,.7)'; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.drawImage(spr, Math.round(x + 5 - spr.width / 2), Math.round(y + 6 + bob - spr.height / 2));
    }
    return;
  }
  switch (e.type) {
    case 'slime': {
      const air = !e.ground, k = air ? clamp(Math.abs(e.vy) / 500, 0, .28) : Math.sin(e.t * 6) * .07;
      drawSlime(ctx, x + 6, y + e.h, air ? 1 - k : 1 + k, air ? 1 + k : 1 - k, Math.sign(e.vx) || -1, e.t, air);
      break;
    }
    case 'bat': { const f = [0, 1, 2, 1][Math.floor(e.t * 11) % 4]; ctx.drawImage(SPR.bat[f], x - 3, y - 2); break; }
    case 'beetle': {
      const fr = SPR.beetle[e.stun > 0 ? 0 : Math.floor(e.t * 7) % 2][e.vx > 0 ? 0 : 1];
      if (e.stun > 0) {
        ctx.save(); ctx.translate(x - 2, y + e.h + 1); ctx.scale(1, -1); ctx.drawImage(fr, Math.round(Math.sin(e.stun * 25) * (e.stun < .7 ? 1 : 0)), 0); ctx.restore();
        ctx.fillStyle = '#ffe27a'; for (let i = 0; i < 3; i++) { const a = e.t * 5 + i * 2.1; ctx.fillRect(Math.round(x + 7 + Math.cos(a) * 9), Math.round(y - 4 + Math.sin(a) * 3), 2, 2); }
      } else ctx.drawImage(fr, x - 2, y + e.h - fr.height + 1);
      break;
    }
    case 'spider': {
      ctx.fillStyle = 'rgba(225,225,255,.6)'; ctx.fillRect(x + 7, e.top - 2, 1, Math.max(0, y - e.top + 3));
      ctx.drawImage(SPR.spider[e.state === 1 || e.state === 3 ? Math.floor(e.t * 9) % 2 : 0], x - 2, y - 1);
      break;
    }
    case 'stalactite': drawStalactite(ctx, x + 5 + (e.state === 1 ? Math.round(Math.sin(e.t * 70) * 1.5) : 0), y - 1); break;
    case 'ball': {
      const ax = e.ax - W.camX, bx = x + 9, by = y + 9, len = Math.hypot(bx - ax, by - e.ay), n = Math.max(2, Math.floor((len - 10) / 4));
      const ux = (bx - ax) / len, uy = (by - e.ay) / len;
      for (let k = 0; k <= n; k++) {                                // eslabones alternos
        const px = ax + ux * k * 4, py = e.ay + uy * k * 4, spr = k % 2 ? SPR.bar : SPR.ring;
        ctx.drawImage(spr, Math.round(px - spr.width / 2), Math.round(py - spr.height / 2));
      }
      ctx.fillStyle = INK; ctx.fillRect(Math.round(ax) - 8, e.ay - 6, 16, 8); ctx.fillStyle = '#8b8798'; ctx.fillRect(Math.round(ax) - 7, e.ay - 5, 14, 6);
      ctx.fillStyle = '#d3d5e8'; ctx.fillRect(Math.round(ax) - 7, e.ay - 5, 14, 1); ctx.fillStyle = INK; ctx.fillRect(Math.round(ax) - 5, e.ay - 3, 2, 2); ctx.fillRect(Math.round(ax) + 3, e.ay - 3, 2, 2);
      ctx.drawImage(SPR.ball, bx - 15, by - 15);
      break;
    }
    case 'saw': {
      const horiz = e.axis === 'x', cx = Math.round(e.cx - W.camX), rx = horiz ? cx - 50 : cx - 2, ry = horiz ? e.cy + 4 : e.cy - 50, rw = horiz ? 100 : 4, rh = horiz ? 4 : 100;
      ctx.fillStyle = INK; ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
      ctx.fillStyle = '#4c455e'; ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = '#7b7492'; ctx.fillRect(rx, ry, horiz ? rw : 1, horiz ? 1 : rh);
      for (let k = 8; k < 100; k += 14) { ctx.fillStyle = INK; ctx.fillRect(horiz ? rx + k : rx + 1, horiz ? ry + 1 : ry + k, 2, 2); }
      for (const end of [0, 1]) {                                   // topes
        const tx = horiz ? rx + end * (rw - 3) - end : cx - 5, ty = horiz ? e.cy + 1 : ry + end * (rh - 3);
        ctx.fillStyle = INK; ctx.fillRect(tx - 1, ty - 1, horiz ? 6 : 12, horiz ? 10 : 5); ctx.fillStyle = '#ffcb2f'; ctx.fillRect(tx, ty, horiz ? 4 : 10, horiz ? 8 : 3);
      }
      ctx.drawImage(SPR.saw[Math.floor(e.t * 30) % 8], x - 6, y - 6);
      break;
    }
    case 'jet': {
      const b = e.baseY, cx = x + 5;
      if (e.on) {                                                   // llama en cuatro capas
        const H = e.reach - 10;
        for (let h = H; h >= 0; h -= 2) {
          const t = h / H, wob = Math.sin(W.time * 19 - h * .27 + e.id) * (.6 + t * 3), flick = 1 + Math.sin(W.time * 33 - h * .6 + e.id * 3) * .2;
          const hw = Math.max(1, (7.4 - t * 3.4) * flick), yy = b - 7 - h;
          const layer = (k, c) => { const w = Math.max(1, Math.round(hw * k)); ctx.fillStyle = c; ctx.fillRect(Math.round(cx + wob * (1.3 - k) - w), yy, w * 2, 2); };
          layer(1, t > .7 ? '#e03410' : '#ff4a12');
          if (t < .9) layer(.72, '#ff8c1c');
          if (t < .68) layer(.46, '#ffcb3c');
          if (t < .4) layer(.22, '#fff8d0');
        }
        for (let k = 0; k < 4; k++) {                               // lenguas sueltas
          const f = (W.time * 2.6 + k * .27 + e.id * .13) % 1, sz = f < .5 ? 3 : f < .8 ? 2 : 1;
          ctx.fillStyle = f < .4 ? '#ffb02a' : '#ff5a14';
          ctx.fillRect(Math.round(cx + Math.sin(k * 2.3 + W.time * 9) * (3 + f * 5)) - 1, Math.round(b - H + 2 - f * 20), sz, sz + 1);
        }
      } else if (e.warn) {
        const s = 2 + Math.round(Math.abs(Math.sin(W.time * 24)) * 3);
        ctx.fillStyle = '#ff7a1a'; ctx.fillRect(cx - 3, b - 5 - s, 6, s); ctx.fillStyle = '#ffd86a'; ctx.fillRect(cx - 1, b - 4 - s, 2, s - 1);
      }
      ctx.fillStyle = INK; ctx.fillRect(cx - 10, b - 6, 20, 6); ctx.fillRect(cx - 7, b - 8, 14, 3);
      ctx.fillStyle = '#6d6880'; ctx.fillRect(cx - 9, b - 5, 18, 5); ctx.fillStyle = '#b9b7ce'; ctx.fillRect(cx - 9, b - 5, 18, 1); ctx.fillStyle = '#8f8ca6'; ctx.fillRect(cx - 6, b - 7, 12, 2);
      for (let k = -5; k <= 3; k += 4) { ctx.fillStyle = e.on || e.warn ? '#ffd23a' : '#2a1c2c'; ctx.fillRect(cx + k, b - 3, 2, 2); }
      break;
    }
    case 'rat': ctx.drawImage(SPR.rat[Math.floor(e.t * 14) % 2][e.vx > 0 ? 0 : 1], x - 2, y - 1); break;
    case 'chest': ctx.drawImage(e.open ? SPR.item.chestOpen : SPR.item.chest, x - 1, y - 2); break;
    case 'cbat': { const f = [0, 1, 2, 1][Math.floor(e.t * 11) % 4]; ctx.drawImage(SPR.bat[f], x - 3, y - 2); break; }
    case 'floater': { const f = Math.floor(e.t * 4) % 2, k = W.def.theme + f; ctx.drawImage(floaterCache[k] || (floaterCache[k] = floaterSprite(W.def.theme, f)), x, y - 2); break; }
    case 'wreck': ctx.save(); ctx.translate(x + 12, y + 5); ctx.rotate(e.rot); ctx.drawImage(SPR.cartBody, -13, -6); ctx.restore(); break;
    case 'rubble': {
      for (const [dx, dy, sz, f] of [[0, -1, 14, 1], [8, 1, 12, 3], [3, -5, 11, 5]]) ctx.drawImage(boulderSet(W.def.theme)[f], x + dx - 1, y + dy - 1, sz + 2, sz + 2);
      break;
    }
    case 'cstal': {
      const cache = stalCache[W.def.theme] || (stalCache[W.def.theme] = {}), key = Math.round(e.h);
      ctx.drawImage(cache[key] || (cache[key] = stalSprite(key, W.tileset.th.rock)), x, y);
      break;
    }
    case 'cblock': {
      for (let yy = e.ay; yy < y - 1; yy += 4) { const spr = (yy >> 2) & 1 ? SPR.bar : SPR.ring; ctx.drawImage(spr, x + 8 - (spr.width >> 1), yy); }
      ctx.drawImage(hangBlock[W.def.theme] || (hangBlock[W.def.theme] = hangBlockSprite(W.tileset.th.rock)), x, y);
      break;
    }
    case 'beam': {
      const bottom = y + e.h;
      for (let yy = Math.max(-8, Math.round(W.camY) - 8); yy < bottom - 18; yy += 4) for (const ox of [4, 19]) { const spr = (yy >> 2) & 1 ? SPR.bar : SPR.ring; ctx.drawImage(spr, x + ox - (spr.width >> 1), yy); }
      ctx.fillStyle = INK; ctx.fillRect(x - 3, bottom - 20, 30, 21);
      ctx.fillStyle = '#b87440'; ctx.fillRect(x - 2, bottom - 19, 28, 18);
      ctx.fillStyle = '#e0a866'; ctx.fillRect(x - 2, bottom - 19, 28, 2); ctx.fillStyle = '#6e3e22'; ctx.fillRect(x - 2, bottom - 4, 28, 3);
      for (let k = 0; k < 7; k++) { ctx.fillStyle = k % 2 ? INK : '#ffcb2f'; ctx.fillRect(x - 2 + k * 4, bottom - 14, 4, 5); }
      ctx.fillStyle = '#e6e8f6'; ctx.fillRect(x, bottom - 17, 2, 2); ctx.fillRect(x + 22, bottom - 17, 2, 2);
      break;
    }
    case 'crusher': {
      const top = Math.round(e.top);
      ctx.fillStyle = INK; ctx.fillRect(x + 11, 0, 10, y); ctx.fillStyle = '#8f8ca6'; ctx.fillRect(x + 12, 0, 8, y); ctx.fillStyle = '#d3d5e8'; ctx.fillRect(x + 12, 0, 2, y);
      for (let yy = 4; yy < y; yy += 10) { ctx.fillStyle = INK; ctx.fillRect(x + 12, yy, 8, 1); }
      ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 1, 34, 34);
      ctx.fillStyle = '#8a7a8c'; ctx.fillRect(x, y, 32, 32);
      ctx.fillStyle = '#b4a4b6'; ctx.fillRect(x, y, 32, 3); ctx.fillRect(x, y, 3, 29);
      ctx.fillStyle = '#5a4a5e'; ctx.fillRect(x + 29, y + 3, 3, 29); ctx.fillRect(x + 3, y + 29, 29, 3);
      for (let k = 0; k < 8; k++) { ctx.fillStyle = k % 2 ? INK : '#ffcb2f'; ctx.fillRect(x + 2 + k * 4, y + 23, 4, 4); }
      ctx.fillStyle = INK; for (const [i, j] of [[5, 5], [25, 5]]) ctx.fillRect(x + i, y + j, 2, 2);
      ctx.fillRect(x + 14, y + 8, 1, 7); ctx.fillRect(x + 15, y + 14, 2, 1); ctx.fillRect(x + 17, y + 15, 1, 4);
      break;
    }
    case 'turret': {
      ctx.fillStyle = INK; ctx.fillRect(x - 1, y + 1, 18, 15); ctx.fillStyle = '#6d6880'; ctx.fillRect(x, y + 2, 16, 13);
      ctx.fillStyle = '#b9b7ce'; ctx.fillRect(x, y + 2, 16, 2); ctx.fillStyle = '#4a4560'; ctx.fillRect(x, y + 13, 16, 2);
      ctx.fillStyle = INK; ctx.fillRect(x - 5, y + 5, 7, 7); ctx.fillStyle = '#2a2236'; ctx.fillRect(x - 4, y + 6, 6, 5);
      ctx.fillStyle = e.warn ? (Math.floor(W.time * 22) % 2 ? '#ff4a3a' : '#ffd23a') : '#4a2c3a'; ctx.fillRect(x - 3, y + 7, 3, 3);
      ctx.fillStyle = INK; ctx.fillRect(x + 12, y + 5, 2, 2); ctx.fillRect(x + 12, y + 10, 2, 2);
      break;
    }
    case 'dart': {
      ctx.fillStyle = INK; ctx.fillRect(x - 2, y - 1, 13, 5);
      ctx.fillStyle = '#e6e8f6'; ctx.fillRect(x - 1, y, 5, 3); ctx.fillStyle = '#ff4a3a'; ctx.fillRect(x + 6, y - 1, 4, 5); ctx.fillStyle = '#9a96ac'; ctx.fillRect(x + 4, y + 1, 3, 1);
      break;
    }
    case 'boulder': ctx.drawImage(boulderSet(W.def.theme)[((Math.floor(e.rot / 6.283 * 8) % 8) + 8) % 8], x - 5, y - 5); break;
    case 'bubble': {
      if (e.hidden) return;
      const dir = (e.vy || 0) < 0 ? 1 : -1;                          // la cola queda detrás
      for (let k = 6; k >= 1; k--) {
        const w = Math.max(1, Math.round((9 - k) * .9)), wob = Math.round(Math.sin(W.time * 22 - k * 1.3 + e.id) * k * .35);
        ctx.fillStyle = k > 4 ? 'rgba(190,40,10,.75)' : k > 2 ? '#f0560f' : '#ffa022';
        ctx.fillRect(x + 5 - Math.round(w / 2) + wob, y + 4 + dir * (3 + k * 3), w, 3);
      }
      ctx.drawImage(SPR.fireball[Math.floor(W.time * 12) % 2], x - 3, y - 3);
      ctx.fillStyle = INK; ctx.fillRect(x + 1, y + 4, 2, 2); ctx.fillRect(x + 6, y + 4, 2, 2); ctx.fillRect(x + 1, y + 3, 1, 1); ctx.fillRect(x + 7, y + 3, 1, 1);
      break;
    }
    case 'tnt': {
      ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 1, 8, 11); ctx.fillStyle = Math.floor(e.t * 14) % 2 ? '#ff8a7a' : '#e8433a'; ctx.fillRect(x, y, 6, 9);
      ctx.fillStyle = '#ffe27a'; ctx.fillRect(x, y + 4, 6, 2); ctx.fillStyle = '#fff6c0'; ctx.fillRect(x + 3, y - 4, 2, 3);
      break;
    }
    case 'check': {
      drawCheckpoint(ctx, x + 6, y + e.h, W.check.x >= e.x - 4);
      break;
    }
    case 'exit': drawExit(ctx, x, y, e); break;
  }
}

function entityLights(push) {
  for (const e of W.ents) {
    if (!near(e)) continue;
    const x = e.x + e.w / 2, y = e.y + e.h / 2;
    if (e.type === 'gem') push(x, y, 20, '80,255,210', .65);
    else if (e.type === 'ruby') push(x, y, 28, '255,80,130', .75);
    else if (e.type === 'relic') push(x, y, 52, '255,215,80', .9);
    else if (e.type === 'coin') push(x, y, 16, '255,220,90', .5);
    else if (e.type === 'letter' || e.type === 'life') push(x, y, 34, '255,235,150', .8);
    else if (e.type === 'diamond') push(x, y, 30, '120,230,255', .8);
    else if (e.type === 'ingot') push(x, y, 24, '255,215,90', .6);
    else if (e.item) push(x, y, 34, '140,210,255', .7);
    else if (e.type === 'floater') push(x, y, 24, '150,230,255', .55);
    else if (e.type === 'check' && W.check.x >= e.x - 4) push(x, y - 6, 66, '255,190,90', 1);
    else if (e.type === 'check') push(x, y - 6, 24, '160,160,200', .4);
    else if (e.type === 'exit') push(x, y, e.kind === 'cart' ? 60 : 88, e.kind === 'cart' ? '255,190,110' : '255,225,150', 1);
    else if (e.type === 'turret' && e.warn) push(x - 4, y, 26, '255,90,60', .9);
    else if (e.type === 'dart') push(x, y, 14, '255,230,150', .5);
    else if (e.type === 'crusher') push(x, y + 16, 30, '210,200,230', .3);
    else if (e.type === 'jet' && (e.on || e.warn)) push(x, e.baseY - 24, e.on ? 70 : 24, '255,130,40', 1);
    else if (e.type === 'bubble' && !e.hidden) push(x, y, 40, '255,120,30', .9);
    else if (e.type === 'tnt') push(x, y, 30, '255,190,80', .8);
    else if (e.type === 'slime') push(x, y, 28, { magma: '255,140,50', crystal: '90,200,255', shroom: '210,150,255', ice: '170,240,255', abyss: '255,110,170', ruins: '230,240,110' }[W.def.theme] || '150,255,110', .65);
    else if (ENEMY_TYPES.has(e.type)) push(x, y, e.type === 'spider' ? 38 : 26, '255,170,210', .65);
    else if (e.type === 'ball' || e.type === 'saw' || e.type === 'boulder') push(x, y, 28, '210,210,255', .45);
  }
}
// ============ EL DRAGÓN (bestia que persigue) ============
// Cada planta tiene su propia piel: roca con lava, esporas, cristal, hielo, ruinas, magma y abismo.
// Cabeza de perfil con cuernos, ceja, ojo de pupila rasgada, colmillos y mandíbula articulada, y un cuello
// de escamas que ondula. Todo el arte se genera una vez por piel con un pequeño pintor de píxeles:
// silueta -> distancia al borde -> luz desde arriba a la izquierda -> escamas / grietas / facetas.
const BEAST_PAL = {
  mine:    { rock: ['#94656a', '#6c4553', '#4d3342', '#322232'], line: '#2a1824', deep: '#1c1018', hot: '#e0521a', hotL: '#ffc247', maw: ['#fff2a0', '#ff7a1a', '#5a0d08'], eye: ['#fff6a0', '#ffc21a'], horn: ['#f3d9b0', '#b98a6a'], tooth: ['#fff8e0', '#d9c4a0'], smoke: ['#6a5a66', '#8d7d86'], spark: ['#ffd36a', '#ff6a1f'] },
  shroom:  { rock: ['#8a64b0', '#62468a', '#443068', '#2a1c44'], line: '#1d1030', deep: '#120a20', hot: '#18b49c', hotL: '#a0ffe0', maw: ['#d8fff0', '#2fd0b0', '#0a3a40'], eye: ['#f0ffd0', '#8aff5a'], horn: ['#e8dcff', '#9a86c8'], tooth: ['#f4fff8', '#b8d8d0'], smoke: ['#6a5a8a', '#8f7fb0'], spark: ['#a0ffe0', '#46dcc0'] },
  crystal: { rock: ['#7a84d8', '#535cac', '#384086', '#242a5a'], line: '#161a40', deep: '#0c0e28', hot: '#3ac8ff', hotL: '#c8f4ff', maw: ['#e8fbff', '#40b8ff', '#0a2a6a'], eye: ['#ffffff', '#6af0ff'], horn: ['#d8ecff', '#88a8e8'], tooth: ['#ffffff', '#c0d8f8'], smoke: ['#5a6aa0', '#8a9ad0'], spark: ['#c8f4ff', '#60c0ff'] },
  ice:     { rock: ['#c4dcf2', '#93b8de', '#668fbe', '#41649a'], line: '#24406a', deep: '#152848', hot: '#7ae0ff', hotL: '#ffffff', maw: ['#ffffff', '#8ae0ff', '#1a4a8a'], eye: ['#ffffff', '#9ae8ff'], horn: ['#ffffff', '#b0d0f0'], tooth: ['#ffffff', '#d0e8ff'], smoke: ['#a8c8e8', '#d8ecff'], spark: ['#ffffff', '#9ae8ff'] },
  ruins:   { rock: ['#d0b072', '#a88850', '#7e6236', '#4e3a20'], line: '#2e2010', deep: '#1c1208', hot: '#ffa028', hotL: '#fff0a0', maw: ['#fff6c0', '#ffa020', '#6a2a08'], eye: ['#ffffff', '#ff5a3a'], horn: ['#fff0c8', '#c8a870'], tooth: ['#fff8e0', '#d8c490'], smoke: ['#8a7a5a', '#b8a888'], spark: ['#ffd36a', '#ff9a2a'] },
  magma:   { rock: ['#7a4444', '#552c36', '#391b24', '#240f18'], line: '#160a10', deep: '#0c0508', hot: '#ff3a1a', hotL: '#ffd23a', maw: ['#fff6b0', '#ff5a10', '#700808'], eye: ['#fffbd0', '#ff4a1a'], horn: ['#6a4448', '#2e1a22'], tooth: ['#ffe8c0', '#d0a070'], smoke: ['#4a3a3e', '#6a5a5e'], spark: ['#ffd23a', '#ff3a1a'] },
  abyss:   { rock: ['#86528a', '#5e3868', '#3e2448', '#24142e'], line: '#140a1c', deep: '#08040e', hot: '#ff3a9a', hotL: '#ffc0e8', maw: ['#ffd8f0', '#ff4a9a', '#4a0a3a'], eye: ['#ffffff', '#ff3aa0'], horn: ['#e0c8e8', '#8a6a98'], tooth: ['#fff0f8', '#d8b8d0'], smoke: ['#5a3a68', '#8a6a98'], spark: ['#ffc0e8', '#ff4a9a'] }
};
BEAST_PAL.surface = BEAST_PAL.mine;
const BEAST_STYLE = {                                       // dibujo propio de cada planta
  mine:    { skin: 'cracks', spine: 'spike',   tongue: '#e8603a', eyes: [[70, 19, 1]] },
  shroom:  { skin: 'scales', spine: 'cap',     tongue: '#ff7ab8', eyes: [[70, 19, 1]] },
  crystal: { skin: 'facets', spine: 'crystal', tongue: '#7ad8ff', eyes: [[70, 19, 1]] },
  ice:     { skin: 'facets', spine: 'icicle',  tongue: '#b8ecff', eyes: [[70, 19, 1]] },
  ruins:   { skin: 'scales', spine: 'spike',   tongue: '#e8703a', eyes: [[70, 19, 1]] },
  magma:   { skin: 'cracks', spine: 'flame',   tongue: '#ff7a2a', eyes: [[70, 19, 1]] },
  abyss:   { skin: 'scales', spine: 'spike',   tongue: '#ff5aa8', eyes: [[70, 19, 1], [90, 27, .55], [52, 29, .5]] }
};
for (const k in BEAST_STYLE) Object.assign(BEAST_PAL[k], BEAST_STYLE[k]);

// Medidas del dragón (espacio del sprite de la cabeza: ox/oy es el margen donde caben cuernos y púas)
const BG = { s: 1.35, hw: 206, hh: 126, ox: 22, oy: 36, hinge: [36, 50], nose: 130, eyeAt: [70, 19],
  jw: 152, jh: 108, jpx: 22, jpy: 24, frames: 12, a0: .03, a1: .55,
  nw: 250, nh: 150, ncy: 76 };
const bgx = v => BG.ox + v * BG.s, bgy = v => BG.oy + v * BG.s;      // del dibujo de la cabeza a píxeles del sprite

const BEASTS = {};
function beastFor(theme) { return BEASTS[theme] || (BEASTS[theme] = makeBeast(BEAST_PAL[theme] || BEAST_PAL.mine)); }
function buildBeast() { beastFor('mine'); }

// ---- pequeñas herramientas de pintura ----
const bHex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const bMix = (a, b, t) => { const A = bHex(a), B = bHex(b); return '#' + [0, 1, 2].map(i => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, '0')).join(''); };
const bRgb = h => bHex(h).join(',');

function beastMask(w, h, draw) {                           // silueta en 0/1 sin bordes suaves
  const [c, x] = makeCanvas(w, h);
  x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
  draw(x);
  const d = x.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = d[i * 4 + 3] > 120 ? 1 : 0;
  return m;
}
function beastDist(m, w, h) {                              // distancia (en píxeles) de cada punto de la silueta a su borde
  const d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = m[i] ? 999 : 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : d[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (m[i]) d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.4, at(x + 1, y - 1) + 1.4); }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (m[i]) d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.4, at(x - 1, y + 1) + 1.4); }
  return d;
}
function beastPainter(w, h) {                              // cada pieza se pinta encima de las anteriores
  const buf = new Array(w * h).fill(null);
  return {
    part(draw, shade, opt = {}) {
      const m = beastMask(w, h, draw), d = beastDist(m, w, h);
      let x0 = w, x1 = -1, y0 = h, y1 = -1;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (m[j * w + i]) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
      if (x1 < 0) return;
      const D = (i, j) => (i < 0 || j < 0 || i >= w || j >= h) ? 0 : d[j * w + i], rim = opt.rim || 7;
      const o = { x0, x1, y0, y1, u: 0, v: 0 };
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const k = j * w + i;
        if (!m[k]) continue;
        let gx = D(i + 1, j) - D(i - 1, j), gy = D(i, j + 1) - D(i, j - 1);
        const gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
        const lit = (gx * .62 + gy * .78) * Math.max(0, 1 - (d[k] - 1) / rim);   // luz desde arriba a la izquierda
        o.u = (i - x0) / (x1 - x0 || 1); o.v = (j - y0) / (y1 - y0 || 1);
        const c = shade(i, j, d[k], lit, o);
        if (c) buf[k] = c;
      }
    },
    canvas() {
      const [c, x] = makeCanvas(w, h), im = x.createImageData(w, h), cache = {};
      for (let k = 0; k < w * h; k++) {
        const col = buf[k];
        if (!col) continue;
        const r = cache[col] || (cache[col] = bHex(col));
        im.data[k * 4] = r[0]; im.data[k * 4 + 1] = r[1]; im.data[k * 4 + 2] = r[2]; im.data[k * 4 + 3] = 255;
      }
      x.putImageData(im, 0, 0);
      return c;
    }
  };
}
function beastVoro(cw, ch, seed) {                         // placas irregulares (Voronoi) para grietas y facetas
  const rng = mulberry(seed), N = 32, J = [];
  for (let k = 0; k < N * N; k++) J.push([rng(), rng(), rng()]);
  return (x, y) => {
    const gx = Math.floor(x / cw), gy = Math.floor(y / ch);
    let d1 = 1e9, d2 = 1e9, tint = 0, cx = 0, cy = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const ix = gx + a, iy = gy + b, jt = J[(((iy % N) + N) % N) * N + (((ix % N) + N) % N)];
      const px = (ix + .18 + jt[0] * .64) * cw, py = (iy + .18 + jt[1] * .64) * ch, dd = Math.hypot(x - px, y - py);
      if (dd < d1) { d2 = d1; d1 = dd; tint = jt[2]; cx = px; cy = py; } else if (dd < d2) d2 = dd;
    }
    return { edge: d2 - d1, tint, cx, cy };
  };
}
function beastScale(x, y, sw, sh) {                        // escamas en teja: la fila de arriba tapa a la de abajo
  const r0 = Math.floor(y / sh);
  for (let r = r0 - 1; r <= r0 + 1; r++) {
    const off = (r & 1) ? sw / 2 : 0, c0 = Math.floor((x - off) / sw);
    for (let c = c0; c <= c0 + 1; c++) {
      const cx = c * sw + off, cy = r * sh + sh * .2, rx = sw * .62, ry = sh * 1.15, dx = (x - cx) / rx, dy = (y - cy) / ry, rho = Math.hypot(dx, dy);
      if (rho <= 1) return { rho, dx, dy, h: (Math.sin(r * 12.9898 + c * 78.233) * 43758.5453) % 1 * .5 + .5 };
    }
  }
  return { rho: 1, dx: 0, dy: 1, h: .5 };
}

function makeBeast(P) {
  const G = BG;
  const ramp = [bMix(P.rock[0], '#ffffff', .4), P.rock[0], P.rock[1], P.rock[2], P.rock[3], P.deep];
  const T = s => ramp[s < 0 ? 0 : s > 5 ? 5 : Math.round(s)];
  const hornR = [bMix(P.horn[0], '#ffffff', .45), P.horn[0], bMix(P.horn[0], P.horn[1], .55), P.horn[1], bMix(P.horn[1], P.line, .5)];
  const HT = s => hornR[s < 0 ? 0 : s > 4 ? 4 : Math.round(s)];
  const belly = [bMix(P.horn[0], P.rock[1], .2), bMix(P.horn[0], P.rock[1], .45), bMix(P.horn[1], P.rock[2], .45), bMix(P.horn[1], P.rock[3], .55), P.rock[3]];
  const BT = s => belly[s < 0 ? 0 : s > 4 ? 4 : Math.round(s)];
  const toothLine = bMix(P.tooth[1], P.line, .6), vc = beastVoro(13, 11, 5), vf = beastVoro(19, 16, 9);

  // piel: patrón + luz. (tf) pasa de píxel a coordenadas propias de la pieza para que el dibujo no "nade"
  const skin = (tf, bias, fade) => (i, j, dd, lit, o) => {
    if (dd < 1.5) return P.line;
    const [x, y] = tf(i, j);
    let s = 2.1 + bias - 2 * lit + 1.7 * (o.v - .4) + .5 * (o.u - .5) + (fade ? fade(i) : 0);
    if (P.skin === 'cracks') {
      const v = vc(x, y);
      if (v.edge < .9 && v.tint > .45) return P.hotL;
      if (v.edge < 1.15) return v.tint > .2 ? P.hot : P.deep;
      if (v.edge < 1.9) return P.line;
      s += (v.tint - .5) * 1.1 - ((x - v.cx) + (y - v.cy) < -5 ? .8 : 0);
    } else if (P.skin === 'scales') {
      const q = beastScale(x, y, 7, 5);
      if (q.rho > .8 && q.dy > -.1) s += 1.7;
      else if (q.dx + q.dy < -.45) s -= 1;
      else s += (q.h - .5) * .7;
    } else {
      const v = vf(x, y);
      if (v.edge < 1.05) return v.tint > .55 ? P.hotL : T(s - 1.6);
      s += (Math.floor(v.tint * 4) - 1.5) * .75 + (x - v.cx) * .04 + (y - v.cy) * .06;
    }
    return T(s);
  };
  const hornShade = (inv, bgx, bgy, tx, ty) => (i, j, dd, lit) => {
    if (dd < 1.5) return P.line;
    const [x, y] = inv(i, j), ax = tx - bgx, ay = ty - bgy, t = Math.max(0, Math.min(1, ((x - bgx) * ax + (y - bgy) * ay) / (ax * ax + ay * ay)));
    return HT(1.5 - 2.2 * lit + .6 * (Math.floor(t * 7) & 1) + .9 * t);
  };
  // cuerno curvo y afilado: la dirección va girando `curve` radianes a lo largo de su longitud
  const horn = (pt, tf, inv, bgx, bgy, ang, len, th, curve) => {
    const N = 16, L = [], R = [];
    let px = bgx, py = bgy;
    for (let k = 0; k <= N; k++) {
      const t = k / N, a = ang + curve * t, w = th * Math.pow(1 - t, .8) / 2;
      L.push([px - Math.sin(a) * w, py + Math.cos(a) * w]); R.push([px + Math.sin(a) * w, py - Math.cos(a) * w]);
      px += Math.cos(a) * len / N; py += Math.sin(a) * len / N;
    }
    pt.part(x => { tf(x); x.beginPath(); L.forEach(([u, v], k) => k ? x.lineTo(u, v) : x.moveTo(u, v)); for (let k = N; k >= 0; k--) x.lineTo(R[k][0], R[k][1]); x.closePath(); x.fill(); }, hornShade(inv, bgx, bgy, px, py), { rim: 5 });
  };
  const tooth = (pt, tf, x0, y0, w, h, up) => pt.part(x => { tf(x); x.beginPath(); x.moveTo(x0 - w / 2, y0); x.lineTo(x0 + w / 2, y0); x.lineTo(x0 + w * .08, y0 + (up ? -h : h)); x.closePath(); x.fill(); },
    (i, j, dd, lit, o) => dd < 1.3 ? toothLine : (lit > .1 || o.u < .42 ? P.tooth[0] : P.tooth[1]), { rim: 3 });

  // ---------- cabeza ----------
  const head = (() => {
    const pt = beastPainter(G.hw, G.hh), tf = x => { x.translate(G.ox, G.oy); x.scale(G.s, G.s); }, inv = (i, j) => [(i - G.ox) / G.s, (j - G.oy) / G.s];
    const lip = x => 50 - (x - 36) * 7 / 83;
    horn(pt, tf, inv, 16, 42, 2.85, 26, 11, -.35);                 // púas de la mejilla
    horn(pt, tf, inv, 20, 48, 2.35, 22, 10, -.3);
    horn(pt, tf, inv, 26, 53, 1.9, 17, 9, -.2);
    horn(pt, tf, inv, 40, 4, 3.6, 54, 15, .55);                    // cuernos grandes hacia atrás
    horn(pt, tf, inv, 56, 0, 4.1, 38, 12, .35);
    [[52, 6], [61, 6.5], [70, 7], [79, 7.5], [88, 8.5], [97, 9.5]].forEach(([x0, h]) => tooth(pt, tf, x0, lip(x0) - 3, 6.4, h + 3, false));
    tooth(pt, tf, 106, lip(106) - 3, 6.8, 15, false); tooth(pt, tf, 114, lip(114) - 3, 7.4, 17, false);   // colmillos
    pt.part(x => {                                                 // cráneo y hocico
      tf(x); x.beginPath(); x.moveTo(12, 38);
      x.bezierCurveTo(2, 24, 8, 1, 32, -2); x.bezierCurveTo(46, -5, 60, -3, 70, 3); x.bezierCurveTo(80, 6, 86, 10, 92, 13);
      x.bezierCurveTo(104, 14, 113, 17, 120, 22); x.bezierCurveTo(127, 24, 131, 28, 130, 34); x.bezierCurveTo(129, 39, 125, 42, 119, 43);
      x.lineTo(36, 50); x.bezierCurveTo(24, 57, 10, 53, 12, 38); x.closePath(); x.fill();
    }, skin((i, j) => [i, j], 0), { rim: 9 });
    for (const [ex, ey, sc] of P.eyes) {                           // ojos de pupila rasgada
      pt.part(x => { tf(x); x.beginPath(); x.ellipse(ex, ey, 7.5 * sc, 4.7 * sc, .3, 0, Math.PI * 2); x.fill(); }, (i, j, dd, lit, o) => {
        if (dd < 1.5) return P.line;
        if (Math.abs(i - (o.x0 + o.x1) / 2 - .5) < (sc > .8 ? 1.6 : .9) && dd > 1.6) return '#1b0a0a';
        if (i === o.x0 + Math.round(4 * sc) && j === o.y0 + Math.round(3 * sc)) return '#ffffff';
        return o.v < .45 ? P.eye[0] : P.eye[1];
      }, { rim: 3 });
    }
    pt.part(x => { tf(x); x.beginPath(); x.moveTo(48, 12); x.bezierCurveTo(58, 0, 77, 1, 94, 16); x.lineTo(90, 22); x.bezierCurveTo(77, 13, 62, 12, 51, 18); x.closePath(); x.fill(); }, skin((i, j) => [i + 7, j + 3], -.2), { rim: 3 });   // ceja
    pt.part(x => { tf(x); x.beginPath(); x.ellipse(114, 25, 2.9, 1.8, -.3, 0, Math.PI * 2); x.fill(); }, (i, j, dd) => dd < 1.4 ? P.deep : P.hot, { rim: 2 });   // fosa nasal
    horn(pt, tf, inv, 119, 24, -1.25, 15, 8, .3);                  // cuerno de la nariz
    return pt.canvas();
  })();

  // ---------- mandíbula inferior (12 ángulos de apertura, con bisagra en la comisura) ----------
  const jaws = [];
  for (let f = 0; f < G.frames; f++) {
    const ang = G.a0 + f * (G.a1 - G.a0) / (G.frames - 1), ca = Math.cos(ang), sa = Math.sin(ang);
    const pt = beastPainter(G.jw, G.jh), tf = x => { x.translate(G.jpx, G.jpy); x.rotate(ang); x.scale(G.s, G.s); };
    const invPx = (i, j) => { const a = i - G.jpx, b = j - G.jpy; return [a * ca + b * sa, -a * sa + b * ca]; };
    const inv = (i, j) => { const q = invPx(i, j); return [q[0] / G.s, q[1] / G.s]; };
    const top = x => -3 - (x + 6) * 4 / 88;
    [[40, 6], [49, 6.5], [58, 7], [67, 7.5]].forEach(([x0, h]) => tooth(pt, tf, x0, top(x0) + 3, 6.2, h + 3, true));
    tooth(pt, tf, 77, top(77) + 3, 6.8, 14, true); tooth(pt, tf, 85, top(85) + 3, 6.4, 12, true);
    pt.part(x => {
      tf(x); x.beginPath(); x.moveTo(-6, -3); x.lineTo(82, -7);
      x.bezierCurveTo(90, -6, 92, 1, 88, 8); x.bezierCurveTo(80, 16, 62, 21, 42, 22); x.bezierCurveTo(24, 23, 4, 20, -6, 11); x.bezierCurveTo(-12, 5, -12, -1, -6, -3);
      x.closePath(); x.fill();
    }, skin(invPx, .5), { rim: 9 });
    pt.part(x => { tf(x); x.beginPath(); x.moveTo(6, -4); x.bezierCurveTo(24, -10, 48, -12, 68, -9); x.lineTo(70, -5); x.bezierCurveTo(50, -5, 26, -3, 6, 0); x.closePath(); x.fill(); },
      (i, j, dd, lit, o) => dd < 1.4 ? bMix(P.tongue, P.line, .55) : (o.v < .4 ? bMix(P.tongue, '#ffffff', .35) : P.tongue), { rim: 3 });   // lengua
    horn(pt, tf, inv, 44, 20, 1.95, 15, 8, -.3);                   // púa bajo la barbilla
    jaws.push(pt.canvas());
  }

  // ---------- cuello: tira de escamas que luego se ondula ----------
  const neck = (() => {
    const NW = G.nw, NH = G.nh, CY = G.ncy, pt = beastPainter(NW, NH);
    const S = G.s, th = x => (76 - 34 * (x / NW)) * S, top = x => CY - th(x) / 2, bot = x => CY + th(x) / 2;
    const spine = (sx, ty) => {
      const lean = 9 * S;
      if (P.spine === 'cap') {                                      // setas
        pt.part(x => { x.fillRect(sx - 2.5, ty - 11 * S, 5, 14 * S); }, (i, j, dd) => dd < 1.3 ? P.line : P.horn[0], { rim: 2 });
        pt.part(x => { x.beginPath(); x.moveTo(sx - 11 * S, ty - 7 * S); x.quadraticCurveTo(sx, ty - 29 * S, sx + 11 * S, ty - 7 * S); x.closePath(); x.fill(); },
          (i, j, dd, lit, o) => dd < 1.4 ? P.line : (((i * 7 + j * 3) % 11 < 2 && o.v < .6) ? P.hotL : (lit > .2 ? bMix(P.hot, '#ffffff', .3) : o.v > .75 ? bMix(P.hot, P.line, .35) : P.hot)), { rim: 4 });
      } else if (P.spine === 'flame') {                             // llamas
        pt.part(x => { x.beginPath(); x.moveTo(sx - 8 * S, ty + 4); x.bezierCurveTo(sx - 10 * S, ty - 9 * S, sx - 2 * S, ty - 14 * S, sx - 6 * S, ty - 28 * S); x.bezierCurveTo(sx + 6 * S, ty - 16 * S, sx + 10 * S, ty - 9 * S, sx + 8 * S, ty + 4); x.closePath(); x.fill(); },
          (i, j, dd, lit, o) => dd < 1.4 ? P.hot : (o.v > .55 ? P.hotL : bMix(P.hot, P.hotL, .35)), { rim: 5 });
      } else {
        const crystal = P.spine === 'crystal', icicle = P.spine === 'icicle', h = (icicle ? 25 : crystal ? 23 : 19) * S;
        const a = crystal ? [[sx - 6 * S, ty + 3], [sx - 3 * S, ty - h * .55], [sx - lean * .3, ty - h], [sx + 6 * S, ty - h * .5], [sx + 6 * S, ty + 3]] : [[sx - 8 * S, ty + 3], [sx - lean, ty - h], [sx + 8 * S, ty + 3]];
        pt.part(x => { x.beginPath(); a.forEach(([u, v], k) => k ? x.lineTo(u, v) : x.moveTo(u, v)); x.closePath(); x.fill(); },
          (i, j, dd, lit, o) => dd < 1.4 ? P.line : (crystal ? (i < sx ? P.horn[0] : P.horn[1]) : (icicle ? (i < sx ? P.hotL : bMix(P.hot, P.hotL, .4)) : HT(1.6 - 2 * lit + 1.2 * o.v))), { rim: 5 });
      }
    };
    for (let sx = 18; sx < NW - 40; sx += 30) spine(sx, top(sx));
    pt.part(x => { x.beginPath(); x.moveTo(0, top(0)); for (let i = 10; i <= NW; i += 10) x.lineTo(i, top(i)); for (let i = NW; i >= 0; i -= 10) x.lineTo(i, bot(i)); x.closePath(); x.fill(); },
      skin((i, j) => [i, j], .1, i => (1 - i / NW) * 1.1), { rim: 12 });
    pt.part(x => { x.beginPath(); x.moveTo(0, CY + th(0) * .2); for (let i = 10; i <= NW; i += 10) x.lineTo(i, CY + th(i) * .2); for (let i = NW; i >= 0; i -= 10) x.lineTo(i, bot(i)); x.closePath(); x.fill(); },
      (i, j, dd, lit, o) => dd < 1.4 ? P.line : BT(.9 - 1.4 * lit + 1.5 * o.v + ((i % 9) === 0 ? .9 : 0) + (1 - i / NW) * 1.2), { rim: 5 });
    return pt.canvas();
  })();
  return { head, jaws, neck, P, glow: bRgb(P.hot), glow2: bRgb(P.maw[1]), eyeGlow: bRgb(P.eye[1]) };
}

function beastPose() {
  const p = activePlayers()[0], t = W.beastT;
  const slide = easeOutCubic(Math.min(1, t / 1.1));
  const x = W.front - W.camX - (BG.ox + BG.nose * BG.s - 12) - (1 - slide) * 130;   // la nariz sobresale 12 px del frente del derrumbe
  const target = p ? clamp(p.y - W.camY - 60, 40, 120) : 80;
  W.beastY = W.beastY === undefined ? 110 : lerp(W.beastY, target, .025);
  const open = 6 + Math.abs(Math.sin(t * 4.2)) * 26;
  const f = Math.max(0, Math.min(BG.frames - 1, Math.round((open - 6) / 26 * (BG.frames - 1))));
  return { x: Math.round(x), y: Math.round(W.beastY + Math.sin(t * 2.3) * 6), open: open * BG.s, f };
}

function beastLights() {                                   // luces para el pase de oscuridad: [x, y, radio, 'r,g,b', alfa] en pantalla
  const b = beastPose(), B = beastFor(W.def.theme), hx = b.x, hy = b.y - 66;
  return [[hx + bgx(94), hy + bgy(54) + b.open * .3, 72, B.glow, 1], [hx + bgx(100), hy + bgy(62) + b.open * .5, 112, B.glow2, .75], [hx + bgx(BG.eyeAt[0]), hy + bgy(BG.eyeAt[1]), 28, B.eyeGlow, 1]];
}

function drawBeast(ctx, fx) {                              // fx: posición en pantalla del frente del derrumbe
  const B = beastFor(W.def.theme), P = B.P, b = beastPose(), t = W.beastT, S = BG.s, hx = b.x, hy = b.y - 66;
  if (fx - 190 > 0) { ctx.fillStyle = '#0b0306'; ctx.fillRect(0, 0, fx - 190, CH); }
  const dg = ctx.createLinearGradient(fx - 190, 0, fx - 60, 0);
  dg.addColorStop(0, '#0b0306'); dg.addColorStop(1, 'rgba(120,30,10,0)');
  ctx.fillStyle = dg; ctx.fillRect(fx - 190, 0, 130, CH);
  // cuello: rebanadas de 2 px con ondulación; se pierde en la oscuridad hacia atrás
  const NW = B.neck.width, nx = hx + bgx(30), ny = hy + bgy(25);
  for (let i = 0; i < NW; i += 2) {
    const dist = NW - i;
    const off = -dist * .3 + Math.sin(t * 3.1 - dist * .042) * 12 * Math.min(1, dist / 80);
    const a = clamp(1 - (dist - 120) / 130, 0, 1);
    if (a <= 0) continue;
    ctx.globalAlpha = a;
    ctx.drawImage(B.neck, i, 0, 2, B.neck.height, nx - dist, Math.round(ny - BG.ncy + off), 2, B.neck.height);
  }
  ctx.globalAlpha = 1;
  // interior de la boca
  const ang = BG.a0 + b.f * (BG.a1 - BG.a0) / (BG.frames - 1), ca = Math.cos(ang), sa = Math.sin(ang);
  const ha = hx + bgx(BG.hinge[0]), hb = hy + bgy(BG.hinge[1]);
  const jx = ha + 80 * S * ca + 7 * S * sa, jy = hb + 80 * S * sa - 7 * S * ca;
  const gx = ha + 34 * S, gy = hb + 6 * S + b.open * .3, g = ctx.createRadialGradient(gx, gy, 3, gx, gy, 68 * S);
  g.addColorStop(0, P.maw[0]); g.addColorStop(.35, P.maw[1]); g.addColorStop(1, P.maw[2]);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(ha - 3 * S, hb - 6 * S); ctx.lineTo(hx + bgx(114), hb - 6.5 * S); ctx.lineTo(jx, jy); ctx.lineTo(ha - 3 * S, hb + 6 * S); ctx.fill();
  ctx.drawImage(B.jaws[b.f], Math.round(ha - BG.jpx), Math.round(hb - BG.jpy));
  ctx.drawImage(B.head, hx, hy);
  // brillo del ojo
  const ex = hx + bgx(BG.eyeAt[0]), ey = hy + bgy(BG.eyeAt[1]);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const eg = ctx.createRadialGradient(ex, ey, 1, ex, ey, 19);
  eg.addColorStop(0, `rgba(${B.eyeGlow},.55)`); eg.addColorStop(1, `rgba(${B.eyeGlow},0)`);
  ctx.fillStyle = eg; ctx.fillRect(ex - 20, ey - 20, 40, 40);
  ctx.restore();
  const wx0 = W.camX + hx, wy0 = W.camY + hy;
  if (Math.random() < .6) burst(wx0 + bgx(rnd(58, 108)), wy0 + hb - hy + rnd(2, 8 + b.open * .5), 1, { col: P.spark, min: 10, max: 60, g: -40, life: .4, glow: true });
  if (Math.random() < .16) burst(wx0 + bgx(114), wy0 + bgy(25), 1, { col: P.smoke, min: 8, max: 26, g: -26, life: .9, size: 4, drag: 1.5 });   // humo por las fosas
  if (P.spine === 'flame' && Math.random() < .35) burst(wx0 + bgx(rnd(10, 60)), wy0 + bgy(rnd(-6, 2)), 1, { col: [P.hot, P.hotL], min: 8, max: 30, g: -80, life: .5, size: 3, glow: true });   // melena de fuego
}
// ============ DIBUJO DEL MUNDO ============
const [buf, bx] = makeCanvas(VW, VH);
const [wc, wx] = makeCanvas(CW, CH);
const [lightC, lx] = makeCanvas(CW, CH);
const lightSprites = new Map();
function lightSprite(rgb) {
  let c = lightSprites.get(rgb);
  if (c) return c;
  const [cv, x] = makeCanvas(96, 96);
  const g = x.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(.35, `rgba(${rgb},.72)`); g.addColorStop(.7, `rgba(${rgb},.25)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 96, 96);
  lightSprites.set(rgb, cv);
  return cv;
}

function drawFront(ctx) {
  const fx = Math.round(W.front - W.camX);
  if (W.beast) { drawBeast(ctx, fx); return; }
  if (fx < -30) return;
  drawCaveIn(ctx, fx);
}

// Avalancha: pared de rocas en tres planos, polvo rodante y cascotes que caen
const caveArt = {};
function caveInArt(dust) {
  if (caveArt[dust]) return caveArt[dust];
  const [base, mid, light, dark, edge] = W.tileset.th.rock;
  const rocks = [0, 1, 2, 3].map(shape => [0, 1, 2, 3, 4, 5, 6, 7].map(f => rockSprite(34, shape + 21, f / 8 * Math.PI * 2, [edge, dark, base, mid, light])));
  const shade = a => rocks.map(set => set.map(b => { const [c, x] = makeCanvas(b.width, b.height); x.drawImage(b, 0, 0); x.drawImage(tinted(b, `rgba(10,5,14,${a})`), 0, 0); return c; }));
  const rng = mulberry(31), n = parseInt(dust.slice(1), 16), rgb = [n >> 16, n >> 8 & 255, n & 255];
  const puffs = [.74, .52, .36].map(tone => {                        // nube de borde irregular, en píxeles
    const [c, x] = makeCanvas(40, 40), img = x.createImageData(40, 40), lobes = [[20, 22, 13], [11, 20, 9], [29, 19, 9], [20, 12, 9], [15, 29, 8], [27, 28, 8]];
    for (let j = 0; j < 40; j++)
      for (let i = 0; i < 40; i++) {
        let best = -9;
        for (const [cx, cy, r] of lobes) best = Math.max(best, 1 - Math.hypot(i - cx, j - cy) / r);
        if (best + (rng() - .5) * .16 <= 0) continue;
        const lit = (i - 20) * .5 - (j - 20) > 7 ? 1.18 : (i - 20) * .5 - (j - 20) < -9 ? .72 : 1, k = (j * 40 + i) * 4;
        for (let q = 0; q < 3; q++) img.data[k + q] = Math.min(255, rgb[q] * tone * lit);
        img.data[k + 3] = best > .22 ? 255 : 170;
      }
    x.putImageData(img, 0, 0);
    return c;
  });
  return (caveArt[dust] = { back: shade(.72), mid: shade(.38), front: rocks, puffs });
}
function drawCaveIn(ctx, fx) {
  const t = W.time, art = caveInArt(W.tileset.th.dust), camY = W.camY, jitter = k => Math.round(Math.sin(t * 27 + k * 5.3) * 1.2);
  const rock = (set, x, y, size, k, spin) => ctx.drawImage(set[k % 4][((Math.floor(t * spin + k * 3) % 8) + 8) % 8], Math.round(x - size / 2), Math.round(y - size / 2), size, size);
  const puff = (i, x, y, size, alpha) => { ctx.globalAlpha = alpha; ctx.drawImage(art.puffs[i], Math.round(x - size / 2), Math.round(y - size / 2), size, size); ctx.globalAlpha = 1; };
  ctx.fillStyle = '#09050c'; if (fx - 46 > 0) ctx.fillRect(0, 0, fx - 46, CH);
  for (let k = 0; k < 12; k++) puff(2, fx - 36 + Math.sin(t * 1.9 + k * 2.2) * 7, k * 22 - 6 + Math.sin(t * 2.6 + k) * 5, 46 + Math.sin(t * 3 + k * 1.7) * 6, .95);
  for (let k = 0; k < 10; k++) rock(art.back, fx - 44 + ((k * 37) % 17) + jitter(k), ((k * 26 + t * 34) % (CH + 40)) - 20, 36 + (k % 3) * 6, k, 3 + k % 3);
  for (let k = 0; k < 9; k++) puff(1, fx - 26 + Math.sin(t * 2.4 + k * 1.9) * 8, CH - ((t * 22 + k * 31) % (CH + 50)) + 20, 30 + (k % 3) * 8, .9);
  for (let k = 0; k < 9; k++) rock(art.mid, fx - 26 + ((k * 53) % 19) + jitter(k + 9), ((k * 31 + t * (70 + (k % 3) * 22)) % (CH + 40)) - 20, 22 + (k % 3) * 5, k, 6 + k % 4);
  for (let k = 0; k < 8; k++) {                                     // cascotes sueltos por delante, con estela
    const sp = 150 + (k % 4) * 45, y = ((t * sp + k * 97) % (CH + 90)) - 45, x = fx - 16 + ((k * 29) % 30), size = 6 + (k % 3) * 4;
    ctx.fillStyle = 'rgba(230,200,180,.22)'; ctx.fillRect(Math.round(x - 1), Math.round(y - size / 2 - 14), 2, 14);
    rock(art.front, x, y, size + 2, k, 12);
  }
  for (let k = 0; k < 7; k++) {                                     // polvareda a ras del suelo y del techo
    const grow = (t * .9 + k * .143) % 1;
    puff(0, fx - 20 + grow * 40, LH - 62 - camY - grow * 20 + (k % 3) * 7, 14 + grow * 30, .75 * (1 - grow));
    puff(1, fx - 26 + grow * 32, 26 - camY * .3 + grow * 34 + (k % 2) * 8, 12 + grow * 22, .6 * (1 - grow));
  }
}

// Vagoneta: caja de madera con ruedas que giran; el minero asoma por encima
function drawCartRig(ctx, cx, bottom, dist, bounce = 0) {
  const wf = Math.floor(dist / 3) & 3, y = bottom + bounce;
  ctx.drawImage(SPR.cartBody, Math.round(cx) - 13, y - 11);
  for (const ox of [-8, 8]) ctx.drawImage(SPR.cartWheel[wf], Math.round(cx) + ox - 5, y - 10);
}
function drawCartPlayer(ctx, p) {
  const set = SPR.miner[p.id], cx = Math.round(p.x + p.w / 2 - W.camX), bottom = Math.round(p.y + p.h);
  if (p.inv > 0 && p.hurtT <= 0 && !p.dead && Math.floor(p.inv * 14) % 2) return;
  if (p.derail) { drawDerailed(ctx, p, cx, bottom); return; }
  const duck = p.duck ? 9 : 0, air = !p.onGround && !(p.door && p.door.inCart);
  const spr = p.hurtT > 0 ? set.hurt[0] : air ? (p.vy < 20 ? set.jump : set.fall)[0] : set.idle[Math.floor(p.animT * 3) % 2][0];
  const sh = p.onGround ? Math.round(Math.sin(p.dist * .55) * .7) : 0;
  ctx.save();
  if (p.fade < 1) ctx.globalAlpha = Math.max(0, p.fade);
  ctx.save(); ctx.beginPath(); ctx.rect(cx - 24, bottom - 64, 48, 63 + sh); ctx.clip();          // el cuerpo no asoma por debajo de la vagoneta
  ctx.drawImage(spr, cx - 8, bottom - 23 + duck + sh);
  ctx.restore();
  drawCartRig(ctx, cx, bottom + sh, p.dist);
  ctx.restore();
  if (p.shield) { ctx.strokeStyle = `rgba(150,215,255,${.65 + Math.sin(W.time * 6) * .25})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, bottom - 11, 17, 16, 0, 0, 6.29); ctx.stroke(); ctx.fillStyle = 'rgba(120,200,255,.14)'; ctx.fill(); }
  if (G.duo) drawText(ctx, 'J' + (p.id + 1), cx, bottom - 36, { align: 'center', color: p.id ? '#8affd8' : '#ffd23f' });
}

// Vagoneta descarrilada: se encabrita sobre la rueda trasera con el minero aturdido
function drawDerailed(ctx, p, cx, bottom) {
  const set = SPR.miner[p.id], ang = -Math.min(.8, p.derail * 3.4) + Math.sin(p.derail * 24) * .025;
  ctx.save(); ctx.translate(cx - 11, bottom); ctx.rotate(ang);
  ctx.drawImage(set.hurt[0], 3, -23 + 5);
  drawCartRig(ctx, 11, 0, p.dist);
  ctx.restore();
  if (G.duo) drawText(ctx, 'J' + (p.id + 1), cx, bottom - 40, { align: 'center', color: p.id ? '#8affd8' : '#ffd23a' });
}

function drawPlayer(ctx, p) {
  const set = SPR.miner[p.id];
  const cx = Math.round(p.x + p.w / 2 - W.camX), feet = Math.round(p.y + p.h);
  if (p.door && p.door.phase === 3) return;
  if (p.ghost) {
    const bob = Math.round(Math.sin(W.time * 4) * 2);
    ctx.drawImage(SPR.head[p.id], cx - 8, feet - 15 + bob);
    ctx.strokeStyle = '#bfefff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, feet - 8 + bob, 12, 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(170,230,255,.22)'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(cx - 7, feet - 15 + bob, 3, 2);
    drawText(ctx, '¡TÓCAME!', cx, feet - 30 + bob, { align: 'center', color: '#bfefff' });
    return;
  }
  if (p.cart || (p.door && p.door.inCart)) { drawCartPlayer(ctx, p); return; }
  const f = p.face > 0 ? 0 : 1;
  let spr, rot = 0;
  if (p.dead) { spr = set.hurt[f]; rot = p.deadT * 9 * -p.face; }
  else if (p.door && p.door.back) spr = set.back[0];
  else if (p.done) spr = Math.abs(p.vx) > 12 ? set.run[Math.floor(p.dist / 8.5) % 6][f] : set.idle[Math.floor(p.animT * 2) % 2][f];
  else if (p.hurtT > 0) spr = set.hurt[f];
  else if (p.pound) spr = set.fall[f];
  else if (!p.onGround && p.wall && p.vy > 0) spr = set.wall[f];
  else if (!p.onGround) spr = (p.vy < 20 ? set.jump : set.fall)[f];
  else if (Math.abs(p.vx) > 12) spr = set.run[Math.floor(p.dist / 8.5) % 6][f];
  else spr = (p.animT % 3.4 > 3.25) ? set.blink[f] : set.idle[Math.floor(p.animT * 2) % 2][f];
  if (p.inv > 0 && p.hurtT <= 0 && !p.dead && Math.floor(p.inv * 14) % 2) return;
  const shrink = p.fade < 1 ? 1 - (1 - p.fade) * .4 : 1;
  const w = Math.round(spr.width * p.sx * shrink), h = Math.round(spr.height * p.sy * shrink);
  if (p.fade < 1) ctx.globalAlpha = Math.max(0, p.fade);
  if (rot || p.pound === 1) {
    ctx.save(); ctx.translate(cx, feet - 10); ctx.rotate(rot || (.13 - p.poundT) / .13 * 6.283 * p.face); ctx.drawImage(spr, -8, -11); ctx.restore();
  } else ctx.drawImage(spr, cx - Math.round(w / 2), feet - h + 2, w, h);
  ctx.globalAlpha = 1;
  if (p.dead) return;
  if (p.shield) {
    ctx.strokeStyle = `rgba(150,215,255,${.65 + Math.sin(W.time * 6) * .25})`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(cx, feet - 9, 12, 13, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(120,200,255,.14)'; ctx.fill();
  }
  if (p.feather > 0 && !p.onGround) { ctx.fillStyle = 'rgba(220,250,255,.7)'; for (let k = 0; k < 3; k++) ctx.fillRect(cx - 6 + k * 6, feet - 20 - Math.round((W.time * 20 + k * 5) % 8), 1, 2); }
  if (p.magnet > 0 && (p.magnet > 2 || Math.floor(p.magnet * 8) % 2)) ctx.drawImage(SPR.item.magnet, cx - 6, feet - 36);
  if (G.duo) drawText(ctx, 'J' + (p.id + 1), cx, feet - 29, { align: 'center', color: p.id ? '#8affd8' : '#ffd23f' });
}

const INCLUSIONS = {                                       // fósiles, pepitas, cristales y brasas
  mine: [['#e8b83a', [[0,1],[1,0],[1,1],[2,1]]], ['#cdb9a0', [[0,0],[1,0],[2,1],[3,2],[3,3],[2,4],[1,3]]], ['#d6935a', [[0,0],[1,0],[4,3],[5,3]]]],
  crystal: [['#57e6ff', [[1,0],[1,1],[0,2],[1,2],[1,3],[2,2],[2,3]]], ['#ff7ad8', [[0,0],[0,1],[1,1],[1,2],[3,3]]], ['#9aa8ff', [[0,0],[4,2]]]],
  magma: [['#ff7a1f', [[0,0],[1,1],[2,1],[3,2],[4,2],[5,3]]], ['#ffb43a', [[0,2],[1,1],[1,0]]], ['#c9b4a0', [[0,0],[1,0],[2,0],[3,0],[0,1],[3,1]]]],
  surface: [['#e8e0d0', [[0,0],[1,0],[1,1]]], ['#6a4a30', [[0,0],[1,0],[2,0],[1,1]]], ['#c8b090', [[0,0],[0,1],[1,1],[2,1]]]],
  shroom: [['#7affd8', [[0,0],[1,0],[1,1],[2,1]]], ['#d48aff', [[0,0],[0,1],[1,1],[1,2]]], ['#f0ffe8', [[0,0],[1,0]]]],
  ice: [['#e8fbff', [[0,0],[1,1],[2,0],[1,2]]], ['#8fd8ff', [[0,0],[0,1],[0,2],[1,2]]], ['#ffffff', [[0,0],[1,0]]]],
  ruins: [['#e8c050', [[0,0],[1,0],[1,1]]], ['#c0a070', [[0,0],[1,0],[2,0],[2,1]]], ['#5a8a3a', [[0,0],[1,1],[0,2]]]],
  abyss: [['#ff5f96', [[0,0],[1,1],[2,1],[3,2]]], ['#8a6ac8', [[0,0],[1,0],[1,1]]], ['#d8d0e8', [[0,0],[1,0],[2,0],[0,1]]]]
};
function drawInclusion(ctx, x, y, k) {
  const [col, pix] = INCLUSIONS[W.def.theme][k];
  ctx.fillStyle = col; ctx.globalAlpha = .62;
  for (const [i, j] of pix) ctx.fillRect(x + i, y + j, 1, 1);
  ctx.globalAlpha = 1;
}

// La pared falsa se vuelve translúcida cuando te acercas: por ahí se puede pasar
function fakeAlpha(tx, ty) {
  let d = 1e9;
  for (const p of G.players) if (!p.dead) d = Math.min(d, Math.hypot(p.x + p.w / 2 - tx * TS - 8, p.y + p.h / 2 - ty * TS - 8));
  return d < 12 ? .3 : d < 40 ? .3 + (d - 12) / 28 * .7 : 1;
}
function drawTiles(ctx) {
  const first = Math.max(0, Math.floor(W.camX / TS) - 1), last = Math.min(W.w - 1, first + Math.ceil(CW / TS) + 2);
  for (let tx = first; tx <= last; tx++) {
    const col = W.colT[tx];
    for (let ty = 0; ty < ROWS; ty++) {
      const i = ty * W.w + tx, t0 = W.tiles[i], fake = t0 === T.FAKE, t = fake ? T.ROCK : t0;       // la pared falsa se dibuja igual que la roca
      if (t === T.AIR) continue;
      const rv = W.reveal[i];
      if (rv <= 0) continue;
      const img = tileImage(tx, ty, t);
      let x = tx * TS - Math.round(W.camX), y = ty * TS;
      if (rv < 1) y += Math.round((1 - easeOutBack(rv)) * (ty < 8 ? -90 : 90));
      if (col >= 0) { x += Math.round(rnd(-1.5, 1.5) * Math.min(1, col * 3)); y += Math.round(col * col * 14); }
      const b = W.bumps.get(i);
      if (b) y -= Math.round(Math.sin(b / .2 * Math.PI) * 4);
      if (t === T.CRACK && W.crumble.has(i)) x += Math.round(rnd(-1, 1));
      if (t === T.MUSH) {
        const spr = SPR.mushroom[W.tileset.th.mush], k = b ? Math.sin(b * 32) * b : 0;
        const h = Math.round(spr.height * (1 - k)), w = Math.round(spr.width * (1 + k * .6));
        ctx.drawImage(spr, x + 8 - Math.round(w / 2), y + 17 - h + (b ? 4 : 0), w, h);
        continue;
      }
      if (t === T.SAND && W.dig.has(i)) {                              // la arena se hunde mientras la cavas
        const k = Math.min(13, Math.floor(W.dig.get(i) * 14));
        ctx.drawImage(img, 0, 0, 16, 16 - k, x + (k & 1), y + k, 16, 16 - k);
        continue;
      }
      const fa = fake ? fakeAlpha(tx, ty) : 1;
      if (fa < 1) ctx.globalAlpha = fa;
      ctx.drawImage(img, x, y);
      if (t === T.ROCK && W.tileset.tufts && rawTile(tx, ty - 1) === T.AIR) ctx.drawImage(W.tileset.tufts[tileHash(tx, ty) & 3], x, y - 7);
      if (t === T.VEIN && (W.time * .9 + tx * .37) % 1.6 < .14) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 5, y + 2, 1, 5); ctx.fillRect(x + 3, y + 4, 5, 1); }
      if (t === T.ROCK) {
        const c = W.corner, r = ty * (W.w + 1) + tx, a = c[r], b2 = c[r + 1], cc = c[r + W.w + 1], d = c[r + W.w + 2];
        if (a | b2 | cc | d) ctx.drawImage(shadeTile(a, b2, cc, d), x, y);
        if (W.depth[i] > 1) {
          const h = tileHash(tx, ty + 40) % 17;
          if (h < 3) drawInclusion(ctx, x + 3 + (tileHash(ty, tx) % 8), y + 3 + (tileHash(tx + 7, ty) % 8), h);
        }
      }
      if (t === T.ICE) {
        if (rawTile(tx, ty + 1) === T.AIR) ctx.drawImage(W.tileset.icicles[tx % 3], x, y + TS);
        const g = (W.time * 70 - tx * TS + 4000) % 460;                 // destello que recorre el hielo
        if (g < 26) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 9; k++) { const gx = Math.round(g) - k; if (gx >= 0 && gx < 16) ctx.fillRect(x + gx, y + 3 + k, 2, 1); } }
      }
      if (fa < 1) ctx.globalAlpha = 1;
    }
  }
}

// Vías de la vagoneta: traviesas y dos raíles por encima del suelo
function drawTracks(ctx) {
  const c0 = Math.max(0, Math.floor(W.camX / TS) - 1), c1 = Math.min(W.w - 1, c0 + Math.ceil(CW / TS) + 2);
  for (const t of W.tracks) {
    if (t.x1 < c0 || t.x0 > c1) continue;
    for (let c = Math.max(t.x0, c0); c < Math.min(t.x1, c1 + 1); c++) {
      const i = t.y * W.w + c, tt = W.tiles[i];
      if ((!SOLID.has(tt) && !ONEWAY.has(tt)) || W.reveal[i] < 1) continue;
      const x = c * TS - Math.round(W.camX), y = t.y * TS, col = W.colT[c];
      let dx = 0, dy = 0;
      if (col >= 0) { dx = Math.round(rnd(-1.5, 1.5) * Math.min(1, col * 3)); dy = Math.round(col * col * 14); }
      ctx.fillStyle = INK; ctx.fillRect(x + dx, y - 3 + dy, 16, 1);
      for (const o of [1, 9]) { ctx.fillStyle = '#6e4222'; ctx.fillRect(x + o + dx, y - 3 + dy, 6, 3); ctx.fillStyle = '#9a6234'; ctx.fillRect(x + o + dx, y - 3 + dy, 6, 1); }
      ctx.fillStyle = '#6d6a80'; ctx.fillRect(x + dx, y - 3 + dy, 16, 2); ctx.fillStyle = '#d6d8ec'; ctx.fillRect(x + dx, y - 4 + dy, 16, 1); ctx.fillStyle = '#9a98b4'; ctx.fillRect(x + dx, y - 3 + dy, 16, 1);
    }
  }
}
// El hueco del techo solo deja entrar luz
function drawShaftSky(ctx) {
  for (const sh of W.shafts) {
    const x = Math.round(sh.x - W.camX);
    if (x > CW + 10 || x + sh.w < -10 || W.reveal[Math.floor(sh.x / TS + 1) + W.w * 4] < 1) continue;
    const g = ctx.createLinearGradient(0, 0, 0, 4 * TS + 8);
    g.addColorStop(0, 'rgba(255,248,214,.95)'); g.addColorStop(.55, 'rgba(255,236,176,.5)'); g.addColorStop(1, 'rgba(255,226,160,0)');
    ctx.fillStyle = g; ctx.fillRect(x, 0, sh.w, 4 * TS + 8);
  }
}
function drawShaftBeams(ctx) {
  for (const sh of W.shafts) {
    const x = sh.x - W.camX;
    if (x > CW + 80 || x + sh.w < -80 || W.reveal[Math.floor(sh.x / TS + 1) + W.w * 4] < 1) continue;
    const a = .1 + Math.sin(W.time * .8 + sh.ph) * .03, f = sh.floor;
    const g = ctx.createLinearGradient(0, 0, 0, f);
    g.addColorStop(0, `rgba(255,248,214,${a * 2.2})`); g.addColorStop(1, `rgba(255,236,170,${a * .5})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 62); ctx.lineTo(x + sh.w, 62); ctx.lineTo(x + sh.w + 22, f); ctx.lineTo(x - 22, f); ctx.fill();
    for (let k = 0; k < 9; k++) {                                       // motas de polvo en el haz
      const t = (W.time * (6 + k % 3 * 3) + k * 17 + sh.ph * 9) % (f - 60), yy = 62 + t, w = (yy - 62) / (f - 62) * 22;
      ctx.fillStyle = 'rgba(255,250,225,.55)'; ctx.fillRect(Math.round(x - w * .5 + ((k * 23) % (sh.w + w)) + Math.sin(W.time + k) * 2), Math.round(yy), 1, 1);
    }
  }
}

// Resplandor y chispas sobre la lava (se pinta después de la oscuridad)
function drawLavaGlow(ctx) {
  const first = Math.max(0, Math.floor(W.camX / TS) - 1), last = Math.min(W.w - 1, first + Math.ceil(CW / TS) + 2);
  for (let tx = first; tx <= last; tx++)
    for (let ty = 1; ty < ROWS; ty++) {
      const i = ty * W.w + tx;
      if (W.tiles[i] !== T.LAVA || W.tiles[i - W.w] === T.LAVA || W.reveal[i] < 1) continue;
      ctx.globalAlpha = .8 + Math.sin(W.time * 3 + tx * .9) * .2;
      ctx.drawImage(W.tileset.lavaGlow, tx * TS - Math.round(W.camX), ty * TS - 18);
      if (G.state === 'playing' && Math.random() < .006) burst(tx * TS + rnd(2, 14), ty * TS + 3, 3, { col: ['#ffd36a', '#ff7a1f', '#fff29a'], angle: -1.57, spread: .7, min: 25, max: 80, g: 160, life: .45, size: 1, glow: true });
    }
  ctx.globalAlpha = 1;
}

function drawMovers(ctx) {
  for (const m of W.moverDefs) {
    const a = moverAt(m, W.time), x = Math.round(a.x - W.camX), y = Math.round(a.y);
    if (x > CW + 20 || x + a.w < -20 || (m.x + 1) * TS < W.front - 20 && Math.max(m.x, m.tx) * TS < W.front) continue;
    for (const ox of [4, a.w - 5]) {                                 // cadenas hasta el techo
      for (let yy = y - 2, k = 0; yy > W.camY - 8; yy -= 4, k++) {
        const spr = k % 2 ? SPR.bar : SPR.ring;
        ctx.drawImage(spr, x + ox - (spr.width >> 1), yy - (spr.height >> 1));
      }
    }
    for (let k = 0; k < m.w; k++) ctx.drawImage(W.tileset.wood[(k > 0 ? 1 : 0) | (k < m.w - 1 ? 2 : 0)][k % 3], x + k * TS, y);
    ctx.fillStyle = INK; ctx.fillRect(x, y + 6, a.w, 5); ctx.fillStyle = '#6d6880'; ctx.fillRect(x + 1, y + 7, a.w - 2, 3); ctx.fillStyle = '#b9b7ce'; ctx.fillRect(x + 1, y + 7, a.w - 2, 1);
    for (let k = 4; k < a.w - 2; k += 8) { ctx.fillStyle = INK; ctx.fillRect(x + k, y + 8, 2, 2); }
    for (const ox of [0, a.w - 6]) { ctx.fillStyle = INK; ctx.fillRect(x + ox, y - 3, 6, 6); ctx.fillStyle = '#ffcb2f'; ctx.fillRect(x + ox + 1, y - 2, 4, 3); ctx.fillStyle = '#fff29a'; ctx.fillRect(x + ox + 1, y - 2, 4, 1); }
  }
}

function drawDecor(ctx) {
  const cam = Math.round(W.camX);
  for (const d of W.decor) {
    const x = Math.round(d.x) - cam;
    if (x > CW + 30 || x < -40) continue;
    const col = d.col ?? d.tx, rv = col >= 0 ? W.reveal[Math.min(ROWS - 1, d.ty) * W.w + col] : 1;
    if (rv < 1) continue;
    const sway = d.sway ? Math.round(Math.sin(W.time * 1.6 + d.x) * .8) : 0;
    ctx.drawImage(d.spr, x + sway, Math.round(d.y));
    if (d.flame) {
      for (let k = 0; k < 3; k++) {
        const s = Math.sin(W.time * 14 + d.x + k * 2);
        ctx.fillStyle = ['#ff6a1f', '#ffb02e', '#fff29a'][k];
        const w = 6 - k * 2, h = Math.round(8 - k * 2 + s * 1.5);
        ctx.fillRect(Math.round(x + 3 - w / 2 + s * (k ? 0 : .8)), Math.round(d.y) - h + 2, w, h);
      }
      if (Math.random() < .03) burst(d.x + 3, d.y - 6, 1, { col: '#ffb02e', angle: -1.57, spread: .6, min: 10, max: 35, g: -20, life: .5, size: 1, glow: true });
    }
  }
}

function drawLighting(ctx) {
  if (!W.tileset.th.ambient) return;                      // en la superficie hay sol: sin oscuridad
  const lights = [], cam = W.camX;
  const push = (x, y, r, rgb, a) => { const sx = x - cam; if (sx > -r && sx < CW + r) lights.push([sx, y - W.camY, r, rgb, a]); };
  for (const p of G.players) {
    if (p.dead && !p.ghost) continue;
    const l = W.tileset.th.lamp;
    push(p.x + 5, p.y + 6, 66, l, .9);
    push(p.x + 5 + p.face * 44, p.y + 2, 78, l, .75);
  }
  entityLights(push);
  for (const sh of W.shafts) for (let y = 18; y < sh.floor - 44; y += 26) push(sh.x + sh.w / 2, y, y < 40 ? 44 : 50, '255,244,200', .95);
  for (const d of W.decor) if (d.light && (d.col ?? d.tx) >= -1) {
    const f = d.light.flicker ? 1 + Math.sin(W.time * 17 + d.x) * .06 + Math.sin(W.time * 7.3 + d.x * 2) * .05 : 1;
    push(d.x + d.spr.width / 2, d.y + (d.ly || 3), d.light.r * f, d.light.rgb, d.light.a);
  }
  const first = Math.max(0, Math.floor(cam / TS) - 2);
  for (let tx = first; tx < Math.min(W.w, first + 34); tx += 2)
    for (let ty = 8; ty < ROWS; ty++) if (rawTile(tx, ty) === T.LAVA) { push(tx * TS + 12, ty * TS + 6, 58, '255,110,30', .85); break; }
  for (let tx = first; tx < Math.min(W.w, first + 30); tx++)
    for (let ty = 0; ty < ROWS; ty++) if (W.tiles[ty * W.w + tx] === T.VEIN) push(tx * TS + 8, ty * TS + 8, 26, '255,200,70', .6);
  for (const f of W.flashes) push(f.x, f.y, f.r, '255,200,120', f.life / f.max);
  if (W.beast) for (const l of beastLights()) lights.push(l);
  for (const q of W.particles) if (q.glow && q.size > 2 && lights.length < 90) push(q.x, q.y, 11, '255,190,90', .35);

  lx.globalCompositeOperation = 'source-over';
  lx.clearRect(0, 0, CW, CH);
  lx.fillStyle = W.tileset.th.ambient; lx.fillRect(0, 0, CW, CH);
  lx.globalCompositeOperation = 'destination-out';
  const hole = lightSprite('255,255,255');
  for (const [x, y, r, , a] of lights) { lx.globalAlpha = Math.min(1, a); lx.drawImage(hole, x - r, y - r, r * 2, r * 2); }
  lx.globalAlpha = 1;
  ctx.drawImage(lightC, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, rgb, a] of lights) { ctx.globalAlpha = Math.min(1, a) * .17; const rr = r * .85; ctx.drawImage(lightSprite(rgb), x - rr, y - rr, rr * 2, rr * 2); }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

// cono de luz de la linterna del casco
function drawHeadlamps(ctx) {
  if (!W.tileset.th.ambient) return;
  for (const p of G.players) {
    if (p.dead || p.ghost || p.done || p.cart) continue;
    const x = Math.round(p.x + p.w / 2 - W.camX) + p.face * 5, y = Math.round(p.y + p.h) - 15;
    const g = ctx.createLinearGradient(x, y, x + p.face * 74, y);
    g.addColorStop(0, 'rgba(255,236,170,.2)'); g.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x, y - 1); ctx.lineTo(x + p.face * 74, y - 17); ctx.lineTo(x + p.face * 74, y + 20); ctx.lineTo(x, y + 2); ctx.fill();
  }
}

const [vignette, vg] = makeCanvas(CW, CH);
{ const g = vg.createRadialGradient(CW / 2, CH / 2, CH * .5, CW / 2, CH / 2, CW * .64); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,0,10,.45)'); vg.fillStyle = g; vg.fillRect(0, 0, CW, CH); }

const [pitShade, psx] = makeCanvas(CW, 64);
{ const g = psx.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(6,1,12,0)'); g.addColorStop(1, 'rgba(6,1,12,.8)'); psx.fillStyle = g; psx.fillRect(0, 0, CW, 64); }

// Borde donde se van montando los bloques nuevos
function drawBuildEdge() { }                                  // sin resplandor: los bloques simplemente van apareciendo

function drawWorld(ctx) {
  const camY = Math.round(W.camY);
  drawBackground(ctx, W.bg, W.camX, W.time, -Math.round(8 + W.camY * .5));
  ctx.drawImage(pitShade, 0, LH - 64 - camY);
  const s = W.trauma * W.trauma * 7, sx = Math.round(rnd(-s, s)), sy = Math.round(rnd(-s, s));
  ctx.save();
  ctx.translate(sx, sy - camY);
  drawShaftSky(ctx);
  drawDecor(ctx);
  drawTiles(ctx);
  drawTracks(ctx);
  drawMovers(ctx);
  // primero los elementos del nivel, luego enemigos, encima los jugadores
  const revealed = e => W.reveal[clamp(Math.floor((e.x + e.w / 2) / TS), 0, W.w - 1) + W.w * (ROWS - 1)] > .7;
  for (const e of W.ents) if ((e.type === 'exit' || e.type === 'check') && revealed(e)) drawEntity(ctx, e);
  for (const e of W.ents) if (e.type !== 'exit' && e.type !== 'check' && e.type !== 'sign' && ((e.type === 'saw' || e.type === 'ball') ? (e.cx ?? e.ax) < W.build : revealed(e))) drawEntity(ctx, e);
  for (const p of G.players) drawPlayer(ctx, p);
  for (const d of W.debris) {
    ctx.save(); ctx.translate(Math.round(d.x - W.camX), Math.round(d.y)); ctx.rotate(d.rot);
    ctx.drawImage(d.img, d.sx, d.sy, d.sw, d.sh, -d.sw / 2, -d.sh / 2, d.sw, d.sh); ctx.restore();
  }
  for (const q of W.particles) if (!q.glow) { ctx.fillStyle = q.col; const sz = q.life < q.max * .3 ? Math.max(1, q.size - 1) : q.size; ctx.fillRect(Math.round(q.x - W.camX), Math.round(q.y), sz, sz); }
  ctx.restore();
  drawLighting(ctx);
  // lo que brilla se dibuja sobre la oscuridad
  ctx.save();
  ctx.translate(sx, sy - camY);
  ctx.globalCompositeOperation = 'lighter';
  drawLavaGlow(ctx);
  drawShaftBeams(ctx);
  drawExitRays(ctx);
  drawBuildEdge(ctx);
  drawHeadlamps(ctx);
  for (const q of W.particles) if (q.glow) { ctx.fillStyle = q.col; ctx.fillRect(Math.round(q.x - W.camX), Math.round(q.y), q.size, q.size); }
  const th = W.def.theme;
  for (const a of W.ambient) {
    const k = Math.min(1, a.t, a.life - a.t);
    let sz = a.drop ? 3 : a.ph > 4 ? 2 : 1, w = 1;
    if (th === 'magma') ctx.fillStyle = `rgba(255,${120 + (a.ph * 20 | 0)},40,${.75 * k})`;
    else if (th === 'abyss') ctx.fillStyle = `rgba(255,${70 + (a.ph * 20 | 0)},170,${.7 * k})`;
    else if (a.drop) ctx.fillStyle = 'rgba(150,230,255,.8)';
    else if (th === 'crystal') ctx.fillStyle = `rgba(160,230,255,${(.35 + Math.sin(a.t * 6 + a.ph) * .35) * k})`;
    else if (th === 'shroom') { ctx.fillStyle = `rgba(150,255,${200 + (a.ph * 8 | 0)},${(.3 + Math.sin(a.t * 4 + a.ph) * .3) * k})`; w = 2; sz = 2; }
    else if (th === 'ice') { ctx.fillStyle = `rgba(255,255,255,${.85 * k})`; w = a.ph > 3 ? 2 : 1; sz = w; }
    else if (th === 'surface') { if (a.leaf) { ctx.fillStyle = `rgba(${150 + (a.ph * 15 | 0)},210,90,${.9 * k})`; w = 2; sz = 2; } else ctx.fillStyle = `rgba(255,250,210,${.55 * k})`; }
    else ctx.fillStyle = `rgba(255,210,150,${.35 * k})`;
    ctx.fillRect(Math.round(a.x - W.camX), Math.round(a.y), w, sz);
  }
  ctx.restore();
  ctx.save();
  ctx.translate(sx, sy);
  drawFront(ctx);
  for (const t of W.texts) drawText(ctx, t.text, t.x - W.camX, t.y - camY, { align: 'center', color: t.color, alpha: Math.min(1, t.life * 3) });
  ctx.restore();
  ctx.drawImage(vignette, 0, 0);
}
// ============ BAJADA EN VAGONETA ENTRE PLANTAS ============
// ---------- Bajada en vagoneta entre plantas ----------
const descentSpeck = [];
const descentArt = [];
// Cada planta se reconoce de un vistazo: vigas y mineral, setas, cristales, escarcha, columnas rotas, venas de lava, costillas y ojos
function descentBand(f) {
  if (descentArt[f]) return descentArt[f];
  const kind = FLOORS[f].theme, th = THEMES[kind], bh = 29, [c, x] = makeCanvas(VW, bh), r = mulberry(f * 41 + 9);
  const g = x.createLinearGradient(0, 0, 0, bh);
  g.addColorStop(0, th.rock[3]); g.addColorStop(.45, th.rock[0]); g.addColorStop(1, th.rock[3]);
  x.fillStyle = g; x.fillRect(0, 0, VW, bh);
  const px = (X, Y, col, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), w, h); };
  for (let n = 0; n < 70; n++) px(Math.floor(r() * VW), Math.floor(r() * bh), r() < .5 ? th.rock[1] : th.rock[4], r() < .3 ? 2 : 1, r() < .3 ? 2 : 1);
  const spread = (n, fn) => { for (let k = 0; k < n; k++) fn(Math.floor((k + .15 + r() * .7) * VW / n), k); };
  if (kind === 'mine') {
    spread(8, X => {                                                  // marcos de madera
      for (const [y0, dir] of [[0, 1], [bh - 1, -1]]) {
        px(X, y0 + dir * 1, '#5a3418', 18, 2); px(X, y0 + dir * 1, '#8a5a36', 18, 1);
        px(X + 1, y0 + dir * 3, '#6e4222', 3, 5); px(X + 14, y0 + dir * 3, '#6e4222', 3, 5);
        px(X + 1, y0 + dir * 3, '#8a5a36', 1, 5); px(X + 14, y0 + dir * 3, '#8a5a36', 1, 5);
      }
    });
    spread(14, X => { const Y = 3 + Math.floor(r() * 23), o = r() < .5; px(X, Y, o ? '#ffd36a' : '#8ea0ff', 2, 1); px(X + 1, Y - 1, o ? '#fff2a0' : '#d0d8ff'); });
  } else if (kind === 'shroom') {
    spread(16, (X, k) => {                                            // setas que brotan del suelo y del techo
      const up = k % 3 !== 0, h = 3 + Math.floor(r() * 4), w = 6 + Math.floor(r() * 4), col = ['#18b49c', '#8a64b0', '#ff7ab8'][k % 3];
      const base = up ? bh - 1 : 0, tipY = up ? base - h : base + h;
      px(X + (w >> 1) - 1, Math.min(base, tipY), 2, h + 1, '#d8c8ff');
      for (let j = 0; j < 3; j++) px(X + j, up ? tipY - j : tipY + j, col, w - 2 * j, 1);
      px(X + 2, up ? tipY - 2 : tipY + 2, '#ffffff');
    });
    spread(22, X => { const Y = Math.floor(r() * bh); px(X, Y, '#a0ffe0'); if (r() < .4) px(X + 1, Y, 'rgba(160,255,224,.35)'); });
  } else if (kind === 'crystal') {
    spread(11, (X, k) => {                                            // racimos de cristal
      const up = k % 2 === 0, n = 2 + Math.floor(r() * 3);
      for (let s = 0; s < n; s++) {
        const bx2 = X + s * 3 + (s % 2), h = 5 + Math.floor(r() * 6), sy = up ? bh : 0;
        for (let j = 0; j < h; j++) { const wd = Math.max(1, 3 - Math.floor(j / 3)), yy = up ? sy - 1 - j : sy + j; px(bx2, yy, '#c8f4ff', 1, 1); px(bx2 + 1, yy, '#3ac8ff', Math.max(0, wd - 1), 1); }
        px(bx2, up ? sy - h : sy + h - 1, '#ffffff');
      }
    });
    spread(16, X => px(X, Math.floor(r() * bh), '#c8f4ff'));
  } else if (kind === 'ice') {
    for (let X = 0; X < VW; X += 3 + Math.floor(r() * 4)) {            // carámbanos y escarcha
      const h = 2 + Math.floor(r() * 7);
      for (let j = 0; j < h; j++) px(X, j + 1, j < h - 2 ? '#ffffff' : '#9ae8ff', Math.max(1, 3 - Math.floor(j / 2)), 1);
    }
    for (let X = 0; X < VW; X += 4 + Math.floor(r() * 5)) { const h = 1 + Math.floor(r() * 3); px(X, bh - h, '#e8f6ff', 4 + Math.floor(r() * 3), h); }
    spread(18, X => px(X, 2 + Math.floor(r() * 24), 'rgba(255,255,255,.55)', 2, 1));
  } else if (kind === 'ruins') {
    for (let Y = 0; Y < bh; Y += 4) for (let X = (Y / 4 % 2) * 6; X < VW; X += 12) {   // sillares
      if (r() < .45) continue;
      px(X, Y, th.rock[1 + Math.floor(r() * 2)], 11, 3); px(X, Y, th.rock[2], 11, 1);
    }
    spread(7, X => {                                                  // columnas rotas
      const top = Math.floor(r() * 6);
      px(X - 1, top, '#d6bd86', 12, 3); px(X - 1, top + 2, '#8a7040', 12, 1);
      px(X + 1, top + 3, '#c8ae74', 8, bh - top - 6); for (let j = top + 3; j < bh - 3; j++) { px(X + 3, j, '#a88850'); px(X + 6, j, '#a88850'); }
      px(X + 1, top + 3, '#ead4a0', 1, bh - top - 6);
      px(X - 1, bh - 3, '#d6bd86', 12, 3);
    });
  } else if (kind === 'magma') {
    spread(9, X => {                                                  // venas de lava
      let X2 = X, Y = Math.floor(r() * bh);
      for (let n = 0; n < 34; n++) {
        px(X2 - 1, Y - 1, 'rgba(255,60,20,.25)', 3, 3); px(X2, Y, n % 7 === 3 ? '#ffd23a' : '#ff5a1a');
        X2 += r() < .7 ? 1 : 0; Y = Math.max(1, Math.min(bh - 2, Y + (r() < .5 ? -1 : r() < .6 ? 1 : 0)));
      }
    });
    spread(12, X => { const h = 2 + Math.floor(r() * 4); px(X, 0, '#ff5a1a', 1, h); px(X, h, '#ffd23a'); });
  } else {                                                            // abismo
    spread(7, (X, k) => {                                             // costillas
      for (let rb = 0; rb < 4; rb++) {
        x.strokeStyle = rb % 2 ? '#b89ac8' : '#e0c8e8'; x.lineWidth = 1; x.beginPath(); x.arc(X + rb * 4, bh + 1, 8 - rb * .5, Math.PI * 1.05, Math.PI * 1.95); x.stroke();
      }
    });
    spread(9, X => { const Y = 2 + Math.floor(r() * 25); px(X - 1, Y - 1, 'rgba(255,58,154,.2)', 6, 3); px(X, Y, '#ff3a9a'); px(X + 3, Y, '#ff3a9a'); });
  }
  px(0, 0, th.rock[2], VW, 1);
  return descentArt[f] = c;
}

function drawDescent(ctx) {
  const t = G.stateT, d = G.descent, from = d.from, to = from + 1, top = 64, bh = 29;
  const yOf = f => f === 0 ? 56 : top + (f - 1) * bh + 18;
  const dirOf = f => f % 2 === 0 ? 1 : -1;
  const enter = [60], exit = [];
  for (let f = 0; f < 8; f++) { exit[f] = enter[f] + dirOf(f) * (f ? 350 : 370); enter[f + 1] = exit[f] - dirOf(f) * 29; }
  // cielo y superficie
  const sk = ctx.createLinearGradient(0, 0, 0, top);
  sk.addColorStop(0, '#5aa8f0'); sk.addColorStop(1, '#cdeeff');
  ctx.fillStyle = sk; ctx.fillRect(0, 0, VW, top);
  ctx.fillStyle = '#7fc2e8'; for (let x = 0; x < VW; x += 2) { const h = 20 + Math.sin(x * .02) * 8 + Math.sin(x * .07 + 2) * 4; ctx.fillRect(x, top - h, 2, h); }
  ctx.fillStyle = '#4f9a4a'; for (let x = 0; x < VW; x += 2) { const h = 8 + Math.sin(x * .035 + 1) * 3 + Math.sin(x * .11) * 1.5; ctx.fillRect(x, top - h, 2, h); }
  ctx.fillStyle = '#6fd25a'; ctx.fillRect(0, top - 3, VW, 3);
  // plantas bajo tierra
  for (let f = 1; f < 8; f++) {
    const y = top + (f - 1) * bh, seen = f <= to;
    ctx.drawImage(descentBand(f), 0, y);
    if (!seen) { ctx.fillStyle = 'rgba(6,3,12,.55)'; ctx.fillRect(0, y, VW, bh); }
  }
  // túneles, rampas y vías
  const dark = '#0c0610';
  for (let f = 0; f < 8; f++) {
    const y = yOf(f), a = Math.min(enter[f], exit[f]), b = Math.max(enter[f], exit[f]);
    if (f > 0) { ctx.fillStyle = dark; ctx.fillRect(a, y - 11, b - a, 13); }
    ctx.fillStyle = INK; ctx.fillRect(a, y + 1, b - a, 3);
    ctx.fillStyle = f <= to ? '#c4c6dc' : '#4a4660'; ctx.fillRect(a, y + 1, b - a, 1);
    ctx.fillStyle = '#6e4222'; for (let x = a; x < b; x += 8) ctx.fillRect(x, y + 2, 3, 2);
    if (f < 7) {                                                      // rampa hasta la planta siguiente
      const x1 = exit[f], x2 = enter[f + 1], y1 = y - 4, y2 = yOf(f + 1) - 4;
      ctx.strokeStyle = dark; ctx.lineWidth = 13; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = f < to ? '#c4c6dc' : '#4a4660'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x1, y1 + 5.5); ctx.lineTo(x2, y2 + 5.5); ctx.stroke();
    }
    if (f > 0) {                                                       // faroles dentro del túnel
      ctx.save(); ctx.beginPath(); ctx.rect(a, y - 11, b - a, 13); ctx.clip();
      for (let x = a + 24; x < b - 10; x += 70) {
        ctx.fillStyle = 'rgba(255,190,90,.2)'; ctx.beginPath(); ctx.arc(x, y - 9, 11, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#ffd36a'; ctx.fillRect(x - 1, y - 11, 3, 3);
      }
      ctx.restore();
    }
    if (f > 0) drawText(ctx, `${FLOORS[f].name}`, 6, top + (f - 1) * bh + 8, { color: f <= to ? '#fff4d6' : '#7a6e92' });
    if (f > 0) drawText(ctx, `-${f * 80} M`, VW - 6, top + (f - 1) * bh + 8, { align: 'right', color: f <= to ? '#ffd88a' : '#6f6486' });
  }
  ctx.fillStyle = INK; ctx.fillRect(enter[0] - 24, top - 22, 22, 22);                         // boca de la mina en la superficie
  ctx.fillStyle = '#8a5a36'; ctx.fillRect(enter[0] - 23, top - 21, 20, 20); ctx.fillStyle = dark; ctx.fillRect(enter[0] - 20, top - 16, 14, 16);
  // la vagoneta recorre el trazado
  const path = [[exit[from] - dirOf(from) * 110, yOf(from)], [exit[from], yOf(from)], [enter[to], yOf(to)], [enter[to] + dirOf(to) * 80, yOf(to)]];
  const lens = []; let total = 0;
  for (let i = 0; i < 3; i++) { lens[i] = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]); total += lens[i]; }
  let s = clamp((t - .5) * 92, 0, total), i = 0;
  while (i < 2 && s > lens[i]) { s -= lens[i]; i++; }
  const k = s / lens[i], px = lerp(path[i][0], path[i + 1][0], k), py = lerp(path[i][1], path[i + 1][1], k);
  const hx = path[i + 1][0] - path[i][0], hy = path[i + 1][1] - path[i][1], ang = Math.atan2(hy, Math.abs(hx));
  ctx.save(); ctx.translate(Math.round(px), Math.round(py)); ctx.scale(hx < 0 ? -1 : 1, 1); ctx.rotate(ang);
  const wob = t > .5 && s < total ? Math.round(Math.sin(t * 30)) : 0;
  ctx.drawImage(SPR.miner[0].idle[Math.floor(t * 3) % 2][0], -8, -23 + wob);
  drawCartRig(ctx, 0, 0, s);
  ctx.restore();
  if (t > .5 && s < total) for (let n = 0; n < 2; n++) if (Math.random() < .5) { ctx.fillStyle = ['#ffe27a', '#ffffff'][n]; ctx.fillRect(Math.round(px - Math.sign(hx || 1) * rnd(8, 18)), Math.round(py + rnd(-1, 2)), 1, 1); }
  // textos
  ctx.fillStyle = 'rgba(10,4,18,.62)'; ctx.fillRect(VW / 2 - 130, 10, 260, 40);
  drawText(ctx, `PLANTA ${to + 1}`, VW / 2, 19, { align: 'center', scale: 3, grad: ['#fff19c', '#ff9d2e'] });
  drawText(ctx, FLOORS[to].name, VW / 2, 40, { align: 'center', color: '#e8d6ff' });
  if (t > 2.4 && Math.sin(G.t * 6) > -.3) drawText(ctx, lastDevice === 'touch' ? 'TOCA PARA BAJAR' : 'PULSA ESPACIO', VW / 2, 258, { align: 'center', color: '#fff4d6' });
  hit(0, 0, VW, VH, () => { if (G.stateT > 2.4 && !G.trans) { Audio8.sfx('ok'); startGame(d.next, true); } });
}
// ============ INTERFAZ: menús, marcador y pantallas ============
function panel(ctx, x, y, w, h, a = .92) {
  const r = (i, j, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(x + i, y + j, pw, ph); };
  r(3, 4, w, h, 'rgba(0,0,0,.34)');
  r(2, 0, w - 4, h, INK); r(0, 2, w, h - 4, INK);
  r(2, 1, w - 4, h - 2, '#a8693a'); r(1, 2, w - 2, h - 4, '#a8693a');
  r(2, 1, w - 4, 1, '#e8b478'); r(1, 2, 1, h - 4, '#cf9458'); r(2, h - 2, w - 4, 1, '#6e3e22'); r(w - 2, 2, 1, h - 4, '#6e3e22');
  for (let i = 9; i < w - 14; i += 23) { r(i, 3, 7, 1, '#8a5230'); r(i + 9, h - 4, 6, 1, '#8a5230'); }
  for (let j = 10; j < h - 12; j += 19) { r(3, j, 1, 6, '#8a5230'); r(w - 4, j + 4, 1, 5, '#8a5230'); }
  r(5, 5, w - 10, h - 10, INK);
  r(6, 6, w - 12, h - 12, `rgba(34,18,46,${a})`);
  r(6, 6, w - 12, 1, 'rgba(0,0,0,.35)');
  for (const [i, j] of [[2, 2], [w - 6, 2], [2, h - 6], [w - 6, h - 6]]) { r(i, j, 4, 4, INK); r(i + 1, j + 1, 2, 2, '#c9c6da'); r(i + 1, j + 1, 1, 1, '#ffffff'); }
}

function hit(x, y, w, h, fn, hover) { G.hits.push({ x, y, w, h, fn, hover }); }

function menuList(ctx, items, x, y, gap = 15) {
  G.menu = items;
  G.sel = clamp(G.sel, 0, items.length - 1);
  items.forEach((it, i) => {
    const sel = i === G.sel, label = typeof it.label === 'function' ? it.label() : it.label, yy = y + i * gap;
    const off = sel ? Math.round(Math.sin(G.t * 6) * 1.5) : 0;
    drawText(ctx, label, x, yy, { align: 'center', color: sel ? '#ffe27a' : '#cdbfe0' });
    if (sel) {
      const w = textWidth(label);
      drawText(ctx, '▶', x - w / 2 - 14 - off, yy, { color: '#ff9a3a' });
      drawText(ctx, '◀', x + w / 2 + 8 + off, yy, { color: '#ff9a3a' });
    }
    hit(x - 90, yy - 4, 180, gap, () => { G.sel = i; (it.run || (() => it.change(1)))(); Audio8.sfx('ok'); }, () => { if (G.sel !== i) { G.sel = i; Audio8.sfx('sel'); } });
  });
}
function menuInput() {
  const m = G.menu;
  if (!m || !m.length) return;
  if (menuKeys.up()) { G.sel = (G.sel + m.length - 1) % m.length; Audio8.sfx('sel'); }
  if (menuKeys.down()) { G.sel = (G.sel + 1) % m.length; Audio8.sfx('sel'); }
  const it = m[G.sel];
  if (it.change && (menuKeys.left() || menuKeys.right())) { it.change(menuKeys.left() ? -1 : 1); Audio8.sfx('sel'); }
  if (menuKeys.ok()) { Audio8.sfx('ok'); (it.run || (() => it.change(1)))(); }
}

// ---------- Portada ----------
let titleBg = null, titleRocks = [], logoArt = null;
// Cada letra: trazos gruesos biselados con esquinas redondas, volumen hacia abajo y contorno
const LOGO_GLYPHS = {
  D: ['######..', '#######.', '##...###', '##....##', '##....##', '##....##', '##....##', '##...###', '#######.', '######..'],
  E: ['########', '########', '##......', '##......', '######..', '######..', '##......', '##......', '########', '########'],
  R: ['#######.', '########', '##....##', '##....##', '########', '#######.', '##.###..', '##..###.', '##...###', '##....##'],
  U: ['##....##', '##....##', '##....##', '##....##', '##....##', '##....##', '##....##', '###..###', '########', '.######.'],
  M: ['##....##', '###..###', '########', '########', '##.##.##', '##....##', '##....##', '##....##', '##....##', '##....##'],
  B: ['######..', '#######.', '##...##.', '##...##.', '#######.', '########', '##....##', '##....##', '########', '#######.']
};
function buildLogo() {
  const K = 5, pad = 8, DEPTH = 7;
  return [...'DERRUMBE'].map((ch, li) => {
    const rows = LOGO_GLYPHS[ch], w = 8 * K, h = 10 * K, rng = mulberry(li * 57 + 3);
    const on = (c, r) => r >= 0 && r < 10 && c >= 0 && c < 8 && rows[r][c] === '#';
    const inside = (i, j) => {
      const c = Math.floor(i / K), r = Math.floor(j / K);
      if (!on(c, r)) return false;
      const u = i - c * K, v = j - r * K;
      for (const dx of [-1, 1]) for (const dy of [-1, 1])
        if (!on(c + dx, r) && !on(c, r + dy) && !on(c + dx, r + dy) && (dx < 0 ? u : K - 1 - u) + (dy < 0 ? v : K - 1 - v) < 4) return false;
      return true;
    };
    const solid = (i, j) => { for (let d = 0; d <= DEPTH; d++) if (inside(i, j - d)) return true; return false; };
    const [cv, x] = makeCanvas(w + pad * 2, h + pad * 2 + DEPTH), [face, fx] = makeCanvas(w + pad * 2, h + pad * 2 + DEPTH);
    const put = (g, i, j, col) => { g.fillStyle = col; g.fillRect(pad + i, pad + j, 1, 1); };
    for (let j = -4; j < h + DEPTH + 4; j++)
      for (let i = -4; i < w + 4; i++) {
        if (inside(i, j)) {
          const band = j / h;
          let col = band < .2 ? '#fff0a0' : band < .45 ? '#ffd23a' : band < .7 ? '#ffac28' : '#f4801c';
          if (!inside(i, j - 3)) col = '#fffce0'; else if (!inside(i - 3, j)) col = band < .5 ? '#ffee90' : '#ffc040';
          else if (!inside(i, j + 3)) col = '#b9400f'; else if (!inside(i + 3, j)) col = '#dc6414';
          else if ((i * 13 + j * 29 + li * 7) % 41 === 0) col = '#d9761a';
          put(x, i, j, col); put(fx, i, j, '#fff');
        } else if (solid(i, j)) put(x, i, j, inside(i, j - 2) ? '#a33a14' : inside(i, j - 5) ? '#7a2714' : '#571a12');
        else {
          let near = false;
          for (let a = -3; a <= 3 && !near; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b <= 10 && solid(i + a, j + b)) { near = true; break; }
          if (near) put(x, i, j, '#180a16');
        }
      }
    for (let k = 0; k < 2; k++) {                                    // grietas
      let cx = 3 + rng() * (w - 6), cy = rng() * 8 + k * 24;
      for (let n = 0; n < 13; n++) {
        const i = Math.round(cx), j = Math.round(cy);
        if (inside(i, j) && inside(i, j + 2) && inside(i, j - 2)) { put(x, i, j, '#8a3410'); put(x, i + 1, j, '#fff2a8'); }
        cx += rng() < .5 ? -1 : 1; cy += 1;
      }
    }
    return { cv, face };
  });
}
const [shineC, shineX] = makeCanvas(56, 73);

function drawLogo(ctx) {
  if (!logoArt) logoArt = buildLogo();
  const step = 47, x0 = Math.round(VW / 2 - (step * 7 + 40) / 2) - 8;
  logoArt.forEach((l, i) => {
    const t = clamp((G.t - .15 - i * .09) / .5, 0, 1);
    if (t <= 0) return;
    const x = x0 + i * step, y = Math.round(11 - (1 - easeOutBack(t)) * 110 + (t >= 1 ? Math.sin(G.t * 2 + i * .6) * 1.6 : 0));
    ctx.drawImage(l.cv, x, y);
    const sh = ((G.t * 260) % 1500) - 200 - i * step;              // destello que cruza el título
    if (sh > -30 && sh < 90) {
      shineX.clearRect(0, 0, 56, 73); shineX.drawImage(l.face, 0, 0);
      shineX.globalCompositeOperation = 'source-in'; shineX.fillStyle = 'rgba(255,255,255,.75)';
      shineX.beginPath(); shineX.moveTo(sh, 0); shineX.lineTo(sh + 10, 0); shineX.lineTo(sh - 20, 73); shineX.lineTo(sh - 30, 73); shineX.fill();
      shineX.globalCompositeOperation = 'source-over';
      ctx.drawImage(shineC, x, y);
    }
  });
  if (G.t > 1.2) {                                                  // tablón colgado del título
    const k = easeOutBack(clamp((G.t - 1.2) / .4, 0, 1)), y = Math.round(83 + (1 - k) * -10), sway = Math.round(Math.sin(G.t * 1.6));
    const r = (i, j, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(VW / 2 + i + sway, y + j, w, h); };
    for (const ox of [-56, 54]) for (let j = -8; j < 2; j += 3) r(ox, j, 2, 2, '#c9a070');
    r(-70, 0, 140, 18, INK); r(-69, 1, 138, 16, '#a8693a'); r(-69, 1, 138, 2, '#e0a866'); r(-69, 14, 138, 3, '#6e3e22');
    for (let i = -60; i < 56; i += 27) r(i, 5 + (i & 1) * 6, 9, 1, '#8a5230');
    r(-65, 7, 3, 3, '#d3d5e8'); r(62, 7, 3, 3, '#d3d5e8');
    drawText(ctx, 'EN LA MINA', VW / 2 + sway, y + 5, { align: 'center', color: '#fff0b8', outline: '#3c1c10' });
  }
}

function drawTitle(ctx, logo = true) {
  if (!titleBg) titleBg = { bg: buildBackground('mine'), tiles: buildTiles('mine') };
  drawBackground(ctx, titleBg.bg, G.t * 26, G.t);
  const ts = titleBg.tiles;
  for (const [x0, w, top] of [[0, 9, 14], [21, 9, 14]])
    for (let i = 0; i < w; i++) for (let j = top; j < 17; j++) {
      const m = (j > top ? 1 : 0) | (i < w - 1 || x0 ? 2 : 0) | 4 | (i > 0 || !x0 ? 8 : 0);
      ctx.drawImage(ts.rock[m][(i * 7 + j * 13) & 3], (x0 + i) * TS, j * TS);
    }
  for (const [px, id, dir] of [[54, 0, 0], [96, 1, 0], [420, 0, 1]]) {
    const set = SPR.miner[id], hop = id === 1 ? Math.max(0, Math.sin(G.t * 3)) * 9 : 0;
    const spr = hop > 1 ? set.jump[dir] : px > 400 ? set.cheer[Math.floor(G.t * 3) % 2][dir] : set.idle[Math.floor(G.t * 2 + id) % 2][dir];
    ctx.drawImage(spr, px - 16, 224 - 42 - hop, 32, 44);
  }
  for (const [spr, x] of [[DECOR.cart[0], 426], [DECOR.sign[0], 6]]) ctx.drawImage(spr, x, 226 - spr.height * 2, spr.width * 2, spr.height * 2);
  if (Math.random() < .12) titleRocks.push({ x: rnd(0, VW), y: -10, v: rnd(30, 70), s: rnd(3, 9), r: (Math.random() * 8) | 0 });
  for (const r of titleRocks) { r.y += r.v / 60; r.v += 1.6; ctx.drawImage(boulderSet('mine')[r.r], Math.round(r.x), Math.round(r.y), r.s, r.s); }
  titleRocks = titleRocks.filter(r => r.y < VH);
  ctx.fillStyle = 'rgba(10,3,20,.28)'; ctx.fillRect(0, 0, VW, VH);
  if (logo) drawLogo(ctx);
}

function drawMainMenu(ctx) {
  const items = mainMenu(), h = 20 + items.length * 16;
  panel(ctx, VW / 2 - 100, 100, 200, h, .86);
  menuList(ctx, items, VW / 2, 114, 16);
  drawText(ctx, lastDevice === 'touch' ? 'TOCA UNA OPCIÓN' : '↑ ↓ PARA ELEGIR · ESPACIO PARA ACEPTAR', VW / 2, 246, { align: 'center', color: '#e8d6ff' });
  drawText(ctx, 'MOVER: FLECHAS/AD · SALTAR: ESPACIO · APLASTAR/AGACHARSE: ↓ · DINAMITA: X', VW / 2, 258, { align: 'center', color: '#b9a4d6' });
}

function starRow(ctx, x, y, got, total) {
  for (let i = 0; i < total; i++) drawText(ctx, '★', x + i * 9, y, { color: i < got ? '#ffd23a' : '#4a3a5c' });
}
const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const mapSpeck = [];
function drawLevelSelect(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, '#150b22'); g.addColorStop(1, '#09040f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  hit(4, 3, 64, 16, () => { setState('title'); G.sel = G.progress.unlocked > 1 ? 2 : 1; });
  drawText(ctx, '◀ VOLVER', 10, 9, { color: '#ffe27a' });
  drawText(ctx, '← → ↑ ↓ · ESPACIO', VW - 8, 9, { align: 'right', color: '#b9a4d6' });
  const y0 = 31, rh = 24, cxs = k => 176 + k * 64;
  let selBox = null;
  FLOORS.forEach((F, f) => {
    const th = THEMES[F.theme], y = y0 + f * rh, h = rh - 2;
    const bg = ctx.createLinearGradient(0, y, 0, y + h);
    if (f === 0) { bg.addColorStop(0, '#6cb6f2'); bg.addColorStop(1, '#c4ecff'); } else { bg.addColorStop(0, th.rock[3]); bg.addColorStop(.5, th.rock[0]); bg.addColorStop(1, th.rock[3]); }
    ctx.fillStyle = INK; ctx.fillRect(5, y - 1, 470, h + 2);
    ctx.fillStyle = bg; ctx.fillRect(6, y, 468, h);
    if (!mapSpeck[f]) { const r = mulberry(f * 31 + 5); mapSpeck[f] = Array.from({ length: 46 }, () => [Math.floor(r() * 466), Math.floor(r() * (h - 2)), r() < .5 ? 0 : 1, r() < .3 ? 2 : 1]); }
    if (f === 0) {
      ctx.fillStyle = th.top[0]; for (let x = 6; x < 474; x += 2) { const hh = 4 + Math.round(Math.sin(x * .05) * 2 + Math.sin(x * .13)); ctx.fillRect(x, y + h - hh, 2, hh); }
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(420, y + 4, 24, 3); ctx.fillRect(426, y + 2, 12, 3); ctx.fillRect(60, y + 6, 18, 3);
    } else for (const [i, j, c, s] of mapSpeck[f]) { ctx.fillStyle = c ? th.rock[1] : th.rock[4]; ctx.fillRect(6 + i, y + j + 1, s, s); }
    ctx.fillStyle = f === 0 ? 'rgba(255,255,255,.5)' : th.rock[2]; ctx.fillRect(6, y, 468, 1);
    const open = f * 5 < G.progress.unlocked, done = FLOORS[f].levels.filter((_, k) => G.progress.best[f * 5 + k]).length;
    drawText(ctx, `${f + 1}. ${F.name}`, 13, y + 9, { color: open ? '#fff4d6' : '#9a8fb0' });
    drawText(ctx, `${done}/5`, 467, y + 9, { align: 'right', color: open ? '#ffd88a' : '#6f6486' });
    for (let k = 0; k < 4; k++) {                                       // vía que une los niveles
      const x1 = cxs(k) + 12, x2 = cxs(k + 1) - 12, cy = y + 11;
      ctx.fillStyle = INK; ctx.fillRect(x1, cy - 1, x2 - x1, 3);
      ctx.fillStyle = (f * 5 + k + 1) < G.progress.unlocked ? '#ffd23a' : '#6d6a80'; ctx.fillRect(x1, cy, x2 - x1, 1);
    }
    for (let k = 0; k < 5; k++) {
      const i = f * 5 + k, cx = cxs(k), cy = y + 11, isOpen = i < G.progress.unlocked, b = G.progress.best[i], sel = G.sel === i;
      ctx.fillStyle = INK; ctx.fillRect(cx - 12, cy - 10, 24, 20);
      ctx.fillStyle = !isOpen ? '#3a3048' : b ? '#ffcb3f' : '#fff4d6'; ctx.fillRect(cx - 11, cy - 9, 22, 18);
      ctx.fillStyle = !isOpen ? '#2a2236' : b ? '#ff9d2e' : '#e6c8a0'; ctx.fillRect(cx - 11, cy + 4, 22, 5);
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(cx - 11, cy - 9, 22, 1);
      if (k === 0) { ctx.fillStyle = isOpen ? '#7a4a22' : '#241c2e'; ctx.fillRect(cx - 6, cy + 7, 12, 2); ctx.fillRect(cx - 5, cy + 5, 3, 3); ctx.fillRect(cx + 2, cy + 5, 3, 3); }
      drawText(ctx, isOpen ? String(i + 1) : '?', cx, cy - 4, { align: 'center', color: isOpen ? '#3a1c10' : '#6f6486', outline: isOpen ? (b ? '#ffe9a0' : '#fff4d6') : '#241c2e' });
      if (b) drawText(ctx, b.rank || '', cx + 10, cy - 12, { align: 'center', color: { S: '#ffe27a', A: '#8affd8', B: '#8fd0ff', C: '#d0b8e8' }[b.rank] || '#fff' });
      if (sel) selBox = [cx, cy];
      hit(cx - 14, cy - 12, 28, 24, () => { if (isOpen) { Audio8.sfx('ok'); newRun(i); } else { G.sel = i; Audio8.sfx('bonk'); } }, () => { G.sel = i; });
    }
  });
  if (selBox) {
    const [cx, cy] = selBox, p = Math.sin(G.t * 8) > 0;
    ctx.strokeStyle = p ? '#ffffff' : '#ff9d2e'; ctx.lineWidth = 2; ctx.strokeRect(cx - 14, cy - 12, 28, 24);
    ctx.drawImage(SPR.head[0], cx - 40 + Math.round(Math.sin(G.t * 6) * 1.5), cy - 8);
  }
  ctx.fillStyle = '#150b22'; ctx.fillRect(100, 0, 280, 28);
  drawText(ctx, 'MAPA DE LA MINA', VW / 2, 13, { align: 'center', scale: 2, grad: ['#fff19c', '#ff9d2e'] });
  // ficha del nivel elegido
  const i = G.sel, def = LEVELS[i], b = G.progress.best[i], open = i < G.progress.unlocked;
  panel(ctx, 6, 229, 468, 39);
  drawText(ctx, `NIVEL ${i + 1}: ${def.name}`, 16, 239, { color: open ? '#ffe27a' : '#9a8fb0' });
  drawText(ctx, FLOORS[def.floor].name + (def.cart ? ' · EN VAGONETA' : ''), 464, 239, { align: 'right', color: '#cdbfe0' });
  if (!open) drawText(ctx, 'BLOQUEADO: SUPERA EL NIVEL ANTERIOR', 16, 254, { color: '#ff8a94' });
  else if (!b) drawText(ctx, 'SIN COMPLETAR', 16, 254, { color: '#9d8cbc' });
  else {
    drawText(ctx, `RANGO ${b.rank || '-'}`, 16, 254, { color: '#8affd8' });
    drawText(ctx, `TESORO ${b.treasure || 0}`, 96, 254, { color: '#ffd23a' });
    drawText(ctx, `TIEMPO ${fmtTime(b.time)}`, 190, 254, { color: '#e8d6ff' });
    starRow(ctx, 300, 254, b.relics, 3);
  }
}

// ---------- Marcador ----------
function drawHUD(ctx) {
  const shade = ctx.createLinearGradient(0, 0, 0, 34);
  shade.addColorStop(0, 'rgba(8,2,14,.72)'); shade.addColorStop(1, 'rgba(8,2,14,0)');
  ctx.fillStyle = shade; ctx.fillRect(0, 0, VW, 34);
  G.players.forEach((p, i) => {
    const y = 6 + i * 14;
    ctx.drawImage(SPR.head[p.id], 3, y - 4);
    for (let h = 0; h < 3; h++) {
      if (h < p.hp) ctx.drawImage(SPR.item.heart, 22 + h * 11, y - 1);
      else { ctx.globalAlpha = .28; ctx.drawImage(SPR.item.heart, 22 + h * 11, y - 1); ctx.globalAlpha = 1; }
    }
    let x = 60;
    const slot = (spr, dy, label) => { ctx.drawImage(spr, x, y + dy); if (label) drawText(ctx, label, x + 13, y + 1); x += label ? 14 + textWidth(label) + 3 : 15; };
    if (p.shield) slot(SPR.item.shield, -3);
    if (p.boots) slot(SPR.item.boots, -2);
    if (p.magnet > 0) slot(SPR.item.magnet, -2, String(Math.ceil(p.magnet)));
    if (p.shovel) slot(SPR.item.shovel, -3);
    if (p.feather > 0) slot(SPR.item.feather, -3, String(Math.ceil(p.feather)));
    if (p.dynamite > 0) slot(SPR.item.dynamite, -3, '×' + p.dynamite);
  });
  drawText(ctx, 'VIDAS ×' + G.lives, 6, 6 + G.players.length * 14, { color: '#ffb8c0' });
  // tesoro, ídolos, letras y tiempo
  ctx.drawImage(SPR.item.coin, VW - 52, 3);
  drawText(ctx, String(G.treasure), VW - 6, 4, { align: 'right', color: '#ffe27a' });
  drawText(ctx, fmtTime(W.playTime), VW - 70, 4, { align: 'right', color: '#e8d6ff' });
  for (let i = 0; i < W.relicsTotal; i++) {
    ctx.globalAlpha = i < W.relics ? 1 : .22;
    ctx.drawImage(SPR.item.relic, VW - 45 + i * 13, 14);
    ctx.globalAlpha = 1;
  }
  [...'MINA'].forEach((ch, i) => drawText(ctx, ch, VW - 94 + i * 9, 21, { color: W.letters & (1 << i) ? '#fff19c' : '#4a3a5c' }));
  if (W.freezeT > 0) { ctx.drawImage(SPR.item.clock, VW - 124, 14); drawText(ctx, String(Math.ceil(W.freezeT)), VW - 108, 21, { color: '#8fd0ff' }); }
  // recorrido
  const bw = 150, x0 = VW / 2 - bw / 2;
  ctx.fillStyle = INK; ctx.fillRect(x0 - 2, 6, bw + 4, 6); ctx.fillStyle = '#3a2a4c'; ctx.fillRect(x0, 8, bw, 2);
  const frac = v => clamp(v / (W.pw - TS * 4), 0, 1) * bw;
  ctx.fillStyle = '#58477a'; ctx.fillRect(x0, 8, frac(W.build), 2);
  if (!W.calm) { ctx.fillStyle = W.beast ? '#ff5a2a' : '#b0605a'; ctx.fillRect(x0, 8, frac(W.front), 2); }
  for (const s of W.spawns) if (s.ch === 'C') { ctx.fillStyle = W.check.x >= s.tx * TS - 6 ? '#ffe27a' : '#8b8798'; ctx.fillRect(Math.round(x0 + frac(s.tx * TS)), 5, 1, 8); }
  for (const p of G.players) if (!p.dead) { ctx.fillStyle = INK; ctx.fillRect(Math.round(x0 + frac(p.x)) - 2, 6, 6, 6); ctx.fillStyle = p.id ? '#46dcc0' : '#ffcb2f'; ctx.fillRect(Math.round(x0 + frac(p.x)) - 1, 7, 4, 4); }
  if (W.cartEnd > 0) { ctx.fillStyle = '#ff9a3a'; ctx.fillRect(Math.round(x0 + frac(W.cartEnd)), 4, 1, 9); }
  ctx.fillStyle = '#8fe07a'; ctx.fillRect(x0 + bw, 4, 1, 9); ctx.fillRect(x0 + bw + 1, 4, 4, 3);
  drawText(ctx, `PLANTA ${W.def.floor + 1} · ${W.def.k + 1}/5`, VW / 2, 20, { align: 'center', color: '#d8c8f0' });
  // carteles
  if (W.activeSign && G.state === 'playing') {
    let msg = W.activeSign.text;
    if (lastDevice === 'touch') msg = msg.replace('las flechas o con A y D', 'los botones ← y →').replace('con ESPACIO', 'con el botón de salto')
      .replace('Mantén SALTO', 'Mantén el salto').replace('con X', 'con su botón').replace('pulsa ABAJO', 'pulsa ↓');
    const words = msg.split(' '), lines = [''];
    for (const w of words) { const l = lines[lines.length - 1]; if (textWidth(l + ' ' + w) > 300 && l) lines.push(w); else lines[lines.length - 1] = l ? l + ' ' + w : w; }
    const h = 14 + lines.length * 11, y = 36;
    panel(ctx, VW / 2 - 165, y, 330, h);
    lines.forEach((l, i) => drawText(ctx, l, VW / 2, y + 8 + i * 11, { align: 'center' }));
  }
  if (G.intro > 0) {
    const k = easeOutCubic(clamp((2.8 - G.intro) / .4, 0, 1)) - easeOutCubic(clamp((.4 - G.intro) / .4, 0, 1));
    const x = VW / 2 - (1 - k) * 420;
    ctx.fillStyle = 'rgba(16,7,26,.8)'; ctx.fillRect(x - 240, 92, 480, 48);
    ctx.fillStyle = '#ffb02e'; ctx.fillRect(x - 240, 92, 480, 2); ctx.fillRect(x - 240, 138, 480, 2);
    drawText(ctx, `NIVEL ${W.n + 1} · ${FLOORS[W.def.floor].name}`, x, 99, { align: 'center', color: '#ffb8c0' });
    drawText(ctx, W.def.name, x, 113, { align: 'center', scale: 3, grad: ['#fff19c', '#ff9d2e'] });
  }
  if (G.banner && G.banner.t > 0) drawText(ctx, G.banner.text, VW / 2, 62, { align: 'center', scale: 2, color: '#ffe27a', alpha: Math.min(1, G.banner.t * 2) });
}

// ---------- Pausa, resultados y final ----------
function dim(ctx, a = .6) { ctx.fillStyle = `rgba(8,3,16,${a})`; ctx.fillRect(0, 0, VW, VH); }

function drawPause(ctx) {
  dim(ctx);
  panel(ctx, VW / 2 - 100, 60, 200, 146);
  drawText(ctx, 'PAUSA', VW / 2, 72, { align: 'center', scale: 2, color: '#ffe27a' });
  menuList(ctx, G.pauseItems, VW / 2, 100, 18);
}

function drawComplete(ctx) {
  dim(ctx, .55);
  const r = G.result, t = G.stateT;
  panel(ctx, VW / 2 - 110, 16, 220, 238);
  drawText(ctx, '¡NIVEL SUPERADO!', VW / 2, 28, { align: 'center', scale: 2, grad: ['#fff19c', '#ff9d2e'] });
  drawText(ctx, `${FLOORS[W.def.floor].name} · NIVEL ${W.n + 1}`, VW / 2, 46, { align: 'center', color: '#cdbfe0' });
  const row = (i, label, value, color) => {
    if (t < .35 + i * .3) return;
    drawText(ctx, label, VW / 2 - 90, 66 + i * 15, { color: '#cdbfe0' });
    drawText(ctx, value, VW / 2 + 90, 66 + i * 15, { align: 'right', color });
  };
  const k = clamp((t - .35) / .8, 0, 1);
  row(0, 'TESORO', `${Math.round(r.treasure * k)} / ${r.treasureTotal}`, '#ffe27a');
  row(1, 'TIEMPO', fmtTime(r.time), '#e8d6ff');
  row(2, 'CAÍDAS', String(r.deaths), '#ff8a94');
  row(3, 'ÍDOLOS', '', '#ffd23a');
  if (t > 1.25) for (let i = 0; i < r.relicsTotal; i++) { ctx.globalAlpha = i < r.relics ? 1 : .2; ctx.drawImage(SPR.item.relic, VW / 2 + 52 + i * 13, 107); ctx.globalAlpha = 1; }
  if (t > 1.45) { drawText(ctx, 'LETRAS', VW / 2 - 90, 131, { color: '#cdbfe0' }); [...'MINA'].forEach((ch, i) => drawText(ctx, ch, VW / 2 + 60 + i * 9, 131, { color: r.letters ? '#fff19c' : '#4a3a5c' })); }
  if (t > 1.8) {
    drawText(ctx, 'RANGO', VW / 2 - 90, 160, { color: '#cdbfe0' });
    drawText(ctx, r.rank, VW / 2 + 82, 152, { align: 'center', scale: 4, color: { S: '#ffe27a', A: '#8affd8', B: '#8fd0ff', C: '#d0b8e8' }[r.rank] });
  }
  if (t > 2) menuList(ctx, completeMenu(), VW / 2, 188, 18); else G.menu = null;
}

function drawGameOver(ctx) {
  dim(ctx, .72);
  drawText(ctx, 'SIN VIDAS', VW / 2, 66, { align: 'center', scale: 4, grad: ['#ff9aa0', '#d8283c'] });
  drawText(ctx, 'LA MONTAÑA HA GANADO ESTA VEZ', VW / 2, 108, { align: 'center', color: '#e8d6ff' });
  const h = SPR.miner[0].hurt[0];
  ctx.drawImage(h, VW / 2 - 16, 122, 32, 44);
  menuList(ctx, G.overItems, VW / 2, 184, 18);
}

function drawEnding(ctx) {
  const t = G.stateT;
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, '#3a2f7a'); g.addColorStop(.45, '#e0607a'); g.addColorStop(.75, '#ffb45a'); g.addColorStop(1, '#ffe9a0');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = 'rgba(255,244,190,.13)';
  for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + t * .12; ctx.beginPath(); ctx.moveTo(330, 170); ctx.arc(330, 170, 300, a, a + .24); ctx.fill(); }
  ctx.fillStyle = '#fff4c0'; ctx.beginPath(); ctx.arc(330, 170, 34, 0, 6.29); ctx.fill();
  for (const [x0, y0, k, sp] of [[30, 138, 1, 5], [190, 104, 1.4, 3], [390, 128, .8, 7]]) {          // nubes
    const x = Math.round((x0 + t * sp) % (VW + 120)) - 60;
    for (const [i, j, w, h, c] of [[0, 8, 58, 7, 'rgba(255,214,224,.8)'], [8, 3, 24, 7, 'rgba(255,230,236,.85)'], [26, 0, 20, 10, 'rgba(255,230,236,.85)'], [6, 14, 46, 2, 'rgba(206,130,170,.55)']])
      { ctx.fillStyle = c; ctx.fillRect(x + Math.round(i * k), y0 + Math.round(j * k), Math.round(w * k), Math.round(h * k)); }
  }
  ctx.fillStyle = '#4a2a58';
  for (let i = 0; i < 5; i++) {                                                                        // pájaros
    const x = Math.round((t * 24 + i * 29 + 60) % (VW + 60)) - 30, y = 126 + ((i * 17) % 34) + Math.round(Math.sin(t * 2 + i) * 4), up = Math.sin(t * 8 + i * 2) > 0 ? -2 : 1;
    ctx.fillRect(x, y, 2, 2); ctx.fillRect(x - 3, y + up, 3, 1); ctx.fillRect(x + 2, y + up, 3, 1);
  }
  const hill = (col, base, a, f, ph) => { ctx.fillStyle = col; for (let x = 0; x < VW; x += 2) { const y = base + Math.sin(x * f + ph) * a + Math.sin(x * f * 2.7 + ph * 2) * a * .4; ctx.fillRect(x, y | 0, 2, VH - y); } };
  hill('#8a4a7a', 180, 18, .018, 1); hill('#5a3a68', 205, 14, .025, 4);
  ctx.fillStyle = '#4a2c58'; ctx.beginPath(); ctx.moveTo(14, 232); ctx.lineTo(74, 164); ctx.lineTo(96, 174); ctx.lineTo(150, 232); ctx.fill();   // la montaña
  ctx.fillStyle = '#8a5230'; ctx.fillRect(66, 208, 30, 24); ctx.fillStyle = '#c08a54'; ctx.fillRect(64, 206, 34, 4); ctx.fillStyle = '#170a18'; ctx.fillRect(70, 212, 22, 20);
  for (let k = 0; k < 9; k++) {                                                                        // polvo del derrumbe
    const f = (t * .22 + k / 9) % 1, rr = 4 + f * 13;
    ctx.fillStyle = `rgba(222,190,200,${.5 * (1 - f)})`; ctx.beginPath(); ctx.arc(81 + Math.sin(k * 2.4) * 10 + f * 18, 210 - f * 74, rr, 0, 6.29); ctx.fill();
  }
  hill('#4f8a46', 228, 7, .02, 2); hill('#3a6a34', 244, 5, .034, 5);
  for (let i = 0; i < 34; i++) { const x = (i * 61) % VW, y = 240 + (i * 13) % 26; ctx.fillStyle = ['#ffd23a', '#ff8ab8', '#ffffff'][i % 3]; ctx.fillRect(x, y, 2, 2); ctx.fillStyle = '#2c5228'; ctx.fillRect(x, y + 2, 1, 2); }
  for (let i = 0; i < 70; i++) {
    const x = (i * 71 + Math.sin(t + i) * 12 + VW) % VW, y = ((t * (20 + i % 5 * 9) + i * 53) % (VH + 20)) - 10;
    ctx.fillStyle = ['#ffd23a', '#ff6fb0', '#46dcc0', '#ffffff', '#8fd0ff'][i % 5]; ctx.fillRect(x | 0, y | 0, 2, 3);
  }
  G.players.forEach((p, i) => {
    const set = SPR.miner[p.id], x = VW / 2 - 30 + i * 46 - (G.duo ? 0 : -14), hop = Math.abs(Math.sin(t * 4 + i * 1.3)) * 16;
    ctx.drawImage(set.cheer[hop > 7 ? 1 : 0][0], x - 16, 188 - hop, 32, 44);
  });
  ctx.drawImage(SPR.item.relic, VW / 2 - 66, 214, 22, 30);
  ctx.drawImage(SPR.item.ruby, VW / 2 + 48, 222, 26, 24);
  drawText(ctx, '¡HAS ESCAPADO!', VW / 2, 28, { align: 'center', scale: 4, grad: ['#fff8c0', '#ffb02e'] });
  if (t > .8) drawText(ctx, `TESORO ${G.total.treasure} · ÍDOLOS ${totalRelics()}/${LEVELS.length * 3} · CAÍDAS ${G.total.deaths}`, VW / 2, 70, { align: 'center', color: '#ffffff' });
  if (t > 1.4) drawText(ctx, totalRelics() >= LEVELS.length * 3 ? '¡TODOS LOS ÍDOLOS! ERES LEYENDA DE LA MINA' : 'QUEDAN ÍDOLOS ESCONDIDOS EN LAS 8 PLANTAS...', VW / 2, 84, { align: 'center', color: '#ffe9b0' });
  if (t > 2) menuList(ctx, [{ label: 'VOLVER AL MENÚ', run: () => goTitle() }], VW / 2, 110); else G.menu = null;
}

function drawIris(ctx) {
  const tr = G.trans;
  if (!tr) return;
  const k = tr.t / tr.dur, max = 560;
  const r = tr.out ? max * (1 - easeOutCubic(k)) : max * k * k;
  ctx.fillStyle = '#07040d';
  ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.moveTo(tr.x + Math.max(0, r), tr.y); ctx.arc(tr.x, tr.y, Math.max(0, r), 0, 6.29, true); ctx.fill('evenodd');
}
// ============ ESTADO DEL JUEGO Y BUCLE ============
const loadProgress = () => {
  const p = store.get('progress2', null);
  return p && typeof p.unlocked === 'number' && p.best && typeof p.best === 'object' ? p : { unlocked: 1, best: {} };
};
const G = {
  state: 'title', t: 0, stateT: 0, sel: 0, menu: null, hits: [], duo: false,
  lives: 5, treasure: 0, nextLife: 150, treasureStart: 0, players: [], banner: null, intro: 0, trans: null, deadT: 0, doneT: 0, exitT: 0, result: null,
  total: { treasure: 0, relics: 0, deaths: 0 }, descent: null,
  progress: loadProgress()
};

const activePlayers = () => G.players.filter(p => !p.dead && !p.ghost);
const furthest = () => clamp(G.progress.unlocked - 1, 0, LEVELS.length - 1);
const totalRelics = () => Object.values(G.progress.best).reduce((a, b) => a + (b && b.relics || 0), 0);

function setState(s) { G.state = s; G.stateT = 0; G.sel = 0; G.menu = null; }
function irisTo(fn, x = VW / 2, y = VH / 2) { if (!G.trans) G.trans = { t: 0, dur: .45, out: true, x, y, fn }; }

function goTitle() { irisTo(() => { setState('title'); G.t = 0; Audio8.tempo(1); Audio8.music('title'); }); }

const toggleMusic = () => Audio8.toggle('music'), toggleSfx = () => Audio8.toggle('sfx');
const mainMenu = () => {
  const cont = G.progress.unlocked > 1, m = [];
  m.push({ label: cont ? `CONTINUAR · NIVEL ${furthest() + 1}` : 'JUGAR', run: () => newRun(furthest()) });
  if (cont) m.push({ label: 'NUEVA PARTIDA', run: () => newRun(0) });
  m.push({ label: 'MAPA DE NIVELES', run: () => { setState('levels'); G.sel = furthest(); } });
  m.push({ label: () => 'JUGADORES: ' + (G.duo ? '2' : '1'), change: () => { G.duo = !G.duo; } });
  m.push({ label: () => 'MÚSICA: ' + (Audio8.cfg.music ? 'SÍ' : 'NO'), change: toggleMusic });
  m.push({ label: () => 'SONIDO: ' + (Audio8.cfg.sfx ? 'SÍ' : 'NO'), change: toggleSfx });
  return m;
};
G.pauseItems = [
  { label: 'CONTINUAR', run: () => { G.state = 'playing'; Audio8.duck(false); } },
  { label: 'REINICIAR NIVEL', run: () => { Audio8.duck(false); startGame(W.n); } },
  { label: () => 'MÚSICA: ' + (Audio8.cfg.music ? 'SÍ' : 'NO'), change: () => { Audio8.toggle('music'); Audio8.duck(true); } },
  { label: () => 'SONIDO: ' + (Audio8.cfg.sfx ? 'SÍ' : 'NO'), change: toggleSfx },
  { label: 'MENÚ PRINCIPAL', run: () => { Audio8.duck(false); goTitle(); } }
];
const completeMenu = () => {
  const down = W.def.k === 4 && W.def.floor < FLOORS.length - 1;
  return [
    { label: down ? '¡A LA VAGONETA!' : 'SIGUIENTE NIVEL', run: () => { if (down) irisTo(startDescent); else startGame(W.n + 1, true); } },
    { label: 'REPETIR NIVEL', run: () => startGame(W.n) },
    { label: 'MENÚ PRINCIPAL', run: () => goTitle() }
  ];
};
G.overItems = [
  { label: 'REINTENTAR', run: () => { G.lives = 3; startGame(W.n); } },
  { label: 'MENÚ PRINCIPAL', run: () => goTitle() }
];

function newRun(level) {
  G.total = { treasure: 0, relics: 0, deaths: 0 };
  G.lives = 5; G.treasure = 0; G.treasureStart = 0; G.nextLife = 150;
  startGame(level);
}

const CART_HINT = lastDevice => (lastDevice === 'touch' ? 'VAGONETA: SALTA Y AGÁCHATE (BOTÓN ↓)' : 'VAGONETA: SALTA Y AGÁCHATE CON ↓');
function startGame(level, keep) {
  irisTo(() => {
    if (keep) G.treasureStart = G.treasure; else G.treasure = G.treasureStart;
    loadLevel(level);
    const c = W.check, gap = W.inCart ? 30 : 14;
    G.players = (G.duo ? [0, 1] : [0]).map(i => {
      const p = makePlayer(i, c.x + 3 - i * gap, c.y + 2);       // las mejoras no pasan de un nivel a otro
      if (W.inCart) startRoll(p, W.camX - 30 - i * gap);
      return p;
    });
    G.deadT = 0; G.doneT = 0; G.exitT = 0; G.intro = 2.8; G.banner = W.inCart ? { text: CART_HINT(lastDevice), t: 5.6 } : null;
    setState('playing');
    updateCamera(0, true);
    G.players.forEach((p, i) => { if (p.roll) { p.x = W.camX - 30 - i * gap; } });
    Audio8.tempo(1); Audio8.music(W.def.music);
  });
}

// El minero llega a la puerta: entra él solo (o sube a la vagoneta de la boca de la mina)
function reachExit(p, e) {
  if (W.done) return;
  W.done = true; G.doneT = 0; G.exitT = 0;
  W.exit = { x: e.x + 14, kind: e.kind };
  for (const q of G.players) {
    if (q.ghost || q.dead) { q.ghost = false; q.dead = false; q.x = p.x - 14; q.y = p.y; q.hp = 1; }
    q.done = true; q.door = null; q.vx = q.vy = 0; q.duck = false; q.inv = 0;
    q.wall = 0; q.pound = 0; q.jumping = false; q.airJump = false; q.sx = q.sy = 1; q.lock = 0; q.drop = 0; q.rideE = null; q.roll = null; q.derail = 0; q.hurtT = 0;   // pose de partida limpia
  }
  Audio8.music(null); Audio8.sfx('win');
  for (let i = 0; i < 40; i++) burst(p.x + 5, p.y - 4, 1, { col: ['#ffd23a', '#ff6fb0', '#46dcc0', '#ffffff'], angle: -1.57, spread: 1.3, min: 60, max: 210, g: 260, life: .9, size: 2 });
}

function finishLevel() {
  const deaths = W.deaths, ratio = W.treasureTotal ? Math.min(1, W.treasure / W.treasureTotal) : 1;
  const score = ratio * 50 + W.relics / Math.max(1, W.relicsTotal) * 30 + Math.max(0, 20 - deaths * 5);
  const rank = score >= 88 ? 'S' : score >= 68 ? 'A' : score >= 45 ? 'B' : 'C';
  G.result = { treasure: W.treasure, treasureTotal: W.treasureTotal, time: W.playTime, deaths, relics: W.relics, relicsTotal: W.relicsTotal, rank, letters: W.lettersDone };
  G.total.treasure += W.treasure; G.total.relics += W.relics; G.total.deaths += deaths;
  const pr = G.progress, best = pr.best[W.n], order = 'CBAS';
  pr.unlocked = Math.max(pr.unlocked, Math.min(LEVELS.length, W.n + 2));
  pr.best[W.n] = { time: best ? Math.min(best.time, W.playTime) : W.playTime, relics: Math.max(best ? best.relics : 0, W.relics),
    treasure: Math.max(best ? best.treasure || 0 : 0, W.treasure), rank: best && order.indexOf(best.rank) > order.indexOf(rank) ? best.rank : rank };
  store.set('progress2', pr);
  if (W.n + 1 >= LEVELS.length) irisTo(() => { setState('ending'); Audio8.tempo(1); Audio8.music('ending'); });
  else setState('complete');
}

function startDescent() {
  G.descent = { from: W.def.floor, next: W.n + 1 };
  setState('descent'); Audio8.tempo(1); Audio8.music('mine');
}

function updateGhosts(dt) {
  const alive = activePlayers();
  for (const p of G.players) {
    if (p.dead && !p.ghost && p.deadT > 1.1 && alive.length && G.duo) { p.ghost = true; p.ghostT = 0; p.x = W.camX + 20; p.y = 90; }
    if (p.ghost && alive.length) {
      const q = alive[0];
      p.ghostT += dt;
      p.x = approach(p.x, q.x - q.face * 6, (30 + Math.abs(q.x - p.x) * .8) * dt);
      p.y = approach(p.y, q.y - 10, (24 + Math.abs(q.y - p.y) * .7) * dt);
      if (p.ghostT > .7 && Math.hypot(p.x - q.x, p.y - q.y) < 17) {
        p.ghost = p.dead = false; p.hp = 2; p.inv = 2.2; p.x = q.x; p.y = q.y; p.vx = -q.face * 60; p.vy = -200;
        Audio8.sfx('revive');
        burst(p.x + 5, p.y + 7, 24, { col: ['#bfefff', '#ffffff'], min: 40, max: 130, life: .35, glow: true });
      }
    }
  }
}

function playStep(dt) {
  if (W.freeze > 0) {                                       // pausa de impacto: no perder el salto pulsado
    W.freeze -= dt;
    G.players.forEach((p, i) => { if (readInput(i, G.duo).jumpP) p.buf = PH.buffer; });
    return;
  }
  if (G.intro > 0) G.intro -= dt;
  if (G.banner) G.banner.t -= dt;
  const inputs = G.players.map((p, i) => readInput(i, G.duo));
  if (!W.running) {
    W.idleT = (W.idleT || 0) + dt;
    const rolling = G.players.some(p => p.roll);
    if (W.inCart ? !rolling && W.idleT > .2 : inputs.some(n => n.left || n.right || n.jump) || W.idleT > 6) W.running = true;
  } else W.idleT = 0;
  G.players.forEach((p, i) => { if (!p.ghost) { updatePlayer(p, inputs[i], dt); interact(p, inputs[i]); } });
  updateEntities(dt);
  updateWorld(dt);
  updateGhosts(dt);
  updateCamera(dt);
  if (W.done) {
    G.exitT += dt;
    if (G.players.every(p => p.door && p.door.phase === 3)) G.doneT += dt; else G.doneT = 0;
    if ((G.doneT > .6 || G.exitT > 14) && !G.trans) finishLevel();
    return;
  }
  if (!activePlayers().length) {
    if ((G.deadT += dt) > 1.35 && !G.trans) {
      if (G.lives !== Infinity) G.lives--;
      if (G.lives <= 0) { setState('gameover'); Audio8.music(null); Audio8.sfx('over'); return; }
      const p0 = G.players[0];
      irisTo(() => {
        respawnLevel();
        const c = W.check;
        G.players.forEach((p, i) => {
          const fresh = makePlayer(i, c.x + 3 - i * 12, c.y + 2);       // al morir se pierden las mejoras
          fresh.inv = 1; fresh.hp = 3;
          if (W.inCart) startRoll(fresh, W.camX - 30 - i * 14);
          Object.assign(p, fresh);
        });
        G.deadT = 0;
        Audio8.music(W.def.music);
      }, clamp((p0.x - W.camX) * ZOOM, 40, VW - 40), clamp((p0.y - W.camY) * ZOOM, 40, VH - 40));
    }
  } else G.deadT = 0;
}

function step(dt) {
  G.t += dt; G.stateT += dt;
  if (G.trans) {
    const tr = G.trans;
    tr.t += dt;
    if (tr.t >= tr.dur) {
      if (tr.out) { tr.fn(); tr.out = false; tr.t = 0; if (W && G.state === 'playing' && G.players[0]) { tr.x = (G.players[0].x - W.camX + 5) * ZOOM; tr.y = (G.players[0].y - W.camY + 7) * ZOOM; } }
      else G.trans = null;
    }
    if (tr.out) return;
  }
  switch (G.state) {
    case 'title': menuInput(); if (!G.trans && anyPressed('KeyF')) toggleFull(); break;
    case 'levels': {
      const n = LEVELS.length, mv = d => { G.sel = (G.sel + d + n) % n; Audio8.sfx('sel'); };
      if (menuKeys.left()) mv(-1);
      if (menuKeys.right()) mv(1);
      if (menuKeys.up()) mv(-5);
      if (menuKeys.down()) mv(5);
      if (menuKeys.ok()) { if (G.sel < G.progress.unlocked) { Audio8.sfx('ok'); newRun(G.sel); } else Audio8.sfx('bonk'); }
      if (menuKeys.back()) { setState('title'); G.sel = G.progress.unlocked > 1 ? 2 : 1; }
      break;
    }
    case 'descent':
      if (((menuKeys.ok() && G.stateT > 2.4) || G.stateT > 7) && !G.trans) { Audio8.sfx('ok'); startGame(G.descent.next, true); }
      break;
    case 'playing':
      if (menuKeys.pause() && !W.done) { setState('paused'); Audio8.sfx('pause'); Audio8.duck(true); break; }
      playStep(dt);
      updateEffects(dt);
      break;
    case 'paused':
      if (menuKeys.pause()) { G.state = 'playing'; Audio8.duck(false); } else menuInput();
      break;
    case 'complete': case 'gameover':
      updateEffects(dt); menuInput(); break;
    case 'ending': menuInput(); break;
  }
  if (anyPressed('KeyM')) {
    const on = !(Audio8.cfg.music || Audio8.cfg.sfx);
    if (Audio8.cfg.music !== on) Audio8.toggle('music');
    if (Audio8.cfg.sfx !== on) Audio8.toggle('sfx');
  }
}

function render() {
  G.hits = [];
  const inGame = !['title', 'levels', 'ending', 'descent'].includes(G.state);
  bx.clearRect(0, 0, VW, VH);
  switch (G.state) {
    case 'title': drawTitle(bx); drawMainMenu(bx); break;
    case 'levels': drawLevelSelect(bx); break;
    case 'descent': drawDescent(bx); break;
    case 'ending': drawEnding(bx); break;
    default:
      drawWorld(wx); drawHUD(bx);
      if (G.state === 'paused') drawPause(bx);
      if (G.state === 'complete') drawComplete(bx);
      if (G.state === 'gameover') drawGameOver(bx);
  }
  drawIris(bx);
  if (inGame) present(wc);
  present(buf);
}

// Ampliación nítida: primero a un múltiplo entero y después al tamaño exacto de la pantalla
const upscales = new Map();
function present(layer) {
  const k = Math.max(1, Math.ceil(screen2.width / layer.width - .02));
  let up = upscales.get(layer);
  if (!up || up[0].width !== layer.width * k) { up = makeCanvas(layer.width * k, layer.height * k); upscales.set(layer, up); }
  const [c, x] = up;
  x.clearRect(0, 0, c.width, c.height);
  x.drawImage(layer, 0, 0, c.width, c.height);
  screenCtx.imageSmoothingEnabled = true;
  screenCtx.drawImage(c, 0, 0, screen2.width, screen2.height);
}

function autoPause() { if (G.state === 'playing' && !W.done) { setState('paused'); Audio8.duck(true); } }
function toggleFull() {
  try {
    const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    if (p && p.catch) p.catch(() => { });
  } catch (e) { }
}

// ---------- Pantalla ----------
const screen2 = document.getElementById('juego'), screenCtx = screen2.getContext('2d');
function resize() {
  const s = Math.max(.2, Math.min(innerWidth / VW, innerHeight / VH)), dpr = Math.min(2, devicePixelRatio || 1);
  const w = Math.floor(VW * s), h = Math.floor(VH * s);
  screen2.width = Math.round(w * dpr); screen2.height = Math.round(h * dpr);
  screen2.style.width = w + 'px'; screen2.style.height = h + 'px';
}
addEventListener('resize', resize);

const toLocal = e => { const r = screen2.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * VW, (e.clientY - r.top) / r.height * VH]; };
const hitAt = e => { const [x, y] = toLocal(e); return G.hits.find(h => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h); };
screen2.addEventListener('pointerdown', e => { Audio8.unlock(); screen2.focus(); const h = hitAt(e); if (h && !G.trans) h.fn(); });
screen2.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const h = hitAt(e); if (h && h.hover) h.hover(); } });
addEventListener('keydown', e => { if (e.code === 'KeyF' && !e.repeat && G.state === 'playing') toggleFull(); });
addEventListener('pointerdown', () => Audio8.unlock());

let last = performance.now(), acc = 0;
function loop(now) {
  acc += Math.min(.1, (now - last) / 1000);
  last = now;
  pollPads();
  while (acc >= 1 / 120) {
    step(1 / 120);
    pressed.clear();
    acc -= 1 / 120;
  }
  render();
  requestAnimationFrame(loop);
}

buildSprites();
buildDecor();
buildBeast();
resize();
screen2.focus();
Audio8.music('title');
requestAnimationFrame(loop);
