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
    };

    this._onMouseMove = (e) => {
      const pos = this._toLogicalCoords(e);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
    };

    this._onMouseDown = (e) => {
      const pos = this._toLogicalCoords(e);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
      this.mouse.clicked = true;
      this.mouse.clickX = pos.x;
      this.mouse.clickY = pos.y;
      this.mouse.button = e.button;
    };

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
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

  getMovementVector() {
    let mx = 0;
    let my = 0;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) my -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) my += 1;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) mx -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) mx += 1;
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
    this.canvas.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('mousedown', this._onMouseDown);
  }
}
