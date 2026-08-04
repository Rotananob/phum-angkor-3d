import { el } from './Menu';
import type { GameContext } from '../core/Context';

/**
 * Camera View Mode Switcher HUD Button (ប៊ូតុងប្តូរមុំមើល 1st/3rd Person)
 *
 * Lets desktop and mobile users toggle between:
 * - 1st Person (មុំមើលទី ១ - ភ្នែកតួអង្គ)
 * - 3rd Person (មុំមើលទី ៣ - ពីក្រោយស្មា)
 */
export class CameraSwitcher {
  readonly root: HTMLElement;
  private isThirdPerson = false;

  constructor(private ctx: GameContext) {
    this.root = el('button', 'pt-camera-switcher', '👁️ មុំមើលទី ១ [V]');
    this.root.title = 'ចុចដើម្បីប្តូរមុំមើល (Toggle 1st/3rd Person View)';

    this.root.addEventListener('click', (e) => {
      e.stopPropagation();
      this.ctx.events.emit('camera:toggle');
    });

    ctx.events.on('camera:mode-changed', (payload) => {
      const p = payload as { mode?: string };
      this.isThirdPerson = p?.mode === 'third-person';
      this.updateButtonText();
    });
  }

  private updateButtonText(): void {
    if (this.isThirdPerson) {
      this.root.textContent = '👤 មុំមើលទី ៣ [V]';
      this.root.classList.add('pt-camera-switcher--third');
    } else {
      this.root.textContent = '👁️ មុំមើលទី ១ [V]';
      this.root.classList.remove('pt-camera-switcher--third');
    }
  }

  dispose(): void {
    this.root.remove();
  }
}
