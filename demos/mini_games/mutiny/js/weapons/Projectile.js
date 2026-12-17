/* Proyectil genérico dirigido por los datos del arma. step() devuelve false al terminar. */
MT.Projectile = class {
  constructor(scene, def, x, y, velocity, shooter, look) {
    const M = Phaser.Physics.Matter.Matter;
    this.scene = scene;
    this.def = def;
    this.age = 0;
    this.shooter = shooter;
    this.shooterRef = shooter;
    this.body = M.Bodies.circle(x, y, def.size, {
      label: def.id, restitution: def.bounce, friction: def.mode === 'mine' ? 0.9 : def.mode === 'contact' ? 0 : 0.25,
      frictionAir: def.frictionAir, density: 0.002,
    });
    // Los proyectiles no chocan entre sí ni, al salir, con quien los lanza
    this.body.collisionFilter.group = -1;
    if (shooter) shooter.body.collisionFilter.group = -1;
    scene.matter.world.add(this.body);
    M.Body.setVelocity(this.body, velocity);
    this.spins = def.id !== 'anvil' && def.id !== 'jelly';
    M.Body.setAngularVelocity(this.body, this.spins ? velocity.x * 0.03 : 0);
    this.look = look || (def.id === 'blunderbuss' ? 'pellet' : def.id === 'broadside' ? 'cannon' : def.id);
    const key = 'w-' + this.look;
    if (!scene.textures.exists(key)) scene.textures.addCanvas(key, MT.art.weapon(this.look));
    this.sprite = scene.add.image(x, y, key).setDepth(4);
    if (def.id === 'anvil') this.sprite.setScale(1.7);
    if (this.look === 'keg') this.sprite.setScale(1.3);
    if (def.id === 'pearls') this.sprite.setScale(0.6);
    if (def.mode === 'fuse') {
      this.fuseText = scene.add.text(x, y, '', { fontSize: '12px', color: '#ffd60a', stroke: '#000', strokeThickness: 3, resolution: 2 })
        .setOrigin(0.5).setDepth(7);
    }
  }

  release() {
    if (this.shooter) { this.shooter.body.collisionFilter.group = 0; this.shooter = null; }
  }

  near(bodies) {
    const M = Phaser.Physics.Matter.Matter, { x, y } = this.body.position, r = this.def.size + 3;
    return M.Query.region(bodies, { min: { x: x - r, y: y - r }, max: { x: x + r, y: y + r } }).length > 0;
  }
  victims() { return this.scene.pirates.filter((p) => p.alive && p !== this.shooter).map((p) => p.body); }
  touching() { return this.near(this.scene.level.solids.concat(this.victims())); }

  step() {
    const C = MT.CONFIG, def = this.def, { x, y } = this.body.position;
    this.age++;
    if (this.age === 15) this.release();
    if (y > C.waterY || x < -100 || x > C.width + 100) {
      this.scene.fx.splash(x);
      return this.destroy();
    }
    const wind = def.kind === 'drop' ? 0 : this.scene.level.wind;
    if (wind && !this.touching()) {
      Phaser.Physics.Matter.Matter.Body.setVelocity(this.body, { x: x - this.body.positionPrev.x + wind, y: y - this.body.positionPrev.y });
    }
    if ((def.mode === 'impact' || def.mode === 'fire' || def.mode === 'pellet') && this.age > 2 && this.touching()) return this.detonate();
    if (def.mode === 'pellet' && this.age >= def.life) return this.destroy(); // corto alcance
    if (def.mode === 'contact' && ((this.age > 2 && this.near(this.victims())) || this.age >= def.life)) return this.detonate();
    if (def.mode === 'fuse' && this.age >= def.fuseSteps) return this.detonate();
    if (def.mode === 'mine' && this.age > 60) {
      const speed = Math.hypot(x - this.body.positionPrev.x, y - this.body.positionPrev.y);
      if (speed < 0.4 || this.age > 360) {
        this.destroy();
        this.scene.placeMine(x, y, def);
        return false;
      }
    }
    if (this.age > 900) return this.detonate(); // nunca queda bloqueado
    this.sprite.setPosition(x, y).setRotation(this.spins ? this.body.angle : 0);
    if (this.fuseText) this.fuseText.setPosition(x, y - 20).setText(String(Math.ceil((def.fuseSteps - this.age) / 60)));
    this.trail(x, y);
    return true;
  }

  trail(x, y) {
    const fx = this.scene.fx, id = this.def.id;
    if (id === 'comet') fx.trail(x, y, this.age % 4 ? 0xff7b25 : 0x7d778c);
    else if (this.age % 3) return;
    else if (this.def.mode === 'fuse') fx.add({ x, y: y - 11, vx: Math.random() - 0.5, vy: -1, size: 3, life: 16, color: 0xffd60a, front: true });
    else if (id === 'lantern') fx.trail(x, y, 0x80ffb0);
    else if (id === 'jelly') fx.trail(x, y + 4, 0xff6ec7);
    else if (id === 'anvil' || id === 'pearls') fx.trail(x, y - 8, 0xffffff);
  }

  detonate() {
    const center = { x: this.body.position.x, y: this.body.position.y };
    this.destroy();
    this.scene.explode(center, this.def);
    if (this.def.mode === 'fire') this.scene.addFire(center, this.def);
    return false;
  }

  destroy() {
    this.release();
    this.scene.matter.world.remove(this.body);
    this.sprite.destroy();
    if (this.fuseText) this.fuseText.destroy();
    return false;
  }
};

