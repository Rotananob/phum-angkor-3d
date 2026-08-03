import * as THREE from 'three';
import { EVENTS, type GameContext } from '../core/Context';

export function buildSealedChests(ctx: GameContext): void {
  const group = new THREE.Group();
  group.name = 'SealedChests';
  
  const geo = new THREE.BoxGeometry(0.8, 0.6, 0.5);
  const mat = new THREE.MeshLambertMaterial({ color: 0x5c4033 }); // Dark wood
  
  // Seal glowing line on chest
  const sealGeo = new THREE.PlaneGeometry(0.5, 0.5);
  const sealMat = new THREE.MeshBasicMaterial({ 
    color: 0xff0000, 
    transparent: true, 
    opacity: 0.8,
    side: THREE.DoubleSide
  });

  const locations = [
    { x: -5, z: -10 },
    { x: 18, z: 12 }
  ];

  for (let i = 0; i < locations.length; i++) {
    const loc = locations[i];
    const y = ctx.collision.groundHeight(loc.x, loc.z);
    
    const chest = new THREE.Mesh(geo, mat);
    chest.position.set(loc.x, y + 0.3, loc.z);
    chest.rotation.y = Math.random() * Math.PI;

    const seal = new THREE.Mesh(sealGeo, sealMat);
    seal.position.set(0, 0, 0.26); // slightly in front
    chest.add(seal);
    
    group.add(chest);
    
    let isOpen = false;

    ctx.interaction.register({
      id: `sealed-chest-${i}`,
      position: new THREE.Vector3(loc.x, y + 0.3, loc.z),
      radius: 2.5,
      label: 'Break Seal (Yant Tracing)',
      highlight: chest,
      onInteract: () => {
        if (isOpen) return;
        
        ctx.events.emit(EVENTS.START_YANT_GAME, {
          onComplete: (success: boolean) => {
            if (success) {
              isOpen = true;
              seal.visible = false;
              ctx.events.emit('ui:chime');
              ctx.events.emit(EVENTS.SAY, { speaker: 'System', lines: ['The ancient seal is broken!'] });
              
              // Open lid visually (simple translation)
              chest.position.y += 0.2;
              chest.rotation.z += 0.2;
              
              // Give a random relic if we wanted, or just a generic item
              ctx.events.emit(EVENTS.RELIC_COLLECTED, { 
                id: `chest_loot_${i}`, 
                name: 'Ancient Gold Coin', 
                lore: 'A coin from the Angkorian era, found inside a sealed chest.' 
              });
            } else {
              ctx.events.emit('jumpscare');
              ctx.events.emit(EVENTS.SAY, { speaker: 'System', lines: ['The seal repels you! Try again.'] });
            }
          }
        });
      }
    });
  }

  ctx.scene.add(group);
}
