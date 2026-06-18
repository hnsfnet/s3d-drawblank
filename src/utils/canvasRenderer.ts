import type { Shape, Viewport, Point } from '../types';

export const screenToWorld = (screenX: number, screenY: number, viewport: Viewport): Point => ({
  x: (screenX - viewport.offsetX) / viewport.scale,
  y: (screenY - viewport.offsetY) / viewport.scale,
});

export const worldToScreen = (worldX: number, worldY: number, viewport: Viewport): Point => ({
  x: worldX * viewport.scale + viewport.offsetX,
  y: worldY * viewport.scale + viewport.offsetY,
});

export const drawShape = (ctx: CanvasRenderingContext2D, shape: Shape, viewport: Viewport) => {
  if (shape.hidden) return;

  ctx.save();
  ctx.globalAlpha = shape.opacity;
  ctx.strokeStyle = shape.strokeColor;
  ctx.fillStyle = shape.fillColor;
  ctx.lineWidth = shape.strokeWidth * viewport.scale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const scale = viewport.scale;
  const offsetX = viewport.offsetX;
  const offsetY = viewport.offsetY;

  switch (shape.type) {
    case 'pen':
      if (shape.points.length < 2) {
        ctx.beginPath();
        const p = shape.points[0];
        ctx.arc(p.x * scale + offsetX, p.y * scale + offsetY, (shape.strokeWidth * scale) / 2, 0, Math.PI * 2);
        ctx.fillStyle = shape.strokeColor;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(shape.points[0].x * scale + offsetX, shape.points[0].y * scale + offsetY);
        for (let i = 1; i < shape.points.length; i++) {
          ctx.lineTo(shape.points[i].x * scale + offsetX, shape.points[i].y * scale + offsetY);
        }
        ctx.stroke();
      }
      break;

    case 'rectangle':
      if (shape.fillColor !== 'transparent') {
        ctx.fillRect(shape.x * scale + offsetX, shape.y * scale + offsetY, shape.width * scale, shape.height * scale);
      }
      ctx.strokeRect(shape.x * scale + offsetX, shape.y * scale + offsetY, shape.width * scale, shape.height * scale);
      break;

    case 'circle': {
      const cx = (shape.x + shape.width / 2) * scale + offsetX;
      const cy = (shape.y + shape.height / 2) * scale + offsetY;
      const rx = Math.abs(shape.width / 2) * scale;
      const ry = Math.abs(shape.height / 2) * scale;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      if (shape.fillColor !== 'transparent') {
        ctx.fill();
      }
      ctx.stroke();
      break;
    }

    case 'line':
      ctx.beginPath();
      ctx.moveTo(shape.startPoint.x * scale + offsetX, shape.startPoint.y * scale + offsetY);
      ctx.lineTo(shape.endPoint.x * scale + offsetX, shape.endPoint.y * scale + offsetY);
      ctx.stroke();
      break;

    case 'text':
      ctx.font = `${shape.fontSize * scale}px sans-serif`;
      ctx.textBaseline = 'top';
      if (shape.fillColor !== 'transparent') {
        ctx.fillStyle = shape.fillColor;
        ctx.fillRect(shape.x * scale + offsetX, shape.y * scale + offsetY, shape.width * scale, shape.height * scale);
      }
      ctx.fillStyle = shape.strokeColor;
      ctx.fillText(shape.text, shape.x * scale + offsetX, shape.y * scale + offsetY);
      break;
  }

  ctx.restore();
};

export const drawSelection = (
  ctx: CanvasRenderingContext2D,
  shape: Shape,
  viewport: Viewport
) => {
  if (shape.hidden) return;

  ctx.save();
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 1 * viewport.scale;
  ctx.setLineDash([5 * viewport.scale, 5 * viewport.scale]);

  let x: number, y: number, w: number, h: number;

  if (shape.type === 'line') {
    x = Math.min(shape.startPoint.x, shape.endPoint.x);
    y = Math.min(shape.startPoint.y, shape.endPoint.y);
    w = Math.abs(shape.endPoint.x - shape.startPoint.x);
    h = Math.abs(shape.endPoint.y - shape.startPoint.y);
  } else if (shape.type === 'pen') {
    const xs = shape.points.map((p) => p.x);
    const ys = shape.points.map((p) => p.y);
    x = Math.min(...xs);
    y = Math.min(...ys);
    w = Math.max(...xs) - x;
    h = Math.max(...ys) - y;
  } else {
    x = shape.x;
    y = shape.y;
    w = shape.width;
    h = shape.height;
  }

  const padding = 8;
  const scale = viewport.scale;
  const ox = viewport.offsetX;
  const oy = viewport.offsetY;

  const rectX = (x - padding) * scale + ox;
  const rectY = (y - padding) * scale + oy;
  const rectW = (w + padding * 2) * scale;
  const rectH = (h + padding * 2) * scale;

  ctx.strokeRect(rectX, rectY, rectW, rectH);

  ctx.setLineDash([]);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 1 * viewport.scale;

  const handleSize = 8 * viewport.scale;
  const handles = [
    { x: rectX, y: rectY },
    { x: rectX + rectW / 2, y: rectY },
    { x: rectX + rectW, y: rectY },
    { x: rectX + rectW, y: rectY + rectH / 2 },
    { x: rectX + rectW, y: rectY + rectH },
    { x: rectX + rectW / 2, y: rectY + rectH },
    { x: rectX, y: rectY + rectH },
    { x: rectX, y: rectY + rectH / 2 },
  ];

  handles.forEach((handle) => {
    ctx.fillRect(handle.x - handleSize / 2, handle.y - handleSize / 2, handleSize, handleSize);
    ctx.strokeRect(handle.x - handleSize / 2, handle.y - handleSize / 2, handleSize, handleSize);
  });

  ctx.restore();
};

