import { el } from './Menu';
import type { GameContext } from '../core/Context';

/**
 * FPS & Anti-Lag Quality Monitor (ឧបករណ៍តាមដានល្បឿន FPS និង Anti-Lag)
 *
 * Displays real-time frame rate, current graphics quality tier, and dynamic
 * resolution scaling status in the top-right corner.
 */
export class FpsCounter {
  readonly root: HTMLElement;
  private fpsText: HTMLElement;
  private tierText: HTMLElement;
  private statusText: HTMLElement;
  private timer = 0;

  constructor(private ctx: GameContext) {
    this.root = el('div', 'pt-fps-counter');

    this.fpsText = el('span', 'pt-fps-counter__fps', '60 FPS');
    this.tierText = el('span', 'pt-fps-counter__tier', 'TIER: HIGH');
    this.statusText = el('span', 'pt-fps-counter__status', '🟢 Anti-Lag: OK');

    this.root.appendChild(this.fpsText);
    this.root.appendChild(this.tierText);
    this.root.appendChild(this.statusText);

    ctx.tick((dt) => {
      this.timer += dt;
      if (this.timer >= 0.5) {
        this.timer = 0;
        this.updateStats();
      }
    });
  }

  private updateStats(): void {
    const fps = Math.round(this.ctx.engine.fps);
    const quality = this.ctx.engine.quality;
    const currentRatio = this.ctx.engine.renderer.getPixelRatio().toFixed(2);

    this.fpsText.textContent = `${fps} FPS`;
    this.tierText.textContent = `TIER: ${quality.name.toUpperCase()} (${currentRatio}x)`;

    if (fps >= 56) {
      this.fpsText.style.color = '#7df589';
      this.statusText.textContent = '🟢 Anti-Lag: ស្ថិរភាព (Stable)';
    } else if (fps >= 45) {
      this.fpsText.style.color = '#ffdc5e';
      this.statusText.textContent = '🟡 Anti-Lag: កែសម្រួល (Scaling)';
    } else {
      this.fpsText.style.color = '#ff6b6b';
      this.statusText.textContent = '🔴 Anti-Lag: បង្កើនល្បឿន (Boost)';
    }
  }

  dispose(): void {
    this.root.remove();
  }
}
