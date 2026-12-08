import { DEFAULT_GENTLEMAN_CUSTOMIZATION } from '../data/characterPresets';
import { ADVENTURES, INITIAL_FARM_PLOTS } from '../data/worldData';
import {
  detectRecommendedGraphicsSettings,
  mapPresetToLegacyQuality,
  sanitizeGraphicsSettings,
} from './graphicsConfig';
import {
  AccessoryType,
  AdventureProgress,
  BeltStyle,
  BodyBuild,
  EyeColor,
  EyeShape,
  EyebrowStyle,
  FaceShape,
  FacialHairStyle,
  GlassesStyle,
  HairStyle,
  LipShape,
  NoseShape,
  OutfitStyle,
  PlayerCustomization,
  SaveData,
  SavedCharacterSlot,
  ShoeStyle,
  WalkStyle,
  WatchStyle,
} from '../types/game';

const VALID_EYE_SHAPES = new Set<EyeShape>(['almond', 'round', 'sharp', 'hooded', 'wide']);
const VALID_NOSE_SHAPES = new Set<NoseShape>(['refined', 'straight', 'aquiline', 'broad', 'button']);
const VALID_LIP_SHAPES = new Set<LipShape>(['natural', 'full', 'thin', 'wide', 'sculpted']);
const VALID_FACE_SHAPES = new Set<FaceShape>(['oval', 'sculpted', 'square', 'heart', 'round', 'angular']);
const VALID_EYE_COLORS = new Set<EyeColor>(['hazel', 'dark_brown', 'amber', 'emerald', 'sapphire', 'charcoal', 'violet']);
const VALID_EYEBROW_STYLES = new Set<EyebrowStyle>(['arched', 'strong', 'refined', 'soft', 'straight']);
const VALID_FACIAL_HAIRS = new Set<FacialHairStyle>(['groomed_beard', 'stubble', 'mustache', 'goatee', 'full_beard', 'clean_shaven']);
const VALID_HAIR_STYLES = new Set<HairStyle>([
  'gentleman_wave', 'slick_back', 'side_part', 'spiky', 'curly_fade',
  'long_waves', 'bob', 'ponytail', 'elegant_bun', 'pixie', 'cap', 'crown',
]);
const VALID_ACCESSORIES = new Set<AccessoryType>([
  'none', 'pocket_square', 'briefcase', 'backpack', 'scarf', 'shades', 'cape', 'earrings',
]);
const VALID_OUTFIT_STYLES = new Set<OutfitStyle>([
  'classic_suit', 'navy_suit', 'three_piece', 'double_breasted_exec',
  'smart_blazer', 'turtleneck_blazer', 'shirt_trousers', 'luxury_evening',
  'evening_gown', 'minimalist', 'casual_jacket', 'streetwear_bomber',
  'varsity_jacket', 'leather_biker', 'indian_formal', 'sherwani_wedding',
  'kurta_pajama', 'saree_drape', 'winter_coat', 'trench_coat',
  'linen_resort', 'polo_chinos', 'athletic', 'fantasy_regal',
]);
const VALID_SHOE_STYLES = new Set<ShoeStyle>(['oxford', 'loafer', 'chelsea_boot', 'sneaker', 'heeled_boot', 'traditional_mojri']);
const VALID_GLASSES_STYLES = new Set<GlassesStyle>(['none', 'sunglasses', 'gold_wire', 'tortoise', 'aviator']);
const VALID_WATCH_STYLES = new Set<WatchStyle>(['none', 'gold_chronograph', 'silver_classic', 'leather_dress', 'smart_sport']);
const VALID_BELT_STYLES = new Set<BeltStyle>(['none', 'black_gold', 'brown_silver', 'minimal']);
const VALID_BODY_BUILDS = new Set<BodyBuild>(['slim', 'athletic', 'average', 'broad']);
const VALID_WALK_STYLES = new Set<WalkStyle>(['gentleman', 'natural', 'athletic', 'graceful']);

function pickValid<T extends string>(val: unknown, validSet: Set<T>, fallback: T): T {
  return typeof val === 'string' && validSet.has(val as T) ? (val as T) : fallback;
}

