import * as THREE from 'three';
import { GameContext } from '../core/Context';

/**
 * Apsara Blessing Shrine (អាស្រមទេវរូបអប្សរា)
 * 
 * An ancient Khmer sandstone shrine near the Lotus Pond at (12, -7).
 * Players can press [E] to offer lotus flowers and burn incense.
 * 
 * Grants "Blessing of Angkor" (ពរជ័យអង្គរ) for 180 seconds:
 * - 25% faster movement speed
 * - Holy aura protection against night ghosts & jumpscares
 */
export function buildApsaraShrine(ctx: GameContext): void {
  const group = new THREE.Group();
  group.name = 'ApsaraShrine';
  group.position.set(12, 0, -7);

  const groundY = ctx.collision.groundHeight(12, -7);
  group.position.y = groundY;

  // ----------------------------------------------------
  // 1. Sandstone Pedestal & Altar
  // ----------------------------------------------------
  const baseGeo = new THREE.BoxGeometry(2.4, 0.4, 2.4);
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x6e685c });
  const base = new THREE.Mesh(baseGeo, stoneMat);
  base.position.y = 0.2;
  group.add(base);

  const altarGeo = new THREE.BoxGeometry(1.6, 0.8, 1.0);
  const altar = new THREE.Mesh(altarGeo, stoneMat);
  altar.position.set(0, 0.6, 0);
  group.add(altar);

  // ----------------------------------------------------
  // 2. Stylized Apsara Statue
  // ----------------------------------------------------
  const statueGroup = new THREE.Group();
  statueGroup.position.set(0, 1.0, -0.1);

  const bodyGeo = new THREE.CylinderGeometry(0.25, 0.35, 1.3, 12);
  const goldStoneMat = new THREE.MeshLambertMaterial({ color: 0xc4b380 });
  const body = new THREE.Mesh(bodyGeo, goldStoneMat);
  body.position.y = 0.65;
  statueGroup.add(body);

  const headGeo = new THREE.SphereGeometry(0.22, 16, 16);
  const head = new THREE.Mesh(headGeo, goldStoneMat);
  head.position.y = 1.45;
  statueGroup.add(head);

  // Golden Angkorian Crown (មកុដអប្សរា)
  const crownGeo = new THREE.ConeGeometry(0.25, 0.45, 8);
  const crownMat = new THREE.MeshLambertMaterial({ color: 0xffd700 });
  const crown = new THREE.Mesh(crownGeo, crownMat);
  crown.position.y = 1.8;
  statueGroup.add(crown);

  group.add(statueGroup);

  // ----------------------------------------------------
  // 3. Incense Bowl & Sticks
  // ----------------------------------------------------
  const bowlGeo = new THREE.CylinderGeometry(0.18, 0.15, 0.18, 12);
  const brassMat = new THREE.MeshLambertMaterial({ color: 0xa87d32 });
  const bowl = new THREE.Mesh(bowlGeo, brassMat);
  bowl.position.set(0, 1.09, 0.3);
  group.add(bowl);

  const stickGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.4, 6);
  const stickMat = new THREE.MeshBasicMaterial({ color: 0xaa2222 });
  const tipMat = new THREE.MeshBasicMaterial({ color: 0xff4422 }); // glowing red tip

  for (let i = 0; i < 3; i++) {
    const stick = new THREE.Mesh(stickGeo, stickMat);
    stick.position.set((i - 1) * 0.04, 1.25, 0.3);
    stick.rotation.z = (i - 1) * 0.1;
    group.add(stick);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), tipMat);
    tip.position.set((i - 1) * 0.04, 1.45, 0.3);
    group.add(tip);
  }

  // ----------------------------------------------------
  // 4. Particle Smoke System (VFX)
  // ----------------------------------------------------
  const SMOKE_COUNT = 45;
  const smokeGeo = new THREE.BufferGeometry();
  const smokePos = new Float32Array(SMOKE_COUNT * 3);
  const smokeAges = new Float32Array(SMOKE_COUNT);

  for (let i = 0; i < SMOKE_COUNT; i++) {
    smokePos[i * 3 + 0] = (Math.random() - 0.5) * 0.1;
    smokePos[i * 3 + 1] = 1.45 + Math.random() * 0.8;
    smokePos[i * 3 + 2] = 0.3 + (Math.random() - 0.5) * 0.1;
    smokeAges[i] = Math.random();
  }

  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));

  const smokeMat = new THREE.PointsMaterial({
    color: 0xdddddd,
    size: 0.12,
    transparent: true,
    opacity: 0.45,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });

  const smokePoints = new THREE.Points(smokeGeo, smokeMat);
  group.add(smokePoints);

  // Animate smoke particles rising slowly
  ctx.tick((dt) => {
    const posAttr = smokeGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < SMOKE_COUNT; i++) {
      let x = posAttr.getX(i);
      let y = posAttr.getY(i);
      let z = posAttr.getZ(i);

      y += dt * 0.45;
      x += Math.sin(y * 3) * dt * 0.08;
      z += Math.cos(y * 3) * dt * 0.08;

      if (y > 2.6) {
        y = 1.45;
        x = (Math.random() - 0.5) * 0.1;
        z = 0.3 + (Math.random() - 0.5) * 0.1;
      }

      posAttr.setXYZ(i, x, y, z);
    }
    posAttr.needsUpdate = true;
  });

  // ----------------------------------------------------
  // 5. Collision & Interaction Prompt
  // ----------------------------------------------------
  ctx.collision.addBox(12, -7, 2.4, 2.4, 0, 2.5);

  ctx.interaction.register({
    id: 'apsara_shrine',
    position: new THREE.Vector3(12, groundY + 1.0, -7),
    radius: 3.2,
    label: 'អាស្រមទេវរូបអប្សរា៖ ថ្វាយផ្កាឈូក និងដុតធូប (Offer Lotus & Incense for Blessing)',
    key: 'E',
    onInteract: () => {
      ctx.events.emit('ui:chime');
      ctx.events.emit('apsara:bless', { duration: 180 });
    }
  });

  ctx.scene.add(group);
}
