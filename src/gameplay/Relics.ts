import * as THREE from 'three';
import { EVENTS, type GameContext } from '../core/Context';

export interface RelicData {
  id: string;
  name: string;
  lore: string;
  x: number;
  z: number;
  color: number;
}

const RELICS: RelicData[] = [
  {
    id: 'buddha_statue',
    name: 'Miniature Buddha Statue',
    lore: 'A small, tarnished bronze statue of the Buddha in the Maravijaya posture. It emanates a faint, calming warmth. Such statues were often kept as personal protectors.',
    x: -12, z: -8, color: 0xd4af37
  },
  {
    id: 'ancient_scroll',
    name: 'Satra Sla Rith (Palm Leaf Scroll)',
    lore: 'An ancient scroll made from palm leaves. It details the rituals for planting a Seima stone. The ancient script is barely legible, but the magical intent is clear.',
    x: 15, z: 5, color: 0x8b5a2b
  },
  {
    id: 'seima_shard',
    name: 'Broken Seima Shard',
    lore: 'A glowing fragment of a boundary stone. This piece was broken off during the Siamese invasion, weakening the village\'s spiritual defenses.',
    x: -3, z: 25, color: 0x00ffff
  },
  {
    id: 'yaksha_mask',
    name: 'Wooden Yaksha Mask',
    lore: 'A fiercely carved wooden mask of a Yaksha (Guardian). It was traditionally hung above doorways to frighten away malicious spirits at night.',
    x: 22, z: -15, color: 0x8b0000
  }
];

export function buildRelics(ctx: GameContext): void {
  const group = new THREE.Group();
  group.name = 'Relics';
  
  const geo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
  
  const meshes: THREE.Mesh[] = [];

  for (const r of RELICS) {
    const mat = new THREE.MeshLambertMaterial({ color: r.color, emissive: r.color, emissiveIntensity: 0.4 });
    const mesh = new THREE.Mesh(geo, mat);
    
    const y = ctx.collision.groundHeight(r.x, r.z);
    mesh.position.set(r.x, y + 0.5, r.z);
    
    // Add a small point light
    const light = new THREE.PointLight(r.color, 0.5, 3);
    mesh.add(light);
    
    group.add(mesh);
    meshes.push(mesh);
    
    ctx.interaction.register({
      id: `relic-${r.id}`,
      position: new THREE.Vector3(r.x, y + 0.5, r.z),
      radius: 2.0,
      label: `Pick up ${r.name}`,
      highlight: mesh,
      onInteract: () => {
        mesh.visible = false;
        // Unregister interaction so it can't be picked up again
        ctx.events.emit(EVENTS.RELIC_COLLECTED, { id: r.id, name: r.name, lore: r.lore });
        ctx.events.emit(EVENTS.SAY, { 
          speaker: 'System', 
          lines: [`Found ${r.name}!`] 
        });
        ctx.events.emit('ui:chime');
      }
    });
  }

  ctx.scene.add(group);

  // Bobbing animation
  ctx.tick((dt, elapsed) => {
    meshes.forEach((mesh, idx) => {
      if (!mesh.visible) return;
      mesh.rotation.y += dt;
      mesh.rotation.x += dt * 0.5;
      
      const r = RELICS[idx];
      const y = ctx.collision.groundHeight(r.x, r.z);
      mesh.position.y = y + 0.5 + Math.sin(elapsed * 2 + idx) * 0.15;
    });
  });
}