export const SAVE_KEY = 'gleeful_world_save_v4';
export const BACKUP_KEY = 'gleeful_world_save_backup';
export const LEGACY_KEYS = [
  'gleeful_world_save_v3',
  'gleeful_world_save_v2',
  'gleeful_world_save',
  'gleefulWorldSave',
  'gleeful_save',
];
export const CURRENT_SAVE_VERSION = 5;

export function createDefaultSave(): SaveData {
  const adventures: Record<string, AdventureProgress> = {};
  for (const adv of ADVENTURES) {
    adventures[adv.id] = {
      status: 'available',
      progress: 0,
    };
  }

  return {
    version: CURRENT_SAVE_VERSION,
    savedAt: Date.now(),
    playerName: 'Jacky Gleeful',
    position: { x: 0, y: 0.2, z: 14, rotY: Math.PI },
    hearts: 10,
    maxHearts: 10,
    customization: { ...DEFAULT_GENTLEMAN_CUSTOMIZATION },
    savedCharacters: [],
    inventory: {
      seed_berry: 5,
      seed_goldwheat: 3,
      gleeful_berry: 3,
      cafe_latte: 2,
    },
    vehicleColors: {},
    activeVehicleSpecId: 'gleeful_sedan',
    propertyDecorations: {},
    homeCustomizations: {},
    savedHomeDesigns: [],
    discoveredLandmarks: [],
    creatures: [],
    activeCompanion: null,
    npcFriendships: {},
    adventures,
    trackedAdventureId: null,
    achievements: [],
    visitedExhibits: [],
    placedStructures: [],
    farmPlots: INITIAL_FARM_PLOTS.map((p) => ({
      id: p.id,
      x: p.x,
      z: p.z,
      cropId: null,
      watered: false,
      growth: 0,
    })),
    openedChests: [],
    discoveredRegions: ['gleeful_city'],
    stats: {
      treesChopped: 0,
      slimesDefeated: 0,
      fishCaught: 0,
      cropsHarvested: 0,
      activitiesCompleted: 0,
      housesBuilt: 0,
      photosTaken: 0,
      basketsScored: 0,
    },
    timeOfDay: 10.5,
    weather: 'sunny',
    settings: (() => {
      const recommendedGraphics = detectRecommendedGraphicsSettings().settings;
      return {
        musicVolume: 0.45,
        drivingMusicVolume: 0.4,
        drivingMusicMuted: false,
        ambienceVolume: 0.45,
        sfxVolume: 0.7,
        muted: false,
        quality: mapPresetToLegacyQuality(recommendedGraphics.preset),
        graphics: recommendedGraphics,
        showTouchControls: 'auto' as const,
        cameraSensitivity: 1.0,
      };
    })(),
  };
}

