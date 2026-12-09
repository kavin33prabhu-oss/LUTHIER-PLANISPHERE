/**
 * Luthier Planisphere — Main Entry Point
 * Initializes the canvas rendering engine and starts the core game loop.
 */

import { GameEngine } from './game.js';

let engine = null;

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    console.error('Canvas element #game-canvas not found.');
    return;
  }

  engine = new GameEngine(canvas);
  engine.start();
  window.__luthierEngine = engine;
}

window.addEventListener('DOMContentLoaded', bootstrap);
