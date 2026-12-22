# LUTHIER PLANISPHERE (G1744)

**LUTHIER PLANISPHERE** is a 2D HTML5 Canvas action-puzzle game set inside an acoustic celestial workshop. You play as a Master Luthier operating mysterious soundboard-fret planisphere machines—aligning concentric star-wheel masks, illuminating hidden constellations, managing dual energy batteries, and navigating dissonant string tension hazards to escape through sky portals across 10 progressively challenging levels.

---

## Gameplay Overview

1. **Explore the Acoustic Workshop** — Navigate inlaid soundboard floors, narrow fret corridors, and suspended abyss bridges.
2. **Locate Planisphere Machines** — Approach brass-and-rosewood star-wheel pedestals to engage their interactive dial overlay.
3. **Align Star-Wheel Rings** — Rotate concentric rings clockwise (`R`) or anticlockwise (`Q`)—or click directly on rings and dial controls—until every ring matches the golden target constellation strip at the 12 o'clock notch.
4. **Activate Constellation Mechanisms** — Press `E` (or click the glowing core) to awaken the constellation, drawing energy from **Battery B (Planisphere Energy)**.
5. **Manage the Dual-Battery Gauge** — Conserve **Battery A (Movement Energy)** for timed dashes (`SPACE`) through pulsing tension barriers, and collect cyan **Energy Crystals** to recharge **Battery B**.
6. **Open & Enter the Sky Portal** — Revealing all required constellations illuminates conduit beams to the Sky Portal. Reach the portal before health—or the collapse timer—runs out!

---

## Main Features

- **Interactive Soundboard-Fret Planispheres** with 1 to 4 concentric rotating rings, 4 to 8 celestial symbols, coupled internal rings, and synchronized multi-machine locks.
- **Constellation Puzzle System** featuring progressive floor projections (Lyra, Cygnus, Orion, Vela, Draco, Aquila, Cassiopeia, and Polaris) and portal energy conduits.
- **Dual-Battery Energy Management**:
  - **Battery A (Movement Energy):** Consumed by high-speed directional dashes; slowly regenerates passively when not dashing.
  - **Battery B (Planisphere Energy):** Consumed when activating celestial machines; restored by collecting Energy Crystals and fragments.
- **Workshop Hazards & Traversal**: Stationary, sweeping, and pulsing Dissonant String Tension barriers, rotating harmonic rotors, acoustic abyss chasms, and moving soundboard platforms.
- **Complete 10-Level Progression** with sequential unlocking, 3-star ratings, personal best score tracking, and `localStorage` persistence.
- **PC & Mobile Ready** with responsive 16:9 Canvas scaling (`ResizeObserver` + `visualViewport`), multi-touch virtual joystick, and ergonomic touch action buttons (`Auto` / `Always On` / `Off` in Settings).
- **Procedural Audio & Visual Effects**: Web Audio API synthesized ambient workshop music and SFX (with Master/Music/SFX volume sliders, mute, and Screen Shake toggle), star-burst constellation particles, portal conduit streams, shockwaves, and smooth Dual-Battery HUD gauges.

---

## The 10 Playable Levels

| Level | Title | Difficulty | Key Mechanics & Objective |
|---:|---|---|---|
| **1** | **First Resonance** | Beginner | Learn movement, single-ring planisphere alignment (`Lyra`), and sky portal activation. |
| **2** | **Dual Frequencies** | Easy | Introduces 2-ring wheels, Battery B crystal collection, dash (`SPACE`), and stationary tension strings. |
| **3** | **Broken Harmonics** | Easy–Medium | Introduces 3-ring coupled planispheres, multiple constellations (`Orion` & `Vela`), sweeping strings, and rotors. |
| **4** | **The Tension Workshop** | Medium | Dual wing machines (`Draco` & `Aquila`), narrow corridors with pulsing string gates, and dash-timing challenges. |
| **5** | **Celestial Rotation** | Medium | Acoustic abyss chasms, moving soundboard platforms, a timed 60s North Resonator, and 3 constellations. |
| **6** | **Echoes of the Fretboard** | Medium–Hard | Sequential machine activation (`Alpha → Beta → Gamma`), cross-machine ring synchronization, and tight Battery B management. |
| **7** | **The Dissonance Maze** | Hard | Larger `1720×1040` maze layout, 4 constellation nodes, multi-hazard intersections, and hidden star fragments. |
| **8** | **Shattered Star Maps** | Very Hard | Complex 4-ring wheels, multi-blade rotors, timed activation windows, and interconnected 4-quadrant star maps. |
| **9** | **The Harmonic Collapse** | Very Hard | 190-second workshop collapse countdown combining abyss platforms, synchronized sequence locks, pulsing barriers, and rotors. |
| **10** | **The Grand Planisphere** | Extreme | Multi-stage finale (`1860×1120`): awaken 3 outer wing resonators to unlock the 4-ring **Grand Planisphere Core** and ascend through the final Celestial Portal. |

---

