import * as THREE from 'three';
import { EVENTS, type GameContext } from '../core/Context';

export function buildSeimaEvent(ctx: GameContext): void {
  const group = new THREE.Group();
  group.name = 'SeimaEvent';
  
  // The 4 cardinal points of the village
  const cardinalPoints = [
    { x: 0, z: -35 },   // North
    { x: 0, z: 35 },    // South
    { x: -35, z: 0 },   // West
    { x: 35, z: 0 },    // East
  ];

  let plantedCount = 0;
  
  const geoPedestal = new THREE.BoxGeometry(1, 0.2, 1);
  const geoStone = new THREE.OctahedronGeometry(0.3, 1);
  
  const matStoneEmpty = new THREE.MeshLambertMaterial({ color: 0x444444, wireframe: true });
  const matStonePlanted = new THREE.MeshLambertMaterial({ color: 0xffdd44, emissive: 0xffaa00, emissiveIntensity: 1 });

  const stones: THREE.Mesh[] = [];

  for (let i = 0; i < cardinalPoints.length; i++) {
    const loc = cardinalPoints[i];
    const y = ctx.collision.groundHeight(loc.x, loc.z);
    
    const pedestal = new THREE.Mesh(geoPedestal, new THREE.MeshLambertMaterial({ color: 0x555555 }));
    pedestal.position.set(loc.x, y + 0.1, loc.z);
    
    const stone = new THREE.Mesh(geoStone, matStoneEmpty);
    stone.position.set(0, 0.5, 0);
    pedestal.add(stone);
    
    group.add(pedestal);
    stones.push(stone);
    
    let planted = false;
    
    ctx.interaction.register({
      id: `seima-pedestal-${i}`,
      position: new THREE.Vector3(loc.x, y + 0.1, loc.z),
      radius: 3.0,
      label: 'Plant Seima Stone (Boundary Defenses)',
      highlight: pedestal,
      onInteract: () => {
        if (planted) return;
        planted = true;
        
        stone.material = matStonePlanted;
        
        // Add a strong light
        const light = new THREE.PointLight(0xffaa00, 1.5, 10);
        stone.add(light);
        
        plantedCount++;
        ctx.events.emit(EVENTS.SEIMA_PLANTED, { count: plantedCount, total: 4 });
        ctx.events.emit('ui:chime');
        
        if (plantedCount === 4) {
          ctx.events.emit(EVENTS.BARRIER_ACTIVATED);
        } else {
          ctx.events.emit(EVENTS.SAY, { 
            speaker: 'System', 
            lines: [`Boundary Stone planted! ${plantedCount}/4 placed. Dark forces are growing restless...`] 
          });
          
          // Force time to night to increase danger (Spawns ghosts)
          if (ctx.env.timeOfDay > 5.5 && ctx.env.timeOfDay < 18.5) {
             // Rapid transition to night
             ctx.env.timeOfDay = 19;
             ctx.events.emit(EVENTS.SAY, { 
               speaker: 'System', 
               lines: ['The sky turns black! The spirits are attacking!'] 
             });
          }
        }
      }
    });
  }

  // The protective dome
  const domeGeo = new THREE.SphereGeometry(40, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const domeMat = new THREE.MeshBasicMaterial({ 
    color: 0xffffaa, 
    transparent: true, 
    opacity: 0, 
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.position.set(0, 0, 0); // Center of village
  group.add(dome);

  ctx.scene.add(group);

  let barrierActive = false;

  ctx.events.on(EVENTS.BARRIER_ACTIVATED, () => {
    barrierActive = true;
    ctx.events.emit('battle:victory'); // Re-use the victory jingle and liberate sound
    ctx.events.emit(EVENTS.SAY, { 
      speaker: 'System', 
      lines: ['All Boundary Stones are planted!', 'The village is permanently protected from evil spirits!'] 
    });
    // Restore daytime
    ctx.env.timeOfDay = 8;
  });

  // Animation loop
  ctx.tick((dt, elapsed) => {
    // Bob the planted stones
    stones.forEach((s) => {
      if (s.material === matStonePlanted) {
        s.rotation.y += dt * 2;
        s.position.y = 0.5 + Math.sin(elapsed * 4) * 0.1;
      }
    });
    
    if (barrierActive) {
      if (domeMat.opacity < 0.3) {
        domeMat.opacity += dt * 0.2; // Fade in dome
      }
      dome.rotation.y += dt * 0.1;
    }
  });
}
