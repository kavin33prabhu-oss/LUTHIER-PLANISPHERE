/**
 * Core Game & Canvas Rendering Engine
 * Manages the requestAnimationFrame loop, delta time, responsive scaling,
 * camera tracking, and high-level game state transitions.
 */

import { Player } from './player.js';
import { InputManager } from './input.js';
import { stepPlayerPhysics, distance, clamp } from './physics.js';
import { PlanisphereMachine } from './planisphere.js';
import { ConstellationManager } from './constellation.js';
import { DualBatterySystem } from './battery.js';
import { ObstacleManager } from './obstacles.js';

export const GAME_STATES = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
};

export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

export class GameEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = GAME_STATES.MENU;
    this.rafId = null;
    this.lastTime = 0;
    this.elapsedTime = 0;

    // Logical camera viewport inside the current level world
    this.camera = {
      x: 0,
      y: 0,
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
      shakeTime: 0,
      shakeIntensity: 0,
    };

    // World bounds (levels can override up to larger dimensions)
    this.world = {
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
      theme: 'workshop',
    };

    this.player = new Player(LOGICAL_WIDTH * 0.25, LOGICAL_HEIGHT * 0.5);
    this.input = new InputManager(canvas);
    this.battery = new DualBatterySystem();
    this.obstacles = new ObstacleManager();
    this.walls = [];
    this.solids = [];
    this.machines = [];
    this.constellations = new ConstellationManager();
    this.engagedMachine = null;
    this.lastDialHitZones = null;

    this.resizeCanvas();
    this._boundResize = () => this.resizeCanvas();
    window.addEventListener('resize', this._boundResize);
  }

  resizeCanvas() {
    const shell = this.canvas.parentElement;
    const availW = shell ? shell.clientWidth : window.innerWidth;
    const availH = shell ? shell.clientHeight : window.innerHeight;
    const aspect = LOGICAL_WIDTH / LOGICAL_HEIGHT;

    let displayW = availW;
    let displayH = displayW / aspect;
    if (displayH > availH) {
      displayH = availH;
      displayW = displayH * aspect;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.style.width = `${Math.floor(displayW)}px`;
    this.canvas.style.height = `${Math.floor(displayH)}px`;
    this.canvas.width = Math.floor(LOGICAL_WIDTH * dpr);
    this.canvas.height = Math.floor(LOGICAL_HEIGHT * dpr);
    this.dpr = dpr;
  }

  triggerScreenShake(intensity = 6, duration = 0.22) {
    this.camera.shakeIntensity = Math.max(this.camera.shakeIntensity, intensity);
    this.camera.shakeTime = Math.max(this.camera.shakeTime, duration);
  }

  updateCamera(targetX, targetY, dt) {
    const desiredX = targetX - LOGICAL_WIDTH / 2;
    const desiredY = targetY - LOGICAL_HEIGHT / 2;
    const maxX = Math.max(0, this.world.width - LOGICAL_WIDTH);
    const maxY = Math.max(0, this.world.height - LOGICAL_HEIGHT);

    const clampedX = Math.max(0, Math.min(maxX, desiredX));
    const clampedY = Math.max(0, Math.min(maxY, desiredY));
    const lerp = Math.min(1, dt * 8);

    this.camera.x += (clampedX - this.camera.x) * lerp;
    this.camera.y += (clampedY - this.camera.y) * lerp;

    if (this.camera.shakeTime > 0) {
      this.camera.shakeTime = Math.max(0, this.camera.shakeTime - dt);
      if (this.camera.shakeTime === 0) {
        this.camera.shakeIntensity = 0;
      }
    }
  }

  start() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      // Clamp dt to avoid huge simulation jumps after tab switches
      const dt = Math.min(rawDt, 0.05);
      this.elapsedTime += dt;

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this._boundResize);
    if (this.input) this.input.destroy();
  }

  update(dt) {
    if (this.input.wasPressed('Escape')) {
      if (this.state === GAME_STATES.PLAYING) {
        this.state = GAME_STATES.PAUSED;
      } else if (this.state === GAME_STATES.PAUSED) {
        this.state = GAME_STATES.PLAYING;
      }
    }

    if (this.state === GAME_STATES.PLAYING) {
      const move = this.input.getMovementVector();

      if (this.input.wasPressed('Space')) {
        const dashed = this.player.tryStartDash(move.x, move.y, this.battery);
        if (dashed) {
          this.onPlayerDash();
        }
      }

      this.player.applyMoveInput(move.x, move.y, dt);
      this.battery.update(dt, this.player.isDashing);
      stepPlayerPhysics(
        this.player,
        this.world,
        this.obstacles.walls,
        [...this.solids, ...this.machines],
        dt
      );

      const hazardHit = this.obstacles.update(this.elapsedTime, this.player);
      if (hazardHit) {
        this.handleHazardHit(hazardHit);
      }

      this.updateMachines(dt);
      this.handleMachineInputs();

      this.updateCamera(this.player.x, this.player.y, dt);
    } else if (this.camera.shakeTime > 0) {
      this.camera.shakeTime = Math.max(0, this.camera.shakeTime - dt);
    }

    this.input.endFrame();
  }

  isMachineUnlocked(machine) {
    if (!machine.requiredMachineIds || machine.requiredMachineIds.length === 0) return true;
    return machine.requiredMachineIds.every((reqId) => {
      const req = this.machines.find((m) => m.id === reqId);
      return req && req.activated;
    });
  }

  updateMachines(dt) {
    let nearest = null;
    let nearestDist = Infinity;
    for (const m of this.machines) {
      m.update(dt);
      const d = distance(this.player.x, this.player.y, m.x, m.y);
      if (d <= m.interactRadius && d < nearestDist) {
        nearest = m;
        nearestDist = d;
      }
    }
    this.engagedMachine = nearest;

    const newlyRevealed = this.constellations.update(dt, this.machines);
    for (const c of newlyRevealed) {
      this.onConstellationRevealed(c);
    }
  }

  onConstellationRevealed(_constellation) {
    // Hooked by scoring, particles, and audio systems
  }

  handleMachineInputs() {
    const click = this.input.consumeClick();
    if (click && this.engagedMachine && this.lastDialHitZones) {
      const hz = this.lastDialHitZones;
      if (distance(click.x, click.y, hz.rotateCCW.x, hz.rotateCCW.y) <= hz.rotateCCW.r + 4) {
        this.engagedMachine.rotateSelected(-1, this.machines);
        return;
      }
      if (distance(click.x, click.y, hz.rotateCW.x, hz.rotateCW.y) <= hz.rotateCW.r + 4) {
        this.engagedMachine.rotateSelected(1, this.machines);
        return;
      }
      if (distance(click.x, click.y, hz.center.x, hz.center.y) <= hz.center.r + 4) {
        this.tryActivateMachine(this.engagedMachine);
        return;
      }
      const distFromCenter = distance(click.x, click.y, hz.center.x, hz.center.y);
      for (const rZone of hz.rings) {
        if (distFromCenter >= rZone.rInner && distFromCenter <= rZone.rOuter) {
          this.engagedMachine.selectRing(rZone.ringIndex);
          return;
        }
      }
    }

    // Also allow clicking directly onto a machine in world coordinates when in range
    if (click) {
      const wx = click.x + this.camera.x;
      const wy = click.y + this.camera.y;
      for (const m of this.machines) {
        if (distance(wx, wy, m.x, m.y) <= m.solidRadius + 16 && m.isPlayerInRange(this.player)) {
          this.engagedMachine = m;
          m.cycleRing();
          return;
        }
      }
    }

    if (!this.engagedMachine) return;
    if (!this.isMachineUnlocked(this.engagedMachine)) return;

    if (this.input.wasPressed('KeyQ')) {
      this.engagedMachine.rotateSelected(-1, this.machines);
    }
    if (this.input.wasPressed('KeyR')) {
      this.engagedMachine.rotateSelected(1, this.machines);
    }
    if (this.input.wasPressed('Digit1')) this.engagedMachine.selectRing(0);
    if (this.input.wasPressed('Digit2')) this.engagedMachine.selectRing(1);
    if (this.input.wasPressed('Digit3')) this.engagedMachine.selectRing(2);
    if (this.input.wasPressed('Digit4')) this.engagedMachine.selectRing(3);

    if (this.input.wasPressed('KeyE')) {
      if (this.engagedMachine.isAllAligned()) {
        this.tryActivateMachine(this.engagedMachine);
      } else {
        this.engagedMachine.cycleRing();
      }
    }
  }

  onPlayerDash() {
    // Hooked by particles & audio
  }

  handleHazardHit(hit) {
    if (hit.type === 'abyss') {
      const damaged = this.player.takeDamage(hit.damage, 0, 0);
      this.player.x = this.player.lastSafeX;
      this.player.y = this.player.lastSafeY;
      this.player.vx = 0;
      this.player.vy = 0;
      if (damaged) {
        this.triggerScreenShake(7, 0.25);
        this.onPlayerDamaged();
      }
      return;
    }

    const knockSpeed = 320;
    const damaged = this.player.takeDamage(
      hit.damage,
      (hit.nx || 0) * knockSpeed,
      (hit.ny || 0) * knockSpeed
    );
    if (damaged) {
      this.triggerScreenShake(7, 0.22);
      this.onPlayerDamaged();
    }
  }

  onPlayerDamaged() {
    if (this.player.hp <= 0) {
      this.triggerGameOver('Resonance Shattered — Your health reached zero.');
    }
  }

  triggerGameOver(reason = 'Workshop Resonance Lost.') {
    this.gameOverReason = reason;
    this.state = GAME_STATES.GAME_OVER;
  }

  tryActivateMachine(machine) {
    if (!machine || machine.activated) return false;
    if (!this.isMachineUnlocked(machine) || !machine.isAllAligned()) {
      machine.errorFlash = 1;
      return false;
    }
    if (!this.battery.consumePlanisphere(machine.energyCost)) {
      machine.errorFlash = 1;
      return false;
    }
    machine.activated = true;
    machine.activationPulse = 1;
    if (machine.timedDuration > 0) {
      machine.activeTimer = machine.timedDuration;
    }
    return true;
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Clear full logical viewport
    ctx.fillStyle = '#070a17';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Apply camera transform + shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.camera.shakeTime > 0) {
      shakeX = (Math.random() - 0.5) * 2 * this.camera.shakeIntensity;
      shakeY = (Math.random() - 0.5) * 2 * this.camera.shakeIntensity;
    }

    ctx.save();
    ctx.translate(-this.camera.x + shakeX, -this.camera.y + shakeY);
    this.renderWorkshopBackdrop(ctx);
    this.renderWorld(ctx);
    ctx.restore();

    this.renderAtmosphereOverlay(ctx);
    this.renderScreenOverlays(ctx);
    ctx.restore();
  }

  renderWorkshopBackdrop(ctx) {
    const w = this.world.width;
    const h = this.world.height;

    // Deep acoustic soundboard gradient
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 80, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    grad.addColorStop(0, '#161736');
    grad.addColorStop(0.55, '#0d1129');
    grad.addColorStop(1, '#070a18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle inlaid soundboard grain & brass fret lines
    ctx.strokeStyle = 'rgba(244, 197, 91, 0.05)';
    ctx.lineWidth = 1;
    const fretSpacing = 80;
    for (let x = fretSpacing; x < w; x += fretSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(56, 242, 255, 0.04)';
    for (let y = fretSpacing; y < h; y += fretSpacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Decorative acoustic rosette rings in center of workshop floor
    const cx = w / 2;
    const cy = h / 2;
    ctx.strokeStyle = 'rgba(244, 197, 91, 0.08)';
    ctx.lineWidth = 2;
    [130, 170, 260].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Outer workshop brass border
    ctx.strokeStyle = 'rgba(244, 197, 91, 0.25)';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, w - 24, h - 24);
  }

  renderWorld(ctx) {
    this.obstacles.renderFloorLayer(ctx);
    this.constellations.render(ctx, this.elapsedTime, this.portal || null);

    for (const m of this.machines) {
      const isFocused = m === this.engagedMachine;
      const inRange = m.isPlayerInRange(this.player);
      const unlocked = this.isMachineUnlocked(m);
      m.render(ctx, this.elapsedTime, isFocused, inRange, unlocked);
    }

    this.obstacles.renderTopLayer(ctx, this.elapsedTime);
    this.player.render(ctx, this.elapsedTime);
  }

  renderScreenOverlays(ctx) {
    if (this.state === GAME_STATES.PLAYING && this.engagedMachine && !this.engagedMachine.activated) {
      const sx = clamp(this.engagedMachine.x - this.camera.x, 165, LOGICAL_WIDTH - 165);
      let sy = this.engagedMachine.y - this.camera.y - 165;
      if (sy < 175) {
        sy = clamp(this.engagedMachine.y - this.camera.y + 175, 175, LOGICAL_HEIGHT - 165);
      }
      const batteryB = this.battery ? this.battery.planisphere : 100;
      this.lastDialHitZones = this.engagedMachine.renderDialOverlay(
        ctx,
        sx,
        sy,
        batteryB,
        this.isMachineUnlocked(this.engagedMachine)
      );
    } else {
      this.lastDialHitZones = null;
    }
  }

  renderAtmosphereOverlay(ctx) {
    // Soft dark vignette around viewport edges
    const vig = ctx.createRadialGradient(
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT / 2,
      LOGICAL_HEIGHT * 0.36,
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT / 2,
      LOGICAL_WIDTH * 0.65
    );
    vig.addColorStop(0, 'rgba(7, 10, 23, 0)');
    vig.addColorStop(1, 'rgba(4, 6, 15, 0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }
}
