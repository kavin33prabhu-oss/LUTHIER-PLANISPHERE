/**
 * Procedural Web Audio Engine
 * Synthesizes atmospheric workshop ambient music and crisp acoustic/celestial SFX
 * with Master, Music, SFX volume controls and Mute support.
 */

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;

    this.masterVolume = 0.8;
    this.musicVolume = 0.55;
    this.sfxVolume = 0.85;
    this.muted = false;

    this._musicTimer = null;
    this._musicStep = 0;
    this._unlocked = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this._applyVolumes();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this._unlocked) {
      this._unlocked = true;
      this._startAmbientMusic();
    }
  }

  applySettings(settings = {}) {
    if (typeof settings.masterVolume === 'number') this.masterVolume = settings.masterVolume;
    if (typeof settings.musicVolume === 'number') this.musicVolume = settings.musicVolume;
    if (typeof settings.sfxVolume === 'number') this.sfxVolume = settings.sfxVolume;
    if (typeof settings.muted === 'boolean') this.muted = settings.muted;
    this._applyVolumes();
  }

  setMasterVolume(val) {
    this.masterVolume = Math.max(0, Math.min(1, val));
    this._applyVolumes();
  }

  setMusicVolume(val) {
    this.musicVolume = Math.max(0, Math.min(1, val));
    this._applyVolumes();
  }

  setSfxVolume(val) {
    this.sfxVolume = Math.max(0, Math.min(1, val));
    this._applyVolumes();
  }

  toggleMute() {
    this.muted = !this.muted;
    this._applyVolumes();
    return this.muted;
  }

  _applyVolumes() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, now, 0.03);
    this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.28, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.03);
  }

  _startAmbientMusic() {
    if (this._musicTimer) return;
    // Gentle celestial harp/lute arpeggio in D Dorian / Lydian flavor
    const notes = [293.66, 349.23, 440.0, 523.25, 587.33, 440.0, 392.0, 329.63];
    const bassNotes = [146.83, 146.83, 130.81, 130.81, 174.61, 174.61, 164.81, 146.83];

    this._musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      const now = this.ctx.currentTime;
      const idx = this._musicStep % notes.length;

      // Plucked acoustic string note
      this._playTone(notes[idx], 'triangle', 1.35, 0.14, this.musicGain, now);
      if (idx % 2 === 0) {
        this._playTone(bassNotes[idx], 'sine', 2.4, 0.18, this.musicGain, now);
      }
      this._musicStep += 1;
    }, 680);
  }

  _playTone(freq, type, duration, peakGain, dest, startTime = null) {
    if (!this.ctx || !dest) return;
    const t = startTime ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peakGain), t + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }

  playStep() {
    if (!this.ctx || this.muted) return;
    this._playTone(135 + Math.random() * 25, 'sine', 0.06, 0.045, this.sfxGain);
  }

  playDash() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.14);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  playRotate(aligned = false) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._playTone(320, 'triangle', 0.07, 0.12, this.sfxGain, t);
    if (aligned) {
      this._playTone(659.25, 'sine', 0.25, 0.14, this.sfxGain, t + 0.03);
    }
  }

  playError() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._playTone(150, 'sawtooth', 0.14, 0.08, this.sfxGain, t);
  }

  playConstellationActivate() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      this._playTone(f, 'triangle', 0.45, 0.14, this.sfxGain, t + i * 0.065);
    });
  }

  playCollect(type = 'crystal') {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    if (type === 'crystal') {
      this._playTone(587.33, 'sine', 0.18, 0.14, this.sfxGain, t);
      this._playTone(880, 'sine', 0.24, 0.12, this.sfxGain, t + 0.06);
    } else {
      this._playTone(659.25, 'triangle', 0.22, 0.15, this.sfxGain, t);
      this._playTone(987.77, 'sine', 0.28, 0.14, this.sfxGain, t + 0.07);
      this._playTone(1318.5, 'sine', 0.34, 0.12, this.sfxGain, t + 0.14);
    }
  }

  playDamage() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._playTone(110, 'sawtooth', 0.22, 0.18, this.sfxGain, t);
    this._playTone(92, 'square', 0.24, 0.12, this.sfxGain, t + 0.03);
  }

  playPortalOpen() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [293.66, 440, 587.33, 739.99, 880].forEach((f, i) => {
      this._playTone(f, 'sine', 0.65, 0.13, this.sfxGain, t + i * 0.08);
    });
  }

  playLevelComplete() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._playTone(f, 'triangle', 0.55, 0.16, this.sfxGain, t + i * 0.09);
    });
  }

  playGameOver() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [329.63, 293.66, 246.94, 196.0].forEach((f, i) => {
      this._playTone(f, 'sawtooth', 0.35, 0.11, this.sfxGain, t + i * 0.11);
    });
  }

  destroy() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
