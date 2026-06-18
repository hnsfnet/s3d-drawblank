import { useEffect, useState } from 'react';
import { useCanvasStore } from '../store';
import type { Template } from '../types';
import { generateTemplateThumbnail } from '../presetTemplates';
import { importFromJSON } from '../utils/exportUtils';

export const TemplateGallery = () => {
  const { templates, loadTemplates, loadTemplate, resetCanvas, setCurrentPage, importCanvasData } = useCanvasStore();
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  useEffect(() => {
    const newThumbnails: Record<string, string> = {};
    templates.forEach((t) => {
      if (t.thumbnail) {
        newThumbnails[t.id] = t.thumbnail;
      } else {
        newThumbnails[t.id] = generateTemplateThumbnail(t.shapes);
      }
    });
    setThumbnails(newThumbnails);
  }, [templates]);

  const presetTemplates = templates.filter((t) => t.isPreset);
  const customTemplates = templates.filter((t) => !t.isPreset);

  const handleSelectTemplate = (template: Template) => {
    loadTemplate(template);
  };

  const handleBlankCanvas = () => {
    resetCanvas();
    setCurrentPage('canvas');
  };

  const handleImportJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await importFromJSON(file);
      importCanvasData(data);
      setCurrentPage('canvas');
    } catch (err) {
      alert('导入失败：' + (err as Error).message);
    }
    e.target.value = '';
  };

  const renderTemplateCard = (template: Template) => (
    <div
      key={template.id}
      className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group"
      onClick={() => handleSelectTemplate(template)}
    >
      <div className="aspect-[16/10] bg-gray-50 overflow-hidden relative">
        {thumbnails[template.id] ? (
          <img
            src={thumbnails[template.id]}
            alt={template.name}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300">
            加载中...
          </div>
        )}
        {!template.isPreset && (
          <span className="absolute top-2 right-2 bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded">
            自定义
          </span>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-gray-800 mb-1">{template.name}</h3>
        <p className="text-sm text-gray-500 line-clamp-2">{template.description}</p>
      </div>
    </div>
  );

  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-blue-50 via-white to-purple-50 overflow-y-auto">
      <div className="px-12 py-10 border-b border-gray-100 bg-white/60 backdrop-blur">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-2 flex items-center gap-3">
                <span className="text-blue-600">绘板</span>
                <span className="text-gray-400 text-xl font-normal">模板库</span>
              </h1>
              <p className="text-gray-500">选择一个模板快速开始，或从空白画布开始创作</p>
            </div>
            <div className="flex gap-3">
              <label className="px-5 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 cursor-pointer transition-colors font-medium">
                📂 导入 JSON
                <input type="file" accept=".json" className="hidden" onChange={handleImportJSON} />
              </label>
              <button
                onClick={handleBlankCanvas}
                className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-md shadow-blue-200"
              >
                + 空白画布
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 px-12 py-8">
        <div className="max-w-6xl mx-auto">
          <section className="mb-10">
            <h2 className="text-lg font-semibold text-gray-700 mb-5 flex items-center gap-2">
              <span className="w-1 h-5 bg-blue-500 rounded-full" />
              推荐模板
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {presetTemplates.map(renderTemplateCard)}
            </div>
          </section>

          {customTemplates.length > 0 && (
            <section className="mb-10">
              <h2 className="text-lg font-semibold text-gray-700 mb-5 flex items-center gap-2">
                <span className="w-1 h-5 bg-green-500 rounded-full" />
                我的模板
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {customTemplates.map(renderTemplateCard)}
              </div>
            </section>
          )}

          {customTemplates.length === 0 && (
            <section>
              <h2 className="text-lg font-semibold text-gray-700 mb-5 flex items-center gap-2">
                <span className="w-1 h-5 bg-green-500 rounded-full" />
                我的模板
              </h2>
              <div className="bg-white/50 border border-dashed border-gray-300 rounded-xl p-10 text-center">
                <p className="text-gray-400 mb-2">还没有自定义模板</p>
                <p className="text-sm text-gray-400">在画布编辑时点击工具栏「保存为模板」即可创建</p>
              </div>
            </section>
          )}
        </div>
      </div>

      <div className="px-12 py-4 text-center text-sm text-gray-400 border-t border-gray-100 bg-white/40">
        绘板 · 在线白板协作工具
      </div>
    </div>
  );
};
