/* Inteligencia artificial (sin Phaser): prueba trayectorias y puntúa el resultado.
   view: { shooters:[{ref,x,y,stats}], foes:[{x,y,hp}], friends:[...], rects, chests:[{x,y}], wind, weapons:[ids] } */
MT.AI = {
  launchPoint(p) { return { x: p.x, y: p.y - 8 }; },

  score(point, def, view, shooter) {
    let total = 0;
    const value = (t, sign, from, blast) => {
      const e = MT.explosion.effect(from || point, t, blast || def);
      if (!e) return;
      // las ráfagas aciertan varias veces y el fuego sigue quemando
      const dmg = blast ? e.damage : e.damage * (def.count && def.aim === 'drag' ? 3 : 1) + (def.burn ? def.burn * 2 : 0);
      let v = Math.min(dmg, t.hp);
      if (dmg >= t.hp) v += 40;
      // ¿el empujón lo manda al agua?
      const fall = MT.ballistics.simulate(t, { x: e.vx, y: e.vy }, { radius: 12, rects: view.rects, steps: 150 });
      if (fall.hit === 'water' || fall.hit === 'out') v += 60;
      total += v * sign;
    };
    view.foes.forEach((f) => value(f, 1));
    view.friends.forEach((f) => value(f.ref === shooter.ref ? shooter : f, -1.6));
    // reacción en cadena: barriles al alcance de la explosión
    (view.barrels || []).forEach((b) => {
      if (!MT.explosion.effect(point, b, def)) return;
      view.foes.forEach((f) => value(f, 1, b, MT.BARREL));
      view.friends.forEach((f) => value(f.ref === shooter.ref ? shooter : f, -1.6, b, MT.BARREL));
    });
    return total;
  },

  shot(view, shooter, def, velocity, target) {
    const base = { radius: def.size, frictionAir: def.frictionAir, wind: view.wind, rects: view.rects };
    if (def.kind === 'bolt' || def.kind === 'tentacle') return { x: target.x, y: target.y, hit: 'target', bounces: 0 };
    if (def.aim === 'target') {
      const r = MT.ballistics.simulate({ x: target.x, y: -20 }, { x: 0, y: 4 },
        Object.assign({}, base, { targets: view.foes, steps: 300, wind: 0 }));
      return r.hit === 'water' ? null : r;
    }
    const fuse = def.mode === 'fuse', contact = def.mode === 'contact';
    const r = MT.ballistics.simulate(this.launchPoint(shooter), velocity, Object.assign(base, {
      bounce: fuse || contact ? def.bounce : 0,
      steps: fuse ? def.fuseSteps : def.life || 300,
      targets: fuse ? [] : view.foes,
    }));
    if (def.mode === 'pellet' && r.hit === 'none') return null; // se queda corto
    return r.hit === 'water' || r.hit === 'out' ? null : r;
  },

  /** Mejor ataque disponible, o null si ninguno merece la pena. */
  bestShot(view) {
    const search = this.search(view);
    let step = search.next();
    while (!step.done) step = search.next();
    return step.value;
  },

  /** Igual que bestShot, pero cede el control tras cada pirata y arma para no dar tirones.
      memory: tiros recientes que no hicieron daño, para no repetirlos. */
  *search(view) {
    let best = null;
    const keep = (c) => { if (c.score > 0 && (!best || c.score > best.score)) best = c; };
    for (const s of view.shooters) for (const id of view.weapons) {
      yield null;
      if (s.ref.only && id !== s.ref.only) continue;
      const def = MT.weapons.get(id);
      // Ahorra munición: las armas limitadas deben rendir más que la bomba
      const cost = id === 'urchin' ? 0 : 8;
      const failed = (view.memory || []).includes(`${s.ref.name}:${id}`) ? 25 : 0;
      if (def.mode === 'fly') {
        // sale lanzado hacia arriba, deriva hacia el objetivo y suelta el barril encima
        const roof = view.rects.some((b) => s.x + 16 > b.x && s.x - 16 < b.x + b.w && b.y < s.y - 30);
        if (!roof) view.foes.forEach((f) => {
          const r = MT.ballistics.simulate({ x: f.x, y: Math.max(40, s.y - 150) }, { x: 0, y: 2 },
            { radius: def.size, frictionAir: def.frictionAir, rects: view.rects, targets: view.foes, steps: 300 });
          if (r.hit !== 'water') keep({ shooter: s, weapon: id, velocity: null, target: { x: f.x, y: f.y }, score: this.score(r, def, view, s) - cost - failed });
        });
        continue;
      }
      if (def.mode === 'heal') {
        if (s.hp < s.maxHp * 0.55) keep({ shooter: s, weapon: id, velocity: null, score: 12 + (s.maxHp - s.hp) * 0.4 });
        continue;
      }
      if (def.mode === 'shield') {
        const danger = view.foes.some((f) => Math.hypot(f.x - s.x, f.y - s.y) < 420);
        if (danger && s.hp < s.maxHp * 0.6 && !s.shield) keep({ shooter: s, weapon: id, velocity: null, score: 20 });
        continue;
      }
      if (def.mode === 'melee') {
        view.foes.forEach((f) => {
          const dx = f.x - s.x, dy = f.y - s.y, d = Math.hypot(dx, dy);
          if (d >= def.range - 4) return;
          const v = { x: (dx / d) * 10, y: (dy / d) * 10 };
          const push = { x: (dx / d) * def.force, y: (dy / d) * def.force - 5 };
          const fall = MT.ballistics.simulate(f, push, { radius: 12, rects: view.rects, steps: 150 });
          const value = Math.min(def.damage, f.hp) + (def.damage >= f.hp ? 40 : 0) + (fall.hit === 'water' || fall.hit === 'out' ? 60 : 0);
          keep({ shooter: s, weapon: id, velocity: v, score: value - cost - failed });
        });
        continue;
      }
      if (def.aim === 'target') {
        view.foes.forEach((f) => {
          const r = this.shot(view, s, def, null, f);
          if (r) keep({ shooter: s, weapon: id, target: { x: f.x, y: f.y }, score: this.score(r, def, view, s) - cost - failed });
        });
        continue;
      }
      const max = def.speed || Math.min(MT.CONFIG.maxBodySpeed, MT.CONFIG.maxThrow * s.stats.strength * def.speedMul);
      for (let deg = 0; deg < 360; deg += 6) {
        if (deg > 215 && deg < 325) continue; // no disparar a sus pies
        const a = (deg * Math.PI) / 180;
        for (let power = def.speed ? 1 : 0.25; power <= 1.001; power += 0.075) {
          const speed = MT.CONFIG.minThrow + (max - MT.CONFIG.minThrow) * power;
          const v = { x: Math.cos(a) * speed, y: -Math.sin(a) * speed };
          const r = this.shot(view, s, def, v);
          if (!r) continue;
          let sc;
          if (def.mode === 'mine') {
            const d = Math.min(...view.foes.map((f) => Math.hypot(f.x - r.x, f.y - r.y)));
            sc = d < 60 && view.friends.every((f) => Math.hypot(f.x - r.x, f.y - r.y) > 80) ? 18 : 0;
          } else sc = this.score(r, def, view, s);
          if (sc > 0) sc *= Math.pow(0.75, r.bounces); // los rebotes son poco fiables
          keep({ shooter: s, weapon: id, velocity: v, score: sc - cost - failed });
        }
      }
    }
    return best;
  },

  /** Salto seguro hacia un cofre o a tiro del enemigo. null si es mejor quedarse. */
  bestJump(view, s, eager) {
    const value = (p) => {
      const chest = view.chests.reduce((m, c) => Math.max(m, 300 - Math.hypot(c.x - p.x, c.y - p.y)), 0);
      const foe = Math.min(...view.foes.map((f) => Math.hypot(f.x - p.x, f.y - p.y)));
      return chest * 0.5 - Math.abs(foe - 260) * 0.2;
    };
    // eager: sin tiro posible, cualquier mejora (o cambio de sitio) vale
    let best = null, bestValue = value(s) + (eager ? -25 : 12);
    for (let deg = 30; deg <= 150; deg += 6) {
      for (let power = 0.4; power <= 1.001; power += 0.1) {
        const a = (deg * Math.PI) / 180, speed = 3 + (s.stats.jump - 3) * power;
        const v = { x: Math.cos(a) * speed, y: -Math.sin(a) * speed };
        const r = MT.ballistics.simulate(s, v, { radius: 13, frictionAir: 0.005, rects: view.rects, steps: 200 });
        if (r.hit !== 'terrain' || !r.onTop) continue;
        // exige suelo a ambos lados para no resbalar al mar
        const solid = [-12, 12].every((o) => view.rects.some((b) => r.x + o > b.x && r.x + o < b.x + b.w && Math.abs(b.y - r.y - 13) < 3));
        if (!solid) continue;
        if (Math.hypot(r.x - s.x, r.y - s.y) < 30) continue;
        const val = value(r) + (eager ? Math.random() * 20 : 0);
        if (val > bestValue) { bestValue = val; best = { velocity: v, landing: r }; }
      }
    }
    return best;
  },

  /** Error de puntería según la habilidad (0..1). */
  blur(velocity, skill, random) {
    const rnd = random || Math.random;
    const err = Math.max(0.08, 1 - skill); // ni el mejor es infalible
    const a = Math.atan2(velocity.y, velocity.x) + (rnd() - 0.5) * 0.32 * err;
    const s = Math.hypot(velocity.x, velocity.y) * (1 + (rnd() - 0.5) * 0.24 * err);
    return { x: Math.cos(a) * s, y: Math.sin(a) * s };
  },
};
