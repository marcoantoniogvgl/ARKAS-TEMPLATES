/* Cómo juega la máquina dentro de la escena (las decisiones están en AI.js). */
MT.AIController = {
  aiView(shooters) {
    const t = this.turns.team;
    const plain = (p) => ({ ref: p, x: p.x, y: p.y, hp: p.hp, maxHp: p.maxHp, shield: p.shield, stats: p.stats });
    return {
      shooters: shooters.map(plain),
      friends: this.teams[t].filter((p) => p.alive).map(plain),
      foes: this.teams[1 - t].filter((p) => p.alive).map(plain),
      rects: this.level.rects, chests: this.level.chests, wind: this.level.wind,
      weapons: this.inventory[t].available(),
      barrels: this.level.props.filter((q) => q.kind === 'barrel').map((q) => q.body.position),
    };
  },

  foeHp() { return this.teams[1 - this.turns.team].reduce((t, p) => t + p.hp, 0); },

  stepAI() {
    if (!this.aiPlan) this.aiPlan = { stage: 'think', wait: 60, age: 0 };
    const plan = this.aiPlan;
    if (++plan.age > MT.CONFIG.aiTurnLimit) { this.turns.endAction(); return; }
    if (plan.wait > 0) { plan.wait--; return; }
    const me = this.current;
    if (!me.anchored) return;
    const team = this.teams[this.turns.team];

    if (plan.stage === 'think') {
      if (!plan.search) {
        const ready = this.turns.locked ? [me] : team.filter((p) => p.alive && p.anchored);
        plan.search = MT.AI.search(Object.assign(this.aiView(ready), { memory: this.aiMemory }));
      }
      const found = plan.search.next();
      if (!found.done) return; // sigue pensando en el siguiente paso
      plan.search = null;
      plan.shot = found.value;
      const mover = plan.shot ? plan.shot.shooter.ref : me;
      const nearChest = this.level.chests.some((c) => Math.hypot(c.x - mover.x, c.y - mover.y) < 220);
      if (!plan.moved && (!plan.shot || plan.shot.score < 25 || (nearChest && this.config.skill > 0.5 && plan.shot.score < 70))) {
        if (!this.turns.locked) this.turns.select(team.indexOf(mover));
        this.selected = true;
        const view = this.aiView([this.current]);
        const jump = MT.AI.bestJump(view, view.shooters[0], !plan.shot);
        plan.moved = true;
        if (jump && this.doJump(jump.velocity)) plan.wait = 30;
        return;
      }
      if (!plan.shot) { this.turns.endAction(); return; }
      if (!this.turns.locked) this.turns.select(team.indexOf(plan.shot.shooter.ref));
      this.selected = true;
      this.mode = plan.shot.weapon;
      const exact = MT.weapons.get(plan.shot.weapon).mode === 'melee';
      plan.velocity = !plan.shot.velocity ? { x: 0, y: 0 } : exact ? plan.shot.velocity : MT.AI.blur(plan.shot.velocity, this.config.skill);
      plan.target = plan.shot.target &&
        { x: plan.shot.target.x + (Math.random() - 0.5) * 120 * (1 - this.config.skill), y: plan.shot.target.y };
      plan.stage = 'aim';
      plan.wait = 45;
      return;
    }
    const foeHp = this.foeHp();
    if (!this.fire(plan.shot.weapon, plan.velocity, plan.target)) { this.turns.endAction(); return; }
    this.aiShot = { key: `${plan.shot.shooter.ref.name}:${plan.shot.weapon}`, foe: 1 - this.turns.team, hp: foeHp };
  },
};
