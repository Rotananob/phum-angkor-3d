import { EVENTS, type GameContext } from '../core/Context';
import { el } from './Menu';

/**
 * Mobile Touch Controls & Auto-Landscape Orientation (ប្រព័ន្ធបញ្ជាលើទូរស័ព្ទ)
 * 
 * Implements:
 * - Virtual Joystick (Bottom Left) for WASD movement replacement
 * - Touch Drag Zone (Right Half) for smooth camera look around
 * - Interactive Action Buttons (Interact E, Yant Light F, Jump, Inventory I, View V)
 * - Auto-Landscape Orientation Lock & Portrait Mode Warning
 */
export class MobileControls {
  readonly root: HTMLElement;
  private joystick: HTMLElement;
  private thumb: HTMLElement;
  private lookZone: HTMLElement;
  private actions: HTMLElement;
  private portraitWarning: HTMLElement;

  private activeJoyTouchId: number | null = null;
  private activeLookTouchId: number | null = null;
  private joyCenterX = 0;
  private joyCenterY = 0;
  private lastLookX = 0;
  private lastLookY = 0;

  constructor(private ctx: GameContext) {
    this.root = el('div', 'pt-mobile-controls');

    // Portrait Mode Warning Overlay
    this.portraitWarning = el('div', 'pt-portrait-warning');
    const warningCard = el('div', 'pt-portrait-warning__card');
    warningCard.innerHTML = `
      <div class="pt-portrait-warning__icon">📱 ↔️</div>
      <div class="pt-portrait-warning__title">សូមផ្ដេកទូរស័ព្ទរបស់អ្នក</div>
      <div class="pt-portrait-warning__desc">Please rotate your device to Landscape mode to experience Phum Angkor 3D.</div>
    `;
    this.portraitWarning.appendChild(warningCard);
    this.root.appendChild(this.portraitWarning);

    // Left Virtual Joystick
    this.joystick = el('div', 'pt-mobile-joystick');
    this.thumb = el('div', 'pt-mobile-joystick__thumb');
    this.joystick.appendChild(this.thumb);
    this.root.appendChild(this.joystick);

    // Right Camera Touch Look Zone
    this.lookZone = el('div', 'pt-mobile-look');
    this.root.appendChild(this.lookZone);

    // Action Buttons Cluster
    this.actions = el('div', 'pt-mobile-actions');
    
    const btnInteract = el('button', 'pt-mobile-btn pt-mobile-btn--primary', 'E អន្តរកម្ម');
    btnInteract.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ctx.events.emit('ui:chime');
      ctx.interaction.focused?.onInteract();
    });

    const btnYant = el('button', 'pt-mobile-btn pt-mobile-btn--gold', 'F យ័ន្ត');
    btnYant.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const player = (globalThis as any).__GAME__?.player;
      if (player) {
        player.yantLightActive = !player.yantLightActive;
        ctx.events.emit(player.yantLightActive ? 'ui:chime' : 'ui:tick');
      }
    });

    const btnJump = el('button', 'pt-mobile-btn', '⬆ លោត');
    btnJump.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const player = (globalThis as any).__GAME__?.player;
      player?.jump();
    });

    const btnInv = el('button', 'pt-mobile-btn', 'I កាបូប');
    btnInv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ctx.events.emit(EVENTS.TOGGLE_INVENTORY);
    });

    const btnView = el('button', 'pt-mobile-btn', 'V មុំមើល');
    btnView.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ctx.events.emit('camera:toggle');
    });

    this.actions.appendChild(btnInteract);
    this.actions.appendChild(btnYant);
    this.actions.appendChild(btnJump);
    this.actions.appendChild(btnInv);
    this.actions.appendChild(btnView);
    this.root.appendChild(this.actions);

    this.bindTouchEvents();
    this.setupOrientationHandling();
  }

  private bindTouchEvents(): void {
    // Joystick Touch
    this.joystick.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (this.activeJoyTouchId !== null) return;
      const touch = e.changedTouches[0];
      this.activeJoyTouchId = touch.identifier;
      const rect = this.joystick.getBoundingClientRect();
      this.joyCenterX = rect.left + rect.width / 2;
      this.joyCenterY = rect.top + rect.height / 2;
      this.updateJoystick(touch.clientX, touch.clientY);
    }, { passive: false });

    this.joystick.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        if (touch.identifier === this.activeJoyTouchId) {
          this.updateJoystick(touch.clientX, touch.clientY);
          break;
        }
      }
    }, { passive: false });

    const endJoy = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.activeJoyTouchId) {
          this.activeJoyTouchId = null;
          this.thumb.style.transform = 'translate(0px, 0px)';
          const player = (globalThis as any).__GAME__?.player;
          if (player) {
            player.touchMoveX = 0;
            player.touchMoveZ = 0;
          }
          break;
        }
      }
    };
    this.joystick.addEventListener('touchend', endJoy);
    this.joystick.addEventListener('touchcancel', endJoy);

    // Look Touch Zone
    this.lookZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (this.activeLookTouchId !== null) return;
      const touch = e.changedTouches[0];
      this.activeLookTouchId = touch.identifier;
      this.lastLookX = touch.clientX;
      this.lastLookY = touch.clientY;
    }, { passive: false });

    this.lookZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        if (touch.identifier === this.activeLookTouchId) {
          const dx = touch.clientX - this.lastLookX;
          const dy = touch.clientY - this.lastLookY;
          this.lastLookX = touch.clientX;
          this.lastLookY = touch.clientY;

          const player = (globalThis as any).__GAME__?.player;
          if (player) {
            player.addTouchLook(-dx * 0.0055, -dy * 0.0055);
          }
          break;
        }
      }
    }, { passive: false });

    const endLook = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.activeLookTouchId) {
          this.activeLookTouchId = null;
          break;
        }
      }
    };
    this.lookZone.addEventListener('touchend', endLook);
    this.lookZone.addEventListener('touchcancel', endLook);
  }

  private updateJoystick(clientX: number, clientY: number): void {
    const dx = clientX - this.joyCenterX;
    const dy = clientY - this.joyCenterY;
    const maxRadius = 45;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxRadius ? maxRadius / dist : 1.0;
    const clampedX = dx * scale;
    const clampedY = dy * scale;

    this.thumb.style.transform = `translate(${clampedX}px, ${clampedY}px)`;

    const player = (globalThis as any).__GAME__?.player;
    if (player) {
      player.touchMoveX = clampedX / maxRadius;
      player.touchMoveZ = -clampedY / maxRadius;
    }
  }

  private setupOrientationHandling(): void {
    const checkOrientation = () => {
      // Use matchMedia along with dimensions so portrait check is accurate even during rotation animation
      const isPortrait =
        window.matchMedia('(orientation: portrait)').matches &&
        window.innerHeight > window.innerWidth &&
        window.innerWidth <= 1024;
      this.portraitWarning.style.display = isPortrait ? 'flex' : 'none';

      // Auto-lock landscape if browser supports
      if (screen.orientation && typeof (screen.orientation as any).lock === 'function') {
        (screen.orientation as any).lock('landscape').catch(() => {
          // Ignored if browser requires gesture or unsupported
        });
      }
    };

    const checkAndLock = () => {
      checkOrientation();
      setTimeout(checkOrientation, 150);
      setTimeout(checkOrientation, 400);
    };

    window.addEventListener('resize', checkAndLock);
    window.addEventListener('orientationchange', checkAndLock);
    checkAndLock();
  }

  dispose(): void {
    this.root.remove();
  }
}
