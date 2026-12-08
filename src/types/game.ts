export type RegionId =
  | 'gleeful_city'
  | 'green_valley'
  | 'coastal_town'
  | 'enchanted_forest'
  | 'shadow_forest'
  | 'mountain_region';

export type WeatherType = 'sunny' | 'cloudy' | 'rain' | 'storm' | 'fog' | 'snow';

export type GameMode = 'title' | 'transition_in' | 'playing' | 'paused' | 'transition_out';

export type SmartMenuTab =
  | 'map'
  | 'adventures'
  | 'inventory'
  | 'vehicles'
  | 'properties'
  | 'creatures'
  | 'customize'
  | 'achievements'
  | 'settings';

export type CreativeExhibitTab = 'jacky' | 'records' | 'studios' | 'website' | 'photo';

export type HairStyle =
  | 'gentleman_wave'
  | 'slick_back'
  | 'side_part'
  | 'spiky'
  | 'curly_fade'
  | 'long_waves'
  | 'bob'
  | 'ponytail'
  | 'elegant_bun'
  | 'pixie'
  | 'cap'
  | 'crown';

export type AccessoryType =
  | 'none'
  | 'pocket_square'
  | 'briefcase'
  | 'backpack'
  | 'scarf'
  | 'shades'
  | 'cape'
  | 'earrings';

export type FacePreset = 'likeness' | 'classic';
export type GenderPresentation = 'masculine' | 'feminine' | 'neutral';
export type AgeGroup = 'young' | 'adult' | 'mature' | 'senior';
export type FaceShape = 'oval' | 'sculpted' | 'square' | 'heart' | 'round' | 'angular';
export type EyeColor = 'hazel' | 'dark_brown' | 'amber' | 'emerald' | 'sapphire' | 'charcoal' | 'violet';
export type EyeShape = 'almond' | 'round' | 'sharp' | 'hooded' | 'wide';
export type EyebrowStyle = 'arched' | 'strong' | 'refined' | 'soft' | 'straight';
export type NoseShape = 'refined' | 'straight' | 'aquiline' | 'broad' | 'button';
export type LipShape = 'natural' | 'full' | 'thin' | 'wide' | 'sculpted';
export type FacialHairStyle =
  | 'groomed_beard'
  | 'stubble'
  | 'mustache'
  | 'goatee'
  | 'full_beard'
  | 'clean_shaven';

export type OutfitStyle =
  | 'classic_suit'
  | 'navy_suit'
  | 'three_piece'
  | 'double_breasted_exec'
  | 'smart_blazer'
  | 'turtleneck_blazer'
  | 'shirt_trousers'
  | 'luxury_evening'
  | 'evening_gown'
  | 'minimalist'
  | 'casual_jacket'
  | 'streetwear_bomber'
  | 'varsity_jacket'
  | 'leather_biker'
  | 'indian_formal'
  | 'sherwani_wedding'
  | 'kurta_pajama'
  | 'saree_drape'
  | 'winter_coat'
  | 'trench_coat'
  | 'linen_resort'
  | 'polo_chinos'
  | 'athletic'
  | 'fantasy_regal';

export type ShoeStyle = 'oxford' | 'loafer' | 'chelsea_boot' | 'sneaker' | 'heeled_boot' | 'traditional_mojri';
export type GlassesStyle = 'none' | 'sunglasses' | 'gold_wire' | 'tortoise' | 'aviator';
export type WatchStyle = 'none' | 'gold_chronograph' | 'silver_classic' | 'leather_dress' | 'smart_sport';
export type BeltStyle = 'none' | 'black_gold' | 'brown_silver' | 'minimal';
export type BodyBuild = 'slim' | 'athletic' | 'average' | 'broad';
export type WalkStyle = 'gentleman' | 'natural' | 'athletic' | 'graceful';
export type StudioAnimationPreset = 'idle' | 'walk' | 'run' | 'wave' | 'laugh' | 'talk' | 'phone' | 'sit' | 'photo';
export type StudioLightingPreset = 'editorial' | 'runway' | 'golden' | 'noir';

