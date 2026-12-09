/**
 * Luthier Planisphere — Main Entry Point
 * Initializes the canvas rendering engine and starts the core game loop.
 */

import { GameEngine } from './game.js';
import { GameUI } from './ui.js';

let engine = null;

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const uiRoot = document.getElementById('ui-root');
  if (!canvas) {
    console.error('Canvas element #game-canvas not found.');
    return;
  }

  engine = new GameEngine(canvas);
  if (uiRoot) {
    engine.ui = new GameUI(uiRoot, engine);
  }
  engine.start();
  window.__luthierEngine = engine;
}

window.addEventListener('DOMContentLoaded', bootstrap);
