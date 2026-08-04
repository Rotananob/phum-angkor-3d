/**
 * HUD — the whole DOM interface layer, mounted over the canvas.
 *
 * Owns four things and nothing else:
 *   • the loading curtain and the start / pause card   (Menu.ts)
 *   • the conversation panel                           (Dialogue.ts)
 *   • the interaction prompt driven by InteractionSystem.onFocusChange
 *   • the crosshair
 *
 * It never touches the 3D scene. It listens to the event bus and to pointer
 * lock, and it emits nothing except what Dialogue emits on its behalf.
 */

import './ui.css';
import { EVENTS, type GameContext } from '../core/Context';
import type { Interactable } from '../world/Interaction';
import { LoadingScreen, StartCard, el } from './Menu';
import { DialogueBox } from './Dialogue';
import { YantMinigame } from './YantMinigame';
import { Minimap } from './Minimap';
import { SettingsMenu } from './SettingsMenu';
import { RelicModal } from './RelicModal';
import { MobileControls } from './MobileControls';
import { SpecsModal } from './SpecsModal';
import { FpsCounter } from './FpsCounter';
import { CalendarHUD } from './CalendarHUD';
import { CameraSwitcher } from './CameraSwitcher';

/** Pretty names for the raw key codes an interactable can ask for. */
const KEY_LABEL: Record<string, string> = {
  E: 'E',
  KeyE: 'E',
  F: 'F',
  KeyF: 'F',
  Enter: 'Enter',
  Space: 'Space',
};

/**
 * The automated capture harness drives the game with no user gesture, so the
 * click-to-play card would sit in front of every art-review screenshot. Under
 * automation we drop straight into the world; `?ui=title` forces the card back
 * for inspecting it.
 */
function isAutomated(): boolean {
  const q = new URLSearchParams(location.search);
  if (q.get('ui') === 'title') return false;
  if (q.has('auto') || q.has('capture')) return true;
  return navigator.webdriver === true;
}

export class HUD {
  readonly name = 'hud';

  readonly root: HTMLElement;
  readonly dialogue: DialogueBox;

  private ctx: GameContext;
  private loading: LoadingScreen;
  private start: StartCard;

  private crosshair: HTMLElement;
  private prompt: HTMLElement;
  private promptKey: HTMLElement;
  private promptLabel: HTMLElement;

  private hint: HTMLElement;
  private hintTimer = 0;

  private clock: HTMLElement;
  private questLog: HTMLElement;
  private inventoryScreen: HTMLElement;
  private inventoryList: HTMLElement;
  private inventoryOpen = false;
  private inventoryItems: { id: string, name: string, lore: string }[] = [];
  
  private yantGame: YantMinigame;
  private minimap: Minimap;
  private settings: SettingsMenu;
  private relicModal: RelicModal;
  private mobileControls: MobileControls;
  private specsModal: SpecsModal;
  private fpsCounter: FpsCounter;
  private calendarHud: CalendarHUD;
  private cameraSwitcher: CameraSwitcher;

  private booted = false;
  private auto = false;
  /** Seconds left before an unlock is treated as a real pause. */
  private lockReturn = 0;
  /** True only after this game canvas has actually owned pointer lock. */
  private wasPointerLocked = false;

