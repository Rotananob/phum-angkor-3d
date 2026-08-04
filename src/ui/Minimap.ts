import * as THREE from 'three';
import { el } from './Menu';
import type { GameContext } from '../core/Context';

/**
 * Google Maps-Style High-Fidelity Minimap (ផែនទីតូចបែប Google Maps)
 * 
 * Features:
 * - Top-left positioned circular GPS-style navigation map
 * - Satellite / Topographic terrain shading (Moats, Forests, Roads, Courtyard)
 * - Cardinal direction indicators (ជើង N, ត្បូង S, កើត E, លិច W)
 * - Toggleable Zoom Levels (Click to switch between 120m Overview and 60m GPS Close-Up)
 * - Landmark icons (4 Seima Stones ◆, Developer Residence ⌂, Central Prasat 🛕)
 * - Player direction Field-of-View cone and glowing GPS blip
 */
export class Minimap {
  readonly root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private gameCtx: GameContext;
  
  // Two zoom levels: Overview (120m) and Close-Up GPS Mode (60m)
  private zoomLevel = 120;
  private isZoomedIn = false;

  constructor(gameCtx: GameContext) {
    this.gameCtx = gameCtx;
    
    this.root = el('div', 'pt-minimap');
    this.root.title = 'ចុចដើម្បីប្តូរទំហំផែនទី (Click to toggle Zoom)';
    
    this.canvas = document.createElement('canvas');
    this.canvas.width = 200;
    this.canvas.height = 200;
    this.ctx = this.canvas.getContext('2d')!;
    
    this.root.appendChild(this.canvas);

    this.root.addEventListener('click', (e) => {
      e.stopPropagation();
      this.isZoomedIn = !this.isZoomedIn;
      this.zoomLevel = this.isZoomedIn ? 60 : 120;
      this.gameCtx.events.emit('ui:chime');
    });
  }

  update(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const center = w / 2;
    const radius = w / 2 - 4;
    
    ctx.clearRect(0, 0, w, h);
    
    // ----------------------------------------------------
    // 1. Clip & Satellite/Topographic Ground Layer
    // ----------------------------------------------------
    ctx.save();
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.clip();

    // Satellite Forest / Jungle base
    ctx.fillStyle = '#1c3620';
    ctx.fillRect(0, 0, w, h);

    const playerPos = this.gameCtx.engine.camera.position;
    const mapSize = this.zoomLevel;

    // Helper: project world coordinates to canvas pixel space
    const project = (wx: number, wz: number) => {
      if (this.isZoomedIn) {
        // Player-centered GPS close-up mode
        const mx = center + ((wx - playerPos.x) / mapSize) * w;
        const mz = center + ((wz - playerPos.z) / mapSize) * h;
        return [mx, mz];
      } else {
        // World overview mode (centered at origin)
        const mx = ((wx + mapSize / 2) / mapSize) * w;
        const mz = ((wz + mapSize / 2) / mapSize) * h;
        return [mx, mz];
      }
    };

    // Draw Topographic Moats (Angkor water features around temple)
    ctx.fillStyle = '#0f283d';
    const [moatL, moatT] = project(-40, -45);
    const [moatR, moatB] = project(40, -15);
    ctx.fillRect(moatL, moatT, moatR - moatL, moatB - moatT);

    // Draw Central Temple Island
    ctx.fillStyle = '#294d2e';
    const [islL, islT] = project(-22, -40);
    const [islR, islB] = project(22, -20);
    ctx.fillRect(islL, islT, islR - islL, islB - islT);

    // Draw Sandy Laterite Causeway (North-South Road 6 pathway)
    ctx.strokeStyle = '#8c7452';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    const [rdTopX, rdTopY] = project(0, -40);
    const [rdBotX, rdBotY] = project(0, 40);
    ctx.beginPath();
    ctx.moveTo(rdTopX, rdTopY);
    ctx.lineTo(rdBotX, rdBotY);
    ctx.stroke();

    // Draw Topographic elevation circles (subtle radar/contour lines)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let r = 20; r <= radius; r += 25) {
      ctx.beginPath();
      ctx.arc(center, center, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // ----------------------------------------------------
    // 2. Draw Landmarks (Seima, House, Temple)
    // ----------------------------------------------------

    // Developer Residence at (-15, -10) - Emerald Marker
    const [devX, devZ] = project(-15, -10);
    this.drawMarker(ctx, devX, devZ, '#44ff66', 4.5, '⌂');

    // 4 Seima Stones - Purple glowing diamonds
    const seimaCoords = [
      [-25, -25], [25, -25], [-25, 25], [25, 25]
    ];
    for (const [sx, sz] of seimaCoords) {
      const [mx, mz] = project(sx, sz);
      this.drawDiamond(ctx, mx, mz, '#d944ff', 4.5);
    }

    // Central Temple at (0, -35) - Gold Temple Marker
    const [templeX, templeZ] = project(0, -35);
    this.drawMarker(ctx, templeX, templeZ, '#ffd700', 5.5, '🛕');

    // ----------------------------------------------------
    // 3. Draw Player Blip & Field-of-View Cone
    // ----------------------------------------------------
    const [px, pz] = project(playerPos.x, playerPos.z);
    const cx = Math.max(10, Math.min(w - 10, px));
    const cz = Math.max(10, Math.min(h - 10, pz));

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.gameCtx.engine.camera.quaternion);
    const angle = Math.atan2(forward.x, -forward.z);

    // Directional Field of View cone (25 degree spread)
    ctx.fillStyle = 'rgba(255, 215, 0, 0.25)';
    ctx.beginPath();
    ctx.moveTo(cx, cz);
    ctx.arc(cx, cz, 22, angle - 0.45, angle + 0.45);
    ctx.closePath();
    ctx.fill();

    // Player glowing orange GPS dot
    ctx.beginPath();
    ctx.arc(cx, cz, 5.0, 0, Math.PI * 2);
    ctx.fillStyle = '#ffaa00';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.restore();

    // ----------------------------------------------------
    // 4. Gold GPS Ring & Cardinal Direction Badges
    // ----------------------------------------------------
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.85)';
    ctx.stroke();

    // Cardinal Markers (North ជើង, South ត្បូង, East កើត, West លិច)
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // North (ជើង N) - Highlighted in gold at top
    this.drawCardinalBadge(ctx, center, 14, 'N', '#ffd700');
    // South (ត្បូង S)
    this.drawCardinalBadge(ctx, center, h - 14, 'S', '#ffffff');
    // East (កើត E)
    this.drawCardinalBadge(ctx, w - 14, center, 'E', '#ffffff');
    // West (លិច W)
    this.drawCardinalBadge(ctx, 14, center, 'W', '#ffffff');
  }

  private drawCardinalBadge(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color: string): void {
    ctx.fillStyle = 'rgba(10, 15, 25, 0.85)';
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
    
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  private drawMarker(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, radius: number, icon?: string): void {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
    
    if (icon) {
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icon, x, y);
    }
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
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
  }
}
