import type {
  Shape as ShapeData,
  PenShape as PenShapeData,
  RectangleShape as RectangleShapeData,
  CircleShape as CircleShapeData,
  LineShape as LineShapeData,
  TextShape as TextShapeData,
  Viewport,
  Point,
  ControlPointType,
} from '../types';
import { BaseShape, Bounds } from './BaseShape';

const applyTransform = (
  ctx: CanvasRenderingContext2D,
  data: ShapeData,
  viewport: Viewport
) => {
  const s = viewport.scale;
  const ox = viewport.offsetX;
  const oy = viewport.offsetY;
  ctx.strokeStyle = data.strokeColor;
  ctx.fillStyle = data.fillColor;
  ctx.lineWidth = data.strokeWidth * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  return { s, ox, oy };
};

const calcNewBounds = (
  cp: ControlPointType,
  startBounds: Bounds,
  newPoint: Point
): Bounds => {
  let nx = startBounds.x, ny = startBounds.y, nw = startBounds.width, nh = startBounds.height;
  switch (cp) {
    case 'nw':
      nx = Math.min(startBounds.x + startBounds.width - 5, newPoint.x);
      ny = Math.min(startBounds.y + startBounds.height - 5, newPoint.y);
      nw = Math.max(5, startBounds.x + startBounds.width - nx);
      nh = Math.max(5, startBounds.y + startBounds.height - ny);
      break;
    case 'n':
      ny = Math.min(startBounds.y + startBounds.height - 5, newPoint.y);
      nh = Math.max(5, startBounds.y + startBounds.height - ny);
      break;
    case 'ne':
      ny = Math.min(startBounds.y + startBounds.height - 5, newPoint.y);
      nw = Math.max(5, newPoint.x - startBounds.x);
      nh = Math.max(5, startBounds.y + startBounds.height - ny);
      break;
    case 'e':
      nw = Math.max(5, newPoint.x - startBounds.x);
      break;
    case 'se':
      nw = Math.max(5, newPoint.x - startBounds.x);
      nh = Math.max(5, newPoint.y - startBounds.y);
      break;
    case 's':
      nh = Math.max(5, newPoint.y - startBounds.y);
      break;
    case 'sw':
      nx = Math.min(startBounds.x + startBounds.width - 5, newPoint.x);
      nw = Math.max(5, startBounds.x + startBounds.width - nx);
      nh = Math.max(5, newPoint.y - startBounds.y);
      break;
    case 'w':
      nx = Math.min(startBounds.x + startBounds.width - 5, newPoint.x);
      nw = Math.max(5, startBounds.x + startBounds.width - nx);
      break;
  }
  return { x: nx, y: ny, width: nw, height: nh };
};

export class RectangleShape extends BaseShape<RectangleShapeData> {
  draw(ctx: CanvasRenderingContext2D, viewport: Viewport) {
    if (this._data.hidden) return;
    ctx.save();
    ctx.globalAlpha = this._data.opacity;
    const { s, ox, oy } = applyTransform(ctx, this._data, viewport);
    const x = this._data.x * s + ox;
    const y = this._data.y * s + oy;
    const w = this._data.width * s;
    const h = this._data.height * s;
    if (this._data.fillColor !== 'transparent') {
      ctx.fillRect(x, y, w, h);
    }
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  hitTest(x: number, y: number): boolean {
    if (this._data.hidden || this._data.locked) return false;
    const d = this._data;
    return x >= d.x && x <= d.x + d.width && y >= d.y && y <= d.y + d.height;
  }

  getBounds(): Bounds {
    return { x: this._data.x, y: this._data.y, width: this._data.width, height: this._data.height };
  }

  getAnchor(): Point {
    return { x: this._data.x, y: this._data.y };
  }

  moveTo(nx: number, ny: number) {
    this._data.x = nx;
    this._data.y = ny;
  }

  moveBy(dx: number, dy: number) {
    this._data.x += dx;
    this._data.y += dy;
  }

  resize(cp: ControlPointType, newPt: Point, _start: Bounds) {
    const nb = calcNewBounds(cp, this.getBounds(), newPt);
    this._data.x = nb.x;
    this._data.y = nb.y;
    this._data.width = nb.width;
    this._data.height = nb.height;
  }

  serialize(): RectangleShapeData {
    return { ...this._data };
  }

  static deserialize(data: RectangleShapeData): RectangleShape {
    return new RectangleShape({ ...data });
  }
}

export class CircleShape extends BaseShape<CircleShapeData> {
  draw(ctx: CanvasRenderingContext2D, viewport: Viewport) {
    if (this._data.hidden) return;
    ctx.save();
    ctx.globalAlpha = this._data.opacity;
    const { s, ox, oy } = applyTransform(ctx, this._data, viewport);
    const cx = (this._data.x + this._data.width / 2) * s + ox;
    const cy = (this._data.y + this._data.height / 2) * s + oy;
    const rx = Math.abs(this._data.width / 2) * s;
    const ry = Math.abs(this._data.height / 2) * s;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    if (this._data.fillColor !== 'transparent') ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  hitTest(x: number, y: number): boolean {
    if (this._data.hidden || this._data.locked) return false;
    const d = this._data;
    const cx = d.x + d.width / 2;
    const cy = d.y + d.height / 2;
    const rx = Math.abs(d.width / 2);
    const ry = Math.abs(d.height / 2);
    if (rx === 0 || ry === 0) return false;
    return ((x - cx) ** 2) / (rx * rx) + ((y - cy) ** 2) / (ry * ry) <= 1;
  }

  getBounds(): Bounds {
    return { x: this._data.x, y: this._data.y, width: this._data.width, height: this._data.height };
  }

  getAnchor(): Point {
    return { x: this._data.x, y: this._data.y };
  }

  moveTo(nx: number, ny: number) {
    this._data.x = nx;
    this._data.y = ny;
  }

  moveBy(dx: number, dy: number) {
    this._data.x += dx;
    this._data.y += dy;
  }

  resize(cp: ControlPointType, newPt: Point, _start: Bounds) {
    const nb = calcNewBounds(cp, this.getBounds(), newPt);
    this._data.x = nb.x;
    this._data.y = nb.y;
    this._data.width = nb.width;
    this._data.height = nb.height;
  }

  serialize(): CircleShapeData {
    return { ...this._data };
  }

  static deserialize(data: CircleShapeData): CircleShape {
    return new CircleShape({ ...data });
  }
}

export class LineShape extends BaseShape<LineShapeData> {
  private static _dist(px: number, py: number, p1: Point, p2: Point): number {
    const dx = p2.x - p1.x, dy = p2.y - p1.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len === 0) return Math.hypot(px - p1.x, py - p1.y);
    let t = ((px - p1.x) * dx + (py - p1.y) * dy) / (len * len);
    t = Math.max(0, Math.min(1, t));
    const cx = p1.x + t * dx, cy = p1.y + t * dy;
    return Math.hypot(px - cx, py - cy);
  }

