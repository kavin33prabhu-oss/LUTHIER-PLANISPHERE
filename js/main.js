/**
 * Luthier Planisphere — Main Entry Point
 * Initializes the canvas engine, audio, particles, and UI systems.
 */

import { GameEngine } from './game.js';
import { GameUI } from './ui.js';
import { AudioEngine } from './audio.js';
import { ParticleSystem } from './particles.js';
import { StorageManager } from './storage.js';

let engine = null;

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const uiRoot = document.getElementById('ui-root');
  if (!canvas) {
    console.error('Canvas element #game-canvas not found.');
    return;
  }

  engine = new GameEngine(canvas);
  engine.storage = new StorageManager();
  const savedSettings = engine.storage.loadSettings();
  engine.screenShakeEnabled = savedSettings.screenShake !== false;
  engine.audio = new AudioEngine();
  engine.audio.applySettings(savedSettings);
  engine.particles = new ParticleSystem();
  if (uiRoot) {
    engine.ui = new GameUI(uiRoot, engine);
    if (engine.ui.touchControls && savedSettings.touchMode) {
      engine.ui.touchControls.setMode(savedSettings.touchMode);
    }
  }

  const unlockAudio = () => {
    if (engine && engine.audio) engine.audio.unlock();
  };
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', unlockAudio, { once: true });

  engine.start();
  window.__luthierEngine = engine;
}

window.addEventListener('DOMContentLoaded', bootstrap);
