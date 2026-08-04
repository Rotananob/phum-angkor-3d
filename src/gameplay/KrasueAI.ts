import * as THREE from 'three';
import { EVENTS, type GameContext } from '../core/Context';
import { PlayerData } from './battle/PlayerData';

const NIGHT_START = 18.5;
const NIGHT_END = 5.5;

function isNight(time: number): boolean {
  return time >= NIGHT_START || time <= NIGHT_END;
}

/**
 * Krasue / Ap Wandering AI (ខ្មោចអាបចល័ត)
 * 
 * A legendary Khmer floating female spirit with glowing trailing organs.
 * Patrols Phum Angkor at night.
 * 
 * INTERACTIVE YANT LIGHT REPELLENT MECHANIC:
 * - If Player's Magical Yant Light (KeyF) is ON or Apsara Blessing is active:
 *   -> The Ap is repelled (flees away, glowing green/yellow).
 * - If Player's Yant Light is OFF and unprotected:
 *   -> The Ap hunts and chases the player (glowing blood red),
 *   -> Triggering a jumpscare & battle encounter on contact.
 */
export function buildKrasueAI(ctx: GameContext): void {
  const group = new THREE.Group();
  group.name = 'KrasueAP';
  group.visible = false;

  // 1. Spooky Pale Head
  const headGeo = new THREE.SphereGeometry(0.35, 16, 16);
  headGeo.scale(0.9, 1.1, 0.95);
  const headMat = new THREE.MeshLambertMaterial({ color: 0xddeee0 });
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 1.6;
  group.add(head);

  // Glowing Red Eyes
  const eyeGeo = new THREE.SphereGeometry(0.06, 8, 8);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.11, 1.65, 0.28);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.11, 1.65, 0.28);
  group.add(leftEye);
  group.add(rightEye);

  // Dark Hair (top/back of sphere)
  const hairGeo = new THREE.SphereGeometry(0.37, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.6);
  const hairMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0c });
  const hair = new THREE.Mesh(hairGeo, hairMat);
  hair.position.y = 1.62;
  group.add(hair);

  // 2. Dangling Glowing Organs & Entrails (ពោះវៀនអាប)
  const organGroup = new THREE.Group();
  organGroup.position.y = 1.3;

  const heartGeo = new THREE.SphereGeometry(0.18, 12, 12);
  heartGeo.scale(0.8, 1.2, 0.8);
  const heartMat = new THREE.MeshBasicMaterial({ color: 0xff1133 });
  const heart = new THREE.Mesh(heartGeo, heartMat);
  heart.position.set(0, -0.15, 0);
  organGroup.add(heart);

  const trailColors = [0xff1133, 0x33ff44, 0xff4422, 0x22ee55];
  for (let i = 0; i < 6; i++) {
    const len = 0.5 + Math.random() * 0.6;
    const trailGeo = new THREE.CylinderGeometry(0.03, 0.015, len, 6);
    const trailMat = new THREE.MeshBasicMaterial({
      color: trailColors[i % trailColors.length],
      transparent: true,
      opacity: 0.85
    });
    const trail = new THREE.Mesh(trailGeo, trailMat);
    trail.position.set((Math.random() - 0.5) * 0.25, -0.3 - len * 0.4, (Math.random() - 0.5) * 0.25);
    trail.rotation.z = (Math.random() - 0.5) * 0.3;
    organGroup.add(trail);
  }
  group.add(organGroup);

  // 3. Eerie Point Light
  const apLight = new THREE.PointLight(0xff1100, 2.2, 16);
  apLight.position.y = 1.2;
  group.add(apLight);

  ctx.scene.add(group);

  // Initial spawn far in the woods
  let apX = -28;
  let apZ = 30;
  let cooldown = 0;
  let wasNight = false;

  const getPlayer = () => (globalThis as any).__GAME__?.player;

  ctx.tick((dt, elapsed) => {
    if (ctx.scene.userData.battleActive) {
      group.visible = false;
      return;
    }

    if (cooldown > 0) {
      cooldown -= dt;
    }

    const night = isNight(ctx.env.timeOfDay);

    if (night && !wasNight) {
      // Night begins: spawn Ap in outskirts
      apX = -28 + (Math.random() - 0.5) * 10;
      apZ = 30 + (Math.random() - 0.5) * 10;
      group.visible = true;
    } else if (!night && wasNight) {
      // Day begins: Ap hides
      group.visible = false;
    }
    wasNight = night;

    if (!night || !group.visible) return;

    const player = getPlayer();
    if (!player) return;

    const px = player.state.position.x;
    const pz = player.state.position.z;
    const dist = Math.hypot(px - apX, pz - apZ);

    // Eerie floating bob and dangling organ swing
    const groundY = ctx.collision.groundHeight(apX, apZ);
    group.position.set(apX, groundY + Math.sin(elapsed * 3.5) * 0.3, apZ);
    group.lookAt(px, group.position.y, pz);
    organGroup.rotation.z = Math.sin(elapsed * 4.0) * 0.15;

    // Check if player has Starter (no battles without starter)
    if (!PlayerData.hasStarter) {
      return;
    }

    // CHECK PROTECTIONS: Yant Aura Light (KeyF) OR Apsara Blessing
    const isProtected = (player.yantLightActive === true) || (player.blessedTimer > 0);

    if (dist < 22) {
      if (isProtected) {
        // --- FLEE MODE (Repelled by Yant / Apsara Blessing) ---
        apLight.color.setHex(0x33ff55); // turns ghostly yellow-green in fear
        eyeMat.color.setHex(0xffff00);

        // Flee away from player
        const dx = (apX - px) / Math.max(0.1, dist);
        const dz = (apZ - pz) / Math.max(0.1, dist);
        apX += dx * 5.2 * dt;
        apZ += dz * 5.2 * dt;

        // Keep within village bounds (-55 to 55)
        apX = Math.max(-55, Math.min(55, apX));
        apZ = Math.max(-55, Math.min(55, apZ));
      } else {
        // --- CHASE MODE (Hunting unprotected player) ---
        apLight.color.setHex(0xff1100); // turns blood red
        eyeMat.color.setHex(0xff0000);

        const dx = (px - apX) / Math.max(0.1, dist);
        const dz = (pz - apZ) / Math.max(0.1, dist);
        apX += dx * 3.4 * dt;
        apZ += dz * 3.4 * dt;

        // Encounter Trigger on Contact
        if (dist < 1.6 && cooldown <= 0) {
          cooldown = 20.0;
          group.visible = false;
          apX = -35;
          apZ = -35;

          ctx.events.emit('jumpscare');
          const seed = Math.floor(Math.random() * 0xffffffff) >>> 0;
          ctx.events.emit('battle:encounter', { species: 'ap', level: 7, seed });
        }
      }
    } else {
      // Idle circular patrol
      apX += Math.cos(elapsed * 0.5) * 1.5 * dt;
      apZ += Math.sin(elapsed * 0.5) * 1.5 * dt;
      apLight.color.setHex(0xff2211);
    }
  });
}
