/**
 * UI & Menu Controller
 * Renders Main Menu, Level Select, How to Play, Settings, Credits,
 * Gameplay HUD, Pause Menu, Level Complete, Game Over, and Final Victory screens.
 */

import { GAME_STATES } from './game.js';
import { LEVELS } from './levels.js';
import { TouchControls } from './touch.js';

export class GameUI {
  constructor(rootElement, engine) {
    this.root = rootElement;
    this.engine = engine;
    this.subView = 'main'; // 'main' | 'levels' | 'howto' | 'settings' | 'credits'
    this.previousOverlayState = GAME_STATES.MENU;
    this.lastRenderedKey = '';

    this._buildShell();
  }

  _buildShell() {
    this.root.innerHTML = '';

    // Persistent HUD container
    this.hudEl = document.createElement('div');
    this.hudEl.id = 'hud-layer';
    this.hudEl.className = 'hidden';
    this.hudEl.innerHTML = `
      <div class="hud-top">
        <div class="hud-cluster">
          <div class="hud-card">
            <div class="hud-level-title" id="hud-level-title">LEVEL 1</div>
            <div class="hud-objective" id="hud-objective">Objective</div>
          </div>
          <div class="hud-collapse-badge hidden" id="hud-collapse">COLLAPSE: 00:00</div>
        </div>
        <div class="hud-cluster">
          <div class="hud-card hud-bars">
            <div class="gauge" id="gauge-hp">
              <div class="gauge-label"><span>HEALTH</span><span id="hud-hp-val">100</span></div>
              <div class="gauge-track">
                <div class="gauge-ghost" id="hud-hp-ghost" style="width:100%"></div>
                <div class="gauge-fill fill-hp" id="hud-hp-bar" style="width:100%"></div>
              </div>
            </div>
            <div class="gauge" id="gauge-ba">
              <div class="gauge-label"><span>BAT A · MOVE</span><span id="hud-ba-val">100</span></div>
              <div class="gauge-track">
                <div class="gauge-ghost" id="hud-ba-ghost" style="width:100%"></div>
                <div class="gauge-fill fill-bat-a" id="hud-ba-bar" style="width:100%"></div>
              </div>
            </div>
            <div class="gauge" id="gauge-bb">
              <div class="gauge-label"><span>BAT B · WHEEL</span><span id="hud-bb-val">100</span></div>
              <div class="gauge-track">
                <div class="gauge-ghost" id="hud-bb-ghost" style="width:100%"></div>
                <div class="gauge-fill fill-bat-b" id="hud-bb-bar" style="width:100%"></div>
              </div>
            </div>
            <div class="gauge" id="gauge-dash" style="min-width:96px">
              <div class="gauge-label"><span>DASH</span><span id="hud-dash-val">READY</span></div>
              <div class="gauge-track"><div class="gauge-fill fill-dash" id="hud-dash-bar" style="width:100%"></div></div>
            </div>
          </div>
          <div class="hud-card hud-stat">
            <div class="hud-stat-label">Constellations</div>
            <div class="hud-stat-value" id="hud-const">0 / 1</div>
          </div>
          <div class="hud-card hud-stat">
            <div class="hud-stat-label">Score</div>
            <div class="hud-stat-value" id="hud-score">0</div>
          </div>
          <button class="icon-btn" id="hud-pause-btn" title="Pause (ESC)">❚❚ PAUSE</button>
        </div>
      </div>
      <div class="hud-bottom">
        <div class="hud-controls-mini">
          Move: <b>WASD / Arrows</b> · Dash: <b>SPACE</b> · Interact/Activate: <b>E</b> · Rotate Ring: <b>Q / R</b> · Click Wheel · Pause: <b>ESC</b>
        </div>
      </div>
    `;

    this.overlayEl = document.createElement('div');
    this.overlayEl.id = 'overlay-layer';
    this.overlayEl.className = 'overlay-backdrop';

    this.root.appendChild(this.hudEl);
    this.root.appendChild(this.overlayEl);

    if (this.engine.input) {
      this.touchControls = new TouchControls(this.hudEl, this.engine.input);
    }

    this.hudRefs = {
      levelTitle: this.hudEl.querySelector('#hud-level-title'),
      objective: this.hudEl.querySelector('#hud-objective'),
      collapse: this.hudEl.querySelector('#hud-collapse'),
      gaugeHp: this.hudEl.querySelector('#gauge-hp'),
      gaugeBa: this.hudEl.querySelector('#gauge-ba'),
      gaugeBb: this.hudEl.querySelector('#gauge-bb'),
      gaugeDash: this.hudEl.querySelector('#gauge-dash'),
      hpVal: this.hudEl.querySelector('#hud-hp-val'),
      hpBar: this.hudEl.querySelector('#hud-hp-bar'),
      hpGhost: this.hudEl.querySelector('#hud-hp-ghost'),
      baVal: this.hudEl.querySelector('#hud-ba-val'),
      baBar: this.hudEl.querySelector('#hud-ba-bar'),
      baGhost: this.hudEl.querySelector('#hud-ba-ghost'),
      bbVal: this.hudEl.querySelector('#hud-bb-val'),
      bbBar: this.hudEl.querySelector('#hud-bb-bar'),
      bbGhost: this.hudEl.querySelector('#hud-bb-ghost'),
      dashVal: this.hudEl.querySelector('#hud-dash-val'),
      dashBar: this.hudEl.querySelector('#hud-dash-bar'),
      constVal: this.hudEl.querySelector('#hud-const'),
      scoreVal: this.hudEl.querySelector('#hud-score'),
      pauseBtn: this.hudEl.querySelector('#hud-pause-btn'),
    };
    this.hudAnim = {
      hpPct: 100,
      baPct: 100,
      bbPct: 100,
      prevBa: 100,
      prevBb: 100,
      bbSurgeTimer: 0,
    };

    this.hudRefs.pauseBtn.addEventListener('click', () => {
      if (this.engine.state === GAME_STATES.PLAYING) {
        this.engine.state = GAME_STATES.PAUSED;
      }
    });
  }

