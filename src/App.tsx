import { useState, useEffect } from 'react';
import MapComponent from './MapComponent';
import { Home, Bath, Droplets, TreePine, Trash2, Ruler, Download, Camera, X } from 'lucide-react';
import * as turf from '@turf/turf';
import { Toaster, toast } from 'react-hot-toast';
import { validatePlacement } from './ValidationEngine';
import { generatePromptFromLayout } from './PromptGenerator';
import { generateImageFromGemini } from './GeminiClient';

export type PlacedItem = {
  id: string;
  type: 'cottage' | 'sauna' | 'jacuzzi' | 'bush';
  lat: number;
  lng: number;
  widthMeters: number;
  heightMeters: number;
  rotation: number;
};

function App() {
  const [placedItems, setPlacedItems] = useState<PlacedItem[]>(() => {
    const saved = localStorage.getItem('plot-planner-items');
    return saved ? JSON.parse(saved) : [];
  });
  const [selectedTool, setSelectedTool] = useState<string | null>(null);
  const [measurePoints, setMeasurePoints] = useState<[number, number][]>([]);
  const [showAiModal, setShowAiModal] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiImageUrl, setAiImageUrl] = useState<string>('/assets/preview.png');
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('plot-planner-items', JSON.stringify(placedItems));
  }, [placedItems]);

  const handleMapClick = (lat: number, lng: number) => {
    if (!selectedTool) return;

    if (selectedTool === 'measure') {
      setMeasurePoints(prev => [...prev, [lat, lng]]);
      return;
    }

    let widthMeters = 0;
    let heightMeters = 0;

    switch (selectedTool) {
      case 'cottage':
        widthMeters = 5;
        heightMeters = 7;
        break;
      case 'sauna':
        widthMeters = 2;
        heightMeters = 3;
        break;
      case 'jacuzzi':
        widthMeters = 2;
        heightMeters = 2;
        break;
      case 'bush':
        widthMeters = 1.5;
        heightMeters = 1.5;
        break;
    }

    const newItem: PlacedItem = {
      id: Math.random().toString(36).substr(2, 9),
      type: selectedTool as any,
      lat,
      lng,
      widthMeters,
      heightMeters,
      rotation: 0,
    };

    // WALIDACJA PRAWA BUDOWLANEGO
    const validation = validatePlacement(newItem, placedItems);
    if (!validation.isValid) {
      toast.error(validation.message || 'Niepoprawna lokalizacja', { duration: 5000 });
      return; // Odrzuć dodanie
    }

    setPlacedItems([...placedItems, newItem]);
    setSelectedTool(null); // Reset tool po postawieniu
    toast.success('Obiekt postawiony legalnie!', { duration: 2000 });
  };

  const handleItemMove = (id: string, lat: number, lng: number) => {
    // Kopia zapasowa w razie odrzucenia
    const itemIndex = placedItems.findIndex(i => i.id === id);
    if (itemIndex === -1) return;
    
    const item = placedItems[itemIndex];
    const updatedItem = { ...item, lat, lng };
    
    // Walidacja podczas przesuwania
    const validation = validatePlacement(updatedItem, placedItems);
    if (!validation.isValid) {
      toast.error(validation.message || 'Niepoprawna lokalizacja', { id: 'drag-error' });
      // Zwracamy obiekt na stare miejsce (nic nie robimy ze stanem)
      return;
    }

    // Jeśli OK, zapisz nową pozycję
    setPlacedItems(items => 
      items.map(i => i.id === id ? updatedItem : i)
    );
  };

  const clearItems = () => {
    setPlacedItems([]);
  };

  const clearMeasure = () => {
    setMeasurePoints([]);
  };

  let totalDistance = 0;
  if (measurePoints.length > 1) {
    try {
      const line = turf.lineString(measurePoints.map(p => [p[1], p[0]]));
      totalDistance = turf.length(line, { units: 'meters' });
    } catch (e) {
      console.error(e);
    }
  }

  const handleDownloadState = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(placedItems, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", "projekt-dzialki-izdebno.json");
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();
    toast.success('Projekt zapisany na komputerze!');
  };

  const handleGenerateAI = async () => {
    setShowAiModal(true);
    setIsAiLoading(true);
    setAiError(null);
    
    try {
      const prompt = generatePromptFromLayout(placedItems);
      console.log("Generowanie z promptem:", prompt);
      const generatedImageBase64 = await generateImageFromGemini(prompt);
      setAiImageUrl(generatedImageBase64);
    } catch (e: any) {
      console.error(e);
      setAiError(e.message || "Błąd generowania. Upewnij się, że klucz API w .env.local jest poprawny.");
      setAiImageUrl('/assets/preview.png'); // Fallback
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-gray-100 font-sans">
      <Toaster position="top-center" />
      {/* Sidebar */}
      <div className="w-80 bg-white shadow-xl flex flex-col z-10 relative">
        <div className="p-6 border-b border-gray-100">
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Plot Planner</h1>
          <p className="text-sm text-gray-500 mt-1">Izdebno 98/11 i 98/13</p>
        </div>

        <div className="p-6 flex-1 overflow-y-auto">
          <h2 className="text-xs uppercase font-semibold text-gray-400 mb-4 tracking-wider">Narzędzia</h2>

          <div className="space-y-3 mb-8">
            <button 
              onClick={() => {
                setSelectedTool(selectedTool === 'measure' ? null : 'measure');
                if (selectedTool !== 'measure') {
                  setMeasurePoints([]); // Czyszczenie przy nowym pomiarze
                }
              }}
              className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all ${selectedTool === 'measure' ? 'border-purple-500 bg-purple-50 shadow-sm' : 'border-gray-200 hover:border-purple-300 hover:bg-gray-50'}`}
            >
              <div className="flex items-center">
                <div className="bg-purple-100 p-2 rounded-md mr-3">
                  <Ruler size={20} className="text-purple-600" />
                </div>
                <div className="text-left">
                  <div className="font-medium text-gray-800">Miarka (Odległość)</div>
                </div>
              </div>
            </button>

            {measurePoints.length > 0 && (
              <div className="p-3 bg-purple-100 rounded-lg border border-purple-200">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs text-purple-800 font-semibold uppercase tracking-wider">Wynik pomiaru:</span>
                  <button onClick={clearMeasure} className="text-purple-600 hover:text-purple-900"><Trash2 size={16} /></button>
                </div>
                <div className="text-2xl font-bold text-purple-900">
                  {totalDistance.toFixed(1)} m
                </div>
                <div className="text-xs text-purple-700 mt-1">Klikaj na mapie, aby dodać punkty.</div>
              </div>
            )}
          </div>

          <h2 className="text-xs uppercase font-semibold text-gray-400 mb-4 tracking-wider">Obiekty (Kliknij aby wybrać)</h2>
          
          <div className="space-y-3">
            <button 
              onClick={() => setSelectedTool(selectedTool === 'cottage' ? null : 'cottage')}
              className={`w-full flex items-center p-3 rounded-lg border transition-all ${selectedTool === 'cottage' ? 'border-blue-500 bg-blue-50 shadow-sm' : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'}`}
            >
              <div className="bg-blue-100 p-2 rounded-md mr-3">
                <Home size={20} className="text-blue-600" />
              </div>
              <div className="text-left">
                <div className="font-medium text-gray-800">Domek 35m²</div>
                <div className="text-xs text-gray-500">Wymiary: 5m x 7m</div>
              </div>
            </button>

            <button 
              onClick={() => setSelectedTool(selectedTool === 'sauna' ? null : 'sauna')}
              className={`w-full flex items-center p-3 rounded-lg border transition-all ${selectedTool === 'sauna' ? 'border-orange-500 bg-orange-50 shadow-sm' : 'border-gray-200 hover:border-orange-300 hover:bg-gray-50'}`}
            >
              <div className="bg-orange-100 p-2 rounded-md mr-3">
                <Bath size={20} className="text-orange-600" />
              </div>
              <div className="text-left">
                <div className="font-medium text-gray-800">Sauna</div>
                <div className="text-xs text-gray-500">Wymiary: 2m x 3m</div>
              </div>
            </button>

            <button 
              onClick={() => setSelectedTool(selectedTool === 'jacuzzi' ? null : 'jacuzzi')}
              className={`w-full flex items-center p-3 rounded-lg border transition-all ${selectedTool === 'jacuzzi' ? 'border-cyan-500 bg-cyan-50 shadow-sm' : 'border-gray-200 hover:border-cyan-300 hover:bg-gray-50'}`}
            >
              <div className="bg-cyan-100 p-2 rounded-md mr-3">
                <Droplets size={20} className="text-cyan-600" />
              </div>
              <div className="text-left">
                <div className="font-medium text-gray-800">Jacuzzi</div>
                <div className="text-xs text-gray-500">Wymiary: 2m x 2m</div>
              </div>
            </button>

            <button 
              onClick={() => setSelectedTool(selectedTool === 'bush' ? null : 'bush')}
              className={`w-full flex items-center p-3 rounded-lg border transition-all ${selectedTool === 'bush' ? 'border-green-500 bg-green-50 shadow-sm' : 'border-gray-200 hover:border-green-300 hover:bg-gray-50'}`}
            >
              <div className="bg-green-100 p-2 rounded-md mr-3">
                <TreePine size={20} className="text-green-600" />
              </div>
              <div className="text-left">
                <div className="font-medium text-gray-800">Zieleń (Krzew)</div>
                <div className="text-xs text-gray-500">Wymiary: 1.5m x 1.5m</div>
              </div>
            </button>
          </div>
          
          <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h3 className="text-sm font-semibold text-yellow-800 mb-1">Jak używać?</h3>
            <ul className="text-xs text-yellow-700 space-y-1 list-disc pl-4">
              <li>Wybierz obiekt i <b>kliknij na mapie</b> by go postawić.</li>
              <li><b>Złap i przeciągnij</b> postawiony obiekt, aby go przesunąć.</li>
              <li>Wybierz <b>Miarkę</b> i klikaj by mierzyć odległość (np. między domkami).</li>
            </ul>
          </div>
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50 flex flex-col gap-2">
          <button 
            onClick={handleGenerateAI}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-blue-500 to-purple-600 rounded-md shadow-md text-sm font-bold text-white hover:from-blue-600 hover:to-purple-700 transition-all"
          >
            <Camera size={18} /> Wizualizacja AI 3D
          </button>
          
          <button 
            onClick={handleDownloadState}
            className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-white border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none"
          >
            <Download size={16} /> Zapisz Projekt (Pobierz)
          </button>
          
          <button 
            onClick={clearItems}
            className="w-full py-2 px-4 bg-white border border-red-200 rounded-md shadow-sm text-sm font-medium text-red-600 hover:bg-red-50 mt-2"
          >
            Wyczyść wszystkie obiekty
          </button>
        </div>
      </div>

      {/* Map Area */}
      <div className="flex-1 relative">
        {selectedTool && selectedTool !== 'measure' && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[1000] bg-blue-600 text-white px-4 py-2 rounded-full shadow-lg font-medium text-sm animate-pulse flex items-center pointer-events-none">
            Kliknij na mapie, aby postawić: {selectedTool.toUpperCase()}
          </div>
        )}
        {selectedTool === 'measure' && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[1000] bg-purple-600 text-white px-4 py-2 rounded-full shadow-lg font-medium text-sm animate-pulse flex items-center pointer-events-none">
            Klikaj na mapie, aby mierzyć odległość
          </div>
        )}
        <MapComponent 
          onMapClick={handleMapClick} 
          placedItems={placedItems}
          onItemMove={handleItemMove}
          measurePoints={measurePoints}
        />
      </div>

      {/* AI Modal */}
      {showAiModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[2000] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col relative">
            <button 
              onClick={() => setShowAiModal(false)}
              className="absolute top-4 right-4 bg-black/50 text-white rounded-full p-1 hover:bg-black/80 transition-colors z-10"
            >
              <X size={24} />
            </button>
            
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Hiperrealistyczna Wizualizacja</h2>
                <p className="text-sm text-gray-500">Generowana przez AI na podstawie Twojego układu obiektów.</p>
              </div>
            </div>
            
            <div className="bg-gray-100 relative min-h-[400px] flex items-center justify-center p-4">
              {isAiLoading ? (
                <div className="flex flex-col items-center justify-center text-gray-500">
                  <div className="w-16 h-16 border-4 border-blue-200 border-t-purple-600 rounded-full animate-spin mb-4"></div>
                  <p className="font-semibold text-lg animate-pulse">Łączenie z Nano Banana (Gemini API)...</p>
                  <p className="text-sm mt-2 opacity-70">Buduję prompt z mapy i renderuję obraz.</p>
                </div>
              ) : (
                <div className="flex flex-col items-center w-full">
                  {aiError && (
                    <div className="bg-red-100 text-red-700 p-3 rounded-md w-full mb-4 border border-red-200 text-sm">
                      <strong>Błąd AI:</strong> {aiError}
                      <p className="text-xs mt-1">Pokazuję obrazek zastępczy.</p>
                    </div>
                  )}
                  <img src={aiImageUrl} alt="Wizualizacja AI" className="w-full h-auto rounded shadow-lg max-h-[60vh] object-contain" />
                </div>
              )}
            </div>

            <div className="p-6 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
              <button 
                onClick={() => setShowAiModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-white"
              >
                Zamknij
              </button>
              <a 
                href={aiImageUrl} 
                download="wizualizacja_izdebno.jpg"
                className={`px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 flex items-center gap-2 ${isAiLoading ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}`}
              >
                <Download size={16} /> Pobierz Wizualizację
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
