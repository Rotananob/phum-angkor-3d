import * as THREE from 'three';
import type { GameContext } from '../core/Context';

/**
 * Enhanced Weather System: Rain, Thunder & Low-lying Night Mist
 * 
 * Creates an atmospheric horror environment by combining:
 * 1. 2500 dynamic rain particles with wind shear.
 * 2. 120 low-lying ground mist planes that swirl over the grass at night.
 * 3. Dynamic lightning flashes and thunder triggers during night storms.
 * 4. Automatic fog density scaling based on rain intensity.
 */
export function buildRain(ctx: GameContext): void {
  const { scene, env, stage } = ctx;

  // ==========================================
  // 1. RAIN PARTICLES
  // ==========================================
  const particleCount = 2500;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const velocities = new Float32Array(particleCount * 3);

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3 + 0] = Math.random() * 100 - 50; // x
    positions[i * 3 + 1] = Math.random() * 40;       // y
    positions[i * 3 + 2] = Math.random() * 100 - 50; // z

    velocities[i * 3 + 0] = (Math.random() - 0.5) * 2;  // wind x
    velocities[i * 3 + 1] = -(Math.random() * 18 + 16); // gravity y
    velocities[i * 3 + 2] = (Math.random() - 0.5) * 2;  // wind z
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));

  const rainMat = new THREE.PointsMaterial({
    color: 0x8ec5f0,
    size: 0.18,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const rainPoints = new THREE.Points(geometry, rainMat);
  rainPoints.name = 'RainSystem';
  rainPoints.frustumCulled = false;
  scene.add(rainPoints);

  // ==========================================
  // 2. LOW-LYING GROUND MIST (SPOOKY FOG)
  // ==========================================
  const MIST_COUNT = 120;
  const mistGeo = new THREE.PlaneGeometry(6, 6);
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xb5d2eb,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
  });

  const mistInstanced = new THREE.InstancedMesh(mistGeo, mistMat, MIST_COUNT);
  mistInstanced.name = 'GroundMist';
  mistInstanced.frustumCulled = false;

  const mistData = new Float32Array(MIST_COUNT * 5); // x, z, baseHeight, speed, phase
  const dummy = new THREE.Object3D();

  for (let i = 0; i < MIST_COUNT; i++) {
    const x = Math.random() * 120 - 60;
    const z = Math.random() * 120 - 60;
    const groundY = ctx.collision.groundHeight(x, z);
    const baseHeight = groundY + 0.6 + Math.random() * 0.8;

    mistData[i * 5 + 0] = x;
    mistData[i * 5 + 1] = z;
    mistData[i * 5 + 2] = baseHeight;
    mistData[i * 5 + 3] = 0.3 + Math.random() * 0.5; // slow swirl speed
    mistData[i * 5 + 4] = Math.random() * Math.PI * 2; // phase

    dummy.position.set(x, baseHeight, z);
    dummy.rotation.x = -Math.PI / 2; // flat horizontal mist
    dummy.rotation.z = Math.random() * Math.PI * 2;
    dummy.scale.set(1 + Math.random(), 1 + Math.random(), 1);
    dummy.updateMatrix();
    mistInstanced.setMatrixAt(i, dummy.matrix);
  }

  scene.add(mistInstanced);

  // ==========================================
  // 3. WEATHER CONTROLLER & LIGHTNING
  // ==========================================
  let lightningFlashTimer = 0;
  let flashAlpha = 0;
  let defaultFogDensity = 0.0031;

  ctx.tick((dt, elapsed) => {
    const time = env.timeOfDay;
    const isNight = time >= 19 || time <= 5;
    const isLateNight = time >= 21 || time <= 4;

    // Determine weather: late night has storm/rain, day is clear
    if (isLateNight) {
      // Rotate storm & rain during the spooky late night
      const cycle = Math.floor(elapsed / 45) % 2;
      if (cycle === 0) {
        env.weather = 'storm';
        env.rainIntensity = Math.min(1.0, env.rainIntensity + dt * 0.15);
      } else {
        env.weather = 'rain';
        env.rainIntensity = Math.min(0.7, env.rainIntensity + dt * 0.15);
      }
    } else if (isNight) {
      env.weather = 'rain';
      env.rainIntensity = Math.min(0.4, env.rainIntensity + dt * 0.1);
    } else {
      env.weather = 'clear';
      env.rainIntensity = Math.max(0, env.rainIntensity - dt * 0.2);
    }

    // ------------------------------------------
    // Lightning Flashes (during storms)
    // ------------------------------------------
    if (env.weather === 'storm' && env.rainIntensity > 0.6) {
      lightningFlashTimer -= dt;
      if (lightningFlashTimer <= 0) {
        // Trigger lightning flash!
        flashAlpha = 1.0;
        lightningFlashTimer = 6 + Math.random() * 10; // next flash in 6-16s
      }
    }

    if (flashAlpha > 0) {
      flashAlpha = Math.max(0, flashAlpha - dt * 4.0); // quick fade
      if (stage.fog && stage.fog instanceof THREE.FogExp2) {
        stage.fog.color.setHex(flashAlpha > 0.3 ? 0xddeeff : 0x1a2838);
      }
    }

    // ------------------------------------------
    // Adjust Rain Opacity & Positions
    // ------------------------------------------
    rainMat.opacity = env.rainIntensity * 0.65;

    if (env.rainIntensity > 0) {
      const posAttr = geometry.attributes.position as THREE.BufferAttribute;
      const velAttr = geometry.attributes.velocity as THREE.BufferAttribute;
      const camPos = ctx.camera.position;

      for (let i = 0; i < particleCount; i++) {
        let x = posAttr.getX(i);
        let y = posAttr.getY(i);
        let z = posAttr.getZ(i);

        let vx = velAttr.getX(i);
        let vy = velAttr.getY(i);
        let vz = velAttr.getZ(i);

        vx = env.windDirection.x * env.windStrength * 25 + (Math.random() - 0.5);
        vz = env.windDirection.y * env.windStrength * 25 + (Math.random() - 0.5);

        x += vx * dt;
        y += vy * dt;
        z += vz * dt;

        if (y < -5) {
          y = camPos.y + Math.random() * 22 + 10;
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

    // ------------------------------------------
    // Adjust Ground Mist Opacity & Swirl
    // ------------------------------------------
    const targetMistOpacity = isNight ? 0.28 + env.rainIntensity * 0.15 : 0.0;
    if (Math.abs(mistMat.opacity - targetMistOpacity) > 0.01) {
      mistMat.opacity += (targetMistOpacity - mistMat.opacity) * dt * 0.5;
    }

    if (mistMat.opacity > 0.02) {
      const camPos = ctx.camera.position;
      for (let i = 0; i < MIST_COUNT; i++) {
        const x0 = mistData[i * 5 + 0];
        const z0 = mistData[i * 5 + 1];
        const baseH = mistData[i * 5 + 2];
        const speed = mistData[i * 5 + 3];
        const phase = mistData[i * 5 + 4];

        const t = elapsed * speed + phase;
        const mx = x0 + Math.sin(t * 0.4) * 3.0;
        const mz = z0 + Math.cos(t * 0.5) * 3.0;

        dummy.position.set(mx, baseH + Math.sin(t) * 0.2, mz);
        dummy.rotation.x = -Math.PI / 2;
        dummy.rotation.z = t * 0.15;
        dummy.updateMatrix();
        mistInstanced.setMatrixAt(i, dummy.matrix);
      }
      mistInstanced.instanceMatrix.needsUpdate = true;
    }

    // ------------------------------------------
    // Dynamic Fog Density with Rain
    // ------------------------------------------
    if (stage.fog && stage.fog instanceof THREE.FogExp2) {
      const targetDensity = defaultFogDensity + env.rainIntensity * 0.006;
      stage.fog.density += (targetDensity - stage.fog.density) * dt * 0.5;
    }
  });
}
