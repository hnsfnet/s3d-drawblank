import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RenderingEngine } from '../engine/RenderingEngine';
import { ShapeRegistry } from '../engine/ShapeRegistry';
import type { Shape as ShapeData } from '../types';
import { MockCanvasRenderingContext2D } from './canvasMock';

function makeCanvasAndContainer(width = 800, height = 600) {
  const container = document.createElement('div');
  Object.defineProperty(container, 'getBoundingClientRect', {
    value: () => ({ left: 0, top: 0, width, height, right: width, bottom: height }),
    writable: true,
  });
  document.body.appendChild(container);
  const canvas = document.createElement('canvas');
  container.appendChild(canvas);
  return { canvas, container, width, height };
}

const makeRect = (id: string, x: number, y: number, w: number, h: number, name = 'rect'): ShapeData => ({
  id,
  type: 'rectangle',
  x, y, width: w, height: h,
  strokeColor: '#000',
  fillColor: 'transparent',
  strokeWidth: 2,
  opacity: 1,
  locked: false,
  hidden: false,
  name,
});

describe('RenderingEngine', () => {
  let engine: RenderingEngine;
  beforeEach(() => {
    vi.useFakeTimers();
    engine = new RenderingEngine();
  });

  describe('坐标转换', () => {
    it('初始状态 screenToWorld 返回相同坐标', () => {
      expect(engine.screenToWorld(100, 200)).toEqual({ x: 100, y: 200 });
    });

    it('worldToScreen 初始状态返回相同坐标', () => {
      expect(engine.worldToScreen(50, 75)).toEqual({ x: 50, y: 75 });
    });

    it('平移后 screenToWorld 正确减去偏移', () => {
      engine.pan(10, 20);
      expect(engine.screenToWorld(110, 220)).toEqual({ x: 100, y: 200 });
    });

    it('平移后 worldToScreen 正确加上偏移', () => {
      engine.pan(10, 20);
      expect(engine.worldToScreen(100, 200)).toEqual({ x: 110, y: 220 });
    });

    it('缩放后 screenToWorld 除以 scale', () => {
      const { canvas, container } = makeCanvasAndContainer();
      engine.attach(canvas, container);
      engine.setViewport({ offsetX: 0, offsetY: 0, scale: 2 });
      expect(engine.screenToWorld(200, 100)).toEqual({ x: 100, y: 50 });
    });

    it('缩放后 worldToScreen 乘以 scale', () => {
      engine.setViewport({ offsetX: 0, offsetY: 0, scale: 0.5 });
      expect(engine.worldToScreen(100, 200)).toEqual({ x: 50, y: 100 });
    });

    it('缩放 + 平移组合转换正确', () => {
      engine.setViewport({ offsetX: 50, offsetY: 100, scale: 2 });
      // world = (screen - offset) / scale = (250 - 50)/2 = 100, (300 - 100)/2 = 100
      expect(engine.screenToWorld(250, 300)).toEqual({ x: 100, y: 100 });
      // screen = world*scale + offset = 50*2+50=150, 50*2+100=200
      expect(engine.worldToScreen(50, 50)).toEqual({ x: 150, y: 200 });
    });

    it('pan 累加偏移', () => {
      engine.pan(10, 20);
      engine.pan(5, -5);
      const vp = engine.getViewport();
      expect(vp.offsetX).toBe(15);
      expect(vp.offsetY).toBe(15);
    });

    it('zoomAt 以鼠标点为锚点缩放', () => {
      // 初始 offset=0, scale=1, 在点 (200,200) 放大 2 倍
      engine.zoomAt(200, 200, 2);
      const vp = engine.getViewport();
      expect(vp.scale).toBeCloseTo(2);
      // new offset = screenX - (screenX - oldOffset) * (newScale/oldScale)
      // = 200 - 200*2 = -200
      expect(vp.offsetX).toBeCloseTo(-200);
      expect(vp.offsetY).toBeCloseTo(-200);
    });

    it('zoomAt 限制在 0.1~5', () => {
      engine.zoomAt(0, 0, 0.001);
      expect(engine.getViewport().scale).toBeCloseTo(0.1);
      engine.zoomAt(0, 0, 1000);
      expect(engine.getViewport().scale).toBeCloseTo(5);
    });
  });

  describe('命中检测', () => {
    const rectA = makeRect('a', 0, 0, 100, 100, 'A');
    const rectB = makeRect('b', 50, 50, 100, 100, 'B');

    it('点击图形内部返回该图形', () => {
      const hit = engine.getShapeAt([rectA], 50, 50);
      expect(hit).toEqual(rectA);
    });

    it('点击图形外部返回 null', () => {
      const hit = engine.getShapeAt([rectA], 200, 200);
      expect(hit).toBeNull();
    });

    it('图形重叠时返回最上层（数组最后一个）', () => {
      // B 在数组末尾，在渲染上层
      const hit = engine.getShapeAt([rectA, rectB], 75, 75);
      expect(hit).toEqual(rectB);
    });

    it('图形重叠时数组顺序决定层级（先 A 后 B 再 A 的副本，命中最后一个）', () => {
      const rectA2 = makeRect('a2', 0, 0, 100, 100, 'A2');
      const hit = engine.getShapeAt([rectA, rectB, rectA2], 20, 20);
      expect(hit!.id).toBe('a2');
    });

    it('忽略 locked 属性不影响命中，但 hidden 应该不画（getShapeAt 不判断 hidden，交给渲染）', () => {
      const locked = { ...rectA, locked: true, id: 'locked' };
      const hit = engine.getShapeAt([locked], 50, 50);
      expect(hit).toBeTruthy();
    });
  });

  describe('attach/detach/resize/viewport', () => {
    it('attach 后设置 canvas 大小并调度渲染', () => {
      const { canvas, container } = makeCanvasAndContainer(400, 300);
      engine.attach(canvas, container);
      expect(canvas.width).toBeGreaterThan(0);
      expect(canvas.style.width).toBe('400px');
      expect(canvas.style.height).toBe('300px');
    });

    it('getViewport 返回副本而非引用', () => {
      const vp1 = engine.getViewport();
      vp1.offsetX = 999;
      const vp2 = engine.getViewport();
      expect(vp2.offsetX).toBe(0);
    });

    it('detach 清理引用', () => {
      const { canvas, container } = makeCanvasAndContainer();
      engine.attach(canvas, container);
      engine.detach();
      expect(engine['canvas']).toBeNull();
    });
  });

  describe('render + 绘制调用', () => {
    it('render 触发后 RAF 里调用 clearRect 和 fillRect 清屏', () => {
      const { canvas, container } = makeCanvasAndContainer();
      engine.attach(canvas, container);
      const ctx = (canvas as any)._mockContext as MockCanvasRenderingContext2D;
      ctx.__reset();

      engine.render([makeRect('r1', 0, 0, 100, 100)]);
      vi.runOnlyPendingTimers();

      expect(ctx.__callCount('clearRect')).toBeGreaterThanOrEqual(1);
      const clearRectCalls = ctx.__getCalls('clearRect');
      expect(clearRectCalls[0].args[0]).toBe(0);
      expect(clearRectCalls[0].args[1]).toBe(0);
    });

    it('render 为每个图形调用 draw 方法（矩形有 strokeRect 或 fillRect）', () => {
      const { canvas, container } = makeCanvasAndContainer();
      engine.attach(canvas, container);
      const ctx = (canvas as any)._mockContext as MockCanvasRenderingContext2D;
      ctx.__reset();

      engine.render([
        { ...makeRect('r1', 0, 0, 100, 100), fillColor: '#ff0000' },
      ]);
      vi.runOnlyPendingTimers();
      // 矩形渲染会调用 fillRect
      expect(ctx.__callCount('fillRect')).toBeGreaterThanOrEqual(2);
    });

    it('选中图形后会调用 drawSelection（strokeRect 画选框+控制点）', () => {
      const { canvas, container } = makeCanvasAndContainer();
      engine.attach(canvas, container);
      engine.setSelectedId('r1');
      const ctx = (canvas as any)._mockContext as MockCanvasRenderingContext2D;
      ctx.__reset();

      engine.render([makeRect('r1', 0, 0, 100, 100)]);
      vi.runOnlyPendingTimers();

      // 选中框是 strokeRect，控制点也用 fillRect/strokeRect
      expect(ctx.__callCount('strokeRect')).toBeGreaterThanOrEqual(1);
    });
  });

  describe('renderThumbnail', () => {
    it('renderThumbnail 返回 dataURL 字符串', () => {
      const rect = makeRect('a', 0, 0, 100, 100);
      const url = RenderingEngine.renderThumbnail([rect], 320, 200, '#ffffff');
      expect(typeof url).toBe('string');
      expect(url.startsWith('data:')).toBe(true);
    });

    it('renderThumbnail 空数组也返回 dataURL', () => {
      const url = RenderingEngine.renderThumbnail([], 100, 100);
      expect(url.startsWith('data:')).toBe(true);
    });
  });

  describe('订阅与失效', () => {
    it('subscribe 每次渲染回调一次，可 unsubscribe', () => {
      const cb1 = vi.fn();
      const cb2 = vi.fn();
      const unsub = engine.subscribe(cb1);
      engine.subscribe(cb2);
      const { canvas, container } = makeCanvasAndContainer();
      engine.attach(canvas, container);
      vi.runOnlyPendingTimers();
      expect(cb1).toHaveBeenCalled();
      expect(cb2).toHaveBeenCalled();
      unsub();
      cb1.mockClear();
      cb2.mockClear();
      engine.invalidate();
      vi.runOnlyPendingTimers();
      expect(cb1).not.toHaveBeenCalled();
      expect(cb2).toHaveBeenCalled();
    });
  });
});