  constructor(ctx: GameContext) {
    this.ctx = ctx;
    this.auto = isAutomated();

    this.root = el('div', 'pt-ui');

    // --- crosshair -------------------------------------------------------
    this.crosshair = el('div', 'pt-crosshair');
    this.crosshair.appendChild(el('i'));
    this.root.appendChild(this.crosshair);

    // --- interaction prompt ---------------------------------------------
    this.prompt = el('div', 'pt-prompt');
    this.promptKey = el('span', 'pt-key', 'E');
    this.promptLabel = el('span', 'pt-prompt__label', '');
    this.prompt.appendChild(this.promptKey);
    this.prompt.appendChild(this.promptLabel);
    this.root.appendChild(this.prompt);

    // --- transient hint (pointer-lock fallback notice) -------------------
    this.hint = el('div', 'pt-hint');
    this.root.appendChild(this.hint);

    // --- clock -----------------------------------------------------------
    this.clock = el('div', 'pt-clock');
    this.root.appendChild(this.clock);

    // --- quest log -------------------------------------------------------
    this.questLog = el('div', 'pt-quest-log');
    this.questLog.style.display = 'none'; // Hidden until first quest
    this.root.appendChild(this.questLog);

    // --- inventory screen ------------------------------------------------
    this.inventoryScreen = el('div', 'pt-inventory');
    this.inventoryScreen.style.display = 'none';
    
    const invTitle = el('h2', 'pt-inventory__title', 'Collected Relics');
    this.inventoryList = el('div', 'pt-inventory__list');
    
    this.inventoryScreen.appendChild(invTitle);
    this.inventoryScreen.appendChild(this.inventoryList);
    this.root.appendChild(this.inventoryScreen);

    // --- dialogue --------------------------------------------------------
    this.dialogue = new DialogueBox(ctx);
    this.root.appendChild(this.dialogue.el);

    // --- overlays --------------------------------------------------------
    this.start = new StartCard();
    this.start.onStart = () => this.beginPlay();
    this.root.appendChild(this.start.el);

    this.loading = new LoadingScreen();
    this.root.appendChild(this.loading.el);
    
    this.yantGame = new YantMinigame();
    this.root.appendChild(this.yantGame.root);

    this.minimap = new Minimap(ctx);
    this.root.appendChild(this.minimap.root);

    this.settings = new SettingsMenu(ctx);
    this.root.appendChild(this.settings.root);

    this.relicModal = new RelicModal();
    this.root.appendChild(this.relicModal.root);

    this.mobileControls = new MobileControls(ctx);
    this.root.appendChild(this.mobileControls.root);

    this.specsModal = new SpecsModal();
    (globalThis as any).__SPECS_MODAL__ = this.specsModal;
    this.root.appendChild(this.specsModal.root);

    this.fpsCounter = new FpsCounter(ctx);
    this.root.appendChild(this.fpsCounter.root);

    this.calendarHud = new CalendarHUD(ctx);
    this.root.appendChild(this.calendarHud.root);

    this.cameraSwitcher = new CameraSwitcher(ctx);
    this.root.appendChild(this.cameraSwitcher.root);

    // Mount inside the app container so overlay clicks still bubble to the
    // engine's gesture handler (pointer lock + audio unlock).
    const host = document.getElementById('app') ?? document.body;
    host.appendChild(this.root);

    // --- wiring ----------------------------------------------------------
    const prevFocus = ctx.interaction.onFocusChange;
    ctx.interaction.onFocusChange = (item) => {
      prevFocus?.(item);
      this.setFocus(item);
    };

    ctx.events.on('dialogue:active', (active) => {
      const on = Boolean(active);
      if (on) {
        this.setPrompt(false);
        this.crosshair.classList.remove('is-on');
      } else {
        this.setFocus(ctx.interaction.focused);
        if (this.booted && !this.start.visible) this.crosshair.classList.add('is-on');
      }
    });

    ctx.events.on(EVENTS.QUEST_UPDATE, (payload) => {
      const p = payload as { text: string };
      if (p.text) {
        this.questLog.style.display = 'block';
        this.questLog.textContent = `📜 Mission: ${p.text}`;
        
        // Add a highlight animation class
        this.questLog.classList.remove('quest-update-anim');
        void this.questLog.offsetWidth; // force reflow
        this.questLog.classList.add('quest-update-anim');
      } else {
        this.questLog.style.display = 'none';
      }
    });

    ctx.events.on(EVENTS.RELIC_COLLECTED, (payload) => {
      const p = payload as { id: string, name: string, lore: string };
      this.inventoryItems.push(p);
      this.renderInventory();
    });

    ctx.events.on(EVENTS.START_YANT_GAME, (payload) => {
      const p = payload as { onComplete: (success: boolean) => void };
      document.exitPointerLock();
      ctx.engine.input.suspended = true;
      this.setPrompt(false);
      this.crosshair.classList.remove('is-on');
      
      this.yantGame.start((success) => {
        // Return to game
        ctx.engine.renderer.domElement.requestPointerLock();
        ctx.engine.input.suspended = false;
        this.crosshair.classList.add('is-on');
        p.onComplete(success);
      });
    });

    ctx.events.on(EVENTS.TOGGLE_INVENTORY, () => {
      this.toggleInventory();
    });

    window.addEventListener('keydown', (e) => {
      if (!this.booted || this.start.visible) return;
      if (e.key === 'i' || e.key === 'I' || e.key === 'Tab') {
        e.preventDefault();
        this.toggleInventory();
      }
    });

    // We'll hook into StartCard visibility for the settings menu
    const prevStartHide = this.start.hide.bind(this.start);
    const prevStartShow = this.start.show.bind(this.start);
    
    this.start.show = (mode, dur) => {
      prevStartShow(mode, dur);
      // Automatically show settings if paused
      if (mode === 'paused') {
         if (!this.settings.isVisible) this.settings.toggle();
      }
    };
    
    this.start.hide = () => {
      prevStartHide();
      if (this.settings.isVisible) this.settings.toggle();
    };

    // A refused lock is not a pause — the browser said no. Without this the
    // card would already be gone and `suspended` already false, dropping the
    // player into the world with a free cursor and a camera that cannot turn.
    ctx.engine.input.onLockError = () => this.onLockDenied();

    document.addEventListener('pointerlockchange', this.onLockChange);
  }

