import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { Shape, ToolType, Viewport, Point, Template, PageType, CanvasData } from './types';
import { getPresetTemplates } from './presetTemplates';

interface CanvasState {
  shapes: Shape[];
  selectedId: string | null;
  currentTool: ToolType;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  viewport: Viewport;
  history: Shape[][];
  historyIndex: number;
  editingTextId: string | null;

  currentPage: PageType;
  templates: Template[];

  setCurrentTool: (tool: ToolType) => void;
  setStrokeColor: (color: string) => void;
  setFillColor: (color: string) => void;
  setStrokeWidth: (width: number) => void;
  setViewport: (viewport: Viewport) => void;
  setSelectedId: (id: string | null) => void;
  setEditingTextId: (id: string | null) => void;

  addShape: (shape: Shape) => void;
  updateShape: (id: string, updates: Partial<Shape>) => void;
  deleteShape: (id: string) => void;
  moveShape: (id: string, dx: number, dy: number) => void;
  setShapeAbsolutePosition: (id: string, newAnchorX: number, newAnchorY: number) => void;
  moveLayer: (id: string, direction: 'up' | 'down' | 'top' | 'bottom') => void;
  toggleLock: (id: string) => void;
  toggleHidden: (id: string) => void;
  renameShape: (id: string, name: string) => void;

  undo: () => void;
  redo: () => void;
  pushHistory: () => void;

  loadFromStorage: () => void;
  saveToStorage: () => void;

  setCurrentPage: (page: PageType) => void;
  resetCanvas: () => void;
  loadTemplate: (template: Template) => void;
  saveAsTemplate: (name: string, description: string, thumbnail: string) => void;
  deleteTemplate: (id: string) => void;
  loadTemplates: () => void;
  importCanvasData: (data: CanvasData) => void;

  theme: 'light' | 'dark';
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
}

const STORAGE_KEY = 'huiban_canvas_data';
const TEMPLATES_STORAGE_KEY = 'huiban_custom_templates';

const defaultViewport: Viewport = {
  offsetX: 0,
  offsetY: 0,
  scale: 1,
};

export const createNewShape = (type: Shape['type'], startPoint: Point, options: Partial<Shape> = {}): Shape => {
  const base = {
    id: uuidv4(),
    x: startPoint.x,
    y: startPoint.y,
    width: 0,
    height: 0,
    strokeColor: options.strokeColor || '#000000',
    fillColor: options.fillColor || 'transparent',
    strokeWidth: options.strokeWidth || 2,
    opacity: 1,
    locked: false,
    hidden: false,
    name: `${type}-${Date.now()}`,
  };

  switch (type) {
    case 'pen':
      return {
        ...base,
        type: 'pen',
        points: [startPoint],
      };
    case 'rectangle':
      return { ...base, type: 'rectangle' };
    case 'circle':
      return { ...base, type: 'circle' };
    case 'line':
      return {
        ...base,
        type: 'line',
        startPoint,
        endPoint: startPoint,
      };
    case 'text':
      return {
        ...base,
        type: 'text',
        text: '双击编辑',
        fontSize: 16,
        width: 100,
        height: 24,
      };
  }
};

