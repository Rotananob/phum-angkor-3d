import * as THREE from 'three';
import { el } from './Menu';
import type { GameContext } from '../core/Context';

/**
 * Enhanced Minimap with Landmark Icons
 * 
 * Displays:
 * - Player position & orientation arrow
 * - 4 Sacred Seima Boundary Stone locations (Purple diamonds ◆)
 * - Developer Tribute Residence (Green marker ⌂)
 * - Central Prasat / Village Temple (Gold temple marker 🛕)
 */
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
    this.canvas.width = 160;
    this.canvas.height = 160;
    this.ctx = this.canvas.getContext('2d')!;
    
    this.root.appendChild(this.canvas);
  }

  update(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    
    ctx.clearRect(0, 0, w, h);
    
    // Draw circular background and clipping path
    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 15, 25, 0.75)';
    ctx.fill();
    ctx.clip(); // Ensure icons stay within the minimap circle

    const playerPos = this.gameCtx.engine.camera.position;

    // Helper: project world coordinates to canvas pixel space
    const project = (wx: number, wz: number) => {
      const mx = ((wx + this.mapSize / 2) / this.mapSize) * w;
      const mz = ((wz + this.mapSize / 2) / this.mapSize) * h;
      return [mx, mz];
    };

    // ----------------------------------------------------
    // 1. Draw Landmarks
    // ----------------------------------------------------

    // Developer House at (-15, -10) - Green Marker
    const [devX, devZ] = project(-15, -10);
    this.drawMarker(ctx, devX, devZ, '#44ff66', 3.5);

    // 4 Seima Stones - Purple glowing diamonds
    const seimaCoords = [
      [-25, -25], [25, -25], [-25, 25], [25, 25]
    ];
    for (const [sx, sz] of seimaCoords) {
      const [mx, mz] = project(sx, sz);
      this.drawDiamond(ctx, mx, mz, '#d944ff', 4.0);
    }

    // Central Temple at (0, -35) - Gold Marker
    const [templeX, templeZ] = project(0, -35);
    this.drawMarker(ctx, templeX, templeZ, '#ffd700', 4.5);

    // ----------------------------------------------------
    // 2. Draw Player Blip & Direction
    // ----------------------------------------------------
    const [px, pz] = project(playerPos.x, playerPos.z);
    const cx = Math.max(10, Math.min(w - 10, px));
    const cz = Math.max(10, Math.min(h - 10, pz));

    // Player direction line
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.gameCtx.engine.camera.quaternion);
    ctx.beginPath();
    ctx.moveTo(cx, cz);
    ctx.lineTo(cx + forward.x * 14, cz + forward.z * 14);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Player glowing orange dot
    ctx.beginPath();
    ctx.arc(cx, cz, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffaa00';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.restore();

    // Gold circular border over the clipped area
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.75)';
    ctx.stroke();
  }

  private drawMarker(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, radius: number): void {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
  }

  private drawDiamond(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, size: number): void {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
  }
}
