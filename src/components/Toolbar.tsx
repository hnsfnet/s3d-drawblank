import { useCanvasStore } from '../store';
import type { ToolType } from '../types';

const tools: { type: ToolType; icon: string; label: string }[] = [
  { type: 'select', icon: '↖', label: '选择' },
  { type: 'pen', icon: '✏️', label: '画笔' },
  { type: 'eraser', icon: '🧹', label: '橡皮擦' },
  { type: 'line', icon: '／', label: '直线' },
  { type: 'rectangle', icon: '▭', label: '矩形' },
  { type: 'circle', icon: '◯', label: '圆形' },
  { type: 'text', icon: 'T', label: '文本' },
];

const presetColors = [
  '#000000', '#ffffff', '#ef4444', '#f97316', '#eab308',
  '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899',
];

export const Toolbar = () => {
  const {
    currentTool,
    strokeColor,
    fillColor,
    strokeWidth,
    historyIndex,
    history,
    selectedId,
    setCurrentTool,
    setStrokeColor,
    setFillColor,
    setStrokeWidth,
    undo,
    redo,
    deleteShape,
  } = useCanvasStore();

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  return (
    <div className="h-14 bg-white border-b border-gray-200 flex items-center px-4 gap-2 shadow-sm">
      <div className="flex items-center gap-1 mr-4">
        <span className="text-xl font-bold text-blue-600">绘板</span>
      </div>

      <div className="h-8 w-px bg-gray-200 mx-2" />

      <div className="flex items-center gap-1">
        {tools.map((tool) => (
          <button
            key={tool.type}
            onClick={() => setCurrentTool(tool.type)}
            className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg transition-colors ${
              currentTool === tool.type
                ? 'bg-blue-500 text-white shadow-md'
                : 'hover:bg-gray-100 text-gray-700'
            }`}
            title={tool.label}
          >
            {tool.icon}
          </button>
        ))}
      </div>

      <div className="h-8 w-px bg-gray-200 mx-2" />

      <div className="flex items-center gap-2">
        <button
          onClick={undo}
          disabled={!canUndo}
          className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg transition-colors ${
            canUndo ? 'hover:bg-gray-100 text-gray-700' : 'text-gray-300 cursor-not-allowed'
          }`}
          title="撤销 (Ctrl+Z)"
        >
          ↶
        </button>
        <button
          onClick={redo}
          disabled={!canRedo}
          className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg transition-colors ${
            canRedo ? 'hover:bg-gray-100 text-gray-700' : 'text-gray-300 cursor-not-allowed'
          }`}
          title="重做 (Ctrl+Shift+Z)"
        >
          ↷
        </button>
        {selectedId && (
          <button
            onClick={() => deleteShape(selectedId)}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-lg hover:bg-red-50 text-red-500 transition-colors"
            title="删除 (Delete)"
          >
            🗑
          </button>
        )}
      </div>

      <div className="h-8 w-px bg-gray-200 mx-2" />

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">描边</span>
          <input
            type="color"
            value={strokeColor}
            onChange={(e) => setStrokeColor(e.target.value)}
            className="w-8 h-8 rounded cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">填充</span>
          <div className="relative">
            <input
              type="color"
              value={fillColor === 'transparent' ? '#ffffff' : fillColor}
              onChange={(e) => setFillColor(e.target.value)}
              className="w-8 h-8 rounded cursor-pointer"
            />
            {fillColor === 'transparent' && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-6 h-0.5 bg-red-500 rotate-45" />
              </div>
            )}
          </div>
          <button
            onClick={() => setFillColor(fillColor === 'transparent' ? '#ffffff' : 'transparent')}
            className="text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-600"
          >
            {fillColor === 'transparent' ? '无填充' : '透明'}
          </button>
        </div>
      </div>

      <div className="h-8 w-px bg-gray-200 mx-2" />

      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-500">粗细</span>
        <input
          type="range"
          min="1"
          max="50"
          value={strokeWidth}
          onChange={(e) => setStrokeWidth(Number(e.target.value))}
          className="w-24 accent-blue-500"
        />
        <span className="text-sm text-gray-600 w-8">{strokeWidth}</span>
      </div>

      <div className="h-8 w-px bg-gray-200 mx-2" />

      <div className="flex items-center gap-1">
        {presetColors.map((color) => (
          <button
            key={color}
            onClick={() => setStrokeColor(color)}
            className="w-6 h-6 rounded-full border-2 border-gray-200 hover:scale-110 transition-transform"
            style={{ backgroundColor: color }}
            title={color}
          />
        ))}
      </div>
    </div>
  );
};
