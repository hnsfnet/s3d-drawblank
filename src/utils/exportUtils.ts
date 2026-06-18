import type { Shape, Viewport, CanvasData } from '../types';

const getShapesBounds = (shapes: Shape[]) => {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const padding = 20;

  shapes.forEach((s) => {
    if (s.hidden) return;
    const sw = s.strokeWidth;
    if (s.type === 'line') {
      minX = Math.min(minX, s.startPoint.x - sw, s.endPoint.x - sw);
      minY = Math.min(minY, s.startPoint.y - sw, s.endPoint.y - sw);
      maxX = Math.max(maxX, s.startPoint.x + sw, s.endPoint.x + sw);
      maxY = Math.max(maxY, s.startPoint.y + sw, s.endPoint.y + sw);
    } else if (s.type === 'pen') {
      s.points.forEach((p) => {
        minX = Math.min(minX, p.x - sw);
        minY = Math.min(minY, p.y - sw);
        maxX = Math.max(maxX, p.x + sw);
        maxY = Math.max(maxY, p.y + sw);
      });
    } else {
      minX = Math.min(minX, s.x - sw);
      minY = Math.min(minY, s.y - sw);
      maxX = Math.max(maxX, s.x + s.width + sw);
      maxY = Math.max(maxY, s.y + s.height + sw);
    }
  });

  if (!isFinite(minX)) return { minX: 0, minY: 0, width: 800, height: 600 };

  return {
    minX: minX - padding,
    minY: minY - padding,
    width: maxX - minX + padding * 2,
    height: maxY - minY + padding * 2,
  };
};

const downloadFile = (content: string | Blob, filename: string, mimeType: string) => {
  let blob: Blob;
  if (typeof content === 'string') {
    blob = new Blob([content], { type: mimeType });
  } else {
    blob = content;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const exportToPNG = (shapes: Shape[], includeBackground: boolean = true) => {
  const bounds = getShapesBounds(shapes);
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = bounds.width * scale;
  canvas.height = bounds.height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(scale, scale);

  if (includeBackground) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, bounds.width, bounds.height);
  }

  const viewport: Viewport = {
    offsetX: -bounds.minX,
    offsetY: -bounds.minY,
    scale: 1,
  };

  shapes.forEach((shape) => {
    if (shape.hidden) return;
    ctx.save();
    ctx.globalAlpha = shape.opacity;
    ctx.strokeStyle = shape.strokeColor;
    ctx.fillStyle = shape.fillColor;
    ctx.lineWidth = shape.strokeWidth * viewport.scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (shape.type) {
      case 'pen':
        if (shape.points.length < 2) {
          ctx.beginPath();
          const p = shape.points[0];
          ctx.arc(p.x + viewport.offsetX, p.y + viewport.offsetY, shape.strokeWidth / 2, 0, Math.PI * 2);
          ctx.fillStyle = shape.strokeColor;
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(shape.points[0].x + viewport.offsetX, shape.points[0].y + viewport.offsetY);
          for (let i = 1; i < shape.points.length; i++) {
            ctx.lineTo(shape.points[i].x + viewport.offsetX, shape.points[i].y + viewport.offsetY);
          }
          ctx.stroke();
        }
        break;
      case 'rectangle':
        if (shape.fillColor !== 'transparent') {
          ctx.fillRect(shape.x + viewport.offsetX, shape.y + viewport.offsetY, shape.width, shape.height);
        }
        ctx.strokeRect(shape.x + viewport.offsetX, shape.y + viewport.offsetY, shape.width, shape.height);
        break;
      case 'circle': {
        const cx = shape.x + shape.width / 2 + viewport.offsetX;
        const cy = shape.y + shape.height / 2 + viewport.offsetY;
        const rx = Math.abs(shape.width / 2);
        const ry = Math.abs(shape.height / 2);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        if (shape.fillColor !== 'transparent') ctx.fill();
        ctx.stroke();
        break;
      }
      case 'line':
        ctx.beginPath();
        ctx.moveTo(shape.startPoint.x + viewport.offsetX, shape.startPoint.y + viewport.offsetY);
        ctx.lineTo(shape.endPoint.x + viewport.offsetX, shape.endPoint.y + viewport.offsetY);
        ctx.stroke();
        break;
      case 'text':
        ctx.font = `${shape.fontSize}px sans-serif`;
        ctx.textBaseline = 'top';
        if (shape.fillColor !== 'transparent') {
          ctx.fillStyle = shape.fillColor;
          ctx.fillRect(shape.x + viewport.offsetX, shape.y + viewport.offsetY, shape.width, shape.height);
        }
        ctx.fillStyle = shape.strokeColor;
        ctx.fillText(shape.text, shape.x + viewport.offsetX, shape.y + viewport.offsetY);
        break;
    }
    ctx.restore();
  });

  canvas.toBlob((blob) => {
    if (blob) {
      downloadFile(blob, `绘板-${Date.now()}.png`, 'image/png');
    }
  }, 'image/png');
};

