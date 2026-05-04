import * as turf from '@turf/turf';
import { PLOT_11, PLOT_13 } from './plots';
import type { PlacedItem } from './App';

// Obliczanie granic elementu na podstawie jego środka i wymiarów
export const getItemPolygon = (lat: number, lng: number, widthMeters: number, heightMeters: number) => {
  const latMeters = 111320;
  const lngMeters = 111320 * Math.cos(lat * (Math.PI / 180));

  const halfWidthDeg = (widthMeters / 2) / lngMeters;
  const halfHeightDeg = (heightMeters / 2) / latMeters;

  // Tworzymy punkty prostokąta: NW, NE, SE, SW, NW (zamknięty poligon)
  // Turf wymaga współrzędnych [Lng, Lat]
  return turf.polygon([[
    [lng - halfWidthDeg, lat + halfHeightDeg],
    [lng + halfWidthDeg, lat + halfHeightDeg],
    [lng + halfWidthDeg, lat - halfHeightDeg],
    [lng - halfWidthDeg, lat - halfHeightDeg],
    [lng - halfWidthDeg, lat + halfHeightDeg]
  ]]);
};

// Złączona działka (98/11 i 98/13 połączone)
// Konwersja z formatu Leaflet [Lat, Lng] na Turf [Lng, Lat]
const plot11Poly = turf.polygon([[...PLOT_11.map(p => [p[1], p[0]])]]);
const plot13Poly = turf.polygon([[...PLOT_13.map(p => [p[1], p[0]])]]);
export const masterPlot = turf.union(turf.featureCollection([plot11Poly, plot13Poly]));

// Obliczenie pola powierzchni złączonej działki w m2
export const masterPlotArea = masterPlot ? turf.area(masterPlot) : 0;

// Automatyczna linia brzegowa do wyliczenia strefy 100m
const autoShorelinePoints: [number, number][] = [
  [52.74379413262372, 17.640435606224493], 
  [52.743819542242605, 17.640546461498904], 
  [52.74383273275887, 17.640599071555762], 
  [52.743923094587295, 17.640820901759273]
];
const shorelineLine = turf.lineString(autoShorelinePoints.map(p => [p[1], p[0]]));
export const lakeBuffer = turf.buffer(shorelineLine, 100, { units: 'meters' });

interface ValidationResult {
  isValid: boolean;
  message?: string;
}

export const validatePlacement = (
  itemToPlace: PlacedItem, 
  existingItems: PlacedItem[]
): ValidationResult => {
  
  const itemPoly = getItemPolygon(itemToPlace.lat, itemToPlace.lng, itemToPlace.widthMeters, itemToPlace.heightMeters);
  
  if (!masterPlot) {
    return { isValid: false, message: "Błąd geometrii działek." };
  }

  // 0. Sprawdzenie czy obiekt w ogóle leży na działce
  const isInsidePlot = turf.booleanContains(masterPlot, itemPoly) || turf.booleanWithin(itemPoly, masterPlot);
  if (!isInsidePlot && !turf.intersect(turf.featureCollection([masterPlot, itemPoly]))) {
    return { isValid: false, message: "Obiekt musi znajdować się na Twojej działce." };
  }

  // 1. Walidacja strefy brzegowej (100m)
  if (lakeBuffer && turf.booleanIntersects(itemPoly, lakeBuffer)) {
    return { isValid: false, message: "Niezgodne z prawem! Obiekt znajduje się w ustawowej, 100-metrowej strefie ochronnej linii brzegowej." };
  }

  // 2. Walidacja odległości od zewnętrznych granic działki (4m)
  // Obliczamy najkrótszą odległość od poligonu obiektu do linii granicznej złączonej działki
  // W Turfie pointToLineDistance działa dla punktów, ale możemy zmierzyć odległość nakładając bufor 4m na krawędzie
  const outerBoundary = turf.polygonToLine(masterPlot as any);
  if (outerBoundary) {
    const lines = turf.flatten(outerBoundary as any);
    const itemCoords = itemPoly.geometry.coordinates[0];
    for (const coord of itemCoords) {
      let minDist = Infinity;
      turf.featureEach(lines, (currentLine) => {
        const d = turf.pointToLineDistance(turf.point(coord), currentLine as any, { units: 'meters' });
        if (d < minDist) minDist = d;
      });
      
      if (minDist < 4) {
        return { isValid: false, message: `Za blisko granicy! Prawo wymaga min. 4 metrów od granicy zewnętrznej (odległość wynosi ${minDist.toFixed(1)}m).` };
      }
    }
  }

  // 3. Gęstość zabudowy (Max 1 domek 35m2 na każde 500m2)
  if (itemToPlace.type === 'cottage') {
    const existingCottagesCount = existingItems.filter(i => i.type === 'cottage' && i.id !== itemToPlace.id).length;
    const maxAllowedCottages = Math.floor(masterPlotArea / 500);
    
    if (existingCottagesCount >= maxAllowedCottages) {
      return { isValid: false, message: `Osiągnięto limit gęstości zabudowy! Powierzchnia działki (${Math.round(masterPlotArea)}m²) pozwala na maks. ${maxAllowedCottages} domek/i (1 na 500m²).` };
    }
  }

  // 4. Nakładanie się na inne obiekty
  for (const existing of existingItems) {
    if (existing.id === itemToPlace.id) continue;
    const existingPoly = getItemPolygon(existing.lat, existing.lng, existing.widthMeters, existing.heightMeters);
    if (turf.booleanIntersects(itemPoly, existingPoly)) {
      return { isValid: false, message: "Kolizja! Obiekty nie mogą na siebie nachodzić." };
    }
  }

  return { isValid: true };
};