/* Tentáculo del Kraken: emerge del suelo en el punto elegido, golpea de lado y se retira. */
MT.Tentacle = class {
  constructor(scene, def, target) {
    this.scene = scene;
    this.def = def;
    this.target = { x: target.x, y: target.y };
    this.age = 0;
    this.body = { position: { x: target.x, y: target.y } };
    this.g = scene.add.graphics().setDepth(8.5);
    this.dir = target.x < MT.CONFIG.width / 2 ? 1 : -1;
  }

  step() {
    const t = ++this.age, { x, y } = this.target, g = this.g, C = MT.CONFIG, baseY = C.waterY + 36;
    g.clear();
    const H = baseY + 70, WARN = 30, RISE = 30, TOP = WARN + RISE, HOLD = TOP + 22, DOWN = 30;
    const ease = (v) => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 2.2);
    // aviso: la superficie hierve y asoma la punta; luego sube hasta lo más alto de la pantalla
    const k = t < WARN ? 0.05 * Math.sin((t / WARN) * Math.PI) + 0.03 * ease(t / WARN)
      : t < TOP ? 0.03 + 0.97 * ease((t - WARN) / RISE) : t < HOLD ? 1 : Math.max(0, 1 - (t - HOLD) / DOWN);
    const slap = t < TOP - 2 ? 0 : t < TOP + 6 ? (t - TOP + 2) / 8 : t < HOLD ? 1 - Math.min(1, (t - TOP - 6) / 14) * 0.7 : 0.3 * Math.max(0, 1 - (t - HOLD) / 10);
    const sp = (px, py, n, up) => this.scene.fx.scatter(n, px, py, [0xcfe8ff, 0xffffff, 0x9fd0ff], { spread: 5, up });
    if (t < WARN) { // anillos de agua y marca del objetivo
      const a = 0.35 + 0.35 * Math.sin(t / 2.5);
      for (let r = 0; r < 3; r++) g.lineStyle(2, 0xdfeaff, a * (1 - r * 0.28)).strokeEllipse(x, C.waterY - 2, 26 + ((t * 2 + r * 18) % 54), 6 + ((t + r * 9) % 27) * 0.25);
      g.lineStyle(2, 0xd0a5ff, a).strokeCircle(x, y, 40 + Math.sin(t / 3) * 3);
      if (t % 4 === 0) this.scene.fx.add({ x: x + (Math.random() - 0.5) * 40, y: C.waterY, vx: 0, vy: -1.6, g: 0.03, size: 4, life: 26, color: 0xcfe8ff, round: true });
    }
    if (t === WARN) sp(x, C.waterY, 16, 7);
    if (t > WARN && t < TOP && t % 3 === 0) this.touch(x, baseY - H * k, 0.5);
    if (t === TOP) {
      this.scene.explode({ x: x + this.dir * 6, y: y - 8 }, this.def);
      this.scene.cameras.main.shake(260, 0.009);
      this.scene.fx.scatter(16, x, y, [0xb07cd8, 0xd0a5ff, 0xffffff], { spread: 4, up: 3 });
    }
    if (t === HOLD + 6) sp(x, C.waterY, 12, 6);
    if (k > 0.02) {
      const n = 34, pts = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n, ext = Math.min(1, k * 1.0);
        const sway = Math.sin(u * 3.4 + t / 11) * 16 * u * (1 - slap * 0.6) * (0.4 + 0.6 * ext);
        const curl = u > 0.82 ? Math.pow((u - 0.82) / 0.18, 2) : 0;
        const px = x + sway + this.dir * (slap * 70 * u * u) + this.dir * curl * 16;
        const py = baseY - H * ext * u + slap * 20 * u * u + curl * 12;
        pts.push({ x: px, y: py, w: 34 * Math.pow(1 - u, 0.72) + 4, u });
      }
      pts.forEach((q) => g.fillStyle(0x14051f, 1).fillCircle(q.x, q.y, q.w + 2.4));              // contorno
      pts.forEach((q) => g.fillStyle(q.u > 0.6 ? 0x7a3fa5 : 0x62318c, 1).fillCircle(q.x, q.y, q.w)); // piel
      pts.forEach((q) => g.fillStyle(0xb98ae0, 0.9).fillCircle(q.x - q.w * 0.32, q.y - q.w * 0.15, q.w * 0.32)); // brillo
      pts.forEach((q) => g.fillStyle(0x4a2270, 0.7).fillCircle(q.x + q.w * 0.35, q.y + q.w * 0.2, q.w * 0.4));  // sombra
      pts.forEach((q, i) => { // ventosas en dos filas, más pequeñas hacia la punta
        if (i < 3 || i % 2) return;
        const r = Math.max(1.6, q.w * 0.3);
        for (const side of [-0.45, 0.45]) {
          g.fillStyle(0x2a0f3d, 1).fillCircle(q.x + side * q.w, q.y + 1, r + 1);
          g.fillStyle(0xf3b6e6, 1).fillCircle(q.x + side * q.w, q.y + 1, r);
          g.fillStyle(0xffe3f6, 1).fillCircle(q.x + side * q.w - 0.5, q.y, r * 0.4);
        }
      });
      pts.forEach((q, i) => { if (i > 1 && i % 3 === 0) g.fillStyle(0x3a1a5a, 0.8).fillRect(q.x - q.w * 0.5, q.y, q.w, 1); }); // pliegues
      const e = pts[pts.length - 1];
      g.fillStyle(0xd69be8, 1).fillCircle(e.x, e.y, 2.4);
      // espuma en la superficie del agua
      g.fillStyle(0xffffff, 0.7).fillRect(x - 48, C.waterY - 4, 96, 3);
    }
    if (t >= HOLD + DOWN + 4) { g.destroy(); return false; }
    return true;
  }

  /** Quien toque el tentáculo mientras sube recibe daño y un empujón (una sola vez). */
  touch(x, tipY, scale) {
    this.hit = this.hit || new Set();
    this.scene.pirates.forEach((p) => {
      if (!p.alive || this.hit.has(p) || Math.abs(p.x - x) > 46 || tipY > p.y + 14) return;
      this.hit.add(p);
      p.damage(Math.round(this.def.damage * scale));
      p.knockback(this.dir * 5, -7);
      this.scene.fx.scatter(8, p.x, p.y, [0xb07cd8, 0xd0a5ff, 0xffffff], { spread: 4, up: 3 });
    });
  }
};

