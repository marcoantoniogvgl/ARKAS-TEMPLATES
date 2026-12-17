/* Acciones de la escena: saltar, usar un arma y explosiones. */
MT.Actions = {
  doJump(velocity) {
    const p = this.current;
    if (!this.canAct || !p.canJump()) return false;
    this.turns.locked = true;
    MT.Audio.play('jump');
    this.fx.dust(p.x, p.y + p.halfH);
    this.teams[this.turns.team].forEach((q) => { q.jumps = 0; }); // un salto por turno
    p.jump(velocity);
    return true;
  },

  /** velocity: dirección y fuerza (drag) · target: punto (target). */
  fire(id, velocity, target) {
    const shooter = this.current, def = MT.weapons.get(id), inv = this.inventory[this.turns.team];
    if (!this.canAct || !shooter.anchored || !inv.has(id)) return false;
    if (!this.turns.fired()) return false;
    inv.use(id);
    const from = MT.AI.launchPoint(shooter);
    if (velocity && velocity.x) shooter.sprite.setFlipX(velocity.x < 0);
    MT.Audio.play(def.kind === 'bolt' ? 'bolt' : def.mode === 'heal' ? 'heal' : def.mode === 'shield' ? 'shield' : 'shoot');
    shooter.setMood(def.mode === 'shield' || def.mode === 'heal' ? 'happy' : 'attack', 50);
    if (def.mode === 'fly') {
      this.balloon = new MT.Balloon(this, def, shooter, this.cpuTurn ? target : null, velocity);
      this.spawn(this.balloon);
    } else if (def.mode === 'shield') {
      shooter.shield = def.absorb;
      shooter.drawShield();
      this.fx.scatter(20, shooter.x, shooter.y, [0x7ae8dc, 0xffffff], { spread: 4, up: 4 });
    } else if (def.mode === 'melee') {
      this.slash(shooter, def, Math.atan2(velocity.y, velocity.x));
    } else if (def.kind === 'drop') {
      this.spawn(new MT.Projectile(this, def, target.x, -20, { x: 0, y: 4 }));
    } else if (def.kind === 'tentacle') {
      this.spawn(new MT.Tentacle(this, def, target));
    } else if (def.kind === 'bolt') {
      this.spawn(new MT.Bolt(this, def, target));
    } else if (def.mode === 'heal') {
      const got = Math.min(def.heal, shooter.maxHp - shooter.hp);
      shooter.hp += got;
      shooter.drawBar();
      MT.effects.floatText(this, shooter.x, shooter.y - 34, '+' + got, '#80ed99');
      this.fx.scatter(16, shooter.x, shooter.y, [0x80ed99, 0xffffff], { spread: 3, up: 4 });
    } else {
      const n = def.count || 1;
      for (let i = 0; i < n; i++) {
        const a = (i - (n - 1) / 2) * (def.spread || 0);
        const v = { x: velocity.x * Math.cos(a) - velocity.y * Math.sin(a), y: velocity.x * Math.sin(a) + velocity.y * Math.cos(a) };
        this.spawn(new MT.Projectile(this, def, from.x, from.y, v, shooter));
      }
      if (def.mode === 'pellet') this.fx.burst(from.x + velocity.x * 1.6, from.y + velocity.y * 1.6, 18);
    }
    this.mode = null;
    return true;
  },

  spawn(projectile) { this.projectiles.push(projectile); },

  dropBalloon() { if (this.balloon && !this.balloon.done && !this.paused) this.balloon.drop(); },

  /** Golpe de sable: alcanza lo que esté delante y cerca. */
  slash(shooter, def, angle) {
    this.fx.slash(shooter.x, shooter.y - 4, angle, def.range - 8);
    const hits = (pos) => {
      const dx = pos.x - shooter.x, dy = pos.y - shooter.y, d = Math.hypot(dx, dy);
      const diff = Math.atan2(Math.sin(Math.atan2(dy, dx) - angle), Math.cos(Math.atan2(dy, dx) - angle));
      return d < def.range && (Math.abs(diff) < 1.1 || d < 22);
    };
    const push = { x: Math.cos(angle) * def.force, y: Math.sin(angle) * def.force - 1.5 };
    this.pirates.forEach((p) => {
      if (p === shooter || !p.alive || !hits(p)) return;
      p.knockback(push.x, push.y);
      p.damage(def.damage);
    });
    this.level.props.slice().forEach((prop) => {
      if (!hits(prop.body.position)) return;
      if (prop.kind === 'crate') this.level.smash(prop, shooter);
      else this.pending.push({ prop, steps: 14 });
    });
  },

  explode(center, spec) {
    this.fx.burst(center.x, center.y, spec.radius, spec.lava);
    MT.Audio.play('boom', spec.radius);
    this.cameras.main.shake(200, Math.min(0.009, spec.radius * 0.00007));
    this.pirates.forEach((p) => {
      if (!p.alive) return;
      const hit = MT.explosion.effect(center, p, spec);
      if (!hit) return;
      p.knockback(hit.vx, hit.vy);
      p.damage(hit.damage);
    });
    const M = Phaser.Physics.Matter.Matter;
    this.level.props.slice().forEach((prop) => {
      const pos = prop.body.position;
      // se mide hasta el borde del objeto, no hasta su centro
      const near = Math.hypot(pos.x - center.x, pos.y - center.y) - 16;
      if (near < spec.radius * 0.85) {
        if (prop.kind === 'crate') this.level.smash(prop, center);
        else if (!this.pending.some((q) => q.prop === prop)) this.pending.push({ prop, steps: 14 });
        return;
      }
      const hit = MT.explosion.effect(center, pos, spec);
      if (!hit) return;
      M.Body.setVelocity(prop.body, { x: hit.vx, y: hit.vy });
      M.Body.setAngularVelocity(prop.body, hit.vx * 0.03);
    });
    this.mines.forEach((m) => {
      if (MT.explosion.effect(center, m, spec)) m.trigger = Math.min(m.trigger || 12, 12);
    });
    this.level.destroyAround(center, spec.radius);
  },
};
