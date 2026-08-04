import * as THREE from 'three';
import { Engine } from './core/Engine';
import { EVENTS } from './core/Context';
import { World } from './world/World';
import { PlayerController } from './player/PlayerController';
import { buildStarterSequence } from './gameplay/StarterSequence';
import { BattleSystem } from './gameplay/battle/BattleSystem';
import { HUD } from './ui/HUD';
import './ui/ui.css';
import { registerSW } from 'virtual:pwa-register';
import { AudioDirector } from './audio/Audio';

/** Player spawn: the doorstep of the player's house, facing Oak's lab. */
const SPAWN = new THREE.Vector3(-7.6, 0, 6.2);
const SPAWN_YAW = -0.62;

// =============================================================================
// PWA SERVICE WORKER — Register with update notification
// =============================================================================
registerSW({
  immediate: true,

  onRegistered(r) {
    // Auto-check for updates every 60 seconds while the game is open.
    if (r) {
      setInterval(() => r.update(), 60_000);
    }
  },

  onNeedRefresh() {
    // New SW available — show a non-intrusive toast update banner
    showUpdateToast();
  },

  onOfflineReady() {
    // Game is fully cached — show a small badge
    showOfflineReadyBadge();
  },
});

// =============================================================================
// PWA INSTALL PROMPT — capture the beforeinstallprompt event
// =============================================================================
let deferredInstallPrompt: Event | null = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  // Show the Install button after the game has loaded (not during loading)
  window.addEventListener('game:ready', () => {
    showInstallButton(deferredInstallPrompt);
  }, { once: true });
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  removeInstallUI();
});

// =============================================================================
// UI HELPERS — PWA toast / badge elements
// =============================================================================
function showUpdateToast(): void {
  const existing = document.getElementById('pwa-update-toast');
  if (existing) return;

  const toast = document.createElement('div');
  toast.id = 'pwa-update-toast';
  toast.className = 'pt-pwa-toast';
  toast.innerHTML = `
    <span class="pt-pwa-toast__icon">🔄</span>
    <span class="pt-pwa-toast__msg">ការអាប់ដេតថ្មី! (Update available)</span>
    <button class="pt-pwa-toast__btn" id="pwa-reload-btn">ធ្វើបច្ចុប្បន្នភាព (Update)</button>
    <button class="pt-pwa-toast__close" id="pwa-dismiss-btn">✕</button>
  `;
  document.body.appendChild(toast);

  document.getElementById('pwa-reload-btn')?.addEventListener('click', () => {
    window.location.reload();
  });
  document.getElementById('pwa-dismiss-btn')?.addEventListener('click', () => {
    toast.remove();
  });

  // Auto-dismiss after 12 seconds
  setTimeout(() => toast.remove(), 12_000);
}

function showOfflineReadyBadge(): void {
  const badge = document.createElement('div');
  badge.id = 'pwa-offline-badge';
  badge.className = 'pt-pwa-badge';
  badge.textContent = '✅ ហ្គេមរួចរាល់ Offline!';
  document.body.appendChild(badge);
  setTimeout(() => badge.remove(), 4_000);
}

function showInstallButton(promptEvent: Event | null): void {
  if (!promptEvent) return;
  const existing = document.getElementById('pwa-install-btn');
  if (existing) return;

  const btn = document.createElement('button');
  btn.id = 'pwa-install-btn';
  btn.className = 'pt-pwa-install-btn';
  btn.innerHTML = `📲 ដំឡើងជា App (Install Game)`;
  document.body.appendChild(btn);

  btn.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    (deferredInstallPrompt as any).prompt();
    const { outcome } = await (deferredInstallPrompt as any).userChoice;
    if (outcome === 'accepted') {
      deferredInstallPrompt = null;
      btn.remove();
    }
  });
}

function removeInstallUI(): void {
  document.getElementById('pwa-install-btn')?.remove();
}

// =============================================================================
// GAME BOOTSTRAP
// =============================================================================
async function boot(): Promise<void> {
  const container = document.getElementById('app')!;
  const engine = new Engine(container);
  engine.initPost();

  const world = new World(engine);
  const hud = new HUD(world.ctx);
  const audio = new AudioDirector(world.ctx);

  await world.build((label, pct) => hud.setLoading(label, pct));

  const player = new PlayerController(world.ctx, SPAWN, SPAWN_YAW);
  player.teleport(SPAWN, SPAWN_YAW);

  buildStarterSequence(world.ctx);

  const battle = new BattleSystem(world.ctx);

  // Update order: input -> player -> battle (wins the camera) -> world -> hud.
  engine.add({ name: 'player-sys', update: (dt) => player.update(dt) });
  engine.add(battle);
  engine.add({ name: 'world-sys', update: (dt, t) => world.update(dt, t) });
  engine.add({ name: 'hud-sys', update: (dt) => hud.update(dt) });
  engine.add({ name: 'audio-sys', update: (dt) => audio.update(dt) });

  // Interact key.
  engine.add({
    name: 'interact-sys',
    update: () => {
      const dialogueConsumed = hud.dialogue.consumeConfirm();
      if (
        engine.input.wasPressed('KeyE') ||
        engine.input.wasPressed('Enter') ||
        engine.input.wasPressed('NumpadEnter')
      ) {
        // Dialogue gets first refusal because its capture-phase key handler
        // may have closed the panel before this frame runs. Without this
        // explicit consumption check, that closing press would immediately
        // reactivate a still-focused sign or doorway.
        if (!dialogueConsumed && !engine.input.suspended) {
          world.interaction.activate();
        }
        world.ctx.events.emit('input:confirm');
      }
    },
  });

  hud.hideLoading();
  engine.start();

  // Expose for the automated visual-QA harness.
  Object.assign(window, { __GAME__: { engine, world, player, hud, THREE } });
  window.dispatchEvent(new CustomEvent('game:ready'));
  world.ctx.events.emit(EVENTS.WORLD_READY);

  const lockMobileLandscape = (): void => {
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
  };
  lockMobileLandscape();

  // Pointer lock on every click that reaches the container, not just the first:
  // a request can be refused (Chrome ignores one for about a second after Esc),
  // and the next click has to be able to try again.
  //
  // The lock is asked for first and synchronously. Browsers only honour a
  // request made directly inside the gesture that triggered it, so nothing may
  // be awaited ahead of it — `audio.unlock()` follows for that reason.
  container.addEventListener('click', () => {
    engine.input.requestLock();
    audio.unlock();
    lockMobileLandscape();
  });

  container.addEventListener('touchstart', () => {
    lockMobileLandscape();
  }, { passive: true });
}

boot().catch((err) => {
  console.error('[Engine] Bootstrap failed:', err);
  const el = document.getElementById('app');
  if (el) {
    el.innerHTML = `<pre style="color:#f88;padding:24px;font:13px ui-monospace,monospace;white-space:pre-wrap">${
      (err && err.stack) || err
    }</pre>`;
  }
  window.dispatchEvent(new CustomEvent('game:error', { detail: String(err) }));
});
