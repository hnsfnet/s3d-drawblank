import { describe, it, expect, beforeEach } from 'vitest';
import { useCanvasStore } from '../store';
import type { Shape } from '../types';

const makeShape = (id: string, type: Shape['type'] = 'rectangle'): Shape => ({
  id,
  type,
  name: `s-${id}`,
  x: 0, y: 0, width: 100, height: 100,
  strokeColor: '#000',
  fillColor: 'transparent',
  strokeWidth: 2,
  opacity: 1,
  locked: false,
  hidden: false,
  ...(type === 'line' ? { startPoint: { x: 0, y: 0 }, endPoint: { x: 100, y: 100 } } : {}),
  ...(type === 'pen' ? { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] } : {}),
  ...(type === 'text' ? { text: 'hi', fontSize: 16 } : {}),
} as Shape);

beforeEach(() => {
  localStorage.clear();
  // reset Zustand
  const { setState } = useCanvasStore as unknown as { setState: (s: any) => void; getState: () => any; getInitialState: () => any };
  const initial = useCanvasStore.getInitialState();
  useCanvasStore.setState({ ...initial, shapes: [], history: [[]], historyIndex: 0, selectedId: null });
});

describe('Zustand store：基本 CRUD', () => {
  it('初始为空，addShape 后 shapes 长度增加', () => {
    const s = useCanvasStore.getState();
    expect(s.shapes.length).toBe(0);
    s.addShape(makeShape('a'));
    expect(useCanvasStore.getState().shapes.length).toBe(1);
    expect(useCanvasStore.getState().shapes[0].id).toBe('a');
  });

  it('updateShape 只改指定字段', () => {
    useCanvasStore.getState().addShape(makeShape('a'));
    useCanvasStore.getState().updateShape('a', { strokeColor: '#ff0000' });
    const s = useCanvasStore.getState().shapes[0];
    expect(s.strokeColor).toBe('#ff0000');
    expect(s.width).toBe(100);
  });

  it('deleteShape 删除指定 id', () => {
    const s = useCanvasStore.getState();
    s.addShape(makeShape('a'));
    s.addShape(makeShape('b'));
    s.deleteShape('a');
    const { shapes } = useCanvasStore.getState();
    expect(shapes.map((x) => x.id)).toEqual(['b']);
  });
});

describe('Zustand store：历史栈', () => {
  it('addShape 会自动 push 历史，连续 3 次 add 后 undo 回到空', () => {
    const s = useCanvasStore.getState();
    s.addShape(makeShape('a'));
    s.addShape(makeShape('b'));
    s.addShape(makeShape('c'));
    const { history, historyIndex } = useCanvasStore.getState();
    expect(history.length).toBe(4); // 初始空 + 3 次
    expect(historyIndex).toBe(3);
    // undo 三次
    s.undo();
    s.undo();
    s.undo();
    const after = useCanvasStore.getState();
    expect(after.shapes.length).toBe(0);
    expect(after.historyIndex).toBe(0);
  });

  it('undo 后再 add 会清空 redo 栈（重做不可用）', () => {
    const s = useCanvasStore.getState();
    s.addShape(makeShape('a'));
    s.addShape(makeShape('b'));
    s.undo(); // 回到只有 a
    expect(useCanvasStore.getState().shapes.map((x) => x.id)).toEqual(['a']);
    // redo 可回到 b
    expect(useCanvasStore.getState().historyIndex).toBe(1);
    expect(useCanvasStore.getState().history.length).toBe(3);
    s.addShape(makeShape('c'));
    // redo 栈被截断
    expect(useCanvasStore.getState().history.length).toBe(3);
    expect(useCanvasStore.getState().shapes.map((x) => x.id)).toEqual(['a', 'c']);
    // 现在 redo 应该无效
    s.redo();
    expect(useCanvasStore.getState().shapes.map((x) => x.id)).toEqual(['a', 'c']);
  });

  it('undo 越界到 0 不变', () => {
    const s = useCanvasStore.getState();
    s.addShape(makeShape('a'));
    s.undo();
    s.undo();
    s.undo();
    expect(useCanvasStore.getState().historyIndex).toBe(0);
  });

  it('redo 越界到最后不变', () => {
    const s = useCanvasStore.getState();
    s.addShape(makeShape('a'));
    s.redo();
    s.redo();
    expect(useCanvasStore.getState().historyIndex).toBe(useCanvasStore.getState().history.length - 1);
  });

  it('pushHistory 可以手动推入快照', () => {
    const s = useCanvasStore.getState();
    expect(s.history.length).toBe(1);
    s.pushHistory();
    s.pushHistory();
    expect(useCanvasStore.getState().history.length).toBe(3);
  });
});

