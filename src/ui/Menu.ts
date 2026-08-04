/**
 * Menu — the two full-screen overlays: the loading curtain and the start card.
 *
 * Both are plain DOM. They own their own animation (the loading bar runs a
 * private rAF because the engine loop has not started yet while the world is
 * still baking) and expose a tiny imperative API to the HUD.
 */

/** Small DOM helper — keeps the builders below readable. */
import { i18n } from '../core/Localization';

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function keycap(label: string, wide = false): HTMLElement {
  return el('span', wide ? 'pt-key pt-key--wide' : 'pt-key', label);
}

/* ------------------------------------------------------------------------ */

export class LoadingScreen {
  readonly el: HTMLElement;

  private fill: HTMLElement;
  private stepEl: HTMLElement;
  private pctEl: HTMLElement;
  private loreEl: HTMLElement;

  private loreTexts = [
    "តើអ្នកដឹងទេ? ថ្មសីមាត្រូវបានដាំដើម្បីការពារវិញ្ញាណអាក្រក់មិនឲ្យចូលក្នុងភូមិ។",
    "ប្រយ័ត្នស្រមោលនៅពេលយប់... ព្រលឹងដូនតាដែលត្រូវបណ្តាសានៅតែវិលវល់ក្នុងភាពងងឹត។",
    "ចុចអក្សរ 'I' ឬ 'Tab' ដើម្បីបើកកាបូប និងអានប្រវត្តិសាស្ត្រនៃវត្ថុបុរាណ (Lore of Relics)។",
    "ប្រើប្រាស់ 'យ័ន្តមាស' និងធម៌មេត្តា ដើម្បីរំដោះព្រលឹង ជំនួសឲ្យការបំផ្លាញពួកគេ។",
    "ស្តាប់សំឡេងខ្យល់ និងតន្ត្រី... វានឹងប្រាប់អ្នកនៅពេលមានគ្រោះថ្នាក់ចូលមកជិត។ (Listen closely)",
    "ជួយអ្នកភូមិផង។ យាយម៉ៅ និងតាមាស កំពុងរង់ចាំអ្នក។"
  ];
  private loreIndex = 0;
  private loreInterval = 0;

  /** 0..1 target set by the world builder. */
  private target = 0;
  /** 0..1 eased value actually painted. */
  private shown = 0;
  private raf = 0;
  private lastT = 0;
  private done = false;
  private finishing = false;
  private onGone: (() => void) | null = null;

