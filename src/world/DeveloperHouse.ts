import * as THREE from 'three';
import { type GameContext, EVENTS } from '../core/Context';

export function buildDeveloperHouse(ctx: GameContext): void {
  const group = new THREE.Group();
  group.name = 'DeveloperHouse';

  // Position it right near the spawn (player spawns at 0,0, facing -Z)
  // Let's put it at X = -15, Z = -10 so it's a huge majestic house on the left
  const houseX = -15;
  const houseZ = -10;
  const yBase = ctx.collision.groundHeight(houseX, houseZ);
  
  group.position.set(houseX, yBase, houseZ);

  // 1. Build a grand wooden house
  const matWood = new THREE.MeshLambertMaterial({ color: 0x3d2314 });
  const matGold = new THREE.MeshLambertMaterial({ color: 0xffd700, emissive: 0x443300 });
  const matRoof = new THREE.MeshLambertMaterial({ color: 0x5a1818 }); // Deep red Khmer roof

  // Floor
  const floorGeo = new THREE.BoxGeometry(10, 0.5, 10);
  const floor = new THREE.Mesh(floorGeo, matWood);
  floor.position.y = 0.25;
  group.add(floor);
  ctx.collision.addBox(houseX, houseZ, 5, 5, yBase, yBase + 0.5, 0, 'dev-floor');

  // Pillars
  const pillarGeo = new THREE.CylinderGeometry(0.2, 0.2, 4, 8);
  const pillarPositions = [
    [-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5]
  ];
  pillarPositions.forEach(pos => {
    const p = new THREE.Mesh(pillarGeo, matWood);
    p.position.set(pos[0], 2, pos[1]);
    group.add(p);
  });

  // Walls (open front)
  const wallGeo = new THREE.BoxGeometry(10, 4, 0.2);
  const backWall = new THREE.Mesh(wallGeo, matWood);
  backWall.position.set(0, 2, -4.9);
  group.add(backWall);
  ctx.collision.addBox(houseX, houseZ - 4.9, 5, 0.1, yBase, yBase + 4, 0, 'dev-wall-b');

  const sideWallGeo = new THREE.BoxGeometry(0.2, 4, 10);
  const leftWall = new THREE.Mesh(sideWallGeo, matWood);
  leftWall.position.set(-4.9, 2, 0);
  group.add(leftWall);
  ctx.collision.addBox(houseX - 4.9, houseZ, 0.1, 5, yBase, yBase + 4, 0, 'dev-wall-l');

  const rightWall = new THREE.Mesh(sideWallGeo, matWood);
  rightWall.position.set(4.9, 2, 0);
  group.add(rightWall);
  ctx.collision.addBox(houseX + 4.9, houseZ, 0.1, 5, yBase, yBase + 4, 0, 'dev-wall-r');

  // Roof (Pyramid/Gable style)
  const roofGeo = new THREE.ConeGeometry(8, 4, 4);
  const roof = new THREE.Mesh(roofGeo, matRoof);
  roof.position.set(0, 6, 0);
  roof.rotation.y = Math.PI / 4;
  group.add(roof);

  // Golden trimming on roof
  const trimGeo = new THREE.CylinderGeometry(0.5, 0.5, 4.5, 4);
  const trim = new THREE.Mesh(trimGeo, matGold);
  trim.position.set(0, 8, 0);
  group.add(trim);

  // 2. The Grand Developer Signboard
  const signGeo = new THREE.BoxGeometry(3, 2, 0.2);
  const signMat = new THREE.MeshLambertMaterial({ color: 0x111111 }); // Obsidian black board
  const signboard = new THREE.Mesh(signGeo, signMat);
  signboard.position.set(0, 1.5, 5.5); // Placed in front of the house
  group.add(signboard);

  // Sign posts
  const postGeo = new THREE.CylinderGeometry(0.1, 0.1, 2, 8);
  const postL = new THREE.Mesh(postGeo, matWood);
  postL.position.set(-1.3, 1, 5.5);
  group.add(postL);
  const postR = new THREE.Mesh(postGeo, matWood);
  postR.position.set(1.3, 1, 5.5);
  group.add(postR);
  
  // Golden frame for the sign
  const frameGeo = new THREE.BoxGeometry(3.2, 2.2, 0.1);
  const signFrame = new THREE.Mesh(frameGeo, matGold);
  signFrame.position.set(0, 1.5, 5.45);
  group.add(signFrame);
  
  ctx.collision.addBox(houseX, houseZ + 5.5, 1.5, 0.1, yBase, yBase + 2.5, 0, 'dev-sign');

  ctx.scene.add(group);

  // 3. Interaction
  // A sleek, non-cringe presentation combining the lore with real developer info.
  ctx.interaction.register({
    id: 'developer-sign',
    position: new THREE.Vector3(houseX, yBase + 1.5, houseZ + 5.5),
    radius: 3.5,
    label: 'Read the Golden Inscription',
    highlight: signboard,
    onInteract: () => {
      ctx.events.emit(EVENTS.SAY, {
        speaker: 'Grand Architect',
        lines: [
          'Welcome to the residence of Rotana NOB.',
          'I am the sole developer and creator of this digital world, Phum Angkor.',
          'Thank you for experiencing this journey. To connect with me:',
          'FB / IG / TikTok / GitHub / LinkedIn: Rotana NOB',
          'Page: Rotana Elearning | Telegram: https://t.me/nobrotana',
          'Email: nobrothana180703@gmail.com'
        ]
      });
    }
  });

  // 4. Traditional Khmer Daybed / Hammock (គ្រែសម្រាកភូមិគ្រឹះ Rotana NOB)
  const bedGroup = new THREE.Group();
  bedGroup.position.set(houseX, yBase + 0.4, houseZ + 2.5);

  const bedFrameGeo = new THREE.BoxGeometry(2.6, 0.45, 1.4);
  const bedFrame = new THREE.Mesh(bedFrameGeo, matWood);
  bedGroup.add(bedFrame);

  const cushionGeo = new THREE.BoxGeometry(2.4, 0.16, 1.2);
  const matSilkRed = new THREE.MeshLambertMaterial({ color: 0x991122 });
  const cushion = new THREE.Mesh(cushionGeo, matSilkRed);
  cushion.position.y = 0.28;
  bedGroup.add(cushion);

  const pillowGeo = new THREE.BoxGeometry(0.45, 0.22, 1.0);
  const matSilkGold = new THREE.MeshLambertMaterial({ color: 0xffd700 });
  const pillow1 = new THREE.Mesh(pillowGeo, matSilkGold);
  pillow1.position.set(-0.95, 0.4, 0);
  bedGroup.add(pillow1);
  const pillow2 = new THREE.Mesh(pillowGeo, matSilkGold);
  pillow2.position.set(0.95, 0.4, 0);
  bedGroup.add(pillow2);

  group.add(bedGroup);

  ctx.collision.addBox(houseX, houseZ + 2.5, 1.3, 0.7, yBase, yBase + 1.0, 0, 'dev-bed');

  ctx.interaction.register({
    id: 'developer-hammock-rest',
    position: new THREE.Vector3(houseX, yBase + 1.2, houseZ + 2.5),
    radius: 3.2,
    label: 'គ្រែសម្រាកភូមិគ្រឹះ Rotana NOB៖ ចុច E ដើម្បីសម្រាក និងរំលងពេលវេលា (Rest & Fast-Forward Time)',
    key: 'E',
    highlight: cushion,
    onInteract: () => {
      const currentTime = ctx.env.timeOfDay;
      const isNight = currentTime >= 18.5 || currentTime <= 5.5;

      ctx.events.emit('ui:chime');
      if (isNight) {
        ctx.env.timeOfDay = 6.0; // Morning 06:00 AM
        ctx.events.emit(EVENTS.SAY, {
          speaker: 'Rotana NOB Residence',
          lines: [
            'អរុណសួស្តី! អ្នកបានសម្រាកយ៉ាងស្កប់ស្កល់ដល់ព្រឹកព្រលឹមក្នុងភូមិគ្រឹះ Rotana NOB។',
            '(Time skipped to Morning 06:00 AM. Have a blessed day in Phum Angkor!)'
          ]
        });
      } else {
        ctx.env.timeOfDay = 18.8; // Night 06:48 PM
        ctx.events.emit(EVENTS.SAY, {
          speaker: 'Rotana NOB Residence',
          lines: [
            'សាយណ្ហសួស្តី! ព្រះអាទិត្យអស្តង្គតហើយ ភូមិអង្គរចូលដល់ពេលរន្ធត់កណ្តាលយប់។',
            '(Time skipped to Night 06:48 PM. Beware of the wandering Krasue spirits!)'
          ]
        });
      }
    }
  });
}

