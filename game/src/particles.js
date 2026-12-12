// 16 particle types, pooled. Each type is a recipe: shape, gravity,
// drag, life and spread; emitters just name a type and a position.

export const PARTICLE_TYPES = [
  { id: 'blood-spray', shape: 'circle', gravity: 2.2, drag: 0.92, life: 0.7, size: 3.2 },
  { id: 'mucus-drift', shape: 'circle', gravity: -0.25, drag: 0.98, life: 1.6, size: 4.2 },
  { id: 'neural-spark', shape: 'line', gravity: 0, drag: 0.9, life: 0.35, size: 2.4 },
  { id: 'marrow-dust', shape: 'circle', gravity: 0.5, drag: 0.96, life: 1.2, size: 2.6 },
  { id: 'bone-shard', shape: 'rect', gravity: 3.4, drag: 0.94, life: 0.8, size: 3.4 },
  { id: 'dna-helix', shape: 'circle', gravity: -1.1, drag: 0.95, life: 0.9, size: 2.8 },
  { id: 'heal-mote', shape: 'circle', gravity: -0.8, drag: 0.97, life: 1.1, size: 3.0 },
  { id: 'acid-bubble', shape: 'ring', gravity: -0.6, drag: 0.98, life: 1.0, size: 3.6 },
  { id: 'electric-arc', shape: 'line', gravity: 0, drag: 0.85, life: 0.25, size: 2.2 },
  { id: 'spore-cloud', shape: 'circle', gravity: -0.15, drag: 0.99, life: 1.8, size: 4.6 },
  { id: 'pulse-ring', shape: 'ring', gravity: 0, drag: 0.9, life: 0.45, size: 5.0 },
  { id: 'exit-glow', shape: 'circle', gravity: -0.9, drag: 0.97, life: 1.3, size: 3.4 },
  { id: 'guardian-ember', shape: 'circle', gravity: -0.4, drag: 0.94, life: 1.0, size: 3.8 },
  { id: 'dream-shard', shape: 'rect', gravity: -0.3, drag: 0.96, life: 1.4, size: 3.0 },
  { id: 'speed-streak', shape: 'line', gravity: 0, drag: 0.88, life: 0.4, size: 2.6 },
  { id: 'shield-shimmer', shape: 'ring', gravity: 0, drag: 0.93, life: 0.8, size: 4.4 },
];

export class Particles {
  constructor() {
    this.pool = [];
    this.active = [];
  }

  emit(typeId, x, y, count, color, spread = 2.4) {
    const type = PARTICLE_TYPES.find((t) => t.id === typeId) || PARTICLE_TYPES[0];
    for (let i = 0; i < count; i++) {
      const p = this.pool.pop() || {};
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.3 + Math.random() * 0.7) * spread;
      p.type = type;
      p.x = x; p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.life = type.life * (0.6 + Math.random() * 0.7);
      p.maxLife = p.life;
      p.color = color;
      p.size = type.size * (0.6 + Math.random() * 0.8);
      p.spin = Math.random() * Math.PI * 2;
      this.active.push(p);
    }
  }

  update(dt) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.pool.push(p);
        this.active.splice(i, 1);
        continue;
      }
      p.vy += p.type.gravity * dt;
      p.vx *= Math.pow(p.type.drag, dt * 60);
      p.vy *= Math.pow(p.type.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.spin += dt * 4;
    }
  }

  draw(ctx, toScreen) {
    for (const p of this.active) {
      const [sx, sy, scale] = toScreen(p.x, p.y);
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      const s = p.size * scale / 28;
      if (p.type.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1, s), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type.shape === 'ring') {
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.5, s * (1.6 - alpha)), 0, Math.PI * 2);
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (p.type.shape === 'rect') {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(p.spin);
        ctx.fillRect(-s / 2, -s / 2, s, s * 0.6);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - p.vx * scale * 0.05, sy - p.vy * scale * 0.05);
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  clear() {
    this.pool.push(...this.active);
    this.active = [];
  }
}
