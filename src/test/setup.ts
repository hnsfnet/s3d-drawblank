import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';
import { createMockCanvasContext, type MockCanvasRenderingContext2D } from './canvasMock';

if (!globalThis.requestAnimationFrame) {
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => {
    return setTimeout(() => cb(performance.now()), 0) as unknown as number;
  };
}
if (!globalThis.cancelAnimationFrame) {
  globalThis.cancelAnimationFrame = (id: number) => clearTimeout(id);
}

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

vi.mock('canvas', () => ({}));

HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, contextId: string) {
  if (contextId === '2d') {
    const mock = createMockCanvasContext(this) as unknown as CanvasRenderingContext2D;
    (this as any)._mockContext = mock;
    return mock;
  }
  return null as any;
};

export { createMockCanvasContext, type MockCanvasRenderingContext2D };
