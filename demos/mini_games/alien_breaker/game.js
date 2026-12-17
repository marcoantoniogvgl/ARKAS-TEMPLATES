(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = 960;
  const H = 640;
  const $ = (id) => document.getElementById(id);

  const ui = {
    title: $('levelTitle'), subtitle: $('levelSubtitle'), alienCount: $('alienCount'),
    shipCount: $('shipCount'), progressText: $('progressText'), progressFill: $('progressFill'),
    bottomTip: $('bottomTip'), hint: $('cutHint'), intro: $('introOverlay'),
    message: $('messageOverlay'), messageSymbol: $('messageSymbol'),
    messageEyebrow: $('messageEyebrow'), messageTitle: $('messageTitle'),
    messageText: $('messageText'), messageButton: $('messageButton'),
    toast: $('toast'), pause: $('pauseButton'), sound: $('soundButton')
  };

  if (!window.Matter) {
    ui.intro.classList.remove('hidden');
    const copy = document.querySelector('.intro-copy');
    copy.textContent = 'No se ha podido cargar el motor de físicas. Comprueba tu conexión a Internet y vuelve a abrir el juego.';
    $('startButton').disabled = true;
    $('startButton').textContent = 'MOTOR DE FÍSICAS NO DISPONIBLE';
    return;
  }

  const { Engine, Bodies, Body, Composite, Events } = Matter;
  const engine = Engine.create({ enableSleeping: true });
  engine.gravity.y = 1;
  engine.gravity.scale = 0.001;
  engine.positionIterations = 8;
  engine.velocityIterations = 6;
  engine.constraintIterations = 2;

  const LEVELS = [
    {
      title: 'El accidente', subtitle: 'Dos señales de vida y una pieza perdida',
      sky: ['#07152c', '#103b5b', '#26748b'], accent: '#72e8ef', alienColors: ['#9ae66d', '#f4a1a0'],
      hint: 'Corta las plataformas para liberar a la tripulación.',
      ice: [
        { id: 'crewDeck', x: 470, y: 260, w: 300, h: 25 },
        { id: 'shipDeck', x: 735, y: 345, w: 125, h: 23 },
        { id: 'shipRamp', x: 665, y: 445, w: 250, h: 17, angle: -0.33 },
        { id: 'looseShelf', x: 210, y: 405, w: 145, h: 20, angle: 0.08 }
      ],
      aliens: [
        { id: 'alien-1', x: 390, y: 231, support: 'crewDeck', color: '#a6ed70' },
        { id: 'alien-2', x: 510, y: 231, support: 'crewDeck', color: '#f0a0a5' }
      ],
      ship: { id: 'ship-core', x: 735, y: 316, support: 'shipDeck' }
    },
    {
      title: 'La caverna', subtitle: 'Tres compañeros atrapados bajo el hielo',
      sky: ['#09162d', '#183e68', '#347e9a'], accent: '#90dff8', alienColors: ['#a7e96b', '#e7a4ec', '#ffc56f'],
      hint: 'Libera los tres alienígenas y deja que el núcleo ruede hacia la zona de rescate.',
      ice: [
        { id: 'crewDeck', x: 455, y: 255, w: 340, h: 25 },
        { id: 'shipDeck', x: 745, y: 292, w: 125, h: 22 },
        { id: 'shipRamp', x: 700, y: 465, w: 330, h: 17, angle: -0.31 },
        { id: 'caveShelf', x: 205, y: 420, w: 155, h: 21, angle: -0.08 },
        { id: 'icePillar', x: 685, y: 390, w: 28, h: 115, angle: 0.06 }
      ],
      aliens: [
        { id: 'alien-1', x: 350, y: 226, support: 'crewDeck', color: '#a7e96b' },
        { id: 'alien-2', x: 455, y: 226, support: 'crewDeck', color: '#e7a4ec' },
        { id: 'alien-3', x: 560, y: 226, support: 'crewDeck', color: '#ffc56f' }
      ],
      ship: { id: 'ship-core', x: 745, y: 263, support: 'shipDeck' }
    },
    {
      title: 'El último rescate', subtitle: 'Cuatro señales de vida antes de escapar',
      sky: ['#09142b', '#243c6b', '#527d9b'], accent: '#9de6f3', alienColors: ['#a6eb71', '#f29eab', '#c4a4ff', '#ffd17c'],
      hint: 'Corta las dos plataformas de la tripulación y libera el núcleo de la nave.',
      ice: [
        { id: 'crewDeckA', x: 385, y: 220, w: 190, h: 24 },
        { id: 'crewDeckB', x: 585, y: 310, w: 190, h: 24 },
        { id: 'shipDeck', x: 755, y: 365, w: 125, h: 22 },
        { id: 'shipRamp', x: 700, y: 485, w: 335, h: 17, angle: -0.37 },
        { id: 'hangingIce', x: 245, y: 380, w: 170, h: 22, angle: 0.12 },
        { id: 'middleIce', x: 470, y: 435, w: 130, h: 19, angle: -0.1 }
      ],
      aliens: [
        { id: 'alien-1', x: 335, y: 190, support: 'crewDeckA', color: '#a6eb71' },
        { id: 'alien-2', x: 435, y: 190, support: 'crewDeckA', color: '#f29eab' },
        { id: 'alien-3', x: 535, y: 280, support: 'crewDeckB', color: '#c4a4ff' },
        { id: 'alien-4', x: 635, y: 280, support: 'crewDeckB', color: '#ffd17c' }
      ],
      ship: { id: 'ship-core', x: 755, y: 336, support: 'shipDeck' }
    }
  ];

  let levelIndex = 0;
  let iceBodies = [];
  let aliens = [];
  let ship = null;
  let goalBody = null;
  let paused = true;
  let gameStarted = false;
  let levelComplete = false;
  let levelFailed = false;
  let muted = false;
  let audioContext = null;
  let pointerDown = false;
  let pointerPath = [];
  let pointerPos = null;
  let lastTime = 0;
  let accumulator = 0;
  let visualTime = 0;
  let shake = 0;
  let particles = [];
  let snow = [];
  let toastTimer = 0;
  let rescuedSlots = [];
  let hasCutSomething = false;

  const random = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function worldPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp((event.clientX - rect.left) / rect.width * W, 0, W),
      y: clamp((event.clientY - rect.top) / rect.height * H, 0, H)
    };
  }

  function setGameMeta() {
    const level = LEVELS[levelIndex];
    ui.title.textContent = level.title;
    ui.subtitle.textContent = level.subtitle;
    ui.bottomTip.textContent = level.hint;
    document.querySelectorAll('.level-tab').forEach((tab, i) => tab.classList.toggle('active', i === levelIndex));
    ui.hint.classList.toggle('hidden-hint', hasCutSomething || !gameStarted);
    updateHUD();
  }

  function updateHUD() {
    const totalAliens = aliens.length;
    const savedAliens = aliens.filter(a => a.rescued).length;
    const savedShip = ship && ship.rescued ? 1 : 0;
    const total = totalAliens + 1;
    const rescued = savedAliens + savedShip;
    const percent = Math.round(rescued / total * 100);
    ui.alienCount.textContent = `${savedAliens} / ${totalAliens}`;
    ui.shipCount.textContent = `${savedShip} / 1`;
    ui.progressText.textContent = `${percent}%`;
    ui.progressFill.style.width = `${percent}%`;
  }

  function addBody(body, type, id, support = null) {
    body.gameType = type;
    body.gameId = id;
    body.supportId = support;
    body.friction = 0.78;
    body.frictionStatic = 0.92;
    body.restitution = 0.08;
    body.frictionAir = 0.008;
    Composite.add(engine.world, body);
    return body;
  }

  function makeRect(x, y, w, h, angle = 0, options = {}) {
    return Bodies.rectangle(x, y, w, h, {
      angle,
      friction: options.friction ?? 0.82,
      frictionStatic: 0.95,
      restitution: options.restitution ?? 0.04,
      density: options.density ?? 0.002,
      isStatic: options.isStatic ?? true,
      chamfer: options.chamfer
    });
  }

  function makeIce(block) {
    const body = makeRect(block.x, block.y, block.w, block.h, block.angle || 0, { density: 0.0022 });
    addBody(body, 'ice', block.id, block.id);
    iceBodies.push(body);
  }

  function makeAlien(def) {
    const body = Bodies.circle(def.x, def.y, 14, {
      isStatic: true, friction: 0.72, frictionStatic: 0.9, restitution: 0.06,
      density: 0.0025, frictionAir: 0.018, slop: 0.02
    });
    addBody(body, 'alien', def.id, def.support);
    const alien = {
      body, id: def.id, support: def.support, color: def.color,
      released: false, rescued: false, blink: random(0, 3), bob: random(0, Math.PI * 2)
    };
    aliens.push(alien);
  }

  function makeShip(def) {
    const body = Bodies.rectangle(def.x, def.y, 38, 27, {
      isStatic: true, friction: 0.72, frictionStatic: 0.88, restitution: 0.12,
      density: 0.003, frictionAir: 0.012, chamfer: { radius: 5 }
    });
    addBody(body, 'ship', def.id, def.support);
    ship = { body, id: def.id, support: def.support, released: false, rescued: false };
  }

  function makeEnvironment() {
    // Laterales y suelo: el hueco central dirige los objetos hacia la plataforma de rescate.
    const leftWall = makeRect(8, 320, 32, 720, 0, { isStatic: true });
    const rightWall = makeRect(952, 320, 32, 720, 0, { isStatic: true });
    const leftFloor = makeRect(155, 635, 310, 38, 0, { isStatic: true });
    const rightFloor = makeRect(805, 635, 310, 38, 0, { isStatic: true });
    const pad = makeRect(480, 560, 290, 20, 0, { isStatic: true, friction: 0.94 });
    addBody(leftWall, 'boundary', 'left-wall');
    addBody(rightWall, 'boundary', 'right-wall');
    addBody(leftFloor, 'ground', 'left-floor');
    addBody(rightFloor, 'ground', 'right-floor');
    addBody(pad, 'goal', 'rescue-platform');
    goalBody = pad;
  }

  function clearWorld() {
    Composite.clear(engine.world, false, true);
    Engine.clear(engine);
    iceBodies = [];
    aliens = [];
    ship = null;
    goalBody = null;
    particles = [];
    rescuedSlots = [];
    hasCutSomething = false;
    pointerPath = [];
    pointerPos = null;
    pointerDown = false;
    levelComplete = false;
    levelFailed = false;
  }

  function loadLevel(index, keepStarted = gameStarted) {
    levelIndex = clamp(index, 0, LEVELS.length - 1);
    clearWorld();
    const level = LEVELS[levelIndex];
    makeEnvironment();
    level.ice.forEach(makeIce);
    level.aliens.forEach(makeAlien);
    makeShip(level.ship);
    paused = !keepStarted;
    gameStarted = keepStarted;
    ui.message.classList.add('hidden');
    $('replayButton').textContent = 'Repetir este nivel';
    ui.intro.classList.toggle('hidden', keepStarted);
    ui.pause.innerHTML = paused
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7V5Z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zM15 5h3v14h-3z"/></svg>';
    ui.pause.setAttribute('aria-label', paused ? 'Reanudar' : 'Pausar');
    setGameMeta();
    updateHUD();
  }

  function polygonArea(poly) {
    let area = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      area += p.x * q.y - q.x * p.y;
    }
    return Math.abs(area) * 0.5;
  }

  function polygonCentroid(poly) {
    let area = 0;
    let x = 0;
    let y = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      const cross = p.x * q.y - q.x * p.y;
      area += cross;
      x += (p.x + q.x) * cross;
      y += (p.y + q.y) * cross;
    }
    const factor = area * 3;
    if (Math.abs(factor) < 0.0001) {
      return poly.reduce((sum, p) => ({ x: sum.x + p.x / poly.length, y: sum.y + p.y / poly.length }), { x: 0, y: 0 });
    }
    return { x: x / factor, y: y / factor };
  }

  function signedSide(p, a, b) {
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  }

  function lineIntersection(p1, p2, q1, q2) {
    const rx = p2.x - p1.x;
    const ry = p2.y - p1.y;
    const sx = q2.x - q1.x;
    const sy = q2.y - q1.y;
    const den = rx * sy - ry * sx;
    if (Math.abs(den) < 0.00001) return null;
    const qpx = q1.x - p1.x;
    const qpy = q1.y - p1.y;
    const t = (qpx * sy - qpy * sx) / den;
    const u = (qpx * ry - qpy * rx) / den;
    if (t >= -0.0001 && t <= 1.0001 && u >= -0.0001 && u <= 1.0001) {
      return { x: p1.x + t * rx, y: p1.y + t * ry };
    }
    return null;
  }

  function pointInPolygon(point, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i];
      const b = poly[j];
      const crosses = ((a.y > point.y) !== (b.y > point.y)) &&
        (point.x < (b.x - a.x) * (point.y - a.y) / ((b.y - a.y) || 0.000001) + a.x);
      if (crosses) inside = !inside;
    }
    return inside;
  }

  function segmentCrossesPolygon(a, b, poly) {
    const intersections = [];
    for (let i = 0; i < poly.length; i++) {
      const hit = lineIntersection(a, b, poly[i], poly[(i + 1) % poly.length]);
      if (hit && !intersections.some(p => dist2(p, hit) < 4)) intersections.push(hit);
    }
    // También admite comenzar o terminar el gesto dentro del bloque.
    return intersections.length >= 2 || pointInPolygon(a, poly) || pointInPolygon(b, poly);
  }

  function clipPolygon(poly, a, b, keepPositive) {
    const out = [];
    if (poly.length < 3) return out;
    const inside = (p) => keepPositive ? signedSide(p, a, b) >= -0.02 : signedSide(p, a, b) <= 0.02;
    for (let i = 0; i < poly.length; i++) {
      const current = poly[i];
      const previous = poly[(i + poly.length - 1) % poly.length];
      const currentInside = inside(current);
      const previousInside = inside(previous);
      if (currentInside !== previousInside) {
        const d1 = signedSide(previous, a, b);
        const d2 = signedSide(current, a, b);
        const t = d1 / (d1 - d2);
        out.push({ x: previous.x + (current.x - previous.x) * t, y: previous.y + (current.y - previous.y) * t });
      }
      if (currentInside) out.push({ x: current.x, y: current.y });
    }
    // Evita vértices repetidos que pueden dar problemas al crear cuerpos pequeños.
    return out.filter((p, i) => i === 0 || dist2(p, out[i - 1]) > 1).filter((p, i, arr) => i !== arr.length - 1 || dist2(p, arr[0]) > 1);
  }

  function createShardBody(poly, source, suffix, cutA, cutB) {
    const center = polygonCentroid(poly);
    // Matter.js espera los vértices en coordenadas locales respecto al centro del cuerpo.
    const localPoly = poly.map(point => ({ x: point.x - center.x, y: point.y - center.y }));
    const body = Bodies.fromVertices(center.x, center.y, [localPoly], {
      isStatic: false, density: 0.0022, friction: 0.76, frictionStatic: 0.94,
      restitution: 0.12, frictionAir: 0.009, slop: 0.02
    }, true);
    if (!body) return null;
    body.gameType = 'ice';
    body.gameId = `${source.gameId}-${suffix}-${Math.floor(Math.random() * 9999)}`;
    body.supportId = source.supportId;

    // Impulso perpendicular al corte: las dos mitades se separan de forma visible.
    const dx = cutB.x - cutA.x;
    const dy = cutB.y - cutA.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const normal = { x: -dy / length, y: dx / length };
    const side = Math.sign(signedSide(center, cutA, cutB)) || 1;
    const impulse = random(0.65, 1.15);
    Body.setVelocity(body, {
      x: source.velocity.x + normal.x * impulse * side,
      y: source.velocity.y + normal.y * impulse * side - 0.12
    });
    Body.setAngularVelocity(body, source.angularVelocity + random(-0.045, 0.045));
    return body;
  }

  function createCutBurst(points) {
    const mid = points[Math.floor(points.length / 2)] || points[0];
    for (let i = 0; i < 17; i++) {
      const angle = random(0, Math.PI * 2);
      const speed = random(1.0, 4.5);
      particles.push({
        x: mid.x + random(-12, 12), y: mid.y + random(-12, 12),
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1.3,
        size: random(2, 6), life: random(24, 42), maxLife: 42,
        color: Math.random() > 0.28 ? '#a9f7ff' : '#f3ffff', kind: 'shard', spin: random(-0.18, 0.18), angle: random(0, 6)
      });
    }
  }

  function releaseSupport(supportId) {
    let releasedCount = 0;
    aliens.forEach((alien) => {
      if (!alien.released && !alien.rescued && alien.support === supportId) {
        alien.released = true;
        Body.setStatic(alien.body, false);
        Body.setVelocity(alien.body, { x: random(-1.1, 1.1), y: -0.9 });
        Body.setAngularVelocity(alien.body, random(-0.035, 0.035));
        createReleaseBurst(alien.body.position, alien.color);
        createIceReleaseBurst(alien.body.position);
        releasedCount++;
      }
    });
    if (ship && !ship.released && !ship.rescued && ship.support === supportId) {
      ship.released = true;
      Body.setStatic(ship.body, false);
      Body.setVelocity(ship.body, { x: random(-0.4, 0.6), y: -0.8 });
      Body.setAngularVelocity(ship.body, random(-0.025, 0.025));
      createReleaseBurst(ship.body.position, '#f4d18a');
      createIceReleaseBurst(ship.body.position);
      releasedCount++;
    }
    return releasedCount;
  }

  function createReleaseBurst(pos, color) {
    for (let i = 0; i < 12; i++) {
      const angle = random(0, Math.PI * 2);
      const speed = random(0.7, 3.2);
      particles.push({ x: pos.x, y: pos.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        size: random(1.5, 4), life: random(20, 34), maxLife: 34, color, kind: 'glow', spin: 0, angle: 0 });
    }
  }

  function createIceReleaseBurst(pos) {
    for (let i = 0; i < 13; i++) {
      const angle = random(0, Math.PI * 2);
      const speed = random(1.2, 4.1);
      particles.push({
        x: pos.x + random(-10, 10), y: pos.y + random(-12, 12),
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1.1,
        size: random(2, 5), life: random(22, 38), maxLife: 38,
        color: Math.random() > 0.25 ? '#c7f5ff' : '#f5ffff',
        kind: 'shard', spin: random(-0.2, 0.2), angle: random(0, Math.PI * 2)
      });
    }
  }

  function splitIceBody(body, a, b) {
    const poly = body.vertices.map(v => ({ x: v.x, y: v.y }));
    if (!segmentCrossesPolygon(a, b, poly)) return false;
    const first = clipPolygon(poly, a, b, true);
    const second = clipPolygon(poly, a, b, false);
    if (first.length < 3 || second.length < 3) return false;
    if (polygonArea(first) < 105 || polygonArea(second) < 105) return false;

    const pieces = [createShardBody(first, body, 'A', a, b), createShardBody(second, body, 'B', a, b)].filter(Boolean);
    if (pieces.length !== 2) return false;

    // Al cortar una plataforma, los objetos que estaban congelados sobre ella quedan libres.
    const released = releaseSupport(body.supportId);
    Composite.remove(engine.world, body);
    Composite.add(engine.world, pieces);
    iceBodies = iceBodies.filter(item => item !== body).concat(pieces);
    createCutBurst([a, b]);
    shake = Math.min(7, shake + 3.2);
    sound('cut');
    hasCutSomething = true;
    ui.hint.classList.add('hidden-hint');
    if (released > 0) showToast(released === 1 ? 'SEÑAL LIBERADA' : `${released} SEÑALES LIBERADAS`);
    return true;
  }

  function performSwipe(path) {
    if (paused || levelComplete || levelFailed || path.length < 2) return;
    const a = path[0];
    const b = path[path.length - 1];
    if (dist2(a, b) < 625) return;
    let didCut = false;
    // El gesto se interpreta como una línea de corte continua entre su inicio y su final.
    // La ruta curva se conserva para la animación, pero evita cortes fragmentados por cada muestra.
    [...iceBodies].forEach(body => {
      if (!body || !body.vertices) return;
      if (splitIceBody(body, a, b)) didCut = true;
    });
    if (!didCut) {
      // Pequeña respuesta visual para que el gesto no parezca ignorado.
      const mid = path[Math.floor(path.length / 2)];
      particles.push({ x: mid.x, y: mid.y, vx: 0, vy: -0.4, size: 2, life: 15, maxLife: 15, color: '#8bbbd0', kind: 'glow', spin: 0, angle: 0 });
    }
  }

  function bodySpeed(body) {
    return Math.hypot(body.velocity.x, body.velocity.y);
  }

  function settleObject(target, isShip) {
    const body = target.body;
    const slot = rescuedSlots.length;
    const x = 380 + slot * 50;
    Body.setStatic(body, true);
    Body.setPosition(body, { x, y: 536 });
    Body.setAngle(body, isShip ? 0 : 0);
    Body.setVelocity(body, { x: 0, y: 0 });
    Body.setAngularVelocity(body, 0);
    target.rescued = true;
    rescuedSlots.push(target.id);
    createReleaseBurst({ x, y: 520 }, isShip ? '#f5d28e' : target.color);
    sound('rescue');
    updateHUD();
    const pending = aliens.filter(a => !a.rescued).length + (ship && !ship.rescued ? 1 : 0);
    showToast(isShip ? 'NÚCLEO RECUPERADO' : 'ALIENÍGENA A SALVO');
    if (pending === 0) {
      levelComplete = true;
      paused = true;
      setTimeout(showLevelComplete, 500);
    }
  }

  function checkRescues() {
    if (levelFailed || levelComplete) return;
    const targets = [...aliens, ...(ship ? [ship] : [])];
    for (const target of targets) {
      if (target.rescued || !target.released) continue;
      const body = target.body;
      const inPad = body.position.x > 345 && body.position.x < 615 && body.position.y > 518 && body.position.y < 555;
      if (inPad && bodySpeed(body) < 5.2) settleObject(target, target === ship);
      if (!target.rescued && (body.position.y > H + 100 || body.position.x < -80 || body.position.x > W + 80)) {
        target.lost = true;
        levelFailed = true;
        paused = true;
        setTimeout(showLevelFailed, 450);
        break;
      }
    }
  }

  function showLevelComplete() {
    if (!levelComplete) return;
    const final = levelIndex === LEVELS.length - 1;
    ui.messageSymbol.textContent = final ? '✧' : '✓';
    ui.messageEyebrow.textContent = final ? 'OPERACIÓN FINALIZADA' : `SECTOR 0${levelIndex + 1} COMPLETADO`;
    ui.messageTitle.textContent = final ? 'La tripulación está a salvo' : 'Rescate completado';
    ui.messageText.textContent = final
      ? 'Habéis recuperado a todos los alienígenas y el núcleo de la nave. La expedición puede regresar a casa.'
      : 'Todos los objetivos están a salvo. La señal de emergencia continúa en el siguiente sector.';
    ui.messageButton.textContent = final ? 'VOLVER AL PRIMER SECTOR' : 'SIGUIENTE SECTOR';
    ui.messageButton.dataset.action = final ? 'restart-all' : 'next';
    ui.message.classList.remove('hidden');
    sound('complete');
  }

  function showLevelFailed() {
    if (!levelFailed) return;
    ui.messageSymbol.textContent = '!';
    ui.messageEyebrow.textContent = `SECTOR 0${levelIndex + 1} · SEÑAL PERDIDA`;
    ui.messageTitle.textContent = 'Objetivo fuera de alcance';
    ui.messageText.textContent = 'Un miembro de la tripulación o el núcleo ha caído fuera de la zona de rescate. Repite el sector para intentarlo de nuevo.';
    ui.messageButton.textContent = 'REINTENTAR SECTOR';
    ui.messageButton.dataset.action = 'retry';
    ui.message.classList.remove('hidden');
    $('replayButton').textContent = 'Volver a intentar';
  }

  function showToast(message) {
    ui.toast.textContent = message;
    ui.toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ui.toast.classList.remove('visible'), 1800);
  }

  function sound(type) {
    if (muted) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') audioContext.resume();
      const now = audioContext.currentTime;
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const sets = {
        cut: [540, 230, 0.12], rescue: [520, 820, 0.2], complete: [440, 880, 0.42], click: [360, 420, 0.06]
      }[type] || [420, 520, 0.08];
      oscillator.type = type === 'cut' ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(sets[0], now);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(80, sets[1]), now + sets[2]);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.055, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + sets[2] + 0.04);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(now); oscillator.stop(now + sets[2] + 0.05);
    } catch (_) { /* El juego sigue funcionando si el navegador bloquea el audio. */ }
  }

  function initialiseSnow() {
    snow = Array.from({ length: 95 }, () => ({ x: random(0, W), y: random(0, H), r: random(0.5, 2), speed: random(0.15, 0.65), drift: random(-0.18, 0.18), alpha: random(0.15, 0.65) }));
  }

  function updateVisuals(dt) {
    visualTime += dt / 1000;
    shake *= 0.88;
    if (shake < 0.15) shake = 0;
    snow.forEach(p => {
      p.y += p.speed * dt * 0.055;
      p.x += p.drift * dt * 0.035;
      if (p.y > H + 4) { p.y = -4; p.x = random(0, W); }
      if (p.x < -5) p.x = W + 5;
      if (p.x > W + 5) p.x = -5;
    });
    particles = particles.filter(p => p.life > 0);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      p.vy += p.kind === 'shard' ? 0.13 : 0.025;
      p.vx *= 0.985;
      p.life--;
      p.angle += p.spin || 0;
    });
  }

  function updatePhysics(dt) {
    if (paused) return;
    accumulator += Math.min(dt, 40);
    const step = 1000 / 60;
    let loops = 0;
    while (accumulator >= step && loops < 3) {
      Engine.update(engine, step);
      accumulator -= step;
      loops++;
    }
    checkRescues();
  }

  function drawBackground() {
    const level = LEVELS[levelIndex];
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, level.sky[0]);
    grad.addColorStop(0.56, level.sky[1]);
    grad.addColorStop(1, level.sky[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Resplandor atmosférico y planeta distante.
    const glow = ctx.createRadialGradient(710, 155, 10, 710, 155, 290);
    glow.addColorStop(0, 'rgba(126,224,242,.12)');
    glow.addColorStop(1, 'rgba(126,224,242,0)');
    ctx.fillStyle = glow; ctx.fillRect(400, 0, 560, 450);
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = 'rgba(173,225,247,.08)';
    ctx.beginPath(); ctx.arc(780, 165, 72, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(181,236,255,.13)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(780, 165, 106, 24, -0.2, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // Aurora polar animada: movimiento lento para dar profundidad sin distraer del corte.
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineWidth = 18;
    ctx.shadowColor = level.accent;
    ctx.shadowBlur = 34;
    for (let band = 0; band < 3; band++) {
      const y = 116 + band * 28 + Math.sin(visualTime * 0.32 + band) * 8;
      ctx.strokeStyle = `rgba(94,224,220,${0.025 + band * 0.008})`;
      ctx.beginPath();
      ctx.moveTo(-20, y + 20);
      ctx.bezierCurveTo(180, y - 28, 330, y + 38, 510, y - 5);
      ctx.bezierCurveTo(690, y - 46, 805, y + 22, 990, y - 18);
      ctx.stroke();
    }
    ctx.restore();

    // Estrellas y constelaciones discretas.
    for (let i = 0; i < 48; i++) {
      const x = (i * 197 + 31) % W;
      const y = (i * 83 + 27) % 310;
      const alpha = 0.25 + 0.3 * Math.sin(visualTime * 1.3 + i);
      ctx.fillStyle = `rgba(219,245,255,${alpha})`;
      ctx.beginPath(); ctx.arc(x, y, i % 7 === 0 ? 1.5 : 0.75, 0, Math.PI * 2); ctx.fill();
    }

    drawMountainLayer(385, '#173f60', 44, 0.9);
    drawMountainLayer(455, '#1b5874', 32, 1.7);
    drawMountainLayer(510, '#276d83', 24, 2.4);

    // Suelo nevado en los extremos y luz en la fosa central.
    const groundGrad = ctx.createLinearGradient(0, 585, 0, 640);
    groundGrad.addColorStop(0, 'rgba(178,237,249,.25)');
    groundGrad.addColorStop(1, 'rgba(81,150,180,.2)');
    ctx.fillStyle = groundGrad; ctx.fillRect(0, 605, W, 35);
    ctx.fillStyle = 'rgba(2,18,37,.22)'; ctx.fillRect(0, 610, 320, 30); ctx.fillRect(640, 610, 320, 30);

    snow.forEach(p => {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = '#e2f8ff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawMountainLayer(baseY, color, height, phase) {
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 22) {
      const wave = Math.sin(x * 0.009 + phase) * height + Math.sin(x * 0.021 + phase * 2) * height * 0.45;
      ctx.lineTo(x, baseY - wave);
    }
    ctx.lineTo(W, H); ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(183,239,250,.1)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 22) {
      const wave = Math.sin(x * 0.009 + phase) * height + Math.sin(x * 0.021 + phase * 2) * height * 0.45;
      if (x === 0) ctx.moveTo(x, baseY - wave); else ctx.lineTo(x, baseY - wave);
    }
    ctx.stroke();
  }

  function traceBody(body) {
    const verts = body.vertices;
    ctx.beginPath();
    ctx.moveTo(verts[0].x, verts[0].y);
    for (let i = 1; i < verts.length; i++) ctx.lineTo(verts[i].x, verts[i].y);
    ctx.closePath();
  }

  function drawIce(body) {
    traceBody(body);
    const center = body.position;
    const grad = ctx.createLinearGradient(center.x, center.y - 28, center.x, center.y + 35);
    grad.addColorStop(0, 'rgba(223,251,255,.94)');
    grad.addColorStop(0.22, 'rgba(132,211,239,.86)');
    grad.addColorStop(0.66, 'rgba(54,139,184,.83)');
    grad.addColorStop(1, 'rgba(27,86,130,.93)');
    ctx.save();
    ctx.shadowColor = 'rgba(110,225,255,.17)'; ctx.shadowBlur = 12;
    ctx.fillStyle = grad; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(222,251,255,.75)'; ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(239,255,255,.22)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const x = center.x - 70 + i * 31;
      const y = center.y - 17 + Math.sin(i * 2.4 + body.gameId.length) * 5;
      ctx.moveTo(x, y); ctx.lineTo(x + 13, y + 7); ctx.lineTo(x + 24, y + 4);
    }
    ctx.stroke();
    const sheen = ctx.createLinearGradient(center.x - 80, center.y - 30, center.x + 80, center.y + 10);
    sheen.addColorStop(0, 'rgba(255,255,255,.28)'); sheen.addColorStop(.45, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(255,255,255,.05)');
    ctx.fillStyle = sheen; ctx.fillRect(center.x - 200, center.y - 80, 400, 160);
    ctx.restore();
    ctx.restore();
  }

  function drawGround(body) {
    traceBody(body);
    const grad = ctx.createLinearGradient(0, body.bounds.min.y, 0, body.bounds.max.y + 25);
    grad.addColorStop(0, '#d6f5f8'); grad.addColorStop(.12, '#a3d8e6'); grad.addColorStop(1, '#477d9a');
    ctx.fillStyle = grad; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(235,255,255,.72)'; ctx.stroke();
  }

  function drawGoal() {
    const pulse = 0.5 + 0.5 * Math.sin(visualTime * 2.5);
    const x = 480;
    const y = 548;
    ctx.save();
    const halo = ctx.createRadialGradient(x, y, 4, x, y, 170);
    halo.addColorStop(0, `rgba(102,238,226,${0.13 + pulse * .06})`);
    halo.addColorStop(1, 'rgba(102,238,226,0)');
    ctx.fillStyle = halo; ctx.fillRect(x - 180, y - 120, 360, 220);
    ctx.strokeStyle = `rgba(113,248,237,${.35 + pulse * .35})`; ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 7]); ctx.beginPath(); ctx.ellipse(x, 550, 133 + pulse * 4, 33 + pulse * 2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(8,44,65,.72)';
    ctx.beginPath(); ctx.roundRect(346, 550, 268, 18, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(127,255,238,.8)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(346, 548, 268, 13, 7); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const sx = 378 + i * 51;
      ctx.fillStyle = i < rescuedSlots.length ? '#b7fff0' : 'rgba(147,222,230,.22)';
      ctx.shadowColor = '#7fffee'; ctx.shadowBlur = i < rescuedSlots.length ? 13 : 0;
      ctx.beginPath(); ctx.arc(sx, 554, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.fillStyle = 'rgba(171,247,247,.78)'; ctx.font = '8px "DM Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText('ZONA DE RESCATE', 480, 583);
    ctx.restore();
  }

  function drawAlien(alien) {
    const body = alien.body;
    const { x, y } = body.position;
    const frozen = !alien.released;
    const blinkNow = Math.sin(visualTime * 1.8 + alien.blink) > 0.985;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(body.angle);

    if (frozen) {
      const pulse = 0.5 + Math.sin(visualTime * 2 + alien.bob) * 0.5;
      const halo = ctx.createRadialGradient(0, -2, 4, 0, -2, 37);
      halo.addColorStop(0, 'rgba(215,253,255,.11)');
      halo.addColorStop(0.7, `rgba(139,228,250,${0.15 + pulse * 0.045})`);
      halo.addColorStop(1, 'rgba(128,220,247,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(0, 0, 37, 0, Math.PI * 2); ctx.fill();

      const iceGrad = ctx.createLinearGradient(-23, -30, 22, 27);
      iceGrad.addColorStop(0, `rgba(239,254,255,${0.62 + pulse * 0.08})`);
      iceGrad.addColorStop(0.35, 'rgba(155,226,248,.42)');
      iceGrad.addColorStop(1, 'rgba(67,151,195,.58)');
      ctx.fillStyle = iceGrad;
      ctx.strokeStyle = 'rgba(225,252,255,.92)';
      ctx.lineWidth = 1.6;
      ctx.shadowColor = 'rgba(128,231,255,.42)';
      ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.roundRect(-22, -30, 44, 58, 9); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;

      // Reflejos y grietas visibles en la superficie de la cápsula.
      ctx.save();
      ctx.beginPath(); ctx.roundRect(-22, -30, 44, 58, 9); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,.24)';
      ctx.beginPath(); ctx.ellipse(-11, -9, 5, 21, -0.18, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(246,255,255,.72)'; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-20, -8); ctx.lineTo(-12, -13); ctx.lineTo(-7, -8); ctx.lineTo(-3, -12);
      ctx.moveTo(11, 8); ctx.lineTo(6, 3); ctx.lineTo(12, -2); ctx.lineTo(9, -8);
      ctx.moveTo(-5, 23); ctx.lineTo(-1, 17); ctx.lineTo(5, 20);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      ctx.beginPath(); ctx.arc(13, -20, 1.5, 0, Math.PI * 2); ctx.arc(-14, 14, 1.1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Antenas.
    ctx.strokeStyle = alien.color; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-5, -12); ctx.quadraticCurveTo(-9, -23, -12, -25); ctx.moveTo(5, -12); ctx.quadraticCurveTo(10, -22, 14, -23); ctx.stroke();
    ctx.fillStyle = alien.color;
    ctx.beginPath(); ctx.arc(-12, -25, 3, 0, Math.PI * 2); ctx.arc(14, -23, 3, 0, Math.PI * 2); ctx.fill();

    // Cuerpo y cabeza, con volumen 2D suave.
    const bodyGrad = ctx.createLinearGradient(-14, 0, 15, 18);
    bodyGrad.addColorStop(0, '#f2fff0'); bodyGrad.addColorStop(.25, alien.color); bodyGrad.addColorStop(1, shadeColor(alien.color, -38));
    ctx.fillStyle = bodyGrad;
    ctx.beginPath(); ctx.ellipse(0, 9, 12, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = alien.color;
    ctx.beginPath(); ctx.ellipse(0, -5, 14, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.34)'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.beginPath(); ctx.ellipse(-5, -11, 4, 2.3, -.35, 0, Math.PI * 2); ctx.fill();

    // Ojos y expresión.
    ctx.fillStyle = '#17364c';
    if (blinkNow) {
      ctx.strokeStyle = '#17364c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-7, -5); ctx.lineTo(-2, -5); ctx.moveTo(3, -5); ctx.lineTo(8, -5); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(-5, -5, 2.2, 3.7, -.1, 0, Math.PI * 2); ctx.ellipse(5, -5, 2.2, 3.7, .1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-5.6, -6.4, .8, 0, Math.PI * 2); ctx.arc(4.4, -6.4, .8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(19,65,75,.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 1, 3, .2, Math.PI - .2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,146,153,.5)'; ctx.beginPath(); ctx.ellipse(-10, 1, 3, 1.5, 0, 0, Math.PI * 2); ctx.ellipse(10, 1, 3, 1.5, 0, 0, Math.PI * 2); ctx.fill();

    if (alien.rescued) {
      ctx.fillStyle = '#dcfff6'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♥', 0, -31);
    }
    ctx.restore();
  }

  function shadeColor(hex, amount) {
    const value = hex.replace('#', '');
    const num = parseInt(value, 16);
    const r = clamp((num >> 16) + amount, 0, 255);
    const g = clamp(((num >> 8) & 255) + amount, 0, 255);
    const b = clamp((num & 255) + amount, 0, 255);
    return `rgb(${r},${g},${b})`;
  }

  function drawShip() {
    if (!ship) return;
    const body = ship.body;
    ctx.save();
    ctx.translate(body.position.x, body.position.y);
    ctx.rotate(body.angle);
    if (!ship.released) {
      ctx.fillStyle = 'rgba(185,231,247,.22)'; ctx.strokeStyle = 'rgba(223,251,255,.8)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.roundRect(-24, -19, 48, 38, 10); ctx.fill(); ctx.stroke();
    }
    ctx.shadowColor = 'rgba(255,205,111,.55)'; ctx.shadowBlur = 13;
    const grad = ctx.createLinearGradient(-18, -13, 18, 13);
    grad.addColorStop(0, '#f9f0c7'); grad.addColorStop(.42, '#d3a85e'); grad.addColorStop(1, '#725b49');
    ctx.fillStyle = grad; ctx.strokeStyle = '#fff1be'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-18, -8); ctx.lineTo(-7, -14); ctx.lineTo(15, -10); ctx.lineTo(19, 6); ctx.lineTo(7, 14); ctx.lineTo(-15, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#8ff4ed'; ctx.beginPath(); ctx.arc(1, 0, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(-1, -2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(94,71,50,.6)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-11, -5); ctx.lineTo(-6, -8); ctx.moveTo(10, 8); ctx.lineTo(14, 5); ctx.stroke();
    ctx.restore();
  }

  function drawParticles() {
    particles.forEach(p => {
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.save(); ctx.globalAlpha = alpha;
      if (p.kind === 'shard') {
        ctx.translate(p.x, p.y); ctx.rotate(p.angle);
        ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.lineTo(p.size * .6, p.size); ctx.lineTo(-p.size * .6, p.size * .5); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 9;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
  }

  function drawCutTrail() {
    if (!pointerDown || pointerPath.length < 2) return;
    const start = pointerPath[0];
    const end = pointerPath[pointerPath.length - 1];
    ctx.save();
    // La línea visible coincide con la línea recta usada por el cálculo del corte.
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y);
    ctx.strokeStyle = 'rgba(69,224,255,.3)'; ctx.lineWidth = 18; ctx.shadowColor = '#58dfff'; ctx.shadowBlur = 18; ctx.stroke();
    ctx.strokeStyle = 'rgba(102,241,255,.95)'; ctx.lineWidth = 4; ctx.shadowBlur = 10; ctx.stroke();
    ctx.strokeStyle = 'rgba(245,255,255,.95)'; ctx.lineWidth = 1.4; ctx.shadowBlur = 0; ctx.stroke();
    if (pointerPos) {
      ctx.fillStyle = '#eaffff'; ctx.shadowColor = '#5feaff'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(pointerPos.x, pointerPos.y, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function render() {
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / W;
    const sy = canvas.height / H;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0) ctx.translate(random(-shake, shake), random(-shake * .55, shake * .55));
    drawBackground();
    drawGoal();

    // El orden separa el hielo del primer plano y deja los personajes por encima.
    iceBodies.forEach(body => drawIce(body));
    Composite.allBodies(engine.world).forEach(body => {
      if (body.gameType === 'ground' || body.gameType === 'boundary') drawGround(body);
    });
    aliens.forEach(drawAlien);
    drawShip();
    drawParticles();
    drawCutTrail();

    if (paused && gameStarted && !levelComplete && !levelFailed && ui.message.classList.contains('hidden')) {
      ctx.fillStyle = 'rgba(3,12,27,.42)';
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(66,220,239,.3)';
      ctx.shadowBlur = 22;
      ctx.fillStyle = '#e9fcff';
      ctx.font = '800 30px Manrope, sans-serif';
      ctx.fillText('PAUSA', W / 2, H / 2 - 2);
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(204,236,247,.76)';
      ctx.font = '10px "DM Mono", monospace';
      ctx.fillText('PULSA EL BOTÓN DE REPRODUCCIÓN PARA CONTINUAR', W / 2, H / 2 + 25);
      ctx.restore();
    }
    ctx.restore();
  }

  function frame(timestamp) {
    const dt = lastTime ? Math.min(timestamp - lastTime, 50) : 16.67;
    lastTime = timestamp;
    if (!paused) updatePhysics(dt);
    updateVisuals(dt);
    render();
    requestAnimationFrame(frame);
  }

  function beginSwipe(event) {
    if (paused || levelComplete || levelFailed || event.button > 0) return;
    event.preventDefault();
    pointerDown = true;
    pointerPath = [worldPoint(event)];
    pointerPos = pointerPath[0];
    try { canvas.setPointerCapture(event.pointerId); } catch (_) {}
  }

  function moveSwipe(event) {
    if (!pointerDown) return;
    event.preventDefault();
    const point = worldPoint(event);
    pointerPos = point;
    const last = pointerPath[pointerPath.length - 1];
    if (dist2(last, point) > 9) pointerPath.push(point);
  }

  function endSwipe(event) {
    if (!pointerDown) return;
    event.preventDefault();
    const end = worldPoint(event);
    if (dist2(pointerPath[pointerPath.length - 1], end) > 4) pointerPath.push(end);
    const path = pointerPath.slice();
    pointerDown = false;
    pointerPos = null;
    performSwipe(path);
    pointerPath = [];
  }

  canvas.addEventListener('pointerdown', beginSwipe);
  canvas.addEventListener('pointermove', moveSwipe);
  canvas.addEventListener('pointerup', endSwipe);
  canvas.addEventListener('pointercancel', endSwipe);
  canvas.addEventListener('contextmenu', event => event.preventDefault());

  $('startButton').addEventListener('click', () => {
    gameStarted = true; paused = false;
    ui.intro.classList.add('hidden');
    ui.pause.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zM15 5h3v14h-3z"/></svg>';
    ui.pause.setAttribute('aria-label', 'Pausar');
    setGameMeta();
    sound('click');
  });

  ui.pause.addEventListener('click', () => {
    if (!gameStarted || levelComplete || levelFailed) return;
    paused = !paused;
    ui.pause.innerHTML = paused
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7V5Z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zM15 5h3v14h-3z"/></svg>';
    ui.pause.setAttribute('aria-label', paused ? 'Reanudar' : 'Pausar');
    showToast(paused ? 'JUEGO EN PAUSA' : 'RESCATE EN CURSO');
    sound('click');
  });

  $('restartButton').addEventListener('click', () => {
    loadLevel(levelIndex, true);
    sound('click');
    showToast('NIVEL REINICIADO');
  });

  ui.sound.addEventListener('click', () => {
    muted = !muted;
    ui.sound.classList.toggle('muted', muted);
    ui.sound.style.opacity = muted ? '.48' : '1';
    ui.sound.setAttribute('aria-label', muted ? 'Activar sonido' : 'Desactivar sonido');
    showToast(muted ? 'SONIDO DESACTIVADO' : 'SONIDO ACTIVADO');
    if (!muted) sound('click');
  });

  document.querySelectorAll('.level-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = Number(tab.dataset.level);
      loadLevel(target, gameStarted);
      sound('click');
    });
  });

  ui.messageButton.addEventListener('click', () => {
    const action = ui.messageButton.dataset.action;
    if (action === 'next') loadLevel(levelIndex + 1, true);
    else if (action === 'retry') loadLevel(levelIndex, true);
    else loadLevel(0, true);
    sound('click');
  });
  $('replayButton').addEventListener('click', () => {
    loadLevel(levelIndex, true);
    sound('click');
  });

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Escape' && gameStarted && !levelComplete && !levelFailed) ui.pause.click();
    if (event.code === 'KeyR') $('restartButton').click();
  });

  // Pequeños destellos en impactos fuertes para que las colisiones tengan respuesta visual.
  Events.on(engine, 'collisionStart', (event) => {
    event.pairs.forEach(pair => {
      const a = pair.bodyA;
      const b = pair.bodyB;
      const moving = a.isStatic ? b : (b.isStatic ? a : (bodySpeed(a) > bodySpeed(b) ? a : b));
      const other = moving === a ? b : a;
      if (!moving || moving.isStatic || moving.rescued || !['ice', 'alien', 'ship'].includes(moving.gameType)) return;
      if (!['ground', 'goal', 'ice', 'boundary'].includes(other.gameType)) return;
      const speed = bodySpeed(moving);
      if (speed < 2.4 || visualTime - (moving.lastImpactTime || 0) < 0.18) return;
      moving.lastImpactTime = visualTime;
      const point = pair.collision && pair.collision.supports && pair.collision.supports[0]
        ? pair.collision.supports[0]
        : moving.position;
      for (let i = 0; i < 4; i++) {
        const angle = random(0, Math.PI * 2);
        const impulse = random(0.5, 1.8);
        particles.push({
          x: point.x, y: point.y, vx: Math.cos(angle) * impulse,
          vy: Math.sin(angle) * impulse - 0.4, size: random(1.5, 3.2),
          life: 15, maxLife: 15, color: '#bff8ff', kind: 'glow', spin: 0, angle: 0
        });
      }
      shake = Math.min(5, shake + speed * 0.12);
    });
  });

  initialiseSnow();
  loadLevel(0, false);
  requestAnimationFrame(frame);
})();