/* Rayo: avisa con un destello en el cielo, cae sobre el punto elegido y explota en área. */
MT.Bolt = class {
  constructor(scene, def, target) {
    this.scene = scene;
    this.def = def;
    this.target = { x: target.x, y: target.y };
    this.age = 0;
    this.body = { position: { x: target.x, y: target.y } };
    this.g = scene.add.graphics().setDepth(8);
    this.path = null;
  }

  step() {
    const t = ++this.age, { x, y } = this.target, g = this.g;
    g.clear();
    if (t < 30) { // cielo cargado: anillo en el suelo y destellos de nube
      const a = 0.25 + 0.25 * Math.sin(t / 2);
      g.lineStyle(2, 0xfff3b0, a + 0.3).strokeCircle(x, y, this.def.radius * (0.4 + t / 60));
      if (t % 5 === 0) this.scene.fx.add({ x: x + (Math.random() - 0.5) * 60, y: Math.max(10, y - 380), vx: 0, vy: 0, size: 14, grow: -0.6, life: 14, color: 0xcfe3ff, round: true });
    } else if (t === 30) { // el rayo
      this.path = [{ x: x + 20, y: -40 }];
      let cy = -40;
      while (cy < y) { cy += 26 + Math.random() * 22; this.path.push({ x: x + (Math.random() - 0.5) * 70 * (1 - (cy + 40) / (y + 40)), y: Math.min(cy, y) }); }
      this.path[this.path.length - 1].x = x;
      this.scene.cameras.main.flash(120, 255, 255, 220);
      this.scene.explode({ x, y }, this.def);
      this.scene.fx.scatter(24, x, y, [0xfff3b0, 0xffffff, 0x9ad0ff], { spread: 5, up: 4 });
    }
    if (t >= 30 && t < 44 && this.path) {
      const w = t < 34 ? 7 : 3, a = Math.max(0, 1 - (t - 30) / 14);
      for (const [lw, c] of [[w + 6, 0x7ab8ff], [w, 0xffffff]]) {
        g.lineStyle(lw, c, a * (lw > w ? 0.5 : 1));
        g.beginPath(); g.moveTo(this.path[0].x, this.path[0].y);
        this.path.slice(1).forEach((q) => g.lineTo(q.x, q.y));
        g.strokePath();
      }
    }
    if (t >= 44) { g.destroy(); return false; }
    return true;
  }
};

