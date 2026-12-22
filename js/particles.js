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
    this.conduitStreams = [];
    this.maxParticles = 240;
    this.screenFlash = { color: '#38f2ff', alpha: 0 };
  }

  initAmbient(worldWidth, worldHeight, count = 45) {
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.ambientMotes = [];
    this.conduitStreams = [];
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

  spawnBurst(x, y, color = '#38f2ff', count = 16, speed = 150, shape = 'circle') {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const mag = speed * (0.45 + Math.random() * 0.7);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag,
        life: 0.4 + Math.random() * 0.4,
        maxLife: 0.8,
        size: 2 + Math.random() * 3,
        color,
        shape,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 6,
      });
    }
    if (this.particles.length > this.maxParticles) {
      this.particles.splice(0, this.particles.length - this.maxParticles);
    }
  }

  spawnConstellationActivation(constellation, portal = null) {
    const cx = constellation.x;
    const cy = constellation.y;

    // Double shockwave rings
    this.spawnRing(cx, cy, '#4effb0', 110);
    this.spawnRing(cx, cy, '#f4c55b', 72);

    // Spiral celestial sparkles around the medallion
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * 2 * i) / 24;
      const spd = 90 + (i % 3) * 45;
      this.particles.push({
        x: cx + Math.cos(a) * 18,
        y: cy + Math.sin(a) * 18,
        vx: Math.cos(a + 0.4) * spd,
        vy: Math.sin(a + 0.4) * spd,
        life: 0.65 + Math.random() * 0.35,
        maxLife: 1.0,
        size: 3.5 + Math.random() * 2.5,
        color: i % 2 === 0 ? '#38f2ff' : '#f4c55b',
        shape: 'star',
        rot: a,
        spin: 4.5,
      });
    }

    // Star-node bursts at every star vertex of the constellation pattern
    if (Array.isArray(constellation.stars)) {
      for (const star of constellation.stars) {
        this.spawnBurst(cx + star.x, cy + star.y, '#ffffff', 6, 75, 'star');
      }
    }

    // Energy conduit stream particles traveling toward the Sky Portal
    if (portal) {
      for (let i = 0; i < 14; i++) {
        this.conduitStreams.push({
          sx: cx,
          sy: cy,
          tx: portal.x,
          ty: portal.y,
          progress: -i * 0.045, // staggered launch
          speed: 1.25 + Math.random() * 0.35,
          arcOffset: (Math.random() - 0.5) * 65,
          color: i % 2 === 0 ? '#4effb0' : '#38f2ff',
          size: 3.2 + Math.random() * 1.6,
        });
      }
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
      if (p.spin) p.rot = (p.rot || 0) + p.spin * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.conduitStreams.length - 1; i >= 0; i--) {
      const st = this.conduitStreams[i];
      st.progress += st.speed * dt;
      if (st.progress >= 1) {
        this.spawnBurst(st.tx, st.ty, st.color, 3, 60, 'star');
        this.conduitStreams.splice(i, 1);
      }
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

    // Conduit stream particles flowing to portal
    for (const st of this.conduitStreams) {
      if (st.progress < 0) continue;
      const t = st.progress;
      const dx = st.tx - st.sx;
      const dy = st.ty - st.sy;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const curve = Math.sin(t * Math.PI) * st.arcOffset;
      const px = st.sx + dx * t + nx * curve;
      const py = st.sy + dy * t + ny * curve;

      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.arc(px, py, st.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Burst particles (circle & star sparkles)
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 'star') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.4);
        ctx.lineTo(s * 0.42, -s * 0.42);
        ctx.lineTo(s * 1.4, 0);
        ctx.lineTo(s * 0.42, s * 0.42);
        ctx.lineTo(0, s * 1.4);
        ctx.lineTo(-s * 0.42, s * 0.42);
        ctx.lineTo(-s * 1.4, 0);
        ctx.lineTo(-s * 0.42, -s * 0.42);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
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