export const useCanvasStore = create<CanvasState>((set, get) => ({
  shapes: [],
  selectedId: null,
  currentTool: 'select',
  strokeColor: '#000000',
  fillColor: 'transparent',
  strokeWidth: 2,
  viewport: defaultViewport,
  history: [[]],
  historyIndex: 0,
  editingTextId: null,

  currentPage: 'templates',
  templates: [],
  theme: 'light',
  toggleTheme: () => {
    const cur = get().theme;
    const next = cur === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('huiban_theme', next);
    set({ theme: next });
  },
  setTheme: (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('huiban_theme', theme);
    set({ theme });
  },

  setCurrentTool: (tool) => set({ currentTool: tool, selectedId: tool === 'select' ? get().selectedId : null }),
  setStrokeColor: (color, commitHistory = true) => {
    const { selectedId, shapes } = get();
    if (selectedId) {
      set({
        strokeColor: color,
        shapes: shapes.map((s) => (s.id === selectedId ? { ...s, strokeColor: color } : s)),
      });
      if (commitHistory) get().pushHistory();
    } else {
      set({ strokeColor: color });
    }
  },
  setFillColor: (color, commitHistory = true) => {
    const { selectedId, shapes } = get();
    if (selectedId) {
      set({
        fillColor: color,
        shapes: shapes.map((s) => (s.id === selectedId ? { ...s, fillColor: color } : s)),
      });
      if (commitHistory) get().pushHistory();
    } else {
      set({ fillColor: color });
    }
  },
  setStrokeWidth: (width, commitHistory = true) => {
    const { selectedId, shapes } = get();
    if (selectedId) {
      set({
        strokeWidth: width,
        shapes: shapes.map((s) => (s.id === selectedId ? { ...s, strokeWidth: width } : s)),
      });
      if (commitHistory) get().pushHistory();
    } else {
      set({ strokeWidth: width });
    }
  },
  setViewport: (viewport) => set({ viewport }),
  setSelectedId: (id) => set({ selectedId: id, editingTextId: null }),
  setEditingTextId: (id) => set({ editingTextId: id }),

  addShape: (shape) => {
    set((state) => ({ shapes: [...state.shapes, shape], selectedId: shape.id }));
    get().pushHistory();
  },
  updateShape: (id, updates) => {
    set((state) => ({
      shapes: state.shapes.map((s) => (s.id === id ? ({ ...s, ...updates } as Shape) : s)),
    }));
  },
  deleteShape: (id) => {
    set((state) => ({
      shapes: state.shapes.filter((s) => s.id !== id),
      selectedId: state.selectedId === id ? null : state.selectedId,
    }));
    get().pushHistory();
  },
  moveShape: (id, dx, dy) => {
    set((state) => ({
      shapes: state.shapes.map((s) => {
        if (s.id !== id) return s;
        const newShape = { ...s, x: s.x + dx, y: s.y + dy } as Shape;
        if (s.type === 'pen') {
          newShape.points = s.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
        }
        if (s.type === 'line') {
          newShape.startPoint = { x: s.startPoint.x + dx, y: s.startPoint.y + dy };
          newShape.endPoint = { x: s.endPoint.x + dx, y: s.endPoint.y + dy };
        }
        return newShape;
      }),
    }));
  },
  setShapeAbsolutePosition: (id, newAnchorX, newAnchorY) => {
    set((state) => ({
      shapes: state.shapes.map((s) => {
        if (s.id !== id) return s;
        let oldAnchorX = s.x;
        let oldAnchorY = s.y;
        if (s.type === 'line') {
          oldAnchorX = s.startPoint.x;
          oldAnchorY = s.startPoint.y;
        } else if (s.type === 'pen') {
          oldAnchorX = s.points[0]?.x ?? s.x;
          oldAnchorY = s.points[0]?.y ?? s.y;
        }
        const dx = newAnchorX - oldAnchorX;
        const dy = newAnchorY - oldAnchorY;
        const newShape = { ...s, x: s.x + dx, y: s.y + dy } as Shape;
        if (s.type === 'pen') {
          newShape.points = s.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
        }
        if (s.type === 'line') {
          newShape.startPoint = { x: s.startPoint.x + dx, y: s.startPoint.y + dy };
          newShape.endPoint = { x: s.endPoint.x + dx, y: s.endPoint.y + dy };
        }
        return newShape;
      }),
    }));
  },
  moveLayer: (id, direction) => {
    const { shapes: currentShapes, history, historyIndex } = get();
    const index = currentShapes.findIndex((s) => s.id === id);
    if (index === -1) return;
    const newShapes = [...currentShapes];
    const [shape] = newShapes.splice(index, 1);
    let newIndex = index;
    switch (direction) {
      case 'up':
        newIndex = Math.min(index + 1, newShapes.length);
        break;
      case 'down':
        newIndex = Math.max(index - 1, 0);
        break;
      case 'top':
        newIndex = newShapes.length;
        break;
      case 'bottom':
        newIndex = 0;
        break;
    }
    newShapes.splice(newIndex, 0, shape);

    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(JSON.parse(JSON.stringify(newShapes)));
    if (newHistory.length > 50) newHistory.shift();
    const finalHistoryIndex = newHistory.length - 1;

    set({
      shapes: newShapes,
      history: newHistory,
      historyIndex: finalHistoryIndex,
    });
  },
  toggleLock: (id) => {
    set((state) => ({
      shapes: state.shapes.map((s) => (s.id === id ? { ...s, locked: !s.locked } : s)),
    }));
  },
  toggleHidden: (id) => {
    const { shapes: currentShapes, history, historyIndex } = get();
    const newShapes = currentShapes.map((s) => (s.id === id ? { ...s, hidden: !s.hidden } : s));

    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(JSON.parse(JSON.stringify(newShapes)));
    if (newHistory.length > 50) newHistory.shift();
    const finalHistoryIndex = newHistory.length - 1;

    set({
      shapes: newShapes,
      history: newHistory,
      historyIndex: finalHistoryIndex,
    });
  },
  renameShape: (id, name) => {
    set((state) => ({
      shapes: state.shapes.map((s) => (s.id === id ? { ...s, name } : s)),
    }));
  },

  undo: () => {
    const { history, historyIndex } = get();
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      set({ shapes: JSON.parse(JSON.stringify(history[newIndex])), historyIndex: newIndex });
    }
  },
  redo: () => {
    const { history, historyIndex } = get();
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      set({ shapes: JSON.parse(JSON.stringify(history[newIndex])), historyIndex: newIndex });
    }
  },
  pushHistory: () => {
    const { shapes, history, historyIndex } = get();
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(JSON.parse(JSON.stringify(shapes)));
    if (newHistory.length > 50) newHistory.shift();
    set({ history: newHistory, historyIndex: newHistory.length - 1 });
  },

  loadFromStorage: () => {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        set({
          shapes: parsed.shapes || [],
          history: [parsed.shapes || []],
          historyIndex: 0,
          viewport: parsed.viewport || defaultViewport,
        });
      }
    } catch (e) {
      console.error('Failed to load from storage:', e);
    }
  },
  saveToStorage: () => {
    try {
      const { shapes, viewport } = get();
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ shapes, viewport }));
    } catch (e) {
      console.error('Failed to save to storage:', e);
    }
  },

  setCurrentPage: (page) => set({ currentPage: page }),
  resetCanvas: () => {
    set({
      shapes: [],
      selectedId: null,
      editingTextId: null,
      viewport: defaultViewport,
      history: [[]],
      historyIndex: 0,
    });
  },
  loadTemplate: (template) => {
    const shapesCopy = JSON.parse(JSON.stringify(template.shapes));
    set({
      shapes: shapesCopy,
      viewport: template.viewport,
      selectedId: null,
      editingTextId: null,
      history: [shapesCopy],
      historyIndex: 0,
      currentPage: 'canvas',
    });
  },
  saveAsTemplate: (name, description, thumbnail) => {
    const { shapes, viewport, templates } = get();
    const newTemplate: Template = {
      id: uuidv4(),
      name,
      description,
      thumbnail,
      shapes: JSON.parse(JSON.stringify(shapes)),
      viewport: { ...viewport },
      isPreset: false,
      createdAt: Date.now(),
    };
    const newTemplates = [...templates, newTemplate];
    set({ templates: newTemplates });
    try {
      const customTemplates = newTemplates.filter((t) => !t.isPreset);
      localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(customTemplates));
    } catch (e) {
      console.error('Failed to save template:', e);
    }
  },
  deleteTemplate: (id) => {
    const { templates } = get();
    const newTemplates = templates.filter((t) => t.id !== id);
    set({ templates: newTemplates });
    try {
      const customTemplates = newTemplates.filter((t) => !t.isPreset);
      localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(customTemplates));
    } catch (e) {
      console.error('Failed to delete template:', e);
    }
  },
  loadTemplates: () => {
    const presetTemplates = getPresetTemplates();
    let customTemplates: Template[] = [];
    try {
      const data = localStorage.getItem(TEMPLATES_STORAGE_KEY);
      if (data) {
        customTemplates = JSON.parse(data);
      }
    } catch (e) {
      console.error('Failed to load custom templates:', e);
    }
    set({ templates: [...presetTemplates, ...customTemplates] });
  },
  importCanvasData: (data) => {
    set({
      shapes: JSON.parse(JSON.stringify(data.shapes)),
      viewport: data.viewport || defaultViewport,
      selectedId: null,
      editingTextId: null,
      history: [JSON.parse(JSON.stringify(data.shapes))],
      historyIndex: 0,
    });
    get().pushHistory();
  },
}));
