/* Menús piratas: portada, aventura, dos jugadores, ayuda, pausa y resultado. */
MT.Menu = {
  versus: { map: 'port', count: 5 },
  shipAt: 'dock',

  el(id) { return document.getElementById(id); },
  hide() { this.el('menu').classList.remove('visible'); },

  /** Pinta un panel. Devuelve el contenedor del cuerpo. */
  open(title, subtitle) {
    MT.Cine.hide();
    this.el('menu-title').textContent = title;
    this.el('menu-sub').textContent = subtitle || '';
    const body = this.el('menu-body');
    body.textContent = '';
    this.el('menu').classList.add('visible');
    this.el('menu').scrollTop = 0;
    return body;
  },

  button(parent, html, fn, cls) {
    const b = document.createElement('button');
    b.className = cls || 'plank';
    b.innerHTML = html;
    b.onclick = () => { b.blur(); MT.Audio.play('click'); fn(); };
    parent.appendChild(b);
    return b;
  },

  box(parent, cls) {
    const d = document.createElement('div');
    d.className = cls;
    parent.appendChild(d);
    return d;
  },

  boot() { if (!this.arted) { this.arted = true; MT.menuArt.apply(); } if (this.after) { const f = this.after; this.after = null; f(); } else this.main(); },

  start(setup) { if (setup.mode === 'campaign') this.shipAt = setup.map; this.hide(); MT.game.scene.getScene('battle').scene.restart({ setup }); },

  /** Vuelve al fondo de menú y muestra la pantalla indicada. */
  leave(next) {
    document.body.classList.remove('in-battle');
    this.after = next || null;
    MT.game.scene.getScene('battle').scene.restart({});
  },

  main() {
    const body = this.open('Pirate King', '¿Qué rumbo tomamos, capitán?');
    const cards = this.box(body, 'cards');
    this.button(cards, '<span class="big">🗺️</span><b>Aventura</b><small>Diez islas, diez bandas</small>', () => this.campaign(), 'card');
    this.button(cards, '<span class="big">⚔️</span><b>Dos jugadores</b><small>Mismo número de piratas, tú eliges el mapa</small>', () => this.versusScreen(), 'card');
    this.button(cards, '<span class="big">📜</span><b>Cómo se juega</b><small>Saltos, armas y cofres</small>', () => this.help(), 'card');
    this.button(cards, '<span class="big">⚙️</span><b>Ajustes</b><small>Sonido, música y calidad</small>', () => this.settings(), 'card');
  },

  /** Ajustes: sonido, música, calidad gráfica y tutorial. */
  settings() {
    const body = this.open('Ajustes', 'A tu gusto, capitán');
    const S = MT.Settings.data;
    const row = (label, key, opts) => {
      const r = this.box(body, 'row setting');
      this.box(r, 'label').textContent = label;
      const chips = this.box(r, 'chips');
      opts.forEach(([val, text]) => {
        const c = document.createElement('button');
        c.className = 'chip' + (S[key] === val ? ' on' : '');
        c.textContent = text;
        c.onclick = () => { S[key] = val; MT.Settings.save(); MT.Audio.unlock(); MT.Audio.play('click'); this.settings(); };
        chips.appendChild(c);
      });
    };
    row('Sonido', 'sound', [[true, 'Activado'], [false, 'Silencio']]);
    row('Música', 'music', [[true, 'Sí'], [false, 'No']]);
    row('Calidad gráfica', 'quality', [['alta', 'Alta'], ['baja', 'Baja (más fluido)']]);
    const again = this.box(body, 'row');
    this.button(again, S.tuto ? 'Repetir los consejos en la próxima partida' : 'Los consejos saldrán en la próxima partida', () => { S.tuto = false; MT.Settings.save(); this.settings(); }, 'plank minor').disabled = !S.tuto;
    this.button(body, 'Volver', () => this.main());
  },

  /** Mapa del mundo con un barquito. nodes: [{id, label, locked, done}] */
  worldMap(parent, nodes, shipAt, arena, onPick) {
    const world = this.box(parent, 'world');
    const art = MT.menuArt.worldMap(320, 180, arena);
    art.className = 'mapart';
    world.appendChild(art);
    const ship = this.box(world, 'ship');
    ship.appendChild(MT.menuArt.ship());
    const place = (id) => { ship.style.left = MT.WORLD[id].x + '%'; ship.style.top = MT.WORLD[id].y + '%'; };
    let at = shipAt || 'dock';
    place(at);
    const els = {};
    nodes.forEach((n) => {
      const b = document.createElement('button');
      b.className = 'node' + (MT.WORLD[n.id].x > 84 ? ' edge' : '') + (n.locked ? ' locked' : '') + (n.done ? ' done' : '');
      b.style.left = MT.WORLD[n.id].x + '%'; b.style.top = MT.WORLD[n.id].y + '%';
      b.innerHTML = `<span class="pin">${n.locked ? '🔒' : n.done ? '✔' : '☠'}</span><span class="tag">${n.label}</span>`;
      b.disabled = !!n.locked;
      b.onclick = () => { b.blur(); if (!world.busy) onPick(n.id); };
      world.appendChild(b);
      els[n.id] = b;
    });
    world.select = (id) => Object.entries(els).forEach(([k, e]) => e.classList.toggle('on', k === id));
    /** Mueve el barco (la transición CSS lo hace navegar) y avisa al llegar. */
    world.sail = (id, done) => {
      world.busy = true;
      const dx = MT.WORLD[id].x - MT.WORLD[at].x;
      ship.classList.toggle('left', dx < 0);
      ship.classList.add('sailing');
      place(id); at = id;
      setTimeout(() => { world.busy = false; ship.classList.remove('sailing'); if (done) done(); }, 1900);
    };
    return world;
  },

  /** auto: nivel al que el barco navega solo (tras ganar). */
  campaign(auto) {
    const body = this.open('Aventura', auto != null ? '¡Rumbo a la siguiente isla!' : 'Elige destino: cada victoria abre la siguiente isla');
    const un = MT.Save.unlocked;
    const nodes = MT.LEVELS.map((L, i) => ({ id: L.map, label: L.special ? `★ ${MT.MAPS[L.map].name}` : `${i + 1}. ${MT.MAPS[L.map].name}`, locked: i > un, done: i < un }))
      .filter((n, i) => !MT.LEVELS[i].special || un >= MT.LEVELS.length - 1);
    const go = (i) => { world.sail(MT.LEVELS[i].map, () => this.briefing(i)); };
    const world = this.worldMap(body, nodes, this.shipAt || 'dock', un >= MT.LEVELS.length - 1, (id) => go(MT.LEVELS.findIndex((L) => L.map === id)));
    if (auto != null) setTimeout(() => go(auto), 450);
    const row = this.box(body, 'row');
    this.button(row, 'Volver', () => this.main(), 'plank minor');
    this.button(row, 'Borrar progreso', () => this.confirmReset(), 'plank minor danger').disabled = un === 0;
  },

  /** Pide confirmación antes de volver a empezar de cero. */
  confirmReset() {
    const body = this.open('¿Borrar el progreso?', 'Perderás las islas desbloqueadas y empezarás la aventura de cero.');
    const row = this.box(body, 'row');
    this.button(row, 'Sí, empezar de cero', () => { MT.Save.reset(); this.shipAt = 'dock'; this.campaign(); }, 'plank danger');
    this.button(row, 'No, volver', () => this.campaign(), 'plank minor');
  },

  /** Retratos: un capitán (más grande) y n−1 tripulantes. */
  portraits(parent, n, skins, team) {
    const row = this.box(parent, 'portraits');
    for (let i = 0; i < n; i++) {
      const fig = this.box(row, 'portrait' + (i === 0 ? ' cap' : ''));
      fig.appendChild(MT.art.pirate(i === 0 ? 'captain' : 'crew', i === 0 ? skins[0] : skins[1], MT.TEAM_COLORS[team]));
    }
  },

  briefing(i) {
    const L = MT.LEVELS[i], n = i + 1, special = L.special === 'captains';
    const body = this.open(L.name, L.story);
    this.box(body, 'label').textContent = special ? 'Tu capitán · 1 pirata' : `Tu tripulación · ${n} piratas`;
    this.portraits(body, special ? 1 : n, ['crew', 'crew'], 0);
    this.box(body, 'label').textContent = special ? 'Los diez capitanes' : `Enemigos · ${n} piratas`;
    if (special) {
      const row = this.box(body, 'portraits');
      MT.LEVELS.slice(0, 10).forEach((l) => { const fig = this.box(row, 'portrait cap'); fig.appendChild(MT.art.pirate('captain', l.enemy.skins[0], MT.TEAM_COLORS[1])); });
    } else this.portraits(body, n, L.enemy.skins, 1);
    this.box(body, 'label').textContent = special ? 'Tus armas: una de cada y erizos infinitos' : 'Armas iniciales (en gris, solo en cofres)';
    const arms = this.box(body, 'arms');
    const stock = special ? { urchin: Infinity } : L.weapons;
    Object.entries(stock).forEach(([id, c]) => {
      const item = this.box(arms, 'arm' + (c === 0 ? ' gray' : ''));
      item.appendChild(MT.art.weapon(id));
      this.box(item, 'caption').textContent = `${MT.weapons.get(id).name} ${c === Infinity ? '∞' : c === 0 ? '' : '×' + c}`;
    });
    const row = this.box(body, 'row');
    this.button(row, '¡Al abordaje!', () => this.start(MT.setup.campaign(i)));
    this.button(row, 'Volver', () => this.campaign(), 'plank minor');
  },

  versusScreen() {
    const v = this.versus;
    const body = this.open('Dos jugadores', 'Elige el destino en el mapa y cuántos piratas lleva cada bando');
    const nodes = MT.WORLD_ORDER.map((id) => ({ id, label: MT.MAPS[id].name }));
    const world = this.worldMap(body, nodes, v.map, false, (id) => { v.map = id; world.select(id); world.sail(id); });
    world.select(v.map);
    const crews = this.box(body, 'crewbox');
    const preview = this.box(crews, 'preview');
    const count = this.box(crews, 'row');
    const draw = () => {
      preview.textContent = '';
      [0, 1].forEach((side) => {
        const col = this.box(preview, 'side side-' + side);
        this.box(col, 'label').textContent = side === 0 ? 'Marea Roja' : 'Lobos de Sal';
        this.portraits(col, v.count, ['crew', 'crew'], side);
      });
      num.textContent = `${v.count} ${v.count === 1 ? 'pirata' : 'piratas'} por bando`;
      minus.disabled = v.count <= 1; plus.disabled = v.count >= 10;
    };
    const minus = this.button(count, '−', () => { v.count--; draw(); }, 'chip big');
    const num = this.box(count, 'num');
    const plus = this.button(count, '+', () => { v.count++; draw(); }, 'chip big');
    draw();
    this.box(body, 'caption').textContent = 'En cada bando: un capitán y el resto, tripulación.';
    const row = this.box(body, 'row');
    this.button(row, '¡Al abordaje!', () => this.start(MT.setup.versus(v.map, v.count)));
    this.button(row, 'Volver', () => this.main(), 'plank minor');
  },

  help() {
    const body = this.open('Cómo se juega', 'Elimina a la tripulación rival. El mar no perdona.');
    const ul = document.createElement('ul');
    ul.innerHTML = [
      '<b>Tu turno:</b> haz clic en uno de tus piratas y elige en el menú que se abre. No hay reloj.',
      '<b>Moverse:</b> elige «Saltar», arrastra y suelta. Solo un salto por turno, pero sin límite de saltos en la partida.',
      '<b>Atacar:</b> elige un arma, arrastra y suelta. Un ataque por turno. El capitán es grande y casi no se mueve.',
      '<b>Cancelar:</b> suelta sobre tu pirata, haz clic derecho, pulsa Esc o el botón «Cancelar».',
      '<b>Cofres:</b> salta encima de uno para conseguir un arma nueva o más munición. El yunque, el rayo y las armas únicas de cada nivel solo salen de cofres.',
      '<b>Menú de armas:</b> en color las que tienes (con su cantidad) y en gris las que aún no has encontrado.',
      '<b>Globo de pólvora:</b> arrastra para lanzarlo (más arrastre, más altura); después cae despacio y lo diriges con A / D. Espacio suelta el barril.',
      '<b>Final secreto:</b> supera los diez niveles y se abrirá el Duelo de capitanes.',
      '<b>Cámara:</b> rueda para el zoom y arrastra el fondo para mirar. V muestra todo. P pausa.',
    ].map((t) => `<li>${t}</li>`).join('');
    body.appendChild(ul);
    this.box(body, 'label').textContent = 'Las armas';
    const list = this.box(body, 'weaponlist');
    MT.weapons.ids().filter((id) => MT.weapons.get(id).loot !== undefined).forEach((id) => {
      const d = MT.weapons.get(id), row = this.box(list, 'wl');
      row.appendChild(MT.art.weapon(id));
      const txt = this.box(row, 'wt');
      const lvl = d.unique ? MT.LEVELS.find((L) => L.weapons && id in L.weapons) : null;
      const chest = id === 'anvil' || id === 'bolt' || d.unique;
      const stats = [d.damage ? `daño ${d.damage}${d.count > 1 ? ' ×' + d.count : ''}` : '', d.heal ? `cura ${d.heal}` : '', d.absorb ? `absorbe ${d.absorb}` : '', d.radius ? `radio ${d.radius}` : ''].filter(Boolean).join(' · ');
      txt.innerHTML = `<b>${d.name}</b>${chest ? ` <em>${lvl ? 'solo en cofres de «' + lvl.name + '»' : 'solo en cofres'}</em>` : ''}<span>${d.help}</span><small>${stats}</small>`;
    });
    this.button(body, 'Volver', () => this.main());
  },

  pause(scene) {
    const body = this.open('Pausa', 'La tripulación espera órdenes');
    const row = this.box(body, 'row');
    this.button(row, 'Continuar', () => scene.resume());
    this.button(row, 'Reiniciar', () => this.start(this.fresh(scene.config)), 'plank minor');
    this.button(row, 'Menú principal', () => this.leave(), 'plank minor');
  },

  fresh(cfg) {
    return cfg.mode === 'campaign' ? MT.setup.campaign(cfg.level)
      : MT.setup.versus(cfg.map, cfg.count);
  },

  result(scene, winner) {
    const cfg = scene.config, campaign = cfg.mode === 'campaign';
    const title = winner === 'draw' ? '¡Empate!' : campaign ? (winner === 0 ? '¡Victoria!' : 'Derrota') : `¡Gana ${cfg.names[winner]}!`;
    const last = campaign && cfg.level === MT.LEVELS.length - 1;
    const body = this.open(title, campaign && winner === 0 && last ? 'Eres el rey de los siete mares y vencedor de los diez capitanes.'
      : `El combate ha durado ${scene.turns.turn} turnos.`);
    const row = this.box(body, 'row');
    if (campaign && winner === 0 && !last) this.button(row, 'Siguiente isla', () => this.leave(() => { this.shipAt = cfg.map; this.campaign(cfg.level + 1); }));
    this.button(row, campaign && winner !== 0 ? 'Reintentar' : 'Revancha', () => this.start(this.fresh(cfg)));
    this.button(row, 'Menú principal', () => this.leave(), 'plank minor');
  },
};
