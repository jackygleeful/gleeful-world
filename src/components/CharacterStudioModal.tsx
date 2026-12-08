import React, { useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Columns,
  Copy,
  Edit3,
  RotateCcw,
  Save,
  Scissors,
  Search,
  Shirt,
  Shuffle,
  Sliders,
  Sparkles,
  Trash2,
  User,
  Users,
  Watch,
  X,
} from 'lucide-react';
import {
  ACCESSORY_OPTIONS,
  AGE_GROUP_OPTIONS,
  BELT_OPTIONS,
  BODY_BUILD_OPTIONS,
  CHARACTER_PRESETS,
  DEFAULT_GENTLEMAN_CUSTOMIZATION,
  EYE_COLOR_OPTIONS,
  EYE_SHAPE_OPTIONS,
  EYEBROW_OPTIONS,
  FACE_SHAPE_OPTIONS,
  FACIAL_HAIR_OPTIONS,
  GENDER_OPTIONS,
  generateRandomCharacterCustomization,
  GENTLEMAN_OUTFITS,
  GLASSES_OPTIONS,
  HAIR_STYLE_OPTIONS,
  LIP_SHAPE_OPTIONS,
  NOSE_SHAPE_OPTIONS,
  OUTFIT_CATEGORY_OPTIONS,
  OutfitCategory,
  PresetCategory,
  SHOE_STYLE_OPTIONS,
  STUDIO_FABRIC_COLORS,
  STUDIO_HAIR_COLORS,
  STUDIO_SHOE_COLORS,
  STUDIO_SKIN_TONES,
  STUDIO_TIE_COLORS,
  WALK_STYLE_OPTIONS,
  WATCH_OPTIONS,
} from '../data/characterPresets';
import { OutfitStyle, PlayerCustomization, SavedCharacterSlot } from '../types/game';
import { PlayerAvatarPortrait } from './PlayerAvatarPortrait';
import { PlayerAvatarPreview3D, PreviewViewPreset } from './PlayerAvatarPreview3D';

type StudioTab = 'characters' | 'outfits' | 'face' | 'hair' | 'accessories' | 'body' | 'saved';

interface CharacterStudioModalProps {
  open: boolean;
  playerName: string;
  customization: PlayerCustomization;
  savedCharacters: SavedCharacterSlot[];
  onClose: () => void;
  onApply: (customization: PlayerCustomization, playerName: string) => void;
  onSaveSlot: (name: string, customization: PlayerCustomization, existingSlotId?: string) => void;
  onRenameSlot: (slotId: string, name: string) => void;
  onDuplicateSlot?: (slotId: string) => void;
  onDeleteSlot: (slotId: string) => void;
}

const STUDIO_TABS: { id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'characters', label: 'Characters', icon: Users },
  { id: 'outfits', label: 'Outfits', icon: Shirt },
  { id: 'face', label: 'Face', icon: User },
  { id: 'hair', label: 'Hair', icon: Scissors },
  { id: 'accessories', label: 'Accessories', icon: Watch },
  { id: 'body', label: 'Body & Style', icon: Sliders },
  { id: 'saved', label: 'Saved', icon: BookmarkPlus },
];

const CATEGORY_FILTERS: { id: PresetCategory; label: string }[] = [
  { id: 'all', label: `All (${CHARACTER_PRESETS.length})` },
  { id: 'gentleman', label: 'Gentlemen' },
  { id: 'modern', label: 'Modern & Creative' },
  { id: 'traditional', label: 'Heritage & Indian' },
  { id: 'sporty', label: 'Sport & Explorer' },
  { id: 'fantasy', label: 'Regal & Fantasy' },
];

