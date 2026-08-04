import { el } from './Menu';
import type { GameContext } from '../core/Context';

export class SettingsMenu {
  readonly root: HTMLElement;
  private gameCtx: GameContext;
  private isOpen = false;

  constructor(gameCtx: GameContext) {
    this.gameCtx = gameCtx;
    
    this.root = el('div', 'pt-settings');
    this.root.style.display = 'none';
    
    const title = el('h2', 'pt-settings__title pt-kbach-header', 'ការកំណត់ហ្គេម (Game Settings)');
    
    const content = el('div', 'pt-settings__content pt-kbach-border');
    
    // Volume Control
    const volumeRow = el('div', 'pt-settings__row');
    const volumeLabel = el('label', 'pt-settings__label', 'Master Volume');
    const volumeInput = document.createElement('input');
    volumeInput.type = 'range';
    volumeInput.min = '0';
    volumeInput.max = '1';
    volumeInput.step = '0.1';
    volumeInput.value = '1';
    volumeInput.className = 'pt-settings__slider';
    volumeInput.addEventListener('input', (e) => {
      const vol = parseFloat((e.target as HTMLInputElement).value);
      this.gameCtx.events.emit('audio:volume', { volume: vol });
    });
    volumeRow.appendChild(volumeLabel);
    volumeRow.appendChild(volumeInput);
    
    // Sensitivity Control
    const sensRow = el('div', 'pt-settings__row');
    const sensLabel = el('label', 'pt-settings__label', 'Mouse Sensitivity');
    const sensInput = document.createElement('input');
    sensInput.type = 'range';
    sensInput.min = '0.1';
    sensInput.max = '2.0';
    sensInput.step = '0.1';
    sensInput.value = '1.0';
    sensInput.className = 'pt-settings__slider';
    sensInput.addEventListener('input', (e) => {
      // Future hook for mouse sensitivity
    });
    sensRow.appendChild(sensLabel);
    sensRow.appendChild(sensInput);

    // Quality Control
    const qualityRow = el('div', 'pt-settings__row');
    const qualityLabel = el('label', 'pt-settings__label', 'Graphics Quality');
    const qualitySelect = document.createElement('select');
    qualitySelect.className = 'pt-settings__select';
    ['Low', 'Medium', 'High', 'Ultra'].forEach(opt => {
      const option = document.createElement('option');
      option.value = opt.toLowerCase();
      option.textContent = opt;
      if (opt.toLowerCase() === this.gameCtx.engine.quality.name) option.selected = true;
      qualitySelect.appendChild(option);
    });
    qualitySelect.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value as any;
      this.gameCtx.engine.setQuality(val);
    });
    qualityRow.appendChild(qualityLabel);
    qualityRow.appendChild(qualitySelect);
    
    content.appendChild(volumeRow);
    content.appendChild(sensRow);
    content.appendChild(qualityRow);
    
    const actions = el('div', 'pt-settings__actions');

    // Exit Button
    const exitBtn = el('button', 'pt-btn pt-btn--danger', 'Exit Game');
    exitBtn.addEventListener('click', () => {
      window.location.reload();
    });
    
    // Close Button
    const closeBtn = el('button', 'pt-btn pt-btn--primary', 'Resume');
    closeBtn.addEventListener('click', () => {
      this.toggle();
    });
    
    const specsBtn = el('button', 'pt-btn pt-btn--gold', '🖥️ System Specs');
    specsBtn.addEventListener('click', () => {
      const modal = (globalThis as any).__SPECS_MODAL__;
      if (modal) modal.show();
    });
    actions.appendChild(specsBtn);
    actions.appendChild(exitBtn);
    actions.appendChild(closeBtn);
    
    this.root.appendChild(title);
    this.root.appendChild(content);
    this.root.appendChild(actions);
  }

  toggle() {
    this.isOpen = !this.isOpen;
    this.root.style.display = this.isOpen ? 'flex' : 'none';
    
    if (this.isOpen) {
      document.exitPointerLock();
      this.gameCtx.engine.input.suspended = true;
    } else {
      this.gameCtx.engine.renderer.domElement.requestPointerLock();
      this.gameCtx.engine.input.suspended = false;
    }
  }

  get isVisible() {
    return this.isOpen;
  }
}
