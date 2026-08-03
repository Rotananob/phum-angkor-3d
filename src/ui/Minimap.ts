import * as THREE from 'three';
import { el } from './Menu';
import type { GameContext } from '../core/Context';

export class Minimap {
  readonly root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private gameCtx: GameContext;
  
  // Village roughly spans from -50 to 50 in X and Z
  private mapSize = 100;

  constructor(gameCtx: GameContext) {
    this.gameCtx = gameCtx;
    
    this.root = el('div', 'pt-minimap');
    
    this.canvas = document.createElement('canvas');
    this.canvas.width = 150;
    this.canvas.height = 150;
    this.ctx = this.canvas.getContext('2d')!;
    
    this.root.appendChild(this.canvas);
  }

  update() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    
    ctx.clearRect(0, 0, w, h);
    
    // Draw background (circle)
    ctx.beginPath();
    ctx.arc(w/2, h/2, w/2 - 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 15, 25, 0.6)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.5)'; // Gold border
    ctx.stroke();
    
    // The player's position in world space
    const playerPos = this.gameCtx.engine.camera.position;
    
    // Map bounds: -50 to 50 maps to 0 to w
    // Simple projection
    const mapX = ((playerPos.x + this.mapSize / 2) / this.mapSize) * w;
    const mapZ = ((playerPos.z + this.mapSize / 2) / this.mapSize) * h;
    
    // Draw player blip
    ctx.beginPath();
    // Clamp to bounds to ensure it stays in the circle visually
    const cx = Math.max(10, Math.min(w - 10, mapX));
    const cz = Math.max(10, Math.min(h - 10, mapZ));
    
    ctx.arc(cx, cz, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffaa00';
    ctx.fill();
    
    // Draw player view direction (a small triangle or line)
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.gameCtx.engine.camera.quaternion);
    ctx.beginPath();
    ctx.moveTo(cx, cz);
    ctx.lineTo(cx + forward.x * 12, cz + forward.z * 12);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
