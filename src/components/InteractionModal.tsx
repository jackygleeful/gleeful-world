import React, { useState } from 'react';
import {
  BedDouble,
  Camera,
  Car,
  DoorOpen,
  ExternalLink,
  Hand,
  Heart,
  Home,
  Lamp,
  Laugh,
  MapPin,
  Palette,
  Save,
  Sparkles,
  Store,
  Trash2,
  Trees,
  Users,
  X,
} from 'lucide-react';
import {
  ADVENTURES,
  DEFAULT_HOME_CUSTOMIZATION,
  FREE_DECOR_IDS,
  HOME_FLOOR_COLORS,
  HOME_WALL_COLORS,
  ITEMS,
  OFFICIAL_JACKY_URL,
  OUTFIT_PRESETS,
  PROPERTIES,
  VEHICLES,
  VENUES,
} from '../data/worldData';
import {
  CreativeExhibitTab,
  HomeCustomization,
  HomeGardenTheme,
  HomeLightingMood,
  NpcDef,
  NpcSocialAction,
  SaveData,
} from '../types/game';
import { PlayerAvatarPortrait } from './PlayerAvatarPortrait';

interface InteractionModalProps {
  saveData: SaveData;
  npc: NpcDef | null;
  venueId: string | null;
  propertyId: string | null;
  walkingWithNpcName?: string | null;
  onClose: () => void;
  onTrackAdventure: (id: string) => void;
  onStartActivity: (type: 'delivery' | 'taxi' | 'bus' | 'race' | 'photo') => void;
  onTakeFreeItem: (itemId: string, qty?: number) => void;
  onSelectVehicle: (specId: string, colorHex?: string) => void;
  onApplyOutfit: (outfitId: string) => void;
  onRestProperty: (propertyId: string) => void;
  onEnterHomeInterior: (propertyId: string) => void;
  onUpdateHomeCustomization: (propertyId: string, partial: Partial<HomeCustomization>) => void;
  onSaveHomeDesign: (name: string, propertyId: string) => void;
  onApplyHomeDesign: (designId: string, propertyId: string) => void;
  onDeleteHomeDesign: (designId: string) => void;
  onDecorateProperty: (propertyId: string, decorId: string) => void;
  onRemoveDecoration: (propertyId: string, idx: number) => void;
  onNpcSocialAction: (npcId: string, action: NpcSocialAction) => void;
  onOpenVenueFromNpc: (venueId: string) => void;
  onOpenCreativeExhibit: (tab: CreativeExhibitTab) => void;
}

