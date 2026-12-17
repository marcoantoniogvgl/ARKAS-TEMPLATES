/* Munición de una tripulación y botín de los cofres (sin Phaser). */
MT.Inventory = class {
  constructor(stock) { this.stock = Object.assign({}, stock); }
  count(id) { return this.stock[id] || 0; }
  has(id) { return this.count(id) > 0; }
  use(id) { if (!this.has(id)) return false; this.stock[id]--; return true; }
  add(id, n) { this.stock[id] = this.count(id) + n; }
  available() { return MT.weapons.ids().filter((id) => this.has(id)); }
  /** Abre un cofre: arma nueva si queda alguna (60 %), si no, más munición. */
  loot(random) {
    const rnd = random || Math.random;
    const allowed = Object.keys(this.stock), pool = MT.weapons.ids().filter((id) => MT.weapons.get(id).loot > 0 && allowed.includes(id));
    const fresh = pool.filter((id) => !this.has(id));
    const owned = pool.filter((id) => this.has(id));
    const isNew = fresh.length > 0 && (owned.length === 0 || rnd() < 0.6);
    const list = isNew ? fresh : owned;
    if (!list.length) return null;
    const id = list[Math.floor(rnd() * list.length) % list.length];
    const amount = MT.weapons.get(id).loot;
    this.add(id, amount);
    return { id, amount, isNew };
  }
};

/* Progreso de la aventura. El almacenamiento puede fallar (navegación privada). */
MT.Save = {
  key: 'motin-progreso',
  get unlocked() {
    try { return Math.max(0, parseInt(localStorage.getItem(this.key), 10) || 0); } catch (e) { return this.memory || 0; }
  },
  reset() {
    this.memory = 0;
    try { localStorage.removeItem(this.key); } catch (e) { /* sin guardado */ }
  },
  unlock(i) {
    const v = Math.max(this.unlocked, i);
    this.memory = v;
    try { localStorage.setItem(this.key, v); } catch (e) { /* sin guardado */ }
  },
};
