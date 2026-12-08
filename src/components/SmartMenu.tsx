import React, { useState } from 'react';
import {
  Award,
  Backpack,
  Car,
  Compass,
  Download,
  ExternalLink,
  Flag,
  Hammer,
  Heart,
  Home,
  LogOut,
  MapPin,
  Palette,
  Save,
  Settings,
  Sparkles,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  ADVENTURES,
  BUILD_OPTIONS,
  CREATIVE_WORLD_LANDMARK,
  CREATURES,
  FREE_DECOR_IDS,
  GAME_MOTTO,
  ITEMS,
  MEMORIES,
  OFFICIAL_JACKY_URL,
  OUTFIT_PRESETS,
  PROPERTIES,
  REGION_LIST,
  VEHICLES,
} from '../data/worldData';
import { exportSaveJson } from '../systems/saveSystem';
import { mapPresetToLegacyQuality } from '../systems/graphicsConfig';
import { GraphicsSettingsPanel } from './GraphicsSettingsPanel';
import {
  AccessoryType,
  AudioSettings,
  CreatureSpecies,
  HairStyle,
  PlayerCustomization,
  RegionId,
  SaveData,
  SmartMenuTab,
  WeatherType,
} from '../types/game';
import { GENTLEMAN_OUTFITS, HAIR_STYLE_OPTIONS } from '../data/characterPresets';
import { InteractiveWorldMap } from './InteractiveWorldMap';
import { PlayerAvatarPreview3D } from './PlayerAvatarPreview3D';
import { PWAInstallButton } from './PWAInstallButton';

interface SmartMenuProps {
  saveData: SaveData;
  playerX: number;
  playerZ: number;
  activeTab: SmartMenuTab;
  onChangeTab: (tab: SmartMenuTab) => void;
  onClose: () => void;
  onOpenCharacterStudio: () => void;
  onFastTravel: (region: RegionId) => void;
  onFastTravelCoords: (x: number, z: number, label: string) => void;
  onFastTravelCreativeWorld: () => void;
  onFastTravelProperty: (propertyId: string) => void;
  onEnterHomeInterior: (propertyId: string) => void;
  onApplyHomeDesign: (designId: string, propertyId: string) => void;
  onTrackAdventure: (id: string | null) => void;
  onStartActivity: (type: 'delivery' | 'taxi' | 'bus' | 'race' | 'photo') => void;
  onConsumeItem: (itemId: string) => void;
  onBuildFreeStructure: (buildId: string) => void;
  onSelectVehicle: (specId: string, colorHex?: string) => void;
  onSummonVehicle: () => void;
  onRepairVehicle: () => void;
  onRestProperty: (propertyId: string) => void;
  onDecorateProperty: (propertyId: string, decorId: string) => void;
  onSetCompanion: (species: CreatureSpecies | null) => void;
  onUpdateCustomization: (partial: Partial<PlayerCustomization>) => void;
  onApplyOutfit: (outfitId: string) => void;
  onUpdateSettings: (partial: Partial<AudioSettings>) => void;
  onUpdatePlayerName: (name: string) => void;
  onSetWeather: (w: WeatherType) => void;
  onSetTime: (h: number) => void;
  onManualSave: () => void;
  onImportSave: (json: string) => void;
  onReturnToTitle: () => void;
}

const VEHICLE_PAINTS = ['#4285f4', '#ea4335', '#34a853', '#fbbc04', '#7c3aed', '#06b6d4', '#f8fafc', '#1e293b'];
const CLOTHING_COLORS = ['#4285f4', '#7c3aed', '#ea4335', '#34a853', '#fbbc04', '#ec4899', '#0f172a', '#f8fafc'];
const SKIN_TONES = ['#fce2c4', '#f1c29b', '#dfab88', '#d99b6c', '#a96c45', '#6e4228'];
const HAIR_COLORS = ['#141418', '#1c1917', '#451a03', '#92400e', '#facc15', '#7c3aed', '#e2e8f0'];

