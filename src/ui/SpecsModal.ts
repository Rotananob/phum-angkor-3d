import { el } from './Menu';
import { i18n } from '../core/Localization';

/**
 * Hardware & Software System Specs Display Modal (តម្រូវការប្រព័ន្ធលេងហ្គេម)
 * 
 * Displays comprehensive minimum and recommended specifications for both
 * Mobile Phones and Laptop/Desktop PCs in bilingual Khmer/English format.
 */
export class SpecsModal {
  readonly root: HTMLElement;
  private card: HTMLElement;
  private titleEl?: HTMLElement;
  private subtitleEl?: HTMLElement;
  private closeBtn?: HTMLElement;
  private isOpen = false;

  constructor() {
    this.root = el('div', 'pt-specs-modal');
    this.root.style.display = 'none';

    this.card = el('div', 'pt-specs-modal__card pt-kbach-border');

    // Header
    const header = el('div', 'pt-specs-modal__header');
    this.titleEl = el('div', 'pt-specs-modal__title pt-kbach-header', 'តម្រូវការប្រព័ន្ធលេងហ្គេម (System Requirements)');
    this.subtitleEl = el('div', 'pt-specs-modal__subtitle', 'លក្ខណៈបច្ចេកទេស Hardware & Software សម្រាប់ដំណើរការហ្គេម Phum Angkor 3D');
    header.appendChild(this.titleEl);
    header.appendChild(this.subtitleEl);
    this.card.appendChild(header);

    // Grid Container for Mobile & PC Specs
    const grid = el('div', 'pt-specs-modal__grid');

    // Mobile Section
    const mobileCol = el('div', 'pt-specs-modal__col');
    mobileCol.innerHTML = `
      <div class="pt-specs-modal__device-title">📱 ទូរស័ព្ទដៃ (Mobile Phone & Tablet)</div>
      <div class="pt-specs-modal__spec-box pt-specs-modal__spec-box--min">
        <div class="pt-specs-modal__spec-badge">អប្បបរមា (Minimum Specs)</div>
        <ul>
          <li><b>OS:</b> Android 10 / iOS 14</li>
          <li><b>RAM:</b> 4 GB</li>
          <li><b>Processor:</b> Snapdragon 720G / Apple A12</li>
          <li><b>Browser:</b> Chrome / Safari (WebGL 2.0 Supported)</li>
        </ul>
      </div>
      <div class="pt-specs-modal__spec-box pt-specs-modal__spec-box--rec">
        <div class="pt-specs-modal__spec-badge pt-specs-modal__spec-badge--gold">ណែនាំ (Recommended - 60 FPS)</div>
        <ul>
          <li><b>OS:</b> Android 13+ / iOS 16+</li>
          <li><b>RAM:</b> 6 GB - 8 GB+</li>
          <li><b>Processor:</b> Snapdragon 8 Gen 1 / Apple A15+</li>
          <li><b>Display:</b> Auto-Landscape Orientation Mode</li>
        </ul>
      </div>
    `;

    // PC / Laptop Section
    const pcCol = el('div', 'pt-specs-modal__col');
    pcCol.innerHTML = `
      <div class="pt-specs-modal__device-title">💻 កុំព្យូទ័រ (PC & Laptop)</div>
      <div class="pt-specs-modal__spec-box pt-specs-modal__spec-box--min">
        <div class="pt-specs-modal__spec-badge">អប្បបរមា (Minimum Specs)</div>
        <ul>
          <li><b>OS:</b> Windows 10/11 / macOS / Linux</li>
          <li><b>RAM:</b> 4 GB</li>
          <li><b>CPU:</b> Intel Core i3 / AMD Ryzen 3</li>
          <li><b>GPU:</b> Intel Iris Xe / AMD Radeon Vega</li>
        </ul>
      </div>
      <div class="pt-specs-modal__spec-box pt-specs-modal__spec-box--rec">
        <div class="pt-specs-modal__spec-badge pt-specs-modal__spec-badge--gold">ណែនាំ (Recommended - 60 FPS)</div>
        <ul>
          <li><b>OS:</b> Windows 11 / macOS Apple Silicon</li>
          <li><b>RAM:</b> 8 GB - 16 GB</li>
          <li><b>CPU:</b> Intel Core i5 / AMD Ryzen 5</li>
          <li><b>GPU:</b> NVIDIA GTX 1650 / RTX Series or Discrete GPU</li>
        </ul>
      </div>
    `;

    grid.appendChild(mobileCol);
    grid.appendChild(pcCol);
    this.card.appendChild(grid);

    // Close Button
    this.closeBtn = el('button', 'pt-specs-modal__close-btn', 'បិទតារាងតម្រូវការ (Close) [ESC]');
    this.closeBtn.addEventListener('click', () => this.hide());
    this.card.appendChild(this.closeBtn);

    this.root.appendChild(this.card);

    // Close on backdrop click
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.hide();
    });

    window.addEventListener('keydown', (e) => {
      if (this.isOpen && e.key === 'Escape') {
        e.preventDefault();
        this.hide();
      }
    });
  }

  show(): void {
    this.isOpen = true;
    this.root.style.display = 'flex';
    if (this.titleEl) this.titleEl.textContent = i18n.t('specs.title', 'តម្រូវការប្រព័ន្ធលេងហ្គេម (System Requirements)');
    if (this.subtitleEl) this.subtitleEl.textContent = i18n.t('specs.subtitle', 'លក្ខណៈបច្ចេកទេស Hardware & Software សម្រាប់ដំណើរការហ្គេម Phum Angkor 3D');
    if (this.closeBtn) this.closeBtn.textContent = i18n.t('settings.close', 'បិទ (Close) [ESC]');
  }

  hide(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.style.display = 'none';
  }

  get isVisible(): boolean {
    return this.isOpen;
  }
}
