/**
 * Mobile Touch-Control System
 * Provides a virtual analog joystick for 360° movement and responsive action buttons
 * (Dash, Interact/Activate, Rotate CCW/CW) with multi-touch pointer tracking.
 */

export class TouchControls {
  constructor(hudLayer, inputManager) {
    this.hudLayer = hudLayer;
    this.input = inputManager;
    this.mode = 'auto'; // 'auto' | 'on' | 'off'
    this.touchDetected =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || (navigator && navigator.maxTouchPoints > 0));

    this.joystickPointerId = null;
    this.joyCenter = { x: 0, y: 0 };
    this.maxRadius = 46;
    this.deadzone = 0.14;

    this._buildDOM();
    this._bindEvents();
    this.updateVisibility();
  }

  _buildDOM() {
    this.container = document.createElement('div');
    this.container.id = 'touch-controls';
    this.container.className = 'touch-controls hidden';
    this.container.innerHTML = `
      <div class="touch-joy-zone" id="touch-joy-zone" aria-label="Movement Joystick">
        <div class="touch-joy-base" id="touch-joy-base">
          <div class="touch-joy-knob" id="touch-joy-knob"></div>
        </div>
      </div>
      <div class="touch-action-pad">
        <div class="touch-rot-row">
          <button type="button" class="touch-btn rot" data-code="KeyQ" aria-label="Rotate Anticlockwise">↺<span>Q</span></button>
          <button type="button" class="touch-btn rot" data-code="KeyR" aria-label="Rotate Clockwise">↻<span>R</span></button>
        </div>
        <div class="touch-main-row">
          <button type="button" class="touch-btn interact" data-code="KeyE" aria-label="Interact or Activate">E<span>USE</span></button>
          <button type="button" class="touch-btn dash" data-code="Space" aria-label="High-Speed Dash">⚡<span>DASH</span></button>
        </div>
      </div>
    `;

    this.hudLayer.appendChild(this.container);
    this.joyZone = this.container.querySelector('#touch-joy-zone');
    this.joyBase = this.container.querySelector('#touch-joy-base');
    this.joyKnob = this.container.querySelector('#touch-joy-knob');
  }

  _bindEvents() {
    // Auto-reveal if user touches screen even on hybrid laptops
    this._onFirstTouch = (e) => {
      if (e.pointerType === 'touch' && !this.touchDetected) {
        this.touchDetected = true;
        this.updateVisibility();
      }
    };
    window.addEventListener('pointerdown', this._onFirstTouch, { passive: true });

    // Joystick pointer handling
    this.joyZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.joystickPointerId !== null) return;
      this.joystickPointerId = e.pointerId;
      this.joyZone.setPointerCapture(e.pointerId);

      const rect = this.joyBase.getBoundingClientRect();
      this.joyCenter = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
      this.joyBase.classList.add('active');
      this._updateJoystick(e.clientX, e.clientY);
    });

    this.joyZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.joystickPointerId) return;
      e.preventDefault();
      this._updateJoystick(e.clientX, e.clientY);
    });

    const endJoy = (e) => {
      if (e.pointerId !== this.joystickPointerId) return;
      this.joystickPointerId = null;
      this.joyBase.classList.remove('active');
      this.joyKnob.style.transform = 'translate(0px, 0px)';
      this.input.setTouchVector(0, 0);
    };
    this.joyZone.addEventListener('pointerup', endJoy);
    this.joyZone.addEventListener('pointercancel', endJoy);

    // Action buttons
    this.container.querySelectorAll('.touch-btn').forEach((btn) => {
      const code = btn.dataset.code;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        btn.classList.add('pressed');
        this.input.triggerVirtualPress(code);
      });
      const release = () => btn.classList.remove('pressed');
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    });
  }

  _updateJoystick(clientX, clientY) {
    const dx = clientX - this.joyCenter.x;
    const dy = clientY - this.joyCenter.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(this.maxRadius, dist);
    const angle = Math.atan2(dy, dx);

    const knobX = Math.cos(angle) * clampedDist;
    const knobY = Math.sin(angle) * clampedDist;
    this.joyKnob.style.transform = `translate(${knobX.toFixed(1)}px, ${knobY.toFixed(1)}px)`;

    const norm = clampedDist / this.maxRadius;
    if (norm < this.deadzone) {
      this.input.setTouchVector(0, 0);
    } else {
      this.input.setTouchVector(
        (knobX / this.maxRadius),
        (knobY / this.maxRadius)
      );
    }
  }

  setMode(mode) {
    if (mode === 'auto' || mode === 'on' || mode === 'off') {
      this.mode = mode;
      this.updateVisibility();
    }
  }

  isEnabled() {
    if (this.mode === 'on') return true;
    if (this.mode === 'off') return false;
    return this.touchDetected || window.innerWidth <= 920;
  }

  updateVisibility() {
    const visible = this.isEnabled();
    this.container.classList.toggle('hidden', !visible);
  }

  destroy() {
    window.removeEventListener('pointerdown', this._onFirstTouch);
    this.input.setTouchVector(0, 0);
  }
}
