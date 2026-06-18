import { useRef, useState, useEffect } from 'react';
import { useCanvasStore } from '../store';
import type { ToolType } from '../types';
import { exportToPNG, exportToSVG, exportToJSON, importFromJSON } from '../utils/exportUtils';
import { generateTemplateThumbnail } from '../presetTemplates';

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
    shapes,
    viewport,
    setCurrentTool,
    setStrokeColor,
    setFillColor,
    setStrokeWidth,
    undo,
    redo,
    deleteShape,
    setCurrentPage,
    saveAsTemplate,
    importCanvasData,
    pushHistory,
  } = useCanvasStore();

  const [exportOpen, setExportOpen] = useState(false);
  const [includeBackground, setIncludeBackground] = useState(true);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDesc, setTemplateDesc] = useState('');
  const exportRef = useRef<HTMLDivElement>(null);

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSaveTemplate = () => {
    if (!templateName.trim()) {
      alert('请输入模板名称');
      return;
    }
    const thumbnail = generateTemplateThumbnail(shapes);
    saveAsTemplate(templateName.trim(), templateDesc.trim(), thumbnail);
    setTemplateModalOpen(false);
    setTemplateName('');
    setTemplateDesc('');
    alert('模板保存成功！');
  };

  const handleImportJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await importFromJSON(file);
      importCanvasData(data);
      alert('导入成功！');
    } catch (err) {
      alert('导入失败：' + (err as Error).message);
    }
    e.target.value = '';
  };

  return (
    <div className="h-14 bg-white border-b border-gray-200 flex items-center px-4 gap-2 shadow-sm">
      <div className="flex items-center gap-1 mr-2">
        <button
          onClick={() => setCurrentPage('templates')}
          className="text-xl font-bold text-blue-600 hover:text-blue-700 transition-colors"
          title="返回模板库"
        >
          绘板
        </button>
        <button
          onClick={() => setCurrentPage('templates')}
          className="ml-2 text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
        >
          模板库
        </button>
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
          onChange={(e) => setStrokeWidth(Number(e.target.value), false)}
          onMouseUp={() => pushHistory()}
          onTouchEnd={() => pushHistory()}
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

      <div className="flex-1" />

      <div className="flex items-center gap-2">
        <label className="px-3 py-2 text-sm rounded-lg hover:bg-gray-100 text-gray-700 cursor-pointer transition-colors flex items-center gap-1">
          📂 导入
          <input type="file" accept=".json" className="hidden" onChange={handleImportJSON} />
        </label>

        <button
          onClick={() => {
            setTemplateName('');
            setTemplateDesc('');
            setTemplateModalOpen(true);
          }}
          className="px-3 py-2 text-sm rounded-lg hover:bg-gray-100 text-gray-700 transition-colors flex items-center gap-1"
        >
          ⭐ 存为模板
        </button>

        <div className="relative" ref={exportRef}>
          <button
            onClick={() => setExportOpen(!exportOpen)}
            className="px-4 py-2 text-sm rounded-lg bg-blue-500 hover:bg-blue-600 text-white transition-colors flex items-center gap-1 shadow-sm"
          >
            📤 导出
            <span className="text-xs">▼</span>
          </button>

          {exportOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
              <div className="px-4 py-2 border-b border-gray-100">
                <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeBackground}
                    onChange={(e) => setIncludeBackground(e.target.checked)}
                    className="accent-blue-500"
                  />
                  包含白色背景
                </label>
              </div>
              <button
                onClick={() => {
                  exportToPNG(shapes, includeBackground);
                  setExportOpen(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
              >
                🖼️ 导出为 PNG 图片
              </button>
              <button
                onClick={() => {
                  exportToSVG(shapes, includeBackground);
                  setExportOpen(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
              >
                ✏️ 导出为 SVG 矢量
              </button>
              <button
                onClick={() => {
                  exportToJSON(shapes, viewport);
                  setExportOpen(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
              >
                📋 导出为 JSON 文件
              </button>
            </div>
          )}
        </div>
      </div>

      {templateModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-96 p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">保存为模板</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">模板名称 *</label>
                <input
                  type="text"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="请输入模板名称"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-400"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">模板描述</label>
                <textarea
                  value={templateDesc}
                  onChange={(e) => setTemplateDesc(e.target.value)}
                  placeholder="请输入模板描述（可选）"
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-400 resize-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setTemplateModalOpen(false)}
                className="px-4 py-2 text-sm rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleSaveTemplate}
                className="px-4 py-2 text-sm rounded-lg bg-blue-500 hover:bg-blue-600 text-white transition-colors"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
