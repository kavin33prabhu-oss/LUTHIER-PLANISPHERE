/**
 * Input Manager
 * Handles keyboard and mouse controls, prevents unwanted browser scrolling,
 * and maps mouse clicks to logical canvas coordinates.
 */

import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from './game.js';

const PREVENT_SCROLL_KEYS = new Set([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keysDown = new Set();
    this.keysJustPressed = new Set();
    this.touchVector = { x: 0, y: 0 };

    this.mouse = {
      x: LOGICAL_WIDTH / 2,
      y: LOGICAL_HEIGHT / 2,
      clicked: false,
      clickX: 0,
      clickY: 0,
      button: 0,
    };

    this._onKeyDown = (e) => {
      if (PREVENT_SCROLL_KEYS.has(e.code)) {
        e.preventDefault();
      }
      if (!this.keysDown.has(e.code)) {
        this.keysJustPressed.add(e.code);
      }
      this.keysDown.add(e.code);
    };

    this._onKeyUp = (e) => {
      this.keysDown.delete(e.code);
    };

    this._onBlur = () => {
      this.keysDown.clear();
      this.keysJustPressed.clear();
      this.touchVector.x = 0;
      this.touchVector.y = 0;
    };

    this._onPointerMove = (e) => {
      const pos = this._toLogicalCoords(e);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
    };

    this._onPointerDown = (e) => {
      const pos = this._toLogicalCoords(e);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
      this.mouse.clicked = true;
      this.mouse.clickX = pos.x;
      this.mouse.clickY = pos.y;
      this.mouse.button = e.button || 0;
    };

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('pointermove', this._onPointerMove);
    canvas.addEventListener('pointerdown', this._onPointerDown);
  }

  _toLogicalCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = LOGICAL_WIDTH / Math.max(1, rect.width);
    const scaleY = LOGICAL_HEIGHT / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  wasPressed(code) {
    return this.keysJustPressed.has(code);
  }

  setTouchVector(x, y) {
    this.touchVector.x = Math.max(-1, Math.min(1, x));
    this.touchVector.y = Math.max(-1, Math.min(1, y));
  }

  triggerVirtualPress(code) {
    this.keysJustPressed.add(code);
  }

  getMovementVector() {
    let mx = 0;
    let my = 0;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) my -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) my += 1;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) mx -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) mx += 1;
    if (mx === 0 && my === 0 && (this.touchVector.x !== 0 || this.touchVector.y !== 0)) {
      mx = this.touchVector.x;
      my = this.touchVector.y;
    }
    return { x: mx, y: my };
  }

  consumeClick() {
    if (!this.mouse.clicked) return null;
    this.mouse.clicked = false;
    return { x: this.mouse.clickX, y: this.mouse.clickY, button: this.mouse.button };
  }

  endFrame() {
    this.keysJustPressed.clear();
    this.mouse.clicked = false;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
  }
}
