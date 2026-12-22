/**
 * Soundboard-Fret Planisphere Machine
 * Interactive rotating star-wheel machines with concentric rings,
 * celestial symbol glyphs, smooth angle interpolation, and mouse/keyboard controls.
 */

import { distance } from './physics.js';

export const CELESTIAL_SYMBOLS = {
  lyra: { name: 'Lyra', color: '#38f2ff' },
  cygnus: { name: 'Cygnus', color: '#f4c55b' },
  orion: { name: 'Orion', color: '#9c7cff' },
  vela: { name: 'Vela', color: '#4effb0' },
  draco: { name: 'Draco', color: '#ff7edb' },
  aquila: { name: 'Aquila', color: '#63b8ff' },
  cassiopeia: { name: 'Cassiopeia', color: '#ffd166' },
  polaris: { name: 'Polaris', color: '#ffffff' },
};

export function drawCelestialSymbol(ctx, symbolId, x, y, size = 10, color = '#38f2ff') {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.16);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const s = size;
  switch (symbolId) {
    case 'lyra': {
      // Harp / Diamond with strings
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.72, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.72, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.7);
      ctx.lineTo(0, s * 0.7);
      ctx.stroke();
      break;
    }
    case 'cygnus': {
      // Northern Cross / Swan
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(0, s);
      ctx.moveTo(-s * 0.85, -s * 0.2);
      ctx.lineTo(s * 0.85, -s * 0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -s * 0.2, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'orion': {
      // Hourglass + 3 belt stars
      ctx.beginPath();
      ctx.moveTo(-s * 0.65, -s * 0.85);
      ctx.lineTo(s * 0.65, -s * 0.85);
      ctx.lineTo(-s * 0.65, s * 0.85);
      ctx.lineTo(s * 0.65, s * 0.85);
      ctx.closePath();
      ctx.stroke();
      [-0.3, 0, 0.3].forEach((offset) => {
        ctx.beginPath();
        ctx.arc(s * offset, 0, s * 0.13, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
    case 'vela': {
      // Crescent Sail
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.8, -Math.PI * 0.65, Math.PI * 0.65);
      ctx.lineTo(-s * 0.35, 0);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'draco': {
      // Serpent zigzag
      ctx.beginPath();
      ctx.moveTo(-s * 0.75, -s * 0.65);
      ctx.lineTo(s * 0.45, -s * 0.5);
      ctx.lineTo(-s * 0.45, s * 0.2);
      ctx.lineTo(s * 0.75, s * 0.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s * 0.75, s * 0.7, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'aquila': {
      // Winged Arrow
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.95);
      ctx.lineTo(s * 0.75, s * 0.45);
      ctx.lineTo(0, s * 0.1);
      ctx.lineTo(-s * 0.75, s * 0.45);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, s * 0.1);
      ctx.lineTo(0, s * 0.9);
      ctx.stroke();
      break;
    }
    case 'cassiopeia': {
      // Celestial W Crown
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, -s * 0.55);
      ctx.lineTo(-s * 0.42, s * 0.55);
      ctx.lineTo(0, -s * 0.2);
      ctx.lineTo(s * 0.42, s * 0.55);
      ctx.lineTo(s * 0.85, -s * 0.55);
      ctx.stroke();
      break;
    }
    case 'polaris':
    default: {
      // 8-Point North Star
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? s : s * 0.35;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

export class PlanisphereMachine {
  constructor(config) {
    this.id = config.id;
    this.name = config.name || 'Planisphere Wheel';
    this.x = config.x;
    this.y = config.y;
    this.solidRadius = config.solidRadius || 30;
    this.interactRadius = config.interactRadius || 105;
    this.energyCost = config.energyCost ?? 0;
    this.constellationId = config.constellationId || config.id;
    this.requiredMachineIds = config.requiredMachineIds || [];
    this.syncGroup = config.syncGroup || null;
    this.timedDuration = config.timedDuration || 0; // 0 = permanent once activated
    this.activeTimer = 0;

    this.selectedRing = 0;
    this.activated = false;
    this.activationPulse = 0;
    this.errorFlash = 0;

    // Each ring: { slots: string[], index: number, targetSymbol: string, coupled?: [...] }
    this.rings = (config.rings || []).map((ringCfg, idx) => {
      const slots = ringCfg.slots && ringCfg.slots.length > 0
        ? [...ringCfg.slots]
        : ['lyra', 'cygnus', 'orion', 'vela'];
      const startIndex = ((ringCfg.startIndex ?? 0) % slots.length + slots.length) % slots.length;
      const stepAngle = (Math.PI * 2) / slots.length;
      return {
        label: ringCfg.label || `Ring ${idx + 1}`,
        slots,
        index: startIndex,
        targetSymbol: ringCfg.targetSymbol || slots[0],
        visualAngle: -startIndex * stepAngle,
        targetAngle: -startIndex * stepAngle,
        angularVel: 0,
        alignFlash: 0,
        stepPulse: 0,
        coupled: ringCfg.coupled || [], // [{ ringIndex, delta }]
        syncToMachines: ringCfg.syncToMachines || [], // [{ machineId, ringIndex, delta }]
      };
    });
  }

  isPlayerInRange(player) {
    return distance(player.x, player.y, this.x, this.y) <= this.interactRadius;
  }

  getRingSymbol(ringIdx) {
    const ring = this.rings[ringIdx];
    if (!ring) return null;
    return ring.slots[ring.index];
  }

  isRingAligned(ringIdx) {
    const ring = this.rings[ringIdx];
    if (!ring) return false;
    return ring.slots[ring.index] === ring.targetSymbol;
  }

  isAllAligned() {
    return this.rings.length > 0 && this.rings.every((_, idx) => this.isRingAligned(idx));
  }

  selectRing(ringIdx) {
    if (ringIdx >= 0 && ringIdx < this.rings.length) {
      this.selectedRing = ringIdx;
      return true;
    }
    return false;
  }

  cycleRing() {
    if (this.rings.length === 0) return;
    this.selectedRing = (this.selectedRing + 1) % this.rings.length;
  }

  rotateRing(ringIdx, direction, allMachines = []) {
    // direction: +1 clockwise, -1 anticlockwise
    if (this.activated) return false;
    const ring = this.rings[ringIdx];
    if (!ring) return false;

    this._applyRingStep(ring, direction);

    // Apply coupled rings inside this machine
    for (const link of ring.coupled) {
      const targetRing = this.rings[link.ringIndex];
      if (targetRing) {
        this._applyRingStep(targetRing, direction * (link.delta ?? 1));
      }
    }

    // Apply synchronized rings on other machines (Level 6+)
    for (const sync of ring.syncToMachines) {
      const other = allMachines.find((m) => m.id === sync.machineId);
      if (other && !other.activated && other.rings[sync.ringIndex]) {
        other._applyRingStep(other.rings[sync.ringIndex], direction * (sync.delta ?? 1));
      }
    }

    return true;
  }

  _applyRingStep(ring, delta) {
    const count = ring.slots.length;
    const stepAngle = (Math.PI * 2) / count;
    const wasAligned = ring.slots[ring.index] === ring.targetSymbol;
    // Moving clockwise (+1) advances index consistently with visualAngle
    ring.index = ((ring.index + delta) % count + count) % count;
    ring.targetAngle -= delta * stepAngle;
    ring.stepPulse = 1;
    const nowAligned = ring.slots[ring.index] === ring.targetSymbol;
    if (!wasAligned && nowAligned) {
      ring.alignFlash = 1;
    }
  }

  rotateSelected(direction, allMachines = []) {
    return this.rotateRing(this.selectedRing, direction, allMachines);
  }

  update(dt) {
    // Critically-damped spring rotation per ring for crisp mechanical feel
    const stiffness = 190;
    const damping = 22;
    for (const ring of this.rings) {
      const disp = ring.targetAngle - ring.visualAngle;
      const accel = disp * stiffness - ring.angularVel * damping;
      ring.angularVel += accel * dt;
      ring.visualAngle += ring.angularVel * dt;

      if (Math.abs(disp) < 0.0005 && Math.abs(ring.angularVel) < 0.005) {
        ring.visualAngle = ring.targetAngle;
        ring.angularVel = 0;
      }
      if (ring.alignFlash > 0) {
        ring.alignFlash = Math.max(0, ring.alignFlash - dt * 2.2);
      }
      if (ring.stepPulse > 0) {
        ring.stepPulse = Math.max(0, ring.stepPulse - dt * 3.5);
      }
    }

    if (this.activationPulse > 0) {
      this.activationPulse = Math.max(0, this.activationPulse - dt * 1.4);
    }
    if (this.errorFlash > 0) {
      this.errorFlash = Math.max(0, this.errorFlash - dt * 2.5);
    }

    if (this.activated && this.timedDuration > 0) {
      this.activeTimer -= dt;
      if (this.activeTimer <= 0) {
        this.activated = false;
        this.activeTimer = 0;
      }
    }
  }

  render(ctx, elapsedTime, isFocused = false, isInRange = false, isUnlocked = true) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Interaction halo
    if (isInRange && !this.activated) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 4);
      ctx.strokeStyle = isFocused
        ? `rgba(56, 242, 255, ${0.55 + pulse * 0.3})`
        : `rgba(244, 197, 91, ${0.35 + pulse * 0.25})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, this.interactRadius * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Rosewood & brass plinth
    const baseR = this.solidRadius + 10;
    const baseGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, baseR);
    baseGrad.addColorStop(0, this.activated ? '#174857' : '#2a1d3d');
    baseGrad.addColorStop(1, '#120d22');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = this.errorFlash > 0
      ? '#ff3b7f'
      : this.activated
        ? '#4effb0'
        : isFocused
          ? '#38f2ff'
          : '#f4c55b';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Activation shockwave pulse on plinth
    if (this.activationPulse > 0) {
      const pR = baseR + (1 - this.activationPulse) * 44;
      ctx.strokeStyle = `rgba(78, 255, 176, ${this.activationPulse * 0.85})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, pR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Mini rotating rings right on the machine plinth
    const ringCount = this.rings.length;
    for (let i = 0; i < ringCount; i++) {
      const ring = this.rings[i];
      const r = baseR - 6 - i * Math.min(8, 22 / Math.max(1, ringCount));
      const aligned = this.isRingAligned(i);
      ctx.save();
      ctx.rotate(ring.visualAngle);
      ctx.strokeStyle = this.activated
        ? '#4effb0'
        : ring.alignFlash > 0
          ? `rgba(255, 255, 255, ${0.5 + ring.alignFlash * 0.5})`
          : aligned
            ? '#38f2ff'
            : i === this.selectedRing && isFocused
              ? '#f4c55b'
              : 'rgba(244, 197, 91, 0.45)';
      ctx.lineWidth = i === this.selectedRing && isFocused ? 2.4 + ring.stepPulse : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(8, r), 0, Math.PI * 2);
      ctx.stroke();
      // Mechanical notch tick on mini plinth ring
      ctx.fillStyle = aligned ? '#38f2ff' : '#f4c55b';
      ctx.beginPath();
      ctx.arc(0, -Math.max(8, r), 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Top notch indicator
    ctx.fillStyle = this.isAllAligned() || this.activated ? '#4effb0' : '#f4c55b';
    ctx.beginPath();
    ctx.moveTo(0, -baseR - 7);
    ctx.lineTo(-5, -baseR + 1);
    ctx.lineTo(5, -baseR + 1);
    ctx.closePath();
    ctx.fill();

    // Center star core
    const coreGlow = this.activated ? '#4effb0' : this.isAllAligned() ? '#38f2ff' : '#f4c55b';
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();

    // Lock / Timer / Cost badge below plinth
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    if (!isUnlocked) {
      ctx.fillStyle = '#ff7b9c';
      ctx.fillText('LOCKED', 0, baseR + 16);
    } else if (this.activated && this.timedDuration > 0) {
      ctx.fillStyle = '#4effb0';
      ctx.fillText(`${this.activeTimer.toFixed(1)}s`, 0, baseR + 16);
    } else if (this.activated) {
      ctx.fillStyle = '#4effb0';
      ctx.fillText('ALIGNED', 0, baseR + 16);
    } else if (this.energyCost > 0) {
      ctx.fillStyle = '#a8d8ff';
      ctx.fillText(`⚡ ${this.energyCost}B`, 0, baseR + 16);
    }

    ctx.restore();
  }

  /**
   * Renders the enlarged interactive Planisphere Dial inspector on the canvas
   * when the player is engaged with this machine, returning clickable hitzones.
   */
  renderDialOverlay(ctx, anchorX, anchorY, batteryB, isUnlocked, elapsedTime = 0) {
    const outerRadius = 112;
    const ringCount = this.rings.length;
    const hitZones = {
      center: { x: anchorX, y: anchorY, r: 24 },
      rings: [],
      rotateCCW: { x: anchorX - outerRadius - 28, y: anchorY, r: 20 },
      rotateCW: { x: anchorX + outerRadius + 28, y: anchorY, r: 20 },
    };

    ctx.save();
    // Backdrop halo panel
    ctx.fillStyle = 'rgba(8, 12, 28, 0.92)';
    ctx.strokeStyle = this.isAllAligned() ? 'rgba(78, 255, 176, 0.78)' : 'rgba(56, 242, 255, 0.48)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(anchorX, anchorY, outerRadius + 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Vertical 12 o'clock alignment beam guide
    const beamGrad = ctx.createLinearGradient(anchorX, anchorY - outerRadius - 6, anchorX, anchorY - 24);
    beamGrad.addColorStop(0, this.isAllAligned() ? 'rgba(78, 255, 176, 0.28)' : 'rgba(244, 197, 91, 0.22)');
    beamGrad.addColorStop(1, 'rgba(56, 242, 255, 0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(anchorX - 13, anchorY - outerRadius, 26, outerRadius - 24);

    // Target symbols header above dial
    ctx.fillStyle = '#edf4ff';
    ctx.font = '700 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.name.toUpperCase(), anchorX, anchorY - outerRadius - 38);

    // Draw target recipe strip (from outer ring 0 to inner ring N-1)
    const stripWidth = ringCount * 34;
    const stripStartX = anchorX - stripWidth / 2 + 17;
    ctx.fillStyle = 'rgba(18, 24, 52, 0.92)';
    ctx.strokeStyle = 'rgba(244, 197, 91, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(anchorX - stripWidth / 2 - 12, anchorY - outerRadius - 30, stripWidth + 24, 26, 8);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < ringCount; i++) {
      const rx = stripStartX + i * 34;
      const ry = anchorY - outerRadius - 17;
      const aligned = this.isRingAligned(i);
      const sym = this.rings[i].targetSymbol;
      drawCelestialSymbol(ctx, sym, rx, ry, 8, aligned ? '#4effb0' : '#f4c55b');
    }

    // Draw concentric interactive rings (ring 0 outermost -> inner)
    const minInnerR = 32;
    const bandWidth = (outerRadius - minInnerR) / Math.max(1, ringCount);

    for (let i = 0; i < ringCount; i++) {
      const ring = this.rings[i];
      const rOuter = outerRadius - i * bandWidth;
      const rInner = rOuter - bandWidth + 3;
      const rMid = (rOuter + rInner) / 2;
      const isSel = i === this.selectedRing;
      const aligned = this.isRingAligned(i);

      hitZones.rings.push({ ringIndex: i, rInner, rOuter, x: anchorX, y: anchorY });

      // Ring track with step pulse & alignment flash
      ctx.fillStyle = ring.alignFlash > 0
        ? `rgba(78, 255, 176, ${0.18 + ring.alignFlash * 0.25})`
        : isSel
          ? `rgba(56, 242, 255, ${0.16 + ring.stepPulse * 0.14})`
          : aligned
            ? 'rgba(78, 255, 176, 0.08)'
            : 'rgba(20, 26, 56, 0.72)';
      ctx.beginPath();
      ctx.arc(anchorX, anchorY, rOuter, 0, Math.PI * 2);
      ctx.arc(anchorX, anchorY, rInner, 0, Math.PI * 2, true);
      ctx.fill();

      ctx.strokeStyle = ring.alignFlash > 0
        ? '#ffffff'
        : aligned
          ? '#4effb0'
          : isSel
            ? '#38f2ff'
            : 'rgba(244, 197, 91, 0.42)';
      ctx.lineWidth = isSel ? 2.4 + ring.stepPulse * 0.8 : 1.2;
      ctx.beginPath();
      ctx.arc(anchorX, anchorY, rOuter, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle gear tick marks rotating with ring
      const count = ring.slots.length;
      const step = (Math.PI * 2) / count;
      ctx.strokeStyle = isSel ? 'rgba(56, 242, 255, 0.4)' : 'rgba(244, 197, 91, 0.24)';
      ctx.lineWidth = 1;
      for (let s = 0; s < count; s++) {
        const tickA = -Math.PI / 2 + s * step + ring.visualAngle + step * 0.5;
        ctx.beginPath();
        ctx.moveTo(anchorX + Math.cos(tickA) * (rOuter - 4), anchorY + Math.sin(tickA) * (rOuter - 4));
        ctx.lineTo(anchorX + Math.cos(tickA) * rOuter, anchorY + Math.sin(tickA) * rOuter);
        ctx.stroke();
      }

      // Symbols around this ring (top = -PI/2 corresponds to slot[0] when visualAngle == 0)
      for (let s = 0; s < count; s++) {
        const angle = -Math.PI / 2 + s * step + ring.visualAngle;
        const sx = anchorX + Math.cos(angle) * rMid;
        const sy = anchorY + Math.sin(angle) * rMid;
        const isCurrentTop = s === ring.index;
        const symId = ring.slots[s];
        const col = isCurrentTop
          ? (aligned ? '#4effb0' : '#ffffff')
          : 'rgba(200, 220, 255, 0.55)';
        drawCelestialSymbol(ctx, symId, sx, sy, Math.min(9, bandWidth * 0.34), col);
      }
    }

    // Golden alignment pointer at 12 o'clock
    ctx.fillStyle = this.isAllAligned() ? '#4effb0' : '#f4c55b';
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY - outerRadius + 4);
    ctx.lineTo(anchorX - 7, anchorY - outerRadius - 10);
    ctx.lineTo(anchorX + 7, anchorY - outerRadius - 10);
    ctx.closePath();
    ctx.fill();

    // Center core activate button with ready pulse ring
    const canAfford = batteryB >= this.energyCost;
    const ready = this.isAllAligned() && isUnlocked && canAfford && !this.activated;
    if (ready) {
      const readyPulse = 0.5 + 0.5 * Math.sin(elapsedTime * 6);
      ctx.strokeStyle = `rgba(78, 255, 176, ${0.4 + readyPulse * 0.5})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(anchorX, anchorY, 27 + readyPulse * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = this.activated
      ? '#4effb0'
      : ready
        ? '#38f2ff'
        : '#1a2042';
    ctx.strokeStyle = ready ? '#ffffff' : '#f4c55b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(anchorX, anchorY, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ready || this.activated ? '#07101f' : '#edf4ff';
    ctx.font = '700 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      this.activated ? 'DONE' : ready ? 'ACTIVATE' : `R${this.selectedRing + 1}`,
      anchorX,
      anchorY
    );

    // Rotate CCW (Q) and CW (R) clickable buttons
    this._drawRotateButton(ctx, hitZones.rotateCCW, '↺', 'Q');
    this._drawRotateButton(ctx, hitZones.rotateCW, '↻', 'R');

    // Bottom prompt line
    ctx.textBaseline = 'alphabetic';
    ctx.font = '600 11px "Segoe UI", sans-serif';
    const selRing = this.rings[this.selectedRing];
    const hasCoupling = selRing && (selRing.coupled.length > 0 || selRing.syncToMachines.length > 0);
    let prompt = hasCoupling
      ? '[Q/R] Rotate (Coupled Ring!)  •  [E] Next Ring'
      : '[Q/R] Rotate  •  [E] Next Ring  •  [1-4] Select';
    let promptColor = '#b9c9ef';
    if (!isUnlocked) {
      prompt = 'Complete prerequisite machine first';
      promptColor = '#ff7b9c';
    } else if (this.isAllAligned() && !canAfford) {
      prompt = `Need ${this.energyCost} Battery B Energy!`;
      promptColor = '#ff598f';
    } else if (ready) {
      prompt = 'Aligned! Press [E] or Click Core to Activate';
      promptColor = '#4effb0';
    }
    ctx.fillStyle = promptColor;
    ctx.fillText(prompt, anchorX, anchorY + outerRadius + 30);

    ctx.restore();
    return hitZones;
  }

  _drawRotateButton(ctx, btn, glyph, keyLabel) {
    ctx.save();
    ctx.fillStyle = 'rgba(16, 22, 48, 0.92)';
    ctx.strokeStyle = '#f4c55b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(btn.x, btn.y, btn.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f4c55b';
    ctx.font = '700 15px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, btn.x, btn.y - 2);

    ctx.fillStyle = '#98a8cc';
    ctx.font = '600 9px "Segoe UI", sans-serif';
    ctx.fillText(keyLabel, btn.x, btn.y + 13);
    ctx.restore();
  }
}
