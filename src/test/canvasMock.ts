export interface CanvasCallRecord {
  method: string;
  args: unknown[];
}

export interface MockCanvasRenderingContext2D extends CanvasRenderingContext2D {
  __calls: CanvasCallRecord[];
  __getCalls(method?: string): CanvasCallRecord[];
  __reset(): void;
  __callCount(method?: string): number;
  canvas: HTMLCanvasElement;
}

type CtxKeys = keyof CanvasRenderingContext2D;

export function createMockCanvasContext(canvas: HTMLCanvasElement): MockCanvasRenderingContext2D {
  const calls: CanvasCallRecord[] = [];

  const makeRecordable = <K extends CtxKeys>(key: K, original: CanvasRenderingContext2D[K]): CanvasRenderingContext2D[K] => {
    if (typeof original === 'function') {
      return function (this: unknown, ...args: unknown[]) {
        calls.push({ method: key as string, args });
        try {
          return (original as Function).apply(this, args);
        } catch {
          return undefined;
        }
      } as CanvasRenderingContext2D[K];
    }
    return original;
  };

  const stateStack: Record<string, unknown>[] = [];
  const state: Record<string, unknown> = {};

  const proxy = new Proxy({} as CanvasRenderingContext2D, {
    get(_target, prop: string | symbol) {
      const key = prop as CtxKeys;
      if (prop === '__calls') return calls;
      if (prop === 'canvas') return canvas;
      if (prop === '__reset') return () => { calls.length = 0; Object.keys(state).forEach((k) => delete state[k]); stateStack.length = 0; };
      if (prop === '__getCalls') return (method?: string) => method ? calls.filter((c) => c.method === method) : calls;
      if (prop === '__callCount') return (method?: string) => method ? calls.filter((c) => c.method === method).length : calls.length;
      if (prop === 'save') return () => { stateStack.push({ ...state }); calls.push({ method: 'save', args: [] }); };
      if (prop === 'restore') return () => { if (stateStack.length) Object.assign(state, stateStack.pop()!); calls.push({ method: 'restore', args: [] }); };
      if (prop === 'measureText') {
        return ((text: string) => {
          calls.push({ method: 'measureText', args: [text] });
          return { width: text.length * (Number(state.font?.toString().match(/(\d+)/)?.[1]) || 12) * 0.6, height: 16 } as TextMetrics;
        }) as CanvasRenderingContext2D['measureText'];
      }
      if (prop === 'getImageData') {
        return ((sx: number, sy: number, sw: number, sh: number) => {
          calls.push({ method: 'getImageData', args: [sx, sy, sw, sh] });
          return new ImageData(sw, sh);
        }) as CanvasRenderingContext2D['getImageData'];
      }
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient' || prop === 'createPattern' || prop === 'createConicGradient') {
        return ((...args: unknown[]) => {
          calls.push({ method: prop as string, args });
          return {
            addColorStop: (...csArgs: unknown[]) => { calls.push({ method: 'addColorStop', args: csArgs }); },
          } as unknown as CanvasGradient;
        }) as unknown as CanvasRenderingContext2D[K];
      }

      if (typeof (CanvasRenderingContext2D.prototype as any)[key] === 'function') {
        return makeRecordable(key, (CanvasRenderingContext2D.prototype as any)[key]);
      }

      return state[key as string];
    },
    set(_target, prop: string | symbol, value: unknown) {
      state[prop as string] = value;
      return true;
    },
  });

  return proxy as unknown as MockCanvasRenderingContext2D;
}