describe('Zustand store：图层顺序 moveLayer', () => {
  beforeEach(() => {
    const s = useCanvasStore.getState();
    s.addShape(makeShape('a'));
    s.addShape(makeShape('b'));
    s.addShape(makeShape('c'));
    // history 会自动 push，需要 reset historyIndex 方便断言
  });

  it('moveLayer up 把 b 从 [a,b,c] 变 [a,c,b]', () => {
    useCanvasStore.getState().moveLayer('b', 'up');
    const ids = useCanvasStore.getState().shapes.map((x) => x.id);
    expect(ids).toEqual(['a', 'c', 'b']);
  });

  it('moveLayer down 把 b 从 [a,b,c] 变 [b,a,c]', () => {
    useCanvasStore.getState().moveLayer('b', 'down');
    const ids = useCanvasStore.getState().shapes.map((x) => x.id);
    expect(ids).toEqual(['b', 'a', 'c']);
  });

  it('moveLayer top 把 b 移到末尾', () => {
    useCanvasStore.getState().moveLayer('b', 'top');
    const ids = useCanvasStore.getState().shapes.map((x) => x.id);
    expect(ids).toEqual(['a', 'c', 'b']);
  });

  it('moveLayer bottom 把 b 移到开头', () => {
    useCanvasStore.getState().moveLayer('b', 'bottom');
    const ids = useCanvasStore.getState().shapes.map((x) => x.id);
    expect(ids).toEqual(['b', 'a', 'c']);
  });

  it('moveLayer 到顶不越界', () => {
    useCanvasStore.getState().moveLayer('c', 'up');
    const ids = useCanvasStore.getState().shapes.map((x) => x.id);
    expect(ids).toEqual(['a', 'b', 'c']);
  });
});

describe('Zustand store：toggleLock / toggleHidden / renameShape', () => {
  it('toggleLock 两次回到原状态', () => {
    useCanvasStore.getState().addShape(makeShape('a'));
    useCanvasStore.getState().toggleLock('a');
    expect(useCanvasStore.getState().shapes[0].locked).toBe(true);
    useCanvasStore.getState().toggleLock('a');
    expect(useCanvasStore.getState().shapes[0].locked).toBe(false);
  });

  it('toggleHidden 两次回到原状态', () => {
    useCanvasStore.getState().addShape(makeShape('a'));
    useCanvasStore.getState().toggleHidden('a');
    expect(useCanvasStore.getState().shapes[0].hidden).toBe(true);
    useCanvasStore.getState().toggleHidden('a');
    expect(useCanvasStore.getState().shapes[0].hidden).toBe(false);
  });

  it('renameShape 更新 name', () => {
    useCanvasStore.getState().addShape(makeShape('a'));
    useCanvasStore.getState().renameShape('a', 'newName');
    expect(useCanvasStore.getState().shapes[0].name).toBe('newName');
  });
});

describe('Zustand store：setShapeAbsolutePosition 绝对位置', () => {
  it('矩形 setShapeAbsolutePosition 到新锚点，所有坐标正确平移', () => {
    const s = useCanvasStore.getState();
    s.addShape({ ...makeShape('rect'), x: 10, y: 20, width: 100, height: 80 });
    s.setShapeAbsolutePosition('rect', 100, 200);
    const r = useCanvasStore.getState().shapes[0];
    expect(r.x).toBe(100);
    expect(r.y).toBe(200);
  });

  it('pen setShapeAbsolutePosition 所有点平移一致', () => {
    const s = useCanvasStore.getState();
    const pts = [{ x: 10, y: 10 }, { x: 20, y: 20 }, { x: 30, y: 15 }];
    s.addShape({
      ...makeShape('p', 'pen'),
      points: pts,
      x: 10, y: 10, width: 20, height: 10,
    });
    s.setShapeAbsolutePosition('p', 100, 200);
    const { points } = useCanvasStore.getState().shapes[0] as Extract<Shape, { type: 'pen' }>;
    // 偏移 (100-10, 200-10) = (90,190)
    expect(points[0]).toEqual({ x: 100, y: 200 });
    expect(points[1]).toEqual({ x: 110, y: 210 });
    expect(points[2]).toEqual({ x: 120, y: 205 });
  });

  it('line setShapeAbsolutePosition 平移 startPoint 和 endPoint 一致', () => {
    const s = useCanvasStore.getState();
    s.addShape({
      ...makeShape('L', 'line'),
      startPoint: { x: 10, y: 10 },
      endPoint: { x: 50, y: 50 },
      x: 10, y: 10, width: 40, height: 40,
    });
    s.setShapeAbsolutePosition('L', 100, 200);
    const L = useCanvasStore.getState().shapes[0] as Extract<Shape, { type: 'line' }>;
    expect(L.startPoint).toEqual({ x: 100, y: 200 });
    expect(L.endPoint).toEqual({ x: 140, y: 240 });
  });
});

describe('Zustand store：主题', () => {
  it('默认亮主题，toggleTheme 变暗色', () => {
    const s = useCanvasStore.getState();
    expect(s.theme).toBe('light');
    s.toggleTheme();
    expect(useCanvasStore.getState().theme).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('setTheme 直接设置', () => {
    useCanvasStore.getState().setTheme('dark');
    expect(useCanvasStore.getState().theme).toBe('dark');
    useCanvasStore.getState().setTheme('light');
    expect(useCanvasStore.getState().theme).toBe('light');
    expect(localStorage.getItem('huiban_theme')).toBe('light');
  });
});
