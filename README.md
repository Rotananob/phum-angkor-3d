<div align="center">
  <img src="public/logo.png" alt="Phum Angkor 3D Logo" width="200"/>
  
  <h1 align="center">Phum Angkor 3D</h1>
  
  <p align="center">
    <strong>An Immersive 3D Cultural Adventure Game built with Modern Web Tech</strong>
    <br />
    <br />
    <a href="https://threejs.org/"><img src="https://img.shields.io/badge/Three.js-black?style=for-the-badge&logo=three.js&logoColor=white" alt="Three.js" /></a>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" /></a>
    <a href="https://vitejs.dev/"><img src="https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E" alt="Vite" /></a>
    <img src="https://img.shields.io/badge/Status-Active_Development-success?style=for-the-badge" alt="Status" />
  </p>
</div>

<hr />

## The Lore: The Broken Seima

> *"The legacy of our ancestors lives not in the stone, but in the spirit."*

Set during the **Post-Angkorian era** (the Fall of Longvek), the great Khmer empire is under siege. Unable to break the city's physical defenses, enemy sorcerers employed **Black Magic (Thmob)** to shatter the village's four sacred boundary stones (**Seima**). 

The destruction unleashed a devastating curse upon the land. The brave Khmer soldiers who sacrificed their lives were bound to the mortal realm as wandering, tormented spirits (Ap, Pray, and Wraiths) roaming the night.

You are the last apprentice of **Lok Kru Sok**, the elder sage of Phum Angkor. Armed with a sacred **Golden Yant**, your mission is not to destroy, but to <span style="color:#FFD700; font-weight:bold;">liberate</span> the cursed souls of your ancestors. You must recover the ancient relics, trace the Yantras to unlock the hidden chests, and plant the four missing Seima stones to cast the ultimate protective barrier over the village.

<hr />

## Key Features

| Feature | Description |
| :--- | :--- |
| **Authentic 3D World** | Explore a vibrant Khmer village adorned with Stone Lions, Naga Balustrades, Lotus Ponds, and the distant silhouette of **Angkor Wat**. |
| **Dynamic Environment** | Experience shifting atmospheres with rain, wind, magical fireflies, and a **Day/Night cycle** that completely alters gameplay. |
| **Cross-Platform Mobile & PC** | Smooth virtual joystick, touch camera look, and auto-landscape guidance for smartphones and tablets, alongside full desktop WASD/mouse controls. |
| **1st & 3rd Person Views** | Seamlessly switch between 1st-Person eye-level immersion and 3rd-Person over-the-shoulder view by pressing `V` or clicking the UI toggle button. |
| **Satellite Minimap & Calendar** | Navigate with a Google Maps-style top-left satellite minimap (120m/60m zoom) and track time with the authentic **Khmer Lunar Calendar HUD** (`1 Min = 1 Hour`). |
| **FPS & Hardware Analyzer** | Built-in Anti-Lag real-time FPS monitor with dynamic resolution scaling and a Hardware Specs modal to inspect GPU/CPU capabilities. |
| **Immersive Audio & Footsteps** | A fully dynamic HTML5 Audio engine featuring multi-surface footsteps (grass, dirt, stone, sand, wood, water) and smooth day/night soundscape crossfading. |
| **Relic & Inventory** | Hunt for ancient Khmer relics hidden around the village. Press `I` or `Tab` to view your collection and read their rich historical lore. |
| **Yant Minigame** | Break ancient magical seals on hidden chests by carefully tracing **Yantra runes** within a time limit. |
| **Epic Boss Event** | Survive the night by planting the 4 **Boundary Stones (Seima)** while evading shadow spirits to cast a glowing protective barrier! |
| **Bilingual System (🇰🇭/🇬🇧)** | Full English and Khmer localization for UI, Settings, Relic lore, and NPC dialogue, with dynamic on-the-fly switching. |
| **PWA & Offline Ready** | Installable as a Progressive Web App (PWA) on Mobile and Desktop. Features Workbox caching strategies for instant loading. |
| **Khmer Kbach UI** | Premium user interface adorned with authentic Khmer floral motifs, golden borders, and royal name plaques (using Dangrek font). |
| **Liberation System** | **We do not kill Cambodian ghosts.** Use **Metta (Loving-kindness)** and sacred Yants to liberate your tormented ancestors. |

