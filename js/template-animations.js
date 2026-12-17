/*
 * Animaciones de cambio entre plantillas — ARKAS TEMPLATES
 *
 * Cada plantilla tiene su propia escena (~3 s) construida con objetos
 * JavaScript y la Web Animations API (sin dependencias). La escena se pinta
 * en una capa fija a pantalla completa con una tarjeta central que muestra
 * el nombre de la plantilla, su posición en el catálogo y una barra de carga.
 *
 * USO
 * ---------------------------------------------------------------------------
 *   <script src="js/template-animations.js"></script>
 *
 *   // 1) Reproducir y continuar cuando termine:
 *   TemplateAnimations.play('gimnasio').then(() => { ... });
 *
 *   // 2) Cambiar de demo (SPA): el contenido se cambia justo antes del fundido
 *   TemplateAnimations.play('landing', {
 *     onReveal: () => loadDemo('landing')
 *   });
 *
 *   // 3) Enlaces automáticos: <a href="demos/cv/" data-template="cv">CV</a>
 *   TemplateAnimations.bindLinks();
 *
 * OPCIONES de play(id, opciones)
 *   theme        'light' | 'dark'  (por defecto se detecta: data-theme,
 *                clase .dark o prefers-color-scheme)
 *   name         Texto a mostrar (por defecto el nombre de la plantilla)
 *   index/total  Posición en el catálogo (por defecto según el orden de abajo)
 *   duration     Duración en ms (por defecto 3000)
 *   onReveal     Función llamada justo antes de que la capa se desvanezca.
 *                Si devuelve una promesa, se espera antes del revelado.
 *   exit         false = la capa no se desvanece (útil antes de navegar)
 *   reducedMotion  Forzar el modo reducido (por defecto prefers-reduced-motion)
 *
 * Plantillas: merchandising, restaurante, gimnasio, concesionario, instituto,
 * cursos-online, eventos-conciertos, landing, fondos-animados, mini-juegos, cv.
 *
 * Paleta principal: verde #0b8f5a / #075c3b, dorado #d4af37, fondo #ffffff,
 * texto #101211, superficie #f5f8f6, bordes #e3e8e5.
 * Tema oscuro: fondo #101512, texto #eef4f0, verde #42bd84, dorado #e6c45f.
 * Los acentos de cada plantilla coinciden con js/demo-transition.js.
 */
