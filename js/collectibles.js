/**
 * Collectibles & Portal Entity System
 * Implements Energy Crystals (+100, restores Batteries A & B),
 * Hidden Star Fragments (+250), Bonus Constellation Pieces (+300),
 * and the Celestial Sky Portal.
 */

import { distance } from './physics.js';

export const SCORE_VALUES = {
  CONSTELLATION: 500,
  CRYSTAL: 100,
  STAR_FRAGMENT: 250,
  BONUS_PIECE: 300,
  PORTAL_ACTIVATE: 300,
  LEVEL_COMPLETE: 1000,
  NO_DAMAGE: 500,
  DAMAGE_PENALTY: 50,
};

export class Collectible {
  constructor(config) {
    this.id = config.id || `${config.type}_${config.x}_${config.y}`;
    this.type = config.type || 'crystal'; // 'crystal' | 'fragment' | 'bonus_piece'
    this.x = config.x;
    this.y = config.y;
    this.radius = this.type === 'crystal' ? 12 : 14;
    this.collected = false;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.energyA = config.energyA ?? (this.type === 'crystal' ? 35 : 15);
    this.energyB = config.energyB ?? (this.type === 'crystal' ? 30 : 10);
  }

  checkCollect(player) {
    if (this.collected) return false;
    if (distance(player.x, player.y, this.x, this.y) <= player.radius + this.radius + 4) {
      this.collected = true;
      return true;
    }
    return false;
  }

  render(ctx, elapsedTime) {
    if (this.collected) return;
    const bob = Math.sin(elapsedTime * 3.2 + this.bobPhase) * 4;
    const x = this.x;
    const y = this.y + bob;

    ctx.save();
    ctx.translate(x, y);

    if (this.type === 'crystal') {
      // Cyan-blue Energy Crystal
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
      glow.addColorStop(0, 'rgba(56, 242, 255, 0.55)');
      glow.addColorStop(1, 'rgba(56, 242, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38f2ff';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (this.type === 'fragment') {
      // Golden Hidden Star Fragment
      ctx.rotate(elapsedTime * 0.9);
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      glow.addColorStop(0, 'rgba(244, 197, 91, 0.6)');
      glow.addColorStop(1, 'rgba(244, 197, 91, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f4c55b';
      ctx.strokeStyle = '#fff5d6';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 12 : 5;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Violet-Emerald Bonus Constellation Piece
      ctx.rotate(-elapsedTime * 1.1);
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
      glow.addColorStop(0, 'rgba(156, 124, 255, 0.65)');
      glow.addColorStop(1, 'rgba(156, 124, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#b48eff';
      ctx.strokeStyle = '#4effb0';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * 11;
        const py = Math.sin(a) * 11;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}

export class SkyPortal {
  constructor(config) {
    this.x = config.x;
    this.y = config.y;
    this.radius = config.radius || 34;
    this.active = false;
    this.openAnim = 0; // 0..1
  }

  activate() {
    if (this.active) return false;
    this.active = true;
    return true;
  }

  deactivate() {
    this.active = false;
  }

  isPlayerInside(player) {
    if (!this.active) return false;
    return distance(player.x, player.y, this.x, this.y) <= this.radius + player.radius * 0.4;
  }

  update(dt) {
    if (this.active) {
      this.openAnim = Math.min(1, this.openAnim + dt * 1.8);
    } else {
      this.openAnim = Math.max(0, this.openAnim - dt * 2.5);
    }
  }

  render(ctx, elapsedTime) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Outer stone & brass portal ring
    const r = this.radius;
    ctx.fillStyle = this.active ? 'rgba(78, 255, 176, 0.14)' : 'rgba(20, 24, 48, 0.65)';
    ctx.strokeStyle = this.active ? '#4effb0' : 'rgba(244, 197, 91, 0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating rune ticks
    ctx.save();
    ctx.rotate(elapsedTime * (this.active ? 1.5 : 0.25));
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      ctx.strokeStyle = this.active ? '#38f2ff' : 'rgba(244, 197, 91, 0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - 5), Math.sin(a) * (r - 5));
      ctx.lineTo(Math.cos(a) * (r + 5), Math.sin(a) * (r + 5));
      ctx.stroke();
    }
    ctx.restore();

    if (this.openAnim > 0.01) {
      const innerR = (r - 6) * this.openAnim;
      const vortex = ctx.createRadialGradient(0, 0, 2, 0, 0, innerR + 12);
      vortex.addColorStop(0, '#ffffff');
      vortex.addColorStop(0.35, '#4effb0');
      vortex.addColorStop(0.75, 'rgba(56, 242, 255, 0.65)');
      vortex.addColorStop(1, 'rgba(56, 242, 255, 0)');
      ctx.fillStyle = vortex;
      ctx.beginPath();
      ctx.arc(0, 0, innerR + 12, 0, Math.PI * 2);
      ctx.fill();

      // Spiral swirl inside portal
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let t = 0; t < 24; t++) {
        const ang = elapsedTime * 4 + t * 0.45;
        const sr = (t / 24) * innerR;
        const sx = Math.cos(ang) * sr;
        const sy = Math.sin(ang) * sr;
        if (t === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(152, 168, 204, 0.55)';
      ctx.font = '600 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SKY PORTAL', 0, r + 16);
    }

    ctx.restore();
  }
}

export class CollectibleManager {
  constructor() {
    this.items = [];
  }

  load(configs = []) {
    this.items = configs.map((c) => new Collectible(c));
  }

  update(player) {
    const collectedNow = [];
    for (const item of this.items) {
      if (item.checkCollect(player)) {
        collectedNow.push(item);
      }
    }
    return collectedNow;
  }

  hasUncollectedPlanisphereEnergy() {
    return this.items.some((item) => !item.collected && item.energyB > 0);
  }

  getCollectedStats() {
    const total = this.items.length;
    const collected = this.items.filter((i) => i.collected).length;
    const crystals = this.items.filter((i) => i.type === 'crystal' && i.collected).length;
    const fragments = this.items.filter((i) => i.type === 'fragment' && i.collected).length;
    const bonusPieces = this.items.filter((i) => i.type === 'bonus_piece' && i.collected).length;
    return { total, collected, crystals, fragments, bonusPieces };
  }

  render(ctx, elapsedTime) {
    for (const item of this.items) {
      item.render(ctx, elapsedTime);
    }
  }
}
