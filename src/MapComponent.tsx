import { useState, useEffect } from 'react';
import { MapContainer, WMSTileLayer, useMapEvents, Polygon, Polyline, useMap, CircleMarker, Tooltip, SVGOverlay } from 'react-leaflet';
import * as turf from '@turf/turf';
import type { PlacedItem } from './App';
import { getDef } from './ItemDatabase';
import { PLOT_11, PLOT_13 } from './plots';

interface MapEventsProps {
  onMapClick: (lat: number, lng: number) => void;
  draggingId: string | null;
  onItemMove: (id: string, lat: number, lng: number) => void;
  setDraggingId: (id: string | null) => void;
}

function MapEvents({ onMapClick, draggingId, onItemMove, setDraggingId }: MapEventsProps) {
  const map = useMap();
  
  useMapEvents({
    click(e) {
      if (!draggingId) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      }
    },
    mousemove(e) {
      if (draggingId) {
        onItemMove(draggingId, e.latlng.lat, e.latlng.lng);
      }
    },
    mouseup() {
      if (draggingId) {
        setDraggingId(null);
        map.dragging.enable();
      }
    }
  });
  return null;
}

function FitBounds({ polygons }: { polygons: [number, number][][][] }) {
  const map = useMap();
  useEffect(() => {
    if (polygons.length > 0) {
      const allCoords = polygons.flat(2) as [number, number][];
      if (allCoords.length > 0) {
        map.fitBounds(allCoords);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]); // Zależność tylko od mapy, wykonuje się raz na montaż
  return null;
}

interface MapComponentProps {
  onMapClick: (lat: number, lng: number) => void;
  placedItems: PlacedItem[];
  onItemMove: (id: string, lat: number, lng: number) => void;
  onItemClick?: (id: string) => void;
  measurePoints: [number, number][];
}

export default function MapComponent({ 
  onMapClick, 
  placedItems,
  onItemMove,
  onItemClick,
  measurePoints
}: MapComponentProps) {
  
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const getBoundsFromCenterAndSize = (lat: number, lng: number, widthMeters: number, heightMeters: number) => {
    const latMeters = 111320;
    const lngMeters = 111320 * Math.cos(lat * (Math.PI / 180));

    const halfWidthDeg = (widthMeters / 2) / lngMeters;
    const halfHeightDeg = (heightMeters / 2) / latMeters;

    return [
      [lat - halfHeightDeg, lng - halfWidthDeg],
      [lat + halfHeightDeg, lng + halfWidthDeg]
    ] as [[number, number], [number, number]];
  };

  // Automatyczna linia brzegowa (tylko dolna krawędź działek przylegająca do jeziora)
  const autoShorelinePoints: [number, number][] = [
    [52.74379413262372,17.640435606224493], // SW róg działki 98/13
    [52.743819542242605,17.640546461498904], // granica między 98/13 a 98/11
    [52.74383273275887,17.640599071555762], // załamanie 98/11
    [52.743923094587295,17.640820901759273]  // SE róg działki 98/11
  ];

  let bufferPolygonGeoJSON: any = null;
  try {
    const line = turf.lineString(autoShorelinePoints.map(p => [p[1], p[0]]));
    
    // Używamy natywnego wyliczenia bufora na 100 metrów.
    // Usunięto sztuczną korektę cosinusem, ponieważ problemem był punkt linii brzegowej umieszczony o 68m za wysoko.
    const buffer = turf.buffer(line, 100, { units: 'meters' });
    bufferPolygonGeoJSON = buffer;
  } catch (e) {
    console.error("Buffer calculation error", e);
  }

  const renderBufferPolygons = () => {
    if (!bufferPolygonGeoJSON) return null;
    
    const type = bufferPolygonGeoJSON.geometry.type;
    const coordinates = bufferPolygonGeoJSON.geometry.coordinates;
    const paths: [number, number][][] = [];

    if (type === 'Polygon') {
      coordinates.forEach((ring: any) => {
        paths.push(ring.map((coord: any) => [coord[1], coord[0]]));
      });
    } else if (type === 'MultiPolygon') {
       coordinates.forEach((polygon: any) => {
         polygon.forEach((ring: any) => {
           paths.push(ring.map((coord: any) => [coord[1], coord[0]]));
         });
       });
    }

    return paths.map((path, idx) => (
      <Polygon 
        key={`buffer-${idx}`} 
        positions={path} 
        pathOptions={{ color: 'red', fillColor: 'red', fillOpacity: 0.15, weight: 2, dashArray: '5, 5' }} 
      />
    ));
  };

  // Komponent do obsługi wyłączania przesuwania mapy na czas drag&drop domku
  const DraggableImage = ({ item, bounds }: { item: PlacedItem, bounds: [[number, number], [number, number]] }) => {
    const map = useMap();
    
    const def = getDef(item.type);
    if (!def) return null;

    // SVG element
    return (
      <SVGOverlay 
        bounds={bounds}
        interactive={true}
        className={`${item.id === draggingId ? 'cursor-grabbing opacity-80' : 'cursor-grab shadow-xl'} pointer-events-auto`}
        eventHandlers={{
          mousedown: (e) => {
            e.originalEvent.stopPropagation();
            map.dragging.disable();
            setDraggingId(item.id);
          },
          click: (e) => {
            e.originalEvent.stopPropagation();
            if (onItemClick) onItemClick(item.id);
          }
        }}
      >
        <g style={{ transformOrigin: 'center', transform: `rotate(${item.rotation || 0}deg)`, transition: 'transform 0.2s ease' }}>
          {def.imageUrl ? (
            <image href={def.imageUrl} width="100%" height="100%" preserveAspectRatio="none" />
          ) : (
            <g>
              <rect x="0" y="0" width="100%" height="100%" fill={def.color} opacity="0.8" />
              <text 
                x="50%" y="50%" 
                dominantBaseline="middle" 
                textAnchor="middle" 
                fill="white" 
                fontSize="30%" 
                fontWeight="bold"
              >
                {def.name.substring(0, 3).toUpperCase()}
              </text>
            </g>
          )}
        </g>
      </SVGOverlay>
    );
  };

  return (
    <MapContainer 
      className="h-full w-full"
      maxZoom={21}
    >
      <FitBounds polygons={[[PLOT_11 as any], [PLOT_13 as any]]} />
      <MapEvents 
        onMapClick={onMapClick}
        draggingId={draggingId}
        onItemMove={onItemMove}
        setDraggingId={setDraggingId}
      />
      
      {/* Geoportal WMS: Ortofotomapa High Resolution */}
      <WMSTileLayer
        url="https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS/HighResolution"
        layers="Raster"
        format="image/jpeg"
        transparent={false}
        maxZoom={21}
        attribution="&copy; GUGiK"
      />

      {/* Geoportal WMS: Kataster (Działki Ewidencyjne) */}
      <WMSTileLayer
        url="https://integracja.gugik.gov.pl/cgi-bin/KrajowaIntegracjaEwidencjiGruntow"
        layers="dzialki,numery_dzialek,budynki"
        format="image/png"
        transparent={true}
        maxZoom={21}
        attribution="GUGiK - KIEG"
      />

      {/* Podświetlenie działek użytkownika */}
      <Polygon 
        positions={PLOT_11 as [number, number][]} 
        pathOptions={{ color: '#22c55e', fillColor: '#22c55e', fillOpacity: 0.1, weight: 3 }} 
      />
      <Polygon 
        positions={PLOT_13 as [number, number][]} 
        pathOptions={{ color: '#eab308', fillColor: '#eab308', fillOpacity: 0.1, weight: 3 }} 
      />

      <Polyline positions={autoShorelinePoints} pathOptions={{ color: '#4f46e5', weight: 5 }} />

      {/* Wyliczona strefa buforowa 100m */}
      {renderBufferPolygons()}

      {/* Linia miarki */}
      {measurePoints.length > 0 && (
        <>
          <Polyline positions={measurePoints} pathOptions={{ color: '#9333ea', weight: 3, dashArray: '8 8' }} />
          {measurePoints.map((p, idx) => {
            let label = "";
            if (idx > 0) {
              const lineToHere = turf.lineString(measurePoints.slice(0, idx + 1).map(pt => [pt[1], pt[0]]));
              const dist = turf.length(lineToHere, { units: 'meters' });
              label = `${dist.toFixed(1)} m`;
            } else {
              label = "Start";
            }
            return (
              <CircleMarker key={`mp-${idx}`} center={p} radius={5} pathOptions={{ color: '#9333ea', fillColor: '#fff', fillOpacity: 1, weight: 2 }}>
                <Tooltip permanent direction="right" offset={[10, 0]} className="bg-white/90 shadow text-purple-900 font-bold border-0 px-2 py-1">
                  {label}
                </Tooltip>
              </CircleMarker>
            );
          })}
        </>
      )}

      {/* Render Placed Items */}
      {placedItems.map(item => {
        const bounds = getBoundsFromCenterAndSize(item.lat, item.lng, item.widthMeters, item.heightMeters);
        return <DraggableImage key={item.id} item={item} bounds={bounds} />;
      })}
    </MapContainer>
  );
}
