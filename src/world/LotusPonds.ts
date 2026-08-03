import * as THREE from 'three';
import { GameContext } from '../core/Context';

export function buildLotusPonds(ctx: GameContext): void {
  const group = new THREE.Group();
  group.name = 'LotusPonds';
  
  // Create a stylized lotus pad and flower
  const padGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.05, 12);
  const padMat = new THREE.MeshLambertMaterial({ color: 0x3d6e35 });
  
  const flowerGeo = new THREE.ConeGeometry(0.2, 0.3, 8);
  const flowerMat = new THREE.MeshLambertMaterial({ color: 0xe87bb5 });

  const pondLocations = [
    { x: 10, z: -5 },
    { x: -12, z: 8 },
    { x: 5, z: 15 }
  ];

  pondLocations.forEach((loc) => {
    const y = ctx.collision.groundHeight(loc.x, loc.z);
    
    // We only spawn lotus if it's near water or just to decorate
    // For this stylized approach, we'll place them on the ground
    for (let i = 0; i < 5; i++) {
      const px = loc.x + (Math.random() - 0.5) * 3;
      const pz = loc.z + (Math.random() - 0.5) * 3;
      const py = ctx.collision.groundHeight(px, pz);
      
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(px, py + 0.05, pz);
      pad.scale.setScalar(0.5 + Math.random() * 0.8);
      
      if (Math.random() > 0.5) {
        const flower = new THREE.Mesh(flowerGeo, flowerMat);
        flower.position.set(0, 0.15, 0);
        pad.add(flower);
      }
      
      group.add(pad);
    }
  });

  ctx.scene.add(group);
}
