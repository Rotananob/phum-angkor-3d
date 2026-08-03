import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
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
    dialogues: string[],
    modelUrl?: string
  ) {
    const y = gh(x, z);

    // Group to hold the NPC (either primitive or GLTF)
    const group = new THREE.Group();
    group.position.set(x, y, z);
    
    let highlightMesh: THREE.Object3D;

    if (modelUrl) {
      let mixer: THREE.AnimationMixer | null = null;
      const loader = new GLTFLoader();
      loader.load(
        modelUrl,
        (gltf) => {
          const model = gltf.scene;
          
          if (gltf.animations && gltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(model);
            // Play the first animation (assumed to be idle)
            const idleAction = mixer.clipAction(gltf.animations[0]);
            idleAction.play();
          }
          
          group.add(model);
        },
        undefined,
        (error) => {
          console.error(`Failed to load model for ${name}:`, error);
        }
      );
      
      // Update mixer in the render loop
      ctx.tick((dt) => {
        if (mixer) mixer.update(dt);
      });

      // Dummy mesh for highlight/interaction raycasting until model loads
      const dummyGeo = new THREE.CylinderGeometry(0.3, 0.4, height, 8);
      dummyGeo.translate(0, height / 2, 0);
      const dummyMat = new THREE.MeshBasicMaterial({ visible: false });
      highlightMesh = new THREE.Mesh(dummyGeo, dummyMat);
      group.add(highlightMesh);
    } else {
      // Fallback Primitive Placeholder
      const geo = new THREE.CylinderGeometry(0.3, 0.4, height, 8);
      geo.translate(0, height / 2, 0);
      const mat = new THREE.MeshLambertMaterial({ color });
      const mesh = new THREE.Mesh(geo, mat);
      
      const headGeo = new THREE.SphereGeometry(0.25, 8, 8);
      const headMat = new THREE.MeshLambertMaterial({ color: 0xe5c5a8 }); 
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.set(0, height + 0.1, 0);
      mesh.add(head);

      group.add(mesh);
      highlightMesh = mesh;
    }

    ctx.scene.add(group);

    // Block player from walking through them
    ctx.collision.addCircle(x, z, 0.4, y, y + height + 0.5, id);

    // Register interaction
    ctx.interaction.register({
      id: `npc-${id}`,
      position: new THREE.Vector3(x, y + height, z),
      radius: 2.5,
      label: `Talk to ${name}`,
      highlight: highlightMesh,
      onInteract: () => {
        // Face the player roughly
        const camPos = ctx.camera.position;
        group.lookAt(camPos.x, group.position.y, camPos.z);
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