  constructor() {
    this.el = el('div', 'pt-overlay pt-loading');

    const inner = el('div', 'pt-loading__inner');
    
    const logo = el('img', 'pt-logo') as HTMLImageElement;
    logo.src = '/logo.png';
    logo.alt = 'Phum Angkor Logo';
    inner.appendChild(logo);

    const h1 = el('h1', 'pt-title', 'PHUM ANGKOR');
    inner.appendChild(h1);
    inner.appendChild(el('p', 'pt-subtitle', 'The Legacy of the Khmer Empire 🇰🇭'));

    const disclaimer = el('p', 'pt-loading-disclaimer', 'កំពុងរៀបចំក្រាហ្វិក 3D គុណភាពខ្ពស់... ដំណើរការនេះអាចចំណាយពេល ១ ទៅ ៥ នាទីអាស្រ័យលើអ៊ីនធឺណិត និងឧបករណ៍របស់អ្នក។ (Preparing 3D assets... Please wait 1-5 mins)');
    inner.appendChild(disclaimer);
    
    this.loreEl = el('div', 'pt-loading-lore');
    this.loreEl.textContent = this.loreTexts[0];
    this.el.appendChild(this.loreEl); // Append to overlay instead of inner so it can move freely

    const bar = el('div', 'pt-bar');
    this.fill = el('div', 'pt-bar__fill');
    bar.appendChild(this.fill);
    inner.appendChild(bar);

    const row = el('div', 'pt-loading__row');
    this.stepEl = el('div', 'pt-loading__step', 'Waking the town…');
    this.pctEl = el('div', 'pt-loading__pct', '0%');
    row.appendChild(this.stepEl);
    row.appendChild(this.pctEl);
    inner.appendChild(row);

    this.el.appendChild(inner);

    // Developer credits badge — anchored bottom-right of loading overlay
    const loadingCredits = el('div', 'pt-loading__credits');
    loadingCredits.innerHTML = `
      <span class="pt-credits__label">✦ Ÿ្រំប័ត់ដោយ (Created by)</span>
      <span class="pt-credits__name">Rotana NOB</span>
      <span class="pt-credits__sub">🇰🇭 Cambodia &bull; Phum Angkor 3D &bull; © 2026</span>
    `;
    this.el.appendChild(loadingCredits);

    this.tick = this.tick.bind(this);
    this.raf = requestAnimationFrame(this.tick);
    
    // Add creepy animated background layer
    const creepyBg = el('div', 'pt-loading-bg');
    this.el.insertBefore(creepyBg, this.el.firstChild);
    
    this.loreInterval = window.setInterval(() => {
      this.loreEl.style.opacity = '0';
      setTimeout(() => {
        this.loreIndex = (this.loreIndex + 1) % this.loreTexts.length;
        this.loreEl.textContent = this.loreTexts[this.loreIndex];
        
        // Random position (avoiding the center where the logo is)
        // Logo is approximately X: 30-70%, Y: 30-70%
        // We can choose from 4 safe regions: Top, Bottom, Left, Right
        const region = Math.floor(Math.random() * 4);
        let randomY = 50, randomX = 50;
        
        switch(region) {
          case 0: // Top
            randomY = Math.floor(Math.random() * 15) + 5; // 5% to 20%
            randomX = Math.floor(Math.random() * 60) + 20; // 20% to 80%
            break;
          case 1: // Bottom
            randomY = Math.floor(Math.random() * 15) + 75; // 75% to 90%
            randomX = Math.floor(Math.random() * 60) + 20; // 20% to 80%
            break;
          case 2: // Left
            randomY = Math.floor(Math.random() * 60) + 20; // 20% to 80%
            randomX = Math.floor(Math.random() * 15) + 5; // 5% to 20%
            break;
          case 3: // Right
            randomY = Math.floor(Math.random() * 60) + 20; // 20% to 80%
            randomX = Math.floor(Math.random() * 15) + 75; // 75% to 90%
            break;
        }

        this.loreEl.style.top = `${randomY}%`;
        this.loreEl.style.left = `${randomX}%`;
        this.loreEl.style.bottom = 'auto';
        this.loreEl.style.right = 'auto';
        this.loreEl.style.transform = `translate(-50%, -50%) scale(${0.9 + Math.random() * 0.3})`; // slight size variation
        
        this.loreEl.style.opacity = '1';
      }, 800); // Wait for fade out (slower, more creepy)
    }, 4500); // Change every 4.5 seconds
  }

  set(label: string, pct: number): void {
    this.target = Math.max(this.target, Math.min(1, Math.max(0, pct)));
    this.stepEl.textContent = prettyStep(label);
  }

  private tick(t: number): void {
    if (this.done) return;
    const dt = this.lastT ? Math.min(0.1, (t - this.lastT) / 1000) : 0.016;
    this.lastT = t;
    // Critically-damped chase: the bar never snaps, never stalls.
    const rate = this.finishing ? 8.5 : 5.2;
    this.shown += (this.target - this.shown) * Math.min(1, dt * rate);
    if (this.target - this.shown < 0.0015) this.shown = this.target;
    this.paint();

    if (this.finishing && this.shown >= 0.999) {
      this.shown = 1;
      this.paint();
      this.finishing = false;
      // A beat at a genuine 100% before the curtain lifts reads far better
      // than a bar that vanishes at 94%.
      window.setTimeout(() => this.dissolve(), 300);
      return;
    }
    this.raf = requestAnimationFrame(this.tick);
  }

  private paint(): void {
    this.fill.style.width = `${(this.shown * 100).toFixed(2)}%`;
    this.pctEl.textContent = `${Math.round(this.shown * 100)}%`;
  }

