import { describe, it, expect } from 'vitest';
import { ShapeRegistry } from '../engine/ShapeRegistry';
import type { Shape as ShapeData } from '../types';
import { MockCanvasRenderingContext2D } from './canvasMock';
import type { Viewport } from '../types';

const defaultViewport: Viewport = { offsetX: 0, offsetY: 0, scale: 1 };
const scaledViewport: Viewport = { offsetX: 10, offsetY: 20, scale: 2 };

function makeCtx(): MockCanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  return canvas.getContext('2d') as unknown as MockCanvasRenderingContext2D;
}

function baseData<T extends ShapeData['type']>(type: T, extra: Omit<Extract<ShapeData, { type: T }>, keyof ShapeData | 'type'>): ShapeData {
  return {
    id: 'test-' + Math.random().toString(36).slice(2, 8),
    name: 'test',
    opacity: 1,
    locked: false,
    hidden: false,
    strokeColor: '#000000',
    fillColor: 'transparent',
    strokeWidth: 2,
    type,
    ...extra,
  } as ShapeData;
}

function roundTripTest(data: ShapeData) {
  const inst = ShapeRegistry.create(data);
  const serialized = inst.serialize();
  const restored = ShapeRegistry.deserialize(serialized);
  expect(restored.serialize()).toEqual(serialized);
  expect(restored.id).toEqual(inst.id);
}

describe('Shape 接口：RectangleShape', () => {
  const rectData: ShapeData = baseData('rectangle', {
    x: 10, y: 20, width: 100, height: 50,
  });

  it('draw 调用 fillRect/strokeRect 正确参数', () => {
    const ctx = makeCtx();
    const inst = ShapeRegistry.create(rectData);
    inst.draw(ctx, defaultViewport);
    expect(ctx.__callCount('strokeRect')).toBe(1);
    const [x, y, w, h] = ctx.__getCalls('strokeRect')[0].args as number[];
    expect(x).toBe(10); expect(y).toBe(20); expect(w).toBe(100); expect(h).toBe(50);
  });

  it('draw 在缩放 viewport 下正确应用坐标变换', () => {
    const ctx = makeCtx();
    const inst = ShapeRegistry.create(rectData);
    inst.draw(ctx, scaledViewport);
    const [x, y, w, h] = ctx.__getCalls('strokeRect')[0].args as number[];
    // world * scale + offset = 10*2+10=30, 20*2+20=60, 100*2=200, 50*2=100
    expect(x).toBe(30); expect(y).toBe(60); expect(w).toBe(200); expect(h).toBe(100);
  });

  it('hitTest 对图形内部返回 true，边界和外部 false', () => {
    const inst = ShapeRegistry.create(rectData);
    expect(inst.hitTest(10, 20)).toBe(true);    // 左上角
    expect(inst.hitTest(50, 40)).toBe(true);    // 中心
    expect(inst.hitTest(110, 70)).toBe(true);   // 右下角
    expect(inst.hitTest(9, 20)).toBe(false);    // x 外
    expect(inst.hitTest(10, 19)).toBe(false);   // y 外
    expect(inst.hitTest(111, 70)).toBe(false);  // w 外
  });

  it('getBounds 返回正确包围盒', () => {
    const inst = ShapeRegistry.create(rectData);
    const b = inst.getBounds();
    expect(b).toEqual({ x: 10, y: 20, width: 100, height: 50 });
  });

  it('serialize/deserialize 往返一致', () => roundTripTest(rectData));
});

describe('Shape 接口：CircleShape', () => {
  const circleData: ShapeData = baseData('circle', {
    x: 50, y: 50, width: 100, height: 80,
  });

  it('draw 调用 ellipse', () => {
    const ctx = makeCtx();
    const inst = ShapeRegistry.create(circleData);
    inst.draw(ctx, defaultViewport);
    expect(ctx.__callCount('ellipse')).toBe(1);
    const [cx, cy, rx, ry] = ctx.__getCalls('ellipse')[0].args as number[];
    // cx = x + width/2, cy = y + height/2, rx = width/2, ry = height/2
    expect(cx).toBe(100); expect(cy).toBe(90); expect(rx).toBe(50); expect(ry).toBe(40);
  });

  it('draw 缩放后正确', () => {
    const ctx = makeCtx();
    const inst = ShapeRegistry.create(circleData);
    inst.draw(ctx, scaledViewport);
    const [cx, cy, rx, ry] = ctx.__getCalls('ellipse')[0].args as number[];
    // world cx=100 → screen=100*2+10=210; cy=90 → 90*2+20=200; rx=50*2=100; ry=40*2=80
    expect(cx).toBe(210); expect(cy).toBe(200); expect(rx).toBe(100); expect(ry).toBe(80);
  });

  it('hitTest 圆心 true，椭圆内 true，外 false', () => {
    const inst = ShapeRegistry.create(circleData);
    expect(inst.hitTest(100, 90)).toBe(true);  // 中心
    expect(inst.hitTest(50, 50)).toBe(true);   // 左上
    expect(inst.hitTest(150, 130)).toBe(true); // 右下
    expect(inst.hitTest(100, 50)).toBe(true);  // 上顶点
    expect(inst.hitTest(100, 130)).toBe(true); // 下顶点
    expect(inst.hitTest(0, 0)).toBe(false);
    expect(inst.hitTest(200, 200)).toBe(false);
  });

  it('getBounds 返回外接矩形', () => {
    const inst = ShapeRegistry.create(circleData);
    const b = inst.getBounds();
    expect(b).toEqual({ x: 50, y: 50, width: 100, height: 80 });
  });

  it('serialize/deserialize 往返一致', () => roundTripTest(circleData));
});