(function (global) {
  'use strict';

  const DURATION = 3000;
  const EXIT = 450;

  const THEMES = {
    light: {
      bg: '#ffffff', fg: '#101211', muted: '#5b6560', surface: '#f5f8f6',
      border: '#e3e8e5', card: '#ffffff', green: '#0b8f5a', gold: '#d4af37'
    },
    dark: {
      bg: '#101512', fg: '#eef4f0', muted: '#9aa7a0', surface: '#1b241f',
      border: '#26302a', card: '#151c18', green: '#42bd84', gold: '#e6c45f'
    }
  };

  const TEMPLATES = {
    'merchandising':   { name: 'Merchandising',   accent: ['#d6ae54', '#f4dc9a'] },
    'restaurante':     { name: 'Restaurante',     accent: ['#e6a85c', '#f06f4f'] },
    'gimnasio':        { name: 'Gimnasio',        accent: ['#ff704d', '#ffc857'] },
    'concesionario':   { name: 'Concesionario',   accent: ['#df3b3b', '#f4a261'] },
    'instituto':       { name: 'Instituto',       accent: ['#5da5ff', '#d4af37'] },
    'cursos-online':   { name: 'Cursos online',   accent: ['#3d82db', '#36c99b'] },
    'eventos-conciertos': { name: 'Eventos y conciertos', accent: ['#f04b91', '#8057ff'] },
    'landing':         { name: 'Landing page',    accent: ['#9b7bff', '#22d3ee'] },
    'fondos-animados': { name: 'Fondos animados', accent: ['#21d6c2', '#8b5cf6'] },
    'mini-juegos':     { name: 'Mini juegos',     accent: ['#7565f4', '#22d3c5'] },
    'cv':              { name: 'Currículum',      accent: ['#36c98b', '#91e7bb'] }
  };
  const ORDER = [...new Set([
    ...(global.arkasTemplateOrder || []),
    ...Object.keys(TEMPLATES).filter((key) => key !== 'cv')
  ])].filter((key) => key !== 'cv' && TEMPLATES[key]);

  const ALIASES = {
    'fondos': 'fondos-animados', 'fondos_animados': 'fondos-animados',
    'cursos': 'cursos-online', 'cursos_online': 'cursos-online',
    'minijuegos': 'mini-juegos', 'mini_juegos': 'mini-juegos',
    'landing-page': 'landing', 'eventos': 'eventos-conciertos',
    'eventos-y-conciertos': 'eventos-conciertos', 'events': 'eventos-conciertos',
    'curriculum': 'cv', 'currículum': 'cv'
  };

  /* ------------------------------------------------------------------ */
  /* Utilidades                                                          */
  /* ------------------------------------------------------------------ */

  function alpha(hex, a) {
    let h = String(hex).replace('#', '');
    if (h.length === 3) h = h.split('').map((x) => x + x).join('');
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  const pad = (n) => String(n).padStart(2, '0');

  function resolveId(id) {
    const k = String(id || '').trim().toLowerCase();
    return TEMPLATES[k] ? k : (ALIASES[k] || k);
  }

  function isDark(theme) {
    if (theme === 'dark') return true;
    if (theme === 'light') return false;
    const html = document.documentElement;
    const body = document.body;
    const dt = (html.dataset.theme || (body && body.dataset.theme) || '').toLowerCase();
    if (dt) return dt === 'dark';
    if (html.classList.contains('dark') || html.classList.contains('theme-dark') ||
        (body && (body.classList.contains('dark') || body.classList.contains('theme-dark')))) {
      return true;
    }
    return !!(global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function prefersReduced() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ------------------------------------------------------------------ */
  /* Iconos SVG (viewBox 48x48)                                           */
  /* ------------------------------------------------------------------ */

  const BLOB = [
    '..1111..',
    '.111111.',
    '1ee11ee1',
    '1ep11ep1',
    '11111111',
    '11111111',
    '11.11.11',
    '1..11..1'
  ];

  function wheelSpokes() {
    let s = '';
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      s += `<path d="M24 24 L${(24 + Math.cos(ang) * 13).toFixed(2)} ${(24 + Math.sin(ang) * 13).toFixed(2)}" stroke="#7a827e" stroke-width="3" stroke-linecap="round"/>`;
    }
    return s;
  }
  const SPOKES = wheelSpokes();

  const ICONS = {
    book: (a, b) =>
      `<path d="M5 11c7-3 13-2 19 2v27c-6-4-12-5-19-2z" fill="${a}"/>` +
      `<path d="M43 11c-7-3-13-2-19 2v27c6-4 12-5 19-2z" fill="${b}"/>` +
      `<path d="M24 13v27" stroke="rgba(0,0,0,.18)" stroke-width="1.5"/>`,
    cap: (a, b) =>
      `<path d="M24 8 2 18l22 10 22-10z" fill="${a}"/>` +
      `<path d="M12 23v9c0 4 6 7 12 7s12-3 12-7v-9l-12 5z" fill="${a}" opacity=".8"/>` +
      `<path d="M40 19v13" stroke="${b}" stroke-width="2.5"/><circle cx="40" cy="34" r="3" fill="${b}"/>`,
    pencil: (a, b) =>
      `<g transform="rotate(35 24 24)"><rect x="19" y="4" width="10" height="30" rx="2" fill="${b}"/>` +
      `<rect x="19" y="4" width="10" height="6" rx="2" fill="${a}"/><path d="M19 34h10l-5 11z" fill="#f3d9b1"/>` +
      `<path d="M22.6 41.8h2.8L24 45z" fill="#333"/></g>`,
    star: (a) =>
      `<path d="M24 2c2 12 10 20 22 22-12 2-20 10-22 22-2-12-10-20-22-22 12-2 20-10 22-22z" fill="${a}"/>`,
    cloche: (a, b) =>
      `<path d="M6 34a18 18 0 0 1 36 0z" fill="${a}"/><rect x="2" y="34" width="44" height="5" rx="2.5" fill="${b}"/>` +
      `<circle cx="24" cy="13" r="3.5" fill="${b}"/>` +
      `<path d="M14 27a12 12 0 0 1 7-9" stroke="rgba(255,255,255,.6)" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
    cup: (a, b) =>
      `<path d="M8 18h26v12a12 12 0 0 1-12 12h-2A12 12 0 0 1 8 30z" fill="${a}"/>` +
      `<path d="M34 21h3a5 5 0 0 1 0 10h-3" stroke="${a}" stroke-width="3.5" fill="none"/>` +
      `<rect x="5" y="42" width="32" height="3" rx="1.5" fill="${b}"/>`,
    cutlery: (a, b) =>
      `<path d="M14 4v12a4 4 0 0 0 3 4v24h3V20a4 4 0 0 0 3-4V4h-2v10h-1.5V4h-2v10H16V4z" fill="${a}"/>` +
      `<path d="M32 4c-4 3-5 9-5 15 0 3 2 4 4 4v21h3V4z" fill="${b}"/>`,
    leaf: (a, b) =>
      `<path d="M8 40C8 20 20 8 42 6c-2 22-14 34-34 34z" fill="${b}"/>` +
      `<path d="M8 40 30 18" stroke="${a}" stroke-width="2.5" stroke-linecap="round"/>`,
    bag: (a, b) =>
      `<path d="M9 16h30l-3 27H12z" fill="${a}"/>` +
      `<path d="M17 19v-5a7 7 0 0 1 14 0v5" fill="none" stroke="${b}" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M12 22h24" stroke="rgba(255,255,255,.35)" stroke-width="2"/>`,
    tag: (a, b) =>
      `<path d="M4 24 22 6h20v20L24 44z" fill="${a}"/><circle cx="34" cy="14" r="3.5" fill="${b}"/>` +
      `<path d="M14 26l10 10" stroke="rgba(255,255,255,.5)" stroke-width="2.5" stroke-linecap="round"/>`,
    shirt: (a, b) =>
      `<path d="m16 7 8 4 8-4 12 8-7 10-5-3v20H16V22l-5 3-7-10z" fill="${a}"/>` +
      `<path d="m16 7 8 4 8-4M16 22v20m16-20v20" fill="none" stroke="${b}" stroke-width="2"/>`,
    box: (a, b) =>
      `<path d="m5 15 19-9 19 9v22l-19 8-19-8z" fill="${a}"/>` +
      `<path d="m5 15 19 9 19-9M24 24v21M18 9l19 10M30 9 11 19" fill="none" stroke="${b}" stroke-width="2.5" stroke-linejoin="round"/>`,
    plate: (a, b) =>
      `<circle cx="24" cy="24" r="21" fill="${b}"/><circle cx="24" cy="24" r="16" fill="${a}"/>` +
      `<circle cx="24" cy="24" r="11" fill="none" stroke="${b}" stroke-width="1.5"/>`,
    wine: (a, b) =>
      `<path d="M14 5h20v10a10 10 0 0 1-8 9.8V38h8v4H14v-4h8V24.8A10 10 0 0 1 14 15z" fill="${a}"/>` +
      `<path d="M15 13h18" stroke="${b}" stroke-width="2"/>`,
    note: (a, b) =>
      `<path d="M29 5v25a7 7 0 1 1-4-6.3V12l17-4v18a7 7 0 1 1-4-6.3V5z" fill="${a}"/>` +
      `<path d="M29 12 42 9" stroke="${b}" stroke-width="2"/>`,
    cube: (a, b) =>
      `<path d="M24 4 42 14 24 24 6 14z" fill="${b}"/><path d="M6 14l18 10v20L6 34z" fill="${a}"/>` +
      `<path d="M42 14 24 24v20l18-10z" fill="${a}" opacity=".7"/>`,
    hex: (a, b) =>
      `<path d="M24 3 42 13.5v21L24 45 6 34.5v-21z" fill="none" stroke="${a}" stroke-width="3"/>` +
      `<path d="M24 13 33 18v12l-9 5-9-5V18z" fill="${b}"/>`,
    ring: (a, b) =>
      `<circle cx="24" cy="24" r="17" fill="none" stroke="${a}" stroke-width="5" stroke-dasharray="20 7"/>` +
      `<circle cx="24" cy="24" r="6" fill="${b}"/>`,
    dumbbell: (a, b) =>
      `<rect x="3" y="15" width="6" height="18" rx="2" fill="${a}"/><rect x="9" y="10" width="7" height="28" rx="2" fill="${a}"/>` +
      `<rect x="16" y="21.5" width="16" height="5" rx="1" fill="${b}"/>` +
      `<rect x="32" y="10" width="7" height="28" rx="2" fill="${a}"/><rect x="39" y="15" width="6" height="18" rx="2" fill="${a}"/>`,
    bolt: (a, b) =>
      `<path d="M28 2 8 28h14l-4 18 22-28H26z" fill="${b}" stroke="${a}" stroke-width="2" stroke-linejoin="round"/>`,
    wheel: (a) =>
      `<circle cx="24" cy="24" r="22" fill="#1d1f1e"/><circle cx="24" cy="24" r="14" fill="#cfd6d2"/>` +
      SPOKES + `<circle cx="24" cy="24" r="4.5" fill="${a}"/>`,
    play: (a) =>
      `<circle cx="24" cy="24" r="20" fill="${a}"/><path d="M20 15l13 9-13 9z" fill="#fff"/>`,
    check: (a) =>
      `<circle cx="24" cy="24" r="20" fill="${a}"/>` +
      `<path d="M15 24.5l6 6 12-13" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    briefcase: (a, b) =>
      `<rect x="4" y="14" width="40" height="28" rx="5" fill="${a}"/>` +
      `<path d="M17 14v-4a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4" stroke="${a}" stroke-width="3.5" fill="none"/>` +
      `<rect x="4" y="24" width="40" height="3" fill="rgba(0,0,0,.15)"/><rect x="20" y="22" width="8" height="7" rx="2" fill="${b}"/>`,
    coin: (a, b) =>
      `<circle cx="24" cy="24" r="20" fill="${b}"/><circle cx="24" cy="24" r="14" fill="none" stroke="${a}" stroke-width="3"/>` +
      `<rect x="21" y="15" width="6" height="18" rx="2" fill="${a}"/>`,
    blob: (a, b) =>
      BLOB.map((row, y) => row.split('').map((ch, x) => {
        if (ch === '.') return '';
        const col = ch === '1' ? a : ch === 'e' ? b : '#151033';
        return `<rect x="${x * 6}" y="${y * 6}" width="6.3" height="6.3" fill="${col}"/>`;
      }).join('')).join('')
  };

  /* ------------------------------------------------------------------ */
  /* Estilos (se inyectan una sola vez)                                   */
  /* ------------------------------------------------------------------ */

  const CSS = `
.ta-overlay{position:fixed;inset:0;z-index:2147483000;overflow:hidden;background:var(--ta-bg);color:var(--ta-fg);
  font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;pointer-events:all;
  -webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent}
.ta-overlay *{box-sizing:border-box}
.ta-stage{position:absolute;inset:0;overflow:hidden}
.ta-abs{position:absolute;pointer-events:none;will-change:transform,opacity}
.ta-in{width:100%;height:100%}
.ta-in>svg{display:block;width:100%;height:100%;overflow:visible}
.ta-center{position:absolute;inset:0;display:grid;place-items:center;padding:16px;pointer-events:none}
.ta-card{position:relative;width:min(420px,100%);padding:22px 26px 20px;border-radius:18px;background:var(--ta-card);
  border:1px solid var(--ta-border);box-shadow:0 24px 60px -20px rgba(0,0,0,.35),0 2px 8px rgba(0,0,0,.06);overflow:hidden}
.ta-card::before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,var(--ta-a),var(--ta-b))}
.ta-brand{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;letter-spacing:.14em;color:var(--ta-muted)}
.ta-dot{width:8px;height:8px;border-radius:50%;background:var(--ta-green);box-shadow:0 0 0 3px var(--ta-green-soft)}
.ta-name{margin:10px 0 6px;font-size:clamp(28px,7vw,46px);font-weight:800;line-height:1.08;letter-spacing:-.02em;perspective:600px}
.ta-word{display:inline-block;white-space:nowrap;font-weight:inherit}
.ta-name span{display:inline-block;will-change:transform,opacity}
.ta-pos{font-size:13px;color:var(--ta-muted);font-weight:500}
.ta-pos b{color:var(--ta-fg);font-weight:700;font-variant-numeric:tabular-nums}
.ta-bar{margin-top:16px;height:4px;border-radius:4px;background:var(--ta-surface);overflow:hidden}
.ta-bar i{display:block;height:100%;background:linear-gradient(90deg,var(--ta-a),var(--ta-b));transform-origin:left;transform:scaleX(0)}
.ta-glint{position:absolute;top:0;bottom:0;left:0;width:45%;pointer-events:none}
.ta-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;

  function injectStyles() {
    if (document.getElementById('ta-styles')) return;
    const st = document.createElement('style');
    st.id = 'ta-styles';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ------------------------------------------------------------------ */
  /* Contexto de escena: helpers para crear y animar objetos              */
  /* ------------------------------------------------------------------ */

  function makeCtx(stage, W, H, a, b, t, dark, D) {
    const small = W < 640;
    const s = small ? 0.72 : 1;
    const cw = Math.min(420, W - 32);
    const ch = 200;
    const rand = (x, y) => x + Math.random() * (y - x);

    const c = {
      stage, W, H, a, b, t, dark, D, small, s, cw, ch, rand, alpha,
      pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
      n: (k) => Math.max(2, Math.round(k * (small ? 0.55 : 1))),
      A: (node, frames, o) => node.animate(frames, Object.assign({ fill: 'both', easing: 'ease' }, o)),
      el(css, parent) {
        const d = document.createElement('div');
        d.className = 'ta-abs';
        d.style.cssText = css;
        (parent || stage).appendChild(d);
        return d;
      },
      obj(html, x, y, size, parent) {
        const d = c.el(`left:${x}px;top:${y}px;width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px`, parent);
        d.innerHTML = `<div class="ta-in">${html}</div>`;
        d.inner = d.firstChild;
        return d;
      },
      icon(name, c1, c2) {
        return `<svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[name](c1 || a, c2 || b)}</svg>`;
      },
      /* Punto aleatorio que evita la tarjeta central */
      spot(m) {
        const margin = m == null ? 30 : m;
        let x = 0, y = 0;
        for (let i = 0; i < 14; i++) {
          x = rand(0.05, 0.95) * W;
          y = rand(0.07, 0.93) * H;
          if (Math.abs(x - W / 2) > cw / 2 + margin || Math.abs(y - H / 2) > ch / 2 + margin) break;
        }
        return [x, y];
      }
    };
    return c;
  }

  const bob = (c, node, px, dur, delay) =>
    c.A(node, [{ transform: 'translateY(0)' }, { transform: `translateY(${-px}px)` }],
      { duration: dur, delay: delay || 0, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out', fill: 'none' });

  const spin = (c, node, dur, dir) =>
    c.A(node, [{ transform: 'rotate(0deg)' }, { transform: `rotate(${360 * (dir || 1)}deg)` }],
      { duration: dur, iterations: Infinity, easing: 'linear', fill: 'none' });

  /* ------------------------------------------------------------------ */
  /* Escenas                                                              */
  /* Cada escena crea sus objetos y devuelve { variant, cardDelay }       */
  /* ------------------------------------------------------------------ */

  const SCENES = {

    /* Instituto: página que se despliega, cuaderno, libros y birretes al aire */
    instituto(c) {
      const { W, H, a, b, A, rand } = c;

      // Líneas de cuaderno y margen
      const lines = 6, gap = Math.min(64, H / 9), y0 = H / 2 - gap * (lines - 1) / 2;
      for (let i = 0; i < lines; i++) {
        const l = c.el(`left:0;width:100%;top:${y0 + i * gap}px;height:2px;background:${alpha(b, 0.45)};transform-origin:left`);
        A(l, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
          { duration: 900, delay: 1150 + i * 80, easing: 'cubic-bezier(.3,.7,.2,1)' });
      }
      const mg = c.el(`top:0;bottom:0;left:${c.small ? 18 : W * 0.1}px;width:2px;background:${alpha(a, 0.55)};transform-origin:top`);
      A(mg, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 900, delay: 1050, easing: 'cubic-bezier(.3,.7,.2,1)' });

      // Objetos que flotan hacia arriba
      const kinds = ['book', 'cap', 'pencil', 'star', 'book'];
      for (let i = 0; i < c.n(14); i++) {
        const size = rand(28, 56) * c.s;
        const o = c.obj(c.icon(c.pick(kinds)), rand(0.04, 0.96) * W, H + 60, size);
        const sway = rand(20, 60) * (Math.random() < 0.5 ? -1 : 1), rot = rand(-40, 40);
        A(o, [
          { transform: 'translate(0,0) rotate(0deg)', opacity: 0 },
          { opacity: 1, offset: 0.12 },
          { transform: `translate(${sway}px,${-H * 0.55}px) rotate(${rot}deg)`, offset: 0.55 },
          { transform: `translate(${-sway * 0.4}px,${-(H + 140)}px) rotate(${-rot * 1.5}deg)`, opacity: 0.9 }
        ], { duration: rand(2000, 2700), delay: 500 + rand(0, 900), easing: 'cubic-bezier(.3,.2,.4,1)' });
      }

      // Birretes lanzados al aire
      for (let i = 0; i < 3; i++) {
        const dx = (i - 1) * W * 0.18, turn = (i % 2 ? -1 : 1) * rand(360, 600);
        const o = c.obj(c.icon('cap', a, b), W / 2 + (i - 1) * 50, H + 40, 56 * c.s);
        A(o, [
          { transform: 'translate(0,0) rotate(0deg)', easing: 'cubic-bezier(.2,.7,.35,1)' },
          { transform: `translate(${dx}px,${-H * 0.8}px) rotate(${turn}deg)`, offset: 0.5, easing: 'cubic-bezier(.6,0,.85,.4)' },
          { transform: `translate(${dx * 1.7}px,${-H * 0.35}px) rotate(${turn * 2}deg)` }
        ], { duration: 1500, delay: 1050 + i * 130 });
      }

      // Destellos dorados
      for (let i = 0; i < c.n(8); i++) {
        const [x, y] = c.spot();
        const o = c.obj(c.icon('star', b), x, y, rand(10, 22) * c.s);
        A(o, [
          { transform: 'scale(0) rotate(0deg)', opacity: 0 },
          { transform: 'scale(1) rotate(90deg)', opacity: 1 },
          { transform: 'scale(0) rotate(180deg)', opacity: 0 }
        ], { duration: 900, delay: 1300 + rand(0, 1100), iterations: 2, easing: 'ease-in-out' });
      }

      // Franjas que despliegan la página (encima de todo)
      const strips = c.small ? 6 : 9, h = H / strips;
      for (let i = 0; i < strips; i++) {
        const st = c.el(`left:0;right:0;top:${i * h}px;height:${h + 1}px;background:${i % 2 ? a : alpha(a, 0.82)};` +
          `${i % 2 ? `border-bottom:2px solid ${b};` : ''}transform-origin:top`);
        A(st, [
          { transform: 'scaleY(0)', opacity: 1 },
          { transform: 'scaleY(1)', opacity: 1, offset: 0.38 },
          { transform: 'scaleY(1)', opacity: 1, offset: 0.62 },
          { transform: 'scaleY(1) translateY(-35%)', opacity: 0 }
        ], { duration: 1500, delay: i * 45, easing: 'cubic-bezier(.65,0,.35,1)' });
      }

      return { variant: 'unfold', cardDelay: 650 };
    },

    /* Restaurante: fundido cálido, barrido suave, vapor y bokeh */
    restaurante(c) {
      const { W, H, a, b, A, rand } = c;

      const glow = c.el(`inset:0;background:radial-gradient(120% 90% at 50% 70%,${alpha(a, 0.38)},${alpha(b, 0.16)} 45%,transparent 75%)`);
      A(glow, [{ opacity: 0 }, { opacity: 1 }], { duration: 1000, easing: 'ease-out' });

      const bw = Math.max(260, W * 0.55);
      const sweep = c.el(`top:-20%;height:140%;left:0;width:${bw}px;background:linear-gradient(90deg,transparent,${alpha(a, 0.5)},${alpha(b, 0.4)},transparent);filter:blur(28px)`);
      A(sweep, [
        { transform: `translateX(${-bw}px) skewX(-14deg)` },
        { transform: `translateX(${W + bw}px) skewX(-14deg)` }
      ], { duration: 1700, delay: 120, easing: 'cubic-bezier(.45,0,.25,1)' });

      // Bokeh cálido
      for (let i = 0; i < c.n(20); i++) {
        const sz = rand(8, 30) * c.s;
        const d = c.el(`left:${rand(0, W)}px;top:${rand(H * 0.2, H)}px;width:${sz}px;height:${sz}px;border-radius:50%;` +
          `background:${c.pick([a, b, '#ffd9a8'])};filter:blur(${sz > 20 ? 3 : 1}px)`);
        A(d, [
          { transform: 'translateY(0) scale(.4)', opacity: 0 },
          { opacity: 0.75, offset: 0.25 },
          { transform: `translateY(${-rand(80, 220)}px) scale(1)`, opacity: 0 }
        ], { duration: rand(1800, 2700), delay: rand(100, 900), easing: 'ease-out' });
      }

      // Taza humeante sobre la tarjeta
      const cupSize = 64 * c.s;
      const cy = Math.max(120, H / 2 - c.ch / 2 - 44 * c.s);
      const cup = c.obj(c.icon('cup', a, b), W / 2, cy, cupSize);
      A(cup, [
        { transform: 'translateY(30px) scale(.6)', opacity: 0 },
        { transform: 'translateY(-6px) scale(1.05)', opacity: 1, offset: 0.7 },
        { transform: 'none', opacity: 1 }
      ], { duration: 700, delay: 500, easing: 'cubic-bezier(.2,.8,.2,1)' });

      const steamCol = alpha(c.dark ? '#ffffff' : '#8a5a2b', 0.55);
      for (let i = 0; i < 3; i++) {
        const sw = 16 * c.s, sh = 70 * c.s;
        const st = c.el(`left:${W / 2 - 22 * c.s + i * 14 * c.s - sw / 2 + 8 * c.s}px;top:${cy - cupSize * 0.3 - sh}px;width:${sw}px;height:${sh}px`);
        st.innerHTML = `<svg viewBox="0 0 16 70" width="100%" height="100%" style="overflow:visible;display:block">` +
          `<path d="M8 68 C 0 56, 16 46, 8 34 S 0 12, 8 2" fill="none" stroke="${steamCol}" stroke-width="3" stroke-linecap="round" pathLength="100" stroke-dasharray="40 100"/></svg>`;
        const delay = 1000 + i * 180;
        A(st.querySelector('path'), [{ strokeDashoffset: '40' }, { strokeDashoffset: '-100' }],
          { duration: 1300, delay, iterations: 2, easing: 'linear' });
        A(st, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, offset: 0.3 }, { opacity: 0, transform: 'translateY(-18px)' }],
          { duration: 1300, delay, iterations: 2 });
      }

      // Iconos de cocina que aparecen y flotan
      const kinds = ['cloche', 'cutlery', 'leaf', 'cup', 'plate', 'wine', 'plate', 'cloche', 'wine'];
      for (let i = 0; i < c.n(14); i++) {
        const [x, y] = c.spot(40);
        const r = rand(-25, 25);
        const o = c.obj(c.icon(c.pick(kinds), i % 2 ? a : b, i % 2 ? b : a), x, y, rand(34, 58) * c.s);
        A(o, [
          { transform: `scale(0) rotate(${r - 40}deg)`, opacity: 0 },
          { transform: `scale(1.12) rotate(${r + 6}deg)`, opacity: 1, offset: 0.6 },
          { transform: `scale(1) rotate(${r}deg)`, opacity: 1 }
        ], { duration: 800, delay: 450 + i * 120, easing: 'cubic-bezier(.2,.8,.2,1)' });
        bob(c, o.inner, rand(8, 16), rand(900, 1300));
      }

      return { variant: 'blur', cardDelay: 350 };
    },

    /* Merchandising: brillo dorado que revela el escaparate, bolsas y confeti */
    merchandising(c) {
      const { W, H, a, b, A, rand } = c;
      const deep = c.dark ? '#1c160a' : '#2b220d';

      c.el(`inset:0;background:radial-gradient(90% 70% at 50% 40%,${alpha(b, 0.22)},transparent 70%)`);

      // Destellos
      for (let i = 0; i < c.n(22); i++) {
        const o = c.obj(c.icon('star', c.pick([b, '#ffffff', a])), rand(0, W), rand(0, H), rand(10, 28) * c.s);
        A(o, [
          { transform: 'scale(0) rotate(0deg)', opacity: 0 },
          { transform: 'scale(1) rotate(90deg)', opacity: 1, offset: 0.5 },
          { transform: 'scale(0) rotate(180deg)', opacity: 0 }
        ], { duration: rand(700, 1100), delay: 500 + rand(0, 1700), iterations: 2, easing: 'ease-in-out' });
      }

      // Bolsas y etiquetas que caen y se balancean
      const items = c.n(8), gy = H * (c.small ? 0.86 : 0.8);
      for (let i = 0; i < items; i++) {
        const kind = ['bag', 'shirt', 'tag', 'box'][i % 4];
        const o = c.obj(c.icon(kind, i % 2 ? b : a, i % 2 ? a : '#fff8e1'), W * (i + 0.5) / items, gy + rand(-20, 20), rand(44, 62) * c.s);
        A(o, [
          { transform: `translateY(${-H}px)`, easing: 'cubic-bezier(.5,0,.9,.5)' },
          { transform: 'translateY(0)', offset: 0.55, easing: 'ease-out' },
          { transform: 'translateY(-26px)', offset: 0.75, easing: 'ease-in' },
          { transform: 'translateY(0)' }
        ], { duration: 950, delay: 700 + i * 110 });
        o.inner.style.transformOrigin = '50% 0%';
        A(o.inner, [{ transform: 'rotate(-10deg)' }, { transform: 'rotate(10deg)' }],
          { duration: rand(500, 700), direction: 'alternate', iterations: Infinity, easing: 'ease-in-out', fill: 'none' });
      }

      // Prendas y paquetes aparecen como productos destacados alrededor del escaparate
      const products = ['shirt', 'box', 'bag', 'tag'];
      for (let i = 0; i < c.n(10); i++) {
        const [x, y] = c.spot(48);
        const o = c.obj(c.icon(products[i % products.length], i % 2 ? b : a, i % 2 ? a : '#fff8e1'),
          x, y, rand(34, 54) * c.s);
        A(o, [
          { transform: `scale(.35) rotate(${rand(-18, 18)}deg)`, opacity: 0 },
          { transform: `scale(1.08) rotate(${rand(-8, 8)}deg)`, opacity: 1, offset: 0.72 },
          { transform: 'scale(1) rotate(0deg)', opacity: 0.9 }
        ], { duration: 720, delay: 650 + i * 95, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }

      // Confeti dorado
      for (let i = 0; i < c.n(24); i++) {
        const w = rand(5, 9);
        const d = c.el(`left:${rand(0, W)}px;top:-20px;width:${w}px;height:${w * 2}px;border-radius:1px;background:${c.pick([a, b, '#fff3c4'])}`);
        A(d, [
          { transform: 'translate(0,0) rotateZ(0deg) rotateX(0deg)' },
          { transform: `translate(${rand(-60, 60)}px,${H + 40}px) rotateZ(${rand(-540, 540)}deg) rotateX(${rand(360, 900)}deg)` }
        ], { duration: rand(1600, 2400), delay: 900 + rand(0, 900), easing: 'cubic-bezier(.3,.1,.6,1)' });
      }

      // Cortina dorada revelada por el brillo
      const curtain = c.el(`inset:0;background:linear-gradient(135deg,${deep} 0%,#4a3a12 45%,${a} 100%)`);
      A(curtain, [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }],
        { duration: 1100, delay: 300, easing: 'cubic-bezier(.6,0,.3,1)' });

      const sw = Math.max(180, W * 0.22);
      const shineCss = `top:-30%;height:160%;left:0;width:${sw}px;` +
        `background:linear-gradient(90deg,transparent 0%,${alpha(b, 0.85)} 40%,#fffbe8 50%,${alpha(b, 0.85)} 60%,transparent 100%)`;
      const s1 = c.el(shineCss);
      A(s1, [
        { transform: `translateX(${-sw / 2}px) skewX(-18deg)`, opacity: 0 },
        { opacity: 1, offset: 0.06 },
        { transform: `translateX(${W - sw / 2}px) skewX(-18deg)`, opacity: 1 }
      ], { duration: 1100, delay: 300, easing: 'cubic-bezier(.6,0,.3,1)' });
      const s2 = c.el(shineCss + ';opacity:.55');
      A(s2, [
        { transform: `translateX(${-sw}px) skewX(-18deg)` },
        { transform: `translateX(${W + sw}px) skewX(-18deg)` }
      ], { duration: 900, delay: 1900, easing: 'cubic-bezier(.5,0,.3,1)' });

      return { variant: 'shine', cardDelay: 800 };
    },

    /* Eventos y conciertos: focos de escenario, notas y ecualizador */
    'eventos-conciertos'(c) {
      const { W, H, a, b, A, rand } = c;

      const beamCount = c.small ? 2 : 4;
      for (let i = 0; i < beamCount; i++) {
        const fromLeft = i % 2 === 0;
        const beam = c.el(`left:${fromLeft ? W * 0.12 : W * 0.68}px;top:-8%;width:${W * 0.2}px;height:118%;` +
          `background:linear-gradient(180deg,${alpha(i % 2 ? b : a, 0.28)},transparent 82%);` +
          `clip-path:polygon(28% 0,72% 0,100% 100%,0 100%);transform-origin:top center`);
        A(beam, [
          { transform: `rotate(${fromLeft ? -16 : 16}deg)`, opacity: 0.25 },
          { transform: `rotate(${fromLeft ? 13 : -13}deg)`, opacity: 0.8 },
          { transform: `rotate(${fromLeft ? -16 : 16}deg)`, opacity: 0.35 }
        ], { duration: 1300, delay: 500 + i * 90, iterations: 2, easing: 'ease-in-out' });
      }

      const ringSize = Math.min(W, H) * 0.72;
      const ring = c.obj(`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="none" ` +
        `stroke="${a}" stroke-width="1.2" stroke-dasharray="3 5" opacity=".65"/>` +
        `<circle cx="50" cy="50" r="40" fill="none" stroke="${b}" stroke-width=".7" opacity=".55"/></svg>`,
      W / 2, H / 2, ringSize);
      A(ring, [{ transform: 'scale(.72)', opacity: 0 }, { transform: 'scale(1)', opacity: 0.8 }],
        { duration: 950, delay: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
      spin(c, ring.inner, 10000, 1);

      const barCount = c.small ? 16 : 28;
      const gap = c.small ? 4 : 7;
      const barWidth = Math.max(2, Math.min(8, (W * 0.76 - gap * (barCount - 1)) / barCount));
      const totalWidth = barCount * barWidth + (barCount - 1) * gap;
      for (let i = 0; i < barCount; i++) {
        const height = rand(18, 68) * c.s;
        const bar = c.el(`left:${(W - totalWidth) / 2 + i * (barWidth + gap)}px;bottom:${H * 0.09}px;` +
          `width:${barWidth}px;height:${height}px;border-radius:4px 4px 1px 1px;` +
          `background:linear-gradient(180deg,${i % 2 ? b : a},${alpha(i % 2 ? b : a, 0.24)});transform-origin:bottom`);
        A(bar, [
          { transform: 'scaleY(.12)', opacity: 0.3 },
          { transform: `scaleY(${rand(0.55, 1)})`, opacity: 0.9 },
          { transform: 'scaleY(.22)', opacity: 0.45 }
        ], { duration: rand(420, 720), delay: 650 + i * 22, iterations: 3, direction: 'alternate', easing: 'ease-in-out' });
      }

      for (let i = 0; i < c.n(12); i++) {
        const size = rand(24, 42) * c.s;
        const x = rand(W * 0.06, W * 0.94);
        const note = c.obj(c.icon(i % 3 ? 'note' : 'star', i % 2 ? a : b, i % 2 ? b : a),
          x, H + size, size);
        const drift = rand(-80, 80);
        A(note, [
          { transform: 'translate(0,0) rotate(0deg) scale(.5)', opacity: 0 },
          { transform: `translate(${drift * 0.4}px,${-H * 0.45}px) rotate(24deg) scale(1)`, opacity: 0.9, offset: 0.48 },
          { transform: `translate(${drift}px,${-(H + size)}px) rotate(-18deg) scale(.75)`, opacity: 0 }
        ], { duration: rand(1800, 2500), delay: 600 + rand(0, 850), easing: 'ease-out' });
      }

      return { variant: 'zoom', cardDelay: 480 };
    },

    /* Landing: paneles geométricos que se separan, cubos y anillos digitales */
    landing(c) {
      const { W, H, a, b, A, rand } = c;
      const deep = c.dark ? '#1a1433' : '#241a4d';

      const grid = c.el(`left:0;right:0;top:-80px;bottom:0;background-image:linear-gradient(${alpha(b, 0.14)} 1px,transparent 1px),` +
        `linear-gradient(90deg,${alpha(b, 0.14)} 1px,transparent 1px);background-size:40px 40px`);
      A(grid, [{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: 400 });
      A(grid, [{ transform: 'translateY(0)' }, { transform: 'translateY(40px)' }],
        { duration: 900, iterations: Infinity, easing: 'linear', fill: 'none' });

      // Anillos que giran alrededor de la tarjeta
      const R = Math.min(Math.max(W, H) * 0.55, 640);
      [[R, a, '14 10', 1], [R * 0.78, b, '4 12', -1]].forEach(([size, col, dash, dir], i) => {
        const r = c.obj(`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="none" stroke="${col}" ` +
          `stroke-width="${i ? 1.2 : 0.8}" stroke-dasharray="${dash}" opacity=".8"/></svg>`, W / 2, H / 2, size);
        A(r, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
          { duration: 900, delay: 650 + i * 120, easing: 'cubic-bezier(.2,.8,.2,1)' });
        spin(c, r.inner, 6000, dir);
      });

      // Haces de luz
      for (let i = 0; i < c.n(8); i++) {
        const w = rand(80, 220);
        const d = c.el(`left:0;top:${rand(0, H)}px;width:${w}px;height:2px;background:linear-gradient(90deg,transparent,${c.pick([a, b])})`);
        A(d, [
          { transform: `translateX(${-w}px)`, opacity: 0 },
          { opacity: 1, offset: 0.2 },
          { transform: `translateX(${W + w}px)`, opacity: 1 }
        ], { duration: rand(500, 900), delay: 700 + rand(0, 1500), iterations: 2, easing: 'cubic-bezier(.5,0,.5,1)' });
      }

      // Formas geométricas que giran
      const kinds = ['cube', 'hex', 'ring', 'cube'];
      for (let i = 0; i < c.n(10); i++) {
        const [x, y] = c.spot(40);
        const o = c.obj(c.icon(c.pick(kinds), i % 2 ? a : b, i % 2 ? b : a), x, y, rand(34, 64) * c.s);
        A(o, [
          { transform: 'translate(0,0) scale(0)', opacity: 0 },
          { transform: 'translate(0,0) scale(1.18)', opacity: 1, offset: 0.14 },
          { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 0.22 },
          { transform: `translate(${rand(-30, 30)}px,${rand(-40, -15)}px) scale(1)`, opacity: 1 }
        ], { duration: 2600, delay: 550 + i * 70, easing: 'ease-out' });
        spin(c, o.inner, rand(2200, 4200), Math.random() < 0.5 ? 1 : -1);
      }

      // Dos paneles rectangulares se abren desde el centro, sin triángulos
      const panels = [
        ['inset(0 50% 0 0)', a, `translateX(${-W}px)`],
        ['inset(0 0 0 50%)', deep, `translateX(${W}px)`]
      ];
      panels.forEach(([cp, col, to], i) => {
        const p = c.el(`inset:0;background:${col};clip-path:${cp}`);
        A(p, [
          { transform: 'translate(0,0) scale(1)' },
          { transform: 'translate(0,0) scale(1.02)', offset: 0.25 },
          { transform: `${to} scale(1)` }
        ], { duration: 850, delay: 250 + i * 40, easing: 'cubic-bezier(.8,0,.2,1)' });
      });
      const flash = c.el(`inset:0;background:${b}`);
      A(flash, [{ opacity: 0 }, { opacity: 0.45 }, { opacity: 0 }], { duration: 360, delay: 420 });

      return { variant: 'split', cardDelay: 620 };
    },

    /* Gimnasio: franjas diagonales, líneas de velocidad, mancuernas y rayos */
    gimnasio(c) {
      const { W, H, a, b, A, rand } = c;
      const deep = c.dark ? '#1d0f0a' : '#2a140c';

      // Ondas de impacto
      [a, b].forEach((col, i) => {
        const sz = Math.min(W, H) * 0.5;
        const r = c.el(`left:${W / 2 - sz / 2}px;top:${H / 2 - sz / 2}px;width:${sz}px;height:${sz}px;border-radius:50%;border:${6 * c.s}px solid ${col}`);
        A(r, [{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(2.6)', opacity: 0 }],
          { duration: 800, delay: 720 + i * 160, easing: 'cubic-bezier(.1,.7,.3,1)' });
      });

      // Líneas de velocidad diagonales
      for (let i = 0; i < c.n(18); i++) {
        const w = rand(60, 200), y = rand(0, H * 1.3);
        const d = c.el(`left:0;top:0;width:${w}px;height:${rand(2, 4)}px;border-radius:4px;background:${c.pick([a, b, alpha(c.t.fg, 0.5)])}`);
        A(d, [
          { transform: `translate(${-w}px,${y}px) rotate(-22deg)`, opacity: 0 },
          { opacity: 1, offset: 0.2 },
          { transform: `translate(${W + w}px,${y - W * 0.4}px) rotate(-22deg)`, opacity: 0.8 }
        ], { duration: rand(380, 650), delay: rand(500, 2300), iterations: 2, easing: 'cubic-bezier(.6,0,.4,1)' });
      }

      // Mancuernas que entran girando y hacen "repeticiones"
      for (let i = 0; i < c.n(4); i++) {
        const [x, y] = c.spot(40);
        const side = x < W / 2 ? -1 : 1;
        const o = c.obj(c.icon('dumbbell', i % 2 ? a : b, c.t.fg), x, y, rand(56, 80) * c.s);
        A(o, [
          { transform: `translateX(${side * W * 0.6}px) rotate(${side * 200}deg)`, opacity: 0 },
          { transform: 'translateX(0) rotate(-12deg)', opacity: 1, offset: 0.7 },
          { transform: 'translateX(0) rotate(0deg)', opacity: 1 }
        ], { duration: 700, delay: 800 + i * 110, easing: 'cubic-bezier(.2,1.1,.3,1)' });
        A(o.inner, [{ transform: 'translateY(0) scale(1,1)' }, { transform: `translateY(${-16 * c.s}px) scale(1.06,.94)` }],
          { duration: 340, delay: 1500, direction: 'alternate', iterations: Infinity, easing: 'cubic-bezier(.5,0,.5,1)', fill: 'none' });
      }

      // Rayos de energía
      for (let i = 0; i < c.n(7); i++) {
        const [x, y] = c.spot(30);
        const o = c.obj(c.icon('bolt', a, b), x, y, rand(26, 44) * c.s);
        A(o, [
          { transform: 'scale(0) rotate(-20deg)', opacity: 0 },
          { transform: 'scale(1.35) rotate(8deg)', opacity: 1, offset: 0.35 },
          { transform: 'scale(1) rotate(0deg)', opacity: 1, offset: 0.6 },
          { transform: 'scale(.2) rotate(10deg)', opacity: 0 }
        ], { duration: 650, delay: 900 + rand(0, 1300), iterations: 2, easing: 'ease-out' });
      }

      // Franjas diagonales con impulso (encima)
      [a, b, deep, a, b].forEach((col, i) => {
        const w = W * 0.42;
        const s = c.el(`left:${-w * 0.2}px;top:-20%;height:140%;width:${w}px;background:${col}`);
        A(s, [
          { transform: `translate(${-W}px,${H * 0.25}px) skewX(-20deg)` },
          { transform: `translate(${W * 1.4}px,${-H * 0.25}px) skewX(-20deg)` }
        ], { duration: 850, delay: i * 75, easing: 'cubic-bezier(.75,0,.2,1)' });
      });

      return { variant: 'skew', cardDelay: 650 };
    },

    /* Fondos animados: expansión radial por capas, órbitas y trazos ondulados */
    'fondos-animados'(c) {
      const { W, H, a, b, A, rand } = c;

      const base = Math.max(W, H) * 0.35;
      for (let i = 0; i < 6; i++) {
        const col = i % 2 ? b : a;
        const look = i % 3 === 0
          ? `background:radial-gradient(circle,${alpha(col, 0.22)},transparent 70%)`
          : `border:2px solid ${alpha(col, 0.7)}`;
        const r = c.el(`left:${W / 2 - base / 2}px;top:${H / 2 - base / 2}px;width:${base}px;height:${base}px;border-radius:50%;${look}`);
        A(r, [{ transform: 'scale(0)', opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'scale(3.4)', opacity: 0 }],
          { duration: 2300, delay: i * 230, easing: 'cubic-bezier(.2,.6,.3,1)' });
      }

      // Trazos ondulados que se dibujan
      let paths = '';
      for (let i = 0; i < 4; i++) {
        const amp = rand(18, 40), yb = H * (0.2 + i * 0.2), fq = rand(1.5, 3), ph = rand(0, 6);
        let d = `M0 ${yb.toFixed(1)}`;
        for (let x = 0; x <= W + 1; x += W / 40) {
          d += ` L${x.toFixed(1)} ${(yb + Math.sin((x / W) * Math.PI * 2 * fq + ph) * amp).toFixed(1)}`;
        }
        paths += `<path d="${d}" fill="none" stroke="${alpha(i % 2 ? b : a, 0.55)}" stroke-width="2" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>`;
      }
      const wv = c.el('inset:0');
      wv.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block">${paths}</svg>`;
      wv.querySelectorAll('path').forEach((p, i) => {
        A(p, [{ strokeDashoffset: '100' }, { strokeDashoffset: '0', offset: 0.6 }, { strokeDashoffset: '-100' }],
          { duration: 2400, delay: 250 + i * 180, easing: 'cubic-bezier(.4,0,.2,1)' });
      });

      // Órbitas con puntos luminosos
      [[230, 6, 1, 4200], [360, 9, -1, 6000], [500, 12, 1, 8000]].forEach(([dm, k, dir, dur], i) => {
        const size = dm * c.s;
        const o = c.el(`left:${W / 2 - size / 2}px;top:${H / 2 - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;border:1px dashed ${alpha(i % 2 ? b : a, 0.35)}`);
        for (let j = 0; j < k; j++) {
          const dot = document.createElement('i');
          const ds = rand(4, 9) * c.s, col = j % 2 ? a : b;
          dot.style.cssText = `position:absolute;left:50%;top:50%;width:${ds}px;height:${ds}px;margin:${-ds / 2}px 0 0 ${-ds / 2}px;` +
            `border-radius:50%;background:${col};box-shadow:0 0 ${ds * 2}px ${col};transform:rotate(${(360 / k) * j}deg) translateX(${size / 2}px)`;
          o.appendChild(dot);
        }
        A(o, [
          { transform: 'scale(.3) rotate(0deg)', opacity: 0 },
          { transform: `scale(1) rotate(${dir * 60}deg)`, opacity: 1, offset: 0.3 },
          { transform: `scale(1) rotate(${dir * 240}deg)`, opacity: 1 }
        ], { duration: dur * 0.75, delay: 300 + i * 180, easing: 'cubic-bezier(.3,.3,.4,1)' });
      });

      // Partículas sutiles que se dispersan
      for (let i = 0; i < c.n(34); i++) {
        const x = rand(0, W), y = rand(0, H), sz = rand(2, 5);
        const ang = Math.atan2(y - H / 2, x - W / 2), dist = rand(30, 90);
        const d = c.el(`left:${x}px;top:${y}px;width:${sz}px;height:${sz}px;border-radius:50%;background:${c.pick([a, b, c.t.fg])}`);
        A(d, [
          { transform: 'translate(0,0) scale(0)', opacity: 0 },
          { transform: 'translate(0,0) scale(1)', opacity: 0.9, offset: 0.3 },
          { transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist}px) scale(.6)`, opacity: 0 }
        ], { duration: rand(1400, 2200), delay: rand(200, 1200), easing: 'ease-out' });
      }

      return { variant: 'zoom', cardDelay: 450 };
    },

    /* Concesionario: reflejo sobre la carrocería, coche, velocímetro y velocidad */
    concesionario(c) {
      const { W, H, a, b, A, rand } = c;
      const deep = c.dark ? '#160909' : '#2a1010';

      // Líneas de velocidad en el mismo sentido que el coche
      for (let i = 0; i < c.n(22); i++) {
        const w = rand(60, 280);
        const d = c.el(`left:0;top:${rand(0, H)}px;width:${w}px;height:${rand(1.5, 3)}px;border-radius:3px;` +
          `background:linear-gradient(90deg,${c.pick([a, b, alpha(c.t.fg, 0.6)])},transparent)`);
        A(d, [
          { transform: `translateX(${-w}px)`, opacity: 0 },
          { opacity: 1, offset: 0.15 },
          { transform: `translateX(${W}px)`, opacity: 1 }
        ], { duration: rand(320, 600), delay: 700 + rand(0, 1800), iterations: 3, easing: 'linear' });
      }

      // Velocímetro
      const g = c.small ? 92 : 130;
      const gauge = c.obj(
        `<div style="position:relative;width:100%;height:100%">` +
        `<svg viewBox="0 0 100 100" style="display:block;width:100%;height:100%">` +
        `<circle cx="50" cy="50" r="47" fill="${c.t.card}" stroke="${c.t.border}" stroke-width="1.5"/>` +
        `<circle cx="50" cy="50" r="38" fill="none" stroke="${alpha(c.t.fg, 0.12)}" stroke-width="6" stroke-linecap="round" stroke-dasharray="159.2 238.8" transform="rotate(150 50 50)"/>` +
        `<circle class="ta-arc" cx="50" cy="50" r="38" fill="none" stroke="${a}" stroke-width="6" stroke-linecap="round" stroke-dasharray="159.2 238.8" stroke-dashoffset="159.2" transform="rotate(150 50 50)"/>` +
        `</svg>` +
        `<div class="ta-needle" style="position:absolute;left:50%;top:16%;width:3px;height:34%;margin-left:-1.5px;border-radius:3px;background:${c.t.fg};transform-origin:50% 100%"></div>` +
        `<div style="position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:${b}"></div></div>`,
        W - g * 0.75, g * 0.8, g);
      A(gauge, [{ transform: 'scale(0) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }],
        { duration: 600, delay: 500, easing: 'cubic-bezier(.2,.8,.2,1)' });
      const L = 159.2, off = (deg) => String((L * (1 - (deg + 120) / 240)).toFixed(1));
      const steps = [-120, 118, 95, 105, 100], offs = [0, 0.45, 0.6, 0.75, 1];
      A(gauge.querySelector('.ta-needle'), steps.map((d, i) => ({ transform: `rotate(${d}deg)`, offset: offs[i] })),
        { duration: 1800, delay: 700, easing: 'cubic-bezier(.3,.6,.3,1)' });
      A(gauge.querySelector('.ta-arc'), steps.map((d, i) => ({ strokeDashoffset: off(d), offset: offs[i] })),
        { duration: 1800, delay: 700, easing: 'cubic-bezier(.3,.6,.3,1)' });

      // El frontal apunta a la derecha y el coche avanza en esa misma dirección
      const cw = 190 * c.s, chh = cw * 50 / 120, cy = H * (c.small ? 0.84 : 0.8);
      const car = c.el(`left:0;top:${cy - chh / 2}px;width:${cw}px;height:${chh}px`);
      car.innerHTML = `<div class="ta-in" style="position:relative"><svg viewBox="0 0 120 50">` +
        `<g transform="translate(120 0) scale(-1 1)">` +
        `<ellipse cx="60" cy="47" rx="54" ry="3" fill="rgba(0,0,0,.25)"/>` +
        `<path d="M4 38 L6 29 Q8 24 16 23 L34 21 L48 11 Q52 8 60 8 L82 8 Q88 8 92 12 L102 21 L112 24 Q117 26 117 31 L117 38 Z" fill="${a}"/>` +
        `<path d="M51 13 Q54 11 60 11 L80 11 Q85 11 88 14 L94 21 L42 21 Z" fill="rgba(255,255,255,.55)"/>` +
        `<path d="M8 31 L116 31" stroke="rgba(255,255,255,.35)" stroke-width="1.2"/>` +
        `<rect x="108" y="26" width="8" height="3.5" rx="1.75" fill="${b}"/>` +
        `<rect x="4" y="30" width="5" height="3" rx="1.5" fill="#ffd2c2"/></g></svg></div>`;
      const body = car.firstChild;
      [28, 94].forEach((px) => {
        const w = c.obj(c.icon('wheel', b), cw * px / 120, chh * 38 / 50, cw * 21 / 120, body);
        spin(c, w.inner, 260);
      });
      A(car, [
        { transform: `translateX(${-cw - 40}px)`, easing: 'cubic-bezier(.15,.7,.3,1)' },
        { transform: `translateX(${W / 2 - cw / 2}px)`, offset: 0.45 },
        { transform: `translateX(${W / 2 - cw / 2 + 10}px)`, offset: 0.6, easing: 'cubic-bezier(.7,0,.9,.6)' },
        { transform: `translateX(${W + 60}px)` }
      ], { duration: 2300, delay: 600 });
      A(body, [{ transform: 'translateY(0) rotate(0deg)' }, { transform: 'translateY(-2px) rotate(-.6deg)' }],
        { duration: 180, direction: 'alternate', iterations: Infinity, fill: 'none' });

      // Carrocería + reflejos de luz (encima)
      const paint = c.el(`inset:0;background:linear-gradient(115deg,${deep} 0%,${a} 48%,#7a1c1c 62%,${deep} 100%)`);
      A(paint, [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }],
        { duration: 600, delay: 520, easing: 'cubic-bezier(.7,0,.3,1)' });
      const streak = (delay, dur, op) => {
        const sw = Math.max(90, W * 0.08);
        const s = c.el(`top:-20%;height:140%;left:0;width:${sw}px;background:linear-gradient(90deg,transparent,rgba(255,255,255,${op}),transparent);filter:blur(4px)`);
        A(s, [
          { transform: `translateX(${-sw / 2}px) skewX(-28deg)`, opacity: 0 },
          { opacity: 1, offset: 0.05 },
          { transform: `translateX(${W - sw / 2}px) skewX(-28deg)`, opacity: 1 }
        ], { duration: dur, delay, easing: 'cubic-bezier(.7,0,.3,1)' });
      };
      streak(120, 420, 0.45);
      streak(520, 600, 0.9);
      streak(1750, 450, 0.6);

      return { variant: 'dash', cardDelay: 700 };
    },

    /* Cursos online: tarjetas escalonadas, iconos que saltan y cursor que hace clic */
    'cursos-online'(c) {
      const { W, H, a, b, A, rand } = c;
      const cols = c.small ? 3 : 5, rows = c.small ? 5 : 3, gap = c.small ? 10 : 18;
      const cwid = (W - gap * (cols + 1)) / cols, chgt = (H - gap * (rows + 1)) / rows;
      const centers = [];

      for (let r = 0; r < rows; r++) {
        for (let k = 0; k < cols; k++) {
          const x = gap + k * (cwid + gap), y = gap + r * (chgt + gap);
          const col = (r + k) % 2 ? a : b;
          const card = c.el(`left:${x}px;top:${y}px;width:${cwid}px;height:${chgt}px;border-radius:14px;background:${c.t.card};` +
            `border:1px solid ${c.t.border};overflow:hidden;box-shadow:0 8px 24px -14px rgba(0,0,0,.3)`);
          card.innerHTML = `<div style="height:38%;background:linear-gradient(135deg,${alpha(col, 0.9)},${alpha(col, 0.5)})"></div>` +
            `<div style="padding:10px 12px"><div style="height:7px;width:70%;border-radius:4px;background:${c.t.border};margin-bottom:7px"></div>` +
            `<div style="height:7px;width:45%;border-radius:4px;background:${c.t.border}"></div>` +
            `<div style="margin-top:10px;height:5px;border-radius:4px;background:${c.t.surface};overflow:hidden">` +
            `<i style="display:block;height:100%;width:${rand(35, 95)}%;background:${col};transform-origin:left"></i></div></div>`;
          const idx = r * cols + k;
          A(card, [
            { transform: 'translateY(26px) scale(.94)', opacity: 0 },
            { transform: 'translateY(-4px) scale(1.01)', opacity: 1, offset: 0.7 },
            { transform: 'none', opacity: 1 }
          ], { duration: 560, delay: 120 + idx * 55, easing: 'cubic-bezier(.2,.8,.2,1)' });
          A(card.querySelector('i'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
            { duration: 900, delay: 600 + idx * 55, easing: 'cubic-bezier(.3,.7,.2,1)' });
          centers.push([x + cwid / 2, y + chgt / 2]);
        }
      }

      const free = centers
        .filter(([x, y]) => Math.abs(x - W / 2) > c.cw / 2 + 20 || Math.abs(y - H / 2) > c.ch / 2 + 20)
        .sort(() => Math.random() - 0.5);

      // Iconos que saltan desde las tarjetas
      const kinds = ['play', 'check', 'book', 'cap'];
      const nIcons = Math.min(free.length, c.n(7));
      for (let i = 0; i < nIcons; i++) {
        const [x, y] = free[i];
        const o = c.obj(c.icon(kinds[i % 4], i % 2 ? a : b, i % 2 ? b : a), x + rand(-20, 20), y - chgt * 0.15, rand(36, 52) * c.s);
        A(o, [
          { transform: 'translateY(20px) scale(0) rotate(-30deg)', opacity: 0 },
          { transform: 'translateY(-14px) scale(1.25) rotate(8deg)', opacity: 1, offset: 0.6 },
          { transform: 'translateY(0) scale(1) rotate(0deg)', opacity: 1 }
        ], { duration: 650, delay: 1000 + i * 150, easing: 'cubic-bezier(.2,.8,.2,1)' });
        bob(c, o.inner, 8, 700, 1700);
      }

      // Cursor que recorre tarjetas y hace clic
      const pts = free.slice(nIcons, nIcons + 3);
      if (pts.length >= 2) {
        const sz = 30 * c.s, ease = 'cubic-bezier(.4,0,.2,1)';
        const cur = c.obj(`<svg viewBox="0 0 48 48"><path d="M10 6 L38 26 L25 28 L32 42 L26 45 L19 31 L10 40 Z" fill="${c.t.fg}" ` +
          `stroke="${c.t.card}" stroke-width="2.5" stroke-linejoin="round"/></svg>`, 0, 0, sz);
        const fr = [{ transform: `translate(${W + 40}px,${H + 40}px)`, easing: ease }];
        const segs = pts.length * 2 + 1, start = 900, dur = 2000;
        pts.forEach(([x, y], i) => {
          const o1 = (i * 2 + 1) / segs, o2 = (i * 2 + 2) / segs, mid = (o1 + o2) / 2;
          fr.push({ transform: `translate(${x}px,${y}px) scale(1)`, offset: o1, easing: ease });
          fr.push({ transform: `translate(${x}px,${y}px) scale(.8)`, offset: mid, easing: ease });
          fr.push({ transform: `translate(${x}px,${y}px) scale(1)`, offset: o2, easing: ease });
          const rp = c.el(`left:${x - 20}px;top:${y - 20}px;width:40px;height:40px;border-radius:50%;border:2px solid ${i % 2 ? a : b}`);
          A(rp, [{ transform: 'scale(.2)', opacity: 0.9 }, { transform: 'scale(2.2)', opacity: 0 }],
            { duration: 600, delay: start + dur * mid, easing: 'ease-out' });
        });
        const [lx, ly] = pts[pts.length - 1];
        fr.push({ transform: `translate(${lx}px,${ly}px) scale(1)`, offset: 1 });
        A(cur, fr, { duration: dur, delay: start });
      }

      return { variant: 'rise', cardDelay: 600 };
    },

    /* Mini juegos: barrido de píxeles, criaturas saltarinas, monedas y puntuaciones */
    'mini-juegos'(c) {
      const { W, H, a, b, A, rand } = c;
      const deep = c.dark ? '#151033' : '#1d1748';

      // Monedas giratorias
      for (let i = 0; i < c.n(8); i++) {
        const [x, y] = c.spot(30);
        const o = c.obj(c.icon('coin', a, b), x, y, rand(26, 40) * c.s);
        A(o, [
          { transform: 'translateY(20px) scale(0)', opacity: 0 },
          { transform: 'translateY(-10px) scale(1.2)', opacity: 1, offset: 0.3 },
          { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.45 },
          { transform: `translateY(${-rand(20, 50)}px) scale(1)`, opacity: 1 }
        ], { duration: 2000, delay: 700 + i * 90, easing: 'ease-out' });
        A(o.inner, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.1)' }, { transform: 'scaleX(1)' }],
          { duration: 600, iterations: Infinity, easing: 'linear', fill: 'none' });
      }

      // Criaturas pixeladas que cruzan saltando
      for (let i = 0; i < c.n(5); i++) {
        const sz = rand(36, 54) * c.s;
        const y = Math.random() < 0.5 ? rand(H * 0.08, H * 0.25) : rand(H * 0.72, H * 0.92);
        const dir = i % 2 ? 1 : -1;
        const o = c.obj(c.icon('blob', i % 2 ? a : b, '#ffffff'), 0, y, sz);
        A(o, [{ transform: `translateX(${dir > 0 ? -60 : W + 60}px)` }, { transform: `translateX(${dir > 0 ? W + 60 : -60}px)` }],
          { duration: rand(2200, 3000), delay: 500 + rand(0, 700), easing: 'linear' });
        A(o.inner, [
          { transform: 'translateY(0) scale(1.1,.9)' },
          { transform: `translateY(${-28 * c.s}px) scale(.95,1.05)`, offset: 0.5 },
          { transform: 'translateY(0) scale(1.1,.9)' }
        ], { duration: 420, iterations: Infinity, easing: 'ease-in-out', fill: 'none' });
      }

      // Textos de puntuación
      const words = ['+100', '+250', 'COMBO!', '1UP', '+50', 'LEVEL UP'];
      for (let i = 0; i < c.n(6); i++) {
        const [x, y] = c.spot(40);
        const d = c.el(`left:${x}px;top:${y}px;font:800 ${Math.round(16 * c.s + 4)}px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;` +
          `color:${i % 2 ? a : b};text-shadow:2px 2px 0 ${deep};white-space:nowrap`);
        d.textContent = words[i % words.length];
        A(d, [
          { transform: 'translate(-50%,0) scale(.4)', opacity: 0 },
          { transform: 'translate(-50%,-10px) scale(1.25)', opacity: 1, offset: 0.3 },
          { transform: 'translate(-50%,-50px) scale(1)', opacity: 0 }
        ], { duration: 1000, delay: 1100 + i * 230, easing: 'steps(8,end)' });
      }

      // Bloques de píxeles que desaparecen en diagonal (encima)
      const bs = Math.max(44, Math.ceil(W / 22));
      const cols = Math.ceil(W / bs), rows = Math.ceil(H / bs);
      const palette = [a, b, deep, deep, alpha(a, 0.8)];
      for (let r = 0; r < rows; r++) {
        for (let k = 0; k < cols; k++) {
          const d = c.el(`left:${k * bs}px;top:${r * bs}px;width:${bs + 1}px;height:${bs + 1}px;background:${c.pick(palette)};will-change:auto`);
          A(d, [{ transform: 'scale(1)' }, { transform: 'scale(1)', offset: 0.2 }, { transform: 'scale(0)' }],
            { duration: 420, delay: 200 + (k + r) * 28 + rand(0, 60), easing: 'steps(5,end)' });
        }
      }

      return { variant: 'pixel', cardDelay: 700 };
    },

    /* Currículum: fundido limpio, hojas que suben y se escriben solas */
    cv(c) {
      const { W, H, a, b, A, rand } = c;

      const soft = c.el(`inset:0;background:linear-gradient(180deg,${alpha(a, 0.14)},transparent 55%),` +
        `radial-gradient(70% 50% at 50% 100%,${alpha(b, 0.18)},transparent 70%)`);
      A(soft, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' });

      // Hojas de CV
      const sw = 140 * c.s, sh = sw * 1.32;
      const spots = c.small
        ? [[W * 0.24, H * 0.17], [W * 0.76, H * 0.83], [W * 0.8, H * 0.16]]
        : [[W / 2 - c.cw / 2 - sw * 0.8, H / 2 - 20], [W / 2 + c.cw / 2 + sw * 0.8, H / 2 + 30], [W / 2 + c.cw / 2 + sw * 0.2, H * 0.2]];
      spots.forEach(([x0, y], i) => {
        const x = Math.min(W - sw / 2 - 10, Math.max(sw / 2 + 10, x0));
        const r = [-6, 5, -3][i];
        const s = c.el(`left:${x - sw / 2}px;top:${y - sh / 2}px;width:${sw}px;height:${sh}px;border-radius:10px;background:${c.t.card};` +
          `border:1px solid ${c.t.border};box-shadow:0 18px 40px -18px rgba(0,0,0,.35);padding:${14 * c.s}px;overflow:hidden`);
        let html = `<div style="display:flex;gap:8px;align-items:center;margin-bottom:12px">` +
          `<span style="width:${26 * c.s}px;height:${26 * c.s}px;border-radius:50%;background:${a};flex:none"></span>` +
          `<span class="tl" style="height:7px;flex:1;border-radius:4px;background:${b}"></span></div>`;
        for (let k = 0; k < 6; k++) {
          html += `<div class="tl" style="height:5px;width:${k % 3 === 2 ? 55 : Math.round(rand(70, 100))}%;border-radius:3px;` +
            `background:${k === 3 ? alpha(a, 0.6) : c.t.border};margin-bottom:${k === 2 ? 12 : 7}px"></div>`;
        }
        s.innerHTML = html;
        A(s, [
          { transform: `translateY(50px) rotate(${r * 2}deg)`, opacity: 0 },
          { transform: `translateY(0) rotate(${r}deg)`, opacity: 1, offset: 0.35 },
          { transform: `translateY(-14px) rotate(${r * 0.6}deg)`, opacity: 1 }
        ], { duration: 2400, delay: 250 + i * 160, easing: 'cubic-bezier(.2,.7,.2,1)' });
        s.querySelectorAll('.tl').forEach((l, k) => {
          l.style.transformOrigin = 'left';
          A(l, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
            { duration: 500, delay: 700 + i * 160 + k * 90, easing: 'cubic-bezier(.3,.7,.2,1)' });
        });
      });

      // Iconos profesionales discretos
      const kinds = ['check', 'briefcase', 'star', 'check'];
      for (let i = 0; i < c.n(7); i++) {
        const [x, y] = c.spot(40);
        const o = c.obj(c.icon(kinds[i % 4], a, b), x, y, rand(22, 36) * c.s);
        A(o, [
          { transform: 'translateY(24px) scale(.6)', opacity: 0 },
          { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.3 },
          { transform: 'translateY(-30px) scale(1)', opacity: 0 }
        ], { duration: 2200, delay: 500 + i * 170, easing: 'cubic-bezier(.2,.7,.3,1)' });
      }

      return { variant: 'rise', cardDelay: 350 };
    },

    /* Genérica (ids desconocidos): verde y dorado ARKAS */
    generic(c) {
      const { W, H, a, b, A, rand } = c;
      for (let i = 0; i < c.n(18); i++) {
        const o = c.obj(c.icon(i % 3 ? 'star' : 'ring', i % 2 ? a : b, b), rand(0, W), H + 40, rand(14, 34) * c.s);
        A(o, [
          { transform: 'translateY(0) rotate(0deg)', opacity: 0 },
          { opacity: 1, offset: 0.2 },
          { transform: `translateY(${-H - 80}px) rotate(${rand(-180, 180)}deg)`, opacity: 0.8 }
        ], { duration: rand(1800, 2600), delay: rand(0, 900), easing: 'cubic-bezier(.3,.2,.4,1)' });
      }
      return { variant: 'rise', cardDelay: 250 };
    }
  };

  /* ------------------------------------------------------------------ */
  /* Tarjeta central (nombre + posición + barra de carga)                 */
  /* ------------------------------------------------------------------ */

  const VARIANTS = {
    rise: {
      card: [{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }],
      letter: [{ opacity: 0, transform: 'translateY(.5em)' }, { opacity: 1, transform: 'none' }]
    },
    unfold: {
      card: [{ opacity: 0, transform: 'perspective(800px) rotateX(-70deg)' }, { opacity: 1, transform: 'perspective(800px) rotateX(0deg)' }],
      letter: [{ opacity: 0, transform: 'translateY(-.6em) rotateX(90deg)' }, { opacity: 1, transform: 'none' }]
    },
    blur: {
      card: [{ opacity: 0, filter: 'blur(12px)', transform: 'scale(1.04)' }, { opacity: 1, filter: 'blur(0px)', transform: 'scale(1)' }],
      letter: [{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)' }],
      dur: 900
    },
    shine: {
      card: [{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'scale(1)' }],
      letter: [{ opacity: 0, transform: 'translateY(.4em)' }, { opacity: 1, transform: 'none' }]
    },
    split: {
      card: [{ opacity: 0, clipPath: 'inset(0 50% 0 50% round 18px)' }, { opacity: 1, clipPath: 'inset(0 0 0 0 round 18px)' }],
      letter: [{ opacity: 0, transform: 'translateX(-.5em) skewX(-20deg)' }, { opacity: 1, transform: 'none' }],
      easing: 'cubic-bezier(.8,0,.2,1)'
    },
    skew: {
      card: [
        { opacity: 0, transform: 'translate(-120px,40px) skewX(-18deg)' },
        { opacity: 1, transform: 'translate(8px,-3px) skewX(4deg)', offset: 0.7 },
        { opacity: 1, transform: 'none' }
      ],
      letter: [{ opacity: 0, transform: 'translateX(-.6em) skewX(-20deg)' }, { opacity: 1, transform: 'none' }],
      dur: 550, easing: 'cubic-bezier(.2,.9,.3,1)'
    },
    zoom: {
      card: [{ opacity: 0, transform: 'scale(1.4)', filter: 'blur(10px)' }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' }],
      letter: [{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, transform: 'scale(1)' }],
      dur: 900
    },
    dash: {
      card: [
        { opacity: 0, transform: 'translateX(-60vw) skewX(-25deg)' },
        { opacity: 1, transform: 'translateX(10px) skewX(6deg)', offset: 0.75 },
        { opacity: 1, transform: 'none' }
      ],
      letter: [{ opacity: 0, transform: 'translateX(-.8em)' }, { opacity: 1, transform: 'none' }],
      dur: 650, easing: 'cubic-bezier(.2,.9,.25,1)'
    },
    pop: {
      card: [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.06)', offset: 0.7 }, { opacity: 1, transform: 'scale(1)' }],
      letter: [{ transform: 'scale(0)' }, { transform: 'scale(1.3)', offset: 0.6 }, { transform: 'scale(1)' }]
    },
    pixel: {
      card: [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.06)', offset: 0.7 }, { opacity: 1, transform: 'scale(1)' }],
      letter: [{ opacity: 0, transform: 'translateY(-.5em)' }, { opacity: 1, transform: 'none' }],
      easing: 'steps(6,end)', lease: 'steps(3,end)'
    }
  };

  function buildLabel(c, overlay, info, variant, delay, reduced) {
    const wrap = document.createElement('div');
    wrap.className = 'ta-center';
    const card = document.createElement('div');
    card.className = 'ta-card';

    const idx = Number(info.index), total = Number(info.total);
    const pos = info.positionText ||
      (idx > 0 && total > 0 ? `Plantilla <b>${pad(idx)}</b> de ${pad(total)}` : 'Cargando plantilla');
    card.innerHTML = `<div class="ta-brand"><span class="ta-dot"></span>ARKAS TEMPLATES</div>` +
      `<div class="ta-name" aria-hidden="true"></div><div class="ta-pos">${pos}</div><div class="ta-bar"><i></i></div>`;

    const nameEl = card.querySelector('.ta-name');
    // Letras agrupadas por palabra para que el salto de l\u00ednea no parta palabras
    String(info.name).split(' ').forEach((word, wi) => {
      if (wi > 0) nameEl.appendChild(document.createTextNode(' '));
      const w = document.createElement('b');
      w.className = 'ta-word';
      Array.from(word).forEach((ch) => {
        const s = document.createElement('span');
        s.textContent = ch;
        w.appendChild(s);
      });
      nameEl.appendChild(w);
    });

    wrap.appendChild(card);
    overlay.appendChild(wrap);
    const bar = card.querySelector('.ta-bar i');

    if (reduced) {
      card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: 'both' });
      bar.style.transform = 'scaleX(1)';
      return;
    }

    const v = VARIANTS[variant] || VARIANTS.rise;
    const easing = v.easing || 'cubic-bezier(.2,.8,.2,1)';
    card.animate(v.card, { duration: v.dur || 700, delay, fill: 'both', easing });
    nameEl.querySelectorAll('span').forEach((s, i) => {
      s.animate(v.letter, { duration: 520, delay: delay + 150 + i * 35, fill: 'both', easing: v.lease || easing });
    });
    bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
      duration: Math.max(600, c.D - EXIT - delay - 100), delay: delay + 100, fill: 'both', easing: 'cubic-bezier(.4,0,.2,1)'
    });

    if (variant === 'shine') {
      const gl = document.createElement('div');
      gl.className = 'ta-glint';
      gl.style.background = `linear-gradient(100deg,transparent,${alpha(c.b, 0.55)},transparent)`;
      card.appendChild(gl);
      gl.animate([{ transform: 'translateX(-120%) skewX(-20deg)' }, { transform: 'translateX(320%) skewX(-20deg)' }],
        { duration: 900, delay: delay + 500, fill: 'both', easing: 'cubic-bezier(.5,0,.3,1)' });
    }
  }

  /* ------------------------------------------------------------------ */
  /* API pública                                                          */
  /* ------------------------------------------------------------------ */

  let active = null;

  function cancel() {
    if (active) active.cancel();
  }

  function play(id, opts) {
    opts = opts || {};
    cancel();
    injectStyles();

    const key = resolveId(id);
    const tpl = TEMPLATES[key];
    const dark = isDark(opts.theme);
    const t = THEMES[dark ? 'dark' : 'light'];
    const accent = opts.accent || (tpl ? tpl.accent : [t.green, t.gold]);
    const reduced = opts.reducedMotion != null ? !!opts.reducedMotion : prefersReduced();
    const D = reduced ? 1100 : (opts.duration || DURATION);
    const name = opts.name || (tpl ? tpl.name : 'ARKAS');
    const index = opts.index != null ? opts.index : (tpl && ORDER.includes(key) ? ORDER.indexOf(key) + 1 : 0);
    const total = opts.total != null ? opts.total : ORDER.length;
    const positionText = key === 'cv' && opts.index == null ? 'Perfil profesional' : '';

    const overlay = document.createElement('div');
    overlay.className = 'ta-overlay';
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-live', 'polite');
    overlay.dataset.template = key;
    const vars = {
      '--ta-bg': t.bg, '--ta-fg': t.fg, '--ta-muted': t.muted, '--ta-surface': t.surface,
      '--ta-border': t.border, '--ta-card': t.card, '--ta-green': t.green,
      '--ta-green-soft': alpha(t.green, 0.18), '--ta-a': accent[0], '--ta-b': accent[1]
    };
    Object.keys(vars).forEach((k) => overlay.style.setProperty(k, vars[k]));

    const sr = document.createElement('span');
    sr.className = 'ta-sr';
    sr.textContent = `Cargando plantilla ${name}`;
    overlay.appendChild(sr);

    const stage = document.createElement('div');
    stage.className = 'ta-stage';
    stage.setAttribute('aria-hidden', 'true');
    overlay.appendChild(stage);
    document.body.appendChild(overlay);

    const W = global.innerWidth || document.documentElement.clientWidth;
    const H = global.innerHeight || document.documentElement.clientHeight;
    const c = makeCtx(stage, W, H, accent[0], accent[1], t, dark, D);

    let conf = { variant: 'rise', cardDelay: 150 };
    if (!reduced) {
      const scene = SCENES[key] || SCENES.generic;
      try {
        conf = Object.assign(conf, scene(c) || {});
      } catch (err) {
        console.error('[TemplateAnimations]', err);
      }
    }
    buildLabel(c, overlay, { name, index, total, positionText }, conf.variant, conf.cardDelay, reduced);
    overlay.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 250 : 160, fill: 'both' });

    return new Promise((resolve) => {
      const handle = { timers: [], settled: false };
      const finish = () => {
        if (handle.settled) return;
        handle.settled = true;
        resolve(true);
        if (opts.exit !== false) {
          overlay.remove();
          if (active === handle) active = null;
        }
      };
      handle.cancel = () => {
        handle.timers.forEach(clearTimeout);
        overlay.remove();
        if (!handle.settled) { handle.settled = true; resolve(false); }
        if (active === handle) active = null;
      };
      active = handle;

      handle.timers.push(setTimeout(() => {
        let revealResult;
        if (typeof opts.onReveal === 'function') {
          try { revealResult = opts.onReveal(); } catch (err) { console.error('[TemplateAnimations]', err); }
        }

        Promise.resolve(revealResult)
          .catch((err) => { console.error('[TemplateAnimations]', err); })
          .then(() => {
            if (handle.settled) return;
            if (opts.exit !== false) {
              overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: EXIT, easing: 'ease-in', fill: 'forwards' });
            }
            handle.timers.push(setTimeout(finish, EXIT));
          });
      }, D - EXIT));
    });
  }

  /* Intercepta enlaces con data-template="id": reproduce y luego navega */
  function bindLinks(root, selector) {
    const scope = root || document;
    const sel = selector || '[data-template]';
    scope.addEventListener('click', (e) => {
      const link = e.target.closest && e.target.closest(sel);
      if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (link.target && link.target !== '_self') return;
      const id = link.dataset.template;
      if (!id) return;
      const href = link.getAttribute('href');
      const startedAt = Date.now();
      e.preventDefault();
      play(id, { exit: !href }).then((ok) => {
        if (!ok || !href) return;
        try {
          const destination = new URL(href, global.location.href);
          if (destination.origin === global.location.origin &&
              destination.pathname.endsWith('/plantilla.html') &&
              destination.searchParams.get('demo') === id) {
            global.sessionStorage.setItem('arkas-demo-transition', JSON.stringify({ demo: id, startedAt }));
          }
        } catch (err) {
          console.error('[TemplateAnimations]', err);
        }
        global.location.href = href;
      });
    });
  }

  // Al volver atrás (bfcache) no debe quedar la capa visible
  global.addEventListener('pageshow', (e) => { if (e.persisted) cancel(); });

  const api = { play, cancel, bindLinks, templates: TEMPLATES, order: ORDER, DURATION };
  global.TemplateAnimations = api;
  // La galería usa data-template; el visor controla sus propios cambios.
  if (global.document && !global.document.body.classList.contains('viewer-page')) bindLinks();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);