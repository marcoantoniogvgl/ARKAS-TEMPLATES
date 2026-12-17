/* Mini animaciones de pantalla: inicio, último pirata, victoria y derrota (HTML + CSS). */
MT.Cine = {
  timer: null,

  show(kind, text, sub, color) {
    const el = document.getElementById('cine');
    if (!el) return;
    MT.Audio.play({ start: 'start', last: 'warn', win: 'win', lose: 'lose' }[kind]);
    el.className = 'on ' + kind;
    el.style.setProperty('--c', color || '#ffc43d');
    let extra = '';
    if (kind === 'start') extra = '<i class="sl l"></i><i class="sl r"></i><i class="vs">VS</i>';
    if (kind === 'win') for (let i = 0; i < 28; i++) extra += `<i class="conf" style="left:${(i * 37) % 100}%;animation-delay:${(i % 9) * 0.12}s;--h:${(i * 53) % 360}"></i>`;
    if (kind === 'lose') {
      let bub = '', deb = '', smoke = '';
      for (let i = 0; i < 16; i++) bub += `<i class="bub" style="left:${38 + (i * 7) % 26}%;--s:${6 + (i * 5) % 12}px;animation-delay:${1.1 + (i % 8) * 0.28}s"></i>`;
      for (let i = 0; i < 7; i++) deb += `<i class="deb" style="left:${40 + (i * 9) % 30}%;--r:${(i * 83) % 360}deg;--dx:${(i % 2 ? 1 : -1) * (40 + i * 22)}px;animation-delay:${0.2 + i * 0.13}s"></i>`;
      for (let i = 0; i < 6; i++) smoke += `<i class="smk" style="left:${36 + i * 6}%;--s:${60 + (i * 17) % 50}px;animation-delay:${0.1 + i * 0.25}s"></i>`;
      extra = `<i class="flash"></i><div class="bg"></div>${smoke}<div class="wreck"></div>${deb}${bub}<i class="sea s1"></i><i class="sea s2"></i><i class="fadeflag">☠</i><i class="tide"></i>`;
      if (!sub) sub = 'Tu tripulación se hunde con el barco…';
    }
    el.innerHTML = `${extra}<div class="msg"><b>${text}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    if (kind === 'lose' && MT.menuArt && MT.menuArt.ship) { const w = el.querySelector && el.querySelector('.wreck'); if (w) w.appendChild(MT.menuArt.ship()); }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.hide(), { start: 2300, last: 1900, win: 3400, lose: 4800 }[kind] || 2000);
  },

  hide() {
    const el = document.getElementById('cine');
    if (el) { el.className = ''; el.textContent = ''; }
  },
};

/** Consejos de la primera partida (se pueden repetir desde Ajustes). */
MT.Tuto = {
  steps: [
    ['👆', 'Elige un pirata', 'En tu turno haz clic en uno de tus piratas. Se abre el arcón de armas.'],
    ['🎯', 'Apunta y suelta', 'Elige un arma, arrastra para dar fuerza y dirección y suelta. Un ataque por turno.'],
    ['🦘', 'Salta para moverte', 'Elige «Saltar», arrastra y suelta. Un salto por turno, pero salta cuanto quieras.'],
    ['🧰', 'Cofres y viento', 'Salta sobre los cofres para conseguir armas. El viento de arriba empuja los proyectiles.'],
    ['☠️', 'Cuidado con el tiempo', 'Si el combate se alarga llega la muerte súbita y la marea hiere a todos.'],
  ],
  show(force) {
    const S = MT.Settings.data;
    if (S.tuto && !force) return;
    const el = document.getElementById('tuto');
    if (!el) return;
    el.className = 'on';
    el.innerHTML = '<div class="tutobox"><h2>Consejos de abordaje</h2><div class="tsteps">' +
      this.steps.map(([i, t, d], k) => `<div class="tstep" style="animation-delay:${k * 0.12}s"><span>${i}</span><b>${t}</b><small>${d}</small></div>`).join('') +
      '</div><button class="plank" id="tuto-ok">¡Entendido!</button></div>';
    document.getElementById('tuto-ok').onclick = () => { MT.Audio.play('click'); this.hide(true); };
  },
  hide(seen) {
    const el = document.getElementById('tuto');
    if (el) { el.className = ''; el.textContent = ''; }
    if (seen) { MT.Settings.data.tuto = true; MT.Settings.save(); }
  },
};