<hr />

## How to Play

<div align="center">
  <table style="width:100%; text-align:center;">
    <tr>
      <td><strong>Mouse / Touch Look</strong></td>
      <td>Click/Touch to interact / Look around</td>
    </tr>
    <tr>
      <td><strong>W, A, S, D / Left Joystick</strong></td>
      <td>Move Character</td>
    </tr>
    <tr>
      <td><strong>Shift</strong></td>
      <td>Sprint / Run</td>
    </tr>
    <tr>
      <td><strong>E / Enter / [E] Button</strong></td>
      <td>Interact (Talk, Pick up, Trace Yant)</td>
    </tr>
    <tr>
      <td><strong>V / [V] Button</strong></td>
      <td>Toggle 1st / 3rd Person Camera View</td>
    </tr>
    <tr>
      <td><strong>F / [F] Button</strong></td>
      <td>Toggle Magical Yant Aura Light</td>
    </tr>
    <tr>
      <td><strong>I / Tab / [I] Button</strong></td>
      <td>Open Inventory / Relics Menu</td>
    </tr>
    <tr>
      <td><strong>Esc</strong></td>
      <td>Pause Game & Open Settings Menu</td>
    </tr>
  </table>
</div>

<br/>
<details>
<summary><b>Pro Tips for Beginners (Click to expand)</b></summary>

- **Watch the Clock:** One real minute equals one game hour. The environment gets highly dangerous after sunset (`18:00`).
- **Switch Camera Modes:** Press `V` or click `👁️ / 👤` on the top right to switch between 1st-Person and 3rd-Person view anytime.
- **Listen to Footsteps & Music:** Footstep sounds change dynamically on grass, stone, sand, wood, and water.
- **Minimap & Calendar:** Use the top-left Google Maps-style minimap to orient yourself with cardinal N/S/E/W badges, and check the Khmer Lunar Calendar for dates.
- **Check Hardware Specs:** Click the `[SPECS]` button in the HUD to analyze your device CPU/GPU capabilities and Anti-Lag status.

</details>

<hr />

## Architecture & Structure

The codebase is engineered with strict **TypeScript** adhering to an Event-Driven Architecture via a central `GameContext`.

```mermaid
graph TD;
    GameContext-->WorldBuilder;
    GameContext-->AudioDirector;
    GameContext-->HUD;
    WorldBuilder-->NPCs;
    WorldBuilder-->Relics;
    WorldBuilder-->SeimaEvent;
    HUD-->Minimap;
    HUD-->SettingsMenu;
    HUD-->YantMinigame;
    HUD-->InventoryUI;
```

### Directory Structure

```text
src/
├── audio/         # Dynamic Audio Engine (Crossfades, Spatial SFX)
├── core/          # GameContext, EventBus, Input System
├── gameplay/      # Logic for Relics, NightSpawns, NPCs, and Boss Events
├── ui/            # HTML/CSS Overlays (Minimap, Settings, Yant Tracing, Inventory)
└── world/         # Three.js 3D Object builders (Skyline, Lotus, Weather)
```

<hr />

## Getting Started

To run the game locally, follow these simple steps:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Rotananob/phum-angkor-3d.git
   cd phum-angkor-3d
   ```

2. **Install dependencies:**
   Make sure you have [Node.js](https://nodejs.org/) installed, then run:
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open your browser and navigate to `http://127.0.0.1:5173`. *Please note: Initial load may take 1-5 minutes to bake high-quality 3D assets.*

<hr />

## Credits & License

**Developer / Grand Architect:** Rotana NOB  
**Email:** nobrothana180703@gmail.com  
**Telegram:** [https://t.me/nobrotana](https://t.me/nobrotana)  
**Facebook Page:** Rotana Elearning  

This project was built out of passion for preserving and showcasing Khmer Culture through modern web technologies. 

<div align="center">
  <br/>
  <b>Copyright (c) 2026 Rotana NOB. All Rights Reserved.</b>
</div>
