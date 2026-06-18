import type { Shape as ShapeData, Viewport, Point, ControlPointType } from '../types';

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type SerializedShape = ShapeData;

export abstract class BaseShape<T extends ShapeData = ShapeData> {
  protected _data: T;

  constructor(data: T) {
    this._data = data;
  }

  get data(): T {
    return this._data;
  }

  get id(): string {
    return this._data.id;
  }

  get type(): T['type'] {
    return this._data.type;
  }

  get locked(): boolean {
    return this._data.locked;
  }

  get hidden(): boolean {
    return this._data.hidden;
  }

  get opacity(): number {
    return this._data.opacity;
  }

  get name(): string {
    return this._data.name;
  }

  set name(v: string) {
    this._data.name = v;
  }

  set strokeColor(v: string) {
    this._data.strokeColor = v;
  }

  get strokeColor(): string {
    return this._data.strokeColor;
  }

  set fillColor(v: string) {
    this._data.fillColor = v;
  }

  get fillColor(): string {
    return this._data.fillColor;
  }

  set strokeWidth(v: number) {
    this._data.strokeWidth = v;
  }

  get strokeWidth(): number {
    return this._data.strokeWidth;
  }

  set opacity(v: number) {
    this._data.opacity = v;
  }

  get opacity(): number {
    return this._data.opacity;
  }

  abstract draw(ctx: CanvasRenderingContext2D, viewport: Viewport): void;
  abstract hitTest(worldX: number, worldY: number): boolean;
  abstract getBounds(): Bounds;
  abstract getAnchor(): Point;
  abstract moveTo(newAnchorX: number, newAnchorY: number): void;
  abstract moveBy(dx: number, dy: number): void;
  abstract resize(controlPoint: ControlPointType, newWorldPoint: Point, startBounds: Bounds): void;
  abstract serialize(): SerializedShape;

  drawSelection(ctx: CanvasRenderingContext2D, viewport: Viewport): void {
    if (this._data.hidden) return;
    const padding = 8;
    const bounds = this.getBounds();
    const s = viewport.scale;
    const ox = viewport.offsetX;
    const oy = viewport.offsetY;

    const rx = (bounds.x - padding) * s + ox;
    const ry = (bounds.y - padding) * s + oy;
    const rw = (bounds.width + padding * 2) * s;
    const rh = (bounds.height + padding * 2) * s;

    ctx.save();
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 1 * s;
    ctx.setLineDash([5 * s, 5 * s]);
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 1 * s;
    const handleSize = 8 * s;
    const handles = [
      { x: rx, y: ry },
      { x: rx + rw / 2, y: ry },
      { x: rx + rw, y: ry },
      { x: rx + rw, y: ry + rh / 2 },
      { x: rx + rw, y: ry + rh },
      { x: rx + rw / 2, y: ry + rh },
      { x: rx, y: ry + rh },
      { x: rx, y: ry + rh / 2 },
    ];
    handles.forEach((handle) => {
      ctx.fillRect(handle.x - handleSize / 2, handle.y - handleSize / 2, handleSize, handleSize);
      ctx.strokeRect(handle.x - handleSize / 2, handle.y - handleSize / 2, handleSize, handleSize);
    });
    ctx.restore();
  }

  getControlPoints(viewport: Viewport): Array<{ type: ControlPointType; x: number; y: number }> {
    const bounds = this.getBounds();
    const padding = 8;
    const rx = bounds.x - padding;
    const ry = bounds.y - padding;
    const rw = bounds.width + padding * 2;
    const rh = bounds.height + padding * 2;
    return [
      { type: 'nw', x: rx, y: ry },
      { type: 'n', x: rx + rw / 2, y: ry },
      { type: 'ne', x: rx + rw, y: ry },
      { type: 'e', x: rx + rw, y: ry + rh / 2 },
      { type: 'se', x: rx + rw, y: ry + rh },
      { type: 's', x: rx + rw / 2, y: ry + rh },
      { type: 'sw', x: rx, y: ry + rh },
      { type: 'w', x: rx, y: ry + rh / 2 },
    ];
  }

  hitTestControlPoint(worldX: number, worldY: number, viewport: Viewport): ControlPointType | null {
    const points = this.getControlPoints(viewport);
    const hitSize = 10 / (viewport.scale || 1);
    for (const p of points) {
      if (Math.abs(worldX - p.x) <= hitSize && Math.abs(worldY - p.y) <= hitSize) {
        return p.type;
      }
    }
    return null;
  }

  protected static deserialize(_data: SerializedShape): BaseShape {
    throw new Error('Must be implemented by subclass');
  }
}
