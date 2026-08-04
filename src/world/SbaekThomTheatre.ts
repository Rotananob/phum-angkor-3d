import * as THREE from 'three';
import { type GameContext, EVENTS } from '../core/Context';

/**
 * Sbaek Thom Shadow Theatre (ល្ខោនស្បែកធំ)
 * 
 * Traditional Angkorian Large Leather Shadow Puppet Theatre.
 * A sacred Khmer performance art recognized as UNESCO Intangible Cultural Heritage.
 * 
 * Features:
 * - Illuminated translucent white cloth screen with a warm coconut-oil fire pit
 * - Animated silhouettes of Preah Ram (Rama) and Hanuman performing Reamker scenes
 * - Dynamic Time-of-Day lighting: Active during Sunset and Evening (17:30 - 22:00)
 */
export function buildSbaekThomTheatre(ctx: GameContext): void {
  const group = new THREE.Group();
  group.name = 'SbaekThomTheatre';

  const stageX = 20;
  const stageZ = 15;
  const groundY = ctx.collision.groundHeight(stageX, stageZ);

  group.position.set(stageX, groundY, stageZ);

  const matWood = new THREE.MeshLambertMaterial({ color: 0x3d2314 });
  const matScreen = new THREE.MeshBasicMaterial({
    color: 0xfffcf0,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide
  });
  const matShadow = new THREE.MeshBasicMaterial({ color: 0x110a08 }); // Dark leather silhouette

  // 1. Stage Frame & Bamboo Poles
  const poleGeo = new THREE.CylinderGeometry(0.12, 0.14, 4.5, 8);
  const leftPole = new THREE.Mesh(poleGeo, matWood);
  leftPole.position.set(-3.2, 2.25, 0);
  group.add(leftPole);

  const rightPole = new THREE.Mesh(poleGeo, matWood);
  rightPole.position.set(3.2, 2.25, 0);
  group.add(rightPole);

  const topBeamGeo = new THREE.CylinderGeometry(0.1, 0.1, 6.8, 8);
  const topBeam = new THREE.Mesh(topBeamGeo, matWood);
  topBeam.position.set(0, 4.2, 0);
  topBeam.rotation.z = Math.PI / 2;
  group.add(topBeam);

  const bottomBeam = new THREE.Mesh(topBeamGeo, matWood);
  bottomBeam.position.set(0, 0.6, 0);
  bottomBeam.rotation.z = Math.PI / 2;
  group.add(bottomBeam);

  // 2. Translucent White Cloth Screen
  const screenGeo = new THREE.PlaneGeometry(6.2, 3.4);
  const screen = new THREE.Mesh(screenGeo, matScreen);
  screen.position.set(0, 2.4, 0);
  group.add(screen);

  // 3. Shadow Puppets (Silhouettes Behind Screen at Z = +0.25)
  const puppetGroup = new THREE.Group();
  puppetGroup.position.set(0, 2.3, 0.25);

  // Rama Silhouette
  const ramaGroup = new THREE.Group();
  const ramaBody = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.4, 0.05), matShadow);
  ramaGroup.add(ramaBody);
  const ramaCrown = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 4), matShadow);
  ramaCrown.position.y = 1.0;
  ramaGroup.add(ramaCrown);
  ramaGroup.position.set(-1.2, 0, 0);
  puppetGroup.add(ramaGroup);

  // Hanuman Silhouette
  const hanumanGroup = new THREE.Group();
  const hanumanBody = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 1.2, 8), matShadow);
  hanumanGroup.add(hanumanBody);
  const hanumanArm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.05), matShadow);
  hanumanArm.position.set(0.3, 0.3, 0);
  hanumanArm.rotation.z = Math.PI / 4;
  hanumanGroup.add(hanumanArm);
  hanumanGroup.position.set(1.2, 0, 0);
  puppetGroup.add(hanumanGroup);

  group.add(puppetGroup);

  // 4. Coconut-Oil Fire Pit Light behind the screen
  const fireLight = new THREE.PointLight(0xff9922, 0, 18, 1.5);
  fireLight.position.set(0, 2.2, 1.4);
  group.add(fireLight);

  ctx.scene.add(group);

  // Add stage collision
  ctx.collision.addBox(stageX, stageZ, 3.3, 0.4, groundY, groundY + 4.2, 0, 'sbaek-stage');

  // 5. Interaction
  ctx.interaction.register({
    id: 'sbaek-thom-theatre',
    position: new THREE.Vector3(stageX, groundY + 1.5, stageZ - 2.0),
    radius: 4.5,
    label: 'ល្ខោនស្បែកធំ៖ ទស្សនាការសម្តែងរឿងរាមកេរ្តិ៍ (Watch Sbaek Thom Shadow Play)',
    key: 'E',
    highlight: screen,
    onInteract: () => {
      ctx.events.emit('ui:chime');
      ctx.events.emit(EVENTS.SAY, {
        speaker: 'តាគ្រូល្ខោនស្បែកធំ (Master Shadow Puppeteer)',
        lines: [
          'ស្វាគមន៍មកកាន់ល្ខោនស្បែកធំ! នេះជាសិល្បៈចំណាស់របស់ខ្មែរដែលសម្តែងរឿងរាមកេរ្តិ៍។',
          'ពន្លឺភ្លើងចន្លោះ និងរូបស្បែកឆ្លាក់ បង្ហាញពីជ័យជម្នះនៃសេចក្តីល្អលើអំពើអាក្រក់ក្នុងភូមិអង្គរ។'
        ]
      });
    }
  });

  // 6. Sunset & Evening Performance Animation
  ctx.tick((dt, elapsed) => {
    const time = ctx.env.timeOfDay;
    const isPerformanceHour = time >= 17.3 && time <= 22.5;

    if (isPerformanceHour) {
      // Warm flickering torchlight
      const flicker = Math.sin(elapsed * 7.5) * 0.35 + Math.cos(elapsed * 13.0) * 0.2;
      fireLight.intensity = 3.4 + flicker;

      // Animate shadow puppets performing across the screen
      ramaGroup.position.x = -1.2 + Math.sin(elapsed * 1.5) * 0.8;
      ramaGroup.position.y = Math.sin(elapsed * 3.0) * 0.12;
      ramaGroup.rotation.z = Math.sin(elapsed * 2.0) * 0.08;

      hanumanGroup.position.x = 1.2 + Math.cos(elapsed * 1.8) * 0.9;
      hanumanGroup.position.y = Math.abs(Math.sin(elapsed * 4.0)) * 0.3;
      hanumanGroup.rotation.z = Math.cos(elapsed * 2.5) * 0.12;
    } else {
      fireLight.intensity = 0;
      ramaGroup.position.set(-1.6, 0, 0);
      ramaGroup.rotation.z = 0;
      hanumanGroup.position.set(1.6, 0, 0);
      hanumanGroup.rotation.z = 0;
    }
  });
}