  private toggleInventory(): void {
    if (this.dialogue.isOpen) return; // Don't open if talking
    
    this.inventoryOpen = !this.inventoryOpen;
    this.inventoryScreen.style.display = this.inventoryOpen ? 'flex' : 'none';
    
    if (this.inventoryOpen) {
      this.setPrompt(false);
      this.crosshair.classList.remove('is-on');
      document.exitPointerLock();
      this.ctx.engine.input.suspended = true;
    } else {
      this.ctx.engine.renderer.domElement.requestPointerLock();
      this.ctx.engine.input.suspended = false;
      this.crosshair.classList.add('is-on');
      this.setFocus(this.ctx.interaction.focused);
    }
  }

  private renderInventory(): void {
    this.inventoryList.innerHTML = '';
    if (this.inventoryItems.length === 0) {
      this.inventoryList.appendChild(el('div', 'pt-inventory__empty', 'No relics found yet. Explore the village!'));
      return;
    }

    for (const item of this.inventoryItems) {
      const row = el('div', 'pt-inventory__item');
      row.appendChild(el('div', 'pt-inventory__name', item.name));
      row.appendChild(el('div', 'pt-inventory__lore', item.lore));
      row.style.cursor = 'pointer';
      row.title = 'ចុចដើម្បីពិនិត្យវត្ថុបុរាណ 3D (Click to Inspect in 3D)';
      row.addEventListener('click', () => {
        this.ctx.events.emit('ui:chime');
        this.relicModal.show(item);
      });
      this.inventoryList.appendChild(row);
    }
  }

  /* ------------------------------------------------------------ loading */

  setLoading(label: string, pct: number): void {
    this.loading.set(label, pct);
  }

  hideLoading(): void {
    this.loading.hide(() => {
      this.booted = true;
      if (this.auto) this.crosshair.classList.add('is-on');
      else {
        this.ctx.engine.input.suspended = true;
        this.start.show('title');
      }
    }, this.auto);
  }

  /* ------------------------------------------------------------- update */

  update(dt: number): void {
    this.dialogue.update(dt);
    this.minimap.update();

    if (this.lockReturn > 0) {
      this.lockReturn -= dt;
      if (this.lockReturn <= 0) this.pauseIfUnlocked();
    }

    if (this.ctx.env) {
      const time = this.ctx.env.timeOfDay;
      const hours = Math.floor(time);
      const minutes = Math.floor((time - hours) * 60);
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const h12 = hours % 12 || 12;
      this.clock.textContent = `${h12.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')} ${ampm}`;

      if (this.questLog) {
        this.questLog.style.display = 'block';
        const isNight = time >= 18.5 || time <= 5.5;
        if (isNight) {
          this.questLog.innerHTML = '<div class="pt-quest-title">🔥 ភារកិច្ចបន្ទាន់ (Urgent Quest):</div>ដាំថ្មសីមាទាំង ៤ ដើម្បីការពារភូមិ! [0/4]';
        } else {
          this.questLog.innerHTML = '<div class="pt-quest-title">📜 ភារកិច្ចបច្ចុប្បន្ន (Current Quest):</div>ស្វែងរកវត្ថុបុរាណ និងរុករកភូមិអង្គរ (ចុច I មើលវត្ថុ)';
        }
      }
    }
  }

