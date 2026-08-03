import * as THREE from 'three';
import { GameContext } from '../core/Context';
import { makeRng } from '../core/Noise';

export function buildFireflies(ctx: GameContext): void {
  const COUNT = 150;
  
  const geo = new THREE.PlaneGeometry(0.1, 0.1);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xccee44, // Yellow-green glow
    transparent: true,
    opacity: 0, // Starts invisible (daytime)
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const fireflies = new THREE.InstancedMesh(geo, mat, COUNT);
  fireflies.name = 'Fireflies';
  
  const dummy = new THREE.Object3D();
  const rng = makeRng(ctx.seed ^ 0xff33);
  
  // Custom data per firefly: x, z, baseHeight, speed, offset
  const data = new Float32Array(COUNT * 5);
  
  for (let i = 0; i < COUNT; i++) {
    // Scatter around the village and ponds
    const x = rng() * 120 - 60;
    const z = rng() * 120 - 60;
    
    // Base height slightly above ground
    const groundY = ctx.collision.groundHeight(x, z);
    const baseHeight = groundY + 0.5 + rng() * 1.5;
    
    data[i * 5 + 0] = x;
    data[i * 5 + 1] = z;
    data[i * 5 + 2] = baseHeight;
    data[i * 5 + 3] = 0.5 + rng() * 1.5; // speed
    data[i * 5 + 4] = rng() * Math.PI * 2; // phase offset
    
    dummy.position.set(x, baseHeight, z);
    // Face the camera roughly by just being flat or we can use billboarding in shader. 
    // For simplicity with InstancedMesh, we'll let it be static or rotate in loop
    dummy.updateMatrix();
    fireflies.setMatrixAt(i, dummy.matrix);
  }

  ctx.scene.add(fireflies);

  let targetOpacity = 0;
  
  ctx.tick((dt, elapsed) => {
    // Night logic
    const time = ctx.env.timeOfDay;
    const isNight = time >= 18.5 || time <= 5.5;
    
    targetOpacity = isNight ? 0.8 : 0.0;
    
    // Smooth fade
    if (Math.abs(mat.opacity - targetOpacity) > 0.01) {
      mat.opacity += (targetOpacity - mat.opacity) * 2 * dt;
    }
    
    if (mat.opacity < 0.05) return; // Skip updating positions if invisible
    
    // Update positions (drifting)
    const camPos = ctx.camera.position;
    
    for (let i = 0; i < COUNT; i++) {
      const x = data[i * 5 + 0];
      const z = data[i * 5 + 1];
      const baseHeight = data[i * 5 + 2];
      const speed = data[i * 5 + 3];
      const offset = data[i * 5 + 4];
      
      const t = elapsed * speed + offset;
      
      // Drift softly
      dummy.position.set(
        x + Math.sin(t * 0.7) * 1.5,
        baseHeight + Math.sin(t * 1.2) * 0.5,
        z + Math.cos(t * 0.8) * 1.5
      );
      
      // Billboard towards camera
      dummy.lookAt(camPos);
      
      dummy.updateMatrix();
      fireflies.setMatrixAt(i, dummy.matrix);
    }
    
    fireflies.instanceMatrix.needsUpdate = true;
  });
}
