/* Marcador mínimo: vida de cada bando, turno, viento, minimapa, aviso y fin de turno. */
MT.Hud = {
  el(id) { return document.getElementById(id); },

  show(scene) {
    this.text = {};
    document.body.classList.add('in-battle');
    scene.config.names.forEach((n, i) => { this.el('name-' + i).textContent = n; });
    this.el('map-name').textContent = scene.config.mode === 'campaign'
      ? `Nivel ${scene.config.level + 1} · ${scene.level.map.name}` : scene.level.map.name;
    const wire = (id, fn) => { const b = this.el(id); b.onclick = () => { b.blur(); fn(); }; };
    wire('btn-end', () => scene.endTurn());
    wire('btn-cancel', () => scene.cancel());
    wire('btn-drop', () => scene.dropBalloon());
    wire('btn-follow', () => scene.recenter());
    wire('btn-sound', () => { MT.Audio.toggleSound(); this.sound(); });
    this.sound();
    // ambiente: viñeta y tinte con el color del horizonte de cada mapa
    const hex = scene.level.map.sky[2], n = parseInt(hex.slice(1), 16);
    this.el('ambient').style.setProperty('--tint', `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},0.14)`);
    this.el('banner').className = '';
    this.update(scene);
  },

  banner(text, color) {
    const b = this.el('banner');
    b.textContent = text;
    b.style.color = color;
    b.className = '';
    void b.offsetWidth;
    b.className = 'show';
  },

  sound() { this.el('btn-sound').textContent = MT.Settings.data.sound ? '🔊' : '🔇'; },

  writeHtml(id, html) {
    if (this.text[id] === html) return;
    this.text[id] = html;
    this.el(id).innerHTML = html;
  },

  /** Quién juega: en la aventura «Tu turno» o «Enemigo»; y cuenta atrás de la muerte súbita. */
  turnText(scene) {
    const t = scene.turns, C = MT.CONFIG;
    if (t.state === 'over') return 'Fin del combate';
    const who = scene.config.mode === 'campaign' ? (scene.cpuTurn ? 'Enemigo' : 'Tu turno') : scene.config.names[t.team];
    const left = C.suddenTurn - t.turn;
    const tail = left <= 0 ? ' · ¡Muerte súbita!' : left <= 8 ? ` · Muerte súbita en ${left}` : '';
    return `${who} · turno ${t.turn}${tail}`;
  },

  /** Evita tocar el DOM si el texto no cambia. */
  write(id, value) {
    if (this.text[id] === value) return;
    this.text[id] = value;
    this.el(id).textContent = value;
  },

  prompt(scene) {
    if (scene.piloting) return 'Dirige el globo con A / D o ← → · Espacio suelta el barril';
    if (!scene.canControl) return scene.turns.state === 'aiming' && scene.cpuTurn ? 'La máquina está pensando…' : '';
    const mode = scene.mode;
    if (!mode) return MT.ActionMenu.isOpen ? '' : 'Haz clic en un pirata';
    if (mode === 'jump') return 'Arrastra y suelta para saltar';
    const def = MT.weapons.get(mode);
    if (def.aim === 'target') return `${def.name}: haz clic en el objetivo`;
    if (def.aim === 'self') return `${def.name}: haz clic en tu pirata`;
    return `${def.name}: arrastra y suelta`;
  },

  update(scene) {
    const turns = scene.turns;
    turns.teams.forEach((team, i) => {
      const hp = team.reduce((s, p) => s + p.hp, 0), max = team.reduce((s, p) => s + p.maxHp, 0);
      this.el('hp-' + i).style.width = (100 * hp) / max + '%';
    });
    this.write('turn-label', this.turnText(scene));
    this.el('turn-label').style.color = MT.TEAM_COLORS[turns.team];
    const wind = scene.level.wind;
    const force = Math.min(4, Math.ceil(Math.abs(wind) * 1000 / 3));
    this.writeHtml('wind', wind ? `<span class="wlabel">Viento</span><span class="arrows ${wind > 0 ? 'r' : 'l'} f${force}">${'❯'.repeat(force)}</span><span class="wnum">${Math.round(Math.abs(wind) * 1000)}</span>` : '<span class="wlabel">Sin viento</span>');
    const text = this.prompt(scene);
    this.write('prompt', text);
    this.el('prompt').hidden = !text;
    this.el('btn-cancel').hidden = !(scene.canControl && scene.mode);
    this.el('btn-end').hidden = !scene.canControl;
    this.el('btn-drop').hidden = !scene.piloting;
    this.el('btn-follow').hidden = !scene.manualCam;
    this.minimap(scene);
  },

  minimap(scene) {
    const c = this.el('minimap'), g = c.getContext('2d'), C = MT.CONFIG, k = c.width / C.width, map = scene.level.map;
    // cielo del mapa en degradado
    if (g.createLinearGradient) {
      const sky = g.createLinearGradient(0, 0, 0, c.height);
      sky.addColorStop(0, map.sky[0]); sky.addColorStop(0.6, map.sky[1]); sky.addColorStop(1, map.sky[2]);
      g.fillStyle = sky;
    } else g.fillStyle = map.sky[1];
    g.fillRect(0, 0, c.width, c.height);
    const ground = map.ground;
    scene.level.blocks.forEach((b) => {
      const x = Math.round(b.x * k), y = Math.round(b.y * k), w = Math.max(2, Math.round(b.w * k)), h = Math.max(2, Math.round(b.h * k));
      g.fillStyle = b.type === 'wood' ? '#8a5a2e' : ground[1];
      g.fillRect(x, y, w, h);
      g.fillStyle = b.type === 'wood' ? '#c28a4c' : ground[2];
      g.fillRect(x, y, w, 2);
    });
    scene.level.chests.forEach((ch) => { g.fillStyle = '#000'; g.fillRect(ch.x * k - 3, ch.y * k - 3, 6, 5); g.fillStyle = '#ffd60a'; g.fillRect(ch.x * k - 2, ch.y * k - 2, 4, 3); });
    scene.pirates.forEach((p) => {
      if (!p.alive) return;
      const r = p.scale > 1 ? 4 : 3;
      g.fillStyle = '#fff'; g.fillRect(p.x * k - r - 1, p.y * k - r - 1, r * 2 + 2, r * 2 + 2);
      g.fillStyle = MT.TEAM_COLORS[p.team]; g.fillRect(p.x * k - r, p.y * k - r, r * 2, r * 2);
    });
    g.fillStyle = 'rgba(' + map.water + ',0.78)';
    g.fillRect(0, C.waterY * k, c.width, c.height);
    g.fillStyle = 'rgba(255,255,255,0.45)';
    for (let x = 0; x < c.width; x += 8) g.fillRect(x + ((x / 8) % 2) * 3, C.waterY * k, 4, 1);
    const cam = scene.cameras.main, w = C.viewW / cam.zoom, h = C.viewH / cam.zoom;
    const rx = (scene.focus.x - w / 2) * k, ry = (scene.focus.y - h / 2) * k;
    g.strokeStyle = '#000'; g.lineWidth = 3; g.strokeRect(rx, ry, w * k, h * k);
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(rx, ry, w * k, h * k);
  },
};
