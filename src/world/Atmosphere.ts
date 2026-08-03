import * as THREE from 'three';
import type { GameContext } from '../core/Context';
import { createSkyMaterial, createSkyUniforms, SKY_PALETTE } from '../fx/SkyShader';
import { buildCloudLayer } from '../fx/Clouds';

/**
 * Atmosphere — sky, clouds, light rig, environment map and fog.
 *
 * This module owns every light in the game (ART_DIRECTION §4). The rig is
 * deliberately tiny: one shadow-casting key, one hemisphere fill, one bounce
 * fake. Everything else that makes surfaces look expensive comes from the
 * PMREM environment generated out of this same sky shader, so the ambient
 * specular and the visible sky can never disagree.
 *
 * The single most important number here is the shadow ortho frustum. It is
 * computed by projecting the playable-area AABB into light space rather than
 * guessed, because a frustum twice as large as it needs to be throws away 75%
 * of the shadow map and is the usual reason procedural scenes have mushy,
 * crawling shadow edges.
 */

/** Golden hour sun, ~17:30. Low elevation for long shadows. */
const SUN_ELEVATION = THREE.MathUtils.degToRad(8);
/** Measured from due south (+Z) rotating toward west (-X). */
const SUN_AZIMUTH = THREE.MathUtils.degToRad(-65);

/** The area the key light must resolve shadows for. */
const PLAY_AREA = {
  cx: 0,
  cz: -1,
  // The art bible's 44 x 52 m playable footprint, plus canopy headroom.
  hx: 22,
  hz: 26,
  minY: -1.0,
  maxY: 11.5,
};

/** Distance from the play-area centre to the virtual sun. */
const SUN_DISTANCE = 95;

/** Radius of the sky dome. Comfortably inside the camera far plane (600). */
const SKY_RADIUS = 460;

/**
 * Master brightness for the sky, in linear working space.
 *
 * Tuned by measuring the graded frame, not by taste: PostFX's ACES curve
 * compresses hard (linear 1.0 lands near 0.62), so the palette swatches have to
 * be pushed above 1.0 to come back out as themselves. At this value the zenith
 * and horizon land on `#3f7fd6` / `#bfe0f2` after the full chain, and only the
 * sun disc and the brightest cloud crowns cross the 1.02 bloom threshold.
 */
const SKY_INTENSITY = 1.55;

