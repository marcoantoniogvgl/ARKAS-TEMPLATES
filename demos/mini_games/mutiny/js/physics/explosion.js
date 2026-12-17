/* Onda expansiva: empuje y daño según la distancia. */
MT.explosion = {
  effect(center, target, spec) {
    const dx = target.x - center.x, dy = target.y - center.y, dist = Math.hypot(dx, dy);
    if (dist >= spec.radius) return null;
    const falloff = 1 - dist / spec.radius;
    const nx = dist > 0.001 ? dx / dist : 0, ny = dist > 0.001 ? dy / dist : -1;
    const push = spec.force * (0.35 + 0.65 * falloff);
    return { damage: Math.round(spec.damage * (0.3 + 0.7 * falloff)), vx: nx * push, vy: ny * push - push * 0.35 };
  },
};