const OUTFIT_SILHOUETTE_OPTIONS: { id: OutfitStyle; label: string }[] = [
  { id: 'classic_suit', label: 'Classic Formal Suit' },
  { id: 'navy_suit', label: 'Double-Breasted Navy' },
  { id: 'double_breasted_exec', label: 'Executive Peak Suit' },
  { id: 'three_piece', label: 'Three-Piece Vest Suit' },
  { id: 'luxury_evening', label: 'Black-Tie Tuxedo' },
  { id: 'evening_gown', label: 'Evening Gala Gown' },
  { id: 'smart_blazer', label: 'Smart Open Blazer' },
  { id: 'turtleneck_blazer', label: 'Turtleneck & Blazer' },
  { id: 'shirt_trousers', label: 'Crisp Dress Shirt' },
  { id: 'minimalist', label: 'Minimalist Designer' },
  { id: 'streetwear_bomber', label: 'Streetwear Bomber' },
  { id: 'varsity_jacket', label: 'Varsity Jacket' },
  { id: 'leather_biker', label: 'Leather Moto Jacket' },
  { id: 'casual_jacket', label: 'Everyday Overshirt' },
  { id: 'indian_formal', label: 'Bandhgala Sherwani' },
  { id: 'sherwani_wedding', label: 'Royal Wedding Sherwani' },
  { id: 'kurta_pajama', label: 'Festive Kurta Pajama' },
  { id: 'saree_drape', label: 'Silk Saree Drape' },
  { id: 'winter_coat', label: 'Wool Overcoat' },
  { id: 'trench_coat', label: 'Belted Trench Coat' },
  { id: 'linen_resort', label: 'Summer Linen Shirt' },
  { id: 'polo_chinos', label: 'Knit Polo & Chinos' },
  { id: 'athletic', label: 'Performance Athletic' },
  { id: 'fantasy_regal', label: 'Regal Ceremonial' },
];

