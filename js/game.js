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
import { CollectibleManager, SkyPortal, SCORE_VALUES } from './collectibles.js';
import { LEVELS } from './levels.js';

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
    this.collectibles = new CollectibleManager();
    this.portal = null;
    this.score = 0;
    this.levelTime = 0;
    this.collapseRemaining = 0;
    this.levelBonusAwarded = false;
    this.scoredConstellations = new Set();
    this.portalScored = false;
    this.lastLevelSummary = null;
    this.currentLevelIndex = 0;
    this.currentLevelConfig = null;
    this.floorHints = [];
    this.walls = [];
    this.ui = null;
    this.audio = null;
    this.storage = null;
    this.particles = null;
    this.screenShakeEnabled = true;
    this.solids = [];
    this.machines = [];
    this._solidColliders = [];
    this._backdropCache = null;
    this.constellations = new ConstellationManager();
    this.engagedMachine = null;
    this.lastDialHitZones = null;

    this.viewport = {
      displayW: LOGICAL_WIDTH,
      displayH: LOGICAL_HEIGHT,
      scale: 1,
      dpr: 1,
    };

    this.resizeCanvas();
    this._boundResize = () => this.resizeCanvas();
    window.addEventListener('resize', this._boundResize);
    window.addEventListener('orientationchange', this._boundResize);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', this._boundResize);
    }
    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this._resizeObserver = new ResizeObserver(this._boundResize);
      this._resizeObserver.observe(this.canvas.parentElement);
    }
  }

  resizeCanvas() {
    const shell = this.canvas.parentElement;
    const vv = window.visualViewport;
    const shellRect = shell ? shell.getBoundingClientRect() : null;
    const availW = Math.max(320, shellRect && shellRect.width > 0 ? shellRect.width : (vv ? vv.width : window.innerWidth));
    const availH = Math.max(200, shellRect && shellRect.height > 0 ? shellRect.height : (vv ? vv.height : window.innerHeight));
    const aspect = LOGICAL_WIDTH / LOGICAL_HEIGHT;

    let displayW = availW;
    let displayH = displayW / aspect;
    if (displayH > availH) {
      displayH = availH;
      displayW = displayH * aspect;
    }

    const roundedW = Math.floor(displayW);
    const roundedH = Math.floor(displayH);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const backingW = Math.floor(LOGICAL_WIDTH * dpr);
    const backingH = Math.floor(LOGICAL_HEIGHT * dpr);

    this.canvas.style.width = `${roundedW}px`;
    this.canvas.style.height = `${roundedH}px`;
    if (this.canvas.width !== backingW || this.canvas.height !== backingH) {
      this.canvas.width = backingW;
      this.canvas.height = backingH;
    }

    this.dpr = dpr;
    this.viewport = {
      displayW: roundedW,
      displayH: roundedH,
      scale: roundedW / LOGICAL_WIDTH,
      dpr,
    };

    if (this.ui && this.ui.touchControls) {
      this.ui.touchControls.updateVisibility();
    }
  }

  triggerScreenShake(intensity = 6, duration = 0.22) {
    if (!this.screenShakeEnabled) return;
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
      if (this.ui) this.ui.sync();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  loadLevel(index) {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
    const cfg = LEVELS[safeIdx];
    this.currentLevelIndex = safeIdx;
    this.currentLevelConfig = cfg;

    this.world.width = cfg.worldWidth || LOGICAL_WIDTH;
    this.world.height = cfg.worldHeight || LOGICAL_HEIGHT;
    this.floorHints = cfg.floorHints || [];

    this.player.reset(cfg.playerStart.x, cfg.playerStart.y);
    this.battery.configure(cfg.battery || {});
    this.obstacles.load(cfg);
    this.collectibles.load(cfg.collectibles || []);
    this.machines = (cfg.machines || []).map((m) => new PlanisphereMachine(m));
    this._solidColliders = [...this.solids, ...this.machines];
    this.constellations.load(cfg.constellations || []);
    this.portal = cfg.portal ? new SkyPortal(cfg.portal) : null;
    if (this.particles) {
      this.particles.initAmbient(this.world.width, this.world.height, 48);
    }

    this.engagedMachine = null;
    this.lastDialHitZones = null;
    this.score = 0;
    this.levelTime = 0;
    this.collapseRemaining = cfg.collapseTime || 0;
    this.levelBonusAwarded = false;
    this.scoredConstellations = new Set();
    this.portalScored = false;
    this.lastLevelSummary = null;
    this.gameOverReason = '';
    this.levelFadeAlpha = 1;
    this.levelBannerTimer = 2.4;

    if (this.ui) {
      this.ui.subView = 'main';
    }
    if (this.input) {
      this.input.endFrame();
    }

    // Snap camera immediately to player on level load
    this.camera.x = Math.max(
      0,
      Math.min(Math.max(0, this.world.width - LOGICAL_WIDTH), this.player.x - LOGICAL_WIDTH / 2)
    );
    this.camera.y = Math.max(
      0,
      Math.min(Math.max(0, this.world.height - LOGICAL_HEIGHT), this.player.y - LOGICAL_HEIGHT / 2)
    );

    this.state = GAME_STATES.PLAYING;
  }

  restartLevel() {
    this.loadLevel(this.currentLevelIndex);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this._boundResize);
    window.removeEventListener('orientationchange', this._boundResize);
    if (window.visualViewport) {
      window.visualViewport.removeEventListener('resize', this._boundResize);
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this.ui && this.ui.touchControls) {
      this.ui.touchControls.destroy();
    }
    if (this.input) this.input.destroy();
  }

  update(dt) {
    if (this.input.wasPressed('Escape')) {
      if (this.state === GAME_STATES.PLAYING) {
        if (this.ui) this.ui.subView = 'main';
        this.state = GAME_STATES.PAUSED;
      } else if (this.state === GAME_STATES.PAUSED) {
        if (this.ui && this.ui.subView !== 'main') {
          this.ui.subView = 'main';
          this.ui.forceRefresh();
        } else {
          this.state = GAME_STATES.PLAYING;
        }
      } else if (this.state === GAME_STATES.MENU && this.ui && this.ui.subView !== 'main') {
        this.ui.subView = 'main';
        this.ui.forceRefresh();
      }
    }

    if (this.state === GAME_STATES.PLAYING) {
      this.levelTime += dt;
      if (this.levelFadeAlpha > 0) {
        this.levelFadeAlpha = Math.max(0, this.levelFadeAlpha - dt * 2.2);
      }
      if (this.levelBannerTimer > 0) {
        this.levelBannerTimer = Math.max(0, this.levelBannerTimer - dt);
      }
      if (this.currentLevelConfig && this.currentLevelConfig.collapseTime > 0) {
        this.collapseRemaining = Math.max(0, this.collapseRemaining - dt);
        if (this.collapseRemaining <= 0) {
          this.triggerGameOver('Harmonic Collapse — The acoustic workshop collapsed before stabilization!');
          this.input.endFrame();
          return;
        }
      }
      const move = this.input.getMovementVector();

      if (this.input.wasPressed('Space')) {
        const dashed = this.player.tryStartDash(move.x, move.y, this.battery);
        if (dashed) {
          this.onPlayerDash();
        } else if (this.audio) {
          this.audio.playError();
        }
      }

      this.player.applyMoveInput(move.x, move.y, dt);
      if (Math.hypot(this.player.vx, this.player.vy) > 45 && !this.player.isDashing) {
        this.player.footstepTimer += dt;
        if (this.player.footstepTimer >= 0.34) {
          this.player.footstepTimer = 0;
          if (this.audio) this.audio.playStep();
        }
      }
      this.battery.update(dt, this.player.isDashing);
      stepPlayerPhysics(
        this.player,
        this.world,
        this.obstacles.walls,
        this._solidColliders,
        dt
      );

      const hazardHit = this.obstacles.update(this.elapsedTime, this.player);
      if (hazardHit) {
        this.handleHazardHit(hazardHit);
      }

      const newlyCollected = this.collectibles.update(this.player);
      for (const item of newlyCollected) {
        this.onItemCollected(item);
      }

      this.updateMachines(dt);
      this.handleMachineInputs();
      this.updatePortal(dt);
      this.checkBatteryBDepletion();
      if (this.particles) {
        this.particles.update(dt, this.world.width, this.world.height);
      }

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

  onRingRotated(machine) {
    const aligned = machine.isRingAligned(machine.selectedRing);
    if (this.audio) this.audio.playRotate(aligned);
    if (aligned && this.particles) {
      this.particles.spawnBurst(machine.x, machine.y, '#38f2ff', 8, 80);
    }
  }

  onConstellationRevealed(constellation) {
    if (!this.scoredConstellations.has(constellation.id)) {
      this.scoredConstellations.add(constellation.id);
      this.score += SCORE_VALUES.CONSTELLATION;
      if (this.particles) {
        this.particles.spawnConstellationActivation(constellation, this.portal);
        this.particles.spawnPopup(constellation.x, constellation.y - 38, `+${SCORE_VALUES.CONSTELLATION} CONSTELLATION`, '#4effb0');
        this.particles.triggerFlash('#38f2ff', 0.18);
      }
      if (this.audio) this.audio.playConstellationActivate();
    }
  }

  onItemCollected(item) {
    if (item.energyA > 0) this.battery.restoreMovement(item.energyA);
    if (item.energyB > 0) this.battery.restorePlanisphere(item.energyB);

    let pts = SCORE_VALUES.CRYSTAL;
    let color = '#38f2ff';
    if (item.type === 'fragment') {
      pts = SCORE_VALUES.STAR_FRAGMENT;
      color = '#f4c55b';
    } else if (item.type === 'bonus_piece') {
      pts = SCORE_VALUES.BONUS_PIECE;
      color = '#b48eff';
    }
    this.score += pts;

    if (this.particles) {
      this.particles.spawnBurst(item.x, item.y, color, 14, 130);
      this.particles.spawnPopup(item.x, item.y - 16, `+${pts}`, color);
    }
    if (this.audio) this.audio.playCollect(item.type);
  }

  updatePortal(dt) {
    if (!this.portal) return;
    const allDone = this.constellations.areAllRevealed();
    if (allDone && !this.portal.active) {
      this.portal.activate();
      if (!this.portalScored) {
        this.portalScored = true;
        this.score += SCORE_VALUES.PORTAL_ACTIVATE;
      }
      this.onPortalActivated();
    } else if (!allDone && this.portal.active) {
      this.portal.deactivate();
    }

    this.portal.update(dt);

    if (this.portal.isPlayerInside(this.player)) {
      this.completeCurrentLevel();
    }
  }

  onPortalActivated() {
    if (this.audio) this.audio.playPortalOpen();
    if (this.particles && this.portal) {
      this.particles.spawnRing(this.portal.x, this.portal.y, '#4effb0', 120);
      this.particles.spawnBurst(this.portal.x, this.portal.y, '#38f2ff', 28, 190);
      this.particles.spawnPopup(this.portal.x, this.portal.y - 44, 'PORTAL OPEN!', '#4effb0');
    }
  }

  checkBatteryBDepletion() {
    if (this.state !== GAME_STATES.PLAYING) return;
    const remainingMachines = this.machines.filter((m) => !m.activated && m.energyCost > 0);
    if (remainingMachines.length === 0) return;

    const minCost = Math.min(...remainingMachines.map((m) => m.energyCost));
    if (
      this.battery.planisphere < minCost &&
      !this.collectibles.hasUncollectedPlanisphereEnergy()
    ) {
      this.triggerGameOver('Planisphere Battery B Depleted — No energy crystals remain to power the wheels.');
    }
  }

  completeCurrentLevel() {
    if (this.levelBonusAwarded) return;
    this.levelBonusAwarded = true;

    const baseComplete = SCORE_VALUES.LEVEL_COMPLETE;
    const noDamageBonus = this.player.damageTakenCount === 0 ? SCORE_VALUES.NO_DAMAGE : 0;
    const energyBonus = Math.round(this.battery.getTotalRemainingPercent() * 3);
    const parTime = (this.currentLevelConfig && this.currentLevelConfig.parTime) || 90;
    const efficiencyBonus = this.levelTime <= parTime
      ? Math.round((parTime - this.levelTime) * 4)
      : 0;

    this.score = Math.max(
      0,
      this.score + baseComplete + noDamageBonus + energyBonus + efficiencyBonus
    );

    const prevBest = this.storage
      ? ((this.storage.loadProgress().bestScores || {})[(this.currentLevelIndex ?? 0) + 1] || 0)
      : 0;

    const stars = this.computeStarsEarned();
    this.lastLevelSummary = {
      levelNumber: (this.currentLevelIndex ?? 0) + 1,
      levelTitle: (this.currentLevelConfig && this.currentLevelConfig.title) || 'Workshop',
      score: this.score,
      isNewBest: this.score > prevBest,
      stars,
      constellationsRevealed: this.constellations.getRevealedCount(),
      constellationsTotal: this.constellations.getTotalCount(),
      collectibles: this.collectibles.getCollectedStats(),
      noDamage: this.player.damageTakenCount === 0,
      noDamageBonus,
      energyBonus,
      efficiencyBonus,
      timeSeconds: Math.round(this.levelTime),
    };

    if (this.currentLevelIndex === 9) {
      this.state = GAME_STATES.VICTORY;
    } else {
      this.state = GAME_STATES.LEVEL_COMPLETE;
    }
    this.onLevelCompleted(this.lastLevelSummary);
  }

  computeStarsEarned() {
    const thresholds = (this.currentLevelConfig && this.currentLevelConfig.starThresholds) || {
      two: 2000,
      three: 2800,
    };
    if (this.score >= thresholds.three && this.player.damageTakenCount <= 1) return 3;
    if (this.score >= thresholds.two && this.player.damageTakenCount <= 3) return 2;
    return 1;
  }

  onLevelCompleted(summary) {
    if (this.audio) this.audio.playLevelComplete();
    if (this.storage && summary) {
      this.storage.recordLevelCompletion(summary, LEVELS.length);
    }
  }

  handleMachineInputs() {
    const click = this.input.consumeClick();
    if (click && this.engagedMachine && this.lastDialHitZones) {
      const hz = this.lastDialHitZones;
      if (distance(click.x, click.y, hz.rotateCCW.x, hz.rotateCCW.y) <= hz.rotateCCW.r + 4) {
        this.engagedMachine.rotateSelected(-1, this.machines);
        this.onRingRotated(this.engagedMachine);
        return;
      }
      if (distance(click.x, click.y, hz.rotateCW.x, hz.rotateCW.y) <= hz.rotateCW.r + 4) {
        this.engagedMachine.rotateSelected(1, this.machines);
        this.onRingRotated(this.engagedMachine);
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
          if (this.audio) this.audio.playRotate(false);
          return;
        }
      }
    }

    // Also allow clicking directly onto a machine in world coordinates
    if (click) {
      const wx = click.x + this.camera.x;
      const wy = click.y + this.camera.y;
      for (const m of this.machines) {
        if (distance(wx, wy, m.x, m.y) <= m.solidRadius + 22) {
          if (m.isPlayerInRange(this.player)) {
            this.engagedMachine = m;
            m.cycleRing();
            if (this.audio) this.audio.playRotate(false);
          } else if (this.particles) {
            this.particles.spawnPopup(m.x, m.y - 38, 'Move closer to tune', '#f4c55b');
          }
          return;
        }
      }
    }

    if (!this.engagedMachine) return;
    if (!this.isMachineUnlocked(this.engagedMachine)) return;

    if (this.input.wasPressed('KeyQ')) {
      this.engagedMachine.rotateSelected(-1, this.machines);
      this.onRingRotated(this.engagedMachine);
    }
    if (this.input.wasPressed('KeyR')) {
      this.engagedMachine.rotateSelected(1, this.machines);
      this.onRingRotated(this.engagedMachine);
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
    if (this.audio) this.audio.playDash();
    if (this.particles) {
      this.particles.spawnBurst(this.player.x, this.player.y, '#38f2ff', 10, 110);
    }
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
      this.score = Math.max(0, this.score - SCORE_VALUES.DAMAGE_PENALTY);
      this.triggerScreenShake(7, 0.22);
      this.onPlayerDamaged();
    }
  }

  onPlayerDamaged() {
    if (this.audio) this.audio.playDamage();
    if (this.particles) {
      this.particles.spawnBurst(this.player.x, this.player.y, '#ff3b7f', 16, 150);
      this.particles.spawnPopup(this.player.x, this.player.y - 24, `-${SCORE_VALUES.DAMAGE_PENALTY}`, '#ff3b7f');
      this.particles.triggerFlash('#ff3b7f', 0.28);
    }
    if (this.player.hp <= 0) {
      this.triggerGameOver('Resonance Shattered — Your health reached zero.');
    }
  }

  triggerGameOver(reason = 'Workshop Resonance Lost.') {
    this.gameOverReason = reason;
    this.state = GAME_STATES.GAME_OVER;
    if (this.audio) this.audio.playGameOver();
  }

  tryActivateMachine(machine) {
    if (!machine || machine.activated) return false;
    if (!this.isMachineUnlocked(machine) || !machine.isAllAligned()) {
      machine.errorFlash = 1;
      if (this.audio) this.audio.playError();
      return false;
    }
    if (!this.battery.consumePlanisphere(machine.energyCost)) {
      machine.errorFlash = 1;
      if (this.audio) this.audio.playError();
      if (this.particles) {
        this.particles.spawnPopup(machine.x, machine.y - 42, 'LOW BATTERY B!', '#ff598f');
      }
      return false;
    }
    machine.activated = true;
    machine.activationPulse = 1;
    if (machine.timedDuration > 0) {
      machine.activeTimer = machine.timedDuration;
    }
    if (this.particles) {
      this.particles.spawnRing(machine.x, machine.y, '#4effb0', 85);
      this.particles.spawnBurst(machine.x, machine.y, '#f4c55b', 20, 160);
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

  _ensureBackdropCache(w, h) {
    if (
      this._backdropCache &&
      this._backdropCache.width === w &&
      this._backdropCache.height === h
    ) {
      return this._backdropCache;
    }

    const offscreen = document.createElement('canvas');
    offscreen.width = w;
    offscreen.height = h;
    const bctx = offscreen.getContext('2d');

    // Deep acoustic soundboard gradient
    const grad = bctx.createRadialGradient(w * 0.5, h * 0.45, 80, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    grad.addColorStop(0, '#161736');
    grad.addColorStop(0.55, '#0d1129');
    grad.addColorStop(1, '#070a18');
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, w, h);

    // Subtle inlaid soundboard grain & brass fret lines
    bctx.strokeStyle = 'rgba(244, 197, 91, 0.05)';
    bctx.lineWidth = 1;
    const fretSpacing = 80;
    for (let x = fretSpacing; x < w; x += fretSpacing) {
      bctx.beginPath();
      bctx.moveTo(x, 0);
      bctx.lineTo(x, h);
      bctx.stroke();
    }

    bctx.strokeStyle = 'rgba(56, 242, 255, 0.04)';
    for (let y = fretSpacing; y < h; y += fretSpacing) {
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.lineTo(w, y);
      bctx.stroke();
    }

    // Decorative acoustic rosette rings in center of workshop floor
    const cx = w / 2;
    const cy = h / 2;
    bctx.strokeStyle = 'rgba(244, 197, 91, 0.08)';
    bctx.lineWidth = 2;
    [130, 170, 260].forEach((r) => {
      bctx.beginPath();
      bctx.arc(cx, cy, r, 0, Math.PI * 2);
      bctx.stroke();
    });

    // Outer workshop brass border
    bctx.strokeStyle = 'rgba(244, 197, 91, 0.25)';
    bctx.lineWidth = 4;
    bctx.strokeRect(12, 12, w - 24, h - 24);

    this._backdropCache = offscreen;
    return offscreen;
  }

  renderWorkshopBackdrop(ctx) {
    const cache = this._ensureBackdropCache(this.world.width, this.world.height);
    ctx.drawImage(cache, 0, 0);
  }

  renderWorld(ctx) {
    if (this.state === GAME_STATES.MENU) {
      this._renderMenuBackdropAstrolabe(ctx);
      return;
    }
    this.obstacles.renderFloorLayer(ctx);

    // Render inlaid floor tutorial/hint plaques
    for (const hint of this.floorHints) {
      ctx.save();
      ctx.fillStyle = 'rgba(180, 210, 255, 0.52)';
      ctx.font = '600 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(hint.text, hint.x, hint.y);
      ctx.restore();
    }

    this.constellations.render(ctx, this.elapsedTime, this.portal || null);
    if (this.portal) this.portal.render(ctx, this.elapsedTime);
    this.collectibles.render(ctx, this.elapsedTime);

    for (const m of this.machines) {
      const isFocused = m === this.engagedMachine;
      const inRange = m.isPlayerInRange(this.player);
      const unlocked = this.isMachineUnlocked(m);
      m.render(ctx, this.elapsedTime, isFocused, inRange, unlocked);
    }

    this.obstacles.renderTopLayer(ctx, this.elapsedTime);
    this.player.render(ctx, this.elapsedTime);
    if (this.particles) {
      this.particles.renderWorld(ctx);
    }
  }

  _renderMenuBackdropAstrolabe(ctx) {
    const cx = LOGICAL_WIDTH / 2;
    const cy = LOGICAL_HEIGHT / 2;
    ctx.save();

    // Twinkling celestial starfield across the menu canvas
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 197 + 83) % (LOGICAL_WIDTH - 80)) + 40;
      const sy = ((i * 131 + 57) % (LOGICAL_HEIGHT - 80)) + 40;
      const twinkle = 0.22 + 0.55 * (0.5 + 0.5 * Math.sin(this.elapsedTime * (1.4 + (i % 5) * 0.35) + i));
      ctx.fillStyle = i % 3 === 0 ? `rgba(244, 197, 91, ${twinkle})` : `rgba(56, 242, 255, ${twinkle})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3) * 0.6 + 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(cx, cy);

    // Outer ambient glow behind the menu card
    const halo = ctx.createRadialGradient(0, 0, 40, 0, 0, 360);
    halo.addColorStop(0, 'rgba(56, 242, 255, 0.12)');
    halo.addColorStop(0.5, 'rgba(244, 197, 91, 0.05)');
    halo.addColorStop(1, 'rgba(7, 10, 23, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 360, 0, Math.PI * 2);
    ctx.fill();

    // Rotating astrolabe rings with orbiting star nodes
    [110, 180, 260, 340].forEach((r, idx) => {
      const speed = idx % 2 === 0 ? 0.12 + idx * 0.02 : -(0.09 + idx * 0.02);
      ctx.save();
      ctx.rotate(this.elapsedTime * speed);
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(56, 242, 255, 0.24)' : 'rgba(244, 197, 91, 0.2)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Orbiting star marker on each ring
      const nodeCount = idx + 2;
      for (let n = 0; n < nodeCount; n++) {
        const a = (n * Math.PI * 2) / nodeCount;
        ctx.fillStyle = idx % 2 === 0 ? 'rgba(56, 242, 255, 0.65)' : 'rgba(244, 197, 91, 0.65)';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
    ctx.restore();
  }

  renderScreenOverlays(ctx) {
    if (this.particles) {
      this.particles.renderScreenFlash(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }
    if (this.state === GAME_STATES.PLAYING && this.levelFadeAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(7, 10, 23, ${this.levelFadeAlpha})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.restore();
    }
    if (this.state === GAME_STATES.PLAYING && this.levelBannerTimer > 0 && this.currentLevelConfig) {
      const alpha = Math.min(1, this.levelBannerTimer * 1.4, (2.4 - this.levelBannerTimer) * 4 + 0.2);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = 'rgba(10, 14, 34, 0.84)';
      ctx.strokeStyle = 'rgba(244, 197, 91, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(LOGICAL_WIDTH / 2 - 220, 96, 440, 52, 12);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#38f2ff';
      ctx.font = '700 11px "Segoe UI", sans-serif';
      ctx.fillText(`LEVEL ${this.currentLevelConfig.number} · ${this.currentLevelConfig.difficulty.toUpperCase()}`, LOGICAL_WIDTH / 2, 116);
      ctx.fillStyle = '#f4c55b';
      ctx.font = '800 18px "Segoe UI", sans-serif';
      ctx.fillText(this.currentLevelConfig.title.toUpperCase(), LOGICAL_WIDTH / 2, 138);
      ctx.restore();
    }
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
        this.isMachineUnlocked(this.engagedMachine),
        this.elapsedTime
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