  draw(ctx: CanvasRenderingContext2D, viewport: Viewport) {
    if (this._data.hidden) return;
    ctx.save();
    ctx.globalAlpha = this._data.opacity;
    const { s, ox, oy } = applyTransform(ctx, this._data, viewport);
    ctx.beginPath();
    ctx.moveTo(this._data.startPoint.x * s + ox, this._data.startPoint.y * s + oy);
    ctx.lineTo(this._data.endPoint.x * s + ox, this._data.endPoint.y * s + oy);
    ctx.stroke();
    ctx.restore();
  }

  hitTest(x: number, y: number): boolean {
    if (this._data.hidden || this._data.locked) return false;
    const dist = LineShape._dist(x, y, this._data.startPoint, this._data.endPoint);
    return dist <= 5 + this._data.strokeWidth / 2;
  }

  getBounds(): Bounds {
    return {
      x: Math.min(this._data.startPoint.x, this._data.endPoint.x),
      y: Math.min(this._data.startPoint.y, this._data.endPoint.y),
      width: Math.abs(this._data.endPoint.x - this._data.startPoint.x),
      height: Math.abs(this._data.endPoint.y - this._data.startPoint.y),
    };
  }

  getAnchor(): Point {
    return { x: this._data.startPoint.x, y: this._data.startPoint.y };
  }

  moveTo(nx: number, ny: number) {
    const dx = nx - this._data.startPoint.x;
    const dy = ny - this._data.startPoint.y;
    this.moveBy(dx, dy);
  }

  moveBy(dx: number, dy: number) {
    this._data.startPoint = { x: this._data.startPoint.x + dx, y: this._data.startPoint.y + dy };
    this._data.endPoint = { x: this._data.endPoint.x + dx, y: this._data.endPoint.y + dy };
    this._data.x += dx;
    this._data.y += dy;
  }

  resize(cp: ControlPointType, newPt: Point, start: Bounds) {
    const nb = calcNewBounds(cp, start, newPt);
    const rx = start.width === 0 ? 1 : nb.width / start.width;
    const ry = start.height === 0 ? 1 : nb.height / start.height;
    const newStart = {
      x: nb.x + (this._data.startPoint.x - start.x) * rx,
      y: nb.y + (this._data.startPoint.y - start.y) * ry,
    };
    const newEnd = {
      x: nb.x + (this._data.endPoint.x - start.x) * rx,
      y: nb.y + (this._data.endPoint.y - start.y) * ry,
    };
    this._data.startPoint = newStart;
    this._data.endPoint = newEnd;
    const b = this.getBounds();
    this._data.x = b.x;
    this._data.y = b.y;
    this._data.width = b.width;
    this._data.height = b.height;
  }

  serialize(): LineShapeData {
    return { ...this._data, startPoint: { ...this._data.startPoint }, endPoint: { ...this._data.endPoint } };
  }