export function buildAtmosphere(ctx: GameContext): void {
  const { scene, stage, engine, env } = ctx;

  /* ---------------------------------------------------------------- */
  /* Sun geometry                                                      */
  /* ---------------------------------------------------------------- */

  const cosEl = Math.cos(SUN_ELEVATION);
  // Direction pointing *at* the sun from the world origin.
  const toSun = new THREE.Vector3(
    Math.sin(SUN_AZIMUTH) * cosEl,
    Math.sin(SUN_ELEVATION),
    Math.cos(SUN_AZIMUTH) * cosEl,
  ).normalize();

  const sunColor = new THREE.Color(SKY_PALETTE.sun);
  const skyColor = new THREE.Color(SKY_PALETTE.zenith);
  const horizonColor = new THREE.Color(SKY_PALETTE.horizon);
  const hazeColor = new THREE.Color(SKY_PALETTE.haze);
  const groundColor = new THREE.Color(0x8a7f5a);

  // Initialize time of day. We'll update this in the tick loop.
  env.timeOfDay = 6.0; // Start at 6:00 AM
  env.sunDirection.copy(toSun).multiplyScalar(-1);
  env.sunColor.copy(sunColor);
  env.skyColor.copy(skyColor);
  env.groundColor.copy(groundColor);

  // We need to keep references to uniforms and materials to update them
  const skyUniforms = createSkyUniforms(SKY_PALETTE);
  skyUniforms.uIntensity.value = SKY_INTENSITY;

  const skyMat = createSkyMaterial(skyUniforms);
  // Icosahedron rather than a UV sphere: no pole pinch, no seam, and an even
  // triangle distribution means the interpolated view ray is uniformly
  // accurate all the way round.
  const skyGeo = new THREE.IcosahedronGeometry(SKY_RADIUS, 4);
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.name = 'SkyDome';
  skyDome.frustumCulled = false;
  skyDome.renderOrder = -1000;
  skyDome.castShadow = false;
  skyDome.receiveShadow = false;
  scene.add(skyDome);

  /* ---------------------------------------------------------------- */
  /* Clouds                                                            */
  /* ---------------------------------------------------------------- */

  const clouds = buildCloudLayer({
    seed: ctx.seed,
    count: 27,
    // Clouds dissolve into the same colour the dome shows at the horizon, so
    // the two layers share one horizon line.
    hazeColor: hazeColor.clone().multiplyScalar(SKY_INTENSITY * 0.95),
    exposure: SKY_INTENSITY * 1.06,
  });
  scene.add(clouds.group);

  /* ---------------------------------------------------------------- */
  /* Light rig                                                         */
  /* ---------------------------------------------------------------- */

  const centre = new THREE.Vector3(PLAY_AREA.cx, (PLAY_AREA.minY + PLAY_AREA.maxY) * 0.5, PLAY_AREA.cz);

  const key = new THREE.DirectionalLight(sunColor.getHex(), 3.2);
  key.name = 'SunKey';
  key.position.copy(centre).addScaledVector(toSun, SUN_DISTANCE);
  key.target.position.copy(centre);
  key.castShadow = true;
  scene.add(key);
  scene.add(key.target);

  const shadowSize = engine.quality.shadowMapSize;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  fitShadowFrustum(key, centre);

  // VSM stores depth moments, so it does not suffer classic slope-scale acne;
  // what it does suffer is light bleeding through thin geometry. A near-zero
  // bias plus a small normalBias kills the residual self-shadowing on the
  // low-angle-lit roofs without lifting contact shadows off their objects.
  key.shadow.bias = -0.00012;
  key.shadow.normalBias = 0.022;
  key.shadow.radius = 2.0;
  key.shadow.blurSamples = 12;
  key.shadow.intensity = 1.0;

  // Sky fill. This is the core of the Animal Crossing read: shadows go blue
  // above and green below rather than grey.
  const fill = new THREE.HemisphereLight(0xffbfa0, 0x5a4a3a, 0.9);
  fill.name = 'SkyFill';
  fill.position.set(0, 30, 0);
  scene.add(fill);

  // Ground bounce. Opposite the sun in azimuth and below the horizon so it
  // only reaches undersides — eaves, canopy interiors, the lip of the porch.
  const bounceDir = new THREE.Vector3(-toSun.x, -0.52, -toSun.z).normalize();
  const bounce = new THREE.DirectionalLight(0xffa060, 0.35);
  bounce.name = 'GroundBounce';
  bounce.position.copy(centre).addScaledVector(bounceDir, 60);
  bounce.target.position.copy(centre);
  bounce.castShadow = false;
  scene.add(bounce);
  scene.add(bounce.target);

  /* ---------------------------------------------------------------- */
  /* Environment map                                                   */
  /* ---------------------------------------------------------------- */

  buildEnvironment(ctx, skyUniforms);
  stage.environmentIntensity = 0.75;

  /* ---------------------------------------------------------------- */
  /* Fog                                                               */
  /* ---------------------------------------------------------------- */

  // Exponential-squared so the near and mid ground stay completely clear and
  // only the far treeline and the sea pick up the blue. Tuned against the
  // dome's own horizon radiance so distant geometry dissolves into the sky
  // instead of silhouetting against it.
  const fogColor = horizonColor.clone().lerp(hazeColor, 0.18).multiplyScalar(SKY_INTENSITY * 0.84);
  const fog = new THREE.FogExp2(0xffffff, 0.0031);
  fog.color.copy(fogColor);
  stage.fog = fog;

  /* ---------------------------------------------------------------- */
  /* Per-frame                                                         */
  /* ---------------------------------------------------------------- */

  const camPos = new THREE.Vector3();
  ctx.tick((dt, elapsed) => {
    // Dynamic Time of Day: 1 real second = 5 game minutes
    // 12 real seconds = 1 game hour. 288 real seconds (4.8 minutes) = 24 game hours.
    env.timeOfDay = (6.0 + elapsed * (5 / 60)) % 24.0;

    // Calculate sun position based on time of day
    // Sunrise at 6:00, Sunset at 18:00
    // Azimuth rotates continuously. Elevation goes up and down.
    const timeRatio = env.timeOfDay / 24.0;
    const hourAngle = (timeRatio * Math.PI * 2) - Math.PI; // -PI at midnight, 0 at noon
    const currentElevation = Math.cos(hourAngle) * Math.PI / 2.5; // Max elevation ~72 deg
    const currentAzimuth = -hourAngle;

    const cEl = Math.cos(currentElevation);
    toSun.set(
      Math.sin(currentAzimuth) * cEl,
      Math.sin(currentElevation),
      Math.cos(currentAzimuth) * cEl
    ).normalize();
    
    env.sunDirection.copy(toSun).multiplyScalar(-1);
    skyUniforms.uSunDir.value.copy(toSun);

    // Update light position
    key.position.copy(centre).addScaledVector(toSun, SUN_DISTANCE);
    
    // Moon logic (when sun is below horizon)
    if (currentElevation < 0) {
      key.intensity = 0.3;
      key.color.setHex(0x5a7ca8); // Moonlight
      skyUniforms.uSunColor.value.setHex(0x5a7ca8);
      fill.color.setHex(0x1a2536);
      fill.groundColor.setHex(0x0a1018);
      bounce.intensity = 0.05;
      skyUniforms.uIntensity.value = SKY_INTENSITY * 0.15;
    } else {
      // Daytime / Golden Hour blending
      const sunsetFactor = Math.max(0, 1.0 - (currentElevation / (Math.PI / 8)));
      key.intensity = 3.2 * Math.max(0.1, currentElevation);
      
      const currentSunColor = new THREE.Color(SKY_PALETTE.sun).lerp(new THREE.Color(0xffa057), sunsetFactor);
      key.color.copy(currentSunColor);
      skyUniforms.uSunColor.value.copy(currentSunColor);
      
      fill.color.setHex(0xffbfa0).lerp(new THREE.Color(0x8ec5f0), 1.0 - sunsetFactor);
      fill.groundColor.setHex(0x5a4a3a).lerp(new THREE.Color(0x6b8f4e), 1.0 - sunsetFactor);
      bounce.intensity = 0.35 * Math.max(0.1, currentElevation);
      skyUniforms.uIntensity.value = SKY_INTENSITY;
    }

    // Weather overrides
    if (env.weather === 'rain' || env.weather === 'storm') {
      const stormAmount = env.rainIntensity; // 0..1
      const overcast = new THREE.Color(0x556677);
      
      key.intensity = THREE.MathUtils.lerp(key.intensity, 0.2, stormAmount);
      key.color.lerp(overcast, stormAmount);
      skyUniforms.uSunColor.value.lerp(overcast, stormAmount);
      
      fill.color.lerp(overcast, stormAmount);
      fill.groundColor.lerp(new THREE.Color(0x223333), stormAmount);
      bounce.intensity = THREE.MathUtils.lerp(bounce.intensity, 0.05, stormAmount);
      skyUniforms.uIntensity.value = THREE.MathUtils.lerp(skyUniforms.uIntensity.value, SKY_INTENSITY * 0.4, stormAmount);
      
      // Thunder
      if (env.weather === 'storm' && Math.random() < 0.015 * stormAmount) {
        key.intensity = 15.0; // Flash
        fill.color.setHex(0xddeeff);
        skyUniforms.uSunColor.value.setHex(0xffffff);
      }
    }

    // The dome rides with the camera
    ctx.camera.getWorldPosition(camPos);
    skyDome.position.copy(camPos);

    clouds.update(env.windTime.value);
  });
}

