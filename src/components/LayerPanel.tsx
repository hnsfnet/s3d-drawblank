import { useState } from 'react';
import { useCanvasStore } from '../store';
import type { Shape } from '../types';

const shapeTypeLabels: Record<Shape['type'], string> = {
  pen: '画笔',
  rectangle: '矩形',
  circle: '圆形',
  line: '直线',
  text: '文本',
};

export const LayerPanel = () => {
  const {
    shapes,
    selectedId,
    setSelectedId,
    moveLayer,
    toggleLock,
    toggleHidden,
    renameShape,
  } = useCanvasStore();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const handleStartRename = (shape: Shape) => {
    setEditingId(shape.id);
    setEditName(shape.name);
  };

  const handleFinishRename = (id: string) => {
    if (editName.trim()) {
      renameShape(id, editName.trim());
    }
    setEditingId(null);
  };

  const reversedShapes = [...shapes].reverse();

  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="h-12 flex items-center justify-between px-4 border-b border-gray-200">
        <span className="font-semibold text-gray-700">图层</span>
        <span className="text-sm text-gray-400">{shapes.length}</span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {shapes.length === 0 ? (
          <div className="p-4 text-sm text-gray-400 text-center">暂无图层</div>
        ) : (
          reversedShapes.map((shape, displayIndex) => {
            const realIndex = shapes.length - 1 - displayIndex;
            const isSelected = selectedId === shape.id;
            const isEditing = editingId === shape.id;

            return (
              <div
                key={shape.id}
                className={`group flex items-center gap-2 px-3 py-2 border-b border-gray-100 cursor-pointer transition-colors ${
                  isSelected ? 'bg-blue-50 border-l-4 border-l-blue-500' : 'hover:bg-gray-50'
                } ${shape.hidden ? 'opacity-50' : ''}`}
                onClick={() => !isEditing && setSelectedId(shape.id)}
                onDoubleClick={() => handleStartRename(shape)}
              >
                <div className="flex flex-col gap-0.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      moveLayer(shape.id, 'up');
                    }}
                    disabled={realIndex >= shapes.length - 1}
                    className={`text-xs w-5 h-4 flex items-center justify-center rounded hover:bg-gray-200 ${
                      realIndex >= shapes.length - 1 ? 'text-gray-300 cursor-not-allowed' : 'text-gray-500'
                    }`}
                    title="上移一层"
                  >
                    ▲
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      moveLayer(shape.id, 'down');
                    }}
                    disabled={realIndex <= 0}
                    className={`text-xs w-5 h-4 flex items-center justify-center rounded hover:bg-gray-200 ${
                      realIndex <= 0 ? 'text-gray-300 cursor-not-allowed' : 'text-gray-500'
                    }`}
                    title="下移一层"
                  >
                    ▼
                  </button>
                </div>

                <div className="w-8 h-8 rounded flex items-center justify-center bg-gray-100 text-xs text-gray-600 shrink-0">
                  {shapeTypeLabels[shape.type]}
                </div>

                {isEditing ? (
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={() => handleFinishRename(shape.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleFinishRename(shape.id);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className="flex-1 px-1 py-0.5 text-sm border border-blue-400 rounded outline-none bg-white min-w-0"
                    autoFocus
                  />
                ) : (
                  <span className="flex-1 text-sm text-gray-700 truncate">
                    {shape.name}
                  </span>
                )}

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleHidden(shape.id);
                    }}
                    className={`w-7 h-7 rounded flex items-center justify-center hover:bg-gray-200 text-sm ${
                      shape.hidden ? 'text-gray-400' : 'text-gray-600'
                    }`}
                    title={shape.hidden ? '显示' : '隐藏'}
                  >
                    {shape.hidden ? '🙈' : '👁'}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleLock(shape.id);
                    }}
                    className={`w-7 h-7 rounded flex items-center justify-center hover:bg-gray-200 text-sm ${
                      shape.locked ? 'text-orange-500' : 'text-gray-600'
                    }`}
                    title={shape.locked ? '解锁' : '锁定'}
                  >
                    {shape.locked ? '🔒' : '🔓'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
