import { useCanvasStore } from '../store';
import type { Shape } from '../types';

export const PropertyPanel = () => {
  const { shapes, selectedId, updateShape, pushHistory } = useCanvasStore();

  const selectedShape = shapes.find((s) => s.id === selectedId);

  const handleNumberChange = (key: keyof Shape, value: number) => {
    if (!selectedShape) return;
    updateShape(selectedShape.id, { [key]: value } as Partial<Shape>);
  };

  const handleBlur = () => {
    pushHistory();
  };

  const inputCls =
    'w-full px-3 py-2 text-sm border border-border rounded focus:outline-none focus:border-accent';
  const labelCls = 'block text-xs text-text-secondary mb-1';

  if (!selectedShape) {
    return (
      <div className="w-64 bg-surface border-l border-border flex flex-col text-text-primary">
        <div className="h-12 flex items-center px-4 border-b border-border">
          <span className="font-semibold text-text-primary">属性</span>
        </div>
        <div className="flex-1 p-4 text-sm text-text-secondary text-center">
          选择一个图形以查看属性
        </div>
      </div>
    );
  }

  return (
    <div className="w-64 bg-surface border-l border-border flex flex-col text-text-primary">
      <div className="h-12 flex items-center px-4 border-b border-border">
        <span className="font-semibold text-text-primary">属性</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div>
          <label className={labelCls}>类型</label>
          <div className="text-sm text-text-primary bg-surface-alt rounded px-3 py-2">
            {{
              pen: '画笔',
              rectangle: '矩形',
              circle: '圆形',
              line: '直线',
              text: '文本',
            }[selectedShape.type]}
          </div>
        </div>

        <div>
          <label className={labelCls}>名称</label>
          <input
            type="text"
            value={selectedShape.name}
            onChange={(e) => updateShape(selectedShape.id, { name: e.target.value })}
            onBlur={handleBlur}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>X</label>
            <input
              type="number"
              value={Math.round(selectedShape.x)}
              onChange={(e) => handleNumberChange('x', Number(e.target.value))}
              onBlur={handleBlur}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Y</label>
            <input
              type="number"
              value={Math.round(selectedShape.y)}
              onChange={(e) => handleNumberChange('y', Number(e.target.value))}
              onBlur={handleBlur}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>宽度</label>
            <input
              type="number"
              value={Math.round(selectedShape.width)}
              onChange={(e) => handleNumberChange('width', Number(e.target.value))}
              onBlur={handleBlur}
              min="1"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>高度</label>
            <input
              type="number"
              value={Math.round(selectedShape.height)}
              onChange={(e) => handleNumberChange('height', Number(e.target.value))}
              onBlur={handleBlur}
              min="1"
              className={inputCls}
            />
          </div>
        </div>

        {selectedShape.type === 'text' && (
          <>
            <div>
              <label className={labelCls}>文字内容</label>
              <textarea
                value={selectedShape.text}
                onChange={(e) =>
                  updateShape(selectedShape.id, { text: e.target.value } as Partial<Shape>)
                }
                onBlur={handleBlur}
                rows={3}
                className={`${inputCls} resize-none`}
              />
            </div>
            <div>
              <label className={labelCls}>字体大小</label>
              <input
                type="number"
                value={selectedShape.fontSize}
                onChange={(e) =>
                  updateShape(selectedShape.id, { fontSize: Number(e.target.value) } as Partial<Shape>)
                }
                onBlur={handleBlur}
                min="8"
                max="200"
                className={inputCls}
              />
            </div>
          </>
        )}

        <div>
          <label className={labelCls}>描边颜色</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={selectedShape.strokeColor}
              onChange={(e) => {
                updateShape(selectedShape.id, { strokeColor: e.target.value });
                pushHistory();
              }}
              className="w-10 h-10 rounded cursor-pointer"
            />
            <input
              type="text"
              value={selectedShape.strokeColor}
              onChange={(e) => updateShape(selectedShape.id, { strokeColor: e.target.value })}
              onBlur={handleBlur}
              className={inputCls}
            />
          </div>
        </div>

        {selectedShape.type !== 'line' && selectedShape.type !== 'pen' && (
          <div>
            <label className={labelCls}>填充颜色</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={selectedShape.fillColor === 'transparent' ? '#ffffff' : selectedShape.fillColor}
                onChange={(e) => {
                  updateShape(selectedShape.id, { fillColor: e.target.value });
                  pushHistory();
                }}
                className="w-10 h-10 rounded cursor-pointer"
              />
              <input
                type="text"
                value={selectedShape.fillColor}
                onChange={(e) => updateShape(selectedShape.id, { fillColor: e.target.value })}
                onBlur={handleBlur}
                className={inputCls}
                placeholder="transparent"
              />
            </div>
          </div>
        )}

        <div>
          <label className={labelCls}>线条粗细</label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="1"
              max="50"
              value={selectedShape.strokeWidth}
              onChange={(e) => handleNumberChange('strokeWidth', Number(e.target.value))}
              onMouseUp={handleBlur}
              onTouchEnd={handleBlur}
              className="flex-1 accent-accent"
            />
            <span className="text-sm text-text-secondary w-8 text-right">{selectedShape.strokeWidth}</span>
          </div>
        </div>

        <div>
          <label className={labelCls}>透明度</label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="0"
              max="100"
              value={selectedShape.opacity * 100}
              onChange={(e) => handleNumberChange('opacity', Number(e.target.value) / 100)}
              onMouseUp={handleBlur}
              onTouchEnd={handleBlur}
              className="flex-1 accent-accent"
            />
            <span className="text-sm text-text-secondary w-10 text-right">{Math.round(selectedShape.opacity * 100)}%</span>
          </div>
        </div>

        <div className="pt-2 border-t border-border">
          <div className="text-xs text-text-secondary mb-2">状态</div>
          <div className="flex gap-2 text-sm">
            <span
              className={`px-2 py-1 rounded ${
                selectedShape.locked
                  ? 'bg-orange-500/20 text-orange-400'
                  : 'bg-surface-alt text-text-secondary'
              }`}
            >
              {selectedShape.locked ? '已锁定' : '未锁定'}
            </span>
            <span
              className={`px-2 py-1 rounded ${
                selectedShape.hidden
                  ? 'bg-text-secondary/20 text-text-secondary'
                  : 'bg-green-500/20 text-green-400'
              }`}
            >
              {selectedShape.hidden ? '已隐藏' : '可见'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