/* ------------------------------------------------------------------ */
/* Shadow frustum fitting                                              */
/* ------------------------------------------------------------------ */

const _corner = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

/**
 * Projects the playable-area box into the key light's view space and sizes the
 * ortho frustum to exactly contain it (plus a small margin for objects that
 * lean over the boundary). At 4096² over the ~55 m footprint this yields a
 * shadow texel of roughly 1.4 cm — fine enough to resolve a fence post's
 * shadow, which a naïve ±100 frustum never manages.
 */
function fitShadowFrustum(light: THREE.DirectionalLight, centre: THREE.Vector3): void {
  const view = new THREE.Matrix4()
    .lookAt(light.position, centre, _up)
    .setPosition(light.position)
    .invert();

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < 8; i++) {
    _corner.set(
      PLAY_AREA.cx + (i & 1 ? PLAY_AREA.hx : -PLAY_AREA.hx),
      i & 2 ? PLAY_AREA.maxY : PLAY_AREA.minY,
      PLAY_AREA.cz + (i & 4 ? PLAY_AREA.hz : -PLAY_AREA.hz),
    );
    _corner.applyMatrix4(view);
    minX = Math.min(minX, _corner.x);
    maxX = Math.max(maxX, _corner.x);
    minY = Math.min(minY, _corner.y);
    maxY = Math.max(maxY, _corner.y);
    minZ = Math.min(minZ, _corner.z);
    maxZ = Math.max(maxZ, _corner.z);
  }

  const margin = 1.5;
  const cam = light.shadow.camera;
  cam.left = minX - margin;
  cam.right = maxX + margin;
  cam.bottom = minY - margin;
  cam.top = maxY + margin;
  // Light space looks down -Z, so the near plane is the largest (least
  // negative) Z. Pull the near plane back so tall trees just outside the box
  // still cast into it.
  cam.near = Math.max(0.5, -maxZ - 14);
  cam.far = -minZ + margin;
  cam.updateProjectionMatrix();
}

/* ------------------------------------------------------------------ */
/* PMREM environment                                                   */
/* ------------------------------------------------------------------ */

/**
 * Renders the sky shader into a cube and pre-filters it into a PMREM. Without
 * this every MeshStandardMaterial in the town falls back to a flat ambient
 * term and metal reads as grey plastic (ART_DIRECTION §5).
 */
function buildEnvironment(ctx: GameContext, skyUniforms: ReturnType<typeof createSkyUniforms>): void {
  const renderer = ctx.engine.renderer;

  const envScene = new THREE.Scene();
  const envMat = createSkyMaterial(skyUniforms);
  // Inside a tiny sphere at the origin the interpolated view ray is exactly
  // the vertex direction, so the cube camera sees the identical sky.
  const envMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(12, 4), envMat);
  envMesh.frustumCulled = false;
  envScene.add(envMesh);

  const pmrem = new THREE.PMREMGenerator(renderer);
  // A touch of blur folds the small sun disc into a broad, soft specular
  // highlight rather than a pinprick that aliases on curved surfaces.
  const target = pmrem.fromScene(envScene, 0.035, 0.5, 60);
  ctx.stage.environment = target.texture;

  pmrem.dispose();
  envMesh.geometry.dispose();
  envMat.dispose();
}
