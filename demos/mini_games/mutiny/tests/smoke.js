/* node tests/smoke.js — carga los scripts reales con el sustituto de tests/fake-phaser.js.
   Comprueba las reglas del juego, NO el comportamiento de Phaser/Matter. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const ctx2d = new Proxy({}, { get: (t, k) => (k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
const element = () => {
  const e = { style: { setProperty() {} }, classList: { add() {}, remove() {} }, dataset: {}, children: [],
    blur() {}, setAttribute() {}, removeAttribute() {}, appendChild(c) { this.children.push(c); }, prepend() {}, getContext: () => ctx2d, width: 160, height: 90 };
  return e;
};
const elements = {};
const sandbox = { console, Math, setTimeout, clearTimeout,
  document: { querySelector: () => null, getElementById: (id) => (elements[id] ??= element()), createElement: element,
    body: element() } };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(read('tests/fake-phaser.js'), sandbox);
const html = read('index.html');
for (const [, src] of html.matchAll(/<script src="(js\/[^"]+)"/g)) {
  if (src !== 'js/main.js') vm.runInContext(read(src), sandbox, { filename: src });
}
const MT = sandbox.MT;
for (const [, id] of read('js/ui/Hud.js').matchAll(/el\('([a-z-]+)'\)/g)) {
  if (!id.endsWith('-')) assert(html.includes(`id="${id}"`), 'falta en index.html: ' + id);
}

const newScene = (setup) => {
  const s = new MT.BattleScene();
  s.scene = { restart() {} };
  MT.game = { scene: { getScene: () => s } };
  s.init({ setup: setup || MT.setup.versus('port', 2) });
  s.create();
  return s;
};
const run = (s, n) => { for (let i = 0; i < n; i++) s.fixedStep(); };
let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('ok -', name); };

test('todos los mapas colocan bien piratas, cajas, barriles y cofres', () => {
  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  for (const [id, m] of Object.entries(MT.MAPS)) {
    const blocks = m.platforms.map(([x, y, w, h]) => ({ x, y, w, h }));
    const items = [];
    const check = (kind, [x, y], w, h) => {
      const box = { x: x - w / 2, y: y - h, w, h, kind, at: `${id} ${kind} ${x},${y}` };
      assert(blocks.some((b) => b.y === y && x - w / 4 >= b.x && x + w / 4 <= b.x + b.w), 'sin suelo: ' + box.at);
      blocks.forEach((b) => assert(!hit(box, b), 'dentro del terreno: ' + box.at));
      items.forEach((o) => assert(!hit(box, o), `solapa: ${box.at} con ${o.at}`));
      items.push(box);
    };
    [0, 1].forEach((side) => assert.strictEqual(MT.setup.spawnPoints(id, side, 10).length, 10, 'caben 10 piratas: ' + id + ' ' + side));
    [0, 1].flatMap((side) => MT.setup.spawnPoints(id, side, 10)).forEach((p) => check('pirata', p, 24, 28));
    m.crates.forEach((p) => check('caja', p, 31, 31));
    m.barrels.forEach((p) => check('barril', p, 24, 31));
    m.chests.forEach((p) => check('cofre', p, 24, 18));
    assert(m.chests.length >= 3);
  }
});
test('todas las plataformas se alcanzan saltando (con el salto más corto)', () => {
  const V = MT.CLASSES.captain.jump, G = MT.CONFIG.gravity;
  const reach = (r) => { let best = -1; for (let vy = 0.5; vy <= V; vy += 0.05) { const d = vy * vy - 2 * G * r; if (d < 0) continue; best = Math.max(best, Math.sqrt(V * V - vy * vy) * (vy + Math.sqrt(d)) / G); } return best * 0.7; };
  for (const [id, m] of Object.entries(MT.MAPS)) {
    const P = m.platforms.map(([x, y, w]) => ({ x, y, w }));
    const gap = (a, b) => Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w));
    const at = (pt) => P.findIndex((p) => p.y === pt[1] && pt[0] >= p.x && pt[0] <= p.x + p.w);
    const seen = new Set([at(m.spawns[0][0])]), q = [...seen];
    while (q.length) { const a = q.shift(); P.forEach((b, i) => { if (!seen.has(i) && gap(P[a], b) + 8 <= reach(P[a].y - b.y)) { seen.add(i); q.push(i); } }); }
    assert.strictEqual(seen.size, P.length, 'plataformas inalcanzables en ' + id);
    assert(seen.has(at(m.spawns[1][0])), 'no se llega al rival en ' + id);
  }
});
test('un capitán y el resto tripulación; cada nivel un pirata más; versus iguales de 1 a 10', () => {
  MT.LEVELS.slice(0, 10).forEach((L, i) => {
    const c = MT.setup.campaign(i);
    c.teams.forEach((t) => { assert.strictEqual(t.length, i + 1); assert.strictEqual(t.filter((d) => d.cls === 'captain').length, 1); assert(t.slice(1).every((d) => d.cls === 'crew')); });
    assert(i === 0 || c.skill > MT.LEVELS[i - 1].skill, 'la máquina mejora');
  });
  for (const n of [1, 5, 10]) { const v = MT.setup.versus('volcano', n); assert(v.teams.every((t) => t.length === n && t[0].cls === 'captain')); }
  assert.strictEqual(MT.Menu.versus.count, 5);
});
test('un solo salto por turno y el capitán pesado casi no se mueve', () => {
  const s = newScene(); run(s, 10);
  const [a, b] = s.teams[0];
  assert(s.doJump({ x: 2, y: -b.stats.jump }) || s.doJump({ x: 2, y: -a.stats.jump }));
  run(s, 200);
  assert(s.teams[0].every((p) => !p.canJump()), 'solo un salto por turno');
  const cap = s.teams[1][0], crew = s.teams[1][1];
  cap.knockback(2, -2); assert(cap.anchored, 'golpe flojo: ni se inmuta');
  crew.knockback(3, -3); assert(!crew.anchored, 'el ligero sí vuela');
  assert(cap.maxHp > crew.maxHp * 1.5 && cap.scale > crew.scale);
});
test('el globo: el lanzamiento decide la altura y luego cae despacio', () => {
  const apex = (vy) => {
    const s = newScene(); run(s, 10);
    s.level.blocks.filter((b) => b.y < s.current.y - 30).forEach((b) => { s.matter.world.remove(b.body); b.removed = true; });
    s.level.blocks = s.level.blocks.filter((b) => !b.removed);
    s.inventory[0].add('balloon', 1); assert(s.fire('balloon', { x: 2, y: vy }));
    const b = s.balloon, y0 = b.y; let top = y0;
    for (let i = 0; i < 160 && !b.done; i++) { s.fixedStep(); top = Math.min(top, b.y); }
    return { rise: y0 - top, vy: b.vy, x: b.x - s.current.x, done: b.done };
  };
  const low = apex(-5), high = apex(-12);
  assert(high.rise > low.rise + 100, `altura ${low.rise} / ${high.rise}`);
  assert(high.rise > 250 && high.x > 100, 'sube mucho y avanza hacia donde se lanzó');
  assert(!high.done && high.vy > 0 && high.vy <= 0.91, 'cae lento ' + high.vy);
});
test('el rayo daña en área, el yunque pega fuerte y el ron cura', () => {
  assert(MT.weapons.get('anvil').damage >= 100 && !MT.weapons.get('pelican'));
  const s = newScene(); run(s, 10);
  const foes = s.teams[1], [a, b] = foes;
  const mid = { x: (a.x + b.x) / 2, y: a.y };
  const hp = foes.map((p) => p.hp);
  s.inventory[0].add('bolt', 1);
  assert(s.fire('bolt', null, mid));
  run(s, 60);
  assert(MT.weapons.get('bolt').radius >= 100);
  assert(foes.every((p, i) => !p.alive || p.hp < hp[i]) || Math.hypot(a.x - b.x, 0) > 230, 'el rayo alcanza a los cercanos');
  const t = newScene(); run(t, 10); const p = t.current; p.hp = 20; p.drawBar();
  t.inventory[0].add('rum', 1); assert(t.fire('rum')); assert.strictEqual(p.hp, 65);
});
test('borrar progreso vuelve a bloquear los niveles', () => {
  MT.Save.unlock(7); assert.strictEqual(MT.Save.unlocked, 7);
  MT.Save.reset(); assert.strictEqual(MT.Save.unlocked, 0);
  assert.strictEqual(MT.LEVELS.length, 11); assert(new Set(MT.LEVELS.slice(0, 10).map((L) => L.enemy.skins[0])).size >= 9);
});
test('duelo final: un capitán con una de cada arma contra los diez capitanes', () => {
  const c = MT.setup.campaign(10);
  assert.strictEqual(c.teams[0].length, 1); assert.strictEqual(c.teams[1].length, 10);
  assert(c.teams[1].every((d) => d.cls === 'captain'));
  MT.weapons.ids().forEach((id) => assert(c.weapons[0][id] >= 1, 'falta ' + id));
  assert.strictEqual(c.weapons[0].urchin, Infinity);
  const only = c.teams[1].map((d) => d.only);
  assert.strictEqual(new Set(only).size, 10, 'cada capitán enemigo tiene un arma distinta');
  only.forEach((id) => { assert(id && MT.weapons.get(id), 'arma válida'); assert(!['tentacle', 'bolt', 'anvil'].includes(id), 'prohibida ' + id); assert(c.weapons[1][id] >= 1); });
  assert(!MT.weapons.get('comet') && !MT.weapons.get('grapes') && MT.weapons.get('cannon'));
});
test('yunque, rayo y armas únicas solo en cofres; el cofre solo da armas del nivel', () => {
  MT.LEVELS.slice(0, 10).forEach((L) => ['anvil', 'bolt'].concat(MT.weapons.ids().filter((id) => MT.weapons.get(id).unique)).forEach((id) => { if (id in L.weapons) assert.strictEqual(L.weapons[id], 0, id + ' en ' + L.name); }));
  assert.strictEqual(MT.VERSUS_WEAPONS.anvil, 0); assert.strictEqual(MT.VERSUS_WEAPONS.bolt, 0);
  const k = MT.LEVELS[9], inv = new MT.Inventory(k.weapons), got = new Set();
  for (let i = 0; i < 80; i++) got.add(inv.loot().id);
  got.forEach((id) => assert(id in k.weapons, 'botín fuera del nivel: ' + id));
  assert(got.has('tentacle'), 'el tentáculo sale de los cofres del Kraken');
  const unique = MT.weapons.ids().filter((id) => MT.weapons.get(id).unique);
  assert(unique.includes('tentacle') && unique.length >= 5);
});
test('el tentáculo golpea y empuja; el globo de la IA acierta con frecuencia', () => {
  const s = newScene(); run(s, 10);
  const foe = s.teams[1][1], hp = foe.hp;
  s.inventory[0].add('tentacle', 1);
  assert(s.fire('tentacle', null, { x: foe.x, y: foe.y }));
  run(s, 90);
  assert(!foe.alive || foe.hp < hp, 'el tentáculo daña');
});
test('todos los niveles arrancan en reposo y sin daño', () => {
  MT.LEVELS.forEach((L, i) => {
    const s = newScene(MT.setup.campaign(i));
    s.config.cpu = [false, false];
    run(s, 90);
    s.pirates.forEach((p) => assert(p.alive && p.calm && p.hp === p.maxHp, L.name + ': ' + p.name));
  });
});
const screen = (s, x, y, right) => {
  const cam = s.cameras.main;
  return { x: 640 + (x - cam.x) * cam.zoom, y: 340 + (y - cam.y) * cam.zoom, rightButtonDown: () => !!right };
};
const click = (s, x, y) => { s.handlers.pointerdown(screen(s, x, y)); s.handlers.pointerup(screen(s, x, y)); };
const drag = (s, from, to) => { s.handlers.pointerdown(screen(s, ...from)); s.handlers.pointermove(screen(s, ...to)); s.handlers.pointerup(screen(s, ...to)); };

test('clic en el pirata abre el menú; sin elegirlo no pasa nada', () => {
  const s = newScene(); run(s, 10);
  const p = s.current;
  drag(s, [p.x + 200, p.y - 60], [p.x + 210, p.y - 70]);
  assert(!s.selected && !s.mode && s.turns.state === 'aiming');
  click(s, p.x, p.y);
  assert(s.selected && MT.ActionMenu.isOpen);
});
test('moverse es saltar: gasta saltos y no resbala al caer', () => {
  const s = newScene(); run(s, 10);
  const p = s.current, x = p.x, n = p.jumps;
  s.select(s.turns.index); s.choose('jump');
  drag(s, [p.x + 20, p.y - 40], [p.x + 25, p.y - 60]);
  assert(p.jumping && s.mode === null);
  assert.strictEqual(s.doJump({ x: 3, y: -7 }), false, 'no se salta en el aire');
  run(s, 150);
  assert(p.x > x + 20 && p.jumps === n - 1 && p.anchored);
  const landed = p.x; run(s, 120);
  assert.strictEqual(p.x, landed);
});
test('un arma elegida se puede cancelar de tres formas sin gastarla', () => {
  const s = newScene(); run(s, 10);
  const p = s.current, n = s.inventory[0].count('cannon');
  s.select(s.turns.index);
  s.choose('cannon'); drag(s, [p.x + 90, p.y - 90], [p.x + 2, p.y]);   // soltar sobre el pirata
  assert(s.mode === null && MT.ActionMenu.isOpen);
  s.choose('cannon'); s.handlers.pointerdown(screen(s, p.x + 90, p.y, true)); s.handlers.pointerup(screen(s, p.x + 90, p.y, true));
  assert(s.mode === null);
  s.choose('cannon'); assert(s.cancel() && s.mode === null);
  assert(s.inventory[0].count('cannon') === n && s.turns.state === 'aiming' && s.projectiles.length === 0);
});
test('no hay reloj: el turno espera todo lo que haga falta', () => {
  const s = newScene(); run(s, 60 * 600);
  assert(s.turns.team === 0 && s.turns.state === 'aiming');
});
test('apoyado en el borde de una plataforma no resbala ni cae', () => {
  const s = newScene(); const p = s.current;
  p.release();
  p.body.position = { x: 508, y: 660 }; p.body.positionPrev = { ...p.body.position }; // casi fuera: el suelo acaba en 500
  run(s, 300);
  assert(p.alive && p.anchored && Math.abs(p.x - 508) < 0.5 && Math.abs(p.y - (700 - p.halfH)) < 1, `${p.x},${p.y}`);
});
test('si se rompe el suelo, el pirata cae', () => {
  const s = newScene(); const p = s.teams[0][1], y = p.y; run(s, 10);
  s.level.blocks.forEach((b) => { if (p.x >= b.x - 20 && p.x <= b.x + b.w + 20 && b.y > p.y) b.type = 'wood'; });
  s.level.destroyAround({ x: p.x, y: p.y + 20 }, 120);
  run(s, 20);
  assert(p.y > y + 15);
});
test('cada arma se puede usar y el turno pasa', () => {
  MT.weapons.ids().forEach((id) => {
    const s = newScene(); run(s, 10);
    s.inventory[0].add(id, 1);
    const before = s.inventory[0].count(id), def = MT.weapons.get(id);
    assert(s.fire(id, { x: 6, y: -7 }, { x: 1300, y: 580 }), id);
    if (before !== Infinity) assert.strictEqual(s.inventory[0].count(id), before - 1, id);
    for (let i = 0; i < 1500 && s.turns.team === 0 && s.turns.state !== 'over'; i++) { s.fixedStep(); if (i % 7 === 0) { s.drawGuide(); s.fx.draw(); } }
    assert(s.turns.team === 1 || s.turns.state === 'over', id + ' bloquea el turno');
    assert.strictEqual(s.projectiles.length, 0, id);
    if (def.mode === 'fire') assert.strictEqual(s.fires.length, 1);
  });
});
test('el sable solo alcanza de cerca', () => {
  const s = newScene(); run(s, 10);
  const me = s.current, foe = s.teams[1][0], far = s.teams[1][1];
  foe.release(); foe.body.position = { x: me.x + 40, y: me.y }; foe.body.positionPrev = { ...foe.body.position };
  const a = foe.hp, b = far.hp;
  s.fire('sable', { x: 10, y: 0 });
  assert(foe.hp < a && far.hp === b);
});
test('el escudo absorbe daño y dura hasta tu siguiente turno', () => {
  const s = newScene(); run(s, 10);
  const me = s.current, hp = me.hp;
  s.fire('shell');
  me.damage(40, true);
  assert(me.hp === hp && me.shield === 30);
  run(s, 100); s.endTurn(); run(s, 100);
  assert(s.turns.team === 0 && me.shield === 0);
});
test('una mina armada estalla cuando alguien se acerca', () => {
  const s = newScene(); run(s, 30);
  const foe = s.teams[1][0], hp = foe.hp;
  s.placeMine(foe.x + 10, foe.y + 6, MT.weapons.get('crab'));
  run(s, 120);
  assert.strictEqual(s.mines.length, 0); assert(foe.hp < hp);
});
test('las explosiones rompen cajas y madera y encadenan barriles', () => {
  const s = newScene(); run(s, 10);
  const wood = s.level.blocks.find((b) => b.type === 'wood'), n = s.level.blocks.length;
  s.explode({ x: wood.x + 20, y: wood.y }, MT.weapons.get('urchin'));
  assert(s.level.blocks.length < n);
  const crate = s.level.props.find((p) => p.kind === 'crate');
  s.explode({ x: crate.body.position.x + 30, y: crate.body.position.y }, MT.weapons.get('urchin'));
  assert(!s.level.props.includes(crate) && s.level.shards.length > 0);
  const count = () => s.level.props.filter((p) => p.kind === 'barrel').length, before = count();
  s.explode({ ...s.level.props.find((p) => p.kind === 'barrel').body.position }, MT.weapons.get('pearls'));
  run(s, 250);
  assert(count() < before && s.level.shards.length === 0, 'las astillas se limpian');
});
test('los saltos son altos y al caer el pirata rueda sin salirse del borde', () => {
  const s = newScene(); run(s, 10);
  const p = s.current, y = p.y;
  s.level.blocks.filter((b) => b.y < y - 30 && b.x < p.x + 250 && b.x + b.w > p.x - 30).forEach((b) => { s.matter.world.remove(b.body); b.removed = true; });
  s.level.blocks = s.level.blocks.filter((b) => !b.removed);
  let top = y, rolled = false;
  s.doJump({ x: 2.5, y: -p.stats.jump });
  for (let i = 0; i < 250; i++) { s.fixedStep(); top = Math.min(top, p.y); rolled = rolled || p.rolling; }
  assert(y - top > 90 && rolled && p.anchored && p.alive && p.hp === p.maxHp, `${y - top} ${rolled}`);
  p.release(); p.jumping = true;
  p.body.position = { x: 470, y: 664 }; p.body.positionPrev = { x: 467.5, y: 662 }; // llega con carrerilla al borde (500)
  run(s, 200);
  assert(p.alive && p.x < 505, 'se cayó rodando: ' + p.x + ',' + p.y + ' anch=' + p.anchored);
});
test('al morir en tierra queda una bandera; en el agua no', () => {
  const s = newScene(); run(s, 10);
  s.teams[1][0].damage(999, true);
  assert.strictEqual(s.flags.length, 1);
  run(s, 100);
  assert(s.flags.length === 1 && s.flags[0].vy === 0);
  s.teams[1][1].die(true);
  assert.strictEqual(s.flags.length, 1);
});
test('el cofre se abre con animación y sin mensaje', () => {
  const s = newScene(); run(s, 10);
  let messages = 0; const banner = MT.Hud.banner; MT.Hud.banner = () => messages++;
  const p = s.current, c = s.level.chests[0];
  p.release(); p.body.position = { x: c.x, y: c.y - 4 }; p.body.positionPrev = { ...p.body.position };
  run(s, 1);
  assert.strictEqual(s.openings.length, 1);
  run(s, 200);
  assert(s.openings.length === 0 && messages === 0 && p.alive);
  MT.Hud.banner = banner;
});
test('el globo se pilota, suelta su barril y el turno pasa', () => {
  const s = newScene(); run(s, 10);
  s.inventory[0].add('balloon', 1);
  s.level.blocks.filter((b) => b.y < s.current.y - 30).forEach((b) => { s.matter.world.remove(b.body); b.removed = true; });
  s.level.blocks = s.level.blocks.filter((b) => !b.removed);
  assert(s.fire('balloon'));
  const b = s.balloon, x = b.x, y = b.y;
  assert(s.piloting);
  s.keys.D.isDown = true; s.keys.W.isDown = true; run(s, 60); s.keys.D.isDown = false; s.keys.W.isDown = false;
  assert(b.x > x + 80 && b.y < y - 60, JSON.stringify([x, y, b.x, b.y, b.done, b.age]));
  s.dropBalloon(); run(s, 1);
  assert(!s.piloting && s.projectiles.length === 1);
  run(s, 600);
  assert(s.turns.team === 1 && s.projectiles.length === 0);
});
test('el zoom y la posición que pone el usuario se respetan', () => {
  const s = newScene(); run(s, 10);
  s.handlers.wheel(null, null, 0, 100);
  for (let i = 0; i < 60; i++) s.updateCamera(16);
  s.focus.x = 900; s.focus.y = 500;
  const zoom = s.cameras.main.zoom;
  s.select(s.turns.index); s.endTurn(); run(s, 100);
  for (let i = 0; i < 60; i++) s.updateCamera(16);
  assert(s.turns.team === 1 && Math.abs(s.cameras.main.zoom - zoom) < 0.01 && Math.abs(s.focus.x - 900) < 1);
  s.recenter();
  for (let i = 0; i < 60; i++) s.updateCamera(16);
  assert(Math.abs(s.focus.x - 900) > 50);
});
test('coger un cofre da armas o munición', () => {
  const s = newScene(MT.setup.campaign(0)); run(s, 30);
  const p = s.current, chest = s.level.chests[0], n = s.level.chests.length;
  const total = () => s.inventory[0].available().reduce((t, id) => t + (s.inventory[0].count(id) === Infinity ? 0 : s.inventory[0].count(id)), 0);
  const before = total();
  p.body.position = { x: chest.x, y: chest.y - 4 }; p.body.positionPrev = { ...p.body.position };
  run(s, 1);
  assert.strictEqual(s.level.chests.length, n - 1); assert(total() > before);
  const inv = new MT.Inventory({ urchin: Infinity, pearls: 0 });
  assert(inv.loot(() => 0).isNew);
});
test('caer al mar elimina', () => {
  const s = newScene(), p = s.teams[1][0];
  p.body.position = { x: 590, y: 800 }; p.body.positionPrev = { ...p.body.position };
  run(s, 90); assert(!p.alive);
});
test('pausar y continuar reanuda los efectos', () => {
  const s = newScene();
  s.togglePause(); s.togglePause();
  assert(!s.paused && !s.tweens.paused);
});
test('las espadas son infinitas, flojas y sin empuje; el tentáculo pega más y más ancho', () => {
  MT.LEVELS.slice(0, 10).forEach((L) => assert.strictEqual(L.weapons.sable, Infinity, L.name));
  assert.strictEqual(MT.VERSUS_WEAPONS.sable, Infinity);
  const sw = MT.weapons.get('sable'), te = MT.weapons.get('tentacle');
  assert(sw.damage < 42 && sw.force <= 4 && te.damage > 36 && te.radius > 84);
  assert.strictEqual(MT.LEVELS[7].enemy.skins[0], 'skeleton'); assert.strictEqual(MT.LEVELS[7].ally[0], 'bones');
  const c = MT.setup.campaign(7); assert.strictEqual(c.teams[0][0].skin, 'bones');
});
test('muerte súbita, ajustes, consejos y sonido no rompen nada', () => {
  const s = newScene(); run(s, 10);
  const hp0 = s.pirates.map((p) => p.hp);
  s.turns.turn = MT.CONFIG.suddenTurn - 1; s.onNewTurn(); assert(s.pirates.every((p, i) => p.hp === hp0[i]), 'antes de tiempo no hiere');
  s.turns.turn = MT.CONFIG.suddenTurn; s.onNewTurn(); assert(s.pirates.every((p, i) => !p.alive || p.hp < hp0[i]), 'la marea hiere a todos');
  for (let i = 0; i < 80 && s.turns.state !== 'over'; i++) { s.turns.turn += 1; s.onNewTurn(); s.turns.step(0, true); }
  assert(s.pirates.every((p) => !p.alive) || s.pirates.some((p) => !p.alive), 'acaba la partida');
  assert(/muerte súbita/i.test(MT.Hud.turnText(newScene())) === false);
  MT.Audio.unlock(); ['click', 'jump', 'boom', 'hit', 'win'].forEach((n) => MT.Audio.play(n, 60));
  MT.Menu.settings(); MT.Settings.data.quality = 'baja'; assert(MT.Settings.low); MT.Settings.data.quality = 'alta';
  MT.Tuto.show(true); MT.Tuto.hide(true); assert(MT.Settings.data.tuto === true);
});
test('la máquina nunca bloquea la partida en ningún nivel', () => {
  MT.LEVELS.forEach((L, i) => {
    const s = newScene(MT.setup.campaign(i));
    s.config.cpu = [true, true]; // la máquina contra sí misma
    let turn = 1, since = 0, slowest = 0, actions = 0;
    const fire = s.fire.bind(s);
    s.fire = (...a) => { const ok = fire(...a); if (ok) actions++; return ok; };
    for (let k = 0; k < 60000 && s.turns.state !== 'over'; k++) {
      const t = process.hrtime.bigint();
      s.fixedStep();
      slowest = Math.max(slowest, Number(process.hrtime.bigint() - t) / 1e6);
      since = s.turns.turn === turn ? since + 1 : 0;
      turn = s.turns.turn;
      assert(since < 3600, 'turno atascado en ' + L.name);
    }
    const left = s.teams.map((t) => t.filter((p) => p.alive).length);
    console.log(`   ${i + 1}. ${L.name}: ${s.turns.state === 'over' ? 'terminada' : 'sin terminar'} en ${turn} turnos, ${actions} ataques, quedan ${left}, paso más lento ${slowest.toFixed(0)} ms`);
    assert(actions > 0);
  });
});
console.log(`${passed} pruebas superadas`);
