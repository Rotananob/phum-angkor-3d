import * as THREE from 'three';
import { EVENTS, type GameContext } from '../core/Context';

export function buildNPCs(ctx: GameContext): void {
  const say = (speaker: string, lines: string[], onDone?: () => void): void => {
    ctx.events.emit(EVENTS.SAY, { speaker, lines, onDone });
  };

  const gh = ctx.collision.groundHeight;

  // Generic NPC builder using a simple stylized mesh
  function createNPC(
    id: string,
    name: string,
    x: number,
    z: number,
    color: number,
    height: number,
    dialogues: string[]
  ) {
    const y = gh(x, z);

    // Simple primitive to represent the NPC (stylized)
    const geo = new THREE.CylinderGeometry(0.3, 0.4, height, 8);
    // Move origin to bottom
    geo.translate(0, height / 2, 0);
    
    // Use Lambert for basic shading integration with the atmosphere
    const mat = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    
    // Add a small "head" to make it look a bit more humanoid
    const headGeo = new THREE.SphereGeometry(0.25, 8, 8);
    const headMat = new THREE.MeshLambertMaterial({ color: 0xe5c5a8 }); // Skin tone abstraction
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.set(0, height + 0.1, 0);
    mesh.add(head);

    ctx.scene.add(mesh);

    // Block player from walking through them
    ctx.collision.addCircle(x, z, 0.4, y, y + height + 0.5, id);

    // Register interaction
    ctx.interaction.register({
      id: `npc-${id}`,
      position: new THREE.Vector3(x, y + height, z),
      radius: 2.5,
      label: `Talk to ${name}`,
      highlight: mesh,
      onInteract: () => {
        // Face the player roughly
        const camPos = ctx.camera.position;
        mesh.lookAt(camPos.x, mesh.position.y, camPos.z);
        say(name, dialogues, () => {
          if (id === 'yiey-mao') {
            ctx.events.emit(EVENTS.QUEST_UPDATE, { text: "Find Ta Meas to get a protective amulet." });
          } else if (id === 'ta-meas') {
            ctx.events.emit(EVENTS.QUEST_UPDATE, { text: "Locate Nita near the shoreline for clues." });
          } else if (id === 'nita') {
            ctx.events.emit(EVENTS.QUEST_UPDATE, { text: "Investigate the western Prasat ruins and find Preah Sang." });
          } else if (id === 'preah-sang') {
            ctx.events.emit(EVENTS.QUEST_UPDATE, { text: "Wait for nightfall to confront the dark spirit." });
          }
        });
      }
    });
  }

  // 1. Yiey Mao (យាយម៉ៅ) - The Healer near the Player's House
  createNPC('yiey-mao', 'YIEY MAO', -9.0, 5.0, 0x5a4a3a, 1.4, [
    "Soursdey, young one. (សំពះ)",
    "The nights are no longer safe. The Siamese curses have awakened the tormented souls of our ancestors.",
    "If you are ever hurt by the shadows, return to me. I will heal you with the old roots."
  ]);

  // 2. Ta Meas (តាមាស) - The Blacksmith / Warrior near the Rival's House
  createNPC('ta-meas', 'TA MEAS', 7.0, 5.0, 0x3f7d3a, 1.6, [
    "Ah, Lok Kru's apprentice! (សំពះ)",
    "My old bones can no longer hold a sword, but I know how to forge protective amulets.",
    "Do not try to kill the spirits at night. They are our fallen brothers.",
    "Use your Golden Yant to free them. That is the true way of the warrior."
  ]);

  // 3. Nita (នីតា) - The Scout roaming near the Shore
  createNPC('nita', 'NITA', 3.0, -18.0, 0xd0553f, 1.1, [
    "Hey! Over here! (សំពះ)",
    "I saw something glowing near the ancient Prasat ruins in the west.",
    "But be careful! A dark Siamese sorcerer's shadow is guarding it.",
    "I'm too scared to go closer..."
  ]);

  // 4. Preah Sang (ព្រះសង្ឃ) - The Monk near the Western Temple Ruins
  createNPC('preah-sang', 'PREAH SANG', -14.0, -6.0, 0xd0aa3f, 1.65, [
    "Namaste. (សំពះ)",
    "Hatred only breeds more hatred. The dark magic that broke our Seima feeds on anger.",
    "When you face the spirits, chant the Metta (Loving-kindness) spell.",
    "Liberation, not destruction, will restore peace to Phum Angkor."
  ]);
}
