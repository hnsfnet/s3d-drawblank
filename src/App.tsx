import { useEffect } from 'react';
import { Toolbar } from './components/Toolbar';
import { Canvas } from './components/Canvas';
import { LayerPanel } from './components/LayerPanel';
import { PropertyPanel } from './components/PropertyPanel';
import { useCanvasStore } from './store';

function App() {
  const loadFromStorage = useCanvasStore((state) => state.loadFromStorage);
  const saveToStorage = useCanvasStore((state) => state.saveToStorage);

  useEffect(() => {
    loadFromStorage();

    const handleBeforeUnload = () => {
      saveToStorage();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [loadFromStorage, saveToStorage]);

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