describe('Shape 接口：LineShape', () => {
  const lineData: ShapeData = baseData('line', {
    x: 10, y: 10, width: 80, height: 80,
    startPoint: { x: 10, y: 10 },
    endPoint: { x: 90, y: 90 },
  });

  it('draw 调用 moveTo/lineTo/stroke', () => {
    const ctx = makeCtx();
    const inst = ShapeRegistry.create(lineData);
    inst.draw(ctx, defaultViewport);
    expect(ctx.__callCount('moveTo')).toBeGreaterThanOrEqual(1);
    expect(ctx.__callCount('lineTo')).toBeGreaterThanOrEqual(1);
  });

  it('hitTest 线上点返回 true，远离的返回 false', () => {
    const inst = ShapeRegistry.create(lineData);
    // 距离直线距离为 0
    expect(inst.hitTest(10, 10)).toBe(true);
    expect(inst.hitTest(50, 50)).toBe(true);
    expect(inst.hitTest(90, 90)).toBe(true);
    // 距离较远的
    expect(inst.hitTest(10, 90)).toBe(false);
    expect(inst.hitTest(50, 10)).toBe(false);
  });

  it('getBounds 覆盖起点和终点', () => {
    const inst = ShapeRegistry.create(lineData);
    const b = inst.getBounds();
    expect(b.x).toBe(10); expect(b.y).toBe(10);
    expect(b.width).toBe(80); expect(b.height).toBe(80);
  });

  it('serialize/deserialize 往返一致', () => roundTripTest(lineData));
});

describe('Shape 接口：PenShape', () => {
  const penData: ShapeData = baseData('pen', {
    x: 0, y: 0, width: 100, height: 100,
    points: [
      { x: 10, y: 10 }, { x: 20, y: 20 }, { x: 30, y: 15 },
    ],
  });

  it('draw 多次 lineTo', () => {
    const ctx = makeCtx();
    const inst = ShapeRegistry.create(penData);
    inst.draw(ctx, defaultViewport);
    // 每个点 moveTo/lineTo
    expect(ctx.__callCount('lineTo')).toBeGreaterThanOrEqual(2);
  });

  it('hitTest 对笔画上的点返回 true', () => {
    const inst = ShapeRegistry.create(penData);
    expect(inst.hitTest(10, 10)).toBe(true);
    expect(inst.hitTest(20, 20)).toBe(true);
    expect(inst.hitTest(1000, 1000)).toBe(false);
  });

  it('getBounds 包含所有点', () => {
    const inst = ShapeRegistry.create(penData);
    const b = inst.getBounds();
    expect(b.x).toBeLessThanOrEqual(10);
    expect(b.y).toBeLessThanOrEqual(10);
    expect(b.x + b.width).toBeGreaterThanOrEqual(30);
    expect(b.y + b.height).toBeGreaterThanOrEqual(20);
  });

  it('serialize/deserialize 往返一致', () => roundTripTest(penData));
});

describe('Shape 接口：TextShape', () => {
  const textData: ShapeData = baseData('text', {
    x: 50, y: 100, width: 120, height: 32,
    text: 'Hello 绘板',
    fontSize: 24,
  });

  it('draw 调用 fillText', () => {
    const ctx = makeCtx();
    const inst = ShapeRegistry.create(textData);
    inst.draw(ctx, defaultViewport);
    const calls = ctx.__getCalls('fillText');
    expect(calls.length).toBeGreaterThanOrEqual(1);
    expect(calls[0].args[0]).toBe('Hello 绘板');
  });

  it('hitTest 文本矩形内为 true', () => {
    const inst = ShapeRegistry.create(textData);
    expect(inst.hitTest(50, 100)).toBe(true);
    expect(inst.hitTest(100, 120)).toBe(true);
    expect(inst.hitTest(0, 0)).toBe(false);
  });

  it('getBounds 返回 x,y,width,height', () => {
    const inst = ShapeRegistry.create(textData);
    const b = inst.getBounds();
    expect(b).toEqual({ x: 50, y: 100, width: 120, height: 32 });
  });

  it('serialize/deserialize 往返一致', () => roundTripTest(textData));
});

describe('ShapeRegistry.getTools 列表完整性', () => {
  it('返回 7 个工具', () => {
    const tools = ShapeRegistry.getTools();
    expect(tools.length).toBe(7);
    const types = tools.map((t) => t.type);
    expect(types).toContain('select');
    expect(types).toContain('pen');
    expect(types).toContain('eraser');
    expect(types).toContain('line');
    expect(types).toContain('rectangle');
    expect(types).toContain('circle');
    expect(types).toContain('text');
  });

  it('create 未知类型抛错', () => {
    expect(() => ShapeRegistry.create({ type: 'wtf' as any, id: 'x' } as ShapeData)).toThrow();
  });
});

describe('Shape 控制点缩放', () => {
  it('矩形右下角点放大后 bounds 正确', () => {
    const inst = ShapeRegistry.create(baseData('rectangle', { x: 0, y: 0, width: 100, height: 100 }));
    const b0 = inst.getBounds();
    inst.resize('se', { x: 200, y: 200 }, b0);
    const b1 = inst.getBounds();
    expect(b1.x).toBe(0);
    expect(b1.y).toBe(0);
    expect(b1.width).toBe(200);
    expect(b1.height).toBe(200);
  });

  it('矩形左上角点缩小后 bounds 正确', () => {
    const inst = ShapeRegistry.create(baseData('rectangle', { x: 100, y: 100, width: 100, height: 100 }));
    const b0 = inst.getBounds();
    inst.resize('nw', { x: 150, y: 150 }, b0);
    const b1 = inst.getBounds();
    expect(b1.x).toBe(150);
    expect(b1.y).toBe(150);
    expect(b1.x + b1.width).toBe(200);
    expect(b1.y + b1.height).toBe(200);
  });
});
