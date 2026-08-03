import * as THREE from 'three';
import { EVENTS, type GameContext } from '../core/Context';
import { makeRng } from '../core/Noise';
import type { SpeciesId } from './battle/data';
import { PlayerData } from './battle/PlayerData';

const NIGHT_START = 18.5;
const NIGHT_END = 5.5;

function isNight(time: number): boolean {
  return time >= NIGHT_START || time <= NIGHT_END;
}

export function buildNightSpawns(ctx: GameContext): void {
  const group = new THREE.Group();
  group.name = 'NightSpawns';
  ctx.scene.add(group);

  // We'll create a pool of shadow enemies
  const NUM_SHADOWS = 12;
  const shadows: { mesh: THREE.Mesh; active: boolean; rx: number; rz: number }[] = [];

  const geo = new THREE.SphereGeometry(0.5, 16, 16);
  geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x111111,
    transparent: true,
    opacity: 0.8,
  });

  const rng = makeRng(ctx.seed ^ 0x666);

  for (let i = 0; i < NUM_SHADOWS; i++) {
    const mesh = new THREE.Mesh(geo, mat);
    // Add a glowing red eye
    const eyeGeo = new THREE.SphereGeometry(0.1, 8, 8);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0, 0.7, 0.4);
    mesh.add(eye);

    mesh.visible = false;
    group.add(mesh);

    shadows.push({
      mesh,
      active: false,
      rx: rng() * 60 - 30, // -30 to 30
      rz: rng() * 60 - 30,
    });
  }

  let wasNight = false;
  let cooldown = 0;

  // Listen to battle end to reset cooldown
  ctx.events.on('battle:end', () => {
    cooldown = 2.0; // 2 seconds safety grace
  });

  // Safe zones (e.g. near the player house or Lok Kru Sok)
  function isSafeZone(x: number, z: number): boolean {
    const distToLab = Math.hypot(x - (-2.8), z - 8.3); // Lab
    const distToPlayerHouse = Math.hypot(x - (-9.5), z - (-1.5)); // Player House
    return distToLab < 8 || distToPlayerHouse < 6;
  }

  const getPlayer = () => (globalThis as any).__GAME__?.player;

  ctx.tick((dt, elapsed) => {
    if (ctx.scene.userData.battleActive) return;

    if (cooldown > 0) {
      cooldown -= dt;
    }

    const night = isNight(ctx.env.timeOfDay);

    if (night && !wasNight) {
      // Transition to night: spawn shadows
      shadows.forEach(s => {
        if (isSafeZone(s.rx, s.rz)) {
          // Push them away from safe zones
          s.rx += 10;
          s.rz += 10;
        }
        s.mesh.position.set(s.rx, ctx.collision.groundHeight(s.rx, s.rz), s.rz);
        s.active = true;
        s.mesh.visible = true;
      });
    } else if (!night && wasNight) {
      // Transition to day: hide shadows
      shadows.forEach(s => {
        s.active = false;
        s.mesh.visible = false;
      });
    }
    wasNight = night;

    if (!night) return;

    // Night time logic
    const player = getPlayer();
    if (!player) return;

    const px = player.state.position.x;
    const pz = player.state.position.z;

    // If player has no starter, they shouldn't trigger battles yet. (Except maybe we want a scare?)
    // But game logic normally prevents battles without a starter.
    if (!PlayerData.hasStarter) {
      // Just make shadows fade or run away so player doesn't get softlocked
      return; 
    }

    if (cooldown <= 0) {
      for (const s of shadows) {
        if (!s.active) continue;

        // Bob up and down
        s.mesh.position.y = ctx.collision.groundHeight(s.mesh.position.x, s.mesh.position.z) + Math.sin(elapsed * 2 + s.rx) * 0.2;
        
        // Slowly move towards player if close
        const dist = Math.hypot(px - s.mesh.position.x, pz - s.mesh.position.z);
        if (dist < 8) {
          // Look at player
          s.mesh.lookAt(px, s.mesh.position.y, pz);
          // Move slowly
          s.mesh.position.x += (px - s.mesh.position.x) * dt * 0.5;
          s.mesh.position.z += (pz - s.mesh.position.z) * dt * 0.5;
        }

        // Encounter check
        if (dist < 1.0) {
          s.active = false; // Despawn this shadow
          s.mesh.visible = false;
          
          const species: SpeciesId = Math.random() > 0.5 ? 'shadow' : 'ap';
          const level = 4 + Math.floor(Math.random() * 3);
          const seed = Math.floor(Math.random() * 0xffffffff) >>> 0;
          
          ctx.events.emit('ui:tick');
          ctx.events.emit('battle:encounter', { species, level, seed });
          cooldown = 3.0;
          break;
        }
      }
    }
  });
}