## Controls

| Input | Action |
|---|---|
| `W` / `Arrow Up` | Move Up |
| `A` / `Arrow Left` | Move Left |
| `S` / `Arrow Down` | Move Down |
| `D` / `Arrow Right` | Move Right |
| `SPACE` | High-Speed Dash (consumes Battery A) |
| `E` | Cycle Selected Ring / Activate Aligned Machine |
| `Q` | Rotate Selected Ring Anticlockwise |
| `R` | Rotate Selected Ring Clockwise |
| `1` – `4` | Select Specific Ring Directly |
| `Mouse Click` | Select Machine/Ring, Rotate Dial, or Activate Core |
| `ESC` | Pause / Resume Game |

---

## Scoring System

| Action | Points |
|---|---:|
| Complete a constellation | `+500` |
| Collect an energy crystal | `+100` |
| Collect a hidden star fragment | `+250` |
| Collect a bonus constellation piece | `+300` |
| Activate a sky portal | `+300` |
| Complete a level | `+1,000` |
| Complete without taking damage | `+500` |
| Remaining energy & par-time efficiency | Dynamic Bonus |
| Taking hazard damage | `-50` |

Each level awards **1 to 3 Stars** based on total score and damage received.

---

## Installation & Running Locally

Because the project uses native ES6 JavaScript modules (`<script type="module">`), serve the directory through any local static HTTP server rather than opening `index.html` directly via `file://`.

### 1. Clone the Repository
```bash
git clone <repository-url>
cd LUTHIER-PLANISPHERE
```

### 2. Start a Local Development Server
Choose any option below:

- **Python 3:**
  ```bash
  python -m http.server 8080
  ```
- **Node.js (`npx serve`):**
  ```bash
  npx serve . -p 8080
  ```
- **VS Code Live Server:** Right-click `index.html` and select **Open with Live Server**.
- **Windows PowerShell (no extra runtime needed):**
  Run any local HTTP listener rooted at the project folder, then visit `http://localhost:8080`.

### 3. Open in Browser
Navigate to `http://localhost:8080` in a modern desktop browser (Chrome, Edge, Firefox, or Safari).

---

## Technology Stack

- **HTML5 Canvas API** — 2D rendering, procedural workshop shaders, animations, particles, and interactive radial planisphere dials.
- **CSS3** — Responsive glassmorphic HUD, menus, and level selection cards.
- **Vanilla JavaScript (ES6 Modules)** — Modular simulation, physics, puzzle logic, and state management with zero external runtime dependencies.
- **Web Audio API** — Original procedural ambient music and synthesized sound effects.
- **Web Storage API (`localStorage`)** — Persistent level unlocks, star ratings, personal best scores, and audio preferences.

---

## Folder Structure

```text
LUTHIER-PLANISPHERE/
├── index.html
├── style.css
├── README.md
├── LICENSE
├── .gitignore
├── assets/
│   ├── audio/
│   └── images/
│       └── favicon.svg
└── js/
    ├── main.js
    ├── game.js
    ├── player.js
    ├── input.js
    ├── physics.js
    ├── levels.js
    ├── planisphere.js
    ├── constellation.js
    ├── battery.js
    ├── obstacles.js
    ├── collectibles.js
    ├── particles.js
    ├── audio.js
    ├── ui.js
    ├── touch.js
    └── storage.js
```

---

## Git Development Roadmap (20 Milestones)

1. `chore: initialize Luthier Planisphere project`
2. `feat: implement core canvas rendering engine`
3. `feat: add player movement and animation system`
4. `feat: implement input controls and collision physics`
5. `feat: implement interactive planisphere machines`
6. `feat: add constellation alignment puzzle system`
7. `feat: implement dual battery and dash mechanics`
8. `feat: add workshop hazards and obstacle system`
9. `feat: implement collectibles and scoring system`
10. `feat: develop playable levels one and two`
11. `feat: develop levels three and four`
12. `feat: develop levels five and six`
13. `feat: develop levels seven and eight`
14. `feat: complete all ten playable game levels`
15. `feat: implement complete game interface and menus`
16. `feat: add audio system and visual effects`
17. `feat: add persistent progression and save system`
18. `polish: refine gameplay and balance all levels`
19. `test: validate gameplay and finalize documentation`
20. `release: finalize Luthier Planisphere 1.0`
21. `Enhance main menu interface and animations`
22. `Add mobile touch controls`
23. `Improve responsive canvas scaling`
24. `Enhance player movement animations`
25. `Improve Planisphere interaction effects`
26. `Add constellation particle effects`
27. `Upgrade dual battery HUD`
28. `Improve level completion transitions`
29. `Enhance pause menu and settings`
30. `Optimize performance and update documentation`

---

## Credits & License

- **Design, Engineering, Procedural Visuals & Synthesized Audio:** Built for Project **G1744: LUTHIER PLANISPHERE**.
- **License:** Distributed under the **MIT License**. See [LICENSE](LICENSE) for full details.