export const SmartMenu: React.FC<SmartMenuProps> = ({
  saveData,
  playerX,
  playerZ,
  activeTab,
  onChangeTab,
  onClose,
  onOpenCharacterStudio,
  onFastTravel,
  onFastTravelCoords,
  onFastTravelCreativeWorld,
  onFastTravelProperty,
  onEnterHomeInterior,
  onApplyHomeDesign,
  onTrackAdventure,
  onStartActivity,
  onConsumeItem,
  onBuildFreeStructure,
  onSelectVehicle,
  onSummonVehicle,
  onRepairVehicle,
  onRestProperty,
  onDecorateProperty,
  onSetCompanion,
  onUpdateCustomization,
  onApplyOutfit,
  onUpdateSettings,
  onUpdatePlayerName,
  onSetWeather,
  onSetTime,
  onManualSave,
  onImportSave,
  onReturnToTitle,
}) => {
  const [importText, setImportText] = useState('');
  const [showImportBox, setShowImportBox] = useState(false);
  const [playerNameDraft, setPlayerNameDraft] = useState(saveData.playerName);
  const [selectedPaint, setSelectedPaint] = useState(VEHICLE_PAINTS[0]);
  const [vehCategory, setVehCategory] = useState<'all' | 'car' | 'two_wheeler' | 'transit' | 'utility' | 'emergency' | 'water'>('all');

  const tabs: Array<{ id: SmartMenuTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'map', label: 'World Map', icon: Compass },
    { id: 'vehicles', label: 'Free Vehicles', icon: Car },
    { id: 'properties', label: 'Free Homes', icon: Home },
    { id: 'inventory', label: 'Build & Pack', icon: Backpack },
    { id: 'customize', label: 'Free Style', icon: Palette },
    { id: 'adventures', label: 'Adventures', icon: Flag },
    { id: 'creatures', label: 'Creatures', icon: Heart },
    { id: 'achievements', label: 'Memories', icon: Award },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleDownloadBackup = () => {
    const blob = new Blob([exportSaveJson(saveData)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gleeful-world-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredVehicles =
    vehCategory === 'all' ? VEHICLES : VEHICLES.filter((v) => v.category === vehCategory);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70">
      <div className="w-full max-w-5xl h-[88vh] max-h-[760px] bg-slate-950/96 border border-white/12 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-white">
        {/* Top Header — Zero Levels, Zero XP, Zero Currency! */}
        <header className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-lg tracking-tight">Gleeful World</span>
            <span className="hidden md:inline text-xs text-slate-400">· {GAME_MOTTO}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-xs text-emerald-400 font-medium px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-400/20">
              Everything 100% Free
            </span>
            <button
              onClick={onManualSave}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-sky-400" />
              Save
            </button>
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              Resume
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Body: Horizontal tab strip on mobile/Android, sidebar on desktop */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0">
          {/* Responsive Navigation Tabs */}
          <nav className="w-full md:w-48 border-b md:border-b-0 md:border-r border-white/10 p-2 md:p-2.5 flex flex-row md:flex-col gap-1 overflow-x-auto md:overflow-y-auto sleek-scroll shrink-0">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => onChangeTab(t.id)}
                  className={`shrink-0 md:w-full flex items-center gap-2 px-3 py-2 md:py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    active ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap md:truncate">{t.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Content */}
          <main className="flex-1 p-4 sm:p-5 overflow-y-auto sleek-scroll">
            {/* 1. WORLD MAP */}
            {activeTab === 'map' && (
              <div className="space-y-5">
                {/* Featured Landmark: Jacky Gleeful Creative World */}
                <div className="p-5 rounded-2xl bg-gradient-to-r from-[#2e1065] via-[#3b0764] to-[#1e1b4b] border border-purple-400/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-[11px] uppercase tracking-[0.2em] text-amber-300 font-bold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Special Destination Landmark
                    </div>
                    <h3 className="font-display font-bold text-xl text-white mt-0.5">
                      {CREATIVE_WORLD_LANDMARK.name}
                    </h3>
                    <p className="text-xs text-purple-100/85 mt-1 max-w-xl">
                      Visit Jacky Gleeful’s purple Experience Centre, explore Gleeful Records & Gleeful Studios, snap a
                      photo at the Photo Arch, and access the official website—drive right in or fast travel anytime!
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      onClick={onFastTravelCreativeWorld}
                      className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Visit Creative World
                    </button>
                    <a
                      href={OFFICIAL_JACKY_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Official Website
                    </a>
                  </div>
                </div>

                {/* Interactive Bird's-Eye Illustrated World Map */}
                <InteractiveWorldMap
                  playerX={playerX}
                  playerZ={playerZ}
                  discoveredLandmarks={saveData.discoveredLandmarks || []}
                  onFastTravelCoords={(x, z, label) => {
                    onFastTravelCoords(x, z, label);
                    onClose();
                  }}
                />

                <div>
                  <h2 className="font-display font-bold text-lg">Explore Six Open Regions</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Every region is unlocked from the start. Walk, drive, ride transit, or fast-travel anywhere.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {REGION_LIST.map((r) => {
                    const visited = saveData.discoveredRegions.includes(r.id);
                    return (
                      <div
                        key={r.id}
                        className="p-4 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-sm">{r.name}</span>
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                          </div>
                          <div className="text-[11px] text-sky-300 mt-0.5">{r.subtitle}</div>
                          <p className="text-xs text-slate-400 mt-2 leading-relaxed">{r.description}</p>
                        </div>
                        <button
                          onClick={() => onFastTravel(r.id)}
                          className="w-full py-2 rounded-lg bg-white/10 hover:bg-sky-500 hover:text-slate-950 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          {visited ? 'Fast Travel' : 'Visit Region'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Optional Scenic Activities */}
                <div className="pt-3 border-t border-white/10">
                  <h3 className="font-semibold text-sm mb-2">Optional Scenic Drives & Sightseeing</h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    <button
                      onClick={() => onStartActivity('bus')}
                      className="p-3 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-sky-300">4-Stop City Bus Loop</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">Relaxing scenic boulevard transit drive</div>
                    </button>
                    <button
                      onClick={() => onStartActivity('photo')}
                      className="p-3 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-purple-300">Photo Sightseeing Walk</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">Visit Creative World, Pier & Valley</div>
                    </button>
                    <button
                      onClick={() => onStartActivity('delivery')}
                      className="p-3 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-amber-300">Sunny Cafe Scenic Run</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">Cruise from Gleeful City to the coast</div>
                    </button>
                    <button
                      onClick={() => onStartActivity('taxi')}
                      className="p-3 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-emerald-300">Scenic Taxi Drive</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">Random neighborhood destination ride</div>
                    </button>
                    <button
                      onClick={() => onStartActivity('race')}
                      className="p-3 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold text-rose-300">City Street Time Trial</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">5-checkpoint loop around downtown</div>
                    </button>
                  </div>
                </div>

                {/* Sky & Time Controls */}
                <div className="pt-3 border-t border-white/10 grid sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-300 mb-2">Time of Day</div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: 'Morning', h: 9.5 },
                        { label: 'Noon', h: 13.0 },
                        { label: 'Sunset', h: 18.2 },
                        { label: 'Night', h: 22.0 },
                      ].map((p) => (
                        <button
                          key={p.label}
                          onClick={() => onSetTime(p.h)}
                          className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs cursor-pointer"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-300 mb-2">Weather Atmosphere</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(['sunny', 'cloudy', 'rain', 'storm', 'fog', 'snow'] as WeatherType[]).map((w) => (
                        <button
                          key={w}
                          onClick={() => onSetWeather(w)}
                          className={`px-3 py-1.5 rounded-lg text-xs capitalize cursor-pointer ${
                            saveData.weather === w ? 'bg-sky-500 text-slate-950 font-bold' : 'bg-white/10 hover:bg-white/15'
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. FREE VEHICLES & GARAGE */}
            {activeTab === 'vehicles' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-bold text-lg">All {VEHICLES.length} Vehicles — Free Anytime</h2>
                    <p className="text-xs text-slate-400">
                      Pick any vehicle, customize its paint color for free, repair freely, or board city transit with G!
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={onRepairVehicle}
                      className="px-3.5 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      Repair Free
                    </button>
                    <button
                      onClick={() => {
                        onSummonVehicle();
                        onClose();
                      }}
                      className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Deliver Active Nearby
                    </button>
                  </div>
                </div>

                {/* Free Paint Selector */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  <span>Custom Paint Color:</span>
                  {VEHICLE_PAINTS.map((hex) => (
                    <button
                      key={hex}
                      onClick={() => setSelectedPaint(hex)}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        selectedPaint === hex ? 'border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Paint ${hex}`}
                    />
                  ))}
                </div>

                {/* Category Filter */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'all' as const, label: `All (${VEHICLES.length})` },
                    { id: 'car' as const, label: 'Cars, Luxury & Supercars' },
                    { id: 'two_wheeler' as const, label: 'Bikes & Scooters' },
                    { id: 'transit' as const, label: 'Bus, Taxi & Rickshaw' },
                    { id: 'utility' as const, label: 'Truck, Van, Tractor & Dumper' },
                    { id: 'emergency' as const, label: 'Police, Ambulance & Fire' },
                    { id: 'water' as const, label: 'Speedboat' },
                  ].map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setVehCategory(c.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        vehCategory === c.id ? 'bg-sky-500 text-slate-950' : 'bg-white/[0.06] text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {filteredVehicles.map((v) => {
                    const active = saveData.activeVehicleSpecId === v.id;
                    const currentColor = saveData.vehicleColors[v.id] || v.defaultColor;
                    return (
                      <div key={v.id} className="p-4 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm flex items-center gap-2">
                              <span className="w-3 h-3 rounded-full border border-white/30" style={{ backgroundColor: currentColor }} />
                              {v.name}
                            </span>
                            <span className="text-[11px] font-mono-num text-sky-300">
                              {Math.round(v.maxSpeed * 4.2)} km/h
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">{v.description}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              onSelectVehicle(v.id);
                              if (!v.waterOnly) onClose();
                            }}
                            className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                              active
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                                : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                            }`}
                          >
                            {v.waterOnly ? 'Use at Coastal Harbor' : active ? 'Active · Deliver' : 'Drive Free Now'}
                          </button>
                          <button
                            onClick={() => onSelectVehicle(v.id, selectedPaint)}
                            className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium cursor-pointer"
                          >
                            Paint
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. FREE HOMES & DECORATION */}
            {activeTab === 'properties' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display font-bold text-lg">All 5 Homes — Open & Free</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Every home across Gleeful World is yours to visit, rest in, and decorate with unlimited free furniture.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {PROPERTIES.map((p) => {
                    const decors = saveData.propertyDecorations[p.id] || [];
                    return (
                      <div key={p.id} className="p-4 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-sm">{p.name}</span>
                            <span className="text-[11px] text-emerald-400 font-medium">
                              Decor {decors.length}/{p.furnitureSlots}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">{p.description}</p>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <button
                            onClick={() => {
                              onEnterHomeInterior(p.id);
                              onClose();
                            }}
                            className="flex-1 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
                          >
                            Walk Inside 3D
                          </button>
                          <button
                            onClick={() => onFastTravelProperty(p.id)}
                            className="px-3 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold cursor-pointer"
                          >
                            Visit Exterior
                          </button>
                          <button
                            onClick={() => onRestProperty(p.id)}
                            className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
                          >
                            Rest
                          </button>
                        </div>

                        {decors.length < p.furnitureSlots && (
                          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                            {FREE_DECOR_IDS.slice(0, 4).map((dId) => (
                              <button
                                key={dId}
                                onClick={() => onDecorateProperty(p.id, dId)}
                                className="px-2 py-1 rounded bg-purple-600/25 hover:bg-purple-600/40 text-purple-100 text-[11px] cursor-pointer"
                              >
                                + {ITEMS[dId]?.name}
                              </button>
                            ))}
                          </div>
                        )}

                        {saveData.savedHomeDesigns && saveData.savedHomeDesigns.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10 text-[11px]">
                            <span className="text-slate-400">Load Design:</span>
                            {saveData.savedHomeDesigns.slice(0, 3).map((d) => (
                              <button
                                key={d.id}
                                onClick={() => onApplyHomeDesign(d.id, p.id)}
                                className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 cursor-pointer"
                              >
                                {d.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. FREE WORLD BUILDING & BACKPACK */}
            {activeTab === 'inventory' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display font-bold text-lg flex items-center gap-2">
                    <Hammer className="w-5 h-5 text-amber-400" />
                    Free World Building
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Build cottages, campfires, fences, and glowing crystal lamps anywhere—no resource grinding or fees required!
                  </p>
                  <div className="mt-3 grid sm:grid-cols-2 gap-3">
                    {BUILD_OPTIONS.map((opt) => (
                      <div key={opt.id} className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-2.5">
                        <div>
                          <div className="font-semibold text-sm">{opt.name}</div>
                          <div className="text-xs text-slate-400 mt-0.5">{opt.description}</div>
                        </div>
                        <button
                          onClick={() => {
                            onBuildFreeStructure(opt.id);
                            if (opt.placeableType) onClose();
                          }}
                          className="w-full py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
                        >
                          {opt.placeableType ? 'Place Free in World' : 'Prepare Free'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-display font-bold text-base">Backpack Keepsakes & Snacks</h3>
                  {Object.keys(saveData.inventory).length === 0 ? (
                    <p className="text-xs text-slate-400 mt-2">
                      Visit Sunny Cafe, Greenway Market, or harvest nature around the world to fill your backpack.
                    </p>
                  ) : (
                    <div className="mt-3 grid sm:grid-cols-2 gap-2.5">
                      {Object.entries(saveData.inventory).map(([id, qty]) => {
                        const def = ITEMS[id];
                        if (!def) return null;
                        return (
                          <div key={id} className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-3">
                            <div>
                              <div className="text-sm font-semibold">
                                {def.name} <span className="text-sky-400 font-mono-num">×{qty}</span>
                              </div>
                              <div className="text-[11px] text-slate-400">{def.description}</div>
                            </div>
                            {def.healHearts && (
                              <button
                                onClick={() => onConsumeItem(id)}
                                className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-semibold shrink-0 cursor-pointer"
                              >
                                Enjoy
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 5. FREE CHARACTER STYLE */}
            {activeTab === 'customize' && (
              <div className="space-y-5">
                {/* Full Character Studio Banner CTA */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-slate-900 to-sky-500/15 border border-amber-400/35 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">
                      Full 3D Character Creator · 100% Free
                    </div>
                    <h2 className="font-display font-bold text-lg text-white mt-0.5">
                      Gleeful Character Studio
                    </h2>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Choose from 42 free characters, 34 free outfits across 12 styles, face &amp; body sculpting, 9 live poses, studio lighting, and 24 saved slots.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenCharacterStudio}
                    className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer transition-colors shadow-lg shadow-amber-500/20"
                  >
                    Open Character Studio
                  </button>
                </div>

                {/* Live Interactive 3D Character Preview */}
                <PlayerAvatarPreview3D
                  customization={saveData.customization}
                  height={248}
                  allowWalkToggle={true}
                />

                <div>
                  <div className="text-xs font-semibold text-slate-300 mb-2">
                    Gentleman &amp; Tailored Outfits (All Free)
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2.5">
                    {GENTLEMAN_OUTFITS.slice(0, 9).map((o) => (
                      <button
                        key={o.id}
                        onClick={() => onApplyOutfit(o.id)}
                        className="p-3 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-4 h-4 rounded-full border border-white/30" style={{ backgroundColor: o.jacketColor }} />
                          <span className="text-xs font-semibold truncate">{o.name}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1 truncate">{o.subtitle}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-300 mb-2">Jacket Color</div>
                    <div className="flex flex-wrap gap-2">
                      {CLOTHING_COLORS.map((hex) => (
                        <button
                          key={hex}
                          onClick={() => onUpdateCustomization({ jacketColor: hex })}
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                            saveData.customization.jacketColor === hex ? 'border-white scale-110' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-300 mb-2">Pants Color</div>
                    <div className="flex flex-wrap gap-2">
                      {CLOTHING_COLORS.map((hex) => (
                        <button
                          key={hex}
                          onClick={() => onUpdateCustomization({ pantsColor: hex })}
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                            saveData.customization.pantsColor === hex ? 'border-white scale-110' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-300 mb-2">Hair Color</div>
                    <div className="flex flex-wrap gap-2">
                      {HAIR_COLORS.map((hex) => (
                        <button
                          key={hex}
                          onClick={() => onUpdateCustomization({ hairColor: hex })}
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                            saveData.customization.hairColor === hex ? 'border-white scale-110' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-300 mb-2">Skin Tone</div>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_TONES.map((hex) => (
                        <button
                          key={hex}
                          onClick={() => onUpdateCustomization({ skinTone: hex })}
                          className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                            saveData.customization.skinTone === hex ? 'border-white scale-110' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-300 mb-2">Hairstyle</div>
                    <div className="flex flex-wrap gap-1.5">
                      {HAIR_STYLE_OPTIONS.map((st) => (
                        <button
                          key={st.id}
                          onClick={() => onUpdateCustomization({ hairStyle: st.id })}
                          className={`px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                            saveData.customization.hairStyle === st.id
                              ? 'bg-amber-400 text-slate-950 font-bold'
                              : 'bg-white/10 hover:bg-white/15'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-300 mb-2">Accessory</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          'none',
                          'pocket_square',
                          'briefcase',
                          'earrings',
                          'scarf',
                          'shades',
                          'backpack',
                          'cape',
                        ] as AccessoryType[]
                      ).map((acc) => (
                        <button
                          key={acc}
                          onClick={() => onUpdateCustomization({ accessory: acc })}
                          className={`px-2.5 py-1.5 rounded-lg text-xs capitalize cursor-pointer ${
                            saveData.customization.accessory === acc
                              ? 'bg-amber-400 text-slate-950 font-bold'
                              : 'bg-white/10 hover:bg-white/15'
                          }`}
                        >
                          {acc.replace(/_/g, ' ')}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 6. OPTIONAL ADVENTURES */}
            {activeTab === 'adventures' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-lg">Optional Adventures</h2>
                    <p className="text-xs text-slate-400">
                      100% optional ideas whenever you want inspiration—pin a beacon or clear waypoints anytime.
                    </p>
                  </div>
                  {saveData.trackedAdventureId && (
                    <button
                      onClick={() => onTrackAdventure(null)}
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs cursor-pointer"
                    >
                      Clear Waypoint
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {ADVENTURES.map((m) => {
                    const st = saveData.adventures[m.id] || { status: 'available', progress: 0 };
                    const isTracked = saveData.trackedAdventureId === m.id;
                    const done = st.status === 'completed';
                    return (
                      <div
                        key={m.id}
                        className={`p-4 rounded-xl border ${
                          done
                            ? 'bg-emerald-500/10 border-emerald-400/30'
                            : m.category === 'creative'
                              ? 'bg-purple-500/12 border-purple-400/35'
                              : isTracked
                                ? 'bg-sky-500/12 border-sky-400/40'
                                : 'bg-white/[0.04] border-white/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm">{m.title}</span>
                              <span className="text-[11px] uppercase tracking-wider text-slate-400">
                                {m.category}
                              </span>
                            </div>
                            <p className="text-xs text-slate-300 mt-1">{m.description}</p>
                            <div className="text-xs text-purple-300 mt-1.5 font-mono-num">
                              {m.objectiveText} ({st.progress}/{m.targetCount})
                            </div>
                          </div>
                          {!done && (
                            <button
                              onClick={() => onTrackAdventure(isTracked ? null : m.id)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                                isTracked
                                  ? 'bg-sky-500 text-slate-950'
                                  : 'bg-white/10 hover:bg-white/15 text-white'
                              }`}
                            >
                              {isTracked ? 'Pinned' : 'Pin Beacon'}
                            </button>
                          )}
                          {done && <span className="text-xs font-semibold text-emerald-400">Completed</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 7. CREATURE COMPANIONS */}
            {activeTab === 'creatures' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display font-bold text-lg">Creature Companions</h2>
                  <p className="text-xs text-slate-400">
                    Meet wild creatures across Green Valley, Coastal Town, and Enchanted Forest to befriend them!
                  </p>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {CREATURES.map((c) => {
                    const befriended = saveData.creatures.find((b) => b.species === c.species);
                    const isActive = saveData.activeCompanion === c.species;
                    return (
                      <div key={c.species} className="p-4 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-sm flex items-center gap-2">
                              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} />
                              {c.name}
                            </span>
                            <span className="text-[11px] text-slate-400">{c.personality}</span>
                          </div>
                          <div className="text-xs text-sky-300 mt-1">{c.ability}</div>
                          <p className="text-xs text-slate-400 mt-1">{c.abilityDescription}</p>
                        </div>
                        {befriended ? (
                          <div className="space-y-2">
                            <div className="flex justify-between text-[11px] text-slate-300">
                              <span>Friendship</span>
                              <span className="font-mono-num">{befriended.friendship}%</span>
                            </div>
                            <button
                              onClick={() => onSetCompanion(isActive ? null : c.species)}
                              className={`w-full py-2 rounded-lg text-xs font-bold cursor-pointer ${
                                isActive ? 'bg-white/15 text-white' : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                              }`}
                            >
                              {isActive ? 'Let Companion Rest' : 'Travel Together'}
                            </button>
                          </div>
                        ) : (
                          <div className="text-xs text-slate-400 bg-white/[0.03] rounded-lg px-3 py-2">
                            Wild Habitat: {REGION_LIST.find((r) => r.id === c.region)?.name}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 8. OPTIONAL MEMORIES (ACHIEVEMENTS) */}
            {activeTab === 'achievements' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display font-bold text-lg">
                    Gleeful Memories ({saveData.achievements.length}/{MEMORIES.length})
                  </h2>
                  <p className="text-xs text-slate-400">
                    Optional keepsake moments celebrating your adventures—nothing is ever locked behind them.
                  </p>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {MEMORIES.map((a) => {
                    const unlocked = saveData.achievements.includes(a.id);
                    return (
                      <div
                        key={a.id}
                        className={`p-4 rounded-xl border ${
                          unlocked ? 'bg-purple-500/12 border-purple-400/35' : 'bg-white/[0.03] border-white/10 opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-sm">{a.title}</span>
                          <span className={`text-xs font-semibold ${unlocked ? 'text-purple-300' : 'text-slate-500'}`}>
                            {unlocked ? 'Recorded' : 'Undiscovered'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-1">{a.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 9. SETTINGS & SAVE BACKUP */}
            {activeTab === 'settings' && (
              <div className="space-y-5 max-w-xl">
                <div>
                  <h2 className="font-display font-bold text-lg">Explorer Profile, Audio, Graphics & Save</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    All settings sync immediately across the entire application and persist locally.
                  </p>
                </div>

                {/* Explorer Display Name */}
                <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2">
                  <label className="text-xs font-semibold text-slate-200 block" htmlFor="gleeful-player-name">
                    Explorer Name
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="gleeful-player-name"
                      type="text"
                      maxLength={28}
                      value={playerNameDraft}
                      onChange={(e) => setPlayerNameDraft(e.target.value)}
                      onBlur={() => onUpdatePlayerName(playerNameDraft)}
                      className="flex-1 rounded-lg bg-slate-900 border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-400"
                    />
                    <button
                      onClick={() => onUpdatePlayerName(playerNameDraft)}
                      className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>Ambient World Music</span>
                      <span className="font-mono-num">{Math.round(saveData.settings.musicVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={saveData.settings.musicVolume}
                      onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) })}
                      className="w-full accent-sky-400"
                    />
                  </div>

                  <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2.5">
                    <div className="flex justify-between text-xs text-purple-200 font-semibold">
                      <span>Automatic Driving Music Volume</span>
                      <span className="font-mono-num">{Math.round(saveData.settings.drivingMusicVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={saveData.settings.drivingMusicVolume}
                      onChange={(e) => onUpdateSettings({ drivingMusicVolume: Number(e.target.value) })}
                      className="w-full accent-purple-400"
                    />
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={saveData.settings.drivingMusicMuted}
                        onChange={(e) => onUpdateSettings({ drivingMusicMuted: e.target.checked })}
                        className="accent-purple-400"
                      />
                      Mute driving music only (keeps engine, horn & world audio)
                    </label>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>Environmental & Weather Ambience</span>
                      <span className="font-mono-num">{Math.round((saveData.settings.ambienceVolume ?? 0.45) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={saveData.settings.ambienceVolume ?? 0.45}
                      onChange={(e) => onUpdateSettings({ ambienceVolume: Number(e.target.value) })}
                      className="w-full accent-emerald-400"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>Sound Effects, Footsteps & Engine Audio</span>
                      <span className="font-mono-num">{Math.round(saveData.settings.sfxVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={saveData.settings.sfxVolume}
                      onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
                      className="w-full accent-sky-400"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>Camera Look Sensitivity</span>
                      <span className="font-mono-num">{Math.round(saveData.settings.cameraSensitivity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={2}
                      step={0.1}
                      value={saveData.settings.cameraSensitivity}
                      onChange={(e) => onUpdateSettings({ cameraSensitivity: Number(e.target.value) })}
                      className="w-full accent-sky-400"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveData.settings.muted}
                      onChange={(e) => onUpdateSettings({ muted: e.target.checked })}
                      className="accent-sky-400"
                    />
                    Mute All Audio
                  </label>

                  <GraphicsSettingsPanel
                    graphics={saveData.settings.graphics}
                    onChange={(nextGraphics) =>
                      onUpdateSettings({
                        graphics: nextGraphics,
                        quality: mapPresetToLegacyQuality(nextGraphics.preset),
                      })
                    }
                  />

                  <div className="pt-1">
                    <div className="text-xs text-slate-300 mb-1.5">Touch Controls (Mobile &amp; Android)</div>
                    <div className="grid grid-cols-3 gap-1.5 max-w-sm">
                      {(['auto', 'on', 'off'] as const).map((m) => (
                        <button
                          key={m}
                          onClick={() => onUpdateSettings({ showTouchControls: m })}
                          className={`py-2 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                            saveData.settings.showTouchControls === m
                              ? 'bg-sky-500 text-slate-950 border-sky-400'
                              : 'bg-white/5 text-slate-300 border-white/10'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <PWAInstallButton className="w-full sm:w-auto" />

                <div className="pt-4 border-t border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300">Save Backup & Migration</span>
                    <span className="text-slate-400 font-mono-num">
                      Last saved {new Date(saveData.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={onManualSave}
                      className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Now
                    </button>
                    <button
                      onClick={handleDownloadBackup}
                      className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export Backup JSON
                    </button>
                    <button
                      onClick={() => setShowImportBox((v) => !v)}
                      className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Import Save JSON
                    </button>
                  </div>

                  {showImportBox && (
                    <div className="space-y-2 pt-2">
                      <textarea
                        value={importText}
                        onChange={(e) => setImportText(e.target.value)}
                        rows={4}
                        placeholder="Paste Gleeful World save JSON here..."
                        className="w-full rounded-lg bg-slate-900 border border-white/15 p-2.5 text-xs font-mono text-slate-200"
                      />
                      <button
                        onClick={() => {
                          onImportSave(importText);
                          setImportText('');
                          setShowImportBox(false);
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        Load Imported Save
                      </button>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-white/10">
                  <button
                    onClick={onReturnToTitle}
                    className="px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/35 text-rose-200 text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Return to Title Screen
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
