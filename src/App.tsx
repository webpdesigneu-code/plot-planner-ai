import { useState, useEffect } from 'react';
import MapComponent from './MapComponent';
import { Trash2, Ruler, Download, Camera, X, ChevronDown, ChevronUp } from 'lucide-react';
import * as turf from '@turf/turf';
import { Toaster, toast } from 'react-hot-toast';
import { validatePlacement } from './ValidationEngine';
import { generatePromptFromLayout } from './PromptGenerator';
import { generateImageFromGemini } from './GeminiClient';
import { ItemDatabase, getDef } from './ItemDatabase';
import type { ItemCategory } from './ItemDatabase';

export type PlacedItem = {
  id: string;
  type: string; // Dynamiczny ID z ItemDatabase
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
  
  // Nowe stany UI
  const [openCategory, setOpenCategory] = useState<ItemCategory | null>('budynki');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('plot-planner-items', JSON.stringify(placedItems));
  }, [placedItems]);

  const handleMapClick = (lat: number, lng: number) => {
    setSelectedItemId(null); // Odznacz obiekt przy kliknięciu w tło

    if (!selectedTool) return;

    if (selectedTool === 'measure') {
      setMeasurePoints(prev => [...prev, [lat, lng]]);
      return;
    }

    const def = getDef(selectedTool);
    if (!def) return;

    const newItem: PlacedItem = {
      id: Math.random().toString(36).substr(2, 9),
      type: selectedTool,
      lat,
      lng,
      widthMeters: def.widthMeters,
      heightMeters: def.heightMeters,
      rotation: 0,
    };

    // WALIDACJA PRAWA BUDOWLANEGO
    const validation = validatePlacement(newItem, placedItems);
    if (!validation.isValid) {
      toast.error(validation.message || 'Niepoprawna lokalizacja', { duration: 5000 });
      return; 
    }

    setPlacedItems([...placedItems, newItem]);
    setSelectedTool(null); 
    toast.success('Obiekt postawiony legalnie!', { duration: 2000 });
  };

  const handleItemMove = (id: string, lat: number, lng: number) => {
    const itemIndex = placedItems.findIndex(i => i.id === id);
    if (itemIndex === -1) return;
    
    const item = placedItems[itemIndex];
    const updatedItem = { ...item, lat, lng };
    
    const validation = validatePlacement(updatedItem, placedItems);
    if (!validation.isValid) {
      toast.error(validation.message || 'Niepoprawna lokalizacja', { id: 'drag-error' });
      return;
    }

    setPlacedItems(items => items.map(i => i.id === id ? updatedItem : i));
  };

  const handleItemClick = (id: string) => {
    setSelectedTool(null);
    setSelectedItemId(id);
  };

  const handleDeleteItem = (id: string) => {
    setPlacedItems(items => items.map(i => i.id === id ? { ...i, isDeleted: true } : i).filter(i => !(i as any).isDeleted)); // Hack dla usunięcia (lub filter po prostu)
    setPlacedItems(items => items.filter(i => i.id !== id));
    setSelectedItemId(null);
    toast.success('Obiekt usunięty');
  };

  const handleRotateItem = (id: string, rotation: number) => {
    setPlacedItems(items => items.map(i => i.id === id ? { ...i, rotation } : i));
  };

  const clearItems = () => setPlacedItems([]);
  const clearMeasure = () => setMeasurePoints([]);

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
      const generatedImageBase64 = await generateImageFromGemini(prompt);
      setAiImageUrl(generatedImageBase64);
    } catch (e: any) {
      console.error(e);
      setAiError(e.message || "Błąd generowania. Spróbuj ponownie.");
      setAiImageUrl('/assets/preview.png');
    } finally {
      setIsAiLoading(false);
    }
  };

  const categories: { id: ItemCategory, label: string }[] = [
    { id: 'budynki', label: 'Architektura i Domy' },
    { id: 'relaks', label: 'Relaks i Woda' },
    { id: 'zielen', label: 'Zieleń i Ogrody' },
    { id: 'infrastruktura', label: 'Infrastruktura' },
  ];

  const selectedItemData = selectedItemId ? placedItems.find(i => i.id === selectedItemId) : null;
  const selectedItemDef = selectedItemData ? getDef(selectedItemData.type) : null;

  return (
    <div className="flex h-screen w-full bg-gray-100 font-sans">
      <Toaster position="top-center" />
      
      {/* Sidebar */}
      <div className="w-80 bg-white shadow-xl flex flex-col z-10 relative">
        <div className="p-6 border-b border-gray-100 flex-shrink-0">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent tracking-tight">Plot Planner Pro</h1>
          <p className="text-sm text-gray-500 mt-1">Izdebno 98/11 i 98/13</p>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* PANEL EDYCJI OBIEKTU */}
          {selectedItemData && selectedItemDef ? (
            <div className="p-6 bg-blue-50 border-b border-blue-100 animate-in slide-in-from-top-2">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm uppercase font-bold text-blue-800 tracking-wider flex items-center gap-2">
                  <selectedItemDef.icon size={16} /> Edycja Obiektu
                </h2>
                <button onClick={() => setSelectedItemId(null)} className="text-blue-500 hover:bg-blue-100 p-1 rounded-full"><X size={16}/></button>
              </div>
              
              <div className="mb-4">
                <p className="font-semibold text-gray-800">{selectedItemDef.name}</p>
                <p className="text-xs text-gray-500">Wymiary: {selectedItemData.widthMeters}m x {selectedItemData.heightMeters}m</p>
              </div>

              <div className="mb-4">
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Obrót obiektu: {selectedItemData.rotation}°</label>
                <input 
                  type="range" min="0" max="359" value={selectedItemData.rotation}
                  onChange={(e) => handleRotateItem(selectedItemData.id, parseInt(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>

              <button 
                onClick={() => handleDeleteItem(selectedItemData.id)}
                className="w-full flex items-center justify-center gap-2 py-2 bg-red-100 text-red-700 rounded-md text-sm font-semibold hover:bg-red-200 transition-colors"
              >
                <Trash2 size={16} /> Usuń obiekt z mapy
              </button>
            </div>
          ) : (
            <div className="p-6">
              <h2 className="text-xs uppercase font-semibold text-gray-400 mb-4 tracking-wider">Narzędzia Główne</h2>
              <div className="space-y-3 mb-6">
                <button 
                  onClick={() => {
                    setSelectedTool(selectedTool === 'measure' ? null : 'measure');
                    if (selectedTool !== 'measure') setMeasurePoints([]);
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all ${selectedTool === 'measure' ? 'border-purple-500 bg-purple-50 shadow-sm' : 'border-gray-200 hover:border-purple-300 hover:bg-gray-50'}`}
                >
                  <div className="flex items-center">
                    <div className="bg-purple-100 p-2 rounded-md mr-3">
                      <Ruler size={20} className="text-purple-600" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium text-gray-800">Linijka (Odległość)</div>
                    </div>
                  </div>
                </button>

                {measurePoints.length > 0 && (
                  <div className="p-3 bg-purple-100 rounded-lg border border-purple-200">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs text-purple-800 font-semibold uppercase tracking-wider">Pomiar:</span>
                      <button onClick={clearMeasure} className="text-purple-600 hover:text-purple-900"><Trash2 size={16} /></button>
                    </div>
                    <div className="text-2xl font-bold text-purple-900">
                      {totalDistance.toFixed(1)} m
                    </div>
                  </div>
                )}
              </div>

              <h2 className="text-xs uppercase font-semibold text-gray-400 mb-2 tracking-wider">Biblioteka Obiektów</h2>
              <p className="text-xs text-gray-500 mb-4">Wybierz element i kliknij na mapie, by go postawić.</p>
              
              <div className="space-y-2">
                {categories.map(cat => (
                  <div key={cat.id} className="border border-gray-200 rounded-lg overflow-hidden bg-white">
                    <button 
                      onClick={() => setOpenCategory(openCategory === cat.id ? null : cat.id)}
                      className="w-full flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 transition-colors text-sm font-semibold text-gray-700"
                    >
                      {cat.label}
                      {openCategory === cat.id ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}
                    </button>
                    
                    {openCategory === cat.id && (
                      <div className="p-2 bg-white space-y-1">
                        {ItemDatabase.filter(i => i.category === cat.id).map(def => (
                          <button 
                            key={def.id}
                            onClick={() => setSelectedTool(selectedTool === def.id ? null : def.id)}
                            className={`w-full flex items-center p-2 rounded-md transition-all ${selectedTool === def.id ? 'bg-blue-100 border border-blue-300' : 'hover:bg-gray-50 border border-transparent'}`}
                          >
                            <div className="p-1.5 rounded mr-3" style={{ backgroundColor: def.color + '20' }}>
                              <def.icon size={16} color={def.color} />
                            </div>
                            <div className="text-left flex-1">
                              <div className="text-sm font-medium text-gray-800">{def.name}</div>
                              <div className="text-[10px] text-gray-500">{def.description}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50 flex flex-col gap-2 flex-shrink-0">
          <button 
            onClick={handleGenerateAI}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-blue-500 to-purple-600 rounded-md shadow-md text-sm font-bold text-white hover:from-blue-600 hover:to-purple-700 transition-all"
          >
            <Camera size={18} /> Wizualizacja AI 3D
          </button>
          
          <button 
            onClick={handleDownloadState}
            className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-white border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Download size={16} /> Zapisz Projekt
          </button>
          
          <button 
            onClick={clearItems}
            className="w-full py-2 px-4 bg-white border border-red-200 rounded-md shadow-sm text-sm font-medium text-red-600 hover:bg-red-50 mt-2"
          >
            Wyczyść całą mapę
          </button>
        </div>
      </div>

      {/* Map Area */}
      <div className="flex-1 relative">
        {selectedTool && selectedTool !== 'measure' && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[1000] bg-blue-600 text-white px-4 py-2 rounded-full shadow-lg font-medium text-sm animate-pulse flex items-center pointer-events-none">
            Kliknij na mapie, aby postawić: {getDef(selectedTool)?.name || selectedTool}
          </div>
        )}
        <MapComponent 
          onMapClick={handleMapClick} 
          placedItems={placedItems}
          onItemMove={handleItemMove}
          onItemClick={handleItemClick}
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
