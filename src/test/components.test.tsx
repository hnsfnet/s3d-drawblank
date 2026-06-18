import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { Toolbar } from '../components/Toolbar';
import { LayerPanel } from '../components/LayerPanel';
import { PropertyPanel } from '../components/PropertyPanel';
import { useCanvasStore } from '../store';
import type { Shape } from '../types';

function makeShape(id: string, type: Shape['type'] = 'rectangle'): Shape {
  return {
    id,
    type,
    name: `shape-${id}`,
    x: 0, y: 0, width: 100, height: 100,
    strokeColor: '#000000',
    fillColor: '#ff0000',
    strokeWidth: 2,
    opacity: 1,
    locked: false,
    hidden: false,
    ...(type === 'text' ? { text: 'Hello', fontSize: 16 } : {}),
    ...(type === 'line' ? { startPoint: { x: 0, y: 0 }, endPoint: { x: 100, y: 100 } } : {}),
    ...(type === 'pen' ? { points: [{ x: 0, y: 0 }] } : {}),
  } as Shape;
}

beforeEach(() => {
  localStorage.clear();
  const initial = useCanvasStore.getInitialState();
  useCanvasStore.setState({ ...initial, shapes: [], history: [[]], historyIndex: 0, selectedId: null });
});

describe('Toolbar 组件', () => {
  it('渲染所有 7 个工具按钮', () => {
    render(<Toolbar />);
    // 每个工具按钮 title 里含有 label
    expect(screen.getByTitle('选择')).toBeInTheDocument();
    expect(screen.getByTitle('画笔')).toBeInTheDocument();
    expect(screen.getByTitle('橡皮擦')).toBeInTheDocument();
    expect(screen.getByTitle('直线')).toBeInTheDocument();
    expect(screen.getByTitle('矩形')).toBeInTheDocument();
    expect(screen.getByTitle('圆形')).toBeInTheDocument();
    expect(screen.getByTitle('文本')).toBeInTheDocument();
  });

  it('点击工具按钮切换 currentTool', () => {
    render(<Toolbar />);
    fireEvent.click(screen.getByTitle('矩形'));
    expect(useCanvasStore.getState().currentTool).toBe('rectangle');
    fireEvent.click(screen.getByTitle('文本'));
    expect(useCanvasStore.getState().currentTool).toBe('text');
  });

  it('点击撤销按钮回退 shapes', () => {
    const s = useCanvasStore.getState();
    s.addShape(makeShape('a'));
    s.addShape(makeShape('b'));
    render(<Toolbar />);
    fireEvent.click(screen.getByTitle(/撤销/));
    expect(useCanvasStore.getState().shapes.map((x) => x.id)).toEqual(['a']);
  });

  it('切换主题按钮切换主题', () => {
    render(<Toolbar />);
    const btn = screen.getByTitle(/切换到暗色主题/);
    fireEvent.click(btn);
    expect(useCanvasStore.getState().theme).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});

describe('LayerPanel 组件', () => {
  it('显示图层数量', () => {
    useCanvasStore.getState().addShape(makeShape('a'));
    useCanvasStore.getState().addShape(makeShape('b'));
    render(<LayerPanel />);
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('点击图层选中图形', () => {
    useCanvasStore.getState().addShape(makeShape('a'));
    useCanvasStore.getState().addShape(makeShape('b'));
    render(<LayerPanel />);
    fireEvent.click(screen.getByText('shape-a'));
    expect(useCanvasStore.getState().selectedId).toBe('a');
  });

  it('点击▲上移图层', () => {
    useCanvasStore.getState().addShape(makeShape('a'));
    useCanvasStore.getState().addShape(makeShape('b'));
    useCanvasStore.getState().addShape(makeShape('c'));
    render(<LayerPanel />);
    // 图层 b 的 ▲ 上移按钮（b 在 a,c 中间）
    const items = screen.getAllByTitle('上移一层');
    // 点击 b 的 ▲（不是最上面的 c 的 disabled）
    // 数组里第二个按钮对应 b
    fireEvent.click(items[1]);
    expect(useCanvasStore.getState().shapes.map((x) => x.id)).toEqual(['a', 'c', 'b']);
  });

  it('点击👁切换隐藏', () => {
    useCanvasStore.getState().addShape(makeShape('a'));
    render(<LayerPanel />);
    const btn = screen.getByTitle('隐藏');
    fireEvent.click(btn);
    expect(useCanvasStore.getState().shapes[0].hidden).toBe(true);
  });

  it('点击🔓切换锁定', () => {
    useCanvasStore.getState().addShape(makeShape('a'));
    render(<LayerPanel />);
    const btn = screen.getByTitle('锁定');
    fireEvent.click(btn);
    expect(useCanvasStore.getState().shapes[0].locked).toBe(true);
  });
});

describe('PropertyPanel 组件', () => {
  it('未选中时显示提示', () => {
    render(<PropertyPanel />);
    expect(screen.getByText('选择一个图形以查看属性')).toBeInTheDocument();
  });

  it('显示选中图形的类型、名称、坐标', () => {
    const s = useCanvasStore.getState();
    s.addShape({ ...makeShape('a'), name: '我的矩形', x: 10, y: 20, width: 300, height: 400 });
    s.setSelectedId('a');
    render(<PropertyPanel />);
    expect(screen.getByText('矩形')).toBeInTheDocument();
    expect((screen.getByDisplayValue('我的矩形') as HTMLInputElement).value).toBe('我的矩形');
    expect((screen.getByDisplayValue('10') as HTMLInputElement).value).toBe('10');
    expect((screen.getByDisplayValue('20') as HTMLInputElement).value).toBe('20');
    expect((screen.getByDisplayValue('300') as HTMLInputElement).value).toBe('300');
    expect((screen.getByDisplayValue('400') as HTMLInputElement).value).toBe('400');
  });

  it('修改颜色立即更新 store 并推历史', () => {
    const s = useCanvasStore.getState();
    s.addShape(makeShape('a'));
    s.setSelectedId('a');
    const beforeLen = s.history.length;
    render(<PropertyPanel />);
    const colorInput = screen.getAllByDisplayValue('#000000')[0] as HTMLInputElement;
    fireEvent.input(colorInput, { target: { value: '#ff00ff' } });
    expect(useCanvasStore.getState().shapes[0].strokeColor).toBe('#ff00ff');
    expect(useCanvasStore.getState().history.length).toBeGreaterThan(beforeLen);
  });
});
