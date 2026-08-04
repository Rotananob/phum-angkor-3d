import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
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
  const shadows: { group: THREE.Group; active: boolean; rx: number; rz: number }[] = [];

  const rng = makeRng(ctx.seed ^ 0x666);
  const loader = new GLTFLoader();

  // Create pool of 12 shadows
  for (let i = 0; i < NUM_SHADOWS; i++) {
    const shadowGroup = new THREE.Group();

    // Future-proof GLTF Loading (Uncomment / provide URL when ready)
    /*
    let mixer: THREE.AnimationMixer | null = null;
    loader.load(
      '/models/ghost.glb',
      (gltf) => {
        const model = gltf.scene;
        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);
          mixer.clipAction(gltf.animations[0]).play();
        }
        shadowGroup.add(model);
      },
      undefined,
      (err) => console.error(err)
    );
    ctx.tick((dt) => {
      if (mixer) mixer.update(dt);
    });
    */

    // Fallback Dummy Mesh
    const geo = new THREE.SphereGeometry(0.5, 16, 16);
    geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x111111,
      transparent: true,
      opacity: 0.8,
    });
    const mesh = new THREE.Mesh(geo, mat);

    const eyeGeo = new THREE.SphereGeometry(0.1, 8, 8);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0, 0.7, 0.4);
    mesh.add(eye);

    shadowGroup.add(mesh);
    shadowGroup.visible = false;
    group.add(shadowGroup);

    shadows.push({
      group: shadowGroup,
      active: false,
      rx: rng() * 60 - 30,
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
        s.group.position.set(s.rx, ctx.collision.groundHeight(s.rx, s.rz), s.rz);
        s.active = true;
        s.group.visible = true;
      });
    } else if (!night && wasNight) {
      // Transition to day: hide shadows
      shadows.forEach(s => {
        s.active = false;
        s.group.visible = false;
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
    if (!PlayerData.hasStarter || (player.blessedTimer && player.blessedTimer > 0)) {
      // Just make shadows fade or run away so player doesn't get softlocked or blessed player is safe
      return;
    }

    if (cooldown <= 0) {
      for (const s of shadows) {
        if (!s.active) continue;

        // Bob up and down
        s.group.position.y = ctx.collision.groundHeight(s.group.position.x, s.group.position.z) + Math.sin(elapsed * 2 + s.rx) * 0.2;

        // Slowly move towards player if close
        const dist = Math.hypot(px - s.group.position.x, pz - s.group.position.z);
        if (dist < 8) {
          // Look at player
          s.group.lookAt(px, s.group.position.y, pz);
          // Move slowly
          s.group.position.x += (px - s.group.position.x) * dt * 0.5;
          s.group.position.z += (pz - s.group.position.z) * dt * 0.5;
        }

        // Encounter check
        if (dist < 1.0) {
          s.active = false; // Despawn this shadow
          s.group.visible = false;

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
