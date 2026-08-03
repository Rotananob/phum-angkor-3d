import { el } from './Menu';

export class YantMinigame {
  readonly root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private isDrawing = false;
  
  // The path to trace (0.0 to 1.0 relative coordinates)
  private targetPath = [
    { x: 0.5, y: 0.9 },
    { x: 0.5, y: 0.7 },
    { x: 0.3, y: 0.6 },
    { x: 0.5, y: 0.4 },
    { x: 0.7, y: 0.6 },
    { x: 0.5, y: 0.7 }, // Loops back
    { x: 0.5, y: 0.2 },
    { x: 0.45, y: 0.1 },
    { x: 0.55, y: 0.05 } // Zig zag top
  ];
  
  private playerPath: { x: number, y: number }[] = [];
  private currentTargetIndex = 0;
  
  private timeLimit = 10000; // 10 seconds
  private startTime = 0;
  private timerId = 0;
  private animFrame = 0;
  
  private onComplete: ((success: boolean) => void) | null = null;
  
  constructor() {
    this.root = el('div', 'pt-yant-game');
    this.root.style.display = 'none';
    
    const container = el('div', 'pt-yant-container');
    const title = el('h2', 'pt-yant-title', 'Trace the Yantra to break the seal');
    
    this.canvas = document.createElement('canvas');
    this.canvas.width = 400;
    this.canvas.height = 400;
    this.ctx = this.canvas.getContext('2d')!;
    
    container.appendChild(title);
    container.appendChild(this.canvas);
    this.root.appendChild(container);
    
    this.bindEvents();
  }

  private bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.currentTargetIndex >= this.targetPath.length) return;
      
      const pos = this.getPointerPos(e);
      const startPt = this.getScreenPt(this.targetPath[0]);
      
      // Must start near the first point
      if (this.distance(pos, startPt) < 30) {
        this.isDrawing = true;
        this.playerPath = [pos];
        this.currentTargetIndex = 1;
      }
    });
    
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isDrawing) return;
      const pos = this.getPointerPos(e);
      this.playerPath.push(pos);
      
      // Check if we hit the next target node
      if (this.currentTargetIndex < this.targetPath.length) {
        const nextTarget = this.getScreenPt(this.targetPath[this.currentTargetIndex]);
        if (this.distance(pos, nextTarget) < 30) {
          this.currentTargetIndex++;
          if (this.currentTargetIndex >= this.targetPath.length) {
            this.win();
          }
        }
      }
    });
    
    window.addEventListener('pointerup', () => {
      if (this.isDrawing && this.currentTargetIndex < this.targetPath.length) {
        // Released too early -> failed line, reset
        this.isDrawing = false;
        this.playerPath = [];
        this.currentTargetIndex = 0;
      }
    });
  }

  private getPointerPos(e: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  private getScreenPt(relPt: { x: number, y: number }) {
    return {
      x: relPt.x * this.canvas.width,
      y: relPt.y * this.canvas.height
    };
  }

  private distance(p1: { x: number, y: number }, p2: { x: number, y: number }) {
    return Math.hypot(p2.x - p1.x, p2.y - p1.y);
  }

  start(onComplete: (success: boolean) => void) {
    this.onComplete = onComplete;
    this.root.style.display = 'flex';
    this.isDrawing = false;
    this.playerPath = [];
    this.currentTargetIndex = 0;
    this.startTime = performance.now();
    
    this.loop();
    
    // Fail timeout
    this.timerId = window.setTimeout(() => {
      this.fail();
    }, this.timeLimit);
  }

  private stop() {
    this.root.style.display = 'none';
    cancelAnimationFrame(this.animFrame);
    clearTimeout(this.timerId);
  }

  private win() {
    this.stop();
    if (this.onComplete) this.onComplete(true);
  }

  private fail() {
    this.stop();
    if (this.onComplete) this.onComplete(false);
  }

  private loop = () => {
    this.render();
    if (this.root.style.display !== 'none') {
      this.animFrame = requestAnimationFrame(this.loop);
    }
  }

  private render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Draw target path
    ctx.beginPath();
    const start = this.getScreenPt(this.targetPath[0]);
    ctx.moveTo(start.x, start.y);
    for (let i = 1; i < this.targetPath.length; i++) {
      const pt = this.getScreenPt(this.targetPath[i]);
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = 'rgba(255, 0, 0, 0.3)'; // Faded red guide
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Draw player path
    if (this.playerPath.length > 0) {
      ctx.beginPath();
      ctx.moveTo(this.playerPath[0].x, this.playerPath[0].y);
      for (let i = 1; i < this.playerPath.length; i++) {
        ctx.lineTo(this.playerPath[i].x, this.playerPath[i].y);
      }
      ctx.strokeStyle = '#d4af37'; // Gold
      ctx.lineWidth = 6;
      ctx.stroke();
    }
    
    // Draw nodes to help player see checkpoints
    for (let i = 0; i < this.targetPath.length; i++) {
      const pt = this.getScreenPt(this.targetPath[i]);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < this.currentTargetIndex ? '#d4af37' : 'rgba(255, 0, 0, 0.5)';
      ctx.fill();
    }

    // Draw timer
    const elapsed = performance.now() - this.startTime;
    const remaining = Math.max(0, this.timeLimit - elapsed);
    ctx.fillStyle = 'white';
    ctx.font = '20px sans-serif';
    ctx.fillText(`Time: ${(remaining / 1000).toFixed(1)}s`, 10, 30);
  }
}
