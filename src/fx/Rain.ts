import * as THREE from 'three';
import type { GameContext } from '../core/Context';

export function buildRain(ctx: GameContext): void {
  const { scene, env } = ctx;

  const particleCount = 2500;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const velocities = new Float32Array(particleCount * 3);

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3 + 0] = Math.random() * 100 - 50; // x
    positions[i * 3 + 1] = Math.random() * 40;       // y
    positions[i * 3 + 2] = Math.random() * 100 - 50; // z

    velocities[i * 3 + 0] = (Math.random() - 0.5) * 2; // wind x
    velocities[i * 3 + 1] = -(Math.random() * 15 + 15); // gravity y
    velocities[i * 3 + 2] = (Math.random() - 0.5) * 2; // wind z
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));

  // A simple glowing dash material for the rain drops
  const material = new THREE.PointsMaterial({
    color: 0x8ec5f0,
    size: 0.15,
    transparent: true,
    opacity: 0.0, // starts invisible
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const rainPoints = new THREE.Points(geometry, material);
  rainPoints.frustumCulled = false;
  scene.add(rainPoints);

  ctx.tick((dt, elapsed) => {
    // Determine weather dynamically
    const cycle = Math.floor(elapsed / 60); // Change weather every 60 seconds
    const weatherPhase = cycle % 3; // 0 = clear, 1 = rain, 2 = storm

    if (weatherPhase === 0) {
      env.weather = 'clear';
      env.rainIntensity = Math.max(0, env.rainIntensity - dt * 0.2); // fade out
      env.windStrength = Math.max(0.42, env.windStrength - dt * 0.1);
    } else if (weatherPhase === 1) {
      env.weather = 'rain';
      env.rainIntensity = Math.min(0.5, env.rainIntensity + dt * 0.1); // moderate rain
      env.windStrength = Math.min(0.7, Math.max(0.6, env.windStrength + dt * 0.1));
    } else {
      env.weather = 'storm';
      env.rainIntensity = Math.min(1.0, env.rainIntensity + dt * 0.1); // heavy rain
      env.windStrength = Math.min(1.0, Math.max(0.9, env.windStrength + dt * 0.1));
    }

    material.opacity = env.rainIntensity * 0.6; // Scale opacity

    if (env.rainIntensity > 0) {
      const posAttr = geometry.attributes.position as THREE.BufferAttribute;
      const velAttr = geometry.attributes.velocity as THREE.BufferAttribute;

      // Make rain move with camera so it's always around the player
      const camPos = ctx.camera.position;

      for (let i = 0; i < particleCount; i++) {
        let x = posAttr.getX(i);
        let y = posAttr.getY(i);
        let z = posAttr.getZ(i);

        let vx = velAttr.getX(i);
        let vy = velAttr.getY(i);
        let vz = velAttr.getZ(i);

        // Apply wind
        vx = env.windDirection.x * env.windStrength * 20 + (Math.random() - 0.5);
        vz = env.windDirection.y * env.windStrength * 20 + (Math.random() - 0.5);

        x += vx * dt;
        y += vy * dt;
        z += vz * dt;

        // Wrap around the player
        if (y < -5) {
          y = camPos.y + Math.random() * 20 + 10;
          x = camPos.x + Math.random() * 100 - 50;
          z = camPos.z + Math.random() * 100 - 50;
        } else if (x > camPos.x + 50) x -= 100;
        else if (x < camPos.x - 50) x += 100;
        else if (z > camPos.z + 50) z -= 100;
        else if (z < camPos.z - 50) z += 100;

        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
    }
  });
}
