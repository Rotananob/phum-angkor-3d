import * as THREE from 'three';
import { PostFX } from './PostFX';
import { Input } from './Input';

/**
 * Engine — owns the renderer, the frame loop, and the render-quality budget.
 *
 * Systems register themselves via `add()` and receive `update(dt, elapsed)`
 * every frame in insertion order. Everything else in the game is a system.
 */

export interface System {
  readonly name: string;
  update?(dt: number, elapsed: number): void;
  dispose?(): void;
}

export const isMobileDevice = (): boolean =>
  ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window.innerWidth <= 1024;

export interface QualityTier {
  name: 'low' | 'medium' | 'high' | 'ultra';
  pixelRatioCap: number;
  shadowMapSize: number;
  ssao: boolean;
  bloom: boolean;
  dof: boolean;
  msaaSamples: number;
  cullDistanceMultiplier: number;
}

export const QUALITY: Record<QualityTier['name'], QualityTier> = {
  low: { name: 'low', pixelRatioCap: 0.85, shadowMapSize: 1024, ssao: false, bloom: true, dof: false, msaaSamples: 0, cullDistanceMultiplier: 0.65 },
  medium: { name: 'medium', pixelRatioCap: 1.0, shadowMapSize: 2048, ssao: true, bloom: true, dof: false, msaaSamples: 2, cullDistanceMultiplier: 0.85 },
  high: { name: 'high', pixelRatioCap: 1.4, shadowMapSize: 4096, ssao: true, bloom: true, dof: true, msaaSamples: 4, cullDistanceMultiplier: 1.0 },
  ultra: { name: 'ultra', pixelRatioCap: 2.0, shadowMapSize: 4096, ssao: true, bloom: true, dof: true, msaaSamples: 4, cullDistanceMultiplier: 1.25 },
};


export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly clock = new THREE.Clock();
  readonly input: Input;
  readonly systems: System[] = [];

  postfx!: PostFX;
  quality: QualityTier = isMobileDevice() ? QUALITY.medium : QUALITY.high;

  /** Set true once the world is built; gates the frame loop. */
  running = false;

  /** True when the browser tab is hidden; pauses the render loop. */
  private hidden = false;

  private container: HTMLElement;
  private accum = 0;
  private frames = 0;
  private fpsWindow = 0;
  private measuredFps = 60;
  /** Consecutive frames below 52 FPS before we lower resolution. */
  private lowFpsStreak = 0;
  /** Consecutive frames above 58 FPS before we raise resolution. */
  private highFpsStreak = 0;

  constructor(container: HTMLElement) {
    this.container = container;

    this.renderer = new THREE.WebGLRenderer({
      antialias: false, // handled by the composer's multisampled target + SMAA
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.quality.pixelRatioCap));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    // Tone mapping deliberately stays OFF here. The composer runs in HDR so
    // bloom sees true over-range values; PostFX's grade pass owns the single
    // ACES conversion at the end of the chain. Tone mapping in both places
    // would crush the highlights twice.
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.VSMShadowMap;

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.06, 600);
    this.camera.position.set(0, 1.65, 0);
    this.scene.add(this.camera);

    this.input = new Input(this.renderer.domElement);

    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onOrientationChange);

    // Page Visibility API — auto-pause render loop when tab is hidden.
    // This saves GPU/CPU and prevents audio from playing in background.
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  initPost(): void {
    this.postfx = new PostFX(this);
  }

  add<T extends System>(system: T): T {
    this.systems.push(system);
    return system;
  }

  get<T extends System>(name: string): T | undefined {
    return this.systems.find((s) => s.name === name) as T | undefined;
  }

  setQuality(tier: QualityTier['name']): void {
    this.quality = QUALITY[tier];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.quality.pixelRatioCap));
    this.postfx?.applyQuality(this.quality);
    this.onResize();
  }

  /** Rolling FPS used by the adaptive-resolution governor. */
  get fps(): number {
    return this.measuredFps;
  }

  start(): void {
    this.running = true;
    this.clock.start();
    this.renderer.setAnimationLoop(this.frame);
  }

  private frame = (): void => {
    // Pause rendering when tab is hidden — saves battery and GPU on mobile.
    if (!this.running || this.hidden) return;
    // Clamp dt so a background tab or a GC pause cannot teleport the player
    // through a collider on the frame it resumes.
    const raw = this.clock.getDelta();
    const dt = Math.min(raw, 1 / 20);
    const elapsed = this.clock.elapsedTime;

    this.fpsWindow += raw;
    this.frames++;
    if (this.fpsWindow >= 0.5) {
      this.measuredFps = this.frames / this.fpsWindow;
      this.frames = 0;
      this.fpsWindow = 0;
      this.governResolution();
    }

    for (const s of this.systems) s.update?.(dt, elapsed);

    this.input.endFrame();
    this.postfx.render(dt);
  };

  /**
   * Adaptive resolution governor (60-FPS Hardening).
   *
   * Uses streak counters rather than single-sample thresholds so a single
   * GC spike does not permanently degrade quality.
   *
   *  - Below 52 FPS for 3+ consecutive measurements → lower pixel ratio by 0.1
   *  - Above 58 FPS for 5+ consecutive measurements → raise pixel ratio by 0.05
   *
   * Floor: 0.65 (still legible on mobile, avoids WebGL texture upload cost).
   * Ceiling: quality.pixelRatioCap (user-chosen via Settings).
   */
  private governResolution(): void {
    const cap = this.quality.pixelRatioCap;
    const current = this.renderer.getPixelRatio();
    const target = Math.min(window.devicePixelRatio, cap);

    if (this.measuredFps < 52) {
      this.lowFpsStreak++;
      this.highFpsStreak = 0;
      if (this.lowFpsStreak >= 3 && current > 0.65) {
        this.renderer.setPixelRatio(Math.max(0.65, current - 0.1));
        this.postfx?.setSize(window.innerWidth, window.innerHeight);
        this.lowFpsStreak = 0;
      }
    } else if (this.measuredFps > 58) {
      this.highFpsStreak++;
      this.lowFpsStreak = 0;
      if (this.highFpsStreak >= 5 && current < target) {
        this.renderer.setPixelRatio(Math.min(target, current + 0.05));
        this.postfx?.setSize(window.innerWidth, window.innerHeight);
        this.highFpsStreak = 0;
      }
    } else {
      // In the sweet spot — reset both streaks.
      this.lowFpsStreak = 0;
      this.highFpsStreak = 0;
    }
  }

  /** Pause / resume on Page Visibility change. */
  private onVisibility = (): void => {
    this.hidden = document.visibilityState === 'hidden';
    if (!this.hidden && this.running) {
      // Drain the accumulated dt so the clock doesn't produce a huge spike
      // on the first frame back from a hidden state.
      this.clock.getDelta();
    }
  };

  private onOrientationChange = (): void => {
    this.onResize();
    setTimeout(this.onResize, 150);
    setTimeout(this.onResize, 400);
  };

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.postfx?.setSize(w, h);
  };

  dispose(): void {
    this.running = false;
    this.renderer.setAnimationLoop(null);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onOrientationChange);
    document.removeEventListener('visibilitychange', this.onVisibility);
    for (const s of this.systems) s.dispose?.();
    this.renderer.dispose();
    this.container.innerHTML = '';
  }
}
