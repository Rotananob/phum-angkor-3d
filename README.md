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
| **Immersive Audio** | A fully dynamic HTML5 Audio engine featuring smooth crossfading between daytime flutes and eerie nighttime sounds. |
| **Relic & Inventory** | Hunt for ancient Khmer relics hidden around the village. Press `I` or `Tab` to view your collection and read their rich historical lore. |
| **Yant Minigame** | Break ancient magical seals on hidden chests by carefully tracing **Yantra runes** within a time limit. |
| **Epic Boss Event** | Survive the night by planting the 4 **Boundary Stones (Seima)** while evading shadow spirits to cast a glowing protective barrier! |
| **Liberation System** | **We do not kill Cambodian ghosts.** Use **Metta (Loving-kindness)** and sacred Yants to liberate your tormented ancestors. |

<hr />

## How to Play

<div align="center">
  <table style="width:100%; text-align:center;">
    <tr>
      <td><strong>Mouse</strong></td>
      <td>Click to interact / Look around</td>
    </tr>
    <tr>
      <td><strong>W, A, S, D</strong></td>
      <td>Move Character</td>
    </tr>
    <tr>
      <td><strong>Shift</strong></td>
      <td>Sprint / Run</td>
    </tr>
    <tr>
      <td><strong>E / Enter</strong></td>
      <td>Interact (Talk, Pick up, Trace Yant)</td>
    </tr>
    <tr>
      <td><strong>I / Tab</strong></td>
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

- **Watch the Clock:** The environment gets highly dangerous after sunset. Plan your travels during the day.
- **Listen to the Music:** The background music will shift dynamically when spirits are nearby.
- **Minimap is your friend:** Look at the top right corner. The glowing dot shows where you are facing!
- **Check Settings:** You can adjust the Master Volume, Mouse Sensitivity, and Graphics Quality from the pause menu.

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
