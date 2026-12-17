/* Escena de combate: monta el escenario y lleva el bucle a paso fijo (60 Hz).
   Se completa con MT.Actions, MT.Controls y MT.AIController. */
MT.BattleScene = class extends Phaser.Scene {
  constructor() { super('battle'); }

  init(data) {
    this.config = (data && data.setup) || MT.setup.campaign(0);
    this.playing = !!(data && data.setup); // sin datos: solo es el fondo del menú
  }

  create() {
    const C = MT.CONFIG, cfg = this.config;
    this.tweens.resumeAll();
    this.ticks = 0;
    this.fx = new MT.FX(this);
    this.level = new MT.Level(this, cfg.map);
    this.teams = cfg.teams.map((t, i) => t.map((d) => new MT.Pirate(this, d, i)));
    this.pirates = this.teams.flat();
    this.inventory = cfg.weapons.map((w) => new MT.Inventory(w));
    this.turns = new MT.TurnManager(this.teams);
    this.projectiles = [];
    this.mines = [];
    this.fires = [];
    this.pending = [];       // barriles a punto de estallar
    this.mode = null;        // null, 'jump' o id de arma
    this.selected = false;
    this.aim = null;
    this.pan = null;
    this.aiPlan = null;
    this.aiMemory = [];
    this.aiShot = null;
    this.userZoom = null;
    this.manualCam = false;
    this.balloon = null;
    this.flags = [];
    this.openings = [];
    this.endTimer = 0;
    this.slowmo = 0;
    this.lastWarned = [false, false];
    this.accumulator = 0;
    this.paused = !this.playing;
    this.guide = this.add.graphics().setDepth(7);
    if (!this.textures.exists('w-urchin')) this.textures.addCanvas('w-urchin', MT.art.weapon('urchin'));
    this.held = this.add.image(0, 0, 'w-urchin').setDepth(6).setAlpha(0);

    // piratas apoyados desde el primer instante
    const solids = this.allBodies();
    this.pirates.forEach((p) => { const s = p.supports(solids); if (s.length) p.anchor(s); p.syncSprite(); });
    this.teams[this.turns.team].forEach((p) => p.startTurn());

    const cam = this.cameras.main;
    cam.setBounds(0, 0, C.width, C.height);
    this.overview = false;
    this.focus = { x: this.current.x, y: this.current.y };
    cam.setZoom(C.zoom);
    cam.centerOn(this.focus.x, this.focus.y);

    this.bindInput();
    MT.ActionMenu.close();
    if (this.playing) {
      MT.Hud.show(this);
      this.announce();
      MT.Cine.show('start', '¡Al abordaje!', `${this.config.names[0]} contra ${this.config.names[1]}`);
      this.pirates.forEach((p) => { p.celebrate = 70; });
      if (typeof setTimeout === 'function') setTimeout(() => { if (this.playing && MT.Tuto) MT.Tuto.show(); }, 2500);
    } else MT.Menu.boot();
  }

  get cpuTurn() { return this.config.cpu[this.turns.team]; }
  get canAct() { return this.playing && !this.paused && this.turns.state === 'aiming' && this.current.alive; }
  get canControl() { return this.canAct && !this.cpuTurn; }
  get current() { return this.turns.current; }

  allBodies() { return this.level.solids.concat(this.pirates.filter((p) => p.alive).map((p) => p.body)); }

  announce() {
    const name = this.config.names[this.turns.team];
    const mine = this.config.mode === 'campaign' ? '¡Tu turno!' : `¡Te toca, ${name}!`;
    MT.Hud.banner(this.cpuTurn ? 'Turno del enemigo' : mine, MT.TEAM_COLORS[this.turns.team]);
  }

  togglePause() {
    if (this.turns.state === 'over') return;
    if (this.paused) { this.resume(); return; }
    this.paused = true;
    this.aim = null;
    MT.ActionMenu.close();
    this.tweens.pauseAll();
    MT.Menu.pause(this);
  }

  resume() {
    this.paused = false;
    this.accumulator = 0;
    this.tweens.resumeAll();
    MT.Menu.hide();
  }

  placeMine(x, y, def) {
    const sprite = this.add.image(x, y - 3, 'w-crab').setDepth(4);
    this.mines.push({ x, y, def, sprite, arm: 60, trigger: 0, vy: 0 });
  }

  addFire(center, def) {
    const f = { x: center.x, y: center.y, def, turns: def.burnTurns };
    if (def.lava) { // charco en el suelo: busca el bloque más cercano por debajo
      let floor = null;
      this.level.rects.forEach((b) => { if (center.x >= b.x - 8 && center.x <= b.x + b.w + 8 && b.y >= center.y - 24 && (floor === null || b.y < floor)) floor = b.y; });
      f.floor = floor === null ? center.y + 10 : floor;
      f.y = f.floor - 4;
      f.g = this.add.graphics().setDepth(5);
      f.born = this.ticks;
    }
    this.fires.push(f);
  }

  stepHazards() {
    // Barriles: reacción en cadena
    this.pending = this.pending.filter((q) => {
      if (--q.steps > 0) return true;
      if (this.level.props.includes(q.prop)) {
        const c = { x: q.prop.body.position.x, y: q.prop.body.position.y };
        this.level.removeProp(q.prop);
        this.explode(c, MT.BARREL);
      }
      return false;
    });
    // Minas
    this.mines.slice().forEach((m) => {
      if (!this.level.rects.some((b) => m.x >= b.x && m.x <= b.x + b.w && m.y + 8 >= b.y - 2 && m.y < b.y + b.h)) {
        m.vy = Math.min(10, m.vy + MT.CONFIG.gravity); m.y += m.vy;
      } else m.vy = 0;
      m.sprite.setPosition(m.x, m.y - 3 + (m.trigger ? Math.sin(this.ticks) * 2 : 0));
      if (m.arm > 0) m.arm--;
      else if (!m.trigger && this.pirates.some((p) => p.alive && Math.hypot(p.x - m.x, p.y - m.y) < 34)) m.trigger = 24;
      if (m.trigger) m.sprite.setAlpha(m.trigger % 8 < 4 ? 0.4 : 1);
      const sunk = m.y > MT.CONFIG.waterY;
      if (sunk || (m.trigger && --m.trigger === 0)) {
        this.mines.splice(this.mines.indexOf(m), 1);
        m.sprite.destroy();
        if (!sunk) this.explode(m, m.def);
      }
    });
    // Fuego fatuo
    this.fires.forEach((f) => {
      if (f.def.lava) { this.drawLava(f); if (this.ticks % 3) return;
        this.fx.add({ x: f.x + (Math.random() - 0.5) * f.def.radius * 1.4, y: f.y, vx: (Math.random() - 0.5) * 0.6, vy: -1.2 - Math.random() * 1.6, g: 0.03,
          size: 4 + Math.random() * 4, grow: -0.12, life: 30, color: [0xff2a00, 0xc40000, 0xff6a00][this.ticks % 3], round: true, front: true });
        return; }
      if (this.ticks % 2) return;
      this.fx.add({ x: f.x + (Math.random() - 0.5) * f.def.radius * 1.5, y: f.y + 6, vx: (Math.random() - 0.5) * 0.5, vy: -0.8 - Math.random(),
        size: 9, grow: -0.2, life: 32, color: [0x80ffb0, 0x2ec46b, 0xffd166][this.ticks % 3], round: true, front: true });
    });
  }

  /** Charco de lava: borde oscuro, masa roja, vetas brillantes que laten y burbujas. */
  drawLava(f) {
    const g = f.g, t = this.ticks, grow = Math.min(1, (t - f.born) / 18), w = f.def.radius * 1.5 * grow, left = f.x - w / 2;
    const fade = f.turns <= 1 ? 0.75 : 1;
    g.clear();
    g.fillStyle(0x2a0505, fade).fillRect(left - 3, f.floor - 7, w + 6, 8);
    g.fillStyle(0xa80000, fade).fillRect(left, f.floor - 6, w, 6);
    for (let x = 0; x < w; x += 6) {
      const h = 3 + Math.sin(t / 7 + x / 5) * 1.6;
      g.fillStyle(0xe82a00, fade).fillRect(left + x, f.floor - 6 - h * 0.6, 6, h);
      if ((x / 6 + Math.floor(t / 10)) % 3 === 0) g.fillStyle(0xff8a1f, fade).fillRect(left + x + 1, f.floor - 5, 4, 2);
    }
    g.fillStyle(0xffb347, 0.5 + 0.3 * Math.sin(t / 5)).fillRect(f.x - w * 0.18, f.floor - 4, w * 0.36, 1.5);
  }

  burnTick() {
    this.fires = this.fires.filter((f) => {
      if (f.turns <= 1 && f.g) f.g.destroy();
      this.pirates.forEach((p) => {
        if (p.alive && Math.hypot(p.x - f.x, p.y - f.y) < f.def.radius) p.damage(f.def.burn, true);
      });
      return --f.turns > 0;
    });
  }

  checkChests() {
    this.level.chests.slice().forEach((c) => {
      const p = this.pirates.find((q) => q.alive && Math.hypot(q.x - c.x, q.y - c.y) < 18 + q.halfH);
      if (!p) return;
      this.level.takeChest(c);
      MT.Audio.play('chest');
      const got = this.inventory[p.team].loot();
      if (got) this.openings.push(new MT.ChestOpening(this, c.x, c.y, this.config.map, got));
      p.setMood('happy', 120);
    });
  }

  limitSpeeds(bodies) {
    const M = Phaser.Physics.Matter.Matter, max = MT.CONFIG.maxBodySpeed;
    bodies.forEach((b) => {
      if (b.isStatic) return;
      const x = b.position.x - b.positionPrev.x, y = b.position.y - b.positionPrev.y, s = Math.hypot(x, y);
      if (s > max) M.Body.setVelocity(b, { x: (x * max) / s, y: (y * max) / s });
    });
  }

  fixedStep() {
    this.ticks++;
    if (this.turns.state === 'aiming' && this.cpuTurn && this.current.alive) this.stepAI();

    this.limitSpeeds(this.allBodies().concat(this.projectiles.filter((p) => p.body.positionPrev).map((p) => p.body)));
    this.matter.world.step(MT.CONFIG.stepMs);

    const flying = this.projectiles;
    this.projectiles = [];
    const alive = flying.filter((p) => p.step());
    this.projectiles = alive.concat(this.projectiles); // incluye lo creado durante el paso
    this.stepHazards();
    const propsCalm = this.level.step();
    const solids = this.allBodies();
    this.pirates.forEach((p) => p.step(solids));
    this.checkChests();
    this.flags = this.flags.filter((f) => f.step());
    this.openings = this.openings.filter((o) => o.step());
    this.fx.step();
    if (this.slowmo > 0) this.slowmo--;
    if (this.endTimer > 0) {
      if (this.ticks % 5 === 0) this.fx.scatter(10, this.focus.x + (Math.random() - 0.5) * 500, this.focus.y - 160, [0xffd166, 0xe63946, 0x3a86ff, 0x80ed99, 0xffffff], { spread: 2.5, up: 1 });
      if (--this.endTimer === 0) MT.Menu.result(this, this.turns.winner);
    }

    const busy = this.projectiles.length + this.pending.length + this.mines.filter((m) => m.trigger).length;
    const calm = propsCalm && this.pirates.every((p) => !p.alive || p.calm);
    const event = this.turns.step(busy, calm);
    if (event === 'turn') this.onNewTurn();
    if (event === 'over') this.onGameOver();
  }

  onNewTurn() {
    const shot = this.aiShot;
    if (shot) {
      const hp = this.teams[shot.foe].reduce((t, p) => t + p.hp, 0);
      if (hp >= shot.hp) this.aiMemory = this.aiMemory.concat(shot.key).slice(-4);
      this.aiShot = null;
    }
    this.aim = null;
    this.aiPlan = null;
    this.mode = null;
    this.selected = false;
    this.overview = false; // el zoom y la posición que haya puesto el usuario se respetan
    this.balloon = null;
    this.warnLast();
    MT.ActionMenu.close();
    this.teams[this.turns.team].forEach((p) => { if (p.alive) p.startTurn(); });
    this.burnTick();
    this.suddenDeath();
    this.announce();
    MT.Audio.play('bell');
  }

  /** Muerte súbita: pasados unos turnos, la marea hiere a todos en cada turno, así que toda partida acaba. */
  suddenDeath() {
    const t = this.turns.turn, C = MT.CONFIG;
    if (t < C.suddenTurn || this.turns.state === 'over') return;
    if (t === C.suddenTurn) MT.Cine.show('last', '¡Muerte súbita!', 'La marea sube y hiere a todos', '#ff5964');
    const dmg = Math.round(4 + (t - C.suddenTurn) * 0.6);
    this.pirates.forEach((p) => { if (p.alive) p.damage(dmg, true); });
    this.cameras.main.shake(260, 0.004);
  }

  /** Aviso cuando a un bando solo le queda un pirata. */
  warnLast() {
    this.teams.forEach((t, i) => {
      const left = t.filter((p) => p.alive);
      if (left.length !== 1 || t.length < 2 || this.lastWarned[i]) return;
      this.lastWarned[i] = true;
      MT.Cine.show('last', '¡Último pirata!', this.config.names[i], MT.TEAM_COLORS[i]);
      left[0].setMood('scared', 90);
      this.fx.scatter(14, left[0].x, left[0].y - 20, [0xffffff, 0xffd166], { spread: 3, up: 3 });
    });
  }

  onGameOver() {
    this.aim = null;
    this.mode = null;
    MT.ActionMenu.close();
    const w = this.turns.winner, cfg = this.config;
    if (cfg.mode === 'campaign' && w === 0) MT.Save.unlock(cfg.level + 1);
    const won = w === 'draw' ? null : cfg.mode === 'campaign' ? w === 0 : true;
    const text = w === 'draw' ? '¡Empate!' : cfg.mode === 'campaign' ? (won ? '¡Victoria!' : 'Derrota') : `¡Gana ${cfg.names[w]}!`;
    MT.Cine.show(won === false ? 'lose' : 'win', text, '', w === 'draw' ? '#ffc43d' : MT.TEAM_COLORS[w]);
    if (w !== 'draw') this.teams[w].forEach((p) => { if (p.alive) { p.celebrate = 260; this.focus = { x: p.x, y: p.y }; } });
    this.slowmo = won === false ? 120 : 70;
    this.endTimer = won === false ? 300 : 190;
    if (won === false) { // la cámara se aleja y los supervivientes se asustan
      const cam = this.cameras.main;
      if (cam.zoomTo) cam.zoomTo(Math.max(MT.CONFIG.minZoom, cam.zoom * 0.7), 2400);
      if (cam.shake) cam.shake(500, 0.008);
      this.teams[0].forEach((p) => { if (p.alive) p.setMood('scared', 260); });
    }
  }

  update(_time, delta) {
    if (!this.paused) {
      this.accumulator = Math.min(this.accumulator + (this.slowmo > 0 ? delta * 0.35 : delta), MT.CONFIG.stepMs * 5);
      while (this.accumulator >= MT.CONFIG.stepMs) {
        this.fixedStep();
        this.accumulator -= MT.CONFIG.stepMs;
      }
      this.updateCamera(delta);
      this.drawGuide();
      this.fx.draw();
      MT.ActionMenu.follow(this);
    }
    if (this.playing) MT.Hud.update(this);
  }
};
[MT.Actions, MT.Controls, MT.AIController].forEach((mix) => Object.defineProperties(MT.BattleScene.prototype, Object.getOwnPropertyDescriptors(mix)));
