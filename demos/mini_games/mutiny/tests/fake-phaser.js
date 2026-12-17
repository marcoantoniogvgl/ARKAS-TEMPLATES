/* SUSTITUTO simplificado de Phaser + Matter para pruebas sin red: física de cajas alineadas a
   los ejes y dibujo básico en canvas. No valida el comportamiento del motor real. */
(function (root) {
  const G = 0.001 * (1000 / 60) ** 2;
  const mk = (x, y, w, h, o = {}) => ({ position: { x, y }, positionPrev: { x, y }, w, h, angle: 0, mass: 1,
    isStatic: !!o.isStatic, label: o.label, frictionAir: o.frictionAir ?? 0.01, restitution: o.restitution || 0,
    collisionFilter: { group: 0 },
    get bounds() { return { min: { x: this.position.x - this.w / 2, y: this.position.y - this.h / 2 }, max: { x: this.position.x + this.w / 2, y: this.position.y + this.h / 2 } }; } });
  const overlap = (a, b) => Math.abs(a.position.x - b.position.x) * 2 < a.w + b.w - 0.01 && Math.abs(a.position.y - b.position.y) * 2 < a.h + b.h - 0.01;
  const Matter = {
    Bodies: { rectangle: mk, circle: (x, y, r, o) => mk(x, y, r * 2, r * 2, o) },
    Body: { setMass(b, m) { b.mass = m; }, setInertia() {}, setAngularVelocity() {},
      setStatic(b, v) { b.isStatic = v; b.positionPrev = { ...b.position }; },
      setPosition(b, p) { b.position = { ...p }; b.positionPrev = { ...p }; },
      setVelocity(b, v) { b.positionPrev = { x: b.position.x - v.x, y: b.position.y - v.y }; } },
    Query: {
      region: (list, r) => list.filter((b) => overlap(b, { position: { x: (r.min.x + r.max.x) / 2, y: (r.min.y + r.max.y) / 2 }, w: r.max.x - r.min.x, h: r.max.y - r.min.y })),
    },
  };
  function world() {
    const bodies = new Set();
    return { bodies, add: (b) => bodies.add(b), remove: (b) => bodies.delete(b),
      step() {
        for (const b of bodies) {
          if (b.isStatic) continue;
          const v = { x: (b.position.x - b.positionPrev.x) * (1 - b.frictionAir), y: (b.position.y - b.positionPrev.y) * (1 - b.frictionAir) + G };
          b.positionPrev = { ...b.position };
          for (const axis of ['x', 'y']) {
            b.position[axis] += v[axis];
            for (const s of bodies) if (s !== b && (s.isStatic || (b.collisionFilter.group < 0 && (s.label === 'crate' || s.label === 'barrel'))) && overlap(b, s)) {
              const size = axis === 'x' ? 'w' : 'h';
              b.position[axis] = s.position[axis] - Math.sign(v[axis]) * (s[size] + b[size]) / 2;
              b.positionPrev[axis] = b.position[axis] + v[axis] * b.restitution;
            }
          }
        }
      } };
  }

  class Obj {
    constructor(scene, props) { Object.assign(this, { x: 0, y: 0, ox: 0.5, oy: 0.5, sx: 1, sy: 1, depth: 0, alpha: 1, active: true, cmds: [] }, props); this.owner = scene; scene.objects.add(this); }
    setPosition(x, y) { this.x = x; this.y = y; return this; }
    setOrigin(x, y = x) { this.ox = x; this.oy = y; return this; }
    setDepth(d) { this.depth = d; return this; }
    setScale(x, y = x) { this.sx = x; this.sy = y; return this; }
    setFlipX(f) { this.flip = f; return this; }
    setRotation(r) { this.rot = r; return this; }
    setAlpha(a) { this.alpha = a; return this; }
    setTexture(k) { this.key = k; return this; }
    setTintFill() { return this; }
    clearTint() { return this; }
    setText(t) { this.text = t; return this; }
    destroy() { this.active = false; this.owner.objects.delete(this); }
    clear() { this.cmds = []; return this; }
    fillStyle(c, a = 1) { this.fill = { c, a }; return this; }
    lineStyle(w, c) { this.line = { w, c }; return this; }
    fillRect(...a) { this.cmds.push(['rect', this.fill, a]); return this; }
    fillEllipse(x, y, w, h) { this.cmds.push(["circle", this.fill, [x, y, Math.max(w, h) / 2]]); return this; }
    fillCircle(...a) { this.cmds.push(['circle', this.fill, a]); return this; }
    fillTriangle(...a) { this.cmds.push(['tri', this.fill, a]); return this; }
    strokeCircle(...a) { this.cmds.push(['ring', this.line, a]); return this; }
    strokeEllipse(x, y, w, h) { this.cmds.push(["ring", this.line, [x, y, Math.max(w, h) / 2]]); return this; }
    lineBetween(...a) { this.cmds.push(['seg', this.line, a]); return this; }
    beginPath() { return this; }
    moveTo(x, y) { this.cur = [x, y]; return this; }
    lineTo(x, y) { this.cmds.push(["seg", this.line, [this.cur[0], this.cur[1], x, y]]); this.cur = [x, y]; return this; }
    strokePath() { return this; }
    draw(g) {
      const hex = (c) => '#' + c.toString(16).padStart(6, '0');
      g.save(); g.globalAlpha = this.alpha;
      if (this.kind === 'image') {
        const img = this.owner.textures.map.get(this.key);
        g.translate(this.x, this.y); g.rotate(this.rot || 0); g.scale(this.sx * (this.flip ? -1 : 1), this.sy);
        g.drawImage(img, -img.width * this.ox, -img.height * this.oy);
      } else if (this.kind === 'text') {
        g.font = `bold ${this.style.fontSize} sans-serif`; g.textAlign = 'center';
        g.textBaseline = this.oy === 1 ? 'bottom' : 'middle';
        g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeText(this.text, this.x, this.y);
        g.fillStyle = this.style.color; g.fillText(this.text, this.x, this.y);
      } else if (this.kind === 'graphics') {
        g.translate(this.x, this.y);
        for (const [type, st, a] of this.cmds) {
          g.globalAlpha = st.a ?? 1; g.fillStyle = g.strokeStyle = hex(st.c); g.lineWidth = st.w || 1; g.beginPath();
          if (type === 'rect') g.fillRect(...a);
          else if (type === 'tri') { g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); g.lineTo(a[4], a[5]); g.fill(); }
          else if (type === 'seg') { g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); g.stroke(); }
          else { g.arc(a[0], a[1], a[2], 0, Math.PI * 2); type === 'circle' ? g.fill() : g.stroke(); }
        }
      }
      g.restore();
    }
  }

  class Scene {
    constructor() { this.reset(); }
    reset() {
      const s = this;
      s.objects = new Set(); s.handlers = {}; s.keyHandlers = {};
      const make = (p) => new Obj(s, p);
      s.add = {
        image: (x, y, key) => make({ kind: 'image', x, y, key }),
        text: (x, y, text, style) => make({ kind: 'text', x, y, text, style }),
        graphics: () => make({ kind: 'graphics' }),
        rectangle: () => make({ kind: 'fx' }), circle: () => make({ kind: 'fx' }),
      };
      s.textures = s.textures || { map: new Map(), exists(k) { return this.map.has(k); }, addCanvas(k, c) { this.map.set(k, c); } };
      s.matter = { world: world() };
      s.input = { on: (n, f) => { s.handlers[n] = f; }, mouse: { disableContextMenu() {} },
        keyboard: { on: (n, f) => { s.keyHandlers[n] = f; }, addCapture() {}, addKeys: (k) => Object.fromEntries(k.split(',').map((n) => [n, { isDown: false }])) } };
      s.tweens = { paused: false, add: (c) => { if (c.targets.destroy) c.targets.destroy(); }, pauseAll() { this.paused = true; }, resumeAll() { this.paused = false; } };
      s.time = { delayedCall() {} };
      const cam = { zoom: 1, x: 640, y: 340, setBounds() {}, setZoom(z) { this.zoom = z; }, centerOn(x, y) { this.x = x; this.y = y; }, shake() {}, flash() {},
        getWorldPoint(px, py) { return { x: this.x + (px - 640) / this.zoom, y: this.y + (py - 340) / this.zoom }; } };
      s.cameras = { main: cam };
    }
  }

  class Game {
    constructor(config) {
      const canvas = document.createElement('canvas');
      canvas.width = config.width; canvas.height = config.height;
      canvas.style.cssText = 'width:100%;height:100%;object-fit:contain';
      document.getElementById(config.parent).appendChild(canvas);
      const g = canvas.getContext('2d');
      const scene = new config.scene[0]();
      const pointer = (name) => (e) => {
        const r = canvas.getBoundingClientRect(), k = Math.min(r.width / canvas.width, r.height / canvas.height);
        if (scene.handlers[name]) scene.handlers[name]({ x: (e.clientX - r.left - (r.width - canvas.width * k) / 2) / k,
          y: (e.clientY - r.top - (r.height - canvas.height * k) / 2) / k, rightButtonDown: () => e.button === 2 });
      };
      ['down', 'move', 'up'].forEach((n) => canvas.addEventListener('mouse' + n, pointer('pointer' + n)));
      window.addEventListener('keydown', (e) => { const fn = scene.keyHandlers['keydown-' + e.key.toUpperCase()]; if (fn) fn(e); });
      const boot = (data) => { scene.reset(); scene.init(data); scene.create(); };
      scene.scene = { restart: (d) => setTimeout(() => boot(d), 0) };
      this.scene = { getScene: () => scene };
      let last = performance.now();
      const frame = (now) => {
        scene.update(now, now - last); last = now;
        const cam = scene.cameras.main;
        g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, canvas.width, canvas.height);
        g.setTransform(cam.zoom, 0, 0, cam.zoom, 640 - cam.x * cam.zoom, 340 - cam.y * cam.zoom);
        [...scene.objects].sort((a, b) => a.depth - b.depth).forEach((o) => o.draw(g));
        requestAnimationFrame(frame);
      };
      setTimeout(() => { boot({}); requestAnimationFrame(frame); }, 0);
    }
  }

  root.Phaser = { Scene, Game, AUTO: 0, Scale: {}, Physics: { Matter: { Matter } } };
})(typeof window !== 'undefined' ? window : globalThis);
