/**
 * Workshop Obstacles & Hazards System
 * Implements workbenches, dissonant string tension barriers (stationary, moving, pulsing),
 * rotating harmonic rotors, acoustic abyss chasms, and moving soundboard platforms.
 */

import { pointInRect, pointToSegmentDistance } from './physics.js';

export class TensionString {
  constructor(config) {
    this.baseX1 = config.x1;
    this.baseY1 = config.y1;
    this.baseX2 = config.x2;
    this.baseY2 = config.y2;
    this.x1 = config.x1;
    this.y1 = config.y1;
    this.x2 = config.x2;
    this.y2 = config.y2;

    this.moveX = config.moveX || 0;
    this.moveY = config.moveY || 0;
    this.speed = config.speed || 1.5;
    this.phase = config.phase || 0;

    // Optional pulsing active/inactive cycle (in seconds)
    this.cycleOn = config.cycleOn || 0;
    this.cycleOff = config.cycleOff || 0;
    this.damage = config.damage || 25;
    this.thickness = config.thickness || 8;
    this.active = true;
    this.telegraphing = false;
  }

  update(elapsedTime) {
    if (this.moveX !== 0 || this.moveY !== 0) {
      const offset = Math.sin(elapsedTime * this.speed + this.phase);
      this.x1 = this.baseX1 + this.moveX * offset;
      this.y1 = this.baseY1 + this.moveY * offset;
      this.x2 = this.baseX2 + this.moveX * offset;
      this.y2 = this.baseY2 + this.moveY * offset;
    }

    if (this.cycleOn > 0 && this.cycleOff > 0) {
      const total = this.cycleOn + this.cycleOff;
      const t = (elapsedTime + this.phase) % total;
      this.active = t < this.cycleOn;
      this.telegraphing = !this.active && t > total - 0.55;
    } else {
      this.active = true;
      this.telegraphing = false;
    }
  }

  checkCollision(player) {
    if (!this.active) return null;
    const dist = pointToSegmentDistance(player.x, player.y, this.x1, this.y1, this.x2, this.y2);
    if (dist <= player.radius + this.thickness * 0.5) {
      // Compute normal away from string
      const dx = this.x2 - this.x1;
      const dy = this.y2 - this.y1;
      const len = Math.hypot(dx, dy) || 1;
      let nx = -dy / len;
      let ny = dx / len;
      const midX = (this.x1 + this.x2) * 0.5;
      const midY = (this.y1 + this.y2) * 0.5;
      if ((player.x - midX) * nx + (player.y - midY) * ny < 0) {
        nx = -nx;
        ny = -ny;
      }
      return { nx, ny, damage: this.damage };
    }
    return null;
  }

  render(ctx, elapsedTime) {
    ctx.save();

    // Anchor tuning pegs
    for (const [px, py] of [[this.x1, this.y1], [this.x2, this.y2]]) {
      ctx.fillStyle = '#2b203f';
      ctx.strokeStyle = '#f4c55b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (!this.active) {
      ctx.strokeStyle = this.telegraphing
        ? 'rgba(255, 59, 127, 0.7)'
        : 'rgba(255, 59, 127, 0.18)';
      ctx.lineWidth = this.telegraphing ? 2 : 1.2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(this.x1, this.y1);
      ctx.lineTo(this.x2, this.y2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      return;
    }

    // Glowing outer string aura
    ctx.strokeStyle = 'rgba(255, 59, 127, 0.32)';
    ctx.lineWidth = this.thickness + 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.x1, this.y1);
    ctx.lineTo(this.x2, this.y2);
    ctx.stroke();

    // Vibrating dissonant waveform along the string
    const dx = this.x2 - this.x1;
    const dy = this.y2 - this.y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const segments = Math.max(10, Math.floor(len / 14));

    ctx.strokeStyle = '#ff4b8b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const env = Math.sin(t * Math.PI);
      const vib = Math.sin(t * 18 + elapsedTime * 28) * 3.5 * env;
      const px = this.x1 + dx * t + nx * vib;
      const py = this.y1 + dy * t + ny * vib;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Bright core string
    ctx.strokeStyle = '#ffd1e3';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(this.x1, this.y1);
    ctx.lineTo(this.x2, this.y2);
    ctx.stroke();

    ctx.restore();
  }
}

export class RotatingHazard {
  constructor(config) {
    this.cx = config.cx;
    this.cy = config.cy;
    this.length = config.length || 110;
    this.angularSpeed = config.angularSpeed || 1.4;
    this.blades = config.blades || 2;
    this.phase = config.phase || 0;
    this.damage = config.damage || 25;
    this.angle = this.phase;
  }

  update(elapsedTime) {
    this.angle = this.phase + elapsedTime * this.angularSpeed;
  }

  getBladeSegments() {
    const segs = [];
    for (let i = 0; i < this.blades; i++) {
      const a = this.angle + (i * Math.PI * 2) / this.blades;
      segs.push({
        x1: this.cx,
        y1: this.cy,
        x2: this.cx + Math.cos(a) * this.length,
        y2: this.cy + Math.sin(a) * this.length,
      });
    }
    return segs;
  }

  checkCollision(player) {
    for (const seg of this.getBladeSegments()) {
      const dist = pointToSegmentDistance(player.x, player.y, seg.x1, seg.y1, seg.x2, seg.y2);
      if (dist <= player.radius + 5) {
        const dx = player.x - this.cx;
        const dy = player.y - this.cy;
        const d = Math.hypot(dx, dy) || 1;
        return { nx: dx / d, ny: dy / d, damage: this.damage };
      }
    }
    return null;
  }

