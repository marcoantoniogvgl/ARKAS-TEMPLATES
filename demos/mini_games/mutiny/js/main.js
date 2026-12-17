/* Arranque del juego. */
(function () {
  if (new URLSearchParams(location.search).get('cover') === '1') {
    document.body.classList.add('cover-mode');
    const cover = document.getElementById('cover-art');
    const map = MT.menuArt.worldMap(520, 185, false);
    map.setAttribute('aria-hidden', 'true');
    cover.appendChild(map);
    return;
  }
  const welcome = document.getElementById('welcome');
  const welcomeStart = document.getElementById('welcome-start');
  const continueToMenu = () => { if (welcome) welcome.hidden = true; };
  if (welcomeStart) welcomeStart.addEventListener('click', continueToMenu);
  document.addEventListener('keydown', (event) => {
    if (!welcome || welcome.hidden || !['Enter', ' ', 'Escape'].includes(event.key)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    continueToMenu();
  }, true);
  if (welcomeStart) welcomeStart.focus({ preventScroll: true });

  if (!window.Phaser) {
    document.getElementById('menu-sub').textContent =
      'No se ha podido cargar Phaser 3. Comprueba tu conexión a internet y recarga la página.';
    return;
  }
  MT.game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: MT.CONFIG.viewW,
    height: MT.CONFIG.viewH,
    pixelArt: true,
    backgroundColor: '#0d1b2a',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    // autoUpdate false: la escena avanza la física a paso fijo
    physics: { default: 'matter', matter: { gravity: { x: 0, y: 1 }, autoUpdate: false, enableSleeping: false, positionIterations: 10, velocityIterations: 8 } },
    scene: [MT.BattleScene],
  });
})();
