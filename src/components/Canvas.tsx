import { useEffect, useRef, useState } from 'react';
import { useCanvasStore, createNewShape } from '../store';
import type { Shape, Point } from '../types';
import { RenderingEngine } from '../engine/RenderingEngine';
import { ShapeRegistry } from '../engine/ShapeRegistry';
import { BaseShape, Bounds } from '../engine/BaseShape';
import type { ControlPointType } from '../types';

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
  | {
      type: 'resizing';
      shapeId: string;
      controlPoint: ControlPointType;
      startBounds: Bounds;
      startPoint: Point;
    };

export const Canvas = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<RenderingEngine | null>(null);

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
    setShapeAbsolutePosition,
    pushHistory,
    saveToStorage,
  } = useCanvasStore();

  const selectedShape = shapes.find((s) => s.id === selectedId) || null;
  const editingTextShape = shapes.find((s) => s.id === editingTextId) || null;

  useEffect(() => {
    const engine = new RenderingEngine();
    engineRef.current = engine;
    if (canvasRef.current && containerRef.current) {
      engine.attach(canvasRef.current, containerRef.current);
    }
    const resizeHandler = () => engine.resize();
    window.addEventListener('resize', resizeHandler);
    return () => {
      window.removeEventListener('resize', resizeHandler);
      engine.detach();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setViewport(viewport);
      engineRef.current.setSelectedId(selectedId);
      engineRef.current.render(shapes);
    }
  }, [shapes, viewport, selectedId, dragMode]);

  useEffect(() => {
    const interval = setInterval(() => saveToStorage(), 5000);
    return () => clearInterval(interval);
  }, [saveToStorage]);

  const getRect = () => containerRef.current!.getBoundingClientRect();

  const getWorldPoint = (e: React.MouseEvent): Point => {
    const rect = getRect();
    const engine = engineRef.current!;
    return engine.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const engine = engineRef.current!;
    const worldPoint = getWorldPoint(e);

    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      setIsPanning(true);
      setDragMode({ type: 'panning' });
      return;
    }

    if (currentTool === 'select') {
      if (selectedShape) {
        const inst = ShapeRegistry.create(selectedShape);
        const cp = inst.hitTestControlPoint(worldPoint.x, worldPoint.y, viewport);
        if (cp) {
          setDragMode({
            type: 'resizing',
            shapeId: selectedShape.id,
            controlPoint: cp,
            startBounds: inst.getBounds(),
            startPoint: worldPoint,
          });
          return;
        }
      }

      const hit = engine.getShapeAt(shapes, worldPoint.x, worldPoint.y);
      if (hit) {
        setSelectedId(hit.id);
        const inst = ShapeRegistry.create(hit);
        const anchor = inst.getAnchor();
        setDragMode({
          type: 'moving',
          shapeId: hit.id,
          offsetX: worldPoint.x - anchor.x,
          offsetY: worldPoint.y - anchor.y,
        });
        return;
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
      const sc = currentTool === 'eraser' ? '#ffffff' : strokeColor;
      const sw = currentTool === 'eraser' ? strokeWidth * 3 : strokeWidth;
      const newShape = createNewShape(toolType, worldPoint, { strokeColor: sc, fillColor, strokeWidth: sw });
      if (toolType === 'rectangle' || toolType === 'circle') {
        setDragMode({ type: 'drawing', shape: newShape, startX: worldPoint.x, startY: worldPoint.y });
      } else if (toolType === 'line') {
        setDragMode({ type: 'drawing', shape: newShape, startPoint: worldPoint });
      } else {
        setDragMode({ type: 'drawing', shape: newShape });
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const engine = engineRef.current!;
    const worldPoint = getWorldPoint(e);
    const rect = getRect();

    if (dragMode.type === 'panning') {
      engine.pan(e.movementX, e.movementY);
      setViewport(engine.getViewport());
      return;
    }

    if (dragMode.type === 'drawing') {
      const shape = dragMode.shape;
      if (shape.type === 'pen') {
        const next = { ...shape, points: [...shape.points, worldPoint] };
        setDragMode({ type: 'drawing', shape: next });
        drawTemp(next);
      } else if (shape.type === 'rectangle' || shape.type === 'circle') {
        const sx = dragMode.startX!;
        const sy = dragMode.startY!;
        const nx = Math.min(sx, worldPoint.x);
        const ny = Math.min(sy, worldPoint.y);
        const nw = Math.abs(worldPoint.x - sx);
        const nh = Math.abs(worldPoint.y - sy);
        const next = { ...shape, x: nx, y: ny, width: nw, height: nh };
        setDragMode({ type: 'drawing', shape: next, startX: sx, startY: sy });
        drawTemp(next);
      } else if (shape.type === 'line') {
        const sp = dragMode.startPoint!;
        const nx = Math.min(sp.x, worldPoint.x);
        const ny = Math.min(sp.y, worldPoint.y);
        const nw = Math.abs(worldPoint.x - sp.x);
        const nh = Math.abs(worldPoint.y - sp.y);
        const next = { ...shape, endPoint: worldPoint, x: nx, y: ny, width: nw, height: nh } as Shape;
        setDragMode({ type: 'drawing', shape: next, startPoint: sp });
        drawTemp(next);
      }
      return;
    }

    if (dragMode.type === 'moving') {
      const nax = worldPoint.x - dragMode.offsetX;
      const nay = worldPoint.y - dragMode.offsetY;
      setShapeAbsolutePosition(dragMode.shapeId, nax, nay);
      return;
    }

    if (dragMode.type === 'resizing') {
      const shape = shapes.find((s) => s.id === dragMode.shapeId);
      if (!shape) return;
      const inst = ShapeRegistry.create(shape) as BaseShape;
      inst.resize(dragMode.controlPoint, worldPoint, dragMode.startBounds);
      updateShape(shape.id, serializeFields(inst));
      return;
    }
  };

  const drawTemp = (shape: Shape) => {
    const engine = engineRef.current!;
    const combined = [...shapes, shape];
    engine.setSelectedId(selectedId);
    engine.render(combined);
  };

  const serializeFields = (inst: BaseShape): Partial<Shape> => {
    const s = inst.serialize();
    return s as Partial<Shape>;
  };

  const handleMouseUp = () => {
    if (dragMode.type === 'drawing') {
      addShape(dragMode.shape);
    } else if (dragMode.type === 'moving' || dragMode.type === 'resizing') {
      pushHistory();
    }
    setIsPanning(false);
    setDragMode({ type: 'none' });
    // restore normal rendering (no temp shape)
    engineRef.current?.setSelectedId(selectedId);
    engineRef.current?.render(shapes);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const rect = getRect();
    const engine = engineRef.current!;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = 1 + -e.deltaY * 0.001;
    engine.zoomAt(mx, my, factor);
    setViewport(engine.getViewport());
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (currentTool !== 'select') return;
    const worldPoint = getWorldPoint(e);
    const hit = engineRef.current!.getShapeAt(shapes, worldPoint.x, worldPoint.y);
    if (hit && hit.type === 'text') {
      setEditingTextId(hit.id);
      showTextEditor(hit);
    }
  };

  const showTextEditor = (shape: Shape) => {
    if (shape.type !== 'text') return;
    const rect = getRect();
    const sp = engineRef.current!.worldToScreen(shape.x, shape.y);
    const x = sp.x;
    const y = sp.y;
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
    if (textInputRef.current && editingTextShape && editingTextShape.type === 'text') {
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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) useCanvasStore.getState().redo();
        else useCanvasStore.getState().undo();
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const act = document.activeElement?.tagName;
        if (selectedId && !editingTextId && act !== 'INPUT' && act !== 'TEXTAREA') {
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
      className={`canvas-container relative flex-1 overflow-hidden ${cursorClass}`}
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
          className="absolute border border-accent outline-none shadow-sm px-1"
          style={{
            left: textInputPos.x,
            top: textInputPos.y,
            width: textInputPos.width,
            height: textInputPos.height,
            fontSize: editingTextShape ? editingTextShape.fontSize * viewport.scale : 16,
            color: editingTextShape?.strokeColor || '#000',
            backgroundColor: 'var(--surface)',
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
      <div
        className="absolute bottom-4 right-4 rounded-lg shadow-soft px-3 py-2 text-sm"
        style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)' }}
      >
        缩放: {Math.round(viewport.scale * 100)}%
      </div>
    </div>
  );
};