  private pauseIfUnlocked(): void {
    if (this.auto || !this.booted) return;
    if (document.pointerLockElement === this.ctx.engine.renderer.domElement) return;
    this.start.show('paused', this.relockWait());
    this.ctx.engine.input.suspended = true;
    this.setPrompt(false);
    this.crosshair.classList.remove('is-on');
  }

  /**
   * How long the card should stay unclickable. The floor swallows the click that
   * released the cursor in the first place; beyond that it waits out the
   * browser's relock cooldown, so the click it finally accepts is one that can
   * actually take the lock.
   */
  private relockWait(): number {
    return Math.max(140, this.ctx.engine.input.relockWaitMs);
  }

  /**
   * The browser turned a lock request down. One refusal is usually the cooldown
   * or a click the page never really owned, so the card comes back to invite
   * another try. A second refusal in a row means pointer lock is off the table
   * here — an iframe without `allow="pointer-lock"` being the common case — so
   * the game switches to drag-to-look rather than leaving the camera dead.
   */
  private onLockDenied(): void {
    if (this.auto || !this.booted) return;
    const input = this.ctx.engine.input;

    if (input.lockFailures >= 2 || !input.lockSupported) {
      input.dragLook = true;
      input.suspended = false;
      this.start.hide();
      this.crosshair.classList.add('is-on');
      this.setFocus(this.ctx.interaction.focused);
      this.showHint('Hold the left mouse button to look around');
      return;
    }

    input.suspended = true;
    this.setPrompt(false);
    this.crosshair.classList.remove('is-on');
    this.start.show('retry', this.relockWait());
  }

  /* --------------------------------------------------------------- hint */

  private showHint(text: string, ms = 6000): void {
    this.hint.textContent = text;
    this.hint.classList.add('is-on');
    window.clearTimeout(this.hintTimer);
    this.hintTimer = window.setTimeout(() => this.hint.classList.remove('is-on'), ms);
  }

  /* ------------------------------------------------------------- prompt */

  private setFocus(item: Interactable | null): void {
    if (!item || this.dialogue.isOpen) {
      this.setPrompt(false);
      return;
    }
    const key = item.key ?? 'E';
    const label = KEY_LABEL[key] ?? key;
    this.promptKey.textContent = label;
    this.promptKey.className = label.length > 1 ? 'pt-key pt-key--wide' : 'pt-key';
    this.promptLabel.textContent = typeof item.label === 'function' ? item.label() : item.label;
    this.setPrompt(true);
  }

  private setPrompt(on: boolean): void {
    const show = on && this.booted && !this.start.visible;
    this.prompt.classList.toggle('is-on', show);
    this.crosshair.classList.toggle('is-focus', show);
  }

  /* -------------------------------------------------------- start/pause */

  private beginPlay(): void {
    this.start.hide();
    this.booted = true;
    this.ctx.engine.input.suspended = false;
    this.crosshair.classList.add('is-on');
    // The click bubbles on to the app container, which takes pointer lock and
    // unlocks audio. Some embedded browsers do not grant pointer lock; that is
    // not a pause, so only a later locked -> unlocked transition may reopen
    // the pause card.
    this.lockReturn = 0;
    this.setFocus(this.ctx.interaction.focused);
  }

  private onLockChange = (): void => {
    const locked = document.pointerLockElement === this.ctx.engine.renderer.domElement;
    if (locked) {
      this.wasPointerLocked = true;
      this.lockReturn = 0;
      this.ctx.engine.input.suspended = false;
      this.start.hide();
      this.crosshair.classList.add('is-on');
      this.setFocus(this.ctx.interaction.focused);
    } else if (this.wasPointerLocked && this.booted && !this.auto) {
      this.wasPointerLocked = false;
      // Small grace period so a relock inside the same gesture cannot flash
      // the pause card.
      this.lockReturn = 0.35;
    }
  };

  dispose(): void {
    window.clearTimeout(this.hintTimer);
    this.ctx.engine.input.onLockError = null;
    document.removeEventListener('pointerlockchange', this.onLockChange);
    this.dialogue.dispose();
    this.root.remove();
  }
}
