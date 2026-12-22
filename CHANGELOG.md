# Changelog

## [1.1.0] - 2026-12-22
### Added & Improved
- Enhanced Main Menu UI with rotating celestial astrolabe emblem, twinkling starfield backdrop, career stats pill, shimmering title, and staggered button animations.
- Mobile Touch-Control System (`js/touch.js`) with multi-touch virtual analog joystick and ergonomic action buttons (`Q`, `R`, `E`, `DASH`).
- Responsive Canvas Scaling for PC and mobile viewports using `ResizeObserver`, `visualViewport`, `100dvh`, safe-area insets, and crisp DPR backing-store management.
- Enhanced Player Movement & Dash-Jump Animations with smooth angular facing, parabolic dash leap elevation, shadow scaling, landing squash-and-stretch, and swaying cloak.
- Spring-damped Planisphere ring rotations, per-ring alignment flashes, gear tick markers, 12 o'clock alignment beam, and ready-core pulse feedback.
- Constellation Activation Particle Effects featuring star-shaped sparkles at each star vertex, double shockwave rings, and curved conduit stream particles flowing to the Sky Portal.
- Upgraded Dual-Battery HUD with trailing ghost drain bars, animated energy flow gradients, low-energy warning pulses, and active recharge indicators.
- Improved Level Completion & Victory screens with animated star popups, count-up score display, personal best badges, bonus breakdown, and level-entry fade/banner transitions.
- Expanded Pause Menu (live level stats, quick mute, level select shortcut) and Settings (percentage readouts, Screen Shake toggle, Touch Controls mode selector, two-step reset confirmation).
- Performance optimizations: offscreen workshop backdrop caching, pre-cached physics collider lists, particle capping, and updated documentation.

## [1.0.0] - 2026-12-09
### Added
- Complete HTML5 Canvas 2D rendering engine with responsive scaling, delta-time simulation, and camera tracking.
- Celestial Luthier player controller with smooth directional movement, animations, and high-speed dash with afterimages.
- Interactive Soundboard-Fret Planisphere machines (1–4 concentric rotating rings, 8 celestial glyphs, coupled rings, cross-machine synchronization, mouse & keyboard controls).
- Constellation puzzle progression system with floor projections and portal energy beams.
- Dual-Battery energy management (Battery A for dashes, Battery B for planisphere activations).
- Workshop hazards and traversal: stationary, sweeping, and pulsing dissonant tension strings, rotating harmonic rotors, acoustic abyss chasms, and moving soundboard platforms.
- Collectibles (Energy Crystals, Hidden Star Fragments, Bonus Constellation Pieces), full scoring system, and 3-star ratings.
- Exactly 10 unique playable levels culminating in *The Grand Planisphere* finale and Victory screen.
- Complete UI suite (Main Menu, Level Selection, How to Play, Settings, Credits, Gameplay HUD, Pause Menu, Level Complete, Game Over, Final Victory).
- Procedural Web Audio API ambient soundtrack and sound effects with volume controls and mute toggle.
- Persistent `localStorage` saving for level unlocks, best scores, star ratings, and audio preferences.
