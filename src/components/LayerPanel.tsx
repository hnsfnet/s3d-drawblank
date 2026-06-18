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
  const upBtnDisabled = (idx: number) => idx >= shapes.length - 1;
  const downBtnDisabled = (idx: number) => idx <= 0;

  return (
    <div className="w-64 bg-surface border-r border-border flex flex-col text-text-primary">
      <div className="h-12 flex items-center justify-between px-4 border-b border-border">
        <span className="font-semibold text-text-primary">图层</span>
        <span className="text-sm text-text-secondary">{shapes.length}</span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {shapes.length === 0 ? (
          <div className="p-4 text-sm text-text-secondary text-center">暂无图层</div>
        ) : (
          reversedShapes.map((shape, displayIndex) => {
            const realIndex = shapes.length - 1 - displayIndex;
            const isSelected = selectedId === shape.id;
            const isEditing = editingId === shape.id;

            return (
              <div
                key={shape.id}
                className={`group flex items-center gap-2 px-3 py-2 border-b border-border cursor-pointer transition-colors ${
                  isSelected ? 'bg-surface-alt border-l-4 border-l-accent' : 'hover:bg-surface-alt'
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
                    disabled={upBtnDisabled(realIndex)}
                    className={`text-xs w-5 h-4 flex items-center justify-center rounded hover:bg-border ${
                      upBtnDisabled(realIndex) ? 'text-text-secondary/40 cursor-not-allowed' : 'text-text-secondary'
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
                    disabled={downBtnDisabled(realIndex)}
                    className={`text-xs w-5 h-4 flex items-center justify-center rounded hover:bg-border ${
                      downBtnDisabled(realIndex) ? 'text-text-secondary/40 cursor-not-allowed' : 'text-text-secondary'
                    }`}
                    title="下移一层"
                  >
                    ▼
                  </button>
                </div>

                <div className="w-8 h-8 rounded flex items-center justify-center bg-surface-alt text-xs text-text-secondary shrink-0">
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
                    className="flex-1 px-1 py-0.5 text-sm border border-accent rounded outline-none bg-surface min-w-0"
                    autoFocus
                  />
                ) : (
                  <span className="flex-1 text-sm text-text-primary truncate">
                    {shape.name}
                  </span>
                )}

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleHidden(shape.id);
                    }}
                    className={`w-7 h-7 rounded flex items-center justify-center hover:bg-border text-sm ${
                      shape.hidden ? 'text-text-secondary/60' : 'text-text-secondary'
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
                    className={`w-7 h-7 rounded flex items-center justify-center hover:bg-border text-sm ${
                      shape.locked ? 'text-orange-500' : 'text-text-secondary'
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
