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

  if (!selectedShape) {
    return (
      <div className="w-64 bg-white border-l border-gray-200 flex flex-col">
        <div className="h-12 flex items-center px-4 border-b border-gray-200">
          <span className="font-semibold text-gray-700">属性</span>
        </div>
        <div className="flex-1 p-4 text-sm text-gray-400 text-center">
          选择一个图形以查看属性
        </div>
      </div>
    );
  }

  return (
    <div className="w-64 bg-white border-l border-gray-200 flex flex-col">
      <div className="h-12 flex items-center px-4 border-b border-gray-200">
        <span className="font-semibold text-gray-700">属性</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">类型</label>
          <div className="text-sm text-gray-700 bg-gray-50 rounded px-3 py-2">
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
          <label className="block text-xs text-gray-500 mb-1">名称</label>
          <input
            type="text"
            value={selectedShape.name}
            onChange={(e) => updateShape(selectedShape.id, { name: e.target.value })}
            onBlur={handleBlur}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-400"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">X</label>
            <input
              type="number"
              value={Math.round(selectedShape.x)}
              onChange={(e) => handleNumberChange('x', Number(e.target.value))}
              onBlur={handleBlur}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-400"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Y</label>
            <input
              type="number"
              value={Math.round(selectedShape.y)}
              onChange={(e) => handleNumberChange('y', Number(e.target.value))}
              onBlur={handleBlur}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">宽度</label>
            <input
              type="number"
              value={Math.round(selectedShape.width)}
              onChange={(e) => handleNumberChange('width', Number(e.target.value))}
              onBlur={handleBlur}
              min="1"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-400"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">高度</label>
            <input
              type="number"
              value={Math.round(selectedShape.height)}
              onChange={(e) => handleNumberChange('height', Number(e.target.value))}
              onBlur={handleBlur}
              min="1"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-400"
            />
          </div>
        </div>

        {selectedShape.type === 'text' && (
          <>
            <div>
              <label className="block text-xs text-gray-500 mb-1">文字内容</label>
              <textarea
                value={selectedShape.text}
                onChange={(e) =>
                  updateShape(selectedShape.id, { text: e.target.value } as Partial<Shape>)
                }
                onBlur={handleBlur}
                rows={3}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-400 resize-none"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">字体大小</label>
              <input
                type="number"
                value={selectedShape.fontSize}
                onChange={(e) =>
                  updateShape(selectedShape.id, { fontSize: Number(e.target.value) } as Partial<Shape>)
                }
                onBlur={handleBlur}
                min="8"
                max="200"
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-400"
              />
            </div>
          </>
        )}

        <div>
          <label className="block text-xs text-gray-500 mb-1">描边颜色</label>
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
              className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-400"
            />
          </div>
        </div>

        {selectedShape.type !== 'line' && selectedShape.type !== 'pen' && (
          <div>
            <label className="block text-xs text-gray-500 mb-1">填充颜色</label>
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
                className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-400"
                placeholder="transparent"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs text-gray-500 mb-1">线条粗细</label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="1"
              max="50"
              value={selectedShape.strokeWidth}
              onChange={(e) => handleNumberChange('strokeWidth', Number(e.target.value))}
              onMouseUp={handleBlur}
              onTouchEnd={handleBlur}
              className="flex-1 accent-blue-500"
            />
            <span className="text-sm text-gray-600 w-8 text-right">{selectedShape.strokeWidth}</span>
          </div>
        </div>

        <div>
          <label className="block text-xs text-gray-500 mb-1">透明度</label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="0"
              max="100"
              value={selectedShape.opacity * 100}
              onChange={(e) => handleNumberChange('opacity', Number(e.target.value) / 100)}
              onMouseUp={handleBlur}
              onTouchEnd={handleBlur}
              className="flex-1 accent-blue-500"
            />
            <span className="text-sm text-gray-600 w-10 text-right">{Math.round(selectedShape.opacity * 100)}%</span>
          </div>
        </div>

        <div className="pt-2 border-t border-gray-100">
          <div className="text-xs text-gray-500 mb-2">状态</div>
          <div className="flex gap-2 text-sm">
            <span className={`px-2 py-1 rounded ${selectedShape.locked ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-500'}`}>
              {selectedShape.locked ? '已锁定' : '未锁定'}
            </span>
            <span className={`px-2 py-1 rounded ${selectedShape.hidden ? 'bg-gray-300 text-gray-600' : 'bg-green-100 text-green-600'}`}>
              {selectedShape.hidden ? '已隐藏' : '可见'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