/* Globo de pólvora: se pilota (teclas o puntero) y suelta el barril donde se quiera. */
MT.Balloon = class {
  /** Un arrastre al máximo sube bastante; luego vuela y cae despacio. */
  static get LAUNCH() { return 0.62; }

  /** Gravedad suave con velocidad de caída limitada (compartido con la guía de apuntado). */
  static fall(o) {
    o.vy = Math.min(0.9, o.vy + 0.1);
  }

  /** Puntos del lanzamiento sin dirigir, para la guía. */
  static path(x, y, launch, steps) {
    const o = { vx: launch.x * MT.Balloon.LAUNCH, vy: Math.min(-2, launch.y * MT.Balloon.LAUNCH) }, pts = [];
    for (let i = 0; i < steps; i++) { MT.Balloon.fall(o); x += o.vx; y = Math.max(30, y + o.vy); pts.push({ x, y }); }
    return pts;
  }

  /** auto: punto al que vuela solo (lo usa la máquina). */
  constructor(scene, def, shooter, auto, launch) {
    this.scene = scene;
    this.def = def;
    this.shooterRef = shooter;
    this.auto = auto;
    this.x = shooter.x;
    this.y = shooter.y - 52;
    // el lanzamiento (arrastre) decide altura y dirección; después cae despacio
    const l = launch && Math.hypot(launch.x, launch.y) > 0.5 ? launch : { x: 0, y: -10 };
    this.vx = l.x * MT.Balloon.LAUNCH;
    this.vy = Math.min(-2, l.y * MT.Balloon.LAUNCH);
    this.age = 0;
    this.steer = null;
    this.done = false;
    this.controllable = true;
    this.body = { position: { x: this.x, y: this.y } };
    if (!scene.textures.exists('balloon')) scene.textures.addCanvas('balloon', MT.art.balloon());
    this.sprite = scene.add.image(this.x, this.y, 'balloon').setDepth(7);
    this.gauge = scene.add.graphics().setDepth(7);
  }

  /** Solo se elige izquierda o derecha: el globo cae solo. */
  input() {
    if (this.auto) { // frena justo encima del objetivo
      const want = Math.max(-4.2, Math.min(4.2, (this.auto.x - this.x) * 0.045));
      return { x: Math.max(-1, Math.min(1, (want - this.vx) / 1.2)), y: 0 };
    }
    const k = this.scene.keys;
    let x = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    if (!x && this.steer) x = Math.max(-1, Math.min(1, (this.steer.x - this.x) / 50));
    return { x, y: 0 };
  }

  crashed() {
    const M = Phaser.Physics.Matter.Matter;
    const bodies = this.scene.level.solids.concat(this.scene.pirates
      .filter((p) => p.alive && (p !== this.shooterRef || this.age > 40)).map((p) => p.body));
    return M.Query.region(bodies, { min: { x: this.x - 10, y: this.y - 14 }, max: { x: this.x + 10, y: this.y + 20 } }).length > 0;
  }

  step() {
    if (this.done) return false;
    this.age++;
    const i = this.input();
    if (i.x) this.vx += (i.x * 4.2 - this.vx) * 0.07; else this.vx *= 0.997;
    this.vx += this.scene.level.wind * 3;
    MT.Balloon.fall(this);
    this.x = Math.max(20, Math.min(MT.CONFIG.width - 20, this.x + this.vx));
    this.y = Math.max(30, this.y + this.vy);
    this.body.position.x = this.x; this.body.position.y = this.y;
    this.sprite.setPosition(this.x, this.y).setRotation(this.vx * 0.05);
    const left = 1 - this.age / this.def.fuel;
    this.gauge.clear();
    this.gauge.fillStyle(0x000000, 0.7).fillRect(this.x - 19, this.y - 33, 38, 6);
    this.gauge.fillStyle(left > 0.3 ? 0x7ae8dc : 0xff5964).fillRect(this.x - 18, this.y - 32, 36 * left, 4);
    if (this.age % 3 === 0) this.scene.fx.add({ x: this.x + 5, y: this.y + 7, vx: -this.vx * 0.2, vy: -0.5, size: 3, life: 18, color: 0xffd60a, front: true });
    if (this.y > MT.CONFIG.waterY - 16) { this.scene.fx.splash(this.x); return this.finish(); }
    if (this.age > 8 && this.crashed()) {
      this.finish();
      this.scene.explode({ x: this.x, y: this.y + 12 }, this.def);
      return false;
    }
    const arrived = this.auto && this.age > 25 && Math.abs(this.auto.x - this.x) < 10 && Math.abs(this.vx) < 1.6;
    if (arrived || this.age >= this.def.fuel) this.drop();
    return !this.done;
  }

  /** Suelta el barril. */
  drop() {
    if (this.done) return;
    const bomb = Object.assign({}, this.def, { mode: 'impact', aim: 'drag' });
    this.scene.spawn(new MT.Projectile(this.scene, bomb, this.x, this.y + 18, { x: this.vx * 0.6, y: 2 }, null, 'keg'));
    this.finish();
  }

  finish() {
    if (this.done) return false;
    this.done = true;
    this.sprite.destroy();
    this.gauge.destroy();
    return false;
  }
};