export interface PlayerCustomization {
  characterId?: string;
  jacketColor: string;
  pantsColor: string;
  shirtColor?: string;
  tieColor?: string;
  hairColor: string;
  skinTone: string;
  hairStyle: HairStyle;
  accessory: AccessoryType;
  facePreset?: FacePreset;
  genderPresentation?: GenderPresentation;
  ageGroup?: AgeGroup;
  faceShape?: FaceShape;
  jawlineSharpness?: number; // -1..1
  cheekboneProminence?: number; // -1..1
  eyeColor?: EyeColor;
  eyeShape?: EyeShape;
  eyebrowStyle?: EyebrowStyle;
  noseShape?: NoseShape;
  lipShape?: LipShape;
  facialHair?: FacialHairStyle;
  outfitStyle?: OutfitStyle;
  shoeStyle?: ShoeStyle;
  shoeColor?: string;
  glassesStyle?: GlassesStyle;
  watchStyle?: WatchStyle;
  beltStyle?: BeltStyle;
  bodyBuild?: BodyBuild;
  heightScale?: number; // 0.90 .. 1.10
  shoulderWidth?: number; // 0.88 .. 1.14
  waistRatio?: number; // 0.88 .. 1.12
  walkStyle?: WalkStyle;
}

export interface SavedCharacterSlot {
  id: string;
  name: string;
  updatedAt: number;
  customization: PlayerCustomization;
}

export type VehicleType =
  | 'sedan'
  | 'luxury'
  | 'sports'
  | 'supercar'
  | 'suv'
  | 'hatchback'
  | 'motorcycle'
  | 'scooter'
  | 'bicycle'
  | 'rickshaw'
  | 'taxi'
  | 'bus'
  | 'truck'
  | 'delivery'
  | 'police'
  | 'ambulance'
  | 'fire_truck'
  | 'excavator'
  | 'tractor'
  | 'boat';

export interface VehicleSpec {
  id: string;
  name: string;
  type: VehicleType;
  category: 'car' | 'two_wheeler' | 'transit' | 'utility' | 'emergency' | 'water';
  maxSpeed: number;
  accel: number;
  handling: number;
  defaultColor: string;
  waterOnly?: boolean;
  description: string;
}

export type InventoryCategory = 'resource' | 'food' | 'seed' | 'fish' | 'tool' | 'collectible';

export interface ItemDefinition {
  id: string;
  name: string;
  category: InventoryCategory;
  healHearts?: number;
  description: string;
}

export interface BuildOption {
  id: string;
  name: string;
  category: 'building' | 'furniture' | 'consumable';
  description: string;
  placeableType?: 'wooden_house' | 'campfire' | 'storage_chest' | 'fence' | 'garden_lamp';
  outputItemId?: string;
  outputQty?: number;
}