  render(ctx) {
    ctx.save();
    // Sweep ring hint
    ctx.strokeStyle = 'rgba(255, 59, 127, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.length, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const seg of this.getBladeSegments()) {
      ctx.strokeStyle = 'rgba(255, 59, 127, 0.35)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      ctx.strokeStyle = '#ff5793';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();
    }

    // Center hub
    ctx.fillStyle = '#20183a';
    ctx.strokeStyle = '#f4c55b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export class MovingPlatform {
  constructor(config) {
    this.baseX = config.x;
    this.baseY = config.y;
    this.x = config.x;
    this.y = config.y;
    this.w = config.w || 120;
    this.h = config.h || 90;
    this.moveX = config.moveX || 0;
    this.moveY = config.moveY || 0;
    this.speed = config.speed || 1.2;
    this.phase = config.phase || 0;
    this.dx = 0;
    this.dy = 0;
  }

  update(elapsedTime) {
    const prevX = this.x;
    const prevY = this.y;
    const offset = Math.sin(elapsedTime * this.speed + this.phase);
    this.x = this.baseX + this.moveX * offset;
    this.y = this.baseY + this.moveY * offset;
    this.dx = this.x - prevX;
    this.dy = this.y - prevY;
  }

  containsPlayer(player) {
    // Forgiving edge margin so boarding moving soundboard platforms feels smooth
    const pad = 7;
    return pointInRect(player.x, player.y, {
      x: this.x - pad,
      y: this.y - pad,
      w: this.w + pad * 2,
      h: this.h + pad * 2,
    });
  }

  render(ctx) {
    ctx.save();
    // Track path line
    if (this.moveX !== 0 || this.moveY !== 0) {
      const cx = this.baseX + this.w / 2;
      const cy = this.baseY + this.h / 2;
      ctx.strokeStyle = 'rgba(244, 197, 91, 0.2)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(cx - this.moveX, cy - this.moveY);
      ctx.lineTo(cx + this.moveX, cy + this.moveY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Soundboard platform deck
    ctx.fillStyle = '#2b2144';
    ctx.strokeStyle = '#f4c55b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.w, this.h, 8);
    ctx.fill();
    ctx.stroke();

    // Inner acoustic fret markings
    ctx.strokeStyle = 'rgba(56, 242, 255, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(this.x + 8, this.y + 8, this.w - 16, this.h - 16, 4);
    ctx.stroke();
    ctx.restore();
  }
}

export class ObstacleManager {
  constructor() {
    this.walls = [];
    this.tensionStrings = [];
    this.rotors = [];
    this.platforms = [];
    this.abyssZones = [];
  }

  load(levelData = {}) {
    this.walls = (levelData.walls || []).map((w) => ({ ...w }));
    this.tensionStrings = (levelData.tensionStrings || []).map((s) => new TensionString(s));
    this.rotors = (levelData.rotors || []).map((r) => new RotatingHazard(r));
    this.platforms = (levelData.platforms || []).map((p) => new MovingPlatform(p));
    this.abyssZones = (levelData.abyssZones || []).map((z) => ({ ...z }));
  }

  update(elapsedTime, player) {
    for (const s of this.tensionStrings) s.update(elapsedTime);
    for (const r of this.rotors) r.update(elapsedTime);
    for (const p of this.platforms) p.update(elapsedTime);

    let activePlatform = null;
    for (const p of this.platforms) {
      if (p.containsPlayer(player)) {
        activePlatform = p;
        break;
      }
    }

    if (activePlatform) {
      player.x += activePlatform.dx;
      player.y += activePlatform.dy;
      player.onPlatform = true;
      player.lastSafeX = activePlatform.x + activePlatform.w / 2;
      player.lastSafeY = activePlatform.y + activePlatform.h / 2;
    } else {
      player.onPlatform = false;
      const inAbyss = this.abyssZones.some((z) => pointInRect(player.x, player.y, z));
      if (!inAbyss) {
        const nearAbyss = this.abyssZones.some((z) =>
          pointInRect(player.x, player.y, {
            x: z.x - 14,
            y: z.y - 14,
            w: z.w + 28,
            h: z.h + 28,
          })
        );
        if (!nearAbyss) {
          player.lastSafeX = player.x;
          player.lastSafeY = player.y;
        }
      } else if (!player.isDashing) {
        return { type: 'abyss', damage: 25 };
      }
    }

    for (const s of this.tensionStrings) {
      const hit = s.checkCollision(player);
      if (hit) return { type: 'tension', ...hit };
    }
    for (const r of this.rotors) {
      const hit = r.checkCollision(player);
      if (hit) return { type: 'rotor', ...hit };
    }
    return null;
  }

  renderFloorLayer(ctx) {
    // Abyss zones rendered beneath platforms
    for (const z of this.abyssZones) {
      ctx.save();
      ctx.fillStyle = '#03050d';
      ctx.fillRect(z.x, z.y, z.w, z.h);
      ctx.strokeStyle = 'rgba(255, 59, 127, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(z.x, z.y, z.w, z.h);
      ctx.restore();
    }

    for (const p of this.platforms) {
      p.render(ctx);
    }
  }

  renderTopLayer(ctx, elapsedTime) {
    // Workbenches / walls
    for (const w of this.walls) {
      ctx.save();
      ctx.fillStyle = '#1d1633';
      ctx.strokeStyle = 'rgba(244, 197, 91, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(w.x, w.y, w.w, w.h, 6);
      ctx.fill();
      ctx.stroke();

      // Inner wood bevel highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      ctx.strokeRect(w.x + 5, w.y + 5, Math.max(0, w.w - 10), Math.max(0, w.h - 10));
      ctx.restore();
    }

    for (const s of this.tensionStrings) s.render(ctx, elapsedTime);
    for (const r of this.rotors) r.render(ctx);
  }
}