export const CharacterStudioModal: React.FC<CharacterStudioModalProps> = ({
  open,
  playerName,
  customization,
  savedCharacters,
  onClose,
  onApply,
  onSaveSlot,
  onRenameSlot,
  onDuplicateSlot,
  onDeleteSlot,
}) => {
  const [tab, setTab] = useState<StudioTab>('characters');
  const [category, setCategory] = useState<PresetCategory>('all');
  const [characterSearch, setCharacterSearch] = useState('');
  const [outfitCategory, setOutfitCategory] = useState<OutfitCategory>('all');
  const [draft, setDraft] = useState<PlayerCustomization>(() => ({ ...customization }));
  const [draftName, setDraftName] = useState<string>(playerName || 'Jacky Gleeful');
  const [isComparingBefore, setIsComparingBefore] = useState(false);
  const [focusPreset, setFocusPreset] = useState<PreviewViewPreset | null>(null);
  const [slotSaveToast, setSlotSaveToast] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const originalSnapshotRef = useRef<PlayerCustomization>({ ...customization });

  React.useEffect(() => {
    if (open) {
      originalSnapshotRef.current = { ...customization };
      setDraft({ ...customization });
      setDraftName(playerName || 'Jacky Gleeful');
      setIsComparingBefore(false);
      setSlotSaveToast(null);
      setRenamingId(null);
      setCharacterSearch('');
    }
  }, [open, customization, playerName]);

  const filteredPresets = useMemo(() => {
    const q = characterSearch.trim().toLowerCase();
    return CHARACTER_PRESETS.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [category, characterSearch]);

  const filteredOutfits = useMemo(
    () =>
      outfitCategory === 'all'
        ? GENTLEMAN_OUTFITS
        : GENTLEMAN_OUTFITS.filter((o) => o.category === outfitCategory),
    [outfitCategory]
  );

  if (!open) return null;

  const patchDraft = (partial: Partial<PlayerCustomization>) => {
    setIsComparingBefore(false);
    setDraft((prev) => ({ ...prev, ...partial }));
  };

  const handleTabChange = (nextTab: StudioTab) => {
    setTab(nextTab);
    if (nextTab === 'face' || nextTab === 'hair') {
      setFocusPreset('front');
    } else if (nextTab === 'outfits' || nextTab === 'body' || nextTab === 'characters') {
      setFocusPreset('full_body');
    } else {
      setFocusPreset('three_quarter');
    }
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = CHARACTER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setIsComparingBefore(false);
    setDraft({ ...preset.customization });
    setDraftName(preset.name);
  };

  const handleApplyOutfit = (outfitId: string) => {
    const o = GENTLEMAN_OUTFITS.find((x) => x.id === outfitId);
    if (!o) return;
    patchDraft({
      outfitStyle: o.outfitStyle,
      jacketColor: o.jacketColor,
      shirtColor: o.shirtColor,
      tieColor: o.tieColor,
      pantsColor: o.pantsColor,
      shoeStyle: o.shoeStyle,
      shoeColor: o.shoeColor,
      beltStyle: o.beltStyle,
      watchStyle: o.watchStyle,
      ...(o.glassesStyle ? { glassesStyle: o.glassesStyle } : {}),
      accessory: o.accessory,
    });
  };

  const handleRandomize = () => {
    setIsComparingBefore(false);
    setDraft(generateRandomCharacterCustomization());
  };

  const handleResetJacky = () => {
    setIsComparingBefore(false);
    setDraft({ ...DEFAULT_GENTLEMAN_CUSTOMIZATION });
    setDraftName('Jacky Gleeful');
  };

  const handleSaveSlotClick = () => {
    const clean = draftName.trim() || 'Custom Character';
    onSaveSlot(clean, draft);
    setSlotSaveToast(`Saved "${clean}"`);
    window.setTimeout(() => setSlotSaveToast(null), 2200);
  };

  const handleConfirmApply = () => {
    onApply(draft, draftName.trim() || 'Jacky Gleeful');
    onClose();
  };

  const activeOutfitName =
    GENTLEMAN_OUTFITS.find(
      (o) =>
        o.outfitStyle === draft.outfitStyle &&
        o.jacketColor.toLowerCase() === draft.jacketColor.toLowerCase()
    )?.name ||
    OUTFIT_SILHOUETTE_OPTIONS.find((s) => s.id === draft.outfitStyle)?.label ||
    'Tailored Style';
  const activeWalkName =
    WALK_STYLE_OPTIONS.find((w) => w.id === (draft.walkStyle || 'gentleman'))?.label ||
    'Confident Gentleman';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#060911] text-slate-100 flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Gleeful World Character Studio"
    >
      {/* Top Studio Header Bar */}
      <header className="px-4 sm:px-6 py-3 bg-[#0a0f1c] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <PlayerAvatarPortrait customization={draft} size={42} className="border-amber-400/40" />
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">
              Gleeful Character Studio · {CHARACTER_PRESETS.length} Characters · {GENTLEMAN_OUTFITS.length} Outfits · 100% Free
            </div>
            <input
              type="text"
              value={draftName}
              maxLength={28}
              onChange={(e) => setDraftName(e.target.value)}
              aria-label="Character Name"
              className="mt-0.5 bg-transparent text-white font-black text-base sm:text-lg tracking-tight border-b border-white/15 focus:border-amber-400 focus:outline-none w-48 sm:w-64 truncate"
              placeholder="Character Name"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsComparingBefore((v) => !v)}
            title="Compare Before & After"
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              isComparingBefore
                ? 'bg-sky-400 text-slate-950 border-sky-300'
                : 'bg-white/[0.06] hover:bg-white/14 border-white/12 text-slate-200'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isComparingBefore ? 'Showing Before' : 'Compare'}</span>
          </button>

          <button
            type="button"
            onClick={handleRandomize}
            className="px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/14 border border-white/12 text-xs font-semibold text-slate-100 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Shuffle className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">Randomize</span>
          </button>

          <button
            type="button"
            onClick={handleResetJacky}
            title="Reset to Jacky Gleeful Modern Gentleman"
            className="px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/14 border border-white/12 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">Reset Jacky</span>
          </button>

          <button
            type="button"
            onClick={handleSaveSlotClick}
            className="px-3 py-2 rounded-xl bg-white/[0.09] hover:bg-white/16 border border-amber-400/30 text-xs font-semibold text-amber-200 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Save className="w-3.5 h-3.5 text-amber-400" />
            <span>{slotSaveToast || 'Save Slot'}</span>
          </button>

          <button
            type="button"
            onClick={handleConfirmApply}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer transition-colors shadow-lg shadow-amber-500/20"
          >
            <Check className="w-4 h-4" />
            Apply &amp; Play
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Character Studio"
            className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/15 border border-white/12 text-slate-300 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Split Body */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Live 360° 3D Character Stage */}
        <section className="lg:w-[46%] xl:w-[44%] p-3 sm:p-5 flex flex-col gap-3 bg-[#080d18] border-b lg:border-b-0 lg:border-r border-white/10 shrink-0 lg:shrink">
          <div className="h-[310px] sm:h-[360px] lg:flex-1 lg:min-h-[430px]">
            <PlayerAvatarPreview3D
              customization={draft}
              compareCustomization={originalSnapshotRef.current}
              isComparingBefore={isComparingBefore}
              defaultPreset="full_body"
              focusPreset={focusPreset}
              allowFullStudioControls={true}
              height={340}
              className="h-full"
            />
          </div>

          <div className="hidden sm:grid grid-cols-3 gap-2 text-[11px]">
            <div className="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
              <div className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">Outfit</div>
              <div className="font-bold text-slate-100 truncate mt-0.5">{activeOutfitName}</div>
            </div>
            <div className="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
              <div className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">Walk Style</div>
              <div className="font-bold text-slate-100 truncate mt-0.5">{activeWalkName}</div>
            </div>
            <div className="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
              <div className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">Proportions</div>
              <div className="font-bold text-amber-300 mt-0.5">
                {Math.round((draft.heightScale ?? 1) * 100)}% H · {Math.round((draft.shoulderWidth ?? 1) * 100)}% S
              </div>
            </div>
          </div>
        </section>

        {/* Right: Tabbed Studio Customizer */}
        <section className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#060911]">
          {/* Studio Section Tabs */}
          <nav className="px-3 sm:px-5 pt-3 pb-2 border-b border-white/10 flex gap-1.5 overflow-x-auto shrink-0">
            {STUDIO_TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTabChange(t.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/[0.05] text-slate-300 hover:bg-white/12'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                  {t.id === 'saved' && savedCharacters.length > 0 && (
                    <span className={`text-[10px] font-black ${active ? 'text-slate-900' : 'text-amber-400'}`}>
                      ({savedCharacters.length})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Scrollable Tab Content */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
            {/* TAB 1: 42 READY-MADE FREE CHARACTERS */}
            {tab === 'characters' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-black text-white">
                      Playable Characters ({CHARACTER_PRESETS.length} Free)
                    </h2>
                    <p className="text-xs text-slate-400">
                      Select any character and personalize face, hair, body, and wardrobe freely.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={characterSearch}
                      onChange={(e) => setCharacterSearch(e.target.value)}
                      placeholder="Search characters..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/[0.06] border border-white/12 text-xs text-white placeholder-slate-400 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_FILTERS.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                        category === cat.id
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-white/[0.06] text-slate-300 hover:bg-white/12'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                  {filteredPresets.map((preset) => {
                    const selected = draft.characterId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectPreset(preset.id)}
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                          selected
                            ? 'bg-amber-400/12 border-amber-400 shadow-md shadow-amber-500/10'
                            : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08] hover:border-white/20'
                        }`}
                      >
                        <PlayerAvatarPortrait customization={preset.customization} size={52} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-extrabold text-white truncate">{preset.name}</div>
                          <div className="text-[10px] font-semibold text-amber-300/90 truncate">{preset.title}</div>
                          <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5 leading-snug">
                            {preset.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: 32 COMPLETE OUTFITS + INDIVIDUAL CLOTHING CUSTOMIZER */}
            {tab === 'outfits' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-sm font-black text-white">
                    Luxury &amp; Lifestyle Wardrobe ({GENTLEMAN_OUTFITS.length} Free Outfits)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Equip any complete outfit or mix silhouettes, fabrics, shirts, ties, and footwear below.
                  </p>
                </div>

                {/* 12 Fashion Collection Filters */}
                <div className="flex flex-wrap gap-1.5">
                  {OUTFIT_CATEGORY_OPTIONS.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setOutfitCategory(cat.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                        outfitCategory === cat.id
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/[0.06] text-slate-300 hover:bg-white/12'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredOutfits.map((o) => {
                    const active =
                      draft.outfitStyle === o.outfitStyle &&
                      draft.jacketColor.toLowerCase() === o.jacketColor.toLowerCase();
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => handleApplyOutfit(o.id)}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                          active
                            ? 'bg-amber-400/12 border-amber-400'
                            : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-white">{o.name}</span>
                          <span className="flex items-center gap-1 shrink-0">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/30"
                              style={{ background: o.jacketColor }}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/30"
                              style={{ background: o.shirtColor }}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/30"
                              style={{ background: o.tieColor }}
                            />
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">{o.subtitle}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Individual Garment Silhouette Selector */}
                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                    Individual Garment Silhouette (24 Tailored Cuts)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {OUTFIT_SILHOUETTE_OPTIONS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => patchDraft({ outfitStyle: s.id })}
                        className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold border cursor-pointer transition-colors text-left truncate ${
                          (draft.outfitStyle || 'classic_suit') === s.id
                            ? 'bg-sky-400 text-slate-950 border-sky-300'
                            : 'bg-white/[0.04] text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Fabric Color Swatches */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/10">
                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                      Suit / Jacket / Top Color
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {STUDIO_FABRIC_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          title={hex}
                          onClick={() => patchDraft({ jacketColor: hex })}
                          className={`w-7 h-7 rounded-lg border-2 cursor-pointer transition-transform ${
                            draft.jacketColor.toLowerCase() === hex.toLowerCase()
                              ? 'border-amber-400 scale-110'
                              : 'border-white/20 hover:scale-105'
                          }`}
                          style={{ background: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                      Trousers / Skirt Color
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {STUDIO_FABRIC_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          title={hex}
                          onClick={() => patchDraft({ pantsColor: hex })}
                          className={`w-7 h-7 rounded-lg border-2 cursor-pointer transition-transform ${
                            draft.pantsColor.toLowerCase() === hex.toLowerCase()
                              ? 'border-amber-400 scale-110'
                              : 'border-white/20 hover:scale-105'
                          }`}
                          style={{ background: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                      Shirt / Inner Layer Color
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {['#ffffff', '#f8fafc', '#f1f5f9', '#e0f2fe', '#fef3c7', '#fce7f3', '#334155', '#0f172a'].map(
                        (hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => patchDraft({ shirtColor: hex })}
                            className={`w-7 h-7 rounded-lg border-2 cursor-pointer transition-transform ${
                              (draft.shirtColor || '#f8fafc').toLowerCase() === hex.toLowerCase()
                                ? 'border-amber-400 scale-110'
                                : 'border-white/25 hover:scale-105'
                            }`}
                            style={{ background: hex }}
                          />
                        )
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                      Tie / Stole / Accent Color
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {STUDIO_TIE_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          title={hex}
                          onClick={() => patchDraft({ tieColor: hex })}
                          className={`w-7 h-7 rounded-lg border-2 cursor-pointer transition-transform ${
                            (draft.tieColor || '#7f1d1d').toLowerCase() === hex.toLowerCase()
                              ? 'border-amber-400 scale-110'
                              : 'border-white/20 hover:scale-105'
                          }`}
                          style={{ background: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footwear Style & Color */}
                <div className="pt-3 border-t border-white/10 space-y-3">
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">Footwear</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {SHOE_STYLE_OPTIONS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => patchDraft({ shoeStyle: s.id })}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                          (draft.shoeStyle || 'oxford') === s.id
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {STUDIO_SHOE_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        title={hex}
                        onClick={() => patchDraft({ shoeColor: hex })}
                        className={`w-7 h-7 rounded-lg border-2 cursor-pointer ${
                          (draft.shoeColor || '#111114').toLowerCase() === hex.toLowerCase()
                            ? 'border-amber-400 scale-110'
                            : 'border-white/20'
                        }`}
                        style={{ background: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: ADVANCED FACE SCULPTING & GROOMING */}
            {tab === 'face' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                      Face Style
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'likeness', label: 'Sculpted 3D' },
                          { id: 'classic', label: 'Classic' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => patchDraft({ facePreset: m.id })}
                          className={`px-2.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                            (draft.facePreset || 'likeness') === m.id
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                      Presentation
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {GENDER_OPTIONS.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => patchDraft({ genderPresentation: g.id })}
                          className={`px-2 py-2 rounded-xl text-[11px] font-semibold border cursor-pointer ${
                            (draft.genderPresentation || 'masculine') === g.id
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">Skin Tone</div>
                  <div className="flex flex-wrap gap-2">
                    {STUDIO_SKIN_TONES.map((s) => (
                      <button
                        key={s.hex}
                        type="button"
                        title={s.label}
                        onClick={() => patchDraft({ skinTone: s.hex })}
                        className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform ${
                          draft.skinTone.toLowerCase() === s.hex.toLowerCase()
                            ? 'border-amber-400 scale-110'
                            : 'border-white/25 hover:scale-105'
                        }`}
                        style={{ background: s.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">Face Shape</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {FACE_SHAPE_OPTIONS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => patchDraft({ faceShape: f.id })}
                        className={`px-2.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                          (draft.faceShape || 'oval') === f.id
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Natural Sculpting Sliders: Jawline & Cheekbones */}
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wider">
                      Precision Facial Sculpting
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        patchDraft({
                          jawlineSharpness: 0.15,
                          cheekboneProminence: 0.12,
                          eyeShape: 'almond',
                          noseShape: 'refined',
                          lipShape: 'natural',
                        })
                      }
                      className="text-[10px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                    >
                      Reset Sculpt
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300 font-semibold">Jawline Definition</span>
                      <span className="font-mono-num text-amber-300 font-bold">
                        {Math.round((draft.jawlineSharpness ?? 0.15) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.05}
                      value={draft.jawlineSharpness ?? 0.15}
                      onChange={(e) => patchDraft({ jawlineSharpness: parseFloat(e.target.value) })}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Soft Taper</span>
                      <span>Balanced</span>
                      <span>Chiseled Jaw</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300 font-semibold">Cheekbone Prominence</span>
                      <span className="font-mono-num text-amber-300 font-bold">
                        {Math.round((draft.cheekboneProminence ?? 0.12) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.05}
                      value={draft.cheekboneProminence ?? 0.12}
                      onChange={(e) => patchDraft({ cheekboneProminence: parseFloat(e.target.value) })}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Gentle</span>
                      <span>Natural</span>
                      <span>High Sculpted</span>
                    </div>
                  </div>
                </div>

                {/* Eye Color & Eye Shape */}
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">Eye Color</div>
                    <div className="flex flex-wrap gap-2">
                      {EYE_COLOR_OPTIONS.map((e) => (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => patchDraft({ eyeColor: e.id })}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-2 cursor-pointer ${
                            (draft.eyeColor || 'hazel') === e.id
                              ? 'bg-amber-400/15 border-amber-400 text-white'
                              : 'bg-white/[0.05] border-white/10 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white/40"
                            style={{ background: e.swatch }}
                          />
                          {e.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">Eye Shape</div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                      {EYE_SHAPE_OPTIONS.map((es) => (
                        <button
                          key={es.id}
                          type="button"
                          onClick={() => patchDraft({ eyeShape: es.id })}
                          className={`px-2 py-2 rounded-xl text-[11px] font-semibold border cursor-pointer ${
                            (draft.eyeShape || 'almond') === es.id
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {es.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Nose Shape & Lip Shape */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                      Nose Shape
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {NOSE_SHAPE_OPTIONS.map((ns) => (
                        <button
                          key={ns.id}
                          type="button"
                          onClick={() => patchDraft({ noseShape: ns.id })}
                          className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold border cursor-pointer ${
                            (draft.noseShape || 'refined') === ns.id
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {ns.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">Lip Shape</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {LIP_SHAPE_OPTIONS.map((ls) => (
                        <button
                          key={ls.id}
                          type="button"
                          onClick={() => patchDraft({ lipShape: ls.id })}
                          className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold border cursor-pointer ${
                            (draft.lipShape || 'natural') === ls.id
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {ls.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                    Mustache &amp; Beard Grooming
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {FACIAL_HAIR_OPTIONS.map((fh) => (
                      <button
                        key={fh.id}
                        type="button"
                        onClick={() => patchDraft({ facialHair: fh.id })}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                          (draft.facialHair ?? 'groomed_beard') === fh.id
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {fh.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">Eyebrows</div>
                    <div className="grid grid-cols-2 gap-2">
                      {EYEBROW_OPTIONS.map((eb) => (
                        <button
                          key={eb.id}
                          type="button"
                          onClick={() => patchDraft({ eyebrowStyle: eb.id })}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                            (draft.eyebrowStyle || 'arched') === eb.id
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {eb.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">Age Group</div>
                    <div className="grid grid-cols-2 gap-2">
                      {AGE_GROUP_OPTIONS.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => patchDraft({ ageGroup: a.id })}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                            (draft.ageGroup || 'adult') === a.id
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: HAIR */}
            {tab === 'hair' && (
              <div className="space-y-5">
                <div>
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2.5">
                    3D Sculpted Hairstyles ({HAIR_STYLE_OPTIONS.length} Styles)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {HAIR_STYLE_OPTIONS.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => patchDraft({ hairStyle: h.id })}
                        className={`px-3 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                          draft.hairStyle === h.id
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2.5">
                    Hair &amp; Beard Color
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {STUDIO_HAIR_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => patchDraft({ hairColor: c.hex })}
                        className={`p-2 rounded-xl border flex items-center gap-2 cursor-pointer ${
                          draft.hairColor.toLowerCase() === c.hex.toLowerCase()
                            ? 'bg-amber-400/15 border-amber-400 text-white'
                            : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-white/30 shrink-0"
                          style={{ background: c.hex }}
                        />
                        <span className="text-[11px] font-semibold truncate">{c.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: ACCESSORIES */}
            {tab === 'accessories' && (
              <div className="space-y-5">
                <div>
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                    Eyewear &amp; Sunglasses
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {GLASSES_OPTIONS.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => patchDraft({ glassesStyle: g.id })}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                          (draft.glassesStyle || 'none') === g.id
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                    Luxury Wristwatch
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {WATCH_OPTIONS.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => patchDraft({ watchStyle: w.id })}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                          (draft.watchStyle || 'none') === w.id
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                    Tailored Belt
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {BELT_OPTIONS.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => patchDraft({ beltStyle: b.id })}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                          (draft.beltStyle || 'none') === b.id
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                    Finishing Accessories
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {ACCESSORY_OPTIONS.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => patchDraft({ accessory: a.id })}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                          draft.accessory === a.id
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 6: BODY PROPORTIONS & WALK STYLE */}
            {tab === 'body' && (
              <div className="space-y-5">
                <div>
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">Body Build</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {BODY_BUILD_OPTIONS.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => patchDraft({ bodyBuild: b.id })}
                        className={`px-3 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                          (draft.bodyBuild || 'average') === b.id
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Natural Body Proportion Sliders */}
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wider">
                      Natural Body Proportions
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        patchDraft({
                          heightScale: 1.0,
                          shoulderWidth: 1.0,
                          waistRatio: 1.0,
                        })
                      }
                      className="text-[10px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                    >
                      Reset Standard
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">Character Height</span>
                      <span className="font-mono-num font-black text-amber-400">
                        {Math.round((draft.heightScale ?? 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.9}
                      max={1.1}
                      step={0.01}
                      value={draft.heightScale ?? 1}
                      onChange={(e) => patchDraft({ heightScale: parseFloat(e.target.value) })}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Compact (90%)</span>
                      <span>Standard (100%)</span>
                      <span>Tall (110%)</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">Shoulder Width</span>
                      <span className="font-mono-num font-black text-amber-400">
                        {Math.round((draft.shoulderWidth ?? 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.88}
                      max={1.14}
                      step={0.01}
                      value={draft.shoulderWidth ?? 1}
                      onChange={(e) => patchDraft({ shoulderWidth: parseFloat(e.target.value) })}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Narrow (88%)</span>
                      <span>Balanced (100%)</span>
                      <span>Broad (114%)</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">Waist &amp; Frame Ratio</span>
                      <span className="font-mono-num font-black text-amber-400">
                        {Math.round((draft.waistRatio ?? 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.88}
                      max={1.12}
                      step={0.01}
                      value={draft.waistRatio ?? 1}
                      onChange={(e) => patchDraft({ waistRatio: parseFloat(e.target.value) })}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Tapered (88%)</span>
                      <span>Natural (100%)</span>
                      <span>Full (112%)</span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                    Walk Style &amp; Posture
                  </div>
                  <p className="text-xs text-slate-400 mb-3">
                    Select &ldquo;Walk&rdquo; or &ldquo;Run&rdquo; in the Pose tray below the 3D stage to inspect live.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {WALK_STYLE_OPTIONS.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => patchDraft({ walkStyle: w.id })}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                          (draft.walkStyle || 'gentleman') === w.id
                            ? 'bg-amber-400/14 border-amber-400'
                            : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08]'
                        }`}
                      >
                        <div className="text-xs font-extrabold text-white">{w.label}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{w.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 7: SAVED CUSTOM CHARACTER SLOTS (Up to 24 Slots + Duplicate) */}
            {tab === 'saved' && (
              <div className="space-y-4">
                <div className="rounded-xl bg-white/[0.04] border border-amber-400/25 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      Save Current Character to Roster ({savedCharacters.length}/24)
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Store up to 24 custom characters, duplicate favorites, and switch anytime.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveSlotClick}
                    className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    Save &ldquo;{draftName.trim() || 'Character'}&rdquo;
                  </button>
                </div>

                {savedCharacters.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/15 p-8 text-center text-xs text-slate-400">
                    No saved custom characters yet. Customize your look and click &ldquo;Save Slot&rdquo; above!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {savedCharacters.map((slot) => (
                      <div
                        key={slot.id}
                        className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center gap-3"
                      >
                        <PlayerAvatarPortrait customization={slot.customization} size={52} />
                        <div className="min-w-0 flex-1">
                          {renamingId === slot.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={renameText}
                                maxLength={28}
                                onChange={(e) => setRenameText(e.target.value)}
                                className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-900 border border-amber-400/50 text-xs text-white"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (renameText.trim()) onRenameSlot(slot.id, renameText.trim());
                                  setRenamingId(null);
                                }}
                                className="px-2 py-1 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-bold cursor-pointer"
                              >
                                Save
                              </button>
                            </div>
                          ) : (
                            <div className="text-xs font-extrabold text-white truncate">{slot.name}</div>
                          )}
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            <button
                              type="button"
                              onClick={() => {
                                setIsComparingBefore(false);
                                setDraft({ ...slot.customization });
                                setDraftName(slot.name);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 text-[10px] font-bold cursor-pointer"
                            >
                              Load
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(slot.id);
                                setRenameText(slot.name);
                              }}
                              className="px-2 py-1 rounded-lg bg-white/[0.08] hover:bg-white/15 text-slate-200 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              Rename
                            </button>
                            {onDuplicateSlot && (
                              <button
                                type="button"
                                onClick={() => onDuplicateSlot(slot.id)}
                                title="Duplicate Character Slot"
                                className="px-2 py-1 rounded-lg bg-white/[0.08] hover:bg-white/15 text-amber-200 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Copy className="w-3 h-3" />
                                Copy
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteSlot(slot.id)}
                              title="Delete Character Slot"
                              className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
