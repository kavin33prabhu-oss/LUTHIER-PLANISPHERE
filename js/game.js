/**
 * Core Game & Canvas Rendering Engine
 * Manages the requestAnimationFrame loop, delta time, responsive scaling,
 * camera tracking, and high-level game state transitions.
 */

import { Player } from './player.js';
import { InputManager } from './input.js';
import { stepPlayerPhysics } from './physics.js';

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
    this.walls = [];
    this.solids = [];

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
      this.player.applyMoveInput(move.x, move.y, dt);
      stepPlayerPhysics(this.player, this.world, this.walls, this.solids, dt);
      this.updateCamera(this.player.x, this.player.y, dt);
    } else if (this.camera.shakeTime > 0) {
      this.camera.shakeTime = Math.max(0, this.camera.shakeTime - dt);
    }

    this.input.endFrame();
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
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsedTime * 2);
    ctx.fillStyle = `rgba(56, 242, 255, ${0.08 + pulse * 0.06})`;
    ctx.beginPath();
    ctx.arc(this.world.width / 2, this.world.height / 2, 42, 0, Math.PI * 2);
    ctx.fill();

    this.player.render(ctx, this.elapsedTime);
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