function clampNumber(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function sanitizeCustomization(raw: unknown): PlayerCustomization {
  const base = DEFAULT_GENTLEMAN_CUSTOMIZATION;
  if (!raw || typeof raw !== 'object') return { ...base };
  const c = raw as Partial<PlayerCustomization>;

  // Detect untouched pre-Gentleman default Jacky save and upgrade smoothly to the bespoke Gentleman default
  const isUntouchedLegacyDefault =
    !c.outfitStyle &&
    !c.characterId &&
    c.facePreset !== 'classic' &&
    (c.jacketColor === '#4285f4' || !c.jacketColor) &&
    (c.hairStyle === 'spiky' || c.hairStyle === 'cap' || !c.hairStyle) &&
    (c.accessory === 'backpack' || !c.accessory);

  if (isUntouchedLegacyDefault) {
    return { ...base };
  }

  const isUnmigratedFace = c.facePreset === undefined;
  const upgradedSkin =
    isUnmigratedFace && c.skinTone === '#f1c29b'
      ? base.skinTone
      : typeof c.skinTone === 'string'
        ? c.skinTone
        : base.skinTone;
  const upgradedHair =
    isUnmigratedFace && c.hairColor === '#291d16'
      ? base.hairColor
      : typeof c.hairColor === 'string'
        ? c.hairColor
        : base.hairColor;

  return {
    characterId: typeof c.characterId === 'string' ? c.characterId : base.characterId,
    jacketColor: typeof c.jacketColor === 'string' ? c.jacketColor : base.jacketColor,
    pantsColor: typeof c.pantsColor === 'string' ? c.pantsColor : base.pantsColor,
    shirtColor: typeof c.shirtColor === 'string' ? c.shirtColor : base.shirtColor,
    tieColor: typeof c.tieColor === 'string' ? c.tieColor : base.tieColor,
    hairColor: upgradedHair,
    skinTone: upgradedSkin,
    hairStyle: pickValid(c.hairStyle, VALID_HAIR_STYLES, base.hairStyle),
    accessory: pickValid(c.accessory, VALID_ACCESSORIES, base.accessory),
    facePreset: c.facePreset === 'classic' ? 'classic' : 'likeness',
    genderPresentation:
      c.genderPresentation === 'feminine' || c.genderPresentation === 'neutral' || c.genderPresentation === 'masculine'
        ? c.genderPresentation
        : base.genderPresentation,
    ageGroup:
      c.ageGroup === 'young' || c.ageGroup === 'adult' || c.ageGroup === 'mature' || c.ageGroup === 'senior'
        ? c.ageGroup
        : base.ageGroup,
    faceShape: pickValid(c.faceShape, VALID_FACE_SHAPES, base.faceShape ?? 'oval'),
    jawlineSharpness: clampNumber(c.jawlineSharpness, base.jawlineSharpness ?? 0.25, -1, 1),
    cheekboneProminence: clampNumber(c.cheekboneProminence, base.cheekboneProminence ?? 0.2, -1, 1),
    eyeColor: pickValid(c.eyeColor, VALID_EYE_COLORS, base.eyeColor ?? 'hazel'),
    eyeShape: pickValid(c.eyeShape, VALID_EYE_SHAPES, base.eyeShape ?? 'almond'),
    eyebrowStyle: pickValid(c.eyebrowStyle, VALID_EYEBROW_STYLES, base.eyebrowStyle ?? 'arched'),
    noseShape: pickValid(c.noseShape, VALID_NOSE_SHAPES, base.noseShape ?? 'refined'),
    lipShape: pickValid(c.lipShape, VALID_LIP_SHAPES, base.lipShape ?? 'natural'),
    facialHair: pickValid(c.facialHair, VALID_FACIAL_HAIRS, base.facialHair ?? 'groomed_beard'),
    outfitStyle: pickValid(c.outfitStyle, VALID_OUTFIT_STYLES, 'casual_jacket'),
    shoeStyle: pickValid(c.shoeStyle, VALID_SHOE_STYLES, base.shoeStyle ?? 'oxford'),
    shoeColor: typeof c.shoeColor === 'string' ? c.shoeColor : base.shoeColor,
    glassesStyle: pickValid(c.glassesStyle, VALID_GLASSES_STYLES, base.glassesStyle ?? 'none'),
    watchStyle: pickValid(c.watchStyle, VALID_WATCH_STYLES, base.watchStyle ?? 'gold_chronograph'),
    beltStyle: pickValid(c.beltStyle, VALID_BELT_STYLES, base.beltStyle ?? 'black_gold'),
    bodyBuild: pickValid(c.bodyBuild, VALID_BODY_BUILDS, base.bodyBuild ?? 'athletic'),
    heightScale: clampNumber(c.heightScale, base.heightScale ?? 1.0, 0.9, 1.1),
    shoulderWidth: clampNumber(c.shoulderWidth, base.shoulderWidth ?? 1.02, 0.88, 1.14),
    waistRatio: clampNumber(c.waistRatio, base.waistRatio ?? 0.98, 0.88, 1.12),
    walkStyle: pickValid(c.walkStyle, VALID_WALK_STYLES, base.walkStyle ?? 'gentleman'),
  };
}

export function migrateAndValidateSave(raw: unknown): SaveData {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Record<string, unknown>;

  // Safely strip obsolete level, XP, and currency fields while preserving every player creation, vehicle color, home decor, friend, creature, and setting!
  const merged: SaveData = {
    ...base,
    version: CURRENT_SAVE_VERSION,
    savedAt: typeof src.savedAt === 'number' ? src.savedAt : Date.now(),
    playerName: typeof src.playerName === 'string' && src.playerName.trim() ? src.playerName : base.playerName,
    hearts: clampNumber(src.hearts, base.hearts, 2, 10),
    maxHearts: 10,
    timeOfDay: clampNumber(src.timeOfDay, base.timeOfDay, 0, 24),
    weather:
      typeof src.weather === 'string' &&
      ['sunny', 'cloudy', 'rain', 'storm', 'fog', 'snow'].includes(src.weather)
        ? (src.weather as SaveData['weather'])
        : base.weather,
  };

  if (src.position && typeof src.position === 'object') {
    const pos = src.position as Record<string, unknown>;
    merged.position = {
      x: clampNumber(pos.x, base.position.x, -210, 210),
      y: clampNumber(pos.y, base.position.y, -2, 60),
      z: clampNumber(pos.z, base.position.z, -210, 210),
      rotY: typeof pos.rotY === 'number' && !Number.isNaN(pos.rotY) ? pos.rotY : base.position.rotY,
    };
  }

  if (src.customization && typeof src.customization === 'object') {
    merged.customization = sanitizeCustomization(src.customization);
  }

  if (Array.isArray(src.savedCharacters)) {
    const validSlots: SavedCharacterSlot[] = [];
    for (const entry of src.savedCharacters) {
      if (entry && typeof entry === 'object') {
        const rec = entry as Record<string, unknown>;
        if (typeof rec.id === 'string' && typeof rec.name === 'string') {
          validSlots.push({
            id: rec.id,
            name: rec.name.trim() || 'Custom Character',
            updatedAt: typeof rec.updatedAt === 'number' ? rec.updatedAt : Date.now(),
            customization: sanitizeCustomization(rec.customization),
          });
        }
      }
    }
    merged.savedCharacters = validSlots.slice(0, 24);
  }

  if (src.inventory && typeof src.inventory === 'object') {
    const inv: Record<string, number> = {};
    for (const [k, v] of Object.entries(src.inventory as Record<string, unknown>)) {
      if (typeof v === 'number' && v > 0) inv[k] = Math.floor(v);
    }
    merged.inventory = inv;
  } else if (typeof src.wood === 'number') {
    merged.inventory.wood = Math.max(merged.inventory.wood || 0, Math.floor(src.wood));
  }

  // Migrate legacy ownedVehicles custom paint colors into vehicleColors
  const colors: Record<string, string> = {};
  if (Array.isArray(src.ownedVehicles)) {
    for (const v of src.ownedVehicles) {
      if (v && typeof v === 'object') {
        const rec = v as { specId?: unknown; color?: unknown };
        if (typeof rec.specId === 'string' && typeof rec.color === 'string') {
          colors[rec.specId] = rec.color;
        }
      }
    }
  }
  if (src.vehicleColors && typeof src.vehicleColors === 'object') {
    for (const [k, v] of Object.entries(src.vehicleColors as Record<string, unknown>)) {
      if (typeof v === 'string') colors[k] = v;
    }
  }
  merged.vehicleColors = colors;

  if (typeof src.activeVehicleSpecId === 'string') {
    merged.activeVehicleSpecId = src.activeVehicleSpecId;
  }

  if (src.propertyDecorations && typeof src.propertyDecorations === 'object') {
    merged.propertyDecorations = src.propertyDecorations as Record<string, string[]>;
  }

  if (src.homeCustomizations && typeof src.homeCustomizations === 'object') {
    const validHomes: SaveData['homeCustomizations'] = {};
    for (const [k, val] of Object.entries(src.homeCustomizations as Record<string, unknown>)) {
      if (val && typeof val === 'object') {
        const rec = val as Record<string, unknown>;
        validHomes[k] = {
          wallColor: typeof rec.wallColor === 'string' ? rec.wallColor : '#f5f0e6',
          floorColor: typeof rec.floorColor === 'string' ? rec.floorColor : '#b08968',
          lightingMood:
            rec.lightingMood === 'warm' ||
            rec.lightingMood === 'sunset' ||
            rec.lightingMood === 'studio' ||
            rec.lightingMood === 'daylight'
              ? rec.lightingMood
              : 'daylight',
          gardenTheme:
            rec.gardenTheme === 'flowers' ||
            rec.gardenTheme === 'zen_palms' ||
            rec.gardenTheme === 'lantern_patio' ||
            rec.gardenTheme === 'none'
              ? rec.gardenTheme
              : 'flowers',
        };
      }
    }
    merged.homeCustomizations = validHomes;
  }

  if (Array.isArray(src.savedHomeDesigns)) {
    const validDesigns: SaveData['savedHomeDesigns'] = [];
    for (const entry of src.savedHomeDesigns) {
      if (entry && typeof entry === 'object') {
        const rec = entry as Record<string, unknown>;
        if (typeof rec.id === 'string' && typeof rec.name === 'string' && rec.customization && typeof rec.customization === 'object') {
          const c = rec.customization as Record<string, unknown>;
          validDesigns.push({
            id: rec.id,
            name: rec.name.trim() || 'Saved Home Design',
            updatedAt: typeof rec.updatedAt === 'number' ? rec.updatedAt : Date.now(),
            customization: {
              wallColor: typeof c.wallColor === 'string' ? c.wallColor : '#f5f0e6',
              floorColor: typeof c.floorColor === 'string' ? c.floorColor : '#b08968',
              lightingMood:
                c.lightingMood === 'warm' || c.lightingMood === 'sunset' || c.lightingMood === 'studio'
                  ? c.lightingMood
                  : 'daylight',
              gardenTheme:
                c.gardenTheme === 'flowers' || c.gardenTheme === 'zen_palms' || c.gardenTheme === 'lantern_patio'
                  ? c.gardenTheme
                  : 'none',
            },
            decorations: Array.isArray(rec.decorations)
              ? rec.decorations.filter((x): x is string => typeof x === 'string').slice(0, 12)
              : [],
          });
        }
      }
    }
    merged.savedHomeDesigns = validDesigns.slice(0, 12);
  }

  if (Array.isArray(src.discoveredLandmarks)) {
    merged.discoveredLandmarks = Array.from(
      new Set(src.discoveredLandmarks.filter((x): x is string => typeof x === 'string'))
    );
  }

  if (Array.isArray(src.creatures)) {
    merged.creatures = src.creatures
      .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
      .map((c) => ({
        species: c.species as SaveData['creatures'][number]['species'],
        nickname: typeof c.nickname === 'string' ? c.nickname : String(c.species),
        friendship: clampNumber(c.friendship, 40, 0, 100),
      }));
  }

  if (typeof src.activeCompanion === 'string' || src.activeCompanion === null) {
    merged.activeCompanion = src.activeCompanion as SaveData['activeCompanion'];
  }

  if (src.npcFriendships && typeof src.npcFriendships === 'object') {
    merged.npcFriendships = src.npcFriendships as Record<string, number>;
  }

  const srcAdv = (src.adventures || src.missions) as Record<string, AdventureProgress> | undefined;
  if (srcAdv && typeof srcAdv === 'object') {
    for (const adv of ADVENTURES) {
      if (srcAdv[adv.id]) {
        merged.adventures[adv.id] = {
          status: srcAdv[adv.id].status || 'available',
          progress: typeof srcAdv[adv.id].progress === 'number' ? srcAdv[adv.id].progress : 0,
        };
      }
    }
  }

  const tracked = src.trackedAdventureId !== undefined ? src.trackedAdventureId : src.trackedMissionId;
  if (typeof tracked === 'string' || tracked === null) {
    merged.trackedAdventureId = tracked;
  }

  if (Array.isArray(src.achievements)) {
    merged.achievements = Array.from(new Set(src.achievements.filter((x): x is string => typeof x === 'string')));
  }

  if (Array.isArray(src.visitedExhibits)) {
    merged.visitedExhibits = Array.from(new Set(src.visitedExhibits.filter((x): x is string => typeof x === 'string')));
  }

  if (Array.isArray(src.placedStructures)) {
    merged.placedStructures = src.placedStructures as SaveData['placedStructures'];
  }

  if (Array.isArray(src.farmPlots) && src.farmPlots.length > 0) {
    merged.farmPlots = src.farmPlots as SaveData['farmPlots'];
  }

  if (Array.isArray(src.openedChests)) {
    merged.openedChests = Array.from(new Set(src.openedChests.filter((x): x is string => typeof x === 'string')));
  }

  if (Array.isArray(src.discoveredRegions) && src.discoveredRegions.length > 0) {
    merged.discoveredRegions = Array.from(new Set(src.discoveredRegions)) as SaveData['discoveredRegions'];
  }

  if (src.stats && typeof src.stats === 'object') {
    const st = src.stats as Record<string, unknown>;
    merged.stats = {
      treesChopped: clampNumber(st.treesChopped, 0, 0, 99999),
      slimesDefeated: clampNumber(st.slimesDefeated, 0, 0, 99999),
      fishCaught: clampNumber(st.fishCaught, 0, 0, 99999),
      cropsHarvested: clampNumber(st.cropsHarvested, 0, 0, 99999),
      activitiesCompleted: clampNumber(
        st.activitiesCompleted !== undefined ? st.activitiesCompleted : st.jobsCompleted,
        0,
        0,
        99999
      ),
      housesBuilt: clampNumber(st.housesBuilt, 0, 0, 99999),
      photosTaken: clampNumber(st.photosTaken, 0, 0, 99999),
      basketsScored: clampNumber(st.basketsScored, 0, 0, 99999),
    };
  }

  if (src.settings && typeof src.settings === 'object') {
    const s = src.settings as Partial<SaveData['settings']>;
    const legacyQuality =
      s.quality === 'low' || s.quality === 'medium' || s.quality === 'high' ? s.quality : undefined;
    const sanitizedGraphics = sanitizeGraphicsSettings(s.graphics, legacyQuality);
    merged.settings = {
      ...base.settings,
      ...s,
      musicVolume: clampNumber(s.musicVolume, base.settings.musicVolume, 0, 1),
      drivingMusicVolume: clampNumber(s.drivingMusicVolume, base.settings.drivingMusicVolume, 0, 1),
      drivingMusicMuted: typeof s.drivingMusicMuted === 'boolean' ? s.drivingMusicMuted : base.settings.drivingMusicMuted,
      ambienceVolume: clampNumber(s.ambienceVolume, base.settings.ambienceVolume, 0, 1),
      sfxVolume: clampNumber(s.sfxVolume, base.settings.sfxVolume, 0, 1),
      quality: mapPresetToLegacyQuality(sanitizedGraphics.preset),
      graphics: sanitizedGraphics,
      cameraSensitivity: clampNumber(s.cameraSensitivity, base.settings.cameraSensitivity, 0.4, 2.0),
    };
  }

  return merged;
}

export function loadSaveData(): { data: SaveData; migratedFromLegacy: boolean; hasExisting: boolean } {
  try {
    const rawCurrent = localStorage.getItem(SAVE_KEY);
    if (rawCurrent) {
      const parsed = JSON.parse(rawCurrent);
      return { data: migrateAndValidateSave(parsed), migratedFromLegacy: false, hasExisting: true };
    }
    for (const key of LEGACY_KEYS) {
      const rawLegacy = localStorage.getItem(key);
      if (rawLegacy) {
        const parsed = JSON.parse(rawLegacy);
        const migrated = migrateAndValidateSave(parsed);
        localStorage.setItem(BACKUP_KEY, rawLegacy);
        localStorage.setItem(SAVE_KEY, JSON.stringify(migrated));
        return { data: migrated, migratedFromLegacy: true, hasExisting: true };
      }
    }
  } catch {
    try {
      const backup = localStorage.getItem(BACKUP_KEY);
      if (backup) {
        return { data: migrateAndValidateSave(JSON.parse(backup)), migratedFromLegacy: false, hasExisting: true };
      }
    } catch {
      // Ignore
    }
  }
  return { data: createDefaultSave(), migratedFromLegacy: false, hasExisting: false };
}

export function persistSaveData(data: SaveData): boolean {
  try {
    const prev = localStorage.getItem(SAVE_KEY);
    if (prev) {
      localStorage.setItem(BACKUP_KEY, prev);
    }
    const payload = { ...data, savedAt: Date.now() };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function backupBeforeNewGame(): void {
  try {
    const current = localStorage.getItem(SAVE_KEY);
    if (current) {
      localStorage.setItem(BACKUP_KEY, current);
    }
  } catch {
    // Ignore storage errors
  }
}

export function exportSaveJson(data: SaveData): string {
  return JSON.stringify(data, null, 2);
}

export function importSaveJson(jsonStr: string): SaveData | null {
  try {
    const parsed = JSON.parse(jsonStr);
    const validated = migrateAndValidateSave(parsed);
    persistSaveData(validated);
    return validated;
  } catch {
    return null;
  }
}