export const exportToSVG = (shapes: Shape[], includeBackground: boolean = true) => {
  const bounds = getShapesBounds(shapes);
  const offsetX = -bounds.minX;
  const offsetY = -bounds.minY;

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${bounds.width}" height="${bounds.height}" viewBox="0 0 ${bounds.width} ${bounds.height}">`;

  if (includeBackground) {
    svg += `<rect x="0" y="0" width="${bounds.width}" height="${bounds.height}" fill="#ffffff"/>`;
  }

  shapes.forEach((shape) => {
    if (shape.hidden) return;
    const opacity = shape.opacity;
    const stroke = shape.strokeColor;
    const fill = shape.fillColor === 'transparent' ? 'none' : shape.fillColor;
    const sw = shape.strokeWidth;

    switch (shape.type) {
      case 'pen':
        if (shape.points.length >= 2) {
          const d = shape.points
            .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x + offsetX} ${p.y + offsetY}`)
            .join(' ');
          svg += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;
        } else if (shape.points.length === 1) {
          const p = shape.points[0];
          svg += `<circle cx="${p.x + offsetX}" cy="${p.y + offsetY}" r="${sw / 2}" fill="${stroke}" opacity="${opacity}"/>`;
        }
        break;
      case 'rectangle':
        svg += `<rect x="${shape.x + offsetX}" y="${shape.y + offsetY}" width="${shape.width}" height="${shape.height}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"/>`;
        break;
      case 'circle': {
        const cx = shape.x + shape.width / 2 + offsetX;
        const cy = shape.y + shape.height / 2 + offsetY;
        const rx = Math.abs(shape.width / 2);
        const ry = Math.abs(shape.height / 2);
        svg += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"/>`;
        break;
      }
      case 'line':
        svg += `<line x1="${shape.startPoint.x + offsetX}" y1="${shape.startPoint.y + offsetY}" x2="${shape.endPoint.x + offsetX}" y2="${shape.endPoint.y + offsetY}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" opacity="${opacity}"/>`;
        break;
      case 'text':
        if (fill !== 'none') {
          svg += `<rect x="${shape.x + offsetX}" y="${shape.y + offsetY}" width="${shape.width}" height="${shape.height}" fill="${fill}" opacity="${opacity}"/>`;
        }
        svg += `<text x="${shape.x + offsetX}" y="${shape.y + offsetY}" font-family="sans-serif" font-size="${shape.fontSize}" fill="${stroke}" opacity="${opacity}">${shape.text}</text>`;
        break;
    }
  });

  svg += '</svg>';
  downloadFile(svg, `绘板-${Date.now()}.svg`, 'image/svg+xml');
};

export const exportToJSON = (shapes: Shape[], viewport: Viewport) => {
  const data: CanvasData = { shapes, viewport };
  const json = JSON.stringify(data, null, 2);
  downloadFile(json, `绘板-${Date.now()}.json`, 'application/json');
};

export const importFromJSON = (file: File): Promise<CanvasData> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string) as CanvasData;
        if (data && Array.isArray(data.shapes)) {
          resolve(data);
        } else {
          reject(new Error('无效的画布文件格式'));
        }
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsText(file);
  });
};
