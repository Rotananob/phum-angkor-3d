import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EVENTS, type GameContext } from '../core/Context';
import { i18n } from '../core/Localization';

export function buildNPCs(ctx: GameContext): void {
  const say = (speaker: string, lines: string[], onDone?: () => void): void => {
    ctx.events.emit(EVENTS.SAY, { speaker, lines, onDone });
  };

  const gh = ctx.collision.groundHeight;

  // Generic NPC builder using a simple stylized mesh
  function createNPC(
    id: string,
    nameKh: string,
    nameEn: string,
    x: number,
    z: number,
    color: number,
    height: number,
    dialogueKh: string[],
    dialogueEn: string[],
    modelUrl?: string
  ) {
    const y = gh(x, z);

    // Group to hold the NPC (either primitive or GLTF)
    const group = new THREE.Group();
    group.position.set(x, y, z);
    
    let highlightMesh: THREE.Object3D;

    const displayName = () => i18n.isKhmer() ? nameKh : nameEn;
    const getDialogue = () => i18n.isKhmer() ? dialogueKh : dialogueEn;

    if (modelUrl) {
      let mixer: THREE.AnimationMixer | null = null;
      const loader = new GLTFLoader();
      loader.load(
        modelUrl,
        (gltf) => {
          const model = gltf.scene;
          
          if (gltf.animations && gltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(model);
            const idleAction = mixer.clipAction(gltf.animations[0]);
            idleAction.play();
          }
          
          group.add(model);
        },
        undefined,
        (error) => {
          console.error(`Failed to load model for ${nameEn}:`, error);
        }
      );
      
      ctx.tick((dt) => {
        if (mixer) mixer.update(dt);
      });

      const dummyGeo = new THREE.CylinderGeometry(0.3, 0.4, height, 8);
      dummyGeo.translate(0, height / 2, 0);
      const dummyMat = new THREE.MeshBasicMaterial({ visible: false });
      highlightMesh = new THREE.Mesh(dummyGeo, dummyMat);
      group.add(highlightMesh);
    } else {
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

    ctx.collision.addCircle(x, z, 0.4, y, y + height + 0.5, id);

    ctx.interaction.register({
      id: `npc-${id}`,
      position: new THREE.Vector3(x, y + height, z),
      radius: 2.5,
      label: () => i18n.isKhmer() ? `សន្ទនាជាមួយ ${nameKh}` : `Talk to ${nameEn}`,
      highlight: highlightMesh,
      onInteract: () => {
        const camPos = ctx.camera.position;
        group.lookAt(camPos.x, group.position.y, camPos.z);
        say(displayName(), getDialogue(), () => {
          if (id === 'yiey-mao') {
            const text = i18n.isKhmer()
              ? "ស្វែងរកតាមាស ដើម្បីទទួលបានយ័ន្តការពារស័ក្តិសិទ្ធិ។"
              : "Find Ta Meas to get a protective amulet.";
            ctx.events.emit(EVENTS.QUEST_UPDATE, { text });
          } else if (id === 'ta-meas') {
            const text = i18n.isKhmer()
              ? "ស្វែងរកនីតានៅក្បែរមាត់ឆ្នេរ ដើម្បីសួរនាំតម្រុយ។"
              : "Locate Nita near the shoreline for clues.";
            ctx.events.emit(EVENTS.QUEST_UPDATE, { text });
          } else if (id === 'nita') {
            const text = i18n.isKhmer()
              ? "ពិនិត្យប្រាសាទបុរាណខាងលិច និងជួបព្រះសង្ឃ។"
              : "Investigate the western Prasat ruins and find Preah Sang.";
            ctx.events.emit(EVENTS.QUEST_UPDATE, { text });
          } else if (id === 'preah-sang') {
            const text = i18n.isKhmer()
              ? "រង់ចាំពេលយប់ងងឹត ដើម្បីប្រឈមមុខនឹងស្រមោលមន្តខ្មៅ។"
              : "Wait for nightfall to confront the dark spirit.";
            ctx.events.emit(EVENTS.QUEST_UPDATE, { text });
          }
        });
      }
    });
  }

  // 1. Yiey Mao (យាយម៉ៅ) - The Healer near the Player's House
  createNPC(
    'yiey-mao',
    'យាយម៉ៅ (YIEY MAO)',
    'YIEY MAO',
    -9.0, 5.0, 0x5a4a3a, 1.4,
    [
      "សួស្តីក្មួយ! (សំពះ)",
      "ពេលរាត្រីលែងមានសុវត្ថិភាពទៀតហើយ។ បណ្តាសាមន្តខ្មៅបានដាស់ព្រលឹងដូនតាយើងឲ្យវិលវល់ក្នុងភាពងងឹត។",
      "បើក្មួយរងរបួសដោយសារស្រមោលអាក្រក់ ចូរត្រឡប់មកវិញ យាយនឹងព្យាបាលដោយឫសឈើស័ក្តិសិទ្ធិ។"
    ],
    [
      "Soursdey, young one. (សំពះ)",
      "The nights are no longer safe. The curses have awakened the tormented souls of our ancestors.",
      "If you are ever hurt by the shadows, return to me. I will heal you with ancient roots."
    ]
  );

  // 2. Ta Meas (តាមាស) - The Blacksmith / Warrior near the Rival's House
  createNPC(
    'ta-meas',
    'តាមាស (TA MEAS)',
    'TA MEAS',
    7.0, 5.0, 0x3f7d3a, 1.6,
    [
      "អោ! សិស្សរបស់លោកគ្រូសុខ! (សំពះ)",
      "ឆ្អឹងចាស់របស់តាពុំអាចកាន់ដាវបានទៀតទេ ប៉ុន្តែតាចេះសីលស័ក្តិសិទ្ធិការពារខ្លួន។",
      "កុំព្យាយាមសម្លាប់វិញ្ញាណនៅពេលយប់ឡើយ ពួកគេជាបងប្អូនដូនតាយើង។",
      "ចូរប្រើ 'យ័ន្តមាស' ដើម្បីរំដោះពួកគេ។ នោះទើបជាមាគ៌ានៃអ្នកចម្បាំងពិតប្រាកដ។"
    ],
    [
      "Ah, Lok Kru's apprentice! (សំពះ)",
      "My old bones can no longer hold a sword, but I know how to forge protective amulets.",
      "Do not try to kill the spirits at night. They are our fallen brothers.",
      "Use your Golden Yant to free them. That is the true way of the warrior."
    ]
  );

  // 3. Nita (នីតា) - The Scout roaming near the Shore
  createNPC(
    'nita',
    'នីតា (NITA)',
    'NITA',
    3.0, -18.0, 0xd0553f, 1.1,
    [
      "នែ! ខាងនេះ! (សំពះ)",
      "ខ្ញុំបានឃើញពន្លឺចម្លែកនៅក្បែរប្រាសាទបុរាណខាងលិច។",
      "ប៉ុន្តែត្រូវប្រយ័ត្ន! មានស្រមោលមន្តខ្មៅយាមកាមនៅទីនោះ។",
      "ខ្ញុំខ្លាចណាស់ មិនហ៊ានចូលជិតទេ..."
    ],
    [
      "Hey! Over here! (សំពះ)",
      "I saw something glowing near the ancient Prasat ruins in the west.",
      "But be careful! A dark sorcerer's shadow is guarding it.",
      "I'm too scared to go closer..."
    ]
  );

  // 4. Preah Sang (ព្រះសង្ឃ) - The Monk near the Western Temple Ruins
  createNPC(
    'preah-sang',
    'ព្រះសង្ឃ (PREAH SANG)',
    'PREAH SANG',
    -14.0, -6.0, 0xd0aa3f, 1.65,
    [
      "នមស្ការញោម (សំពះ)",
      "កំហឹងបង្កើតតែគំនុំ។ មន្តខ្មៅដែលបំបែកថ្មសីមាយើង ចិញ្ចឹមជីវិតដោយសេចក្តីក្រោធ។",
      "នៅពេលប្រឈមមុខនឹងវិញ្ញាណ ចូរសូត្រធម៌ 'មេត្តា' ផ្សាយក្តីស្រឡាញ់។",
      "ការរំដោះ មិនមែនការបំផ្លាញទេ ដែលអាចនាំសន្តិភាពមកកាន់ភូមិអង្គរវិញ។"
    ],
    [
      "Namaste. (សំពះ)",
      "Hatred only breeds more hatred. The dark magic that broke our Seima feeds on anger.",
      "When you face the spirits, chant the Metta (Loving-kindness) spell.",
      "Liberation, not destruction, will restore peace to Phum Angkor."
    ]
  );
}
