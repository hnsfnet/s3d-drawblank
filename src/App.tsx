import { useEffect } from 'react';
import { Toolbar } from './components/Toolbar';
import { Canvas } from './components/Canvas';
import { LayerPanel } from './components/LayerPanel';
import { PropertyPanel } from './components/PropertyPanel';
import { TemplateGallery } from './components/TemplateGallery';
import { useCanvasStore } from './store';

function App() {
  const currentPage = useCanvasStore((state) => state.currentPage);
  const loadFromStorage = useCanvasStore((state) => state.loadFromStorage);
  const saveToStorage = useCanvasStore((state) => state.saveToStorage);
  const loadTemplates = useCanvasStore((state) => state.loadTemplates);

  useEffect(() => {
    loadFromStorage();
    loadTemplates();

    const handleBeforeUnload = () => {
      saveToStorage();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [loadFromStorage, saveToStorage, loadTemplates]);

  if (currentPage === 'templates') {
    return (
      <div className="h-screen bg-gray-50">
        <TemplateGallery />
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      <Toolbar />
      <div className="flex-1 flex overflow-hidden">
        <LayerPanel />
        <Canvas />
        <PropertyPanel />
      </div>
    </div>
  );
}

export default App;
