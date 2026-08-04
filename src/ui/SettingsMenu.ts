import { el } from './Menu';
import type { GameContext } from '../core/Context';
import { i18n, type Language } from '../core/Localization';

export class SettingsMenu {
  readonly root: HTMLElement;
  private gameCtx: GameContext;
  private isOpen = false;

  constructor(gameCtx: GameContext) {
    this.gameCtx = gameCtx;
    i18n.setEventBus(gameCtx.events);
    
    this.root = el('div', 'pt-settings');
    this.root.style.display = 'none';
    
    const title = el('h2', 'pt-settings__title pt-kbach-header', i18n.t('settings.title'));
    
    const content = el('div', 'pt-settings__content pt-kbach-border');

    // Language Control
    const langRow = el('div', 'pt-settings__row');
    const langLabel = el('label', 'pt-settings__label', i18n.t('settings.lang'));
    const langSelect = document.createElement('select');
    langSelect.className = 'pt-settings__select';
    [
      { code: 'kh', name: '🇰🇭 ភាសាខ្មែរ (Khmer)' },
      { code: 'en', name: '🇬🇧 English' }
    ].forEach(opt => {
      const option = document.createElement('option');
      option.value = opt.code;
      option.textContent = opt.name;
      if (opt.code === i18n.lang) option.selected = true;
      langSelect.appendChild(option);
    });
    langSelect.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value as Language;
      i18n.setLanguage(val);
    });
    langRow.appendChild(langLabel);
    langRow.appendChild(langSelect);
    
    // Volume Control
    const volumeRow = el('div', 'pt-settings__row');
    const volumeLabel = el('label', 'pt-settings__label', i18n.t('settings.volume'));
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
    const sensLabel = el('label', 'pt-settings__label', i18n.t('settings.sensitivity'));
    const sensInput = document.createElement('input');
    sensInput.type = 'range';
    sensInput.min = '0.1';
    sensInput.max = '2.0';
    sensInput.step = '0.1';
    sensInput.value = '1.0';
    sensInput.className = 'pt-settings__slider';
    sensInput.addEventListener('input', () => {
      // Future hook for mouse sensitivity
    });
    sensRow.appendChild(sensLabel);
    sensRow.appendChild(sensInput);

    // Quality Control
    const qualityRow = el('div', 'pt-settings__row');
    const qualityLabel = el('label', 'pt-settings__label', i18n.t('settings.quality'));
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
    
    content.appendChild(langRow);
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
    const closeBtn = el('button', 'pt-btn pt-btn--primary', i18n.t('settings.close'));
    closeBtn.addEventListener('click', () => {
      this.toggle();
    });
    
    const specsBtn = el('button', 'pt-btn pt-btn--gold', i18n.t('menu.specs'));
    specsBtn.addEventListener('click', () => {
      const modal = (globalThis as any).__SPECS_MODAL__;
      if (modal) modal.show();
    });
    actions.appendChild(specsBtn);
    actions.appendChild(exitBtn);
    actions.appendChild(closeBtn);

    // Dynamic localization listener
    this.gameCtx.events.on('language:changed', () => {
      title.textContent = i18n.t('settings.title');
      langLabel.textContent = i18n.t('settings.lang');
      volumeLabel.textContent = i18n.t('settings.volume');
      sensLabel.textContent = i18n.t('settings.sensitivity');
      qualityLabel.textContent = i18n.t('settings.quality');
      specsBtn.textContent = i18n.t('menu.specs');
      closeBtn.textContent = i18n.t('settings.close');
    });
    
    this.root.appendChild(title);
    this.root.appendChild(content);
    this.root.appendChild(actions);
  }

  toggle(): void {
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

  get isVisible(): boolean {
    return this.isOpen;
  }
}
