/**
 * Constellation Puzzle System
 * Tracks constellation patterns, progressive ring-alignment illumination,
 * star-node projections on the workshop floor, and portal power beams.
 */

import { drawCelestialSymbol } from './planisphere.js';

export const CONSTELLATION_PATTERNS = {
  lyra: {
    name: 'Lyra — The Harmonic Harp',
    stars: [
      { x: 0, y: -32 },
      { x: 18, y: -12 },
      { x: 14, y: 24 },
      { x: -14, y: 24 },
      { x: -18, y: -12 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2]],
  },
  cygnus: {
    name: 'Cygnus — The Celestial Cross',
    stars: [
      { x: 0, y: -34 },
      { x: 0, y: -6 },
      { x: 0, y: 32 },
      { x: -30, y: -4 },
      { x: 30, y: -4 },
    ],
    edges: [[0, 1], [1, 2], [3, 1], [1, 4]],
  },
  orion: {
    name: 'Orion — The Resonant Hunter',
    stars: [
      { x: -24, y: -30 },
      { x: 24, y: -28 },
      { x: -12, y: 0 },
      { x: 0, y: -2 },
      { x: 12, y: -4 },
      { x: -22, y: 30 },
      { x: 24, y: 28 },
    ],
    edges: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 1], [5, 6]],
  },
  vela: {
    name: 'Vela — The Acoustic Sail',
    stars: [
      { x: -26, y: -24 },
      { x: 14, y: -30 },
      { x: 28, y: 4 },
      { x: 4, y: 30 },
      { x: -22, y: 12 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [1, 4]],
  },
  draco: {
    name: 'Draco — The Coiled String',
    stars: [
      { x: -28, y: -24 },
      { x: -8, y: -30 },
      { x: 16, y: -14 },
      { x: -10, y: 4 },
      { x: 14, y: 18 },
      { x: 28, y: 28 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]],
  },
  aquila: {
    name: 'Aquila — The Soaring Fret',
    stars: [
      { x: 0, y: -34 },
      { x: -28, y: 6 },
      { x: 0, y: -4 },
      { x: 28, y: 6 },
      { x: 0, y: 32 },
    ],
    edges: [[0, 2], [1, 2], [2, 3], [2, 4], [0, 1], [0, 3]],
  },
  cassiopeia: {
    name: 'Cassiopeia — The Crown Wave',
    stars: [
      { x: -32, y: -16 },
      { x: -14, y: 18 },
      { x: 0, y: -8 },
      { x: 16, y: 18 },
      { x: 32, y: -16 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  polaris: {
    name: 'Polaris — The Grand Planisphere',
    stars: [
      { x: 0, y: -36 },
      { x: 25, y: -25 },
      { x: 36, y: 0 },
      { x: 25, y: 25 },
      { x: 0, y: 36 },
      { x: -25, y: 25 },
      { x: -36, y: 0 },
      { x: -25, y: -25 },
      { x: 0, y: 0 },
    ],
    edges: [
      [0, 2], [2, 4], [4, 6], [6, 0],
      [1, 3], [3, 5], [5, 7], [7, 1],
      [0, 8], [2, 8], [4, 8], [6, 8],
    ],
  },
};

export class Constellation {
  constructor(config) {
    this.id = config.id;
    this.patternKey = config.patternKey || 'lyra';
    const base = CONSTELLATION_PATTERNS[this.patternKey] || CONSTELLATION_PATTERNS.lyra;
    this.name = config.name || base.name;
    this.stars = base.stars;
    this.edges = base.edges;
    this.machineIds = config.machineIds || [];
    this.x = config.x || 640;
    this.y = config.y || 220;
    this.revealed = false;
    this.progress = 0; // 0..1 progressive illumination
    this.revealAnim = 0; // 0..1 when fully revealed
    this.justRevealed = false;
  }

  update(dt, machines) {
    this.justRevealed = false;

    const linked = this.machineIds
      .map((id) => machines.find((m) => m.id === id))
      .filter(Boolean);

    if (linked.length === 0) return;

    // Calculate alignment ratio across all rings of linked machines
    let totalRings = 0;
    let alignedRings = 0;
    let allActivated = true;

    for (const m of linked) {
      if (!m.activated) allActivated = false;
      for (let i = 0; i < m.rings.length; i++) {
        totalRings += 1;
        if (m.isRingAligned(i)) alignedRings += 1;
      }
    }

    const targetProg = totalRings > 0 ? alignedRings / totalRings : 0;
    this.progress += (targetProg - this.progress) * Math.min(1, dt * 8);

    if (allActivated && !this.revealed) {
      this.revealed = true;
      this.justRevealed = true;
    } else if (!allActivated && this.revealed) {
      // Supports timed machines that reset if timer expires before portal/chain completes
      this.revealed = false;
    }

    if (this.revealed) {
      this.revealAnim = Math.min(1, this.revealAnim + dt * 2.2);
    } else {
      this.revealAnim = Math.max(0, this.revealAnim - dt * 2.5);
    }
  }

  render(ctx, elapsedTime, portal = null) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Subtle inscribed floor medallion
    const glowAlpha = this.revealed ? 0.32 : 0.08 + this.progress * 0.14;
    ctx.fillStyle = `rgba(56, 242, 255, ${glowAlpha * 0.45})`;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = this.revealed
      ? 'rgba(78, 255, 176, 0.55)'
      : `rgba(56, 242, 255, ${0.15 + this.progress * 0.35})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.stroke();

    // Progressive edges
    const edgeCount = this.edges.length;
    const activeEdges = this.revealed
      ? edgeCount
      : Math.floor(this.progress * edgeCount);

    for (let i = 0; i < edgeCount; i++) {
      const [aIdx, bIdx] = this.edges[i];
      const a = this.stars[aIdx];
      const b = this.stars[bIdx];
      const lit = i < activeEdges || this.revealed;

      ctx.strokeStyle = this.revealed
        ? `rgba(78, 255, 176, ${0.55 + 0.35 * this.revealAnim})`
        : lit
          ? 'rgba(56, 242, 255, 0.72)'
          : 'rgba(152, 168, 204, 0.16)';
      ctx.lineWidth = lit ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Star nodes
    const starCount = this.stars.length;
    const litStars = this.revealed ? starCount : Math.ceil(this.progress * starCount);
    for (let i = 0; i < starCount; i++) {
      const s = this.stars[i];
      const lit = i < litStars || this.revealed;
      const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 3 + i);
      ctx.fillStyle = this.revealed
        ? '#4effb0'
        : lit
          ? '#38f2ff'
          : 'rgba(180, 195, 235, 0.32)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, lit ? 3.5 + pulse * 1.1 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Small symbol emblem and name under floor projection
    drawCelestialSymbol(
      ctx,
      this.patternKey,
      0,
      58,
      7,
      this.revealed ? '#4effb0' : 'rgba(244, 197, 91, 0.75)'
    );

    ctx.restore();

    // Energy conduit beam toward portal once revealed
    if (this.revealed && portal) {
      ctx.save();
      ctx.strokeStyle = `rgba(78, 255, 176, ${0.28 + 0.16 * Math.sin(elapsedTime * 4)})`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -elapsedTime * 36;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(portal.x, portal.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }
}

export class ConstellationManager {
  constructor() {
    this.constellations = [];
  }

  load(configs = []) {
    this.constellations = configs.map((c) => new Constellation(c));
  }

  update(dt, machines) {
    const newlyRevealed = [];
    for (const c of this.constellations) {
      c.update(dt, machines);
      if (c.justRevealed) {
        newlyRevealed.push(c);
      }
    }
    return newlyRevealed;
  }

  getRevealedCount() {
    return this.constellations.filter((c) => c.revealed).length;
  }

  getTotalCount() {
    return this.constellations.length;
  }

  areAllRevealed() {
    return this.constellations.length > 0 && this.constellations.every((c) => c.revealed);
  }

  render(ctx, elapsedTime, portal = null) {
    for (const c of this.constellations) {
      c.render(ctx, elapsedTime, portal);
    }
  }
}