  /** Runs the bar out to a true 100%, fades, then leaves the layout. */
  hide(onGone?: () => void, instant = false): void {
    if (this.done || this.finishing) return;
    this.target = 1;
    this.stepEl.textContent = 'Welcome home';
    this.onGone = onGone ?? null;

    if (instant) {
      this.shown = 1;
      this.paint();
      this.done = true;
      cancelAnimationFrame(this.raf);
      this.el.classList.add('is-hidden', 'is-gone');
      this.flush();
      return;
    }
    this.finishing = true;
  }

  private dissolve(): void {
    this.done = true;
    cancelAnimationFrame(this.raf);
    clearInterval(this.loreInterval);
    this.el.classList.add('is-hidden');
    window.setTimeout(() => {
      this.el.classList.add('is-gone');
      this.flush();
    }, 640);
  }

  private flush(): void {
    const fn = this.onGone;
    this.onGone = null;
    fn?.();
  }
}

/** Turns "vegetation" / "Baking terrain" into sentence-cased prose. */
function prettyStep(label: string): string {
  if (!label) return 'Loading…';
  const s = label.trim();
  const cased = s.charAt(0).toUpperCase() + s.slice(1);
  return /[.…!?]$/.test(cased) ? cased : `${cased}…`;
}

/* ------------------------------------------------------------------------ */

export interface LegendEntry {
  keys: string[];
  text: string;
  wide?: boolean;
}

const LEGEND: LegendEntry[] = [
  { keys: ['W', 'A', 'S', 'D'], text: 'Move' },
  { keys: ['Shift'], text: 'Run', wide: true },
  { keys: ['Space'], text: 'Jump', wide: true },
  { keys: ['Mouse'], text: 'Look', wide: true },
  { keys: ['E'], text: 'Interact' },
  { keys: ['Esc'], text: 'Release cursor', wide: true },
];

/** Which face the start card is wearing. */
export type StartMode = 'title' | 'paused' | 'retry';

const COPY: Record<StartMode, { eyebrow: string; title: string; cta: string; foot: string }> = {
  title: {
    eyebrow: 'Siem Reap · National Road 6',
    title: 'PHUM ANGKOR',
    cta: 'Click to play',
    foot: 'Your mouse will be captured. Press Esc to let it go.',
  },
  paused: {
    eyebrow: 'Paused',
    title: 'TAKE A BREATH',
    cta: 'Click to resume',
    foot: 'The town is waiting exactly where you left it.',
  },
  retry: {
    eyebrow: 'Almost there',
    title: 'ONE MORE CLICK',
    cta: 'Click to look around',
    foot: 'Your browser held on to the cursor. Clicking again hands it over.',
  },
};

/**
 * The click-to-play card. Doubles as the pause screen: when pointer lock is
 * lost mid-game it comes back with a different title so the player is never
 * left staring at a frozen world with no explanation.
 */
export class StartCard {
  readonly el: HTMLElement;
  onStart: (() => void) | null = null;

  private eyebrow: HTMLElement;
  private title: HTMLElement;
  private cta: HTMLButtonElement;
  private foot: HTMLElement;
  private shown = false;
  private armed = false;

