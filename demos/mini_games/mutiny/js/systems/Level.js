/* Escenario: terreno, tablas y cajas rompibles, barriles, cofres, escombros y agua. */
MT.Level = class {
  constructor(scene, mapId) {
    const C = MT.CONFIG;
    const map = MT.MAPS[mapId];
    this.scene = scene;
    this.map = map;
    this.wind = map.wind;
    this.blocks = [];   // terreno estático
    this.props = [];    // cajas y barriles (dinámicos)
    this.chests = [];
    this.shards = [];   // trozos de madera con física propia
    this.scenery = new MT.Scenery(scene, mapId);

    this.torches = [];
    map.platforms.forEach(([x, y, w, h, type]) => {
      const raised = y + h < C.waterY - 20; // plataforma elevada: necesita algo debajo
      if (type !== 'wood') {
        this.addBlock(mapId, x, y, w, h, type);
        if (raised) this.addSupport(mapId, x, y + h, w, 'earth');
        this.decorate(x, y, w, raised);
        return;
      }
      const n = Math.max(1, Math.round(w / 45));
      const first = this.blocks.length;
      for (let i = 0; i < n; i++) {
        const a = Math.round((w * i) / n), b = Math.round((w * (i + 1)) / n);
        this.addBlock(mapId, x + a, y, b - a, h, type);
      }
      // los postes caen con el tramo que sostienen
      if (raised) this.blocks[first].post = this.addSupport(mapId, x, y + h, w, 'posts');
    });

    this.texture('crate', () => MT.art.crate());
    this.texture('barrel', () => MT.art.barrel());
    this.texture('shard', () => MT.art.canvas(9, 6, (g) => { g.fillStyle = '#4a2b17'; g.fillRect(0, 0, 9, 6); g.fillStyle = '#c68b55'; g.fillRect(1, 1, 7, 3); }));
    map.crates.forEach(([x, y]) => this.addProp('crate', x, y - 16, 31, 31));
    map.barrels.forEach(([x, y]) => this.addProp('barrel', x, y - 16, 24, 31));

    this.texture('chest-' + mapId, () => MT.art.chest(map.ground));
    map.chests.forEach(([x, y]) => {
      this.chests.push({ x, y: y - 10, sprite: scene.add.image(x, y - 10, 'chest-' + mapId).setDepth(2) });
    });

    const water = (key, color, phase) => this.texture(key, () => MT.art.water(C.width + 128, 80, color, phase));
    const solid = map.decor === 'tentacles'; // el mar del Kraken es totalmente opaco
    water(mapId + '-w0', `rgba(${map.water},${solid ? 1 : 0.92})`, 0);
    water(mapId + '-w1', `rgba(${map.water},${solid ? 1 : 0.55})`, 2);
    water(mapId + '-w2', `rgba(${map.water},${solid ? 1 : 0.9})`, 4);
    this.waves = [
      scene.add.image(0, C.waterY - 8, mapId + '-w0').setOrigin(0).setDepth(8),
      scene.add.image(-128, C.waterY + 4, mapId + '-w1').setOrigin(0).setDepth(9),
      scene.add.image(-64, C.waterY - 20, mapId + '-w2').setOrigin(0).setDepth(-3),
    ];
    this.time = 0;
  }

  texture(key, make) {
    if (!this.scene.textures.exists(key)) this.scene.textures.addCanvas(key, make());
  }

  addBlock(mapId, x, y, w, h, type) {
    const body = Phaser.Physics.Matter.Matter.Bodies.rectangle(x + w / 2, y + h / 2, w, h, { isStatic: true, label: 'terrain' });
    this.scene.matter.world.add(body);
    const key = type === 'wood' ? `wood-${w}x${h}` : `${mapId}-rock-${w}x${h}`;
    this.texture(key, () => MT.art.platform(w, h, type, this.map.ground,
      this.map.terrain || { masts: 'brick', ship: 'wood', palms: 'sand' }[this.map.decor] || 'stone'));
    const sprite = this.scene.add.image(x, y - 6, key).setOrigin(0).setDepth(1);
    this.blocks.push({ x, y, w, h, type, body, sprite });
  }

  /** Decorado bajo una plataforma elevada, hasta el agua. No tiene cuerpo físico. */
  addSupport(mapId, x, y, w, style) {
    const C = MT.CONFIG, h = C.waterY + 50 - y, width = style === 'posts' ? w : Math.round(w * 0.78);
    const key = `${mapId}-support-${style}-${width}x${h}`;
    this.texture(key, () => MT.art.support(width, h, style, this.map.ground));
    return this.scene.add.image(x + (w - width) / 2, y - 2, key).setOrigin(0).setDepth(0);
  }

  /** Adornos sobre la roca: no estorban ni chocan. */
  decorate(x, y, w, raised) {
    const sets = this.map.orn || {
      masts: ['bollard', 'rope', 'anchor', 'torch', 'balls', 'cannon'],
      palms: ['fern', 'bush', 'shell', 'rocks', 'fern', 'skull'],
      ship: ['cannon', 'balls', 'rope', 'torch', 'anchor'],
      crystals: ['crystal', 'mushroom', 'rocks', 'skull', 'mushroom'],
      volcano: ['rocks', 'embers', 'skull', 'torch', 'rocks'],
      tentacles: ['coral', 'skull', 'anchor', 'mushroom', 'coral'],
    }[this.map.decor];
    const step = raised ? 70 : 62;
    for (let px = x + 22, i = 0; px < x + w - 16; px += step, i++) {
      const seed = Math.abs(Math.sin(px * 12.9898 + y) * 43758.5453) % 1;
      if (seed < 0.22) continue;
      const kind = sets[Math.floor(seed * 97) % sets.length];
      this.texture('orn-' + kind, () => MT.art.ornament(kind));
      const px2 = px + Math.round(seed * 16);
      this.scene.add.image(px2, y + 2, 'orn-' + kind).setOrigin(0.5, 1).setDepth(1.4).setFlipX(seed > 0.6);
      if (kind === 'torch' || kind === 'brazier') this.torches.push({ x: px2, y: y - 19 });
    }
  }

  addProp(kind, x, y, w, h) {
    const body = Phaser.Physics.Matter.Matter.Bodies.rectangle(x, y, w, h, {
      label: kind, friction: 0.9, frictionStatic: 1.5, restitution: 0.05, density: 0.0015,
    });
    this.scene.matter.world.add(body);
    this.props.push({ kind, body, sprite: this.scene.add.image(x, y, kind).setDepth(2), lastX: x, lastY: y });
  }

  removeProp(prop) {
    const i = this.props.indexOf(prop);
    if (i < 0) return;
    this.props.splice(i, 1);
    this.scene.matter.world.remove(prop.body);
    prop.sprite.destroy();
  }

  /** Una caja reventada salta en astillas que caen y rebotan de verdad. */
  smash(prop, center) {
    const { x, y } = prop.body.position;
    this.removeProp(prop);
    this.scene.fx.debris(x, y);
    const M = Phaser.Physics.Matter.Matter;
    for (let i = 0; i < 8; i++) {
      if (this.shards.length >= 40) this.dropShard(this.shards[0]);
      const sx = x + ((i % 3) - 1) * 9, sy = y + (Math.floor(i / 3) - 1) * 9;
      const body = M.Bodies.rectangle(sx, sy, 8, 5, { label: 'shard', restitution: 0.4, friction: 0.5, density: 0.001 });
      body.collisionFilter.group = -1;
      this.scene.matter.world.add(body);
      const a = Math.atan2(sy - center.y, sx - center.x) + (Math.random() - 0.5);
      M.Body.setVelocity(body, { x: Math.cos(a) * (3 + Math.random() * 5), y: Math.sin(a) * 5 - 3 });
      M.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.6);
      this.shards.push({ body, sprite: this.scene.add.image(sx, sy, 'shard').setDepth(4), life: 100 + i * 6 });
    }
  }

  dropShard(s) {
    this.shards.splice(this.shards.indexOf(s), 1);
    this.scene.matter.world.remove(s.body);
    s.sprite.destroy();
  }

  /** Rompe las tablas alcanzadas por una explosión. */
  destroyAround(center, radius) {
    this.blocks = this.blocks.filter((b) => {
      if (b.type !== 'wood') return true;
      const dx = center.x - Math.max(b.x, Math.min(center.x, b.x + b.w));
      const dy = center.y - Math.max(b.y, Math.min(center.y, b.y + b.h));
      if (Math.hypot(dx, dy) > radius * 0.5) return true;
      this.scene.matter.world.remove(b.body);
      b.sprite.destroy();
      if (b.post) b.post.destroy();
      this.scene.fx.debris(b.x + b.w / 2, b.y + b.h / 2);
      return false;
    });
  }

  takeChest(chest) {
    this.chests.splice(this.chests.indexOf(chest), 1);
    chest.sprite.destroy();
  }

  /** Sincroniza sprites. Devuelve true si cajas y barriles están quietos. */
  step() {
    const C = MT.CONFIG;
    this.time++;
    this.waves[0].x = -((this.time * 0.4) % 128);
    this.waves[1].x = -128 + ((this.time * 0.7) % 128);
    this.waves[2].x = -64 - ((this.time * 0.25) % 64);
    this.waves.forEach((w, i) => { w.y = C.waterY + [-8, 4, -20][i] + Math.sin(this.time / 35 + i * 2) * 2; });
    this.scenery.step(this.scene.fx);
    if (this.time % 5 === 0) this.torches.forEach((t) => this.scene.fx.add({ x: t.x + (Math.random() - 0.5) * 5, y: t.y, vx: 0, vy: -0.7, size: 5, grow: -0.12, life: 22, color: Math.random() > 0.5 ? 0xff7b25 : 0xffd166, front: true }));

    let calm = true;
    this.props.slice().forEach((p) => {
      const { x, y } = p.body.position;
      if (y > C.waterY || x < -100 || x > C.width + 100) {
        this.scene.fx.splash(x);
        this.removeProp(p);
        return;
      }
      if (Math.hypot(x - p.lastX, y - p.lastY) > 0.3) calm = false;
      p.lastX = x; p.lastY = y;
      p.sprite.setPosition(x, y).setRotation(p.body.angle);
    });
    this.shards.slice().forEach((s) => {
      const { x, y } = s.body.position;
      if (--s.life <= 0 || y > C.waterY) { this.dropShard(s); return; }
      s.sprite.setPosition(x, y).setRotation(s.body.angle).setAlpha(Math.min(1, s.life / 30));
    });
    // los cofres se hunden si desaparece el suelo
    this.chests.slice().forEach((c) => {
      if (this.blocks.some((b) => c.x >= b.x && c.x <= b.x + b.w && Math.abs(b.y - c.y - 10) < 3)) return;
      c.y += 3; c.sprite.setPosition(c.x, c.y);
      const land = this.blocks.find((b) => c.x >= b.x && c.x <= b.x + b.w && c.y + 10 >= b.y && c.y + 10 < b.y + 6);
      if (land) { c.y = land.y - 10; c.sprite.setPosition(c.x, c.y); }
      if (c.y > C.waterY) this.takeChest(c);
    });
    return calm;
  }

  get solids() { return this.blocks.map((b) => b.body).concat(this.props.map((p) => p.body)); }

  get rects() {
    return this.blocks.concat(this.props.map((p) => ({
      x: p.body.position.x - 15, y: p.body.position.y - 15.5, w: 30, h: 31,
    })));
  }
};