export const InteractionModal: React.FC<InteractionModalProps> = ({
  saveData,
  npc,
  venueId,
  propertyId,
  walkingWithNpcName,
  onClose,
  onTrackAdventure,
  onStartActivity,
  onTakeFreeItem,
  onSelectVehicle,
  onApplyOutfit,
  onRestProperty,
  onEnterHomeInterior,
  onUpdateHomeCustomization,
  onSaveHomeDesign,
  onApplyHomeDesign,
  onDeleteHomeDesign,
  onDecorateProperty,
  onRemoveDecoration,
  onNpcSocialAction,
  onOpenVenueFromNpc,
  onOpenCreativeExhibit,
}) => {
  const [lineIdx, setLineIdx] = useState(0);
  const [designNameDraft, setDesignNameDraft] = useState('');

  if (!npc && !venueId && !propertyId) return null;

  // 1. NPC CONVERSATION DIALOG (including Host Jacky Gleeful!)
  if (npc) {
    const line = npc.dialogue[lineIdx % npc.dialogue.length];
    const adv = npc.adventureId ? ADVENTURES.find((m) => m.id === npc.adventureId) : null;
    const advState = adv ? saveData.adventures[adv.id] : null;
    const friendship = saveData.npcFriendships[npc.id] || 20;

    return (
      <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-4 bg-slate-950/60">
        <div
          className={`w-full max-w-xl rounded-2xl p-6 text-white shadow-2xl border ${
            npc.isCreativeHost
              ? 'bg-[#160c2b] border-purple-400/35'
              : 'bg-slate-950/96 border-white/15'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div
                className={`text-[11px] uppercase tracking-[0.2em] font-semibold ${
                  npc.isCreativeHost ? 'text-purple-300' : 'text-sky-400'
                }`}
              >
                {npc.role}
              </div>
              <h2 className="font-display font-bold text-xl mt-0.5">{npc.name}</h2>
              <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-400">
                <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
                <span>Friendship {friendship}%</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/10">
                <PlayerAvatarPortrait customization={saveData.customization} size={34} className="rounded-full" />
                <div className="text-right">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Listening</div>
                  <div className="text-xs font-semibold text-white max-w-[110px] truncate">{saveData.playerName}</div>
                </div>
              </div>
              <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <p className="mt-4 text-sm sm:text-[15px] text-slate-100 leading-relaxed bg-white/[0.04] border border-white/10 rounded-xl p-4">
            “{line}”
          </p>

          {/* Friendly Social Interactions */}
          <div className="mt-3.5 pt-3 border-t border-white/10">
            <div className="text-[10px] uppercase tracking-[0.18em] text-slate-400 font-semibold mb-2">
              Social Interactions
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => {
                  onNpcSocialAction(npc.id, 'wave');
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Hand className="w-3.5 h-3.5 text-amber-300" />
                Wave
              </button>
              <button
                onClick={() => {
                  onNpcSocialAction(npc.id, 'handshake');
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5 text-rose-400" />
                Handshake
              </button>
              <button
                onClick={() => {
                  onNpcSocialAction(npc.id, 'laugh');
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Laugh className="w-3.5 h-3.5 text-sky-300" />
                Laugh
              </button>
              <button
                onClick={() => {
                  onNpcSocialAction(npc.id, 'walk_together');
                  onClose();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  walkingWithNpcName === npc.name
                    ? 'bg-emerald-500/25 border border-emerald-400/40 text-emerald-200'
                    : 'bg-white/10 hover:bg-white/15 text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-emerald-300" />
                {walkingWithNpcName === npc.name ? 'End Walk Together' : 'Walk Together'}
              </button>
              <button
                onClick={() => {
                  onNpcSocialAction(npc.id, 'group_photo');
                }}
                className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-sky-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                Group Photo
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {npc.dialogue.length > 1 && (
              <button
                onClick={() => setLineIdx((v) => v + 1)}
                className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
              >
                Keep Chatting ({(lineIdx % npc.dialogue.length) + 1}/{npc.dialogue.length})
              </button>
            )}

            {npc.isCreativeHost && (
              <>
                <button
                  onClick={() => onOpenCreativeExhibit('records')}
                  className="px-3.5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white cursor-pointer"
                >
                  Visit Gleeful Records
                </button>
                <button
                  onClick={() => onOpenCreativeExhibit('studios')}
                  className="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white cursor-pointer"
                >
                  Visit Gleeful Studios
                </button>
                <a
                  href={OFFICIAL_JACKY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-xs font-bold text-slate-950 flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Official Website
                </a>
              </>
            )}

            {npc.venueId && (
              <button
                onClick={() => onOpenVenueFromNpc(npc.venueId!)}
                className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Store className="w-3.5 h-3.5" />
                Visit Free Venue
              </button>
            )}

            {npc.offersActivity && (
              <button
                onClick={() => {
                  onStartActivity(npc.offersActivity!);
                  onClose();
                }}
                className="px-3.5 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Car className="w-3.5 h-3.5" />
                {npc.offersActivity === 'delivery'
                  ? 'Start Scenic Cafe Run'
                  : npc.offersActivity === 'taxi'
                    ? 'Start Scenic Taxi Drive'
                    : npc.offersActivity === 'bus'
                      ? 'Start 4-Stop Bus Loop'
                      : npc.offersActivity === 'photo'
                        ? 'Start Photo Sightseeing'
                        : 'Start Street Time Trial'}
              </button>
            )}

            {adv && advState && advState.status !== 'completed' && (
              <button
                onClick={() => {
                  onTrackAdventure(adv.id);
                  onClose();
                }}
                className="px-3.5 py-2 rounded-lg bg-purple-500 hover:bg-purple-400 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                Pin Optional Adventure: {adv.title}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 2. FREE COMMUNITY VENUE MODAL (Zero prices, zero paywalls!)
  if (venueId) {
    const venue = VENUES.find((b) => b.id === venueId);
    if (!venue) return null;

    const freeItems =
      venue.serviceCategory === 'food'
        ? [ITEMS.cafe_latte, ITEMS.bistro_meal, ITEMS.gleeful_berry]
        : venue.serviceCategory === 'grocery'
          ? [ITEMS.seed_berry, ITEMS.seed_goldwheat, ITEMS.gleeful_berry]
          : venue.serviceCategory === 'furniture'
            ? FREE_DECOR_IDS.map((id) => ITEMS[id]).filter(Boolean)
            : [];

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/65">
        <div className="w-full max-w-2xl max-h-[86vh] bg-slate-950/96 border border-white/15 rounded-2xl overflow-hidden flex flex-col text-white shadow-2xl">
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-emerald-400 font-semibold">
                Open Community Venue · Everything Free
              </div>
              <h2 className="font-display font-bold text-xl">{venue.name}</h2>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto sleek-scroll space-y-5">
            <p className="text-sm text-slate-300">{venue.description}</p>

            {/* Free Vehicles Showroom */}
            {venue.serviceCategory === 'vehicles' && (
              <div className="grid sm:grid-cols-2 gap-3">
                {VEHICLES.map((v) => {
                  const active = saveData.activeVehicleSpecId === v.id;
                  return (
                    <div key={v.id} className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="font-semibold text-sm">{v.name}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{v.description}</div>
                      </div>
                      <button
                        onClick={() => onSelectVehicle(v.id)}
                        className={`w-full py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                          active
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                        }`}
                      >
                        {v.waterOnly ? 'Use Free at Harbor' : active ? 'Active · Deliver Nearby' : 'Drive Free Now'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Free Clothing Boutique */}
            {venue.serviceCategory === 'clothing' && (
              <div className="grid sm:grid-cols-2 gap-3">
                {OUTFIT_PRESETS.map((o) => (
                  <div key={o.id} className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="w-8 h-8 rounded-lg border border-white/20 shrink-0"
                        style={{ backgroundColor: o.jacketColor }}
                      />
                      <div>
                        <div className="font-semibold text-sm">{o.name}</div>
                        <div className="text-xs text-slate-400 capitalize">Accessory: {o.accessory}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => onApplyOutfit(o.id)}
                      className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Wear Free
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Free Cafe / Market / Furniture */}
            {freeItems.length > 0 && (
              <div className="space-y-2.5">
                {freeItems.map((it) => (
                  <div key={it.id} className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-sm">{it.name}</div>
                      <div className="text-xs text-slate-400">{it.description}</div>
                    </div>
                    <button
                      onClick={() => onTakeFreeItem(it.id, 1)}
                      className="px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Take Free
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3. FREE HOME / PROPERTY MODAL (Walkable 3D Interior + Full Free Customization!)
  if (propertyId) {
    const prop = PROPERTIES.find((p) => p.id === propertyId);
    if (!prop) return null;
    const placedDecor = saveData.propertyDecorations[prop.id] || [];
    const homeCustom = saveData.homeCustomizations?.[prop.id] || DEFAULT_HOME_CUSTOMIZATION;
    const savedDesigns = saveData.savedHomeDesigns || [];

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/65">
        <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto sleek-scroll bg-slate-950/96 border border-white/15 rounded-2xl p-6 text-white shadow-2xl space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-emerald-400 font-semibold flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5" />
                Walkable 3D Open Home · Everything Free
              </div>
              <h2 className="font-display font-bold text-xl mt-0.5">{prop.name}</h2>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <p className="text-sm text-slate-300">{prop.description}</p>

          <div className="grid sm:grid-cols-2 gap-2.5">
            <button
              onClick={() => {
                onEnterHomeInterior(prop.id);
                onClose();
              }}
              className="py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <DoorOpen className="w-4 h-4" />
              Walk Inside 3D Home Interior
            </button>
            <button
              onClick={() => {
                onRestProperty(prop.id);
                onClose();
              }}
              className="py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <BedDouble className="w-4 h-4" />
              Rest Until Morning (5 Hearts)
            </button>
          </div>

          {/* Wall, Floor, Lighting & Outdoor Garden Customization */}
          <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2">Interior Wall Color</div>
                <div className="flex flex-wrap gap-2">
                  {HOME_WALL_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      title={c.name}
                      onClick={() => onUpdateHomeCustomization(prop.id, { wallColor: c.hex })}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        homeCustom.wallColor === c.hex ? 'border-sky-400 scale-110' : 'border-white/25'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2">Flooring Finish</div>
                <div className="flex flex-wrap gap-2">
                  {HOME_FLOOR_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      title={c.name}
                      onClick={() => onUpdateHomeCustomization(prop.id, { floorColor: c.hex })}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        homeCustom.floorColor === c.hex ? 'border-sky-400 scale-110' : 'border-white/25'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
                  <Lamp className="w-3.5 h-3.5 text-amber-300" />
                  Interior Lighting Mood
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['daylight', 'Daylight'],
                      ['warm', 'Warm Cozy'],
                      ['sunset', 'Golden Sunset'],
                      ['studio', 'Studio Glow'],
                    ] as Array<[HomeLightingMood, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => onUpdateHomeCustomization(prop.id, { lightingMood: id })}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        homeCustom.lightingMood === id
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-white/10 hover:bg-white/15 text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
                  <Trees className="w-3.5 h-3.5 text-emerald-400" />
                  Outdoor Garden Theme
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['none', 'Minimal'],
                      ['flowers', 'Flower Beds'],
                      ['zen_palms', 'Zen Palms'],
                      ['lantern_patio', 'Lantern Patio'],
                    ] as Array<[HomeGardenTheme, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => onUpdateHomeCustomization(prop.id, { gardenTheme: id })}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        homeCustom.gardenTheme === id
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-white/10 hover:bg-white/15 text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Current Interior Decorations (All 12 Free Pieces) */}
          <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-purple-400" />
                3D Interior Furniture ({placedDecor.length}/{prop.furnitureSlots})
              </span>
              <span className="text-emerald-400">All 12 Pieces Free</span>
            </div>

            {placedDecor.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-1.5">
                {placedDecor.map((id, idx) => (
                  <div key={`${id}_${idx}`} className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-white/[0.05] text-xs">
                    <span className="truncate">{ITEMS[id]?.name || id}</span>
                    <button
                      onClick={() => onRemoveDecoration(prop.id, idx)}
                      className="text-slate-400 hover:text-rose-400 cursor-pointer ml-2"
                      aria-label="Remove decoration"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-400">
                Choose any complimentary 3D furniture below to furnish your interior live.
              </div>
            )}

            <div className="pt-2 border-t border-white/10 grid sm:grid-cols-2 gap-2">
              {FREE_DECOR_IDS.map((decorId) => (
                <button
                  key={decorId}
                  disabled={placedDecor.length >= prop.furnitureSlots}
                  onClick={() => onDecorateProperty(prop.id, decorId)}
                  className="px-3 py-2 rounded-lg bg-purple-600/25 hover:bg-purple-600/40 disabled:opacity-40 border border-purple-400/30 text-xs font-medium text-purple-100 flex items-center justify-between cursor-pointer"
                >
                  <span className="truncate">+ {ITEMS[decorId]?.name}</span>
                  <Sparkles className="w-3 h-3 text-purple-300 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Save & Load Custom Home Designs */}
          <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-3">
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5 text-sky-400" />
              Save &amp; Reuse Custom Home Designs ({savedDesigns.length}/12)
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={designNameDraft}
                onChange={(e) => setDesignNameDraft(e.target.value)}
                placeholder="Name this home design (e.g. Modern Penthouse)..."
                className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
              <button
                onClick={() => {
                  onSaveHomeDesign(designNameDraft, prop.id);
                  setDesignNameDraft('');
                }}
                className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs whitespace-nowrap cursor-pointer"
              >
                Save Design
              </button>
            </div>
            {savedDesigns.length > 0 && (
              <div className="grid sm:grid-cols-2 gap-2">
                {savedDesigns.map((d) => (
                  <div key={d.id} className="px-3 py-2 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{d.name}</div>
                      <div className="text-[10px] text-slate-400">{d.decorations.length} pieces · {d.customization.lightingMood}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => onApplyHomeDesign(d.id, prop.id)}
                        className="px-2.5 py-1 rounded bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-200 font-semibold cursor-pointer"
                      >
                        Apply
                      </button>
                      <button
                        onClick={() => onDeleteHomeDesign(d.id)}
                        className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                        aria-label="Delete saved design"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
