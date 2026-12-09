/**
 * Particle & Visual Feedback System
 * Handles ambient workshop dust motes, bursts, shockwave rings,
 * floating score/status popups, and screen flash feedback.
 */

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.ambientMotes = [];
    this.screenFlash = { color: '#38f2ff', alpha: 0 };
  }

  initAmbient(worldWidth, worldHeight, count = 45) {
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.ambientMotes = [];
    for (let i = 0; i < count; i++) {
      this.ambientMotes.push({
        x: Math.random() * worldWidth,
        y: Math.random() * worldHeight,
        vx: (Math.random() - 0.5) * 14,
        vy: -6 - Math.random() * 14,
        size: 1 + Math.random() * 2,
        alpha: 0.18 + Math.random() * 0.35,
        color: Math.random() > 0.5 ? '#f4c55b' : '#38f2ff',
      });
    }
  }

  spawnBurst(x, y, color = '#38f2ff', count = 16, speed = 150) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const mag = speed * (0.45 + Math.random() * 0.7);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        size: 2 + Math.random() * 2.8,
        color,
      });
    }
  }

  spawnRing(x, y, color = '#4effb0', maxRadius = 85) {
    this.rings.push({
      x,
      y,
      radius: 10,
      maxRadius,
      life: 0.55,
      maxLife: 0.55,
      color,
    });
  }

  spawnPopup(x, y, text, color = '#f4c55b') {
    this.popups.push({
      x,
      y,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  triggerFlash(color = '#38f2ff', alpha = 0.25) {
    this.screenFlash.color = color;
    this.screenFlash.alpha = Math.max(this.screenFlash.alpha, alpha);
  }

  update(dt, worldWidth, worldHeight) {
    for (const m of this.ambientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < 0) m.y = worldHeight;
      if (m.x < 0) m.x = worldWidth;
      if (m.x > worldWidth) m.x = 0;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.max(0, 1 - dt * 3.5);
      p.vy *= Math.max(0, 1 - dt * 3.5);
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      const t = 1 - r.life / r.maxLife;
      r.radius = 10 + (r.maxRadius - 10) * t;
      if (r.life <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= 28 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }

    if (this.screenFlash.alpha > 0) {
      this.screenFlash.alpha = Math.max(0, this.screenFlash.alpha - dt * 1.4);
    }
  }

  renderWorld(ctx) {
    // Ambient dust motes
    for (const m of this.ambientMotes) {
      ctx.globalAlpha = m.alpha;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Expanding shockwaves
    for (const r of this.rings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.8;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Burst particles
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating score & feedback popups
    for (const pop of this.popups) {
      const alpha = Math.max(0, pop.life / pop.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pop.color;
      ctx.font = '700 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  renderScreenFlash(ctx, width, height) {
    if (this.screenFlash.alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha = this.screenFlash.alpha;
    ctx.fillStyle = this.screenFlash.color;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
