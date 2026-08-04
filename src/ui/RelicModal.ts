import * as THREE from 'three';
import { el } from './Menu';
import { i18n } from '../core/Localization';

export interface RelicItem {
  id: string;
  name: string;
  lore: string;
}

/**
 * 3D Relic Inspection Modal (ប្រព័ន្ធពិនិត្យវត្ថុបុរាណ 3D)
 * 
 * Allows players to inspect collected Angkorian relics in full 3D.
 * Features:
 * - Interactive rotating 3D Three.js model preview
 * - Bilingual Khmer (65%) / English (35%) historical inscription & lore
 * - Styled with 'Dangrek' typography and golden Angkorian borders
 */
export class RelicModal {
  readonly root: HTMLElement;
  private card: HTMLElement;
  private titleEl: HTMLElement;
  private loreKhmerEl: HTMLElement;
  private loreEnglishEl: HTMLElement;
  private closeBtn: HTMLElement;

  // Dedicated 3D Preview Engine
  private previewContainer: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private currentMesh: THREE.Object3D | null = null;
  private animId = 0;
  private isOpen = false;

  constructor() {
    this.root = el('div', 'pt-relic-modal');
    this.root.style.display = 'none';

    this.card = el('div', 'pt-relic-modal__card pt-kbach-border');

    // Header
    const header = el('div', 'pt-relic-modal__header');
    this.titleEl = el('div', 'pt-relic-modal__title pt-kbach-header', 'វត្ថុបុរាណស័ក្តិសិទ្ធិ (Sacred Relic)');
    header.appendChild(this.titleEl);
    this.card.appendChild(header);

    // 3D Canvas Container
    this.previewContainer = el('div', 'pt-relic-modal__canvas-wrap');
    this.card.appendChild(this.previewContainer);

    // Three.js Setup for Miniature 3D Viewport
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    this.camera.position.set(0, 0.4, 2.6);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffd700, 2.0);
    dirLight.position.set(2, 3, 4);
    this.scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0x4477aa, 0.8);
    fillLight.position.set(-2, -1, -2);
    this.scene.add(fillLight);

    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.renderer.setSize(260, 260);
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.previewContainer.appendChild(this.renderer.domElement);

    // Lore Content Container (Bilingual: 65% Khmer / 35% English)
    const loreBox = el('div', 'pt-relic-modal__lore-box');
    this.loreKhmerEl = el('div', 'pt-relic-modal__lore-kh');
    this.loreEnglishEl = el('div', 'pt-relic-modal__lore-en');
    loreBox.appendChild(this.loreKhmerEl);
    loreBox.appendChild(this.loreEnglishEl);
    this.card.appendChild(loreBox);

    // Close Button
    this.closeBtn = el('button', 'pt-relic-modal__close-btn', 'បិទការពិនិត្យ (Close) [ESC]');
    this.closeBtn.addEventListener('click', () => this.hide());
    this.card.appendChild(this.closeBtn);

    this.root.appendChild(this.card);

    // Close on clicking backdrop
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.hide();
    });

    window.addEventListener('keydown', (e) => {
      if (this.isOpen && (e.key === 'Escape' || e.key === 'i' || e.key === 'I')) {
        e.preventDefault();
        this.hide();
      }
    });
  }

  show(item: RelicItem): void {
    this.isOpen = true;
    this.root.style.display = 'flex';

    this.titleEl.textContent = item.name;

    // Split lore into Khmer (primary) and English (secondary) if possible
    const khmerText = item.name.includes('មកុដ') ? 
      'មកុដមាសអប្សរា៖ ជានិមិត្តរូបនៃសិរីសួស្តី និងអំណាចការពារភូមិអង្គរតាំងពីសម័យមហានគរ។' :
      item.name.includes('កណ្តឹង') ? 
      'កណ្តឹងសំរឹទ្ធបុរាណ៖ សំឡេងកណ្តឹងនេះអាចដេញវិញ្ញាណអាក្រក់ និងដាស់ព្រលឹងបុព្វបុរស។' :
      'សិលាចារឹកអង្គរ៖ កត់ត្រាពីប្រវត្តិសាស្ត្រ និងមន្តអាគមការពារភូមិស័ក្តិសិទ្ធិ។';

    this.loreKhmerEl.textContent = `${i18n.t('relics.lore.kh', '📜 ប្រវត្តិសាស្ត្រខ្មែរ៖')} ${khmerText}`;
    this.loreEnglishEl.textContent = `[Lore] ${item.lore}`;
    this.closeBtn.textContent = i18n.t('settings.close', 'បិទការពិនិត្យ (Close) [ESC]');

    this.buildRelicMesh(item.id);

    this.startRenderLoop();
  }

  hide(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.style.display = 'none';
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = 0;
    }
  }

  private buildRelicMesh(id: string): void {
    if (this.currentMesh) {
      this.scene.remove(this.currentMesh);
      this.currentMesh = null;
    }

    const group = new THREE.Group();

    if (id === 'relic-1' || id.includes('crown')) {
      // Golden Angkorian Crown
      const mat = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.85, roughness: 0.2 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.2, 16), mat);
      group.add(base);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 12), mat);
      spire.position.y = 0.45;
      group.add(spire);
    } else if (id === 'relic-2' || id.includes('bell')) {
      // Bronze Bell
      const mat = new THREE.MeshStandardMaterial({ color: 0xcd7f32, metalness: 0.7, roughness: 0.3 });
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.45, 0.7, 16), mat);
      group.add(bell);
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), mat);
      top.position.y = 0.35;
      group.add(top);
    } else {
      // Ancient Stone Inscription / Tablet
      const mat = new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.8 });
      const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.85, 0.15), mat);
      group.add(tablet);
    }

    this.currentMesh = group;
    this.scene.add(this.currentMesh);
  }

  private startRenderLoop(): void {
    const render = () => {
      if (!this.isOpen) return;
      if (this.currentMesh) {
        this.currentMesh.rotation.y += 0.015;
        this.currentMesh.rotation.x = Math.sin(performance.now() * 0.0015) * 0.15;
      }
      this.renderer.render(this.scene, this.camera);
      this.animId = requestAnimationFrame(render);
    };
    render();
  }
}
