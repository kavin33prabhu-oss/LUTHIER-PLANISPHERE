/**
 * Luthier Planisphere — Entry Point
 * Configures the primary HTML5 Canvas and bootstraps the game runtime.
 */

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

function initBootstrap() {
  if (!canvas || !ctx) {
    console.error('Failed to initialize 2D canvas context.');
    return;
  }

  ctx.fillStyle = '#090d1f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#f4c55b';
  ctx.font = '600 28px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LUTHIER PLANISPHERE', canvas.width / 2, canvas.height / 2 - 12);

  ctx.fillStyle = '#38f2ff';
  ctx.font = '16px "Segoe UI", sans-serif';
  ctx.fillText('Acoustic Celestial Workshop Initializing...', canvas.width / 2, canvas.height / 2 + 22);
}

window.addEventListener('DOMContentLoaded', initBootstrap);
