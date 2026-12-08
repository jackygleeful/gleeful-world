import React, { useMemo, useState } from 'react';
import { Compass, Home, Landmark, MapPin, Navigation, Sparkles, Store } from 'lucide-react';
import {
  CREATIVE_WORLD_LANDMARK,
  PROPERTIES,
  REGION_LIST,
  VENUES,
  WORLD_LANDMARKS,
} from '../data/worldData';

type MapFilter = 'all' | 'landmarks' | 'homes' | 'venues';

interface MapPinItem {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  x: number;
  z: number;
  kind: 'region' | 'landmark' | 'home' | 'venue' | 'creative';
  color: string;
  discovered?: boolean;
}

interface InteractiveWorldMapProps {
  playerX: number;
  playerZ: number;
  discoveredLandmarks: string[];
  onFastTravelCoords: (x: number, z: number, label: string) => void;
}

const WORLD_SPAN = 180;

function toMapCoords(x: number, z: number): { mx: number; my: number } {
  // Map x in [-180, 180] -> [26, 394], z in [-180, 180] -> [22, 278]
  const mx = 210 + (x / WORLD_SPAN) * 182;
  const my = 150 + (z / WORLD_SPAN) * 126;
  return {
    mx: Math.max(18, Math.min(402, mx)),
    my: Math.max(16, Math.min(284, my)),
  };
}

