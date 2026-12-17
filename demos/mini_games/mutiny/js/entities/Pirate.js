/* Pirata: cuerpo físico, salto, anclaje al suelo, escudo y vida.
   En cuanto se apoya queda ANCLADO (cuerpo estático): no resbala ni se cae de un borde.
   Solo lo sueltan un salto, un golpe o quedarse sin suelo. */
MT.Pirate = class {
  /** data: { cls, skin, x, y (superficie), hp?, scale? } */
  constructor(scene, data, teamIndex) {
    const M = Phaser.Physics.Matter.Matter;
    this.scene = scene;
    this.name = data.name;
    this.cls = data.cls;
    this.only = data.only || null; // si existe, este pirata solo usa esa arma (duelo de capitanes)
    this.team = teamIndex;
    this.stats = MT.CLASSES[data.cls];
    this.maxHp = data.hp || this.stats.hp;
    this.hp = this.maxHp;
    this.scale = data.scale || this.stats.size || 1;
    this.alive = true;
    this.jumps = this.stats.jumps;
    this.jumping = false;
    this.celebrate = 0;
    this.hop = 0;
    this.knocked = false;
    this.anchored = false;
    this.shield = 0;
    this.airSteps = 0;
    this.squash = 0;
    this.spin = 0;
    this.calm = true;
    this.halfH = 14 * this.scale;

    const y = data.y - this.halfH;
    this.lastX = data.x; this.lastY = y; this.lastDy = 0;
    this.body = M.Bodies.rectangle(data.x, y, 24 * this.scale, 28 * this.scale, {
      label: 'pirate', chamfer: { radius: 11 * this.scale }, friction: 0, frictionStatic: 0, frictionAir: 0.005, restitution: 0.05,
    });
    M.Body.setMass(this.body, this.stats.mass * this.scale * this.scale);
    M.Body.setInertia(this.body, Infinity);
    scene.matter.world.add(this.body);

    // una textura por expresión
    this.faceKeys = {};
    MT.art.faces.forEach((face) => {
      const key = `pirate-${teamIndex}-${data.cls}-${data.skin}-${face}`;
      if (!scene.textures.exists(key)) scene.textures.addCanvas(key, MT.art.pirate(data.cls, data.skin, MT.TEAM_COLORS[teamIndex], face));
      this.faceKeys[face] = key;
    });
    this.face = 'idle';
    this.mood = null;   // { face, steps }
    this.angle = 0;
    this.rolling = false;
    this.sprite = scene.add.image(data.x, y, this.faceKeys.idle).setDepth(3).setFlipX(teamIndex === 1);
    this.bar = scene.add.graphics().setDepth(6);
    this.bubble = scene.add.graphics().setDepth(5);
    this.drawBar();
    this.syncSprite();
  }

  get x() { return this.body.position.x; }
  get y() { return this.body.position.y; }
  get velocity() {
    return { x: this.body.position.x - this.body.positionPrev.x, y: this.body.position.y - this.body.positionPrev.y };
  }
  setVelocity(x, y) { Phaser.Physics.Matter.Matter.Body.setVelocity(this.body, { x, y }); }

  /** Cuerpos que sostienen al pirata (se mira casi todo su ancho, para no caer de los bordes). */
  supports(solids) {
    const h = this.halfH, w = 11 * this.scale;
    return Phaser.Physics.Matter.Matter.Query.region(solids.filter((b) => b !== this.body),
      { min: { x: this.x - w, y: this.y + h - 2 }, max: { x: this.x + w, y: this.y + h + 3 } })
      .filter((b) => b.bounds.min.y >= this.y + h - 8);
  }
  isGrounded(solids) { return this.anchored || this.supports(solids).length > 0; }

  anchor(supports) {
    const M = Phaser.Physics.Matter.Matter;
    const top = Math.min(...supports.map((b) => b.bounds.min.y));
    M.Body.setVelocity(this.body, { x: 0, y: 0 });
    M.Body.setPosition(this.body, { x: this.x, y: top - this.halfH });
    M.Body.setStatic(this.body, true);
    this.anchored = true;
    this.jumping = false;
    this.knocked = false;
    this.rolling = false;
    this.spin = 0;
  }

  /** ¿Queda suelo bajo el punto x? Sirve para no salir rodando por un borde. */
  floorAt(x, solids) {
    const h = this.halfH;
    return Phaser.Physics.Matter.Matter.Query.region(solids.filter((b) => b !== this.body),
      { min: { x: x - 2, y: this.y + h - 2 }, max: { x: x + 2, y: this.y + h + 4 } }).length > 0;
  }

  setMood(face, steps) { this.mood = { face, steps }; }

  release() {
    if (!this.anchored) return;
    Phaser.Physics.Matter.Matter.Body.setStatic(this.body, false);
    this.anchored = false;
    this.airSteps = 0;
  }

  startTurn() {
    this.jumps = this.stats.jumps;
    this.shield = 0; // el escudo dura hasta que vuelve a ser tu turno
    this.drawShield();
  }

  canJump() { return this.alive && this.anchored && this.jumps > 0; }

  jump(velocity) {
    this.release();
    this.jumps = 0;
    this.jumping = true;
    this.rolling = false;
    this.angle = 0;
    this.squash = -0.28;
    if (velocity.x) this.sprite.setFlipX(velocity.x < 0);
    this.setVelocity(velocity.x, velocity.y);
  }

  knockback(vx, vy) {
    if (!this.alive) return;
    // cuanto más pesado, menos se mueve; con las armas flojas ni se inmuta
    const k = Math.min(1.25, 7.5 / (this.stats.mass * this.scale * this.scale)) * (this.shield > 0 ? 0.25 : 1);
    if (Math.hypot(vx, vy) * k < 1.0) return; // los grandes se mueven muy poco; con armas flojas, nada
    this.release();
    const v = this.velocity;
    this.knocked = true;
    this.jumping = false;
    this.rolling = false;
    this.airSteps = 0;
    this.spin = vx * 0.025;
    this.setVelocity(v.x + vx * k, v.y + vy * k);
  }

  damage(amount, ignoreResistance) {
    if (!this.alive || amount <= 0) return 0;
    let real = Math.max(1, Math.round(amount * (ignoreResistance ? 1 : 1 - this.stats.resistance)));
    if (this.shield > 0) {
      const blocked = Math.min(this.shield, real);
      this.shield -= blocked;
      real -= blocked;
      this.drawShield();
      MT.effects.floatText(this.scene, this.x, this.y - 44, `bloqueado ${blocked}`, '#7ae8dc');
      if (!real) return 0;
    }
    this.hp = Math.max(0, this.hp - real);
    MT.Audio.play('hit');
    this.setMood('hurt', 55);
    MT.effects.floatText(this.scene, this.x, this.y - 30, '-' + real, '#ff5964');
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(90, () => this.sprite.active && this.sprite.clearTint());
    this.drawBar();
    if (this.hp === 0) this.die();
    return real;
  }

  die(drowned) {
    if (!this.alive) return;
    this.alive = false;
    this.hp = 0;
    if (drowned) this.scene.fx.splash(this.x);
    else {
      this.scene.fx.scatter(18, this.x, this.y, [0xf4ecd8, 0x9a86c8], { spread: 3, up: 3, extra: { g: -0.04, life: 60 } });
      this.scene.flags.push(new MT.DeathFlag(this.scene, this.x, this.y + this.halfH - 2, this.team));
    }
    MT.effects.floatText(this.scene, this.x, Math.min(this.y, MT.CONFIG.waterY) - 40, drowned ? '¡Al agua!' : '☠', '#ffffff');
    this.scene.matter.world.remove(this.body);
    this.sprite.destroy(); this.bar.destroy(); this.bubble.destroy();
  }

  step(solids) {
    if (!this.alive) return;
    const C = MT.CONFIG;
    if (this.anchored) {
      if (this.supports(solids).length) { this.calm = true; this.lastDy = 0; this.idle(); return; }
      this.release();
    }
    if (this.y > C.waterY || this.x < -60 || this.x > C.width + 60) { this.die(true); return; }
    const dx = this.x - this.lastX, dy = this.y - this.lastY;
    if (this.lastDy > C.fallDamageSpeed && dy < this.lastDy * 0.4) {
      this.damage((this.lastDy - C.fallDamageSpeed) * C.fallDamagePerUnit, true);
      if (!this.alive) return;
    }
    this.airSteps++;
    const supports = this.supports(solids);
    const v = this.velocity;
    if (this.rolling) this.roll(supports, solids, dx);
    else {
      const settled = supports.length > 0 && v.y > -0.5 && this.airSteps > (this.knocked ? 8 : 4);
      if (settled) {
        // al tocar suelo con carrerilla, rueda
        const speed = Math.abs(this.lastVx || v.x);
        if (this.jumping || this.knocked) { this.squash = 0.3; this.scene.fx.dust(this.x, this.y + this.halfH); }
        if (speed > 1.2) {
          this.rolling = true;
          this.rollSpeed = Math.sign(this.lastVx || v.x) * Math.min(6, speed);
          this.rollSteps = 0;
        } else this.anchor(supports);
      } else {
        this.lastVx = v.x;
        // voltereta al caer
        if ((this.jumping && v.y > 1) || this.knocked) this.angle += this.knocked ? this.spin : v.x * 0.025;
        if (this.airSteps > 600) { this.jumping = false; this.knocked = false; } // encajado: no bloquea la partida
      }
    }
    this.calm = this.anchored || (Math.hypot(dx, dy) < 0.3 && !this.knocked && !this.jumping && !this.rolling);
    this.lastX = this.x; this.lastY = this.y; this.lastDy = dy;
    this.idle();
  }

  roll(supports, solids, dx) {
    this.rollSteps++;
    if (!supports.length) { this.rolling = false; return; }
    this.rollSpeed *= this.knocked ? 0.94 : 0.9;
    const ahead = this.x + this.rollSpeed + Math.sign(this.rollSpeed) * 7 * this.scale;
    const blocked = this.rollSteps > 3 && Math.abs(dx) < 0.2;
    if (Math.abs(this.rollSpeed) < 0.5 || blocked || this.rollSteps > 90 || !this.floorAt(ahead, solids)) {
      this.lastVx = 0;
      this.anchor(supports); // nunca rueda hasta caerse por el borde
      return;
    }
    this.angle += this.rollSpeed / (13 * this.scale);
    this.setVelocity(this.rollSpeed, Math.min(this.velocity.y, 1));
    if (this.rollSteps % 6 === 0) this.scene.fx.dust(this.x, this.y + this.halfH);
  }

  expression() {
    if (this.mood && --this.mood.steps <= 0) this.mood = null;
    if (this.rolling || (this.knocked && !this.anchored)) return 'dizzy';
    if (this.mood) return this.mood.face;
    const near = (o) => Math.hypot(o.x - this.x, o.y - this.y) < 120;
    if (this.scene.projectiles.some((q) => q.shooterRef !== this && q.body && near(q.body.position)) ||
      this.scene.mines.some((m) => m.trigger && near(m))) return 'scared';
    if (this.scene.selected && this.scene.current === this && this.scene.mode && this.scene.mode !== 'jump') return 'aim';
    return (this.scene.ticks + Math.round(this.lastX)) % 190 < 8 ? 'blink' : 'idle';
  }

  idle() {
    this.squash *= 0.84;
    this.lastX = this.x; this.lastY = this.y;
    if (this.anchored) { // endereza el dibujo tras rodar
      const upright = Math.round(this.angle / (Math.PI * 2)) * Math.PI * 2;
      this.angle += (upright - this.angle) * 0.25;
      if (Math.abs(upright - this.angle) < 0.03) this.angle = 0;
    }
    const face = this.expression();
    if (face !== this.face) { this.face = face; this.sprite.setTexture(this.faceKeys[face]); }
    this.syncSprite();
  }

  drawBar() {
    const ratio = this.hp / this.maxHp;
    this.bar.clear();
    const w = Math.round(28 * this.scale * (this.scale > 1 ? 1.25 : 1)), h = this.scale > 1 ? 7 : 5;
    this.bar.fillStyle(0x000000, 0.75).fillRect(-w / 2, 0, w, h);
    this.bar.fillStyle(ratio > 0.5 ? 0x80ed99 : ratio > 0.25 ? 0xffb703 : 0xe63946).fillRect(-w / 2 + 1, 1, (w - 2) * ratio, h - 2);
  }

  drawShield() {
    this.bubble.clear();
    if (this.shield <= 0) return;
    const r = 25 * this.scale;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      this.bubble.fillStyle(i % 6 < 2 ? 0xffffff : 0x7ae8dc, 0.9).fillRect(Math.cos(a) * r - 1, Math.sin(a) * r - 1, 3, 3);
    }
    this.bubble.fillStyle(0x2ec4b6, 0.18).fillCircle(0, 0, r);
  }

  syncSprite() {
    if (this.celebrate > 0) { this.celebrate--; this.hop = Math.abs(Math.sin(this.celebrate / 7)) * 16; this.setMood('happy', 3); } else this.hop = 0;
    const s = this.squash + (this.anchored ? Math.sin((this.scene.ticks + this.x) / 24) * 0.025 : 0);
    const h = 48 * this.scale * (1 - s);
    // la base del dibujo coincide con la base del cuerpo
    this.sprite.setPosition(this.x, this.y + this.halfH - h / 2 + 1 - (this.hop || 0)).setScale(this.scale * (1 + s), this.scale * (1 - s));
    this.sprite.setRotation(this.angle);
    this.bar.setPosition(this.x, this.y + this.halfH - 48 * this.scale - 4);
    this.bubble.setPosition(this.x, this.y - 3 * this.scale);
  }
};
