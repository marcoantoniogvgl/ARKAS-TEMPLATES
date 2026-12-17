/* Mini menú que se abre al hacer clic en un pirata: salto y armas, junto a él. */
MT.ActionMenu = {
  el() { return document.getElementById('action-menu'); },

  open(scene) {
    const box = this.el(), p = scene.current, inv = scene.inventory[scene.turns.team];
    box.textContent = '';
    const tip = document.createElement('span');
    tip.className = 'tip';
    tip.textContent = 'Elige tu arma';
    const add = (id, name, count, help, disabled, gray) => {
      const b = document.createElement('button');
      b.className = 'slot' + (gray ? ' gray' : '');
      b.title = help;
      b.setAttribute('aria-label', name);
      b.onmouseenter = b.onfocus = () => { tip.textContent = name; };
      b.disabled = disabled;
      b.dataset.mode = id;
      b.appendChild(MT.art.weapon(id));
      const qty = document.createElement('span');
      qty.className = 'qty';
      qty.textContent = count;
      b.appendChild(qty);
      b.onclick = () => { b.blur(); scene.choose(id); };
      box.appendChild(b);
    };
    add('jump', 'Saltar', '∞', 'Arrastra y suelta para saltar', !p.canJump());
    // todas las armas de este combate: en color las que tienes, en gris las que no
    MT.weapons.ids().filter((id) => id in inv.stock).forEach((id) => {
      const d = MT.weapons.get(id), have = inv.has(id);
      add(id, d.name, have ? (inv.count(id) === Infinity ? '∞' : inv.count(id)) : 0, have ? d.help : 'No la tienes: búscala en los cofres', !have || !p.anchored, !have);
    });
    const close = document.createElement('button');
    close.className = 'close';
    close.textContent = '✕';
    close.title = 'Cerrar';
    close.onclick = () => this.close();
    box.appendChild(close);
    box.appendChild(tip);
    this.isOpen = true;
    this.wasAnchored = p.anchored;
    box.classList.add('visible');
    this.follow(scene);
  },

  close() {
    this.isOpen = false;
    const box = this.el();
    if (box) box.classList.remove('visible');
  },

  /** Mantiene el menú pegado al pirata y dentro de la pantalla. */
  follow(scene) {
    if (!this.isOpen) return;
    if (!scene.canControl) { this.close(); return; }
    const p = scene.current, box = this.el(), canvas = document.querySelector('#game canvas');
    if (!canvas) return;
    if (this.wasAnchored !== p.anchored) { this.open(scene); return; }
    const C = MT.CONFIG, r = canvas.getBoundingClientRect(), stage = box.parentElement.getBoundingClientRect();
    const k = Math.min(r.width / C.viewW, r.height / C.viewH), zoom = scene.cameras.main.zoom;
    const screen = (q) => ({
      x: r.left - stage.left + (r.width - C.viewW * k) / 2 + ((q.x - scene.focus.x) * zoom + C.viewW / 2) * k,
      y: r.top - stage.top + (r.height - C.viewH * k) / 2 + ((q.y - scene.focus.y) * zoom + C.viewH / 2) * k,
    });
    const { x, y } = screen(p);
    const w = box.offsetWidth, h = box.offsetHeight, gap = 34 * zoom * k;
    // arriba, a un lado, al otro o debajo: el sitio que tape a menos piratas tuyos
    const mates = scene.teams[scene.turns.team].filter((q) => q.alive).map(screen);
    const clampX = (v) => Math.max(6, Math.min(stage.width - w - 18, v));
    const clampY = (v) => Math.max(18, Math.min(stage.height - h - 6, v));
    let best = null;
    [[x - w / 2, y - gap - h], [x + gap, y - h / 2], [x - gap - w, y - h / 2], [x - w / 2, y + gap * 0.7]].forEach(([l, tp]) => {
      const cl = clampX(l), ct = clampY(tp);
      const covered = mates.filter((q) => q.x > cl - 20 && q.x < cl + w + 20 && q.y > ct - 20 && q.y < ct + h + 20).length;
      const score = covered * 10000 + Math.abs(cl - l) + Math.abs(ct - tp);
      if (!best || score < best.score) best = { score, left: cl, top: ct };
    });
    const { left, top } = best;
    box.style.left = left + 'px';
    box.style.top = top + 'px';
  },
};
