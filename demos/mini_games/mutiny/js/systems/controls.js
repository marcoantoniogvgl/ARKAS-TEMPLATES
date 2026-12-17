/* Controles y cámara. Flujo: clic en un pirata → mini menú → elegir → arrastrar (o clic).
   mode: null (nada elegido), 'jump' o el id de un arma. */
MT.Controls = {
  bindInput() {
    const kb = this.input.keyboard;
    this.keys = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
    kb.addCapture('ENTER');
    const on = (key, fn) => kb.on('keydown-' + key, (e) => { if (!e.repeat && this.playing) fn(); });
    on('ENTER', () => this.endTurn());
    on('P', () => this.togglePause());
    on('V', () => { this.overview = !this.overview; });
    on('C', () => this.recenter());
    kb.addCapture('SPACE');
    on('SPACE', () => this.dropBalloon());
    on('ESC', () => { if (this.paused) this.resume(); else if (!this.cancel()) this.togglePause(); });

    this.input.mouse.disableContextMenu();
    this.input.on('pointerdown', (p) => this.onPointerDown(p));
    this.input.on('pointermove', (p) => this.onPointerMove(p));
    this.input.on('pointerup', (p) => this.onPointerUp(p));
    this.input.on('pointerupoutside', () => { this.aim = null; this.pan = null; });
    this.input.on('wheel', (p, over, dx, dy) => {
      this.overview = false;
      this.manualCam = true; // a partir de aquí manda el usuario
      this.userZoom = Math.max(MT.CONFIG.minZoom, Math.min(MT.CONFIG.maxZoom, this.cameras.main.zoom - Math.sign(dy) * 0.25));
    });
  },

  /** Cancela lo que se esté haciendo. Devuelve false si no había nada que cancelar. */
  cancel() {
    if (!this.canControl) return false;
    if (this.mode) { // arma o salto elegidos: volver al menú
      this.mode = null; this.aim = null; this.overview = false;
      this.guide.clear();
      MT.ActionMenu.open(this);
      return true;
    }
    if (MT.ActionMenu.isOpen) { MT.ActionMenu.close(); return true; }
    return false;
  },

  select(index) {
    if (index !== this.turns.index && !this.turns.select(index)) return false;
    this.selected = true;
    this.mode = null;
    MT.ActionMenu.open(this);
    return true;
  },

  choose(mode) {
    if (!this.canControl) return;
    if (mode === 'jump' ? !this.current.canJump() : !this.inventory[this.turns.team].has(mode) || !this.current.anchored) return;
    this.mode = mode;
    this.aim = null;
    MT.ActionMenu.close();
    const def = mode !== 'jump' && MT.weapons.get(mode);
    // para elegir objetivo se ve todo, salvo que el usuario controle la cámara
    this.overview = !this.manualCam && !!def && def.aim === 'target';
  },

  /** Devuelve la cámara al modo automático. */
  recenter() {
    this.manualCam = false;
    this.overview = false;
    this.userZoom = null;
  },

  get piloting() { return !!(this.balloon && !this.balloon.done && !this.balloon.auto && !this.paused); },

  endTurn() {
    if (!this.canControl) return;
    this.mode = null; this.aim = null;
    MT.ActionMenu.close();
    this.turns.endAction();
  },

  worldPoint(pointer) { return this.cameras.main.getWorldPoint(pointer.x, pointer.y); },

  pirateAt(point) {
    return this.teams[this.turns.team].findIndex((p) =>
      p.alive && Math.abs(p.x - point.x) < 18 * p.scale && point.y > p.y - 30 * p.scale && point.y < p.y + 18 * p.scale);
  },

  startPan(pointer, right) { this.pan = { x: pointer.x, y: pointer.y, moved: 0, right }; },

  onPointerDown(pointer) {
    if (!this.playing || this.paused) return;
    if (pointer.rightButtonDown()) { this.aim = null; this.startPan(pointer, true); return; }
    if (this.piloting) { this.balloon.steer = this.worldPoint(pointer); return; }
    if (!this.canControl) { this.startPan(pointer); return; }
    const pt = this.worldPoint(pointer);
    if (this.mode) {
      const def = this.mode !== 'jump' && MT.weapons.get(this.mode);
      if (def && def.aim === 'self') {
        if (this.pirateAt(pt) === this.turns.index) this.fire(this.mode);
        else this.startPan(pointer);
        return;
      }
      this.aim = { x: 0, y: 0, power: 0 };
      this.updateAim(pointer);
      return;
    }
    const index = this.pirateAt(pt);
    if (index >= 0 && this.select(index)) return;
    MT.ActionMenu.close();
    this.startPan(pointer);
  },

  onPointerMove(pointer) {
    if (this.pan) {
      const dx = pointer.x - this.pan.x, dy = pointer.y - this.pan.y;
      this.pan.moved += Math.abs(dx) + Math.abs(dy);
      if (this.pan.moved > 6) {
        this.manualCam = true;
        this.focus.x -= dx / this.cameras.main.zoom;
        this.focus.y -= dy / this.cameras.main.zoom;
      }
      this.pan.x = pointer.x; this.pan.y = pointer.y;
    } else if (this.piloting && this.balloon.steer) this.balloon.steer = this.worldPoint(pointer);
    else if (this.aim) this.updateAim(pointer);
  },

  updateAim(pointer) {
    const pt = this.worldPoint(pointer), p = this.current, C = MT.CONFIG;
    const cancel = Math.hypot(pt.x - p.x, pt.y - p.y) < C.cancelRadius;
    if (this.mode === 'jump') {
      this.aim = Object.assign(MT.ballistics.launchVelocity(p, pt, p.stats.jump, 3), { cancel });
      return;
    }
    const def = MT.weapons.get(this.mode);
    if (def.aim === 'target') { this.aim = { x: 0, y: 0, target: { x: pt.x, y: pt.y }, cancel: false }; return; }
    const max = def.speed || (def.mode === 'melee' ? 10 : C.maxThrow * p.stats.strength * def.speedMul);
    const min = def.speed || (def.mode === 'melee' ? 10 : undefined);
    this.aim = Object.assign(MT.ballistics.launchVelocity(MT.AI.launchPoint(p), pt, max, min), { cancel });
  },

  onPointerUp(pointer) {
    if (this.balloon) this.balloon.steer = null;
    const pan = this.pan;
    this.pan = null;
    if (pan) { if (pan.right && pan.moved <= 6) this.cancel(); return; } // clic derecho sin arrastrar
    if (!this.aim) return;
    this.updateAim(pointer);
    const aim = this.aim;
    this.aim = null;
    this.guide.clear();
    if (!this.canControl) return;
    if (aim.cancel) { this.cancel(); return; } // soltar sobre el pirata
    if (this.mode === 'jump') {
      if (this.doJump({ x: aim.x, y: aim.y })) { this.mode = null; }
    } else this.fire(this.mode, { x: aim.x, y: aim.y }, aim.target);
  },

  updateCamera(delta) {
    const cam = this.cameras.main, C = MT.CONFIG, k = this.keys;
    const dx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    const dy = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    if ((dx || dy) && !this.piloting) {
      this.manualCam = true;
      this.focus.x += dx * delta * 0.6;
      this.focus.y += dy * delta * 0.6;
    }
    let zoom = this.userZoom || (this.manualCam ? cam.zoom : C.zoom);
    // En modo manual la cámara no se mueve ni cambia de zoom por su cuenta
    if (!this.manualCam && !this.aim) {
      const shot = this.projectiles[0];
      let target = null;
      if (shot) target = shot.body.position;
      else if (this.selected && this.current.alive) target = { x: this.current.x, y: this.current.y - 40 };
      else {
        const crew = this.teams[this.turns.team].filter((p) => p.alive);
        if (crew.length) {
          const xs = crew.map((p) => p.x), ys = crew.map((p) => p.y);
          const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
          target = { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 - 20 };
          zoom = Math.max(1.2, Math.min(C.zoom, C.viewW / (w + 160), C.viewH / (h + 160)));
        }
      }
      if (target) {
        this.focus.x += (target.x - this.focus.x) * 0.1;
        this.focus.y += (target.y - this.focus.y) * 0.1;
      }
    }
    if (this.overview) zoom = C.minZoom;
    if (!this.aim) cam.setZoom(cam.zoom + (zoom - cam.zoom) * 0.12);
    const hw = C.viewW / 2 / cam.zoom, hh = C.viewH / 2 / cam.zoom;
    this.focus.x = Math.max(hw, Math.min(C.width - hw, this.focus.x));
    this.focus.y = Math.max(hh, Math.min(C.height - hh, this.focus.y));
    cam.centerOn(this.focus.x, this.focus.y);
    this.level.scenery.follow(this.focus.x);
  },

  /** Marcadores, trayectoria y zona de cancelar. */
  drawGuide() {
    const g = this.guide;
    g.clear();
    if (this.turns.state !== 'aiming' || !this.current.alive) { this.held.setAlpha(0); return; }
    const bob = Math.sin(this.ticks / 10) * 3;
    const arrow = (p) => {
      const top = p.y + p.halfH - 48 * p.scale - 10 + bob;
      g.fillStyle(0x000000).fillTriangle(p.x - 8, top - 10, p.x + 8, top - 10, p.x, top + 2);
      g.fillStyle(0xffd60a).fillTriangle(p.x - 6, top - 9, p.x + 6, top - 9, p.x, top);
    };
    if (this.selected || this.cpuTurn) arrow(this.current);
    else this.teams[this.turns.team].forEach((p) => p.alive && arrow(p));

    const p = this.current;
    let aim = this.aim, mode = this.mode;
    if (this.cpuTurn && this.aiPlan && this.aiPlan.stage === 'aim') aim = Object.assign({ target: this.aiPlan.target }, this.aiPlan.velocity);
    const def = mode && mode !== 'jump' ? MT.weapons.get(mode) : null;

    // el arma elegida se ve en manos (es un decir) del pirata
    if (def) {
      const key = 'w-' + mode;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, MT.art.weapon(mode));
      const angle = aim && !aim.target ? Math.atan2(aim.y, aim.x) : p.team ? Math.PI : 0;
      this.held.setTexture(key).setAlpha(1).setPosition(p.x + Math.cos(angle) * 19, p.y - 4 + Math.sin(angle) * 19)
        .setFlipX(Math.cos(angle) < 0);
    } else this.held.setAlpha(0);

    if (def && def.aim === 'self') {
      g.lineStyle(2, 0x7ae8dc).strokeCircle(p.x, p.y - 3, 26 + bob);
      return;
    }
    if (!aim) return;
    if (this.aim) {
      g.fillStyle(aim.cancel ? 0xff3b30 : 0xffffff, aim.cancel ? 0.45 : 0.15).fillCircle(p.x, p.y, MT.CONFIG.cancelRadius);
      if (aim.cancel) { g.lineStyle(3, 0xffffff); g.lineBetween(p.x - 8, p.y - 8, p.x + 8, p.y + 8); g.lineBetween(p.x - 8, p.y + 8, p.x + 8, p.y - 8); return; }
    }
    if (aim.target) {
      g.lineStyle(2, 0xff3b30).strokeCircle(aim.target.x, aim.target.y, 18);
      g.lineBetween(aim.target.x, 0, aim.target.x, aim.target.y);
      return;
    }
    if (def && def.mode === 'melee') {
      const a = Math.atan2(aim.y, aim.x);
      g.fillStyle(0xffffff, 0.8);
      for (let i = -8; i <= 8; i++) g.fillRect(p.x + Math.cos(a + i / 9) * def.range - 2, p.y - 4 + Math.sin(a + i / 9) * def.range - 2, 4, 4);
      return;
    }
    if (def && def.mode === 'fly') {
      const l = MT.AI.launchPoint(p), pts = MT.Balloon.path(l.x, l.y - 44, aim, 110);
      pts.forEach((pt, i) => {
        if (i % 4 !== 0) return;
        g.fillStyle(0x000000, 0.5).fillRect(pt.x - 3, pt.y - 3, 6, 6);
        g.fillStyle(0xffd166, 1 - i / 130).fillRect(pt.x - 2, pt.y - 2, 4, 4);
      });
      return;
    }
    const jump = mode === 'jump';
    const steps = jump ? 120 : def.mode === 'pellet' ? def.life : MT.CONFIG.previewSteps;
    const result = MT.ballistics.simulate(jump ? p : MT.AI.launchPoint(p), aim, {
      radius: jump ? 12 : def.size, frictionAir: jump ? 0.005 : def.frictionAir, wind: jump ? 0 : this.level.wind,
      rects: this.level.rects, steps, record: true,
    });
    const color = jump ? 0x9ef01a : 0xffffff;
    result.points.forEach((pt, i) => {
      if (i % 3 !== 0) return;
      const alpha = jump ? 0.95 : 1 - i / (steps + 4);
      g.fillStyle(0x000000, alpha * 0.6).fillRect(pt.x - 3, pt.y - 3, 6, 6);
      g.fillStyle(color, alpha).fillRect(pt.x - 2, pt.y - 2, 4, 4);
    });
    if (jump) g.lineStyle(2, result.hit === 'water' || result.hit === 'out' ? 0xff3b30 : color).strokeCircle(result.x, result.y, 12);
  },
};
