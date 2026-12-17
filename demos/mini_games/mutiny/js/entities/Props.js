/* Elementos animados que no usan el motor de físicas: banderas y cofres abriéndose. */

/* Bandera de un caído: cae hasta el suelo, se clava y ondea. */
MT.DeathFlag = class {
  constructor(scene, x, y, team) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.vy = -4;
    this.age = 0;
    this.keys = [0, 1, 2].map((f) => {
      const key = `flag-${team}-${f}`;
      if (!scene.textures.exists(key)) scene.textures.addCanvas(key, MT.art.flag(MT.TEAM_COLORS[team], f));
      return key;
    });
    this.sprite = scene.add.image(x, y, this.keys[0]).setOrigin(0.15, 1).setDepth(2.5);
  }

  step() {
    this.age++;
    const rects = this.scene.level.rects;
    const floor = rects.find((b) => this.x >= b.x && this.x <= b.x + b.w && this.y >= b.y - 1 && this.y <= b.y + 14);
    if (floor && this.vy >= 0) { this.y = floor.y; this.vy = 0; }
    else { this.vy = Math.min(9, this.vy + MT.CONFIG.gravity); this.y += this.vy; }
    if (this.y > MT.CONFIG.waterY + 20) { this.scene.fx.splash(this.x); this.sprite.destroy(); return false; }
    this.sprite.setTexture(this.keys[Math.floor(this.age / 9) % 3]).setPosition(this.x, this.y + 2);
    return true;
  }
};

/* Cofre que se abre y saca lo que lleva dentro (sin mensajes). */
MT.ChestOpening = class {
  constructor(scene, x, y, mapId, loot) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.age = 0;
    this.loot = loot;
    this.keys = [0, 1, 2].map((f) => {
      const key = `chest-${mapId}-open${f}`;
      if (!scene.textures.exists(key)) scene.textures.addCanvas(key, MT.art.openChest(scene.level.map.ground, f));
      return key;
    });
    const icon = 'w-' + loot.id;
    if (!scene.textures.exists(icon)) scene.textures.addCanvas(icon, MT.art.weapon(loot.id));
    this.sprite = scene.add.image(x, y + 10, this.keys[0]).setOrigin(0.5, 1).setDepth(2.2);
    this.glow = scene.add.graphics().setDepth(2.1);
    this.items = Array.from({ length: loot.amount }, () => scene.add.image(x, y, icon).setDepth(11).setAlpha(0));
  }

  step() {
    const t = ++this.age, { x, y } = this;
    this.sprite.setTexture(this.keys[t < 12 ? 0 : t < 24 ? 1 : 2]);
    if (t === 24) this.scene.fx.treasure(x, y - 6);
    this.glow.clear();
    if (t > 20 && t < 160) {
      const a = Math.min(0.4, (t - 20) / 40) * Math.min(1, (160 - t) / 30);
      for (let i = -3; i <= 3; i++) {
        const ang = -Math.PI / 2 + i * 0.32 + Math.sin(t / 25) * 0.1;
        this.glow.fillStyle(0xfff3b0, a).fillTriangle(x, y - 4, x + Math.cos(ang - 0.08) * 78, y - 4 + Math.sin(ang - 0.08) * 78,
          x + Math.cos(ang + 0.08) * 78, y - 4 + Math.sin(ang + 0.08) * 78);
      }
    }
    const n = this.items.length;
    this.items.forEach((img, i) => {
      const k = Math.max(0, Math.min(1, (t - 26 - i * 8) / 30));
      if (!k) return;
      const rise = 1 - (1 - k) ** 3;
      const px = x + (i - (n - 1) / 2) * 27 * rise;
      const py = y - 8 - 50 * rise - Math.sin(k * Math.PI) * 14 + (k === 1 ? Math.sin(t / 9 + i) * 2 : 0);
      img.setPosition(px, py).setScale(0.4 + 0.75 * rise).setAlpha(t > 150 ? Math.max(0, (180 - t) / 30) : 1);
      if (this.loot.isNew && t % 12 === i * 3) this.scene.fx.add({ x: px + (Math.random() - 0.5) * 26, y: py + (Math.random() - 0.5) * 26, size: 3, life: 16, color: 0xffffff, front: true });
    });
    if (t > 150) this.sprite.setAlpha(Math.max(0, (180 - t) / 30)); // el cofre se desvanece y desaparece
    if (t < 180) return true;
    this.items.forEach((img) => img.destroy());
    this.glow.destroy();
    this.sprite.destroy();
    return false;
  }
};
