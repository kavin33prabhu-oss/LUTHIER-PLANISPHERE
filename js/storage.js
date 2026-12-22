/**
 * Persistent Progression & Settings Storage (localStorage)
 * Tracks sequential level unlocking, completed levels, personal best scores,
 * 3-star ratings, final game completion, and audio preferences.
 */

const PROGRESS_KEY = 'luthier_planisphere_progress_v1';
const SETTINGS_KEY = 'luthier_planisphere_settings_v1';

const DEFAULT_PROGRESS = {
  unlockedLevel: 1,
  completedLevels: {},
  bestScores: {},
  stars: {},
  gameCompleted: false,
};

const DEFAULT_SETTINGS = {
  masterVolume: 0.8,
  musicVolume: 0.55,
  sfxVolume: 0.85,
  muted: false,
  screenShake: true,
  touchMode: 'auto',
};

export class StorageManager {
  loadProgress() {
    try {
      const raw = window.localStorage.getItem(PROGRESS_KEY);
      if (!raw) return this._clone(DEFAULT_PROGRESS);
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, Math.min(10, Number(parsed.unlockedLevel) || 1)),
        completedLevels: parsed.completedLevels || {},
        bestScores: parsed.bestScores || {},
        stars: parsed.stars || {},
        gameCompleted: Boolean(parsed.gameCompleted),
      };
    } catch {
      return this._clone(DEFAULT_PROGRESS);
    }
  }

  saveProgress(progress) {
    try {
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
      return true;
    } catch {
      return false;
    }
  }

  recordLevelCompletion(summary, totalLevels = 10) {
    const progress = this.loadProgress();
    const lvl = summary.levelNumber;

    progress.completedLevels[lvl] = true;
    if (lvl < totalLevels) {
      progress.unlockedLevel = Math.max(progress.unlockedLevel, lvl + 1);
    } else {
      progress.unlockedLevel = totalLevels;
      progress.gameCompleted = true;
    }

    const prevBest = progress.bestScores[lvl] || 0;
    if (summary.score > prevBest) {
      progress.bestScores[lvl] = summary.score;
    }

    const prevStars = progress.stars[lvl] || 0;
    if (summary.stars > prevStars) {
      progress.stars[lvl] = summary.stars;
    }

    this.saveProgress(progress);
    return progress;
  }

  resetProgress() {
    const fresh = this._clone(DEFAULT_PROGRESS);
    this.saveProgress(fresh);
    return fresh;
  }

  loadSettings() {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (!raw) return this._clone(DEFAULT_SETTINGS);
      const parsed = JSON.parse(raw);
      return {
        masterVolume: parsed.masterVolume ?? DEFAULT_SETTINGS.masterVolume,
        musicVolume: parsed.musicVolume ?? DEFAULT_SETTINGS.musicVolume,
        sfxVolume: parsed.sfxVolume ?? DEFAULT_SETTINGS.sfxVolume,
        muted: Boolean(parsed.muted),
        screenShake: parsed.screenShake ?? DEFAULT_SETTINGS.screenShake,
        touchMode: parsed.touchMode || DEFAULT_SETTINGS.touchMode,
      };
    } catch {
      return this._clone(DEFAULT_SETTINGS);
    }
  }

  saveSettings(settings) {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      return true;
    } catch {
      return false;
    }
  }

  _clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }
}