export interface PlacedStructure {
  id: string;
  type: 'wooden_house' | 'campfire' | 'storage_chest' | 'fence' | 'garden_lamp';
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export interface PropertyDef {
  id: string;
  name: string;
  region: RegionId;
  style: 'apartment' | 'small_house' | 'villa' | 'beach_house' | 'mountain_cabin' | 'mansion';
  x: number;
  z: number;
  rotY: number;
  description: string;
  furnitureSlots: number;
}

export type HomeLightingMood = 'daylight' | 'warm' | 'sunset' | 'studio';
export type HomeGardenTheme = 'none' | 'flowers' | 'zen_palms' | 'lantern_patio';

export interface HomeCustomization {
  wallColor: string;
  floorColor: string;
  lightingMood: HomeLightingMood;
  gardenTheme: HomeGardenTheme;
}

export interface SavedHomeDesign {
  id: string;
  name: string;
  updatedAt: number;
  customization: HomeCustomization;
  decorations: string[];
}

export interface LandmarkDef {
  id: string;
  name: string;
  region: RegionId;
  category: 'viewpoint' | 'bridge' | 'tunnel' | 'playground' | 'sports' | 'park' | 'creative' | 'hidden';
  x: number;
  z: number;
  description: string;
}

export interface VenueDef {
  id: string;
  name: string;
  region: RegionId;
  type: 'cafe' | 'grocery' | 'dealership' | 'boutique' | 'workshop' | 'restaurant';
  x: number;
  z: number;
  rotY: number;
  description: string;
  serviceCategory: 'grocery' | 'food' | 'clothing' | 'vehicles' | 'furniture';
}

export type CreatureSpecies = 'gleefox' | 'mossling' | 'tidepup' | 'starwing';

export interface CreatureDef {
  species: CreatureSpecies;
  name: string;
  region: RegionId;
  personality: string;
  ability: string;
  abilityDescription: string;
  favoriteFood: string;
  color: string;
  accentColor: string;
  spawnX: number;
  spawnZ: number;
}

export interface BefriendedCreature {
  species: CreatureSpecies;
  nickname: string;
  friendship: number; // 0..100
}

export type AdventureCategory = 'story' | 'driving' | 'creature' | 'exploration' | 'combat' | 'activity' | 'creative';

export interface AdventureDef {
  id: string;
  title: string;
  category: AdventureCategory;
  giver: string;
  description: string;
  objectiveText: string;
  targetCount: number;
  markerX: number;
  markerZ: number;
  region: RegionId;
}

export interface AdventureProgress {
  status: 'available' | 'active' | 'completed';
  progress: number;
}

export interface ActiveActivity {
  id: string;
  type: 'delivery' | 'taxi' | 'bus' | 'race' | 'photo';
  title: string;
  targetX: number;
  targetZ: number;
  targetLabel: string;
  timeLeft: number;
  maxTime: number;
  checkpoints?: Array<{ x: number; z: number; label?: string }>;
  currentCheckpoint?: number;
}

export interface FarmPlotState {
  id: string;
  x: number;
  z: number;
  cropId: string | null;
  watered: boolean;
  growth: number; // 0..100
}

export interface MemoryDef {
  id: string;
  title: string;
  description: string;
}

export type GraphicsQualityPreset = 'low' | 'medium' | 'high' | 'ultra';
export type ShadowQuality = 'off' | 'low' | 'medium' | 'high';
export type TextureQuality = 'low' | 'medium' | 'high';
export type ViewDistanceLevel = 'short' | 'medium' | 'far' | 'ultra';
export type EffectsQuality = 'low' | 'medium' | 'high';
export type FrameRatePreference = 30 | 60 | 'unlimited';

export interface GraphicsSettings {
  preset: GraphicsQualityPreset;
  shadowQuality: ShadowQuality;
  textureQuality: TextureQuality;
  antiAliasing: boolean;
  renderResolution: number; // 0.65 .. 1.5
  viewDistance: ViewDistanceLevel;
  effectsQuality: EffectsQuality;
  frameRate: FrameRatePreference;
}

export interface AudioSettings {
  musicVolume: number; // 0..1 (ambient / on-foot)
  drivingMusicVolume: number; // 0..1 (dedicated driving music, default 0.4)
  drivingMusicMuted: boolean;
  ambienceVolume: number; // 0..1 (weather, coastal breeze & nature ambience)
  sfxVolume: number; // 0..1 (footsteps, engine, horn, interactions)
  muted: boolean;
  quality: 'high' | 'medium' | 'low';
  graphics: GraphicsSettings;
  showTouchControls: 'auto' | 'on' | 'off';
  cameraSensitivity: number;
}

export interface SaveData {
  version: number;
  savedAt: number;
  playerName: string;
  position: { x: number; y: number; z: number; rotY: number };
  hearts: number; // 0..10 (5 full hearts)
  maxHearts: number;
  customization: PlayerCustomization;
  savedCharacters: SavedCharacterSlot[];
  inventory: Record<string, number>;
  vehicleColors: Record<string, string>; // custom free paint per vehicle specId
  activeVehicleSpecId: string;
  propertyDecorations: Record<string, string[]>;
  homeCustomizations: Record<string, HomeCustomization>;
  savedHomeDesigns: SavedHomeDesign[];
  discoveredLandmarks: string[];
  creatures: BefriendedCreature[];
  activeCompanion: CreatureSpecies | null;
  npcFriendships: Record<string, number>; // 0..100
  adventures: Record<string, AdventureProgress>;
  trackedAdventureId: string | null;
  achievements: string[]; // Optional memories celebrating experiences
  visitedExhibits: string[]; // Tracks Jacky Gleeful Creative World exhibits explored
  placedStructures: PlacedStructure[];
  farmPlots: FarmPlotState[];
  openedChests: string[];
  discoveredRegions: RegionId[];
  stats: {
    treesChopped: number;
    slimesDefeated: number;
    fishCaught: number;
    cropsHarvested: number;
    activitiesCompleted: number;
    housesBuilt: number;
    photosTaken?: number;
    basketsScored?: number;
  };
  timeOfDay: number; // 0..24
  weather: WeatherType;
  settings: AudioSettings;
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  region: RegionId;
  x: number;
  z: number;
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  skinTone?: string;
  personality?: 'cheerful' | 'relaxed' | 'creative' | 'energetic' | 'thoughtful';
  hairStyle?: HairStyle;
  accessory?: AccessoryType;
  scale?: number;
  dialogue: string[];
  adventureId?: string;
  venueId?: string;
  offersActivity?: 'delivery' | 'taxi' | 'bus' | 'race' | 'photo';
  isCreativeHost?: boolean;
  strolls?: boolean;
  routeWaypoints?: Array<[number, number]>;
}

export type NpcSocialAction = 'wave' | 'handshake' | 'laugh' | 'walk_together' | 'group_photo';

export interface InteractPrompt {
  type:
    | 'npc'
    | 'vehicle'
    | 'passenger'
    | 'creative_exhibit'
    | 'photo_spot'
    | 'tree'
    | 'mineral'
    | 'chest'
    | 'creature'
    | 'property'
    | 'venue'
    | 'farm'
    | 'fishing'
    | 'heal'
    | 'bench'
    | 'playground'
    | 'basketball'
    | 'gate'
    | 'viewpoint'
    | 'interior_exit'
    | 'home_computer'
    | 'home_bed';
  id: string;
  label: string;
  keyHint: string;
  sublabel?: string;
}

export interface HudSnapshot {
  x: number;
  y: number;
  z: number;
  rotY: number;
  region: RegionId;
  regionName: string;
  inCreativeWorld: boolean;
  hearts: number;
  maxHearts: number;
  timeOfDay: number;
  weather: WeatherType;
  inVehicle: boolean;
  passengerMode: boolean;
  vehicleName: string | null;
  vehicleType: VehicleType | null;
  vehicleSpeedKmh: number;
  engineOn: boolean;
  vehicleLocked: boolean;
  vehicleHealth: number; // 0..100
  headlightsOn: boolean;
  cameraView: 'chase' | 'wide' | 'cockpit';
  drivingTrackName: string | null;
  dashCooldownRatio: number;
  prompt: InteractPrompt | null;
  activeActivity: ActiveActivity | null;
  trackedAdventure: {
    id: string;
    title: string;
    objectiveText: string;
    progress: number;
    targetCount: number;
    markerX: number;
    markerZ: number;
  } | null;
  bossState: {
    name: string;
    hp: number;
    maxHp: number;
  } | null;
  fishingState: {
    active: boolean;
    cursor: number;
    sweetStart: number;
    sweetEnd: number;
  } | null;
  isSwimming: boolean;
  isSitting: boolean;
  insideHomeId: string | null;
  insideHomeName: string | null;
  walkingWithNpcName: string | null;
  photoModeActive: boolean;
  minimapEntities: Array<{
    x: number;
    z: number;
    kind: 'vehicle' | 'npc' | 'enemy' | 'creature' | 'venue' | 'property' | 'adventure' | 'activity' | 'creative' | 'landmark';
  }>;
}

export interface ToastMessage {
  id: string;
  title: string;
  subtitle?: string;
  tone: 'info' | 'reward' | 'warning' | 'achievement' | 'creative';
}
