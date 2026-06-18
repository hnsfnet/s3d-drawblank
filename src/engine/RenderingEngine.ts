import type { Shape as ShapeData, Viewport, Point } from '../types';
import { BaseShape } from './BaseShape';
import { ShapeRegistry } from './ShapeRegistry';

export type RenderingListener = () => void;

export class RenderingEngine {
  private canvas: HTMLCanvasElement | null = null;
  private container: HTMLElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private _viewport: Viewport = { offsetX: 0, offsetY: 0, scale: 1 };
  private _selectedId: string | null = null;
  private _dpr: number = 1;
  private _listeners = new Set<RenderingListener>();
  private _rafId: number | null = null;
  private _dirty = true;

  attach(canvas: HTMLCanvasElement, container: HTMLElement) {
    this.canvas = canvas;
    this.container = container;
    this.ctx = canvas.getContext('2d');
    this.resize();
    this.scheduleRender();
  }

  detach() {
    if (this._rafId !== null) cancelAnimationFrame(this._rafId);
    this.canvas = null;
    this.container = null;
    this.ctx = null;
  }

  setViewport(vp: Viewport) {
    this._viewport = vp;
    this.scheduleRender();
  }

  getViewport(): Viewport {
    return { ...this._viewport };
  }

  setSelectedId(id: string | null) {
    this._selectedId = id;
    this.scheduleRender();
  }

  resize() {
    if (!this.canvas || !this.container) return;
    const dpr = window.devicePixelRatio || 1;
    this._dpr = dpr;
    const rect = this.container.getBoundingClientRect();
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.canvas.style.width = `${rect.width}px`;
    this.canvas.style.height = `${rect.height}px`;
    if (this.ctx) this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.scheduleRender();
  }

  screenToWorld(screenX: number, screenY: number): Point {
    return {
      x: (screenX - this._viewport.offsetX) / this._viewport.scale,
      y: (screenY - this._viewport.offsetY) / this._viewport.scale,
    };
  }

  worldToScreen(worldX: number, worldY: number): Point {
    return {
      x: worldX * this._viewport.scale + this._viewport.offsetX,
      y: worldY * this._viewport.scale + this._viewport.offsetY,
    };
  }

  pan(dx: number, dy: number) {
    this._viewport.offsetX += dx;
    this._viewport.offsetY += dy;
    this.scheduleRender();
  }

  zoomAt(screenX: number, screenY: number, factor: number) {
    const newScale = Math.min(Math.max(this._viewport.scale * factor, 0.1), 5);
    const sf = newScale / this._viewport.scale;
    this._viewport.offsetX = screenX - (screenX - this._viewport.offsetX) * sf;
    this._viewport.offsetY = screenY - (screenY - this._viewport.offsetY) * sf;
    this._viewport.scale = newScale;
    this.scheduleRender();
  }

  invalidate() {
    this.scheduleRender();
  }

  subscribe(listener: RenderingListener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  private scheduleRender() {
    this._dirty = true;
    if (this._rafId !== null) return;
    this._rafId = requestAnimationFrame(() => this.renderSync());
  }

  render(shapes: ShapeData[]) {
    this._pendingShapes = shapes;
    this.scheduleRender();
  }

  private _pendingShapes: ShapeData[] = [];

  private renderSync() {
    this._rafId = null;
    if (!this._dirty || !this.canvas || !this.ctx) return;
    this._dirty = false;

    const shapes = this._pendingShapes;
    const ctx = this.ctx;
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    ctx.save();
    ctx.setTransform(this._dpr, 0, 0, this._dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    this.drawGrid(ctx, this._viewport, w, h);

    let selectedShape: BaseShape | null = null;
    for (const data of shapes) {
      const inst = ShapeRegistry.create(data);
      inst.draw(ctx, this._viewport);
      if (inst.id === this._selectedId) selectedShape = inst;
    }

    if (selectedShape) {
      selectedShape.drawSelection(ctx, this._viewport);
    }

    ctx.restore();

    this._listeners.forEach((l) => l());
  }

  private drawGrid(ctx: CanvasRenderingContext2D, viewport: Viewport, width: number, height: number) {
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--grid-line') || '#f0f0f0';
    ctx.lineWidth = 1;
    const gridSize = 50 * viewport.scale;
    const offsetX = ((viewport.offsetX % gridSize) + gridSize) % gridSize;
    const offsetY = ((viewport.offsetY % gridSize) + gridSize) % gridSize;
    for (let x = offsetX; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = offsetY; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  getShapeAt(shapes: ShapeData[], worldX: number, worldY: number): ShapeData | null {
    for (let i = shapes.length - 1; i >= 0; i--) {
      const inst = ShapeRegistry.create(shapes[i]);
      if (inst.hitTest(worldX, worldY)) return shapes[i];
    }
    return null;
  }

  hitTestControlPoint(shapes: ShapeData[], worldX: number, worldY: number) {
    if (!this._selectedId) return null;
    const data = shapes.find((s) => s.id === this._selectedId);
    if (!data) return null;
    const inst = ShapeRegistry.create(data);
    return inst.hitTestControlPoint(worldX, worldY, this._viewport);
  }

  static renderThumbnail(shapes: ShapeData[], targetW = 320, targetH = 200, bg = '#ffffff'): string {
    const c = document.createElement('canvas');
    c.width = targetW;
    c.height = targetH;
    const ctx = c.getContext('2d');
    if (!ctx) return '';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, targetW, targetH);

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const s of shapes) {
      const inst = ShapeRegistry.create(s);
      if (inst.hidden) continue;
      const b = inst.getBounds();
      minX = Math.min(minX, b.x);
      minY = Math.min(minY, b.y);
      maxX = Math.max(maxX, b.x + b.width);
      maxY = Math.max(maxY, b.y + b.height);
    }
    if (!isFinite(minX)) { minX = 0; minY = 0; maxX = 100; maxY = 100; }
    const pad = 20;
    const cw = maxX - minX || 1;
    const ch = maxY - minY || 1;
    const scale = Math.min((targetW - pad * 2) / cw, (targetH - pad * 2) / ch, 1);
    const ox = pad - minX * scale + (targetW - pad * 2 - cw * scale) / 2;
    const oy = pad - minY * scale + (targetH - pad * 2 - ch * scale) / 2;
    const vp = { offsetX: ox, offsetY: oy, scale };
    for (const s of shapes) {
      const inst = ShapeRegistry.create(s);
      inst.draw(ctx, vp);
    }
    return c.toDataURL('image/png');
  }
}
