// Sparks, shards and shockwave rings: the juice that makes a hit feel like a hit, plus the
// floating score popups that show what each kill paid.
export function spawnExplosion(state, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = state.random() * Math.PI * 2;
    const speed = 60 + state.random() * 260;
    state.particles.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      ttl: 0.35 + state.random() * 0.35,
      max: 0.7,
      size: 2 + state.random() * 3,
      color,
    });
  }
  state.particles.push({ kind: 'ring', x, y, ttl: 0.35, max: 0.35, size: 6, color });
}

export function spawnTrail(state, x, y, color) {
  state.particles.push({
    kind: 'spark',
    x, y,
    vx: (state.random() - 0.5) * 40,
    vy: 60 + state.random() * 60,
    ttl: 0.3,
    max: 0.3,
    size: 2,
    color,
  });
}

export function updateParticles(state, dt) {
  for (const particle of state.particles) {
    particle.ttl -= dt;
    if (particle.kind === 'spark') {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 0.96;
      particle.vy *= 0.96;
    } else {
      particle.size += 420 * dt;
    }
  }
  state.particles = state.particles.filter((particle) => particle.ttl > 0);
  for (const floater of state.floaters) {
    floater.ttl -= dt;
    floater.y -= 42 * dt;
  }
  state.floaters = state.floaters.filter((floater) => floater.ttl > 0);
}