export const drawGrid = (ctx: CanvasRenderingContext2D, viewport: Viewport, width: number, height: number) => {
  ctx.save();
  ctx.strokeStyle = '#f0f0f0';
  ctx.lineWidth = 1;

  const gridSize = 50 * viewport.scale;
  const offsetX = viewport.offsetX % gridSize;
  const offsetY = viewport.offsetY % gridSize;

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

  ctx.restore();
};

export const hitTest = (x: number, y: number, shape: Shape): boolean => {
  if (shape.hidden || shape.locked) return false;

  switch (shape.type) {
    case 'pen': {
      const hitRadius = 5 + shape.strokeWidth / 2;
      for (let i = 0; i < shape.points.length; i++) {
        const p = shape.points[i];
        const dist = Math.sqrt((x - p.x) ** 2 + (y - p.y) ** 2);
        if (dist <= hitRadius) return true;
      }
      return false;
    }
    case 'rectangle':
      return x >= shape.x && x <= shape.x + shape.width && y >= shape.y && y <= shape.y + shape.height;
    case 'circle': {
      const cx = shape.x + shape.width / 2;
      const cy = shape.y + shape.height / 2;
      const rx = Math.abs(shape.width / 2);
      const ry = Math.abs(shape.height / 2);
      if (rx === 0 || ry === 0) return false;
      return ((x - cx) ** 2) / (rx * rx) + ((y - cy) ** 2) / (ry * ry) <= 1;
    }
    case 'line': {
      const dist = pointToLineDistance(x, y, shape.startPoint, shape.endPoint);
      return dist <= 5 + shape.strokeWidth / 2;
    }
    case 'text':
      return x >= shape.x && x <= shape.x + shape.width && y >= shape.y && y <= shape.y + shape.height;
  }
};

const pointToLineDistance = (px: number, py: number, p1: Point, p2: Point): number => {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len === 0) return Math.sqrt((px - p1.x) ** 2 + (py - p1.y) ** 2);
  let t = ((px - p1.x) * dx + (py - p1.y) * dy) / (len * len);
  t = Math.max(0, Math.min(1, t));
  const cx = p1.x + t * dx;
  const cy = p1.y + t * dy;
  return Math.sqrt((px - cx) ** 2 + (py - cy) ** 2);
};

export type ControlPointType = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export const getControlPoints = (shape: Shape, viewport: Viewport) => {
  let x: number, y: number, w: number, h: number;

  if (shape.type === 'line') {
    x = Math.min(shape.startPoint.x, shape.endPoint.x);
    y = Math.min(shape.startPoint.y, shape.endPoint.y);
    w = Math.abs(shape.endPoint.x - shape.startPoint.x);
    h = Math.abs(shape.endPoint.y - shape.startPoint.y);
  } else if (shape.type === 'pen') {
    const xs = shape.points.map((p) => p.x);
    const ys = shape.points.map((p) => p.y);
    x = Math.min(...xs);
    y = Math.min(...ys);
    w = Math.max(...xs) - x;
    h = Math.max(...ys) - y;
  } else {
    x = shape.x;
    y = shape.y;
    w = shape.width;
    h = shape.height;
  }

  const padding = 8;
  const rx = x - padding;
  const ry = y - padding;
  const rw = w + padding * 2;
  const rh = h + padding * 2;

  return [
    { type: 'nw' as ControlPointType, x: rx, y: ry },
    { type: 'n' as ControlPointType, x: rx + rw / 2, y: ry },
    { type: 'ne' as ControlPointType, x: rx + rw, y: ry },
    { type: 'e' as ControlPointType, x: rx + rw, y: ry + rh / 2 },
    { type: 'se' as ControlPointType, x: rx + rw, y: ry + rh },
    { type: 's' as ControlPointType, x: rx + rw / 2, y: ry + rh },
    { type: 'sw' as ControlPointType, x: rx, y: ry + rh },
    { type: 'w' as ControlPointType, x: rx, y: ry + rh / 2 },
  ];
};

export const hitTestControlPoint = (
  worldX: number,
  worldY: number,
  shape: Shape,
  viewport: Viewport
): ControlPointType | null => {
  const points = getControlPoints(shape, viewport);
  const hitSize = 10 / viewport.scale;

  for (const p of points) {
    if (Math.abs(worldX - p.x) <= hitSize && Math.abs(worldY - p.y) <= hitSize) {
      return p.type;
    }
  }
  return null;
};
