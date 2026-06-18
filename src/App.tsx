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
  const setTheme = useCanvasStore((state) => state.setTheme);

  useEffect(() => {
    const savedTheme = (localStorage.getItem('huiban_theme') as 'light' | 'dark' | null) || 'light';
    setTheme(savedTheme);
    loadFromStorage();
    loadTemplates();

    const handleBeforeUnload = () => {
      saveToStorage();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [loadFromStorage, saveToStorage, loadTemplates, setTheme]);

  if (currentPage === 'templates') {
    return (
      <div className="h-screen bg-surface-alt">
        <TemplateGallery />
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-surface-alt text-text-primary">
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
