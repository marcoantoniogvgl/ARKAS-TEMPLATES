/* Máquina de estados de los turnos (sin Phaser).
   aiming -> flying -> settling -> (siguiente turno) | over */
MT.TurnManager = class {
  constructor(teams) {
    this.teams = teams;         // [[pirata, ...], [pirata, ...]]; cada pirata expone .alive
    this.team = 0;
    this.turn = 1;
    this.last = [-1, -1];       // último pirata usado por equipo
    this.winner = null;         // 0, 1 o 'draw'
    this.begin();
  }

  get current() { return this.teams[this.team][this.index]; }

  begin() {
    this.state = 'aiming';
    this.calmSteps = 0;
    this.settleElapsed = 0;
    this.locked = false;        // al moverse ya no se puede cambiar de pirata
    this.index = this.nextAlive(this.team, this.last[this.team]);
  }

  nextAlive(team, from) {
    const list = this.teams[team];
    for (let i = 1; i <= list.length; i++) {
      const k = (from + i + list.length) % list.length;
      if (list[k].alive) return k;
    }
    return -1;
  }

  select(index) {
    if (this.state !== 'aiming' || this.locked) return false;
    if (!this.teams[this.team][index] || !this.teams[this.team][index].alive) return false;
    this.index = index;
    return true;
  }

  cycle() { return this.select(this.nextAlive(this.team, this.index)); }

  fired() {
    if (this.state !== 'aiming') return false;
    this.state = 'flying';
    return true;
  }

  endAction() {
    if (this.state === 'over' || this.state === 'settling') return;
    this.state = 'settling';
  }

  /** Avanza un paso físico. Devuelve 'turn', 'over' o null. */
  step(projectiles, worldCalm) {
    if (this.state === 'over') return null;
    if (this.state === 'aiming') {
      // sin reloj: el turno solo acaba al atacar, al pedirlo o si ya no queda quien juegue
      if (!this.current || !this.current.alive) {
        const other = this.locked ? -1 : this.nextAlive(this.team, this.index);
        if (other >= 0) this.index = other; else this.endAction();
      }
      return null;
    }
    if (this.state === 'flying') {
      if (projectiles === 0) this.endAction();
      return null;
    }
    this.settleElapsed++;
    this.calmSteps = worldCalm && projectiles === 0 ? this.calmSteps + 1 : 0;
    if (this.calmSteps < MT.CONFIG.settleSteps &&
        (this.settleElapsed < MT.CONFIG.settleTimeoutSteps || projectiles > 0)) return null;
    return this.advance();
  }

  advance() {
    const alive = this.teams.map((t) => t.some((p) => p.alive));
    if (!alive[0] || !alive[1]) {
      this.state = 'over';
      this.winner = alive[0] ? 0 : alive[1] ? 1 : 'draw';
      return 'over';
    }
    this.last[this.team] = this.index;
    this.team = 1 - this.team;
    this.turn++;
    this.begin();
    return 'turn';
  }
};
