/* Construye la configuración de un combate (sin Phaser).
   Cada bando: un capitán y el resto, tripulación idéntica. */
MT.setup = {
  /** Puntos de salida (x, superficie) para n piratas de un bando. El primero es el del capitán. */
  spawnPoints(mapId, side, n) {
    const map = MT.MAPS[mapId], mid = MT.CONFIG.width / 2;
    const items = [].concat(map.crates, map.barrels, map.chests);
    const rects = map.platforms.map(([x, y, w, h, t]) => ({ x, y, w, h, t }));
    const chosen = [map.spawns[side][0].slice()];
    const ok = (x, y) => chosen.every((c) => Math.hypot(c[0] - x, (c[1] - y) * 0.5) >= 46) &&
      items.every((c) => Math.hypot(c[0] - x, c[1] - y) >= 30) &&
      !rects.some((r) => x + 16 > r.x && x - 16 < r.x + r.w && ((r.y < y - 4 && r.y + r.h > y - 70) || (y > r.y + 2 && y < r.y + r.h)));
    const tops = rects.filter((r) => r.w >= 70 && (side === 0 ? r.x < mid - 80 : r.x + r.w > mid + 80))
      .sort((a, b) => (a.t === 'wood') - (b.t === 'wood') || (side === 0 ? a.x - b.x : b.x + b.w - (a.x + a.w)));
    const lists = tops.map((r) => {
      const xs = [];
      for (let x = r.x + 22; x <= r.x + r.w - 22; x += 9) if (side === 0 ? x < mid - 60 : x > mid + 60) xs.push(x);
      if (side === 1) xs.reverse();
      return { y: r.y, xs };
    });
    for (let round = 0; chosen.length < n && round < 40; round++) {
      for (const l of lists) {
        const i = l.xs.findIndex((x) => ok(x, l.y));
        if (i >= 0 && chosen.length < n) chosen.push([l.xs[i], l.y]);
      }
    }
    return chosen;
  },

  /** Un capitán y n−1 tripulantes. */
  roster(mapId, side, n, skins, extra) {
    const pts = this.spawnPoints(mapId, side, n);
    return pts.slice(0, n).map((p, i) => Object.assign(
      { cls: i === 0 ? 'captain' : 'crew', name: `p${side}-${i}`, skin: i === 0 ? skins[0] : skins[1], x: p[0], y: p[1] },
      i === 0 ? extra : null));
  },

  /** Nivel i: cada nivel ambos bandos tienen un pirata más (1 … 10). */
  /** Duelo final: un capitán contra los diez capitanes de la aventura. */
  captains(index) {
    const L = MT.LEVELS[index], pts = this.spawnPoints(L.map, 1, 10), foes = MT.LEVELS.slice(0, 10);
    const mine = {};
    MT.weapons.ids().forEach((id) => { mine[id] = 1; });
    mine.urchin = Infinity; mine.sable = Infinity;
    return {
      mode: 'campaign', level: index, map: L.map, skill: L.skill, cpu: [false, true],
      names: ['Tu capitán', 'Los diez capitanes'],
      weapons: [mine, Object.fromEntries(L.captainWeapons.map((id) => [id, 5]))],
      teams: [this.roster(L.map, 0, 1, ['crew', 'crew']),
        pts.slice(0, 10).map((p, i) => Object.assign({ cls: 'captain', name: `p1-${i}`, skin: foes[i].enemy.skins[0], x: p[0], y: p[1], only: L.captainWeapons[i] }, foes[i].enemy.captain))],
    };
  },

  campaign(index) {
    if (MT.LEVELS[index].special === 'captains') return this.captains(index);
    const L = MT.LEVELS[index], n = index + 1;
    return {
      mode: 'campaign', level: index, map: L.map, skill: L.skill, cpu: [false, true],
      names: ['Tu tripulación', 'La máquina'],
      weapons: [L.weapons, L.weapons],
      teams: [this.roster(L.map, 0, n, L.ally || ['crew', 'crew']),
        this.roster(L.map, 1, n, L.enemy.skins, L.enemy.captain)],
    };
  },

  /** n piratas por bando (1–10). */
  versus(mapId, n) {
    return {
      mode: 'versus', map: mapId, count: n, skill: 1, cpu: [false, false],
      names: ['Marea Roja', 'Lobos de Sal'],
      weapons: [MT.VERSUS_WEAPONS, MT.VERSUS_WEAPONS],
      teams: [0, 1].map((side) => this.roster(mapId, side, n, ['crew', 'crew'])),
    };
  },
};
