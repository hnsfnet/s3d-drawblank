import { useEffect, useRef, useState, useCallback } from 'react';
import { useCanvasStore, createNewShape } from '../store';
import type { Shape, Point } from '../types';
import {
  screenToWorld,
  drawShape,
  drawSelection,
  drawGrid,
  hitTest,
  hitTestControlPoint,
  ControlPointType,
} from '../utils/canvasRenderer';

type DragMode =
  | { type: 'none' }
  | { type: 'panning' }
  | {
      type: 'drawing';
      shape: Shape;
      startX?: number;
      startY?: number;
      startPoint?: Point;
    }
  | { type: 'moving'; shapeId: string; offsetX: number; offsetY: number }
  | { type: 'resizing'; shapeId: string; controlPoint: ControlPointType; startBounds: ShapeBounds; startPoint: Point };

interface ShapeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const Canvas = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragMode, setDragMode] = useState<DragMode>({ type: 'none' });
  const [isPanning, setIsPanning] = useState(false);
  const textInputRef = useRef<HTMLInputElement>(null);
  const [textInputPos, setTextInputPos] = useState<{ x: number; y: number; width: number; height: number } | null>(null);

  const {
    shapes,
    selectedId,
    currentTool,
    strokeColor,
    fillColor,
    strokeWidth,
    viewport,
    editingTextId,
    setViewport,
    setSelectedId,
    setEditingTextId,
    addShape,
    updateShape,
    moveShape,
    setShapeAbsolutePosition,
    pushHistory,
    saveToStorage,
  } = useCanvasStore();

  const selectedShape = shapes.find((s) => s.id === selectedId) || null;
  const editingTextShape = shapes.find((s) => s.id === editingTextId) || null;

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = container.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
    }
  }, []);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);

    drawGrid(ctx, viewport, rect.width, rect.height);

    shapes.forEach((shape) => {
      drawShape(ctx, shape, viewport);
    });

    if (selectedShape && dragMode.type !== 'drawing') {
      drawSelection(ctx, selectedShape, viewport);
    }

    if (dragMode.type === 'drawing') {
      drawShape(ctx, dragMode.shape, viewport);
    }
  }, [shapes, selectedShape, viewport, dragMode]);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [resizeCanvas]);

  useEffect(() => {
    render();
  }, [render]);

  useEffect(() => {
    const interval = setInterval(() => {
      saveToStorage();
    }, 5000);
    return () => clearInterval(interval);
  }, [saveToStorage]);

  const getWorldPoint = (e: React.MouseEvent): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return screenToWorld(e.clientX - rect.left, e.clientY - rect.top, viewport);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const worldPoint = getWorldPoint(e);
    const rect = canvasRef.current!.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;

    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      setIsPanning(true);
      setDragMode({ type: 'panning' });
      return;
    }

    if (currentTool === 'select') {
      if (selectedShape) {
        const cp = hitTestControlPoint(worldPoint.x, worldPoint.y, selectedShape, viewport);
        if (cp) {
          setDragMode({
            type: 'resizing',
            shapeId: selectedShape.id,
            controlPoint: cp,
            startBounds: getShapeBounds(selectedShape),
            startPoint: worldPoint,
          });
          return;
        }
      }

      for (let i = shapes.length - 1; i >= 0; i--) {
        if (hitTest(worldPoint.x, worldPoint.y, shapes[i])) {
          setSelectedId(shapes[i].id);
          let anchorX = shapes[i].x;
          let anchorY = shapes[i].y;
          if (shapes[i].type === 'line') {
            anchorX = shapes[i].startPoint.x;
            anchorY = shapes[i].startPoint.y;
          } else if (shapes[i].type === 'pen') {
            anchorX = shapes[i].points[0]?.x ?? shapes[i].x;
            anchorY = shapes[i].points[0]?.y ?? shapes[i].y;
          }
          setDragMode({
            type: 'moving',
            shapeId: shapes[i].id,
            offsetX: worldPoint.x - anchorX,
            offsetY: worldPoint.y - anchorY,
          });
          return;
        }
      }

      setSelectedId(null);
      setIsPanning(true);
      setDragMode({ type: 'panning' });
      return;
    }

    if (currentTool === 'text') {
      const textShape = createNewShape('text', worldPoint, { strokeColor, fillColor, strokeWidth });
      addShape(textShape);
      showTextEditor(textShape);
      return;
    }

    if (['pen', 'rectangle', 'circle', 'line', 'eraser'].includes(currentTool)) {
      const toolType = currentTool === 'eraser' ? 'pen' : currentTool;
      const newShape = createNewShape(toolType, worldPoint, {
        strokeColor: currentTool === 'eraser' ? '#ffffff' : strokeColor,
        fillColor,
        strokeWidth: currentTool === 'eraser' ? strokeWidth * 3 : strokeWidth,
      });
      if (toolType === 'rectangle' || toolType === 'circle') {
        setDragMode({
          type: 'drawing',
          shape: newShape,
          startX: worldPoint.x,
          startY: worldPoint.y,
        });
      } else if (toolType === 'line') {
        setDragMode({
          type: 'drawing',
          shape: newShape,
          startPoint: worldPoint,
        });
      } else {
        setDragMode({ type: 'drawing', shape: newShape });
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const worldPoint = getWorldPoint(e);
    const rect = canvasRef.current!.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;

    if (dragMode.type === 'panning') {
      const movementX = e.movementX;
      const movementY = e.movementY;
      setViewport({
        ...viewport,
        offsetX: viewport.offsetX + movementX,
        offsetY: viewport.offsetY + movementY,
      });
      return;
    }

    if (dragMode.type === 'drawing') {
      const shape = dragMode.shape;

      if (shape.type === 'pen') {
        setDragMode({ type: 'drawing', shape: { ...shape, points: [...shape.points, worldPoint] } });
      } else if (shape.type === 'rectangle' || shape.type === 'circle') {
        const startX = dragMode.startX!;
        const startY = dragMode.startY!;
        const newX = Math.min(startX, worldPoint.x);
        const newY = Math.min(startY, worldPoint.y);
        const newW = Math.abs(worldPoint.x - startX);
        const newH = Math.abs(worldPoint.y - startY);
        setDragMode({
          type: 'drawing',
          shape: { ...shape, x: newX, y: newY, width: newW, height: newH },
          startX,
          startY,
        });
      } else if (shape.type === 'line') {
        const startPoint = dragMode.startPoint!;
        const newX = Math.min(startPoint.x, worldPoint.x);
        const newY = Math.min(startPoint.y, worldPoint.y);
        const newW = Math.abs(worldPoint.x - startPoint.x);
        const newH = Math.abs(worldPoint.y - startPoint.y);
        setDragMode({
          type: 'drawing',
          shape: { ...shape, endPoint: worldPoint, x: newX, y: newY, width: newW, height: newH } as Shape,
          startPoint,
        });
      }
      return;
    }

    if (dragMode.type === 'moving') {
      const newAnchorX = worldPoint.x - dragMode.offsetX;
      const newAnchorY = worldPoint.y - dragMode.offsetY;
      setShapeAbsolutePosition(dragMode.shapeId, newAnchorX, newAnchorY);
      return;
    }

    if (dragMode.type === 'resizing') {
      resizeShape(dragMode, worldPoint);
      return;
    }
  };

  const handleMouseUp = () => {
    if (dragMode.type === 'drawing') {
      addShape(dragMode.shape);
    } else if (dragMode.type === 'moving' || dragMode.type === 'resizing') {
      pushHistory();
    }
    setIsPanning(false);
    setDragMode({ type: 'none' });
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const rect = canvasRef.current!.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const delta = -e.deltaY * 0.001;
    const newScale = Math.min(Math.max(viewport.scale * (1 + delta), 0.1), 5);
    const scaleFactor = newScale / viewport.scale;

    setViewport({
      offsetX: mouseX - (mouseX - viewport.offsetX) * scaleFactor,
      offsetY: mouseY - (mouseY - viewport.offsetY) * scaleFactor,
      scale: newScale,
    });
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (currentTool !== 'select') return;
    const worldPoint = getWorldPoint(e);

    for (let i = shapes.length - 1; i >= 0; i--) {
      const shape = shapes[i];
      if (shape.type === 'text' && hitTest(worldPoint.x, worldPoint.y, shape)) {
        setEditingTextId(shape.id);
        showTextEditor(shape);
        return;
      }
    }
  };

  const showTextEditor = (shape: Shape) => {
    if (shape.type !== 'text') return;
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = shape.x * viewport.scale + viewport.offsetX;
    const y = shape.y * viewport.scale + viewport.offsetY;
    const w = Math.max(shape.width * viewport.scale, 100);
    const h = shape.height * viewport.scale + 8;
    setTextInputPos({ x, y, width: w, height: h });
    setTimeout(() => {
      if (textInputRef.current) {
        textInputRef.current.value = shape.text;
        textInputRef.current.focus();
        textInputRef.current.select();
      }
    }, 0);
  };

  const hideTextEditor = () => {
    if (textInputRef.current && editingTextShape) {
      const newText = textInputRef.current.value || '文本';
      const ctx = document.createElement('canvas').getContext('2d')!;
      ctx.font = `${editingTextShape.fontSize}px sans-serif`;
      const metrics = ctx.measureText(newText);
      updateShape(editingTextShape.id, {
        text: newText,
        width: metrics.width + 10,
        height: editingTextShape.fontSize + 8,
      } as Partial<Shape>);
      pushHistory();
    }
    setTextInputPos(null);
    setEditingTextId(null);
  };

  const getShapeBounds = (shape: Shape): ShapeBounds => {
    if (shape.type === 'line') {
      return {
        x: Math.min(shape.startPoint.x, shape.endPoint.x),
        y: Math.min(shape.startPoint.y, shape.endPoint.y),
        width: Math.abs(shape.endPoint.x - shape.startPoint.x),
        height: Math.abs(shape.endPoint.y - shape.startPoint.y),
      };
    }
    if (shape.type === 'pen') {
      const xs = shape.points.map((p) => p.x);
      const ys = shape.points.map((p) => p.y);
      return {
        x: Math.min(...xs),
        y: Math.min(...ys),
        width: Math.max(...xs) - Math.min(...xs),
        height: Math.max(...ys) - Math.min(...ys),
      };
    }
    return { x: shape.x, y: shape.y, width: shape.width, height: shape.height };
  };

  const resizeShape = (drag: Extract<DragMode, { type: 'resizing' }>, worldPoint: Point) => {
    const shape = shapes.find((s) => s.id === drag.shapeId);
    if (!shape) return;

    const dx = worldPoint.x - drag.startPoint.x;
    const dy = worldPoint.y - drag.startPoint.y;
    const bounds = drag.startBounds;

    let newX = bounds.x;
    let newY = bounds.y;
    let newW = bounds.width;
    let newH = bounds.height;

    switch (drag.controlPoint) {
      case 'nw':
        newX = bounds.x + dx;
        newY = bounds.y + dy;
        newW = bounds.width - dx;
        newH = bounds.height - dy;
        break;
      case 'n':
        newY = bounds.y + dy;
        newH = bounds.height - dy;
        break;
      case 'ne':
        newY = bounds.y + dy;
        newW = bounds.width + dx;
        newH = bounds.height - dy;
        break;
      case 'e':
        newW = bounds.width + dx;
        break;
      case 'se':
        newW = bounds.width + dx;
        newH = bounds.height + dy;
        break;
      case 's':
        newH = bounds.height + dy;
        break;
      case 'sw':
        newX = bounds.x + dx;
        newW = bounds.width - dx;
        newH = bounds.height + dy;
        break;
      case 'w':
        newX = bounds.x + dx;
        newW = bounds.width - dx;
        break;
    }

    if (newW < 5) {
      newX = bounds.x + bounds.width - 5;
      newW = 5;
    }
    if (newH < 5) {
      newY = bounds.y + bounds.height - 5;
      newH = 5;
    }

    if (shape.type === 'pen') {
      const scaleX = newW / bounds.width;
      const scaleY = newH / bounds.height;
      const newPoints = shape.points.map((p) => ({
        x: newX + (p.x - bounds.x) * scaleX,
        y: newY + (p.y - bounds.y) * scaleY,
      }));
      updateShape(shape.id, { points: newPoints, x: newX, y: newY, width: newW, height: newH } as Partial<Shape>);
    } else if (shape.type === 'line') {
      const scaleX = newW / bounds.width;
      const scaleY = newH / bounds.height;
      const newStart = {
        x: newX + (shape.startPoint.x - bounds.x) * scaleX,
        y: newY + (shape.startPoint.y - bounds.y) * scaleY,
      };
      const newEnd = {
        x: newX + (shape.endPoint.x - bounds.x) * scaleX,
        y: newY + (shape.endPoint.y - bounds.y) * scaleY,
      };
      updateShape(shape.id, {
        startPoint: newStart,
        endPoint: newEnd,
        x: newX,
        y: newY,
        width: newW,
        height: newH,
      } as Partial<Shape>);
    } else {
      updateShape(shape.id, { x: newX, y: newY, width: newW, height: newH });
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          useCanvasStore.getState().redo();
        } else {
          useCanvasStore.getState().undo();
        }
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedId && !editingTextId && document.activeElement?.tagName !== 'INPUT') {
          useCanvasStore.getState().deleteShape(selectedId);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, editingTextId]);

  const cursorClass =
    isPanning || dragMode.type === 'panning'
      ? 'panning'
      : currentTool === 'select'
      ? 'selecting'
      : '';

  return (
    <div
      ref={containerRef}
      className={`canvas-container relative flex-1 bg-gray-100 overflow-hidden ${cursorClass}`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      onDoubleClick={handleDoubleClick}
    >
      <canvas ref={canvasRef} className="absolute top-0 left-0" />
      {textInputPos && (
        <input
          ref={textInputRef}
          type="text"
          className="absolute border border-blue-500 outline-none bg-white shadow-sm px-1"
          style={{
            left: textInputPos.x,
            top: textInputPos.y,
            width: textInputPos.width,
            height: textInputPos.height,
            fontSize: editingTextShape ? editingTextShape.fontSize * viewport.scale : 16,
            color: editingTextShape?.strokeColor || '#000',
          }}
          onBlur={hideTextEditor}
          onKeyDown={(e) => {
            if (e.key === 'Enter') hideTextEditor();
            if (e.key === 'Escape') {
              setTextInputPos(null);
              setEditingTextId(null);
            }
          }}
        />
      )}
      <div className="absolute bottom-4 right-4 bg-white rounded-lg shadow-md px-3 py-2 text-sm text-gray-600">
        缩放: {Math.round(viewport.scale * 100)}%
      </div>
    </div>
  );
};