  sync() {
    const state = this.engine.state;
    const isPlaying = state === GAME_STATES.PLAYING;

    this.hudEl.classList.toggle('hidden', !isPlaying);
    if (isPlaying) {
      this._updateHud();
      if (this.touchControls) this.touchControls.updateVisibility();
    }

    const overlayKey = `${state}:${this.subView}:${this.engine.currentLevelIndex}:${this.engine.audio ? this.engine.audio.muted : false}`;
    if (state === GAME_STATES.PLAYING) {
      this.overlayEl.classList.add('hidden');
      this.lastRenderedKey = overlayKey;
      return;
    }

    this.overlayEl.classList.remove('hidden');
    if (overlayKey !== this.lastRenderedKey) {
      this.lastRenderedKey = overlayKey;
      this._renderOverlay(state);
    }
  }

  forceRefresh() {
    this.lastRenderedKey = '';
    this.sync();
  }

  _updateHud() {
    const e = this.engine;
    const cfg = e.currentLevelConfig;
    if (cfg) {
      this.hudRefs.levelTitle.textContent = `LEVEL ${cfg.number} · ${cfg.title.toUpperCase()} (${cfg.difficulty})`;
      this.hudRefs.objective.textContent = e.constellations.areAllRevealed()
        ? 'Portal Activated! Reach the glowing Sky Portal!'
        : cfg.objectiveText;
    }

    if (cfg && cfg.collapseTime > 0) {
      this.hudRefs.collapse.classList.remove('hidden');
      const mins = Math.floor(e.collapseRemaining / 60);
      const secs = Math.floor(e.collapseRemaining % 60);
      this.hudRefs.collapse.textContent = `COLLAPSE: ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    } else {
      this.hudRefs.collapse.classList.add('hidden');
    }

    const hp = Math.ceil(e.player.hp);
    const hpTargetPct = Math.max(0, (hp / e.player.maxHp) * 100);
    this.hudAnim.hpPct += (hpTargetPct - this.hudAnim.hpPct) * 0.25;
    this.hudRefs.hpVal.textContent = `${hp}`;
    this.hudRefs.hpBar.style.width = `${this.hudAnim.hpPct.toFixed(1)}%`;
    this.hudRefs.hpGhost.style.width = `${hpTargetPct.toFixed(1)}%`;
    this.hudRefs.gaugeHp.classList.toggle('low-energy', hp <= 30);

    const ba = Math.round(e.battery.movement);
    const baTargetPct = Math.max(0, Math.min(100, (e.battery.movement / e.battery.maxMovement) * 100));
    this.hudAnim.baPct += (baTargetPct - this.hudAnim.baPct) * 0.28;
    const baRegen = !e.player.isDashing && e.battery.movement < e.battery.maxMovement;
    this.hudRefs.baVal.textContent = baRegen ? `${ba} ↑` : `${ba}`;
    this.hudRefs.baBar.style.width = `${this.hudAnim.baPct.toFixed(1)}%`;
    this.hudRefs.baGhost.style.width = `${baTargetPct.toFixed(1)}%`;
    this.hudRefs.gaugeBa.classList.toggle('low-energy', !e.battery.canDash() || e.battery.lowMovementWarning > 0);
    this.hudRefs.gaugeBa.classList.toggle('recharging', baRegen);

    const bb = Math.round(e.battery.planisphere);
    const bbTargetPct = Math.max(0, Math.min(100, (e.battery.planisphere / e.battery.maxPlanisphere) * 100));
    if (e.battery.planisphere > this.hudAnim.prevBb + 0.5) {
      this.hudAnim.bbSurgeTimer = 18;
    }
    this.hudAnim.prevBb = e.battery.planisphere;
    if (this.hudAnim.bbSurgeTimer > 0) this.hudAnim.bbSurgeTimer -= 1;

    this.hudAnim.bbPct += (bbTargetPct - this.hudAnim.bbPct) * 0.22;
    this.hudRefs.bbVal.textContent = `${bb}`;
    this.hudRefs.bbBar.style.width = `${this.hudAnim.bbPct.toFixed(1)}%`;
    this.hudRefs.bbGhost.style.width = `${bbTargetPct.toFixed(1)}%`;
    this.hudRefs.gaugeBb.classList.toggle('low-energy', e.battery.lowPlanisphereWarning > 0 || (e.engagedMachine && !e.battery.canActivatePlanisphere(e.engagedMachine.energyCost)));
    this.hudRefs.gaugeBb.classList.toggle('recharging', this.hudAnim.bbSurgeTimer > 0);

    const cdMax = e.player.dashCooldownMax || 0.42;
    const cd = e.player.dashCooldown;
    const readyPct = cd <= 0 ? 100 : Math.max(0, (1 - cd / cdMax) * 100);
    this.hudRefs.dashVal.textContent = cd <= 0 ? (e.battery.canDash() ? 'READY' : 'LOW BAT') : `${cd.toFixed(1)}s`;
    this.hudRefs.dashBar.style.width = `${readyPct}%`;
    this.hudRefs.gaugeDash.classList.toggle('low-energy', cd <= 0 && !e.battery.canDash());

    this.hudRefs.constVal.textContent = `${e.constellations.getRevealedCount()} / ${e.constellations.getTotalCount()}`;
    this.hudRefs.scoreVal.textContent = `${e.score.toLocaleString()}`;
  }

  _renderOverlay(state) {
    if (state === GAME_STATES.MENU) {
      if (this.subView === 'levels') return this._renderLevelSelect();
      if (this.subView === 'howto') return this._renderHowToPlay();
      if (this.subView === 'settings') return this._renderSettings(GAME_STATES.MENU);
      if (this.subView === 'credits') return this._renderCredits();
      return this._renderMainMenu();
    }
    if (state === GAME_STATES.PAUSED) {
      if (this.subView === 'settings') return this._renderSettings(GAME_STATES.PAUSED);
      return this._renderPauseMenu();
    }
    if (state === GAME_STATES.LEVEL_COMPLETE) {
      return this._renderLevelComplete();
    }
    if (state === GAME_STATES.GAME_OVER) {
      return this._renderGameOver();
    }
    if (state === GAME_STATES.VICTORY) {
      return this._renderVictory();
    }
  }

  _getProgressSnapshot() {
    if (this.engine.storage) {
      return this.engine.storage.loadProgress();
    }
    return { unlockedLevel: 1, completedLevels: {}, bestScores: {}, stars: {} };
  }

  _renderMainMenu() {
    const progress = this._getProgressSnapshot();
    const continueIdx = Math.min(LEVELS.length - 1, Math.max(0, (progress.unlockedLevel || 1) - 1));
    const clearedCount = Object.keys(progress.completedLevels || {}).length;
    const totalStars = Object.values(progress.stars || {}).reduce((a, b) => a + b, 0);
    const totalScore = Object.values(progress.bestScores || {}).reduce((a, b) => a + b, 0);

    this.overlayEl.innerHTML = `
      <div class="menu-panel narrow main-menu-panel">
        <div class="menu-emblem" aria-hidden="true">
          <svg viewBox="0 0 80 80" width="64" height="64">
            <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(244,197,91,0.55)" stroke-width="1.6" stroke-dasharray="6 4"/>
            <circle cx="40" cy="40" r="23" fill="none" stroke="rgba(56,242,255,0.75)" stroke-width="1.6"/>
            <path d="M40 10 L44 35 L70 40 L44 45 L40 70 L36 45 L10 40 L36 35 Z" fill="rgba(56,242,255,0.28)" stroke="#f4c55b" stroke-width="1.4"/>
            <circle cx="40" cy="40" r="4.5" fill="#f4c55b"/>
          </svg>
        </div>
        <div class="game-eyebrow">G1744 · Acoustic Celestial Action-Puzzle</div>
        <h1 class="game-title shimmer-title">LUTHIER PLANISPHERE</h1>
        <p class="game-subtitle">
          Tune mysterious star-wheel machines inside the acoustic workshop, align celestial constellations, manage your dual-battery gauge, and escape through the sky portals.
        </p>
        <div class="menu-stats-pill">
          <span>Cleared: <b>${clearedCount}/10</b></span>
          <span>Stars: <b>${totalStars}/30 ★</b></span>
          <span>Best Total: <b>${totalScore.toLocaleString()}</b></span>
        </div>
        <div class="btn-stack menu-stagger">
          <button class="game-btn primary" id="btn-play">▶ ${progress.unlockedLevel > 1 ? `Continue (Level ${continueIdx + 1})` : 'Play Game'}</button>
          <button class="game-btn" id="btn-levels">★ Level Selection (1–10)</button>
          <button class="game-btn" id="btn-howto">? How to Play</button>
          <button class="game-btn" id="btn-settings">⚙ Settings</button>
          <button class="game-btn" id="btn-credits">✦ Credits</button>
        </div>
      </div>
    `;

    this.overlayEl.querySelector('#btn-play').onclick = () => {
      this.subView = 'main';
      this.engine.loadLevel(continueIdx);
    };
    this.overlayEl.querySelector('#btn-levels').onclick = () => {
      this.subView = 'levels';
      this.forceRefresh();
    };
    this.overlayEl.querySelector('#btn-howto').onclick = () => {
      this.subView = 'howto';
      this.forceRefresh();
    };
    this.overlayEl.querySelector('#btn-settings').onclick = () => {
      this.previousOverlayState = GAME_STATES.MENU;
      this.subView = 'settings';
      this.forceRefresh();
    };
    this.overlayEl.querySelector('#btn-credits').onclick = () => {
      this.subView = 'credits';
      this.forceRefresh();
    };
  }

  _renderLevelSelect() {
    const progress = this._getProgressSnapshot();
    const cardsHtml = LEVELS.map((lvl, idx) => {
      const unlocked = lvl.number <= (progress.unlockedLevel || 1);
      const stars = (progress.stars && progress.stars[lvl.number]) || 0;
      const best = (progress.bestScores && progress.bestScores[lvl.number]) || 0;
      const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      return `
        <div class="level-card ${unlocked ? '' : 'locked'}" data-idx="${idx}">
          <div class="level-card-num">Level ${lvl.number} · ${lvl.difficulty}</div>
          <div class="level-card-title">${lvl.title}</div>
          <div class="level-card-meta">
            <span class="stars-inline">${unlocked ? starStr : '🔒 LOCKED'}</span>
            <span>${best > 0 ? `Best: ${best}` : unlocked ? 'Ready' : ''}</span>
          </div>
        </div>
      `;
    }).join('');

    this.overlayEl.innerHTML = `
      <div class="menu-panel">
        <div class="game-eyebrow">Acoustic Workshop Stages</div>
        <h2 class="game-title" style="font-size:30px">LEVEL SELECTION</h2>
        <div class="level-grid">${cardsHtml}</div>
        <div class="btn-row">
          <button class="game-btn" id="btn-back-menu">← Back to Main Menu</button>
        </div>
      </div>
    `;

    this.overlayEl.querySelectorAll('.level-card:not(.locked)').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.idx);
        this.subView = 'main';
        this.engine.loadLevel(idx);
      });
    });
    this.overlayEl.querySelector('#btn-back-menu').onclick = () => {
      this.subView = 'main';
      this.forceRefresh();
    };
  }

  _renderHowToPlay() {
    this.overlayEl.innerHTML = `
      <div class="menu-panel">
        <div class="game-eyebrow">Workshop Manual</div>
        <h2 class="game-title" style="font-size:30px">HOW TO PLAY</h2>
        <div class="info-grid">
          <div class="info-box">
            <h3>Controls</h3>
            <b>WASD / Arrows:</b> Move Luthier<br/>
            <b>SPACE:</b> High-Speed Dash<br/>
            <b>E:</b> Cycle Ring / Activate Wheel<br/>
            <b>Q / R:</b> Rotate Ring CCW / CW<br/>
            <b>Mouse Click:</b> Select Ring, Rotate, or Activate Core<br/>
            <b>ESC:</b> Pause Game
          </div>
          <div class="info-box">
            <h3>Dual-Battery System</h3>
            <b>Battery A (Movement):</b> Powers high-speed dashes. Slowly recharges automatically when not dashing.<br/><br/>
            <b>Battery B (Planisphere):</b> Powers celestial wheel activations. Collect cyan <b>Energy Crystals</b> to recharge!
          </div>
          <div class="info-box">
            <h3>Planisphere & Portals</h3>
            Stand near a star-wheel machine. Align every concentric ring to match the golden <b>Target Strip</b> at the 12 o'clock notch, then press <b>E</b> or click the center core. Reveal all constellations to open the <b>Sky Portal</b>!
          </div>
          <div class="info-box">
            <h3>Scoring & Hazards</h3>
            Avoid red <b>Dissonant Strings</b>, rotors, and abyss chasms.<br/>
            Constellation: <b>+500</b> · Crystal: <b>+100</b><br/>
            Star Fragment: <b>+250</b> · Bonus Piece: <b>+300</b><br/>
            Portal: <b>+300</b> · Level Clear: <b>+1,000</b> · No Damage: <b>+500</b>
          </div>
        </div>
        <div class="btn-row">
          <button class="game-btn" id="btn-back-howto">← Back</button>
        </div>
      </div>
    `;
    this.overlayEl.querySelector('#btn-back-howto').onclick = () => {
      this.subView = 'main';
      this.forceRefresh();
    };
  }

  _renderSettings(returnState) {
    const audio = this.engine.audio;
    const master = audio ? Math.round(audio.masterVolume * 100) : 80;
    const music = audio ? Math.round(audio.musicVolume * 100) : 55;
    const sfx = audio ? Math.round(audio.sfxVolume * 100) : 85;
    const muted = audio ? audio.muted : false;
    const shakeOn = this.engine.screenShakeEnabled !== false;
    const touchMode = this.touchControls ? this.touchControls.mode : 'auto';
    const touchLabel = touchMode === 'on' ? 'Always On' : touchMode === 'off' ? 'Off' : 'Auto';

    this.overlayEl.innerHTML = `
      <div class="menu-panel narrow">
        <div class="game-eyebrow">Audio & Preferences</div>
        <h2 class="game-title" style="font-size:28px">SETTINGS</h2>
        <div class="setting-row">
          <span>Master Volume</span>
          <div class="setting-slider-wrap">
            <input type="range" id="set-master" min="0" max="100" value="${master}" />
            <span class="setting-pct" id="val-master">${master}%</span>
          </div>
        </div>
        <div class="setting-row">
          <span>Ambient Music</span>
          <div class="setting-slider-wrap">
            <input type="range" id="set-music" min="0" max="100" value="${music}" />
            <span class="setting-pct" id="val-music">${music}%</span>
          </div>
        </div>
        <div class="setting-row">
          <span>Sound Effects</span>
          <div class="setting-slider-wrap">
            <input type="range" id="set-sfx" min="0" max="100" value="${sfx}" />
            <span class="setting-pct" id="val-sfx">${sfx}%</span>
          </div>
        </div>
        <div class="setting-row">
          <span>Mute All Audio</span>
          <button class="game-btn" id="set-mute">${muted ? '🔇 Muted' : '🔊 Sound On'}</button>
        </div>
        <div class="setting-row">
          <span>Screen Shake</span>
          <button class="game-btn" id="set-shake">${shakeOn ? '✦ Enabled' : 'Disabled'}</button>
        </div>
        <div class="setting-row">
          <span>Touch Controls</span>
          <button class="game-btn" id="set-touch">${touchLabel}</button>
        </div>
        <div class="btn-row">
          ${returnState === GAME_STATES.MENU ? '<button class="game-btn danger" id="set-reset">Reset Saved Progress</button>' : ''}
          <button class="game-btn primary" id="set-back">Done</button>
        </div>
      </div>
    `;

    const saveAllSettings = () => {
      if (this.engine.storage) {
        this.engine.storage.saveSettings({
          masterVolume: audio ? audio.masterVolume : 0.8,
          musicVolume: audio ? audio.musicVolume : 0.55,
          sfxVolume: audio ? audio.sfxVolume : 0.85,
          muted: audio ? audio.muted : false,
          screenShake: this.engine.screenShakeEnabled !== false,
          touchMode: this.touchControls ? this.touchControls.mode : 'auto',
        });
      }
    };

    const masterValEl = this.overlayEl.querySelector('#val-master');
    const musicValEl = this.overlayEl.querySelector('#val-music');
    const sfxValEl = this.overlayEl.querySelector('#val-sfx');

    this.overlayEl.querySelector('#set-master').oninput = (e) => {
      const pct = Number(e.target.value);
      if (audio) audio.setMasterVolume(pct / 100);
      if (masterValEl) masterValEl.textContent = `${pct}%`;
      saveAllSettings();
    };
    this.overlayEl.querySelector('#set-music').oninput = (e) => {
      const pct = Number(e.target.value);
      if (audio) audio.setMusicVolume(pct / 100);
      if (musicValEl) musicValEl.textContent = `${pct}%`;
      saveAllSettings();
    };
    this.overlayEl.querySelector('#set-sfx').oninput = (e) => {
      const pct = Number(e.target.value);
      if (audio) audio.setSfxVolume(pct / 100);
      if (sfxValEl) sfxValEl.textContent = `${pct}%`;
      saveAllSettings();
    };
    this.overlayEl.querySelector('#set-mute').onclick = () => {
      if (audio) audio.toggleMute();
      saveAllSettings();
      this.forceRefresh();
    };
    this.overlayEl.querySelector('#set-shake').onclick = () => {
      this.engine.screenShakeEnabled = !this.engine.screenShakeEnabled;
      saveAllSettings();
      this.forceRefresh();
    };
    this.overlayEl.querySelector('#set-touch').onclick = () => {
      if (this.touchControls) {
        const order = ['auto', 'on', 'off'];
        const next = order[(order.indexOf(this.touchControls.mode) + 1) % order.length];
        this.touchControls.setMode(next);
        saveAllSettings();
      }
      this.forceRefresh();
    };
    const resetBtn = this.overlayEl.querySelector('#set-reset');
    if (resetBtn) {
      let armed = false;
      resetBtn.onclick = () => {
        if (!armed) {
          armed = true;
          resetBtn.textContent = 'Confirm Reset?';
          return;
        }
        if (this.engine.storage) {
          this.engine.storage.resetProgress();
          resetBtn.textContent = 'Progress Reset ✓';
          resetBtn.disabled = true;
        }
      };
    }
    this.overlayEl.querySelector('#set-back').onclick = () => {
      this.subView = 'main';
      this.forceRefresh();
    };
  }

  _renderCredits() {
    this.overlayEl.innerHTML = `
      <div class="menu-panel narrow">
        <div class="game-eyebrow">Project G1744</div>
        <h2 class="game-title" style="font-size:28px">CREDITS</h2>
        <p class="game-subtitle" style="margin-bottom:16px">
          <b>LUTHIER PLANISPHERE</b><br/>
          Built with vanilla HTML5 Canvas, CSS3, and modular ES6 JavaScript.<br/><br/>
          All geometric constellation glyphs, acoustic workshop shaders, particle effects, and Web Audio API ambient harmonies & sound effects are procedurally crafted in-engine.<br/><br/>
          Licensed under the MIT License.
        </p>
        <div class="btn-row">
          <button class="game-btn" id="btn-back-credits">← Back</button>
        </div>
      </div>
    `;
    this.overlayEl.querySelector('#btn-back-credits').onclick = () => {
      this.subView = 'main';
      this.forceRefresh();
    };
  }

  _renderPauseMenu() {
    const cfg = this.engine.currentLevelConfig;
    const audio = this.engine.audio;
    const muted = audio ? audio.muted : false;
    const revealed = this.engine.constellations.getRevealedCount();
    const total = this.engine.constellations.getTotalCount();
    const hp = Math.ceil(this.engine.player.hp);
    const secs = Math.round(this.engine.levelTime || 0);

    this.overlayEl.innerHTML = `
      <div class="menu-panel narrow">
        <div class="game-eyebrow">Workshop Suspended</div>
        <h2 class="game-title" style="font-size:32px">PAUSED</h2>
        <p class="game-subtitle" style="margin-bottom:14px">${cfg ? `Level ${cfg.number}: ${cfg.title} (${cfg.difficulty})` : ''}</p>
        <div class="pause-stats">
          <span>Score: <b>${this.engine.score.toLocaleString()}</b></span>
          <span>Constellations: <b>${revealed}/${total}</b></span>
          <span>Health: <b>${hp}</b></span>
          <span>Time: <b>${secs}s</b></span>
        </div>
        <div class="btn-stack">
          <button class="game-btn primary" id="btn-resume">▶ Resume</button>
          <button class="game-btn" id="btn-restart">↻ Restart Level</button>
          <button class="game-btn" id="btn-pause-mute">${muted ? '🔇 Unmute Audio' : '🔊 Mute Audio'}</button>
          <button class="game-btn" id="btn-pause-settings">⚙ Settings</button>
          <button class="game-btn" id="btn-pause-levels">★ Level Selection</button>
          <button class="game-btn danger" id="btn-quit-menu">Main Menu</button>
        </div>
      </div>
    `;
    this.overlayEl.querySelector('#btn-resume').onclick = () => {
      this.engine.state = GAME_STATES.PLAYING;
    };
    this.overlayEl.querySelector('#btn-restart').onclick = () => {
      this.engine.restartLevel();
    };
    this.overlayEl.querySelector('#btn-pause-mute').onclick = () => {
      if (audio) {
        audio.toggleMute();
        if (this.engine.storage) {
          const cur = this.engine.storage.loadSettings();
          this.engine.storage.saveSettings({ ...cur, muted: audio.muted });
        }
      }
      this.forceRefresh();
    };
    this.overlayEl.querySelector('#btn-pause-settings').onclick = () => {
      this.subView = 'settings';
      this.forceRefresh();
    };
    this.overlayEl.querySelector('#btn-pause-levels').onclick = () => {
      this.subView = 'levels';
      this.engine.state = GAME_STATES.MENU;
    };
    this.overlayEl.querySelector('#btn-quit-menu').onclick = () => {
      this.subView = 'main';
      this.engine.state = GAME_STATES.MENU;
    };
  }

  _renderLevelComplete() {
    const s = this.engine.lastLevelSummary || {
      levelNumber: 1,
      levelTitle: '',
      score: this.engine.score,
      isNewBest: false,
      stars: 1,
      constellationsRevealed: 1,
      constellationsTotal: 1,
      collectibles: { collected: 0, total: 0 },
      noDamageBonus: 0,
      energyBonus: 0,
      efficiencyBonus: 0,
    };
    const nextIdx = Math.min(LEVELS.length - 1, this.engine.currentLevelIndex + 1);
    const nextLevel = LEVELS[nextIdx];
    const starsHtml = [0, 1, 2]
      .map((i) => `<span class="star-slot ${i < s.stars ? 'earned star-pop' : 'unearned'}" style="animation-delay:${0.12 + i * 0.16}s">${i < s.stars ? '★' : '☆'}</span>`)
      .join('');

    this.overlayEl.innerHTML = `
      <div class="menu-panel narrow completion-panel">
        <div class="game-eyebrow">Level ${s.levelNumber} · ${s.levelTitle}</div>
        <h2 class="game-title" style="font-size:32px">LEVEL COMPLETED</h2>
        <div class="star-showcase">${starsHtml}</div>
        ${s.isNewBest ? '<div class="new-best-badge">★ NEW PERSONAL BEST ★</div>' : ''}
        <div class="summary-stats">
          <div class="summary-stat"><div class="label">Final Score</div><div class="val" id="lc-score-val">${s.score.toLocaleString()}</div></div>
          <div class="summary-stat"><div class="label">Constellations</div><div class="val">${s.constellationsRevealed} / ${s.constellationsTotal}</div></div>
          <div class="summary-stat"><div class="label">Collectibles</div><div class="val">${s.collectibles.collected} / ${s.collectibles.total}</div></div>
          <div class="summary-stat"><div class="label">Time & Damage</div><div class="val">${s.timeSeconds || 0}s · ${s.noDamage ? 'No Hit!' : 'Hit'}</div></div>
        </div>
        <div class="bonus-pills">
          <span>Energy Bonus: <b>+${s.energyBonus || 0}</b></span>
          <span>Time Bonus: <b>+${s.efficiencyBonus || 0}</b></span>
          <span>No-Hit Bonus: <b>+${s.noDamageBonus || 0}</b></span>
        </div>
        <div class="btn-row">
          <button class="game-btn" id="btn-replay">↻ Replay</button>
          <button class="game-btn primary" id="btn-continue">Next: ${nextLevel ? nextLevel.title : 'Continue'} →</button>
        </div>
      </div>
    `;

    // Animate score count-up smoothly
    const scoreEl = this.overlayEl.querySelector('#lc-score-val');
    if (scoreEl && s.score > 0 && typeof requestAnimationFrame === 'function') {
      const target = s.score;
      const start = performance.now();
      const dur = 550;
      const step = (now) => {
        if (!scoreEl.isConnected) return;
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        scoreEl.textContent = Math.round(target * eased).toLocaleString();
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    this.overlayEl.querySelector('#btn-replay').onclick = () => {
      this.engine.restartLevel();
    };
    this.overlayEl.querySelector('#btn-continue').onclick = () => {
      this.engine.loadLevel(nextIdx);
    };
  }

  _renderGameOver() {
    this.overlayEl.innerHTML = `
      <div class="menu-panel narrow">
        <div class="game-eyebrow" style="color:#ff598f">Resonance Failure</div>
        <h2 class="game-title" style="font-size:34px">GAME OVER</h2>
        <p class="game-subtitle">${this.engine.gameOverReason || 'The workshop harmonic collapsed.'}</p>
        <div class="btn-stack">
          <button class="game-btn primary" id="btn-retry">↻ Retry Level</button>
          <button class="game-btn" id="btn-go-levels">★ Level Selection</button>
          <button class="game-btn" id="btn-go-menu">Main Menu</button>
        </div>
      </div>
    `;
    this.overlayEl.querySelector('#btn-retry').onclick = () => {
      this.engine.restartLevel();
    };
    this.overlayEl.querySelector('#btn-go-levels').onclick = () => {
      this.subView = 'levels';
      this.engine.state = GAME_STATES.MENU;
    };
    this.overlayEl.querySelector('#btn-go-menu').onclick = () => {
      this.subView = 'main';
      this.engine.state = GAME_STATES.MENU;
    };
  }

  _renderVictory() {
    const progress = this._getProgressSnapshot();
    const s = this.engine.lastLevelSummary || { score: this.engine.score, stars: 3 };
    const totalBestScore = Object.values(progress.bestScores || {}).reduce((a, b) => a + b, 0) || s.score;
    const totalStars = Object.values(progress.stars || {}).reduce((a, b) => a + b, 0) || s.stars;

    const starsHtml = [0, 1, 2]
      .map((i) => `<span class="star-slot earned star-pop" style="animation-delay:${0.15 + i * 0.18}s">★</span>`)
      .join('');

    this.overlayEl.innerHTML = `
      <div class="menu-panel narrow victory-panel">
        <div class="game-eyebrow">All 10 Levels Completed</div>
        <h2 class="game-title shimmer-title" style="font-size:32px">GRAND PLANISPHERE RESTORED</h2>
        <div class="star-showcase">${starsHtml}</div>
        <p class="game-subtitle">
          Master Luthier! You have harmonized every star-wheel, conquered the dissonant tension barriers, and restored the celestial observatory.
        </p>
        <div class="summary-stats">
          <div class="summary-stat"><div class="label">Level 10 Score</div><div class="val">${s.score.toLocaleString()}</div></div>
          <div class="summary-stat"><div class="label">Total Career Score</div><div class="val">${totalBestScore.toLocaleString()}</div></div>
          <div class="summary-stat"><div class="label">Levels Completed</div><div class="val">10 / 10</div></div>
          <div class="summary-stat"><div class="label">Total Stars Earned</div><div class="val">${totalStars} / 30 ★</div></div>
        </div>
        <div class="btn-row">
          <button class="game-btn gold" id="btn-play-again">▶ Play Again</button>
          <button class="game-btn" id="btn-vic-menu">Main Menu</button>
        </div>
      </div>
    `;
    this.overlayEl.querySelector('#btn-play-again').onclick = () => {
      this.subView = 'main';
      this.engine.loadLevel(0);
    };
    this.overlayEl.querySelector('#btn-vic-menu').onclick = () => {
      this.subView = 'main';
      this.engine.state = GAME_STATES.MENU;
    };
  }
}