export const InteractiveWorldMap: React.FC<InteractiveWorldMapProps> = ({
  playerX,
  playerZ,
  discoveredLandmarks,
  onFastTravelCoords,
}) => {
  const [filter, setFilter] = useState<MapFilter>('all');
  const [selectedPin, setSelectedPin] = useState<MapPinItem | null>(null);

  const pins = useMemo<MapPinItem[]>(() => {
    const list: MapPinItem[] = [
      {
        id: 'creative_world',
        name: CREATIVE_WORLD_LANDMARK.name,
        subtitle: 'Creator Experience Centre',
        description: 'Jacky Gleeful’s signature purple hub with Gleeful Records, Gleeful Studios, Photo Arch & Official Site.',
        x: CREATIVE_WORLD_LANDMARK.spawnX,
        z: CREATIVE_WORLD_LANDMARK.spawnZ,
        kind: 'creative',
        color: '#c084fc',
        discovered: true,
      },
    ];

    for (const lm of WORLD_LANDMARKS) {
      list.push({
        id: lm.id,
        name: lm.name,
        subtitle: lm.category === 'hidden' ? 'Hidden Gem' : lm.category === 'viewpoint' ? 'Scenic Overlook' : 'Open Landmark',
        description: lm.description,
        x: lm.x,
        z: lm.z,
        kind: 'landmark',
        color: lm.category === 'hidden' ? '#f472b6' : '#fbbf24',
        discovered: discoveredLandmarks.includes(lm.id),
      });
    }

    for (const prop of PROPERTIES) {
      list.push({
        id: prop.id,
        name: prop.name,
        subtitle: 'Walkable 3D Free Home',
        description: prop.description,
        x: prop.x,
        z: prop.z + 8,
        kind: 'home',
        color: '#f59e0b',
        discovered: true,
      });
    }

    for (const v of VENUES) {
      list.push({
        id: v.id,
        name: v.name,
        subtitle: 'Open Community Venue',
        description: v.description,
        x: v.x,
        z: v.z + 9,
        kind: 'venue',
        color: '#34d399',
        discovered: true,
      });
    }

    return list;
  }, [discoveredLandmarks]);

  const visiblePins = useMemo(() => {
    if (filter === 'all') return pins;
    if (filter === 'landmarks') return pins.filter((p) => p.kind === 'landmark' || p.kind === 'creative');
    if (filter === 'homes') return pins.filter((p) => p.kind === 'home');
    return pins.filter((p) => p.kind === 'venue');
  }, [pins, filter]);

  const playerPos = toMapCoords(playerX, playerZ);
  const discoveredCount = WORLD_LANDMARKS.filter((l) => discoveredLandmarks.includes(l.id)).length;

  return (
    <div className="rounded-2xl bg-slate-900/90 border border-white/12 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-white flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-sky-400" />
            Interactive Gleeful World Atlas
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Click any landmark, home, or venue pin to inspect and fast travel · {discoveredCount}/{WORLD_LANDMARKS.length} landmarks discovered
          </div>
        </div>

        <div className="flex items-center gap-1">
          {(
            [
              ['all', 'All'],
              ['landmarks', 'Landmarks'],
              ['homes', 'Homes'],
              ['venues', 'Venues'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                filter === id ? 'bg-sky-500 text-slate-950' : 'bg-white/[0.06] text-slate-300 hover:bg-white/12'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Illustrated SVG World Map */}
      <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#0b1324]">
        <svg viewBox="0 0 420 300" className="w-full h-auto block select-none">
          {/* Biome Terrains */}
          {/* Mountain Region (North) */}
          <rect x="115" y="6" width="190" height="86" rx="18" fill="#334155" opacity="0.72" />
          {/* Shadow Forest (Northeast) */}
          <rect x="292" y="6" width="122" height="106" rx="18" fill="#3b0764" opacity="0.65" />
          {/* Green Valley (West) */}
          <rect x="6" y="72" width="132" height="148" rx="18" fill="#14532d" opacity="0.72" />
          {/* Enchanted Forest (East) */}
          <rect x="282" y="106" width="132" height="114" rx="18" fill="#134e4a" opacity="0.72" />
          {/* Gleeful City Core */}
          <rect x="134" y="88" width="152" height="126" rx="16" fill="#1e293b" opacity="0.95" />
          {/* Coastal Beach & Ocean (South) */}
          <rect x="6" y="216" width="408" height="32" rx="10" fill="#ca8a04" opacity="0.48" />
          <rect x="6" y="242" width="408" height="52" rx="10" fill="#0369a1" opacity="0.78" />

          {/* Road Network (Cross Avenues + City Ring Road + Coastal Pier) */}
          <g stroke="#64748b" strokeWidth="3.2" fill="none" opacity="0.85">
            <line x1="210" y1="22" x2="210" y2="255" />
            <line x1="34" y1="150" x2="386" y2="150" />
            <rect x="160" y="114" width="100" height="72" rx="8" />
          </g>
          {/* Coastal Pier */}
          <line x1="210" y1="238" x2="210" y2="278" stroke="#d97706" strokeWidth="4" />

          {/* Subtle Region Labels */}
          <g fill="#cbd5e1" fontSize="8.5" fontWeight="700" letterSpacing="0.8" opacity="0.75">
            {REGION_LIST.map((r) => {
              const p = toMapCoords(r.centerX, r.centerZ);
              return (
                <text key={r.id} x={p.mx} y={p.my - 11} textAnchor="middle">
                  {r.name.toUpperCase()}
                </text>
              );
            })}
          </g>

          {/* Interactive Map Pins */}
          {visiblePins.map((pin) => {
            const { mx, my } = toMapCoords(pin.x, pin.z);
            const isSel = selectedPin?.id === pin.id;
            return (
              <g
                key={pin.id}
                transform={`translate(${mx}, ${my})`}
                onClick={() => setSelectedPin(pin)}
                className="cursor-pointer"
              >
                {isSel && <circle r="10.5" fill="none" stroke="#ffffff" strokeWidth="1.8" />}
                {pin.kind === 'creative' ? (
                  <polygon points="0,-7 7,0 0,7 -7,0" fill={pin.color} stroke="#ffffff" strokeWidth="1.2" />
                ) : (
                  <circle
                    r={isSel ? 6 : pin.kind === 'home' ? 5.2 : 4.6}
                    fill={pin.color}
                    stroke="#0f172a"
                    strokeWidth="1.2"
                  />
                )}
                <title>{pin.name}</title>
              </g>
            );
          })}

          {/* Live Player Position Marker */}
          <g transform={`translate(${playerPos.mx}, ${playerPos.my})`}>
            <circle r="7.5" fill="#38bdf8" opacity="0.28" />
            <circle r="4.2" fill="#ffffff" stroke="#0284c7" strokeWidth="1.8" />
            <title>You are here</title>
          </g>
        </svg>

        {/* Legend Strip */}
        <div className="px-3 py-2 bg-slate-950/92 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-300">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-white border border-sky-400 inline-block" /> You
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rotate-45 bg-purple-400 inline-block" /> Creative World
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" /> Landmarks
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Free Homes
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> Open Venues
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-pink-400 inline-block" /> Hidden Gems
          </span>
        </div>
      </div>

      {/* Selected Pin Action Drawer */}
      {selectedPin ? (
        <div className="p-3.5 rounded-xl bg-white/[0.04] border border-sky-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
              {selectedPin.kind === 'home' ? (
                <Home className="w-3.5 h-3.5" />
              ) : selectedPin.kind === 'venue' ? (
                <Store className="w-3.5 h-3.5" />
              ) : selectedPin.kind === 'creative' ? (
                <Sparkles className="w-3.5 h-3.5" />
              ) : (
                <Landmark className="w-3.5 h-3.5" />
              )}
              <span>{selectedPin.subtitle}</span>
              {selectedPin.kind === 'landmark' && (
                <span className={selectedPin.discovered ? 'text-emerald-400' : 'text-slate-400'}>
                  · {selectedPin.discovered ? 'Discovered' : 'Unvisited'}
                </span>
              )}
            </div>
            <div className="font-display font-bold text-sm text-white mt-0.5">{selectedPin.name}</div>
            <p className="text-xs text-slate-300 mt-0.5">{selectedPin.description}</p>
          </div>
          <button
            onClick={() => onFastTravelCoords(selectedPin.x, selectedPin.z, selectedPin.name)}
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            Fast Travel Here
          </button>
        </div>
      ) : (
        <div className="text-xs text-slate-400 flex items-center gap-2 px-1">
          <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          Select any marker on the map above to inspect its story and fast travel straight there.
        </div>
      )}
    </div>
  );
};