  constructor() {
    this.el = el('div', 'pt-overlay pt-start is-hidden is-gone');

    const card = el('div', 'pt-card pt-kbach-border');
    this.eyebrow = el('div', 'pt-card__eyebrow', 'Siem Reap · National Road 6');
    this.title = el('h2', 'pt-card__title pt-kbach-header', 'PHUM ANGKOR');
    card.appendChild(this.eyebrow);
    card.appendChild(this.title);
    card.appendChild(el('div', 'pt-card__rule pt-kbach-rule'));

    const legend = el('div', 'pt-legend');
    for (const entry of LEGEND) {
      const row = el('div', 'pt-legend__row');
      const keys = el('div', 'pt-legend__keys');
      for (const k of entry.keys) keys.appendChild(keycap(k, entry.wide));
      row.appendChild(keys);
      row.appendChild(el('div', 'pt-legend__text', entry.text));
      legend.appendChild(row);
    }
    card.appendChild(legend);

    this.cta = el('button', 'pt-cta') as HTMLButtonElement;
    this.cta.type = 'button';
    this.cta.textContent = 'Click to play';
    card.appendChild(this.cta);

    const specsBtn = el('button', 'pt-specs-btn', '🖥️ តម្រូវការប្រព័ន្ធ (System Specs)') as HTMLButtonElement;
    specsBtn.type = 'button';
    specsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      const modal = (globalThis as any).__SPECS_MODAL__;
      if (modal) modal.show();
    });
    card.appendChild(specsBtn);

    this.foot = el('p', 'pt-card__foot', 'Your mouse will be captured. Press Esc to let it go.');
    card.appendChild(this.foot);

    // Developer Credits section
    const credits = el('div', 'pt-card__credits');
    credits.innerHTML = `
      <span class="pt-credits__label">✦ Ÿ្រំប័ត់ដោយ &bull; Created by</span>
      <strong class="pt-credits__name">Rotana NOB</strong>
      <span class="pt-credits__divider">&bull;</span>
      <span class="pt-credits__sub">🇰🇭 Cambodia &bull; 2026</span>
    `;
    card.appendChild(credits);

    this.el.appendChild(card);

    // Deliberately *not* stopping propagation: the click must reach the app
    // container so the engine's own gesture handler can unlock audio and take
    // pointer lock in the same user gesture.
    const fire = (e: Event): void => {
      e.preventDefault();
      if (!this.shown || !this.armed) return;
      // Auto-lock landscape and fullscreen on mobile when user taps Play (PUBG / Free Fire style)
      if ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 1024) {
        try {
          const docEl = document.documentElement as any;
          const requestFS = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.msRequestFullscreen;
          if (requestFS && !document.fullscreenElement) {
            requestFS.call(docEl).catch(() => {});
          }
          if (screen.orientation && typeof (screen.orientation as any).lock === 'function') {
            (screen.orientation as any).lock('landscape').catch(() => {});
          }
        } catch (err) {
          // Ignore if unsupported
        }
      }
      // The button sits inside the overlay, so one click reaches both handlers.
      this.armed = false;
      this.onStart?.();
    };
    this.cta.addEventListener('click', fire);
    this.el.addEventListener('click', fire);
  }

  get visible(): boolean {
    return this.shown;
  }

  /**
   * @param armDelayMs How long before the card accepts a click. The default
   *   only has to swallow the click that dismissed pointer lock; the caller
   *   raises it to sit out Chrome's post-Escape relock cooldown, because a card
   *   that can be dismissed during the cooldown sends the player back into the
   *   world with a request that is guaranteed to be refused.
   */
  show(mode: StartMode = 'title', armDelayMs = 120): void {
    if (this.shown) return;
    this.shown = true;
    this.armed = false;
    const copy = COPY[mode];
    
    if (mode === 'title') {
      this.eyebrow.textContent = i18n.t('menu.eyebrow', copy.eyebrow);
      this.title.textContent = copy.title; // Keep "PHUM ANGKOR" constant or change if needed
      this.cta.textContent = i18n.t('menu.play', copy.cta);
      this.foot.textContent = i18n.t('menu.foot', copy.foot);
      
      const specsBtn = this.el.querySelector('.pt-specs-btn');
      if (specsBtn) specsBtn.textContent = i18n.t('menu.specs');
    } else {
      this.eyebrow.textContent = copy.eyebrow;
      this.title.textContent = copy.title;
      this.cta.textContent = copy.cta;
      this.foot.textContent = copy.foot;
    }
    
    this.el.classList.remove('is-gone');
    // Next frame, so the transition actually runs from the hidden state.
    requestAnimationFrame(() => {
      this.el.classList.remove('is-hidden');
      window.setTimeout(() => (this.armed = true), Math.max(0, armDelayMs));
    });
  }

  hide(): void {
    if (!this.shown) return;
    this.shown = false;
    this.armed = false;
    this.el.classList.add('is-hidden');
    window.setTimeout(() => {
      if (!this.shown) this.el.classList.add('is-gone');
    }, 480);
  }
}