  static deserialize(data: LineShapeData): LineShape {
    return new LineShape({ ...data, startPoint: { ...data.startPoint }, endPoint: { ...data.endPoint } });
  }
}

export class PenShape extends BaseShape<PenShapeData> {
  draw(ctx: CanvasRenderingContext2D, viewport: Viewport) {
    if (this._data.hidden) return;
    ctx.save();
    ctx.globalAlpha = this._data.opacity;
    const { s, ox, oy } = applyTransform(ctx, this._data, viewport);
    const pts = this._data.points;
    if (pts.length < 2) {
      const p = pts[0];
      ctx.beginPath();
      ctx.arc(p.x * s + ox, p.y * s + oy, (this._data.strokeWidth * s) / 2, 0, Math.PI * 2);
      ctx.fillStyle = this._data.strokeColor;
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(pts[0].x * s + ox, pts[0].y * s + oy);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x * s + ox, pts[i].y * s + oy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  hitTest(x: number, y: number): boolean {
    if (this._data.hidden || this._data.locked) return false;
    const hit = 5 + this._data.strokeWidth / 2;
    for (const p of this._data.points) {
      if (Math.hypot(x - p.x, y - p.y) <= hit) return true;
    }
    return false;
  }

  getBounds(): Bounds {
    if (this._data.points.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
    const xs = this._data.points.map(p => p.x);
    const ys = this._data.points.map(p => p.y);
    return {
      x: Math.min(...xs),
      y: Math.min(...ys),
      width: Math.max(...xs) - Math.min(...xs),
      height: Math.max(...ys) - Math.min(...ys),
    };
  }

  getAnchor(): Point {
    return this._data.points[0] ?? { x: this._data.x, y: this._data.y };
  }

  moveTo(nx: number, ny: number) {
    const anchor = this.getAnchor();
    const dx = nx - anchor.x;
    const dy = ny - anchor.y;
    this.moveBy(dx, dy);
  }

  moveBy(dx: number, dy: number) {
    this._data.points = this._data.points.map(p => ({ x: p.x + dx, y: p.y + dy }));
    this._data.x += dx;
    this._data.y += dy;
  }

  resize(cp: ControlPointType, newPt: Point, start: Bounds) {
    const nb = calcNewBounds(cp, start, newPt);
    const sx = start.width === 0 ? 1 : nb.width / start.width;
    const sy = start.height === 0 ? 1 : nb.height / start.height;
    this._data.points = this._data.points.map(p => ({
      x: nb.x + (p.x - start.x) * sx,
      y: nb.y + (p.y - start.y) * sy,
    }));
    this._data.x = nb.x;
    this._data.y = nb.y;
    this._data.width = nb.width;
    this._data.height = nb.height;
  }

  serialize(): PenShapeData {
    return { ...this._data, points: this._data.points.map(p => ({ ...p })) };
  }

  static deserialize(data: PenShapeData): PenShape {
    return new PenShape({ ...data, points: data.points.map(p => ({ ...p })) });
  }
}

export class TextShape extends BaseShape<TextShapeData> {
  draw(ctx: CanvasRenderingContext2D, viewport: Viewport) {
    if (this._data.hidden) return;
    ctx.save();
    ctx.globalAlpha = this._data.opacity;
    const { s, ox, oy } = applyTransform(ctx, this._data, viewport);
    ctx.font = `${this._data.fontSize * s}px sans-serif`;
    ctx.textBaseline = 'top';
    const x = this._data.x * s + ox;
    const y = this._data.y * s + oy;
    const w = this._data.width * s;
    const h = this._data.height * s;
    if (this._data.fillColor !== 'transparent') {
      ctx.fillStyle = this._data.fillColor;
      ctx.fillRect(x, y, w, h);
    }
    ctx.fillStyle = this._data.strokeColor;
    ctx.fillText(this._data.text, x, y);
    ctx.restore();
  }

  hitTest(x: number, y: number): boolean {
    if (this._data.hidden || this._data.locked) return false;
    return x >= this._data.x && x <= this._data.x + this._data.width && y >= this._data.y && y <= this._data.y + this._data.height;
  }

  getBounds(): Bounds {
    return { x: this._data.x, y: this._data.y, width: this._data.width, height: this._data.height };
  }

  getAnchor(): Point {
    return { x: this._data.x, y: this._data.y };
  }

  moveTo(nx: number, ny: number) {
    this._data.x = nx;
    this._data.y = ny;
  }

  moveBy(dx: number, dy: number) {
    this._data.x += dx;
    this._data.y += dy;
  }

  resize(cp: ControlPointType, newPt: Point, start: Bounds) {
    const nb = calcNewBounds(cp, start, newPt);
    this._data.x = nb.x;
    this._data.y = nb.y;
    this._data.width = Math.max(20, nb.width);
    this._data.height = Math.max(12, nb.height);
  }

  serialize(): TextShapeData {
    return { ...this._data };
  }

  static deserialize(data: TextShapeData): TextShape {
    return new TextShape({ ...data });
  }
}
