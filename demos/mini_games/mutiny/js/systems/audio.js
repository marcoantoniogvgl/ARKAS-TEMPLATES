/* Sonido sintetizado con WebAudio (sin archivos) y ajustes guardados.
   Si el navegador no lo permite, todo funciona en silencio. */
MT.Settings = {
  data: { sound: true, music: true, quality: 'alta', tuto: false },
  load() {
    try { Object.assign(this.data, JSON.parse(localStorage.getItem('kop-ajustes') || '{}')); } catch (e) { /* sin almacenamiento */ }
  },
  save() { try { localStorage.setItem('kop-ajustes', JSON.stringify(this.data)); } catch (e) { /* sin almacenamiento */ } },
  get low() { return this.data.quality === 'baja'; },
};
MT.Settings.load();

MT.Audio = {
  ctx: null, master: null, musicTimer: null, step: 0,

  /** Hay que llamarlo desde un gesto del usuario (clic o tecla). */
  unlock() {
    if (this.ctx || typeof window.AudioContext === 'undefined' && typeof window.webkitAudioContext === 'undefined') { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const A = window.AudioContext || window.webkitAudioContext;
      this.ctx = new A();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.music();
    } catch (e) { this.ctx = null; }
  },

  get on() { return !!this.ctx && MT.Settings.data.sound; },

  tone(freq, dur, type, vol, when, slide) {
    if (!this.on) return;
    const c = this.ctx, t = c.currentTime + (when || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  },

  noise(dur, vol, when, lo, hi) {
    if (!this.on) return;
    const c = this.ctx, t = c.currentTime + (when || 0), n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'lowpass';
    f.frequency.setValueAtTime(hi || 1800, t); f.frequency.exponentialRampToValueAtTime(lo || 120, t + dur);
    g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t);
  },

  /** Efectos: click, jump, shoot, boom, hit, chest, bolt, splash, bell, win, lose, heal, shield */
  play(name, power) {
    if (!this.on) return;
    const p = Math.min(1.6, Math.max(0.4, (power || 60) / 60));
    switch (name) {
      case 'click': this.tone(520, 0.06, 'square', 0.08); this.tone(780, 0.05, 'square', 0.06, 0.04); break;
      case 'jump': this.tone(220, 0.16, 'triangle', 0.2, 0, 520); break;
      case 'shoot': this.noise(0.18, 0.25, 0, 90, 1400); this.tone(160, 0.14, 'sawtooth', 0.12, 0, 60); break;
      case 'boom': this.noise(0.55 * p, 0.55, 0, 60, 900 * p); this.tone(90, 0.4 * p, 'sine', 0.5, 0, 28); break;
      case 'hit': this.tone(200, 0.1, 'square', 0.16, 0, 90); this.noise(0.08, 0.15, 0, 200, 1200); break;
      case 'chest': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.16, i * 0.07)); break;
      case 'bolt': this.noise(0.4, 0.5, 0, 200, 6000); this.tone(1400, 0.25, 'sawtooth', 0.15, 0, 120); break;
      case 'splash': this.noise(0.3, 0.3, 0, 300, 2400); break;
      case 'bell': this.tone(880, 0.35, 'sine', 0.12); this.tone(1320, 0.3, 'sine', 0.06, 0.02); break;
      case 'heal': [392, 523, 659].forEach((f, i) => this.tone(f, 0.2, 'sine', 0.14, i * 0.08)); break;
      case 'shield': this.tone(300, 0.25, 'triangle', 0.16, 0, 700); break;
      case 'win': [392, 392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.28, 'square', 0.12, i * 0.14)); break;
      case 'lose': [330, 294, 262, 196].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.18, i * 0.22)); break;
      case 'start': this.tone(196, 0.2, 'square', 0.12); this.tone(294, 0.2, 'square', 0.12, 0.18); this.tone(392, 0.4, 'square', 0.14, 0.36); break;
      case 'warn': this.tone(440, 0.15, 'sawtooth', 0.15); this.tone(330, 0.2, 'sawtooth', 0.15, 0.17); break;
      default: break;
    }
  },

  /** Cantinela marinera en 3/4 muy suave (bajo + melodía), en bucle. */
  music() {
    clearInterval(this.musicTimer);
    if (!this.ctx) return;
    const melody = [392, 440, 494, 587, 494, 440, 392, 330, 392, 440, 392, 294, 330, 392, 440, 392, 330, 294, 262, 294, 330, 294, 262, 196];
    const bass = [98, 147, 98, 131, 98, 147, 110, 165];
    const beat = 0.34;
    this.musicTimer = setInterval(() => {
      if (!this.ctx || !this.on || !MT.Settings.data.music || document.hidden) return;
      const s = this.step++;
      const m = melody[s % melody.length];
      if (s % 3 !== 2) this.tone(m, beat * 1.6, 'triangle', 0.045);
      if (s % 3 === 0) this.tone(bass[(s / 3 | 0) % bass.length], beat * 2.4, 'sine', 0.09);
      else this.tone(bass[(s / 3 | 0) % bass.length] * 2, beat * 0.8, 'sine', 0.03);
    }, beat * 1000);
  },

  toggleSound() { MT.Settings.data.sound = !MT.Settings.data.sound; MT.Settings.save(); this.unlock(); return MT.Settings.data.sound; },
};

// El audio solo puede arrancar tras un gesto del usuario
if (window.addEventListener) ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, () => MT.Audio.unlock(), { passive: true }));
