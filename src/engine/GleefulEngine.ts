import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ADVENTURES,
  BUILD_OPTIONS,
  CHEST_LOCATIONS,
  CREATIVE_WORLD_LANDMARK,
  CREATURES,
  DEFAULT_HOME_CUSTOMIZATION,
  ITEMS,
  MEMORIES,
  NPCS,
  OUTFIT_PRESETS,
  PROPERTIES,
  REGIONS,
  VEHICLES,
  VENUES,
  WORLD_LANDMARKS,
} from '../data/worldData';
import { audioEngine } from '../systems/audioSystem';
import {
  getAnisotropyForQuality,
  getShadowMapConfig,
  getViewDistanceConfig,
  mapPresetToLegacyQuality,
  sanitizeGraphicsSettings,
} from '../systems/graphicsConfig';
import { persistSaveData } from '../systems/saveSystem';
import { GENTLEMAN_OUTFITS } from '../data/characterPresets';
import {
  ActiveActivity,
  AudioSettings,
  CreativeExhibitTab,
  CreatureSpecies,
  GameMode,
  HomeCustomization,
  HudSnapshot,
  InteractPrompt,
  NpcDef,
  NpcSocialAction,
  PlacedStructure,
  PlayerCustomization,
  RegionId,
  SaveData,
  SavedCharacterSlot,
  SavedHomeDesign,
  ToastMessage,
  VehicleType,
  WeatherType,
} from '../types/game';
import {
  buildAtmosphericSkyAndClouds,
  buildJackyCreativeWorld,
  CreativeExhibitPoint,
  SkySystem,
} from './creativeWorld';
import {
  buildWalkableHomeInterior,
  HOME_INTERIOR_BOUNDS,
  HOME_INTERIOR_ORIGIN,
  WalkableHomeInterior,
} from './worldInteriors';
import {
  buildWorldSetpieces,
  rebuildHomeGardenVisuals,
  WorldSetpiecesResult,
} from './worldSetpieces';
import {
  applyCharacterCustomization,
  applyCharacterPoseAnimation,
  buildCampusUmbrellaSet,
  buildCharacterRig,
  buildCompositeBuilding,
  buildCreatureModel,
  buildParkBench,
  buildPlacedStructureModel,
  buildSlimeModel,
  buildTreasureChestModel,
  buildTreeModel,
  buildVehicleModel,
  CharacterRig,
  disposeCharacterRigTextures,
  FaceExpression,
  updateCharacterFaceAnimation,
  VehicleRig,
} from './models';
import {
  AnimatedWaterUniforms,
  attachFoliageWindShader,
  buildTerrainMesh,
  createAnimatedWaterMaterial,
  createBuildingFacadeTexture,
  createContactShadowTexture,
  createCrosswalkTexture,
  createPlazaTileTexture,
  createRoadTexture,
  getRegionAt,
  GLOBAL_FOLIAGE_WIND_UNIFORMS,
  groundHeightAt,
  isInWater,
  isOnPier,
  WATER_LEVEL,
  WORLD_PLAY_LIMIT,
} from './terrain';

// Reusable module-scope math objects (Zero-GC in animation loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

interface ColliderBox {
  x: number;
  z: number;
  hw: number;
  hd: number;
}

interface ResourceNode {
  id: string;
  kind: 'tree' | 'stone' | 'crystal';
  x: number;
  z: number;
  mesh: THREE.Group;
  hp: number;
  maxHp: number;
  respawnTimer: number;
  shakeTimer: number;
}

interface WorldVehicle {
  id: string;
  specId: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  speed: number;
  steerAngle: number;
  waterOnly: boolean;
  headlightsOn: boolean;
  engineOn: boolean;
  locked: boolean;
  health: number; // 0..100
  rig: VehicleRig;
}

interface TrafficVehicle {
  id: string;
  name: string;
  type: VehicleType;
  rig: VehicleRig;
  t: number; // 0..1 along city ring road loop
  speed: number;
  radius: number;
  clockwise: boolean;
  x: number;
  y: number;
  z: number;
  rotY: number;
  currentSpeedKmh: number;
}

interface SlimeEntity {
  id: string;
  variant: 'purple' | 'blue' | 'green' | 'shadow' | 'giant';
  homeX: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  mesh: THREE.Group;
  hopPhase: number;
  hitFlash: number;
  attackCooldown: number;
  respawnTimer: number;
}

interface WorldNpc {
  def: NpcDef;
  rig: CharacterRig;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  rotY: number;
  wanderPhase: number;
  state: 'walking' | 'sitting' | 'chatting' | 'reacting' | 'following';
  stateTimer: number;
  waypointIdx: number;
  benchId: string | null;
  emoteTimer: number;
  emoteKind: 'wave' | 'laugh' | 'talk' | null;
}

interface WorldCreature {
  species: CreatureSpecies;
  mesh: THREE.Group;
  x: number;
  z: number;
  rotY: number;
  phase: number;
}

interface WorldChest {
  id: string;
  x: number;
  z: number;
  itemId: string;
  itemQty: number;
  opened: boolean;
  mesh: THREE.Group;
}

interface FarmVisual {
  id: string;
  x: number;
  z: number;
  soilMesh: THREE.Mesh;
  cropGroup: THREE.Group;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onSaveChanged: (save: SaveData) => void;
  onToast: (toast: ToastMessage) => void;
  onOpenNpc: (npc: NpcDef) => void;
  onOpenVenue: (venueId: string) => void;
  onOpenProperty: (propertyId: string) => void;
  onOpenCreativeExhibit: (tab: CreativeExhibitTab) => void;
  onCreativeWorldWelcome: () => void;
  onModeChanged: (mode: GameMode) => void;
  onToggleSmartMenu: () => void;
  onTogglePause?: () => void;
  onTogglePhotoMode?: () => void;
  onReady?: () => void;
  onWebGLContextLost?: () => void;
  onWebGLContextRestored?: () => void;
}

export class GleefulEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private save: SaveData;

  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Lighting & Atmosphere
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private fillLight!: THREE.DirectionalLight;
  private skySystem!: SkySystem;
  private nightWindowMaterials: THREE.MeshStandardMaterial[] = [];
  private streetLightMaterials: THREE.MeshStandardMaterial[] = [];
  private streetLampPositions: Array<[number, number, number]> = [];
  private streetLampHaloMat!: THREE.MeshBasicMaterial;
  private pooledStreetLights: THREE.PointLight[] = [];
  private vehicleHeadlightSpot!: THREE.SpotLight;
  private vehicleHeadlightTarget!: THREE.Object3D;
  private roadMaterials: THREE.MeshStandardMaterial[] = [];
  private plazaMaterials: THREE.MeshStandardMaterial[] = [];
  private managedTextures: THREE.Texture[] = [];
  private creativeGlowMaterials: THREE.MeshStandardMaterial[] = [];
  private creativeSpinners: THREE.Object3D[] = [];
  private creativeExhibits: CreativeExhibitPoint[] = [];
  private waterMesh!: THREE.Mesh;
  private waterUniforms!: AnimatedWaterUniforms;
  private weatherPoints!: THREE.Points;
  private weatherVel!: Float32Array;
  private weatherTotalCount = 460;
  private ambientMotes!: THREE.Points;
  private ambientMotePhase!: Float32Array;
  private ambientMoteCount = 110;
  private soaringBirds: Array<{
    group: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    cx: number;
    cz: number;
    radius: number;
    alt: number;
    speed: number;
    phase: number;
  }> = [];
  private smokePool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    vx: number;
    vy: number;
    vz: number;
    life: number;
    maxLife: number;
    baseScale: number;
  }> = [];
  private smokeCursor = 0;
  private smokeSpawnAccum = 0;
  private currentShadowFrustum = 68;
  private currentShadowMapSize = 2048;
  private currentDetailCullDist = 210;
  private currentNpcCullDist = 220;
  private currentFogScale = 1.0;
  private roadWetness = 0;
  private lastRenderTimeMs = 0;
  private lightningTimer = 12;
  private lightningFlash = 0;

  // Textures
  private shadowTex!: THREE.CanvasTexture;

  // World objects
  private colliders: ColliderBox[] = [];
  private resources: ResourceNode[] = [];
  private vehicles: WorldVehicle[] = [];
  private traffic: TrafficVehicle[] = [];
  private slimes: SlimeEntity[] = [];
  private npcs: WorldNpc[] = [];
  private creatures: WorldCreature[] = [];
  private chests: WorldChest[] = [];
  private farmVisuals: FarmVisual[] = [];
  private placedMeshes = new Map<string, THREE.Group>();
  private particles: SparkParticle[] = [];
  private beaconMesh!: THREE.Mesh;
  private activityBeaconMesh!: THREE.Mesh;
  private setpieces!: WorldSetpiecesResult;
  private homeInterior!: WalkableHomeInterior;

  // Interactive world, Home Interior, Companion & Photo Mode state
  private insideHomeId: string | null = null;
  private savedOutdoorPos = { x: 0, y: 0, z: 14, rotY: Math.PI };
  private sittingBenchId: string | null = null;
  private playgroundSpinBoost = 0;
  private walkingWithNpcId: string | null = null;
  private photoModeActive = false;
  private photoModeYaw = 0;
  private photoModePitch = 0.22;
  private photoModeDist = 4.6;
  private photoModePose: 'idle' | 'wave' | 'laugh' | 'photo' = 'photo';

  // Player & Vehicle state
  private playerRig!: CharacterRig;
  private playerX = 0;
  private playerY = 0;
  private playerZ = 14;
  private playerVy = 0;
  private playerRotY = Math.PI;
  private grounded = true;
  private walkAnimTime = 0;
  private lastFootstepCycle = 0;
  private envAmbienceAccum = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private invulnTimer = 0;
  private activeVehicle: WorldVehicle | null = null;
  private passengerTraffic: TrafficVehicle | null = null;
  private companionMesh: THREE.Group | null = null;
  private companionX = 2;
  private companionZ = 14;
  private companionAbilityTimer = 18;
  private wasInCreativeWorld = false;
  private playerExpression: FaceExpression = 'neutral';
  private smileTimer = 0;
  private waveTimer = 0;
  private activeEmote: 'wave' | 'laugh' | 'talk' | 'phone' | 'sit' | 'photo' | null = null;
  private emoteTimer = 0;
  private turnBankSmooth = 0;
  private vehicleTransitionTimer = 0;
  private vehicleTransitionFrom = new THREE.Vector3();
  private activeDriveSteer = 0;
  private playerHeadTargetYaw = 0;
  private playerHeadTargetPitch = 0;
  private playerMoveVelX = 0;
  private playerMoveVelZ = 0;
  private vehSuspPitch = 0;
  private vehSuspRoll = 0;
  private vehPrevSpeed = 0;

  // Camera & Modes
  private mode: GameMode = 'title';
  private previewRegionId: RegionId = 'gleeful_city';
  private titleOrbitAngle = 0.55;
  private camYaw = 0;
  private camPitch = 0.34;
  private camDistance = 9.5;
  private cameraView: 'chase' | 'wide' | 'cockpit' = 'chase';
  private photoFramingActive = false;
  private transitionProgress = 0;
  private transitionStartPos = new THREE.Vector3();
  private transitionStartLook = new THREE.Vector3();
  private currentLookAt = new THREE.Vector3(0, 2, 0);

  // Input state
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchDriveSteer = 0;
  private touchDriveThrottle = 0;
  private touchHandbrake = false;
  private isDraggingCamera = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Activities & timers
  private activeActivity: ActiveActivity | null = null;
  private fishingActive = false;
  private fishingCursor = 0.5;
  private fishingDir = 1;
  private fishingSweetStart = 0.38;
  private fishingSweetEnd = 0.62;
  private currentPrompt: InteractPrompt | null = null;
  private hudEmitAccum = 0;
  private autoSaveAccum = 0;
  private weatherAccum = 0;
  private elapsedTotal = 0;

  constructor(container: HTMLElement, initialSave: SaveData, callbacks: EngineCallbacks) {
    this.container = container;
    this.save = structuredClone(initialSave);
    this.callbacks = callbacks;
    this.isSoftwareGl = this.detectSoftwareWebGL();

    this.initRendererAndScene();
    this.buildWorld();
    this.syncFromSaveData(this.save);
    this.bindInputs();
    audioEngine.updateSettings(this.save.settings);
    this.startLoop();
    this.callbacks.onReady?.();
  }

  private detectSoftwareWebGL(): boolean {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initRendererAndScene() {
    this.save.settings.graphics = sanitizeGraphicsSettings(this.save.settings.graphics, this.save.settings.quality);
    const gfx = this.save.settings.graphics;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && gfx.antiAliasing,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // Enables crisp real PNG screenshots at the Photo Spot
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#86d0f5');
    this.scene.fog = new THREE.FogExp2('#b6e2f8', 0.003);

    // Mandatory RoomEnvironment for clean PBR reflections on vehicles, glass, wet roads & purple accents
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      58,
      (this.container.clientWidth || window.innerWidth) / (this.container.clientHeight || window.innerHeight),
      0.22,
      520
    );
    this.camera.position.set(28, 16, 36);
    this.camera.lookAt(0, 3, 0);

    // Sunlit 3-point outdoor daylight rig
    this.hemiLight = new THREE.HemisphereLight('#d6eeff', '#6b8e4e', 0.88);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff5de', 1.75);
    this.sunLight.position.set(48, 76, 38);
    this.sunLight.shadow.mapSize.set(2048, 2048);
    const d = 68;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 230;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.028;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight('#bae6fd', 0.44);
    this.fillLight.position.set(-42, 30, -34);
    this.scene.add(this.fillLight);

    // 2 pooled warm night streetlights (repositioned dynamically to the 2 nearest lamps for rich night ambience)
    for (let i = 0; i < 2; i++) {
      const pl = new THREE.PointLight('#ffcf70', 0, 26, 1.8);
      pl.position.set(0, 4.9, 0);
      this.scene.add(pl);
      this.pooledStreetLights.push(pl);
    }

    // 1 pooled vehicle headlight SpotLight (no shadow map overhead, illuminates road ahead at dusk/night)
    this.vehicleHeadlightSpot = new THREE.SpotLight('#fff5cf', 0, 44, Math.PI / 4.2, 0.52, 1.35);
    this.vehicleHeadlightTarget = new THREE.Object3D();
    this.vehicleHeadlightSpot.target = this.vehicleHeadlightTarget;
    this.scene.add(this.vehicleHeadlightSpot);
    this.scene.add(this.vehicleHeadlightTarget);

    this.shadowTex = createContactShadowTexture();
  }

  private buildWorld() {
    const gfx = sanitizeGraphicsSettings(this.save.settings.graphics, this.save.settings.quality);
    const maxAniso = getAnisotropyForQuality(gfx.textureQuality, this.renderer.capabilities.getMaxAnisotropy());

    // 0. Atmospheric Gradient Sky Dome (Sun, Rays, Stars, Moon) & 28 Layered Clouds
    this.skySystem = buildAtmosphericSkyAndClouds(this.scene);

    // 1. Continuous terrain covering all 6 regions + Jacky Gleeful Creative World plateau
    const terrain = buildTerrainMesh(maxAniso);
    const terrainMat = terrain.material as THREE.MeshStandardMaterial;
    if (terrainMat.map) this.managedTextures.push(terrainMat.map);
    this.scene.add(terrain);

    // 2. Animated Reflective Coastal Ocean Surface (GPU waves + Fresnel + Sun Specular + Shore Foam)
    const waterGeo = new THREE.PlaneGeometry(560, 210, 56, 32);
    waterGeo.rotateX(-Math.PI / 2);
    const animatedWater = createAnimatedWaterMaterial();
    this.waterUniforms = animatedWater.uniforms;
    this.waterMesh = new THREE.Mesh(waterGeo, animatedWater.material);
    this.waterMesh.position.set(0, WATER_LEVEL, 195);
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    // 3. Paved Road Network, Crosswalks, Sunlit Travertine Plaza & Glowing Streetlights
    this.buildRoadNetwork(maxAniso);

    // 4. Gleeful City Plaza Fountain, Campus Patio Umbrellas, Benches & Regional Landmarks
    this.buildCityPlazaAndLandmarks();

    // 5. Buildings: Free Venues, Free Homes & City Skyline (with swooping campus canopies)
    this.buildAllStructures(maxAniso);

    // 6. SPECIAL LANDMARK: JACKY GLEEFUL CREATIVE WORLD (x = 74, z = 64)
    const creative = buildJackyCreativeWorld(maxAniso);
    this.scene.add(creative.group);
    this.colliders.push(...creative.colliders);
    this.creativeExhibits = creative.exhibits;
    this.creativeSpinners = creative.animatedSpinners;
    this.creativeGlowMaterials = creative.glowMaterials;

    // 6b. Living World Setpieces (Park Playground, Basketball Court, Bridges, Alpine Tunnel, Viewpoints, Cabanas, Benches, Gates, Gardens)
    this.setpieces = buildWorldSetpieces();
    this.scene.add(this.setpieces.group);
    this.colliders.push(...this.setpieces.colliders);
    this.streetLightMaterials.push(...this.setpieces.nightGlowMaterials);
    for (const prop of PROPERTIES) {
      const container = this.setpieces.homeGardenGroups.get(prop.id);
      const custom = this.save.homeCustomizations?.[prop.id] || DEFAULT_HOME_CUSTOMIZATION;
      if (container) rebuildHomeGardenVisuals(container, custom.gardenTheme);
    }

    // 6c. Walkable 3D Home Interior Staging Room (elevated smoothly at y = 120, visible only when indoors)
    this.homeInterior = buildWalkableHomeInterior();
    this.scene.add(this.homeInterior.group);

    // 7. Trees (with GPU breeze sway), Crystals, Stone Veins & Instanced Wildflowers
    this.buildResourcesAndFoliage();

    // 8. Farm Plots in Green Valley
    this.buildFarmPlots();

    // 9. Discovery Chests
    this.buildChests();

    // 10. Living NPCs (including Host Jacky Gleeful & Creative World visitors)
    this.buildNpcs();

    // 11. Wild Creatures
    this.buildCreatures();

    // 12. Slimes & Giant Slime Boss
    this.buildSlimes();

    // 13. Player Character (uses sculpted likeness face preset)
    this.playerRig = buildCharacterRig(this.save.customization, this.shadowTex, { isPlayerLikeness: true });
    this.scene.add(this.playerRig.group);

    // 14. Autonomous Multi-Class City Traffic & Rideable Transit (Bus, Taxi, Rickshaw, etc.)
    this.buildTraffic();

    // 15. Optional Adventure & Activity Waypoint Beacons
    const beaconGeo = new THREE.CylinderGeometry(0.42, 0.42, 34, 12, 1, true);
    this.beaconMesh = new THREE.Mesh(
      beaconGeo,
      new THREE.MeshBasicMaterial({
        color: '#c084fc',
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.beaconMesh.visible = false;
    this.scene.add(this.beaconMesh);

    this.activityBeaconMesh = new THREE.Mesh(
      beaconGeo,
      new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.activityBeaconMesh.visible = false;
    this.scene.add(this.activityBeaconMesh);

    // 16. Weather Particle Field, Ambient Motes, Soaring Birds & Pooled Dust/Smoke VFX
    this.buildWeatherSystem();
    this.buildAmbientWorldLife();
    this.applyGraphicsSettings();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private buildRoadNetwork(maxAniso: number) {
    const roadTex = createRoadTexture(maxAniso);
    this.managedTextures.push(roadTex);
    const makeRoad = (x: number, z: number, w: number, l: number, rotY = 0, yOffset = 0.04) => {
      const tex = roadTex.clone();
      tex.needsUpdate = true;
      tex.repeat.set(1, Math.max(1, l / 12));
      this.managedTextures.push(tex);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.8,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      this.roadMaterials.push(mat);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = rotY;
      mesh.position.set(x, yOffset, z);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    };

    // Main North-South Boulevard (City to Coastal Town)
    makeRoad(0, 26, 9, 182, 0, 0.04);
    // Main East-West Avenue (Green Valley through City to Enchanted Forest)
    makeRoad(0, 0, 9, 250, Math.PI / 2, 0.045);
    // City Ring Roads
    makeRoad(48, 0, 8, 108, 0, 0.04);
    makeRoad(-48, 0, 8, 102, 0, 0.04);
    makeRoad(0, 48, 8, 104, Math.PI / 2, 0.042);
    makeRoad(0, -48, 8, 104, Math.PI / 2, 0.042);

    // Crisp zebra crosswalks at key city intersections & plaza entries
    const cwTex = createCrosswalkTexture(maxAniso);
    this.managedTextures.push(cwTex);
    const cwMat = new THREE.MeshStandardMaterial({
      map: cwTex,
      transparent: true,
      roughness: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const crosswalks: Array<[number, number, number]> = [
      [0, 18.5, 0],
      [0, -18.5, 0],
      [18.5, 0, Math.PI / 2],
      [-18.5, 0, Math.PI / 2],
      [0, 42.5, 0],
      [0, -42.5, 0],
      [42.5, 0, Math.PI / 2],
      [-42.5, 0, Math.PI / 2],
    ];
    for (const [cx, cz, rot] of crosswalks) {
      const cw = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.8), cwMat);
      cw.rotation.x = -Math.PI / 2;
      cw.rotation.z = rot;
      cw.position.set(cx, 0.056, cz);
      this.scene.add(cw);
    }

    // Sunlit California Travertine Central Plaza Paving
    const plazaTex = createPlazaTileTexture(maxAniso);
    this.managedTextures.push(plazaTex);
    const plazaMat = new THREE.MeshStandardMaterial({
      map: plazaTex,
      roughness: 0.7,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.plazaMaterials.push(plazaMat);
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 17, 0.14, 32), plazaMat);
    plaza.position.set(0, 0.05, 0);
    plaza.receiveShadow = true;
    this.scene.add(plaza);

    // Streetlights along main avenues with warm night glow halos
    const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.68, roughness: 0.32 });
    this.streetLampHaloMat = new THREE.MeshBasicMaterial({
      color: '#fde68a',
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const haloGeo = new THREE.SphereGeometry(0.85, 10, 10);
    const lampCoords: Array<[number, number]> = [
      [-12, 12], [12, 12], [-12, -12], [12, -12],
      [-32, 8], [32, 8], [-32, -8], [32, -8],
      [-8, 32], [8, 32], [-8, -32], [8, -32],
      [-8, 82], [8, 82], [-8, 108], [8, 108],
      [-43, 24], [43, 24], [-43, -24], [43, -24],
    ];
    for (const [lx, lz] of lampCoords) {
      const ly = groundHeightAt(lx, lz);
      const grp = new THREE.Group();
      grp.position.set(lx, ly, lz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 5.2, 8), poleMat);
      pole.position.y = 2.6;
      pole.castShadow = true;
      grp.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.12), poleMat);
      arm.position.set(lx > 0 ? -0.45 : 0.45, 5.1, 0);
      grp.add(arm);

      const bulbMat = new THREE.MeshStandardMaterial({
        color: '#fef9c3',
        emissive: '#fde047',
        emissiveIntensity: 0.2,
        roughness: 0.2,
      });
      this.streetLightMaterials.push(bulbMat);
      const bx = lx > 0 ? -0.9 : 0.9;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), bulbMat);
      bulb.position.set(bx, 4.95, 0);
      grp.add(bulb);

      const halo = new THREE.Mesh(haloGeo, this.streetLampHaloMat);
      halo.position.set(bx, 4.92, 0);
      grp.add(halo);

      this.streetLampPositions.push([lx + bx, ly + 4.8, lz]);
      this.scene.add(grp);
    }
  }

  private buildCityPlazaAndLandmarks() {
    // Central Gleeful Fountain
    const fountain = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#f1ece1', roughness: 0.55 });
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: '#38bdf8',
      roughness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 0.85, 18), stoneMat);
    basin.position.y = 0.42;
    basin.castShadow = true;
    basin.receiveShadow = true;
    fountain.add(basin);

    const pool = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 0.16, 18), waterMat);
    pool.position.y = 0.78;
    fountain.add(pool);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.78, 2.8, 12), stoneMat);
    spire.position.y = 1.8;
    spire.castShadow = true;
    fountain.add(spire);

    const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.45, 0.55, 14), stoneMat);
    topBowl.position.y = 3.1;
    fountain.add(topBowl);

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        metalness: 0.85,
        roughness: 0.18,
        emissive: '#f59e0b',
        emissiveIntensity: 0.45,
      })
    );
    gem.position.y = 4.15;
    fountain.add(gem);
    this.creativeSpinners.push(gem);
    this.scene.add(fountain);
    this.colliders.push({ x: 0, z: 0, hw: 4.1, hd: 4.1 });

    // Pelican Campus-style colorful patio umbrellas & park benches around Plaza, Sunny Cafe & Coastal Town
    const umbrellaSpots: Array<[number, number, string]> = [
      [-14, 18, '#ea4335'],
      [-21, 15, '#fbbc04'],
      [-12, -13, '#4285f4'],
      [13, -12, '#34a853'],
      [-26, 108, '#38bdf8'],
      [-19, 108, '#f97316'],
    ];
    for (const [ux, uz, col] of umbrellaSpots) {
      const set = buildCampusUmbrellaSet(col);
      set.position.set(ux, groundHeightAt(ux, uz), uz);
      this.scene.add(set);
    }

    const benchSpots: Array<[number, number, number]> = [
      [-10, 6, Math.PI / 2],
      [10, -6, -Math.PI / 2],
      [6, 12, Math.PI],
      [-6, -12, 0],
      [14, 114, Math.PI],
      [-14, 114, Math.PI],
    ];
    for (const [bx, bz, ry] of benchSpots) {
      const b = buildParkBench();
      b.position.set(bx, groundHeightAt(bx, bz), bz);
      b.rotation.y = ry;
      this.scene.add(b);
    }

    // Wooden Coastal Town Pier
    const woodMat = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.8 });
    const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.45, 42), woodMat);
    pierDeck.position.set(0, 0.45, 136);
    pierDeck.receiveShadow = true;
    pierDeck.castShadow = true;
    this.scene.add(pierDeck);

    for (let pz = 118; pz <= 154; pz += 6) {
      for (const px of [-4.6, 4.6]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.6, 8), woodMat);
        post.position.set(px, -0.5, pz);
        this.scene.add(post);
      }
    }

    // Coastal Lighthouse Landmark
    const lh = new THREE.Group();
    const lhy = groundHeightAt(-48, 128);
    lh.position.set(-48, lhy, 128);
    const lhBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 3.1, 14, 16),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 })
    );
    lhBase.position.y = 7;
    lhBase.castShadow = true;
    lh.add(lhBase);
    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(2.62, 2.84, 3.6, 16),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.48 })
    );
    stripe.position.y = 7;
    lh.add(stripe);
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 2.2, 12),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#facc15', emissiveIntensity: 1.2 })
    );
    lantern.position.y = 15.1;
    lh.add(lantern);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(2.1, 2.2, 12),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45 })
    );
    cap.position.y = 17.3;
    lh.add(cap);
    this.scene.add(lh);
    this.colliders.push({ x: -48, z: 128, hw: 3.3, hd: 3.3 });

    // Mountain Region Waterfall
    const wfMat = new THREE.MeshPhysicalMaterial({
      color: '#7dd3fc',
      emissive: '#0284c7',
      emissiveIntensity: 0.25,
      roughness: 0.12,
      transparent: true,
      opacity: 0.82,
    });
    const wf = new THREE.Mesh(new THREE.BoxGeometry(5.5, 14, 1.2), wfMat);
    wf.position.set(-34, groundHeightAt(-34, -148) - 1.5, -148);
    wf.rotation.x = 0.2;
    this.scene.add(wf);

    // Shadow Forest Ancient Stone Ruins
    const ruinMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.92 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rx = 132 + Math.cos(a) * 16;
      const rz = -134 + Math.sin(a) * 16;
      const ry = groundHeightAt(rx, rz);
      const colH = 4 + (i % 3) * 2.2;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.8, colH, 1.8), ruinMat);
      pillar.position.set(rx, ry + colH / 2, rz);
      pillar.castShadow = true;
      this.scene.add(pillar);
      this.colliders.push({ x: rx, z: rz, hw: 1.1, hd: 1.1 });
    }
  }

  private buildAllStructures(maxAniso: number) {
    const facadeCache = new Map<string, { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture }>();
    const getFacade = (base: string, win: string) => {
      const key = `${base}_${win}`;
      if (!facadeCache.has(key)) {
        const created = createBuildingFacadeTexture(base, win, maxAniso);
        this.managedTextures.push(created.map);
        facadeCache.set(key, created);
      }
      return facadeCache.get(key)!;
    };

    // Free Community Venues with sunlit Pelican-style swooping canopies
    const venueColors: Record<string, { base: string; accent: string; w: number; h: number; d: number; swoop?: boolean }> = {
      biz_sunny_cafe: { base: '#fef9eb', accent: '#fbbc04', w: 11, h: 7.5, d: 9, swoop: true },
      biz_gleeful_motors: { base: '#f1f5f9', accent: '#ea4335', w: 15, h: 8, d: 11, swoop: true },
      biz_style_boutique: { base: '#fdf2f8', accent: '#db2777', w: 10, h: 8.5, d: 9, swoop: true },
      biz_grocery: { base: '#f0fdf4', accent: '#34a853', w: 11, h: 7.5, d: 10, swoop: true },
      biz_home_decor: { base: '#eef2ff', accent: '#4285f4', w: 12, h: 9, d: 9, swoop: true },
      biz_harbor_grill: { base: '#f0f9ff', accent: '#0284c7', w: 11, h: 6.5, d: 9, swoop: true },
    };

    for (const venue of VENUES) {
      const spec = venueColors[venue.id] || { base: '#f1f5f9', accent: '#4285f4', w: 10, h: 8, d: 9 };
      const fac = getFacade(spec.base, '#38bdf8');
      const b = buildCompositeBuilding({
        width: spec.w,
        height: spec.h,
        depth: spec.d,
        color: spec.base,
        accentColor: spec.accent,
        facadeMap: fac.map,
        emissiveMap: fac.emissiveMap,
        awning: true,
        swoopCanopy: spec.swoop,
        nightMaterials: this.nightWindowMaterials,
      });
      b.position.set(venue.x, groundHeightAt(venue.x, venue.z), venue.z);
      b.rotation.y = venue.rotY;
      this.scene.add(b);
      this.colliders.push({ x: venue.x, z: venue.z, hw: spec.w / 2 + 0.5, hd: spec.d / 2 + 0.5 });
    }

    // Free Homes & Villas
    for (const prop of PROPERTIES) {
      const isMansion = prop.style === 'mansion';
      const isLoft = prop.style === 'apartment';
      const isCabin = prop.style === 'mountain_cabin';
      const isBeach = prop.style === 'beach_house';
      const baseHex = isCabin ? '#9a5b32' : isBeach ? '#f8fafc' : isMansion ? '#f8fafc' : '#f1f5f9';
      const accentHex = isCabin ? '#7c2d12' : isBeach ? '#06b6d4' : isMansion ? '#fbbc04' : '#4285f4';
      const w = isMansion ? 15 : isLoft ? 11 : 9.5;
      const h = isLoft ? 16 : isMansion ? 10 : 6.2;
      const d = isMansion ? 12 : 9;
      const fac = getFacade(baseHex, '#60a5fa');
      const b = buildCompositeBuilding({
        width: w,
        height: h,
        depth: d,
        color: baseHex,
        accentColor: accentHex,
        facadeMap: fac.map,
        emissiveMap: fac.emissiveMap,
        pitchedRoof: !isLoft,
        awning: isBeach,
        swoopCanopy: isMansion,
        nightMaterials: this.nightWindowMaterials,
      });
      b.position.set(prop.x, groundHeightAt(prop.x, prop.z), prop.z);
      b.rotation.y = prop.rotY;
      this.scene.add(b);
      this.colliders.push({ x: prop.x, z: prop.z, hw: w / 2 + 0.5, hd: d / 2 + 0.5 });
    }

    // Gleeful City Skyline Towers, Hospital & Community Station
    const cityBlocks: Array<{ x: number; z: number; w: number; h: number; d: number; base: string; accent: string; swoop?: boolean }> = [
      { x: -34, z: 36, w: 12, h: 19, d: 12, base: '#f8fafc', accent: '#0ea5e9', swoop: true },
      { x: 34, z: -38, w: 12, h: 14, d: 10, base: '#eff6ff', accent: '#1d4ed8', swoop: true },
      { x: -58, z: -26, w: 11, h: 23, d: 11, base: '#f1f5f9', accent: '#334155' },
      { x: -58, z: 26, w: 12, h: 18, d: 11, base: '#f8fafc', accent: '#0f766e', swoop: true },
      { x: 58, z: -22, w: 11, h: 25, d: 11, base: '#e2e8f0', accent: '#4285f4' },
      { x: 58, z: 24, w: 12, h: 20, d: 11, base: '#f1f5f9', accent: '#7c3aed', swoop: true },
      { x: -24, z: -58, w: 13, h: 21, d: 10, base: '#f8fafc', accent: '#0284c7' },
      { x: 24, z: 58, w: 12, h: 15, d: 10, base: '#fefce8', accent: '#d97706', swoop: true },
      { x: -24, z: 58, w: 11, h: 15, d: 10, base: '#f0f9ff', accent: '#0ea5e9', swoop: true },
    ];

    for (const c of cityBlocks) {
      const fac = getFacade(c.base, '#38bdf8');
      const b = buildCompositeBuilding({
        width: c.w,
        height: c.h,
        depth: c.d,
        color: c.base,
        accentColor: c.accent,
        facadeMap: fac.map,
        emissiveMap: fac.emissiveMap,
        swoopCanopy: c.swoop,
        nightMaterials: this.nightWindowMaterials,
      });
      b.position.set(c.x, groundHeightAt(c.x, c.z), c.z);
      this.scene.add(b);
      this.colliders.push({ x: c.x, z: c.z, hw: c.w / 2 + 0.5, hd: c.d / 2 + 0.5 });
    }
  }

  private buildResourcesAndFoliage() {
    let idx = 0;
    const addTree = (x: number, z: number, variant: 'oak' | 'pine' | 'palm' | 'enchanted' | 'shadow') => {
      const y = groundHeightAt(x, z);
      if (y < WATER_LEVEL + 0.2) return;
      // Keep clear of Jacky Gleeful Creative World plaza
      if (Math.hypot(x - CREATIVE_WORLD_LANDMARK.x, z - CREATIVE_WORLD_LANDMARK.z) < 28) return;
      const mesh = buildTreeModel(variant);
      const scale = 0.88 + ((idx * 37) % 100) / 360;
      mesh.scale.setScalar(scale);
      mesh.rotation.y = (idx * 1.7) % (Math.PI * 2);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.resources.push({
        id: `tree_${idx++}`,
        kind: 'tree',
        x,
        z,
        mesh,
        hp: 3,
        maxHp: 3,
        respawnTimer: 0,
        shakeTimer: 0,
      });
    };

    const valleyTrees: Array<[number, number, 'oak' | 'pine']> = [
      [-86, -16, 'oak'], [-96, -12, 'oak'], [-88, 16, 'oak'], [-100, 28, 'pine'],
      [-115, -14, 'oak'], [-126, -24, 'pine'], [-140, -10, 'oak'], [-148, 8, 'oak'],
      [-142, 26, 'pine'], [-156, -22, 'pine'], [-132, 42, 'oak'], [-108, 44, 'oak'],
      [-160, 20, 'oak'], [-82, -38, 'pine'], [-98, -48, 'pine'], [-124, -46, 'oak'],
    ];
    for (const [x, z, v] of valleyTrees) addTree(x, z, v);

    const cityTrees: Array<[number, number]> = [
      [-18, -22], [-26, -22], [18, -18], [18, 18], [-18, 36], [22, 36],
    ];
    for (const [x, z] of cityTrees) addTree(x, z, 'oak');

    const palms: Array<[number, number]> = [
      [-22, 114], [-34, 120], [20, 114], [32, 120], [52, 126], [-58, 116], [14, 122], [-14, 122],
    ];
    for (const [x, z] of palms) addTree(x, z, 'palm');

    const enchTrees: Array<[number, number]> = [
      [88, -18], [98, -6], [92, 20], [108, 28], [118, -16], [128, -28],
      [142, -24], [148, 14], [134, 34], [160, -8], [162, 24], [116, 42],
    ];
    for (const [x, z] of enchTrees) addTree(x, z, 'enchanted');

    const shadowTrees: Array<[number, number]> = [
      [92, -96], [106, -112], [116, -98], [148, -104], [160, -124],
      [154, -158], [112, -156], [98, -138], [136, -168],
    ];
    for (const [x, z] of shadowTrees) addTree(x, z, 'shadow');

    const mtPines: Array<[number, number]> = [
      [-26, -94], [-42, -102], [-66, -104], [-72, -132], [8, -98], [24, -116], [-10, -154],
    ];
    for (const [x, z] of mtPines) addTree(x, z, 'pine');

    // Harvestable Crystal Spires
    const crystalCoords: Array<[number, number]> = [
      [112, -4], [130, 8], [144, 24], [150, -34], [120, -118], [146, -138],
    ];
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: '#c084fc',
      emissive: '#9333ea',
      emissiveIntensity: 0.65,
      roughness: 0.12,
      metalness: 0.25,
      clearcoat: 1.0,
    });
    crystalCoords.forEach(([cx, cz], i) => {
      const grp = new THREE.Group();
      for (let s = 0; s < 3; s++) {
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.45 + s * 0.14, 0), crystalMat);
        shard.scale.set(0.65, 1.85, 0.65);
        shard.position.set((s - 1) * 0.35, 0.75 + s * 0.15, (s % 2) * 0.25);
        shard.rotation.z = (s - 1) * 0.24;
        grp.add(shard);
      }
      grp.position.set(cx, groundHeightAt(cx, cz), cz);
      this.scene.add(grp);
      this.resources.push({
        id: `crystal_${i}`,
        kind: 'crystal',
        x: cx,
        z: cz,
        mesh: grp,
        hp: 2,
        maxHp: 2,
        respawnTimer: 0,
        shakeTimer: 0,
      });
    });

    // Minable Alpine Stone Veins
    const stoneCoords: Array<[number, number]> = [
      [-18, -124], [-28, -134], [-44, -138], [-12, -142], [-84, -54], [-146, -34],
    ];
    const rockMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.88, metalness: 0.12 });
    const oreMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', metalness: 0.75, roughness: 0.2 });
    stoneCoords.forEach(([sx, sz], i) => {
      const grp = new THREE.Group();
      const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), rockMat);
      main.position.y = 0.65;
      main.castShadow = true;
      grp.add(main);
      const vein = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), oreMat);
      vein.position.set(0.45, 0.85, 0.45);
      grp.add(vein);
      grp.position.set(sx, groundHeightAt(sx, sz), sz);
      this.scene.add(grp);
      this.resources.push({
        id: `stone_${i}`,
        kind: 'stone',
        x: sx,
        z: sz,
        mesh: grp,
        hp: 3,
        maxHp: 3,
        respawnTimer: 0,
        shakeTimer: 0,
      });
    });

    // Instanced Sunlit Meadow Wildflowers & Grass Tufts with GPU breeze sway
    const tuftCount = 320;
    const tuftGeo = new THREE.ConeGeometry(0.24, 0.58, 5);
    tuftGeo.translate(0, 0.26, 0);
    const tuftMat = attachFoliageWindShader(
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }),
      1.35,
      0.04
    );
    const tuftInst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    const flowerPalette = ['#52b788', '#74c69d', '#40916c', '#facc15', '#fb7185', '#c084fc', '#38bdf8'];

    let placedTufts = 0;
    for (let i = 0; i < tuftCount * 2 && placedTufts < tuftCount; i++) {
      const rx = ((i * 73) % 300) - 160;
      const rz = ((i * 117) % 240) - 110;
      if (Math.abs(rx) < 44 && Math.abs(rz) < 44 && (Math.abs(rx) < 9 || Math.abs(rz) < 9)) continue;
      if (Math.hypot(rx - CREATIVE_WORLD_LANDMARK.x, rz - CREATIVE_WORLD_LANDMARK.z) < 25) continue;
      const ry = groundHeightAt(rx, rz);
      if (ry < WATER_LEVEL + 0.35) continue;

      dummy.position.set(rx, ry, rz);
      const isFlower = placedTufts % 4 === 0;
      const sc = isFlower ? 0.65 : 0.85 + (placedTufts % 5) * 0.14;
      dummy.scale.set(sc, sc, sc);
      dummy.rotation.y = placedTufts * 1.3;
      dummy.updateMatrix();
      tuftInst.setMatrixAt(placedTufts, dummy.matrix);
      tint.set(isFlower ? flowerPalette[3 + (placedTufts % 4)] : flowerPalette[placedTufts % 3]);
      tuftInst.setColorAt(placedTufts, tint);
      placedTufts++;
    }
    tuftInst.count = placedTufts;
    tuftInst.instanceMatrix.needsUpdate = true;
    if (tuftInst.instanceColor) tuftInst.instanceColor.needsUpdate = true;
    tuftInst.computeBoundingSphere();
    this.scene.add(tuftInst);

    // Instanced distant horizon redwood & pine ring (organic open-world boundary)
    const ringCount = 96;
    const pineGeo = new THREE.ConeGeometry(2.6, 8.8, 7);
    pineGeo.translate(0, 4.4, 0);
    const pineMat = new THREE.MeshStandardMaterial({ color: '#1b4332', roughness: 0.88 });
    const perimeterInst = new THREE.InstancedMesh(pineGeo, pineMat, ringCount);
    for (let i = 0; i < ringCount; i++) {
      const angle = (i / ringCount) * Math.PI * 2;
      const r = 198 + (i % 5) * 8;
      let px = Math.cos(angle) * r;
      let pz = Math.sin(angle) * r;
      if (pz > 132 && Math.abs(px) < 120) {
        pz = -195 - (i % 4) * 7;
        px = ((i % 24) - 12) * 14;
      }
      const py = groundHeightAt(px, pz);
      dummy.position.set(px, py - 0.3, pz);
      const sc = 0.85 + ((i * 29) % 40) / 100;
      dummy.scale.set(sc, sc * 1.18, sc);
      dummy.rotation.y = i * 0.9;
      dummy.updateMatrix();
      perimeterInst.setMatrixAt(i, dummy.matrix);
      tint.setHSL(0.38 + (i % 5) * 0.015, 0.44, 0.24 + (i % 3) * 0.04);
      perimeterInst.setColorAt(i, tint);
    }
    perimeterInst.instanceMatrix.needsUpdate = true;
    if (perimeterInst.instanceColor) perimeterInst.instanceColor.needsUpdate = true;
    perimeterInst.computeBoundingSphere();
    this.scene.add(perimeterInst);
  }

  private buildFarmPlots() {
    for (const plot of this.save.farmPlots) {
      const y = groundHeightAt(plot.x, plot.z);
      const soil = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.24, 4.2),
        new THREE.MeshStandardMaterial({ color: '#713f12', roughness: 0.94 })
      );
      soil.position.set(plot.x, y + 0.1, plot.z);
      soil.receiveShadow = true;
      this.scene.add(soil);

      const cropGroup = new THREE.Group();
      cropGroup.position.set(plot.x, y + 0.22, plot.z);
      this.scene.add(cropGroup);

      this.farmVisuals.push({ id: plot.id, x: plot.x, z: plot.z, soilMesh: soil, cropGroup });
    }
    this.refreshFarmVisuals();
  }

  private refreshFarmVisuals() {
    for (const vis of this.farmVisuals) {
      const state = this.save.farmPlots.find((p) => p.id === vis.id);
      if (!state) continue;
      (vis.soilMesh.material as THREE.MeshStandardMaterial).color.set(state.watered ? '#451a03' : '#713f12');
      while (vis.cropGroup.children.length > 0) {
        vis.cropGroup.remove(vis.cropGroup.children[0]);
      }
      if (!state.cropId) continue;

      const stage = Math.max(0.25, state.growth / 100);
      const isGold = state.cropId === 'seed_goldwheat';
      const ready = state.growth >= 100;
      const stemMat = new THREE.MeshStandardMaterial({
        color: ready ? (isGold ? '#facc15' : '#22c55e') : '#4ade80',
        roughness: 0.72,
      });
      const berryMat = new THREE.MeshStandardMaterial({
        color: isGold ? '#f59e0b' : '#ec4899',
        emissive: ready ? (isGold ? '#b45309' : '#9d174d') : '#000000',
        emissiveIntensity: ready ? 0.35 : 0,
        roughness: 0.35,
      });

      for (const ox of [-1.1, 0, 1.1]) {
        for (const oz of [-1.1, 1.1]) {
          const stalk = new THREE.Mesh(new THREE.ConeGeometry(0.26 * stage, 1.05 * stage, 6), stemMat);
          stalk.position.set(ox, 0.52 * stage, oz);
          vis.cropGroup.add(stalk);
          if (state.growth >= 60) {
            const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.18 * stage, 8, 8), berryMat);
            fruit.position.set(ox, 0.85 * stage, oz);
            vis.cropGroup.add(fruit);
          }
        }
      }
    }
  }

  private buildChests() {
    for (const c of CHEST_LOCATIONS) {
      const opened = this.save.openedChests.includes(c.id);
      const mesh = buildTreasureChestModel(opened);
      mesh.position.set(c.x, groundHeightAt(c.x, c.z), c.z);
      this.scene.add(mesh);
      this.chests.push({
        id: c.id,
        x: c.x,
        z: c.z,
        itemId: c.itemId,
        itemQty: c.itemQty,
        opened,
        mesh,
      });
    }
  }

  private buildNpcs() {
    for (const def of NPCS) {
      const rig = buildCharacterRig(
        {
          jacketColor: def.shirtColor,
          pantsColor: def.pantsColor,
          hairColor: def.hairColor,
          skinTone: def.skinTone || '#f1c29b',
          hairStyle: def.hairStyle || 'bob',
          accessory: def.accessory || 'none',
        },
        this.shadowTex
      );
      if (def.scale) rig.group.scale.setScalar(def.scale);
      const y = groundHeightAt(def.x, def.z);
      rig.group.position.set(def.x, y, def.z);
      this.scene.add(rig.group);
      this.npcs.push({
        def,
        rig,
        homeX: def.x,
        homeZ: def.z,
        x: def.x,
        z: def.z,
        rotY: def.isCreativeHost ? -Math.PI / 2 : 0,
        wanderPhase: Math.random() * Math.PI * 2,
        state: 'walking',
        stateTimer: 4 + Math.random() * 8,
        waypointIdx: 0,
        benchId: null,
        emoteTimer: 0,
        emoteKind: null,
      });
    }
  }

  private buildCreatures() {
    for (const c of CREATURES) {
      const mesh = buildCreatureModel(c.species, this.shadowTex);
      const y = groundHeightAt(c.spawnX, c.spawnZ);
      mesh.position.set(c.spawnX, y, c.spawnZ);
      this.scene.add(mesh);
      this.creatures.push({
        species: c.species,
        mesh,
        x: c.spawnX,
        z: c.spawnZ,
        rotY: 0,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private buildSlimes() {
    const spawns: Array<{ variant: SlimeEntity['variant']; x: number; z: number; hp: number }> = [
      { variant: 'purple', x: -96, z: -26, hp: 3 },
      { variant: 'purple', x: -112, z: -20, hp: 3 },
      { variant: 'green', x: -136, z: 6, hp: 3 },
      { variant: 'purple', x: -124, z: -38, hp: 3 },
      { variant: 'green', x: -152, z: -8, hp: 3 },
      { variant: 'blue', x: 108, z: -22, hp: 4 },
      { variant: 'blue', x: 132, z: 22, hp: 4 },
      { variant: 'blue', x: 148, z: -4, hp: 4 },
      { variant: 'shadow', x: 112, z: -116, hp: 5 },
      { variant: 'shadow', x: 144, z: -116, hp: 5 },
      { variant: 'shadow', x: 120, z: -146, hp: 5 },
      { variant: 'giant', x: 132, z: -134, hp: 18 },
    ];

    spawns.forEach((s, i) => {
      const mesh = buildSlimeModel(s.variant, this.shadowTex);
      const y = groundHeightAt(s.x, s.z);
      mesh.position.set(s.x, y, s.z);
      this.scene.add(mesh);
      this.slimes.push({
        id: `slime_${i}`,
        variant: s.variant,
        homeX: s.x,
        homeZ: s.z,
        x: s.x,
        y,
        z: s.z,
        vx: 0,
        vz: 0,
        hp: s.hp,
        maxHp: s.hp,
        mesh,
        hopPhase: Math.random() * Math.PI * 2,
        hitFlash: 0,
        attackCooldown: 0,
        respawnTimer: 0,
      });
    });
  }

  private buildTraffic() {
    // Diverse lively city traffic including rideable Transit Bus, Yellow Taxi, Auto-Rickshaw, Police, SUV, Truck, Sedan!
    const roster: Array<{ name: string; type: VehicleType; color: string; speed: number; cw: boolean }> = [
      { name: 'Gleeful Transit Bus', type: 'bus', color: '#2563eb', speed: 0.017, cw: true },
      { name: 'Metro Yellow Taxi', type: 'taxi', color: '#fbbc04', speed: 0.023, cw: false },
      { name: 'Gleeful Auto-Rickshaw', type: 'rickshaw', color: '#facc15', speed: 0.02, cw: true },
      { name: 'City Patrol Cruiser', type: 'police', color: '#f8fafc', speed: 0.025, cw: false },
      { name: 'Gleeful Royale Luxury Sedan', type: 'luxury', color: '#0f172a', speed: 0.023, cw: true },
      { name: 'Summit Trail SUV', type: 'suv', color: '#0f766e', speed: 0.022, cw: false },
      { name: 'Valley Pickup Truck', type: 'truck', color: '#f97316', speed: 0.019, cw: true },
      { name: 'Volt EV Hatchback', type: 'hatchback', color: '#34a853', speed: 0.024, cw: false },
      { name: 'Gleeful Express Delivery Van', type: 'delivery', color: '#7c3aed', speed: 0.021, cw: true },
      { name: 'Gleeful Rescue Fire Engine', type: 'fire_truck', color: '#dc2626', speed: 0.018, cw: false },
      { name: 'Horizon Construction Dumper', type: 'excavator', color: '#f59e0b', speed: 0.015, cw: true },
      { name: 'Gleeful City Bus #2', type: 'bus', color: '#7c3aed', speed: 0.018, cw: false },
    ];
    roster.forEach((item, i) => {
      const rig = buildVehicleModel(item.type, item.color, this.shadowTex);
      this.scene.add(rig.group);
      this.traffic.push({
        id: `traffic_${i}`,
        name: item.name,
        type: item.type,
        rig,
        t: i / roster.length,
        speed: item.speed,
        radius: 48,
        clockwise: item.cw,
        x: 48,
        y: 0,
        z: 0,
        rotY: 0,
        currentSpeedKmh: 0,
      });
    });
  }

  private buildWeatherSystem() {
    const count = this.weatherTotalCount;
    const positions = new Float32Array(count * 3);
    this.weatherVel = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 74;
      positions[i * 3 + 1] = Math.random() * 30;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 74;
      this.weatherVel[i] = 17 + Math.random() * 11;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#cbd5e1',
      size: 0.26,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(geo, mat);
    this.weatherPoints.visible = false;
    this.weatherPoints.frustumCulled = false;
    this.scene.add(this.weatherPoints);
  }

  private buildAmbientWorldLife() {
    // 1. Subtle floating sunlit dust/pollen motes (day) & glowing fireflies (night/forest)
    const count = this.ambientMoteCount;
    const pos = new Float32Array(count * 3);
    this.ambientMotePhase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 58;
      pos[i * 3 + 1] = 1.0 + Math.random() * 7.5;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 58;
      this.ambientMotePhase[i] = Math.random() * Math.PI * 2;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: '#fef3c7',
      size: 0.22,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.ambientMotes = new THREE.Points(moteGeo, moteMat);
    this.ambientMotes.frustumCulled = false;
    this.scene.add(this.ambientMotes);

    // 2. Graceful gliding birds soaring over Coastal Town, Gleeful City & Green Valley
    const birdBodyMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 });
    const birdWingMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6 });
    const wingGeo = new THREE.BoxGeometry(0.68, 0.04, 0.24);
    const bodyGeo = new THREE.ConeGeometry(0.11, 0.52, 6);
    bodyGeo.rotateX(Math.PI / 2);

    const birdPaths: Array<[number, number, number, number, number]> = [
      [0, 128, 34, 24, 0.28],
      [-18, 118, 28, 28, 0.32],
      [22, 134, 30, 26, 0.26],
      [14, -8, 42, 34, 0.22],
      [-26, 12, 38, 32, 0.24],
      [-110, 6, 36, 26, 0.27],
      [78, 62, 28, 30, 0.25],
      [112, -4, 34, 29, 0.23],
    ];
    birdPaths.forEach(([cx, cz, radius, alt, speed], idx) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, birdBodyMat);
      g.add(body);
      const lw = new THREE.Mesh(wingGeo, birdWingMat);
      lw.position.set(-0.34, 0.02, 0);
      const rw = new THREE.Mesh(wingGeo, birdWingMat);
      rw.position.set(0.34, 0.02, 0);
      g.add(lw, rw);
      this.scene.add(g);
      this.soaringBirds.push({
        group: g,
        leftWing: lw,
        rightWing: rw,
        cx,
        cz,
        radius,
        alt,
        speed,
        phase: idx * 1.15,
      });
    });

    // 3. Pre-allocated dust & tyre-smoke particle ring buffer (Zero GC during driving!)
    const puffGeo = new THREE.IcosahedronGeometry(0.34, 1);
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#e2e8f0',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(puffGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.smokePool.push({
        mesh,
        mat,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.7,
        baseScale: 1,
      });
    }
  }

  private spawnSmokeOrDust(x: number, y: number, z: number, colorHex: string, scale = 1.0, maxLife = 0.65) {
    const gfx = this.save.settings.graphics;
    if (gfx.effectsQuality === 'low' || this.smokePool.length === 0) return;
    const p = this.smokePool[this.smokeCursor];
    this.smokeCursor = (this.smokeCursor + 1) % this.smokePool.length;
    p.mesh.position.set(x, y, z);
    p.mesh.scale.setScalar(scale * 0.55);
    p.mesh.visible = true;
    p.mat.color.set(colorHex);
    p.mat.opacity = 0.44;
    p.vx = (Math.random() - 0.5) * 1.4;
    p.vy = 0.75 + Math.random() * 0.85;
    p.vz = (Math.random() - 0.5) * 1.4;
    p.life = 0;
    p.maxLife = maxLife;
    p.baseScale = scale;
  }

  private applyGraphicsSettings() {
    const gfx = sanitizeGraphicsSettings(this.save.settings.graphics, this.save.settings.quality);
    this.save.settings.graphics = gfx;
    this.save.settings.quality = mapPresetToLegacyQuality(gfx.preset);

    // 1. Render resolution scaling (smooth on both 4K desktops & Android screens)
    const targetDpr = this.isSoftwareGl
      ? Math.min(1.0, gfx.renderResolution)
      : Math.min(2.25, Math.max(0.65, (window.devicePixelRatio || 1) * gfx.renderResolution));
    this.renderer.setPixelRatio(targetDpr);
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight, false);

    // 2. Dynamic Soft Shadow Map sizing & frustum
    const shadowCfg = getShadowMapConfig(gfx.shadowQuality);
    const shadowsEnabled = !this.isSoftwareGl && shadowCfg.enabled;
    this.renderer.shadowMap.enabled = shadowsEnabled;
    this.sunLight.castShadow = shadowsEnabled;
    this.currentShadowFrustum = shadowCfg.frustumHalf;
    this.sunLight.shadow.camera.left = -shadowCfg.frustumHalf;
    this.sunLight.shadow.camera.right = shadowCfg.frustumHalf;
    this.sunLight.shadow.camera.top = shadowCfg.frustumHalf;
    this.sunLight.shadow.camera.bottom = -shadowCfg.frustumHalf;
    this.sunLight.shadow.camera.updateProjectionMatrix();

    if (shadowsEnabled && this.currentShadowMapSize !== shadowCfg.mapSize) {
      this.currentShadowMapSize = shadowCfg.mapSize;
      this.sunLight.shadow.mapSize.set(shadowCfg.mapSize, shadowCfg.mapSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    this.renderer.shadowMap.needsUpdate = true;

    // 3. Texture anisotropy quality
    const aniso = getAnisotropyForQuality(gfx.textureQuality, this.renderer.capabilities.getMaxAnisotropy());
    for (let i = 0; i < this.managedTextures.length; i++) {
      const t = this.managedTextures[i];
      if (t.anisotropy !== aniso) {
        t.anisotropy = aniso;
        t.needsUpdate = true;
      }
    }

    // 4. View Distance & LOD Culling budget
    const viewCfg = getViewDistanceConfig(gfx.viewDistance);
    this.currentDetailCullDist = viewCfg.detailCullDist;
    this.currentNpcCullDist = viewCfg.npcCullDist;
    this.currentFogScale = viewCfg.fogScale;
    if (this.camera.far !== viewCfg.cameraFar) {
      this.camera.far = viewCfg.cameraFar;
      this.camera.updateProjectionMatrix();
    }
    if (this.skySystem) {
      const skyScale = Math.max(0.85, (viewCfg.cameraFar * 0.82) / 420);
      this.skySystem.skyMesh.scale.setScalar(skyScale);
    }

    // 5. Visual Effects scaling (weather particles, ambient motes, birds, dynamic lights)
    const fxScale = gfx.effectsQuality === 'high' ? 1.0 : gfx.effectsQuality === 'medium' ? 0.62 : 0.34;
    if (this.weatherPoints) {
      this.weatherPoints.geometry.setDrawRange(0, Math.floor(this.weatherTotalCount * fxScale));
    }
    if (this.ambientMotes) {
      this.ambientMotes.visible = gfx.effectsQuality !== 'low';
      this.ambientMotes.geometry.setDrawRange(0, Math.floor(this.ambientMoteCount * fxScale));
    }
    for (let i = 0; i < this.soaringBirds.length; i++) {
      this.soaringBirds[i].group.visible = gfx.effectsQuality === 'high' ? true : gfx.effectsQuality === 'medium' ? i < 5 : i < 2;
    }
  }

  private getVehicleColor(specId: string): string {
    const spec = VEHICLES.find((v) => v.id === specId) || VEHICLES[0];
    return this.save.vehicleColors[specId] || spec.defaultColor;
  }

  private spawnWorldVehicles() {
    for (const v of this.vehicles) {
      this.scene.remove(v.rig.group);
    }
    this.vehicles = [];
    this.activeVehicle = null;
    this.passengerTraffic = null;

    const addParked = (id: string, specId: string, x: number, z: number, rotY: number, isWater = false) => {
      const spec = VEHICLES.find((v) => v.id === specId) || VEHICLES[0];
      const color = this.getVehicleColor(spec.id);
      const rig = buildVehicleModel(spec.type, color, this.shadowTex);
      const y = isWater ? WATER_LEVEL + 0.05 : groundHeightAt(x, z);
      rig.group.position.set(x, y, z);
      rig.group.rotation.y = rotY;
      this.scene.add(rig.group);
      this.vehicles.push({
        id,
        specId: spec.id,
        x,
        y,
        z,
        rotY,
        speed: 0,
        steerAngle: 0,
        waterOnly: Boolean(spec.waterOnly),
        headlightsOn: false,
        engineOn: true,
        locked: false,
        health: 100,
        rig,
      });
    };

    // 1. Player's chosen active vehicle parked right beside Gleeful Plaza
    const activeSpecId =
      VEHICLES.some((v) => v.id === this.save.activeVehicleSpecId && !v.waterOnly)
        ? this.save.activeVehicleSpecId
        : 'gleeful_sedan';
    addParked('veh_player_main', activeSpecId, 10, 16, Math.PI);

    // 2. Colorful Pelican-style Campus Cruiser Bicycle right by Gleeful Plaza fountain
    addParked('veh_campus_bike', 'city_bicycle', -7, 13, 0.5);

    // 3. Free Volt Motorcycle & Apex Coupe outside Gleeful Motors Showroom
    addParked('veh_showroom_moto', 'moto_cruiser', 23, 15, -Math.PI * 0.4);
    addParked('veh_showroom_taxi', 'city_taxi', -17, 14, Math.PI * 0.25);

    // 4. Free Purple Hyperion Supercar parked at Jacky Gleeful Creative World Parking Lot!
    addParked('veh_creative_supercar', 'solar_supercar', 48, 60, Math.PI / 2);

    // 5. Free Green Valley Tractor near Farmer Bram's plots & Delivery Van near Greenway Market
    addParked('veh_valley_tractor', 'meadow_tractor', -108, 22, 0.3);
    addParked('veh_delivery_van', 'delivery_van', -22, 34, Math.PI * 0.5);

    // 6. Free Harbor Speedboat moored beside Coastal Town Pier
    addParked('veh_harbor_boat', 'harbor_boat', 9, 148, 0, true);
  }

  public syncFromSaveData(nextSave: SaveData) {
    this.save = structuredClone(nextSave);
    this.activeVehicle = null;
    this.passengerTraffic = null;
    this.playerX = this.save.position.x;
    this.playerZ = this.save.position.z;
    this.playerY = groundHeightAt(this.playerX, this.playerZ);
    this.playerRotY = this.save.position.rotY;
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.resetPlayerStandingPose();
    applyCharacterCustomization(this.playerRig, this.save.customization);

    this.spawnWorldVehicles();
    this.rebuildPlacedStructures();
    this.refreshFarmVisuals();
    this.refreshCompanionMesh();

    for (const c of this.chests) {
      const opened = this.save.openedChests.includes(c.id);
      if (opened !== c.opened) {
        c.opened = opened;
        this.scene.remove(c.mesh);
        c.mesh = buildTreasureChestModel(opened);
        c.mesh.position.set(c.x, groundHeightAt(c.x, c.z), c.z);
        this.scene.add(c.mesh);
      }
    }

    audioEngine.updateSettings(this.save.settings);
    this.emitSaveChanged();
  }

  private rebuildPlacedStructures() {
    for (const m of this.placedMeshes.values()) {
      this.scene.remove(m);
    }
    this.placedMeshes.clear();
    for (const s of this.save.placedStructures) {
      const mesh = buildPlacedStructureModel(s.type);
      mesh.position.set(s.x, s.y, s.z);
      mesh.rotation.y = s.rotY;
      this.scene.add(mesh);
      this.placedMeshes.set(s.id, mesh);
    }
  }

  private refreshCompanionMesh() {
    if (this.companionMesh) {
      this.scene.remove(this.companionMesh);
      this.companionMesh = null;
    }
    if (!this.save.activeCompanion) return;
    this.companionMesh = buildCreatureModel(this.save.activeCompanion, this.shadowTex);
    this.companionX = this.playerX + 2;
    this.companionZ = this.playerZ + 1.5;
    this.companionMesh.position.set(this.companionX, groundHeightAt(this.companionX, this.companionZ), this.companionZ);
    this.scene.add(this.companionMesh);
  }

  // ==================== PUBLIC CONTROLS FOR REACT UI ====================

  public getSaveData(): SaveData {
    return this.save;
  }

  public getMode(): GameMode {
    return this.mode;
  }

  public setPreviewRegion(regionId: RegionId) {
    this.previewRegionId = regionId;
    audioEngine.playSfx('click');
  }

  public startGameTransition() {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    this.transitionStartPos.copy(this.camera.position);
    this.transitionStartLook.copy(this.currentLookAt);
    this.transitionProgress = 0;
    this.camYaw = this.playerRotY + Math.PI;
    this.mode = 'transition_in';
    this.callbacks.onModeChanged('transition_in');
  }

  public returnToTitle() {
    if (this.activeVehicle || this.passengerTraffic) this.exitVehicle();
    this.fishingActive = false;
    this.photoFramingActive = false;
    this.saveCurrentPosition();
    this.transitionStartPos.copy(this.camera.position);
    this.transitionStartLook.copy(this.currentLookAt);
    this.transitionProgress = 0;
    this.previewRegionId = getRegionAt(this.playerX, this.playerZ);
    this.mode = 'transition_out';
    this.callbacks.onModeChanged('transition_out');
  }

  public setPaused(paused: boolean) {
    if (this.mode !== 'playing' && this.mode !== 'paused') return;
    this.mode = paused ? 'paused' : 'playing';
    if (paused) {
      this.keys.clear();
      this.touchDriveSteer = 0;
      this.touchDriveThrottle = 0;
      this.touchHandbrake = false;
    }
    this.callbacks.onModeChanged(this.mode);
  }

  public setTouchInput(moveX: number, moveY: number) {
    this.touchMoveX = moveX;
    this.touchMoveY = moveY;
  }

  public setTouchDriveInput(steer: number, throttle: number, handbrake: boolean) {
    this.touchDriveSteer = steer;
    this.touchDriveThrottle = throttle;
    this.touchHandbrake = handbrake;
  }

  public rotateCameraBy(dx: number, dy: number) {
    const sens = 0.005 * this.save.settings.cameraSensitivity;
    this.camYaw -= dx * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens, 0.08, 1.15);
  }

  public cycleCameraView() {
    if (this.cameraView === 'chase') {
      this.cameraView = 'wide';
      this.camDistance = 14.5;
    } else if (this.cameraView === 'wide') {
      this.cameraView = 'cockpit';
      this.camDistance = 7.2;
    } else {
      this.cameraView = 'chase';
      this.camDistance = 9.8;
    }
    if (this.activeVehicle || this.passengerTraffic) {
      this.playerRig.group.visible = this.cameraView !== 'cockpit';
    }
    audioEngine.playSfx('click');
    this.emitHudSnapshot();
  }

  public setPlayerExpression(expr: FaceExpression) {
    this.playerExpression = expr;
    if (expr === 'talking' || expr === 'happy') {
      this.waveTimer = Math.max(this.waveTimer, 1.35);
    }
  }

  public triggerPlayerSmile(durationSec = 3.6) {
    this.smileTimer = Math.max(this.smileTimer, durationSec);
  }

  public triggerFriendlyWave(durationSec = 1.4) {
    this.waveTimer = Math.max(this.waveTimer, durationSec);
    this.smileTimer = Math.max(this.smileTimer, durationSec + 1.2);
  }

  public setPhotoFraming(active: boolean) {
    this.photoFramingActive = active;
    if (active) {
      // Position player gracefully on the Photo Spot deck facing the camera
      this.playerX = CREATIVE_WORLD_LANDMARK.photoSpotX;
      this.playerZ = CREATIVE_WORLD_LANDMARK.photoSpotZ + 0.5;
      this.playerY = groundHeightAt(this.playerX, this.playerZ) + 0.16;
      this.playerRotY = Math.PI * 0.18;
      this.playerRig.group.scale.setScalar(1);
      this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.playerRig.group.rotation.y = this.playerRotY;
      this.playerRig.group.visible = true;
      this.smileTimer = 4.5;
    }
  }

  public captureScreenshotDataUrl(): string {
    // Render one clean frame right before reading pixels
    this.renderer.render(this.scene, this.camera);
    try {
      return this.renderer.domElement.toDataURL('image/png');
    } catch {
      return '';
    }
  }

  public recordCreativeExhibitVisit(exhibitId: string) {
    if (!this.save.visitedExhibits.includes(exhibitId)) {
      this.save.visitedExhibits.push(exhibitId);
      this.advanceAdventure('m_visit_jacky_gleeful', 1);
      if (this.save.visitedExhibits.length >= 2) {
        this.unlockMemory('ach_creative_world');
      }
      this.emitSaveChanged();
      persistSaveData(this.save);
    }
  }

  public triggerInteract() {
    if (this.mode !== 'playing') return;
    audioEngine.unlock();
    if (this.fishingActive) {
      this.resolveFishingReel();
      return;
    }
    if (this.activeVehicle || this.passengerTraffic) {
      this.exitVehicle();
      return;
    }
    if (!this.currentPrompt) return;

    const p = this.currentPrompt;
    switch (p.type) {
      case 'npc': {
        const npc = NPCS.find((n) => n.id === p.id);
        if (npc) {
          audioEngine.playSfx('npc_greet');
          this.save.npcFriendships[npc.id] = Math.min(100, (this.save.npcFriendships[npc.id] || 15) + 15);
          if (npc.id === 'npc_clara') this.advanceAdventure('m_welcome_city', 1);
          if (npc.id === 'npc_jacky_host') this.recordCreativeExhibitVisit('host_jacky');
          this.emitSaveChanged();
          this.setPaused(true);
          this.callbacks.onOpenNpc(npc);
        }
        break;
      }
      case 'creative_exhibit': {
        const ex = this.creativeExhibits.find((e) => e.id === p.id);
        if (ex) {
          audioEngine.playSfx('celebrate');
          this.recordCreativeExhibitVisit(ex.id);
          this.setPaused(true);
          this.callbacks.onOpenCreativeExhibit(ex.tab);
        }
        break;
      }
      case 'photo_spot': {
        audioEngine.playSfx('click');
        this.recordCreativeExhibitVisit('photo_spot');
        this.setPhotoFraming(true);
        this.setPaused(true);
        this.callbacks.onOpenCreativeExhibit('photo');
        break;
      }
      case 'vehicle': {
        const veh = this.vehicles.find((v) => v.id === p.id);
        if (veh) this.enterVehicle(veh);
        break;
      }
      case 'passenger': {
        const tv = this.traffic.find((t) => t.id === p.id);
        if (tv) this.boardTrafficAsPassenger(tv);
        break;
      }
      case 'tree':
      case 'mineral': {
        const node = this.resources.find((r) => r.id === p.id);
        if (node) this.harvestResource(node);
        break;
      }
      case 'chest': {
        const chest = this.chests.find((c) => c.id === p.id);
        if (chest && !chest.opened) this.openChest(chest);
        break;
      }
      case 'creature': {
        const cr = this.creatures.find((c) => c.species === p.id);
        if (cr) this.befriendCreature(cr.species);
        break;
      }
      case 'property': {
        audioEngine.playSfx('click');
        this.setPaused(true);
        this.callbacks.onOpenProperty(p.id);
        break;
      }
      case 'venue': {
        audioEngine.playSfx('click');
        this.setPaused(true);
        this.callbacks.onOpenVenue(p.id);
        break;
      }
      case 'farm': {
        this.interactFarmPlot(p.id);
        break;
      }
      case 'fishing': {
        this.startFishing();
        break;
      }
      case 'heal': {
        this.save.hearts = this.save.maxHearts;
        audioEngine.playSfx('befriend');
        this.spawnBurst(this.playerX, this.playerY + 1.2, this.playerZ, '#4ade80', 12);
        this.notify('Restored Full Health', 'All 5 hearts replenished at Gleeful Fountain.', 'reward');
        this.emitSaveChanged();
        break;
      }
      case 'bench': {
        if (this.sittingBenchId) {
          this.standUpFromBench();
        } else if (p.id === 'interior_sofa' && this.insideHomeId) {
          this.sittingBenchId = 'interior_sofa';
          this.playerX = HOME_INTERIOR_ORIGIN.x + this.homeInterior.sofaPos.x;
          this.playerZ = HOME_INTERIOR_ORIGIN.z + this.homeInterior.sofaPos.z;
          this.playerY = HOME_INTERIOR_ORIGIN.y + 0.22;
          this.playerRotY = Math.PI;
          audioEngine.playSfx('sit');
          this.triggerPlayerSmile(3.0);
          this.notify('Relaxing on Sofa', 'Move with WASD or press E / Space to stand up.', 'info');
          this.emitHudSnapshot();
        } else {
          const bench = this.setpieces.benches.find((b) => b.id === p.id);
          if (bench) {
            this.sittingBenchId = bench.id;
            this.playerX = bench.x;
            this.playerZ = bench.z;
            this.playerY = bench.y + 0.14;
            this.playerRotY = bench.rotY;
            audioEngine.playSfx('sit');
            this.triggerPlayerSmile(3.5);
            this.notify(`Seated on ${bench.label}`, 'Enjoy the view! Move or press E to stand up.', 'info');
            this.emitHudSnapshot();
          }
        }
        break;
      }
      case 'playground': {
        this.playgroundSpinBoost = 5.5;
        this.triggerPlayerSmile(4.5);
        audioEngine.playSfx('celebrate');
        this.spawnBurst(this.setpieces.playgroundX, groundHeightAt(this.setpieces.playgroundX, this.setpieces.playgroundZ) + 1.4, this.setpieces.playgroundZ, '#facc15', 14);
        this.notify('Gleeful Park Playground!', 'Carousel spinning and swings soaring — pure joyful energy!', 'reward');
        break;
      }
      case 'basketball': {
        this.shootBasketball();
        break;
      }
      case 'gate': {
        const gate = this.setpieces.gates.find((g) => g.id === p.id);
        if (gate) {
          gate.isOpen = !gate.isOpen;
          audioEngine.playSfx('door');
          this.notify(gate.label, gate.isOpen ? 'Gate swung open — welcome through!' : 'Gate closed neatly.', 'info');
        }
        break;
      }
      case 'viewpoint': {
        const lm = WORLD_LANDMARKS.find((l) => l.id === p.id);
        if (lm) {
          this.discoverLandmark(lm.id);
          this.triggerPlayerSmile(4.5);
          audioEngine.playSfx('spark');
          this.notify(lm.name, `${lm.description} Press P anytime for Photo Mode!`, 'reward');
        }
        break;
      }
      case 'interior_exit': {
        this.exitHomeInterior();
        break;
      }
      case 'home_bed': {
        if (this.insideHomeId) {
          this.restAtProperty(this.insideHomeId);
        }
        break;
      }
      case 'home_computer': {
        audioEngine.playSfx('click');
        this.triggerPlayerSmile(3.0);
        this.notify('Gleeful Home Workstation', 'Browsing Gleeful World designs & Jacky Gleeful Creative Studio!', 'info');
        if (this.insideHomeId) {
          this.setPaused(true);
          this.callbacks.onOpenProperty(this.insideHomeId);
        }
        break;
      }
    }
  }

  public triggerDash() {
    if (this.mode !== 'playing' || this.passengerTraffic) return;
    audioEngine.unlock();
    if (this.activeVehicle) {
      if (!this.activeVehicle.engineOn) {
        this.activeVehicle.engineOn = true;
        audioEngine.playSfx('engine_start');
      }
      if (this.dashCooldown <= 0) {
        const spec = VEHICLES.find((v) => v.id === this.activeVehicle!.specId)!;
        this.activeVehicle.speed = Math.min(spec.maxSpeed * 1.25, this.activeVehicle.speed + 9);
        this.dashCooldown = 1.6;
        audioEngine.playSfx('dash');
        this.spawnBurst(this.activeVehicle.x, this.activeVehicle.y + 0.6, this.activeVehicle.z, '#38bdf8', 10);
      }
      return;
    }
    if (this.dashCooldown > 0) return;
    this.dashTimer = 0.24;
    this.dashCooldown = 0.85;
    audioEngine.playSfx('dash');
    this.spawnBurst(this.playerX, this.playerY + 0.9, this.playerZ, '#facc15', 10);
  }

  public triggerJump() {
    if (this.mode !== 'playing' || this.activeVehicle || this.passengerTraffic) return;
    audioEngine.unlock();
    if (this.sittingBenchId) {
      this.standUpFromBench();
      return;
    }
    if (this.grounded) {
      this.playerVy = 8.4;
      this.grounded = false;
      audioEngine.playSfx('click');
    }
  }

  public triggerVehicleToggle() {
    if (this.mode !== 'playing') return;
    audioEngine.unlock();
    if (this.activeVehicle || this.passengerTraffic) {
      this.exitVehicle();
      return;
    }
    // Check parked drivable vehicles within 6.8m
    let closest: WorldVehicle | null = null;
    let bestD = 6.8;
    for (const v of this.vehicles) {
      const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        closest = v;
      }
    }
    if (closest) {
      this.enterVehicle(closest);
      return;
    }
    // Fallback: if standing near passing city traffic, board as passenger
    this.triggerPassengerToggle();
  }

  public triggerPassengerToggle() {
    if (this.mode !== 'playing') return;
    audioEngine.unlock();
    if (this.passengerTraffic) {
      this.exitVehicle();
      return;
    }
    if (this.activeVehicle) return;

    let closest: TrafficVehicle | null = null;
    let bestD = 8.5;
    for (const tv of this.traffic) {
      const d = Math.hypot(tv.x - this.playerX, tv.z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        closest = tv;
      }
    }
    if (closest) {
      this.boardTrafficAsPassenger(closest);
    } else {
      this.notify('No Transit Nearby', 'Walk up to any passing City Bus, Yellow Taxi, or Auto-Rickshaw on the ring road and press G!', 'info');
    }
  }

  public toggleEngine() {
    if (!this.activeVehicle) return;
    const spec = VEHICLES.find((v) => v.id === this.activeVehicle!.specId);
    if (spec?.type === 'bicycle') return;
    this.activeVehicle.engineOn = !this.activeVehicle.engineOn;
    audioEngine.playSfx(this.activeVehicle.engineOn ? 'engine_start' : 'engine_stop');
    this.notify(
      this.activeVehicle.engineOn ? 'Engine Started' : 'Engine Off',
      this.activeVehicle.engineOn ? 'Ready to cruise!' : 'Press I anytime to restart the engine.',
      'info'
    );
    this.emitHudSnapshot();
  }

  public toggleVehicleLock() {
    if (!this.activeVehicle) return;
    this.activeVehicle.locked = !this.activeVehicle.locked;
    audioEngine.playSfx('lock');
    this.notify(
      this.activeVehicle.locked ? 'Doors Locked' : 'Doors Unlocked',
      this.activeVehicle.locked ? 'Vehicle secured.' : 'Vehicle unlocked.',
      'info'
    );
    this.emitHudSnapshot();
  }

  public repairActiveVehicle() {
    const target = this.activeVehicle || this.vehicles.find((v) => v.id === 'veh_player_main');
    if (!target) return;
    target.health = 100;
    audioEngine.playSfx('repair');
    this.spawnBurst(target.x, target.y + 1.2, target.z, '#4ade80', 14);
    this.notify('Vehicle Repaired (Free)', 'Freshly tuned to 100% condition!', 'reward');
    this.emitHudSnapshot();
  }

  public triggerHorn() {
    if (this.activeVehicle || this.passengerTraffic) {
      audioEngine.playSfx('horn');
      const fx = this.activeVehicle ? this.activeVehicle.x : this.passengerTraffic!.x;
      const fy = this.activeVehicle ? this.activeVehicle.y : this.passengerTraffic!.y;
      const fz = this.activeVehicle ? this.activeVehicle.z : this.passengerTraffic!.z;
      this.spawnBurst(fx, fy + 1.5, fz, '#fef08a', 6);
    }
  }

  public toggleHeadlights() {
    if (this.activeVehicle) {
      this.activeVehicle.headlightsOn = !this.activeVehicle.headlightsOn;
      audioEngine.playSfx('click');
      this.emitHudSnapshot();
    }
  }

  public nextDrivingTrack(): string {
    const title = audioEngine.nextDrivingTrack();
    audioEngine.playSfx('click');
    this.notify('Now Playing', `${title} · Gleeful Driving Radio`, 'info');
    this.emitHudSnapshot();
    return title;
  }

  // ==================== 100% FREE GAMEPLAY ACTIONS ====================

  public updateCustomization(partial: Partial<PlayerCustomization>) {
    this.save.customization = { ...this.save.customization, ...partial };
    applyCharacterCustomization(this.playerRig, this.save.customization);
    this.emitSaveChanged();
    persistSaveData(this.save);
  }

  public replaceCustomization(next: PlayerCustomization, playerName?: string) {
    this.save.customization = { ...next };
    if (playerName && playerName.trim()) {
      this.save.playerName = playerName.trim().slice(0, 28);
    }
    applyCharacterCustomization(this.playerRig, this.save.customization);
    this.triggerFriendlyWave(1.3);
    audioEngine.playSfx('spark');
    this.emitSaveChanged();
    persistSaveData(this.save);
  }

  public saveCharacterSlot(name: string, existingSlotId?: string): SavedCharacterSlot {
    const cleaned = name.trim().slice(0, 28) || this.save.playerName || 'Custom Character';
    const slots = [...(this.save.savedCharacters || [])];
    const now = Date.now();
    const existingIdx = existingSlotId ? slots.findIndex((s) => s.id === existingSlotId) : -1;

    let slot: SavedCharacterSlot;
    if (existingIdx >= 0) {
      slot = {
        ...slots[existingIdx],
        name: cleaned,
        customization: { ...this.save.customization },
        updatedAt: now,
      };
      slots[existingIdx] = slot;
    } else {
      slot = {
        id: `char_${now}_${Math.random().toString(36).slice(2, 6)}`,
        name: cleaned,
        customization: { ...this.save.customization },
        updatedAt: now,
      };
      slots.unshift(slot);
    }

    this.save.savedCharacters = slots.slice(0, 24);
    this.emitSaveChanged();
    persistSaveData(this.save);
    audioEngine.playSfx('spark');
    this.notify('Character Saved', `"${cleaned}" saved to your Character Studio roster.`, 'info');
    return slot;
  }

  public loadCharacterSlot(slotId: string): boolean {
    const slot = (this.save.savedCharacters || []).find((s) => s.id === slotId);
    if (!slot) return false;
    this.replaceCustomization(slot.customization, slot.name);
    this.notify('Character Loaded', `Now playing as ${slot.name}.`, 'info');
    return true;
  }

  public renameCharacterSlot(slotId: string, newName: string): boolean {
    const cleaned = newName.trim().slice(0, 28);
    if (!cleaned) return false;
    const slots = [...(this.save.savedCharacters || [])];
    const idx = slots.findIndex((s) => s.id === slotId);
    if (idx < 0) return false;
    slots[idx] = { ...slots[idx], name: cleaned, updatedAt: Date.now() };
    this.save.savedCharacters = slots;
    this.emitSaveChanged();
    persistSaveData(this.save);
    return true;
  }

  public duplicateCharacterSlot(slotId: string): SavedCharacterSlot | null {
    const slots = [...(this.save.savedCharacters || [])];
    const source = slots.find((s) => s.id === slotId);
    if (!source) return null;
    const baseName = source.name.replace(/\s*\(Copy\)$/i, '').slice(0, 21);
    const copyName = `${baseName} (Copy)`.slice(0, 28);
    const now = Date.now();
    const copy: SavedCharacterSlot = {
      id: `char_${now}_${Math.random().toString(36).slice(2, 6)}`,
      name: copyName,
      customization: { ...source.customization },
      updatedAt: now,
    };
    slots.unshift(copy);
    this.save.savedCharacters = slots.slice(0, 24);
    this.emitSaveChanged();
    persistSaveData(this.save);
    audioEngine.playSfx('spark');
    this.notify('Character Duplicated', `Created "${copyName}" in your Character Studio roster.`, 'info');
    return copy;
  }

  public deleteCharacterSlot(slotId: string): boolean {
    const prev = this.save.savedCharacters || [];
    const next = prev.filter((s) => s.id !== slotId);
    if (next.length === prev.length) return false;
    this.save.savedCharacters = next;
    this.emitSaveChanged();
    persistSaveData(this.save);
    audioEngine.playSfx('click');
    return true;
  }

  public triggerEmote(emote: 'wave' | 'laugh' | 'talk' | 'phone' | 'sit' | 'photo') {
    if (this.activeVehicle || this.passengerTraffic) return;
    if (this.activeEmote === emote && (emote === 'sit' || emote === 'phone' || emote === 'photo')) {
      this.activeEmote = null;
      this.emoteTimer = 0;
      return;
    }
    this.activeEmote = emote;
    this.emoteTimer = emote === 'sit' || emote === 'phone' || emote === 'photo' ? 999 : 4.2;
    audioEngine.playSfx('click');
  }

  public applyOutfitPreset(outfitId: string): boolean {
    const gentleman = GENTLEMAN_OUTFITS.find((o) => o.id === outfitId);
    if (gentleman) {
      this.updateCustomization({
        outfitStyle: gentleman.outfitStyle,
        jacketColor: gentleman.jacketColor,
        shirtColor: gentleman.shirtColor,
        tieColor: gentleman.tieColor,
        pantsColor: gentleman.pantsColor,
        shoeStyle: gentleman.shoeStyle,
        shoeColor: gentleman.shoeColor,
        beltStyle: gentleman.beltStyle,
        watchStyle: gentleman.watchStyle,
        ...(gentleman.glassesStyle ? { glassesStyle: gentleman.glassesStyle } : {}),
        accessory: gentleman.accessory,
      });
      audioEngine.playSfx('spark');
      this.notify('Outfit Equipped (Free)', `Now wearing ${gentleman.name}.`, 'info');
      return true;
    }

    const preset = OUTFIT_PRESETS.find((o) => o.id === outfitId);
    if (!preset) return false;
    this.updateCustomization({
      outfitStyle: 'casual_jacket',
      jacketColor: preset.jacketColor,
      pantsColor: preset.pantsColor,
      accessory: preset.accessory,
    });
    audioEngine.playSfx('spark');
    this.notify('Outfit Equipped (Free)', `Now wearing ${preset.name}.`, 'info');
    return true;
  }

  public updateSettings(partial: Partial<AudioSettings>) {
    const nextGraphics = partial.graphics
      ? sanitizeGraphicsSettings({ ...this.save.settings.graphics, ...partial.graphics }, partial.quality)
      : partial.quality && partial.quality !== this.save.settings.quality
        ? sanitizeGraphicsSettings(undefined, partial.quality)
        : this.save.settings.graphics;

    this.save.settings = {
      ...this.save.settings,
      ...partial,
      graphics: nextGraphics,
      quality: mapPresetToLegacyQuality(nextGraphics.preset),
    };
    audioEngine.updateSettings(this.save.settings);
    this.applyGraphicsSettings();
    this.emitSaveChanged();
    persistSaveData(this.save);
  }

  public updatePlayerName(name: string) {
    const cleaned = name.trim().slice(0, 28) || 'Gleeful Explorer';
    this.save.playerName = cleaned;
    this.emitSaveChanged();
    persistSaveData(this.save);
  }

  public setWeather(w: WeatherType) {
    this.save.weather = w;
    this.notify('Weather Changed', `Sky forecast set to ${w}.`, 'info');
    this.emitSaveChanged();
  }

  public setTimeOfDay(hour: number) {
    this.save.timeOfDay = ((hour % 24) + 24) % 24;
    this.emitSaveChanged();
  }

  public fastTravel(regionId: RegionId) {
    const info = REGIONS[regionId];
    if (!info) return;
    if (this.activeVehicle || this.passengerTraffic) this.exitVehicle();
    const tx = info.centerX + (regionId === 'gleeful_city' ? 0 : 4);
    const tz = info.centerZ + (regionId === 'gleeful_city' ? 14 : 6);
    this.playerX = tx;
    this.playerZ = tz;
    this.playerY = groundHeightAt(tx, tz);
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.discoverRegion(regionId);
    audioEngine.playSfx('dash');
    this.notify(`Arrived in ${info.name}`, info.subtitle, 'info');
    this.setPaused(false);
    this.saveCurrentPosition();
  }

  public fastTravelToCreativeWorld() {
    if (this.activeVehicle || this.passengerTraffic) this.exitVehicle();
    this.playerX = CREATIVE_WORLD_LANDMARK.spawnX;
    this.playerZ = CREATIVE_WORLD_LANDMARK.spawnZ;
    this.playerY = groundHeightAt(this.playerX, this.playerZ);
    this.playerRotY = Math.PI / 2;
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerRotY;
    this.camYaw = -Math.PI / 2;
    audioEngine.playSfx('celebrate');
    this.setPaused(false);
    this.saveCurrentPosition();
    this.wasInCreativeWorld = false; // triggers smooth Welcome Banner immediately
  }

  public fastTravelToProperty(propertyId: string) {
    const prop = PROPERTIES.find((p) => p.id === propertyId);
    if (!prop) return;
    if (this.activeVehicle || this.passengerTraffic) this.exitVehicle();
    this.playerX = prop.x;
    this.playerZ = prop.z + 8;
    this.playerY = groundHeightAt(this.playerX, this.playerZ);
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.discoverRegion(prop.region);
    audioEngine.playSfx('dash');
    this.notify(`Home at ${prop.name}`, 'Rest or decorate freely anytime!', 'info');
    this.setPaused(false);
    this.saveCurrentPosition();
  }

  // Free shop/venue service: take any food, seed, or decor item freely!
  public takeFreeItem(itemId: string, qty = 1): boolean {
    const def = ITEMS[itemId];
    if (!def) return false;
    this.addItem(itemId, qty);
    audioEngine.playSfx('spark');
    this.notify('Added to Backpack (Free)', `Received ${qty}× ${def.name}.`, 'reward');
    this.emitSaveChanged();
    persistSaveData(this.save);
    return true;
  }

  public consumeItem(itemId: string): boolean {
    const def = ITEMS[itemId];
    const have = this.save.inventory[itemId] || 0;
    if (!def || !def.healHearts || have <= 0) return false;
    this.save.inventory[itemId] = have - 1;
    if (this.save.inventory[itemId] <= 0) delete this.save.inventory[itemId];
    this.save.hearts = Math.min(this.save.maxHearts, this.save.hearts + def.healHearts);
    audioEngine.playSfx('befriend');
    this.notify('Refreshed!', `Enjoyed ${def.name}.`, 'reward');
    this.emitSaveChanged();
    return true;
  }

  // Build structures or brew tonics 100% freely — zero cost or mandatory grinding!
  public buildFreeStructure(buildId: string): boolean {
    const option = BUILD_OPTIONS.find((r) => r.id === buildId);
    if (!option) return false;

    if (option.outputItemId) {
      this.addItem(option.outputItemId, option.outputQty || 1);
      audioEngine.playSfx('build');
      this.notify('Prepared (Free)', `${option.name} added to your backpack.`, 'reward');
    } else if (option.placeableType) {
      const dist = option.placeableType === 'wooden_house' ? 6.2 : 3.2;
      const px = this.playerX + Math.sin(this.playerRotY) * dist;
      const pz = this.playerZ + Math.cos(this.playerRotY) * dist;
      const py = groundHeightAt(px, pz);
      const placed: PlacedStructure = {
        id: `struct_${Date.now()}`,
        type: option.placeableType,
        x: px,
        y: py,
        z: pz,
        rotY: this.playerRotY + Math.PI,
      };
      this.save.placedStructures.push(placed);
      const mesh = buildPlacedStructureModel(placed.type);
      mesh.position.set(placed.x, placed.y, placed.z);
      mesh.rotation.y = placed.rotY;
      this.scene.add(mesh);
      this.placedMeshes.set(placed.id, mesh);
      this.spawnBurst(px, py + 1.5, pz, '#fbbf24', 18);
      audioEngine.playSfx('build');

      if (option.placeableType === 'wooden_house') {
        this.save.stats.housesBuilt += 1;
        this.advanceAdventure('m_timber_shelter', 1);
        this.unlockMemory('ach_homebuilder');
      }
      this.notify('Built in World!', `${option.name} placed right ahead of you.`, 'reward');
    }

    this.emitSaveChanged();
    persistSaveData(this.save);
    return true;
  }

  // EVERY VEHICLE IS FREE TO SELECT, SUMMON, AND CUSTOMIZE ANYTIME!
  public selectOrCustomizeVehicle(specId: string, colorHex?: string): boolean {
    const spec = VEHICLES.find((v) => v.id === specId);
    if (!spec) return false;

    if (colorHex) {
      this.save.vehicleColors[specId] = colorHex;
      audioEngine.playSfx('click');
    }

    if (!spec.waterOnly) {
      this.save.activeVehicleSpecId = specId;
      this.summonActiveVehicle(true);
    } else {
      const boat = this.vehicles.find((v) => v.specId === 'harbor_boat');
      if (boat) {
        boat.rig.bodyMat.color.set(this.getVehicleColor('harbor_boat'));
        boat.health = 100;
      }
      this.notify('Harbor Speedboat Ready', 'Moored free at Coastal Town Pier—head south to cruise the bay!', 'info');
    }
    this.emitSaveChanged();
    persistSaveData(this.save);
    return true;
  }

  public summonActiveVehicle(showToast = true) {
    const specId =
      VEHICLES.some((v) => v.id === this.save.activeVehicleSpecId && !v.waterOnly)
        ? this.save.activeVehicleSpecId
        : 'gleeful_sedan';
    const spec = VEHICLES.find((v) => v.id === specId) || VEHICLES[0];
    const color = this.getVehicleColor(spec.id);

    const existing = this.vehicles.find((v) => v.id === 'veh_player_main');
    if (existing) {
      if (this.activeVehicle === existing) this.exitVehicle();
      this.scene.remove(existing.rig.group);
      this.vehicles = this.vehicles.filter((v) => v.id !== 'veh_player_main');
    }

    const sx = THREE.MathUtils.clamp(this.playerX + Math.sin(this.playerRotY + Math.PI / 2) * 4.5, -180, 180);
    const sz = THREE.MathUtils.clamp(this.playerZ + Math.cos(this.playerRotY + Math.PI / 2) * 4.5, -180, 118);
    const sy = groundHeightAt(sx, sz);
    const rig = buildVehicleModel(spec.type, color, this.shadowTex);
    rig.group.position.set(sx, sy, sz);
    rig.group.rotation.y = this.playerRotY;
    this.scene.add(rig.group);

    this.vehicles.unshift({
      id: 'veh_player_main',
      specId: spec.id,
      x: sx,
      y: sy,
      z: sz,
      rotY: this.playerRotY,
      speed: 0,
      steerAngle: 0,
      waterOnly: false,
      headlightsOn: false,
      engineOn: true,
      locked: false,
      health: 100,
      rig,
    });

    if (showToast) {
      audioEngine.playSfx('enter_car');
      this.notify('Vehicle Ready (Free)', `${spec.name} delivered beside you. Press F to drive!`, 'info');
    }
  }

  public restAtProperty(propertyId: string) {
    const prop = PROPERTIES.find((p) => p.id === propertyId);
    if (!prop) return;
    this.save.hearts = this.save.maxHearts;
    this.save.timeOfDay = 8.0;
    this.triggerPlayerSmile(4.0);
    audioEngine.playSfx('befriend');
    this.notify(`Well Rested at ${prop.name}`, 'Full 5 hearts restored and sunlit morning has dawned.', 'reward');
    this.emitSaveChanged();
    persistSaveData(this.save);
  }

  // Free unlimited home decoration — place or remove any decor freely!
  public decorateProperty(propertyId: string, decorItemId: string): boolean {
    const prop = PROPERTIES.find((p) => p.id === propertyId);
    if (!prop) return false;
    const list = this.save.propertyDecorations[propertyId] || [];
    if (list.length >= prop.furnitureSlots) {
      this.notify('Home Decor Slots Full', 'Remove a piece below to swap in something new.', 'warning');
      return false;
    }
    this.save.propertyDecorations[propertyId] = [...list, decorItemId];
    if (this.insideHomeId === propertyId) {
      const custom = this.save.homeCustomizations[propertyId] || DEFAULT_HOME_CUSTOMIZATION;
      this.homeInterior.applyStyle(custom, this.save.propertyDecorations[propertyId]);
    }
    audioEngine.playSfx('build');
    this.notify('Home Decorated (Free)', `Placed ${ITEMS[decorItemId]?.name || decorItemId} in ${prop.name}.`, 'reward');
    this.emitSaveChanged();
    persistSaveData(this.save);
    return true;
  }

  public removePropertyDecoration(propertyId: string, idx: number) {
    const list = this.save.propertyDecorations[propertyId] || [];
    if (idx < 0 || idx >= list.length) return;
    const next = list.slice();
    next.splice(idx, 1);
    this.save.propertyDecorations[propertyId] = next;
    if (this.insideHomeId === propertyId) {
      const custom = this.save.homeCustomizations[propertyId] || DEFAULT_HOME_CUSTOMIZATION;
      this.homeInterior.applyStyle(custom, next);
    }
    audioEngine.playSfx('click');
    this.emitSaveChanged();
    persistSaveData(this.save);
  }

  // ==================== HOME INTERIORS, CUSTOMIZATION, SOCIAL & PHOTO MODE ====================

  public enterHomeInterior(propertyId: string) {
    const prop = PROPERTIES.find((p) => p.id === propertyId);
    if (!prop) return;
    if (this.activeVehicle || this.passengerTraffic) this.exitVehicle();
    this.sittingBenchId = null;

    if (!this.insideHomeId) {
      this.savedOutdoorPos = {
        x: prop.x,
        y: groundHeightAt(prop.x, prop.z + 8),
        z: prop.z + 8,
        rotY: 0,
      };
    }

    this.insideHomeId = propertyId;
    const custom = this.save.homeCustomizations[propertyId] || { ...DEFAULT_HOME_CUSTOMIZATION };
    const decor = this.save.propertyDecorations[propertyId] || [];
    this.homeInterior.applyStyle(custom, decor);
    this.homeInterior.group.visible = true;

    this.playerX = HOME_INTERIOR_ORIGIN.x;
    this.playerY = HOME_INTERIOR_ORIGIN.y;
    this.playerZ = HOME_INTERIOR_ORIGIN.z + 4.0;
    this.playerRotY = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.24;
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerRotY;

    audioEngine.playSfx('door');
    audioEngine.setInteriorMode(true);
    this.setPaused(false);
    this.notify(`Inside ${prop.name}`, 'Explore Living Room, Bedroom, Kitchen, Balcony & Workstation! Exit via the front door.', 'info');
    this.emitHudSnapshot();
  }

  public exitHomeInterior() {
    if (!this.insideHomeId) return;
    const prop = PROPERTIES.find((p) => p.id === this.insideHomeId);
    this.insideHomeId = null;
    this.sittingBenchId = null;
    this.homeInterior.group.visible = false;

    this.playerX = this.savedOutdoorPos.x;
    this.playerZ = this.savedOutdoorPos.z;
    this.playerY = groundHeightAt(this.playerX, this.playerZ);
    this.playerRotY = this.savedOutdoorPos.rotY;
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerRotY;

    audioEngine.playSfx('door');
    audioEngine.setInteriorMode(false);
    this.notify(`Stepped Outside ${prop?.name || 'Home'}`, 'Back in the living open world of Gleeful World.', 'info');
    this.emitHudSnapshot();
  }

  public updateHomeCustomization(propertyId: string, partial: Partial<HomeCustomization>) {
    const current = this.save.homeCustomizations[propertyId] || { ...DEFAULT_HOME_CUSTOMIZATION };
    const next: HomeCustomization = { ...current, ...partial };
    this.save.homeCustomizations[propertyId] = next;

    const gardenGroup = this.setpieces?.homeGardenGroups.get(propertyId);
    if (gardenGroup) rebuildHomeGardenVisuals(gardenGroup, next.gardenTheme);

    if (this.insideHomeId === propertyId) {
      this.homeInterior.applyStyle(next, this.save.propertyDecorations[propertyId] || []);
    }

    audioEngine.playSfx('click');
    this.emitSaveChanged();
    persistSaveData(this.save);
  }

  public saveHomeDesign(name: string, propertyId: string): SavedHomeDesign | null {
    const trimmed = name.trim() || `Gleeful Design ${this.save.savedHomeDesigns.length + 1}`;
    const custom = this.save.homeCustomizations[propertyId] || { ...DEFAULT_HOME_CUSTOMIZATION };
    const decorations = [...(this.save.propertyDecorations[propertyId] || [])];
    const design: SavedHomeDesign = {
      id: `home_design_${Date.now()}`,
      name: trimmed,
      updatedAt: Date.now(),
      customization: { ...custom },
      decorations,
    };
    this.save.savedHomeDesigns = [design, ...this.save.savedHomeDesigns].slice(0, 12);
    audioEngine.playSfx('spark');
    this.notify('Home Design Saved', `"${trimmed}" stored in your Home Designs library.`, 'reward');
    this.emitSaveChanged();
    persistSaveData(this.save);
    return design;
  }

  public applyHomeDesign(designId: string, targetPropertyId: string) {
    const design = this.save.savedHomeDesigns.find((d) => d.id === designId);
    if (!design) return;
    this.save.homeCustomizations[targetPropertyId] = { ...design.customization };
    this.save.propertyDecorations[targetPropertyId] = [...design.decorations];

    const gardenGroup = this.setpieces?.homeGardenGroups.get(targetPropertyId);
    if (gardenGroup) rebuildHomeGardenVisuals(gardenGroup, design.customization.gardenTheme);
    if (this.insideHomeId === targetPropertyId) {
      this.homeInterior.applyStyle(design.customization, design.decorations);
    }

    audioEngine.playSfx('build');
    this.notify('Home Design Applied', `Loaded "${design.name}" seamlessly!`, 'reward');
    this.emitSaveChanged();
    persistSaveData(this.save);
  }

  public deleteHomeDesign(designId: string) {
    this.save.savedHomeDesigns = this.save.savedHomeDesigns.filter((d) => d.id !== designId);
    audioEngine.playSfx('click');
    this.emitSaveChanged();
    persistSaveData(this.save);
  }

  public performNpcSocialAction(npcId: string, action: NpcSocialAction) {
    const npc = this.npcs.find((n) => n.def.id === npcId);
    if (!npc) return;

    this.save.npcFriendships[npcId] = Math.min(100, (this.save.npcFriendships[npcId] || 20) + 12);
    audioEngine.playSfx('social');

    if (action === 'wave') {
      this.triggerEmote('wave');
      this.triggerPlayerSmile(4.0);
      npc.emoteKind = 'wave';
      npc.emoteTimer = 3.2;
      this.notify(`Waved to ${npc.def.name}`, `${npc.def.name} waves back with a warm smile!`, 'info');
    } else if (action === 'handshake') {
      this.triggerEmote('talk');
      this.triggerPlayerSmile(4.0);
      npc.emoteKind = 'talk';
      npc.emoteTimer = 2.8;
      this.spawnBurst(npc.x, groundHeightAt(npc.x, npc.z) + 1.5, npc.z, '#facc15', 10);
      this.notify(`Friendly Handshake`, `Shared a warm greeting with ${npc.def.name}.`, 'reward');
    } else if (action === 'laugh') {
      this.triggerEmote('laugh');
      this.triggerPlayerSmile(4.5);
      npc.emoteKind = 'laugh';
      npc.emoteTimer = 3.2;
      this.notify(`Shared a Laugh!`, `You and ${npc.def.name} are having a gleeful moment.`, 'info');
    } else if (action === 'walk_together') {
      if (this.walkingWithNpcId === npcId) {
        this.stopWalkingWithNpc();
      } else {
        if (npc.benchId) {
          const b = this.setpieces.benches.find((bn) => bn.id === npc.benchId);
          if (b && b.occupiedByNpcId === npcId) b.occupiedByNpcId = null;
          npc.benchId = null;
        }
        this.walkingWithNpcId = npcId;
        npc.state = 'following';
        this.triggerPlayerSmile(4.0);
        this.notify(`Walking Together`, `${npc.def.name} is now strolling alongside you!`, 'reward');
      }
    } else if (action === 'group_photo') {
      // Position NPC right next to the player and launch Photo Mode!
      const sideX = this.playerX + Math.cos(this.playerRotY) * 1.35;
      const sideZ = this.playerZ - Math.sin(this.playerRotY) * 1.35;
      npc.x = sideX;
      npc.z = sideZ;
      npc.rotY = this.playerRotY;
      npc.rig.group.position.set(npc.x, groundHeightAt(npc.x, npc.z), npc.z);
      npc.rig.group.rotation.y = npc.rotY;
      npc.emoteKind = 'wave';
      npc.emoteTimer = 10;
      this.setPaused(false);
      this.callbacks.onTogglePhotoMode?.();
      this.notify('Group Photo Ready!', `Strike a pose beside ${npc.def.name} and snap your keepsake!`, 'reward');
    }

    this.emitSaveChanged();
    this.emitHudSnapshot();
  }

  public stopWalkingWithNpc() {
    if (!this.walkingWithNpcId) return;
    const npc = this.npcs.find((n) => n.def.id === this.walkingWithNpcId);
    if (npc) {
      npc.state = 'walking';
      npc.stateTimer = 4;
      this.notify('Solo Stroll', `${npc.def.name} waves goodbye and continues their day.`, 'info');
    }
    this.walkingWithNpcId = null;
    audioEngine.playSfx('click');
    this.emitHudSnapshot();
  }

  public standUpFromBench() {
    if (!this.sittingBenchId) return;
    this.sittingBenchId = null;
    this.playerY = this.insideHomeId ? HOME_INTERIOR_ORIGIN.y : groundHeightAt(this.playerX, this.playerZ);
    this.playerX += Math.sin(this.playerRotY) * 0.85;
    this.playerZ += Math.cos(this.playerRotY) * 0.85;
    audioEngine.playSfx('click');
    this.emitHudSnapshot();
  }

  public setPhotoMode(active: boolean) {
    this.photoModeActive = active;
    if (active) {
      this.photoModeYaw = this.playerRotY + 0.12;
      this.photoModePitch = 0.18;
      this.photoModeDist = this.insideHomeId ? 3.4 : 4.6;
      this.photoModePose = 'photo';
      this.triggerPlayerSmile(12);
      audioEngine.playSfx('camera');
    } else {
      this.activeEmote = null;
      this.emoteTimer = 0;
    }
    this.emitHudSnapshot();
  }

  public adjustPhotoCamera(dYaw: number, dPitch: number, dDist: number) {
    this.photoModeYaw += dYaw;
    this.photoModePitch = THREE.MathUtils.clamp(this.photoModePitch + dPitch, -0.15, 0.85);
    this.photoModeDist = THREE.MathUtils.clamp(this.photoModeDist + dDist, 2.3, 12.0);
  }

  public setPhotoPose(pose: 'idle' | 'wave' | 'laugh' | 'photo') {
    this.photoModePose = pose;
    this.triggerEmote(pose === 'idle' ? 'photo' : pose);
    this.triggerPlayerSmile(12);
    audioEngine.playSfx('click');
  }

  public recordPhotoTaken() {
    this.save.stats.photosTaken = (this.save.stats.photosTaken || 0) + 1;
    audioEngine.playSfx('camera');
    this.emitSaveChanged();
    persistSaveData(this.save);
  }

  public fastTravelToCoords(x: number, z: number, label: string) {
    if (this.insideHomeId) this.exitHomeInterior();
    if (this.activeVehicle || this.passengerTraffic) this.exitVehicle();
    this.sittingBenchId = null;

    this.playerX = x;
    this.playerZ = z;
    this.playerY = groundHeightAt(x, z);
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.setPaused(false);
    audioEngine.playSfx('spark');
    this.spawnBurst(this.playerX, this.playerY + 1.1, this.playerZ, '#38bdf8', 14);
    this.notify(`Arrived at ${label}`, 'Explore freely — everything is open!', 'info');
    this.emitHudSnapshot();
  }

  private shootBasketball() {
    const bb = this.setpieces.basketball;
    if (bb.active) return;
    bb.active = true;
    bb.t = 0;
    bb.duration = 1.05;
    bb.startX = this.playerX + Math.sin(this.playerRotY) * 0.6;
    bb.startY = this.playerY + 1.55;
    bb.startZ = this.playerZ + Math.cos(this.playerRotY) * 0.6;
    bb.scored = false;
    this.triggerEmote('wave');
    audioEngine.playSfx('basketball');
  }

  private discoverLandmark(landmarkId: string) {
    if (!this.save.discoveredLandmarks) this.save.discoveredLandmarks = [];
    if (this.save.discoveredLandmarks.includes(landmarkId)) return;
    this.save.discoveredLandmarks.push(landmarkId);
    const lm = WORLD_LANDMARKS.find((l) => l.id === landmarkId);
    if (lm) {
      audioEngine.playSfx('celebrate');
      this.notify(`Discovered: ${lm.name}`, lm.description, 'reward');
    }
    this.emitSaveChanged();
    persistSaveData(this.save);
  }

  private updateWorldSetpieces(dt: number) {
    if (!this.setpieces) return;

    // 1. Playground swing & spinning carousel animation
    if (this.playgroundSpinBoost > 0) {
      this.playgroundSpinBoost = Math.max(0, this.playgroundSpinBoost - dt);
    }
    const swingAmp = 0.28 + Math.min(0.45, this.playgroundSpinBoost * 0.08);
    this.setpieces.playgroundSwingPivot.rotation.x = Math.sin(this.elapsedTotal * 2.4) * swingAmp;
    this.setpieces.playgroundCarousel.rotation.y += dt * (0.45 + this.playgroundSpinBoost * 0.55);

    // 2. Smoothly animated swinging gates
    for (const gate of this.setpieces.gates) {
      const targetAngle = gate.isOpen ? Math.PI * 0.52 : 0;
      gate.currentAngle = THREE.MathUtils.damp(gate.currentAngle, targetAngle, 6.5, dt);
      gate.pivot.rotation.y = gate.currentAngle;
    }

    // 3. Parabolic Basketball Shot & Swish Celebration
    const bb = this.setpieces.basketball;
    if (bb.active) {
      bb.t += dt;
      const u = Math.min(1, bb.t / bb.duration);
      const bx = THREE.MathUtils.lerp(bb.startX, bb.hoopX, u);
      const bz = THREE.MathUtils.lerp(bb.startZ, bb.hoopZ, u);
      const arc = Math.sin(u * Math.PI) * 3.1;
      const by = THREE.MathUtils.lerp(bb.startY, bb.hoopY, u) + arc;
      bb.ballMesh.position.set(bx, by, bz);
      bb.ballMesh.rotation.x += dt * 10;

      if (u >= 1 && !bb.scored) {
        bb.scored = true;
        this.save.stats.basketsScored = (this.save.stats.basketsScored || 0) + 1;
        this.triggerPlayerSmile(3.5);
        audioEngine.playSfx('celebrate');
        this.spawnBurst(bb.hoopX, bb.hoopY, bb.hoopZ, '#f97316', 14);
        this.notify('Swish! Basket Scored!', `Downtown Court total: ${this.save.stats.basketsScored} baskets.`, 'reward');
        this.emitSaveChanged();
      }
      if (bb.t >= bb.duration + 0.45) {
        bb.active = false;
        const groundY = groundHeightAt(bb.courtX, bb.courtZ);
        bb.ballMesh.position.set(bb.courtX, groundY + 0.32, bb.courtZ + 1.8);
      }
    }

    // 4. Auto-discover landmarks as the player explores all 6 regions
    if (!this.insideHomeId && this.mode === 'playing') {
      const [fx, fz] = this.getFocusPos();
      for (const lm of WORLD_LANDMARKS) {
        if (this.save.discoveredLandmarks?.includes(lm.id)) continue;
        if (Math.hypot(fx - lm.x, fz - lm.z) < 12) {
          this.discoverLandmark(lm.id);
        }
      }
    }
  }

  public setActiveCompanion(species: CreatureSpecies | null) {
    if (species && !this.save.creatures.some((c) => c.species === species)) return;
    this.save.activeCompanion = species;
    this.refreshCompanionMesh();
    audioEngine.playSfx('befriend');
    this.notify(
      species ? `${CREATURES.find((c) => c.species === species)?.name} Active` : 'Companion Resting',
      species ? 'Your companion is now exploring beside you.' : 'Call them back anytime.',
      'info'
    );
    this.emitSaveChanged();
  }

  public trackAdventure(adventureId: string | null) {
    if (adventureId === null) {
      this.save.trackedAdventureId = null;
      audioEngine.playSfx('click');
      this.emitSaveChanged();
      return;
    }
    const st = this.save.adventures[adventureId];
    if (!st) return;
    if (st.status === 'available') st.status = 'active';
    this.save.trackedAdventureId = adventureId;
    audioEngine.playSfx('click');
    const def = ADVENTURES.find((m) => m.id === adventureId);
    if (def) this.notify(`Waypoint Set: ${def.title}`, def.objectiveText, 'info');
    this.emitSaveChanged();
  }

  public startActivity(type: 'delivery' | 'taxi' | 'bus' | 'race' | 'photo') {
    if (type === 'delivery') {
      this.activeActivity = {
        id: `act_${Date.now()}`,
        type: 'delivery',
        title: 'Sunny Cafe Scenic Run',
        targetX: 0,
        targetZ: 122,
        targetLabel: 'Coastal Town Pier Entrance',
        timeLeft: 95,
        maxTime: 95,
      };
    } else if (type === 'taxi') {
      const destinations = [
        { x: CREATIVE_WORLD_LANDMARK.spawnX, z: CREATIVE_WORLD_LANDMARK.spawnZ, label: 'Jacky Gleeful Creative World' },
        { x: -108, z: 4, label: 'Green Valley Village' },
        { x: 96, z: 6, label: 'Enchanted Forest Gate' },
        { x: -16, z: -108, label: 'Mountain Region Overlook' },
        { x: 0, z: 112, label: 'Coastal Promenade' },
      ];
      const pick = destinations[Math.floor(Math.random() * destinations.length)];
      this.activeActivity = {
        id: `act_${Date.now()}`,
        type: 'taxi',
        title: `Scenic Taxi Drive: ${pick.label}`,
        targetX: pick.x,
        targetZ: pick.z,
        targetLabel: pick.label,
        timeLeft: 95,
        maxTime: 95,
      };
    } else if (type === 'bus') {
      const stops = [
        { x: 48, z: 48, label: 'Stop 1: Creative World Junction' },
        { x: 48, z: -48, label: 'Stop 2: Northeast Boulevard' },
        { x: -48, z: -48, label: 'Stop 3: Skyline Lofts' },
        { x: -48, z: 48, label: 'Stop 4: Gleeful Hospital' },
      ];
      this.activeActivity = {
        id: `bus_${Date.now()}`,
        type: 'bus',
        title: 'Gleeful City Scenic Bus Loop',
        targetX: stops[0].x,
        targetZ: stops[0].z,
        targetLabel: stops[0].label,
        timeLeft: 140,
        maxTime: 140,
        checkpoints: stops,
        currentCheckpoint: 0,
      };
    } else if (type === 'photo') {
      const landmarks = [
        { x: CREATIVE_WORLD_LANDMARK.photoSpotX, z: CREATIVE_WORLD_LANDMARK.photoSpotZ, label: 'Photo 1: Jacky Gleeful World Arch' },
        { x: 0, z: 148, label: 'Photo 2: Coastal Town Pier' },
        { x: -108, z: 16, label: 'Photo 3: Green Valley Gardens' },
      ];
      this.activeActivity = {
        id: `photo_${Date.now()}`,
        type: 'photo',
        title: 'Scenic Photo Sightseeing Walk',
        targetX: landmarks[0].x,
        targetZ: landmarks[0].z,
        targetLabel: landmarks[0].label,
        timeLeft: 240,
        maxTime: 240,
        checkpoints: landmarks,
        currentCheckpoint: 0,
      };
    } else {
      const checkpoints = [
        { x: 48, z: 0 },
        { x: 48, z: -48 },
        { x: -48, z: -48 },
        { x: -48, z: 48 },
        { x: 0, z: 48 },
      ];
      this.activeActivity = {
        id: `race_${Date.now()}`,
        type: 'race',
        title: 'Gleeful City Street Time Trial',
        targetX: checkpoints[0].x,
        targetZ: checkpoints[0].z,
        targetLabel: 'Checkpoint 1 / 5',
        timeLeft: 80,
        maxTime: 80,
        checkpoints,
        currentCheckpoint: 0,
      };
    }
    audioEngine.playSfx('enter_car');
    this.notify(this.activeActivity.title, `Follow the cyan beacon to ${this.activeActivity.targetLabel}!`, 'info');
    this.setPaused(false);
  }

  public cancelActivity() {
    this.activeActivity = null;
    this.activityBeaconMesh.visible = false;
    this.emitHudSnapshot();
  }

  public manualSave(): boolean {
    this.saveCurrentPosition();
    const ok = persistSaveData(this.save);
    if (ok) {
      audioEngine.playSfx('spark');
      this.notify('World Saved', 'Your homes, outfits, friends, and settings are backed up.', 'info');
    }
    return ok;
  }

  // ==================== INTERNAL GAMEPLAY MECHANICS ====================

  private positionPlayerInVehicle(
    vehX: number,
    vehY: number,
    vehZ: number,
    vehRotY: number,
    vehRollZ: number,
    vehType: VehicleType,
    isPassenger: boolean,
    steer = 0
  ) {
    this.playerRig.group.visible = this.cameraView !== 'cockpit';
    this.activeDriveSteer = steer;
    let lx = 0;
    let ly = -0.02;
    let lz = -0.06;
    let seatScale = 1.0;

    if (vehType === 'bicycle') {
      lx = 0;
      ly = 0.44;
      lz = -0.22;
      seatScale = 1.0;
    } else if (vehType === 'scooter') {
      lx = 0;
      ly = 0.36;
      lz = -0.22;
      seatScale = 1.0;
    } else if (vehType === 'motorcycle') {
      lx = 0;
      ly = 0.44;
      lz = -0.22;
      seatScale = 1.0;
    } else if (vehType === 'rickshaw') {
      lx = 0;
      ly = 0.08;
      lz = isPassenger ? -0.46 : 0.28;
      seatScale = 0.80;
    } else if (vehType === 'boat') {
      lx = 0;
      ly = 0.28;
      lz = -0.28;
      seatScale = 1.0;
    } else if (vehType === 'tractor') {
      lx = 0;
      ly = 0.24;
      lz = -0.75;
      seatScale = 0.86;
    } else if (vehType === 'bus') {
      lx = isPassenger ? -0.52 : 0.48;
      ly = 0.44;
      lz = isPassenger ? 0.6 : 2.55;
      seatScale = 0.92;
    } else if (vehType === 'truck') {
      lx = isPassenger ? -0.38 : 0.38;
      ly = 0.09;
      lz = 0.54;
      seatScale = 0.80;
    } else if (vehType === 'suv') {
      lx = isPassenger ? -0.42 : 0.42;
      ly = 0.12;
      lz = 0.04;
      seatScale = 0.82;
    } else if (vehType === 'sports') {
      lx = isPassenger ? -0.38 : 0.38;
      ly = -0.09;
      lz = -0.14;
      seatScale = 0.70;
    } else if (vehType === 'supercar') {
      lx = isPassenger ? -0.38 : 0.38;
      ly = -0.14;
      lz = -0.14;
      seatScale = 0.68;
    } else if (vehType === 'ambulance' || vehType === 'delivery') {
      lx = isPassenger ? -0.38 : 0.38;
      ly = 0.16;
      lz = 0.82;
      seatScale = 0.82;
    } else if (vehType === 'fire_truck') {
      lx = isPassenger ? -0.46 : 0.46;
      ly = 0.56;
      lz = 1.95;
      seatScale = 0.88;
    } else if (vehType === 'excavator') {
      lx = 0;
      ly = 0.68;
      lz = 0.1;
      seatScale = 0.86;
    } else if (vehType === 'luxury') {
      lx = isPassenger ? -0.40 : 0.40;
      ly = -0.01;
      lz = isPassenger ? -0.52 : 0.08;
      seatScale = 0.78;
    } else {
      // sedan, hatchback, taxi, police
      lx = isPassenger ? -0.38 : 0.38;
      ly = -0.02;
      lz = -0.06;
      seatScale = 0.76;
    }

    const sinY = Math.sin(vehRotY);
    const cosY = Math.cos(vehRotY);
    const wx = vehX + lx * cosY + lz * sinY;
    const wy = vehY + ly;
    const wz = vehZ - lx * sinY + lz * cosY;

    // Height-compensated seating scale guarantees 0 roof clips for ALL character heights (0.90..1.10) & hair!
    const heightCompScale = seatScale / (this.playerRig.appliedHeightScale || 1);
    this.playerRig.group.scale.setScalar(heightCompScale);

    if (this.vehicleTransitionTimer > 0) {
      const t = 1 - Math.min(1, this.vehicleTransitionTimer / 0.22);
      const ease = t * t * (3 - 2 * t);
      this.playerRig.group.position.set(
        THREE.MathUtils.lerp(this.vehicleTransitionFrom.x, wx, ease),
        THREE.MathUtils.lerp(this.vehicleTransitionFrom.y, wy, ease),
        THREE.MathUtils.lerp(this.vehicleTransitionFrom.z, wz, ease)
      );
    } else {
      this.playerRig.group.position.set(wx, wy, wz);
    }
    this.playerRig.group.rotation.set(0, vehRotY, vehRollZ);
    this.playerRig.torsoGroup.rotation.set(0, 0, 0);
    this.playerRig.bodyRoot.position.y = 0;
    this.playerRig.handPropContainer.visible = false;
    this.playerRig.phoneProp.visible = false;
    this.activeEmote = null;
    this.emoteTimer = 0;

    // Seated driving / passenger pose
    const isTwoWheeler = vehType === 'bicycle' || vehType === 'scooter' || vehType === 'motorcycle';
    this.playerRig.leftLeg.rotation.x = isTwoWheeler ? -0.92 : -1.25;
    this.playerRig.rightLeg.rotation.x = isTwoWheeler ? -0.92 : -1.25;
    this.playerRig.leftArm.rotation.x = isPassenger ? -0.42 : isTwoWheeler ? -1.05 : -0.92;
    this.playerRig.rightArm.rotation.x = isPassenger ? -0.42 : isTwoWheeler ? -1.05 : -0.92;
    this.playerRig.leftArm.rotation.z = 0;
    this.playerRig.rightArm.rotation.z = 0;
    this.playerHeadTargetYaw = isPassenger
      ? Math.sin(this.elapsedTotal * 0.75) * 0.24
      : THREE.MathUtils.clamp(steer * 0.28, -0.32, 0.32);
    this.playerHeadTargetPitch = isPassenger ? -0.02 : 0.015;
  }

  private enterVehicle(veh: WorldVehicle) {
    this.vehicleTransitionFrom.set(this.playerX, this.playerY, this.playerZ);
    this.vehicleTransitionTimer = 0.22;
    this.activeVehicle = veh;
    this.passengerTraffic = null;
    this.camYaw = veh.rotY + Math.PI;
    const spec = VEHICLES.find((v) => v.id === veh.specId);
    this.positionPlayerInVehicle(veh.x, veh.y, veh.z, veh.rotY, 0, spec?.type || 'sedan', false, 0);
    if (spec?.type !== 'bicycle') {
      veh.engineOn = true;
      audioEngine.playSfx('engine_start');
    } else {
      audioEngine.playSfx('enter_car');
    }
    audioEngine.enterVehicle(getRegionAt(veh.x, veh.z), this.save.timeOfDay, 0);
    const trackName = audioEngine.getCurrentDrivingTrackName();
    this.notify(
      `Driving ${spec?.name || 'Vehicle'}`,
      trackName ? `♪ ${trackName} · C Camera · I Engine · H Horn · F Exit` : 'WASD Drive · C Camera · H Horn · F Exit',
      'info'
    );
    this.emitHudSnapshot();
  }

  private boardTrafficAsPassenger(tv: TrafficVehicle) {
    this.vehicleTransitionFrom.set(this.playerX, this.playerY, this.playerZ);
    this.vehicleTransitionTimer = 0.22;
    this.passengerTraffic = tv;
    this.activeVehicle = null;
    this.camYaw = tv.rotY + Math.PI;
    this.positionPlayerInVehicle(tv.x, tv.y, tv.z, tv.rotY, 0, tv.type, true, 0);
    audioEngine.playSfx('enter_car');
    audioEngine.enterVehicle(getRegionAt(tv.x, tv.z), this.save.timeOfDay, 0.35);
    this.unlockMemory('ach_passenger');
    const trackName = audioEngine.getCurrentDrivingTrackName();
    this.notify(
      `Passenger aboard ${tv.name}`,
      trackName ? `Relax & enjoy ♪ ${trackName} · C Camera · F / G Hop Off` : 'Enjoy the scenic city ride · F / G Hop Off',
      'info'
    );
    this.emitHudSnapshot();
  }

  private resetPlayerStandingPose() {
    this.playerRig.group.scale.setScalar(1);
    this.playerRig.group.rotation.set(0, this.playerRotY, 0);
    this.playerRig.torsoGroup.rotation.set(0, 0, 0);
    this.playerRig.bodyRoot.position.y = 0;
    this.playerRig.handPropContainer.visible = true;
    this.playerRig.leftLeg.rotation.x = 0;
    this.playerRig.rightLeg.rotation.x = 0;
    this.playerRig.leftArm.rotation.x = 0;
    this.playerRig.rightArm.rotation.x = 0;
    this.playerRig.leftArm.rotation.z = 0;
    this.playerRig.rightArm.rotation.z = 0;
    this.playerRig.headGroup.rotation.set(0, 0, 0);
    this.playerHeadTargetYaw = 0;
    this.playerHeadTargetPitch = 0;
    this.activeDriveSteer = 0;
    this.playerRig.group.visible = true;
  }

  private exitVehicle() {
    if (this.passengerTraffic) {
      const tv = this.passengerTraffic;
      this.passengerTraffic = null;
      const exitX = tv.x + Math.cos(tv.rotY) * 3.1;
      const exitZ = tv.z - Math.sin(tv.rotY) * 3.1;
      const safe = this.resolveStaticCollisions(exitX, exitZ, 0.6);
      this.playerX = safe.x;
      this.playerZ = safe.z;
      this.playerY = groundHeightAt(safe.x, safe.z);
      this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.resetPlayerStandingPose();
      if (this.cameraView === 'cockpit') this.cameraView = 'chase';
      audioEngine.exitVehicle();
      audioEngine.playSfx('click');
      this.emitHudSnapshot();
      return;
    }

    if (!this.activeVehicle) return;
    const veh = this.activeVehicle;
    veh.speed = 0;
    this.activeVehicle = null;
    if (veh.waterOnly) {
      this.playerX = 0;
      this.playerZ = 148;
      this.playerY = groundHeightAt(0, 148);
    } else {
      const exitX = veh.x + Math.cos(veh.rotY) * 2.5;
      const exitZ = veh.z - Math.sin(veh.rotY) * 2.5;
      const safe = this.resolveStaticCollisions(exitX, exitZ, 0.6);
      this.playerX = safe.x;
      this.playerZ = safe.z;
      this.playerY = groundHeightAt(safe.x, safe.z);
    }
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.resetPlayerStandingPose();
    if (this.cameraView === 'cockpit') this.cameraView = 'chase';
    audioEngine.exitVehicle();
    audioEngine.playSfx('click');
    this.emitHudSnapshot();
  }

  private harvestResource(node: ResourceNode) {
    if (node.respawnTimer > 0) return;
    node.hp -= 1;
    node.shakeTimer = 0.25;
    audioEngine.playSfx('chop');
    const particleColor = node.kind === 'crystal' ? '#c084fc' : node.kind === 'stone' ? '#94a3b8' : '#b45309';
    this.spawnBurst(node.x, groundHeightAt(node.x, node.z) + 1.4, node.z, particleColor, 8);

    if (node.hp <= 0) {
      node.mesh.visible = false;
      node.respawnTimer = 42;
      if (node.kind === 'tree') {
        const bonus = this.save.activeCompanion === 'mossling' ? 1 : 0;
        this.addItem('wood', 2 + bonus);
        this.save.stats.treesChopped += 1;
        this.notify(`+${2 + bonus} Timber Wood`, 'Fresh wood gathered for your keepsake backpack.', 'reward');
        if (this.save.stats.treesChopped >= 5) this.unlockMemory('ach_lumberjack');
      } else if (node.kind === 'stone') {
        this.addItem('stone', 2);
        this.notify('+2 Alpine Stone', 'Collected mountain stone.', 'reward');
      } else {
        this.addItem('crystal', 1);
        this.notify('+1 Glow Crystal', 'Collected radiant enchanted crystal.', 'reward');
      }
      this.emitSaveChanged();
    }
  }

  private openChest(chest: WorldChest) {
    chest.opened = true;
    if (!this.save.openedChests.includes(chest.id)) {
      this.save.openedChests.push(chest.id);
    }
    this.scene.remove(chest.mesh);
    chest.mesh = buildTreasureChestModel(true);
    chest.mesh.position.set(chest.x, groundHeightAt(chest.x, chest.z), chest.z);
    this.scene.add(chest.mesh);

    this.addItem(chest.itemId, chest.itemQty);
    this.advanceAdventure('m_crystal_treasure', 1);
    this.triggerPlayerSmile(4.2);
    audioEngine.playSfx('celebrate');
    this.spawnBurst(chest.x, groundHeightAt(chest.x, chest.z) + 1.1, chest.z, '#facc15', 22);
    this.notify(
      'Discovery Chest Opened!',
      `Found ${chest.itemQty}× ${ITEMS[chest.itemId]?.name || chest.itemId}!`,
      'reward'
    );
    this.emitSaveChanged();
    persistSaveData(this.save);
  }

  private befriendCreature(species: CreatureSpecies) {
    const def = CREATURES.find((c) => c.species === species);
    if (!def) return;
    this.triggerPlayerSmile(4.5);
    const existing = this.save.creatures.find((c) => c.species === species);
    if (existing) {
      existing.friendship = Math.min(100, existing.friendship + 15);
      this.save.activeCompanion = species;
      this.refreshCompanionMesh();
      audioEngine.playSfx('befriend');
      this.notify(`${def.name} Loves You!`, `Friendship ${existing.friendship}% · Now traveling with you.`, 'reward');
    } else {
      this.save.creatures.push({ species, nickname: def.name, friendship: 45 });
      this.save.activeCompanion = species;
      this.refreshCompanionMesh();
      this.advanceAdventure('m_befriend_creature', 1);
      this.unlockMemory('ach_creature_friend');
      audioEngine.playSfx('befriend');
      this.spawnBurst(this.playerX, this.playerY + 1.2, this.playerZ, def.color, 18);
      this.notify(`Befriended ${def.name}!`, `${def.ability}: ${def.abilityDescription}`, 'achievement');
    }
    this.emitSaveChanged();
    persistSaveData(this.save);
  }

  private interactFarmPlot(plotId: string) {
    const plot = this.save.farmPlots.find((p) => p.id === plotId);
    if (!plot) return;

    if (!plot.cropId) {
      // Seeds are free—plant golden wheat if in pack, else berry seeds (always freely available!)
      const seedId = (this.save.inventory.seed_goldwheat || 0) > 0 ? 'seed_goldwheat' : 'seed_berry';
      if ((this.save.inventory[seedId] || 0) > 0) {
        this.save.inventory[seedId] -= 1;
        if (this.save.inventory[seedId] <= 0) delete this.save.inventory[seedId];
      }
      plot.cropId = seedId;
      plot.watered = false;
      plot.growth = 15;
      audioEngine.playSfx('chop');
      this.notify('Seeds Planted', `Planted ${ITEMS[seedId].name}. Press E again to water!`, 'info');
    } else if (plot.growth >= 100) {
      const harvestId = plot.cropId === 'seed_goldwheat' ? 'gold_wheat' : 'gleeful_berry';
      this.addItem(harvestId, 2);
      this.save.stats.cropsHarvested += 1;
      plot.cropId = null;
      plot.watered = false;
      plot.growth = 0;
      audioEngine.playSfx('spark');
      this.spawnBurst(plot.x, groundHeightAt(plot.x, plot.z) + 0.8, plot.z, '#facc15', 12);
      this.notify('Harvested!', `+2× ${ITEMS[harvestId].name} added to your backpack.`, 'reward');
    } else if (!plot.watered) {
      plot.watered = true;
      plot.growth = Math.min(100, plot.growth + 25);
      audioEngine.playSfx('splash');
      this.spawnBurst(plot.x, groundHeightAt(plot.x, plot.z) + 0.6, plot.z, '#38bdf8', 10);
      this.notify('Crop Watered', 'Growth accelerated!', 'info');
    } else {
      this.notify('Growing Nicely', `Crop is ${Math.floor(plot.growth)}% grown.`, 'info');
    }
    this.refreshFarmVisuals();
    this.emitSaveChanged();
  }

  private startFishing() {
    this.fishingActive = true;
    this.fishingCursor = 0.1;
    this.fishingDir = 1;
    const bonus = this.save.activeCompanion === 'tidepup' ? 0.08 : 0;
    this.fishingSweetStart = 0.36 - bonus;
    this.fishingSweetEnd = 0.64 + bonus;
    audioEngine.playSfx('splash');
  }

  public resolveFishingReel() {
    if (!this.fishingActive) return;
    this.fishingActive = false;
    if (this.fishingCursor >= this.fishingSweetStart && this.fishingCursor <= this.fishingSweetEnd) {
      const roll = Math.random();
      const fishId = roll > 0.84 ? 'fish_starfin' : roll > 0.48 ? 'fish_koi' : 'fish_perch';
      this.addItem(fishId, 1);
      this.save.stats.fishCaught += 1;
      this.advanceAdventure('m_coastal_catch', 1);
      if (this.save.stats.fishCaught >= 3) this.unlockMemory('ach_angler');
      audioEngine.playSfx('spark');
      this.spawnBurst(this.playerX, this.playerY + 1.2, this.playerZ + 2, '#38bdf8', 16);
      this.notify('Great Catch!', `Reeled in ${ITEMS[fishId].name}!`, 'reward');
      this.emitSaveChanged();
    } else {
      audioEngine.playSfx('splash');
      this.notify('Got Away!', 'Press E when the marker enters the glowing blue zone.', 'warning');
    }
  }

  private addItem(itemId: string, qty: number) {
    this.save.inventory[itemId] = (this.save.inventory[itemId] || 0) + qty;
  }

  private advanceAdventure(adventureId: string, delta: number) {
    const def = ADVENTURES.find((m) => m.id === adventureId);
    const st = this.save.adventures[adventureId];
    if (!def || !st || st.status === 'completed') return;
    if (st.status === 'available') st.status = 'active';
    st.progress = Math.min(def.targetCount, st.progress + delta);
    if (st.progress >= def.targetCount) {
      st.status = 'completed';
      audioEngine.playSfx('celebrate');
      this.notify(`Adventure Complete: ${def.title}`, 'Another wonderful memory in Gleeful World!', 'achievement');
      if (this.save.trackedAdventureId === adventureId) {
        this.save.trackedAdventureId = null;
      }
      persistSaveData(this.save);
    }
  }

  private unlockMemory(id: string) {
    if (this.save.achievements.includes(id)) return;
    const def = MEMORIES.find((a) => a.id === id);
    if (!def) return;
    this.save.achievements.push(id);
    audioEngine.playSfx('celebrate');
    this.notify(`Memory Recorded: ${def.title}`, def.description, 'achievement');
  }

  private discoverRegion(region: RegionId) {
    if (!this.save.discoveredRegions.includes(region)) {
      this.save.discoveredRegions.push(region);
      this.notify(`Discovered ${REGIONS[region].name}`, REGIONS[region].subtitle, 'reward');
      if (this.save.discoveredRegions.length >= 3) this.unlockMemory('ach_first_steps');
      if (this.save.discoveredRegions.length >= 6) this.unlockMemory('ach_all_regions');
      this.emitSaveChanged();
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: string, count: number) {
    const geo = new THREE.OctahedronGeometry(0.14, 0);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 90) break;
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 4.5;
      this.particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 2.5 + Math.random() * 4,
        vz: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3,
      });
    }
  }

  private notify(title: string, subtitle: string | undefined, tone: ToastMessage['tone']) {
    this.callbacks.onToast({
      id: `${Date.now()}_${Math.random()}`,
      title,
      subtitle,
      tone,
    });
  }

  private saveCurrentPosition() {
    this.save.position = {
      x: Number(this.playerX.toFixed(2)),
      y: Number(this.playerY.toFixed(2)),
      z: Number(this.playerZ.toFixed(2)),
      rotY: Number(this.playerRotY.toFixed(3)),
    };
  }

  private emitSaveChanged() {
    this.callbacks.onSaveChanged({ ...this.save });
  }

  // ==================== INPUT LISTENERS ====================

  private onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

    const code = e.code;
    this.keys.add(code);

    if (code === 'Escape') {
      if (this.mode === 'playing' || this.mode === 'paused') {
        e.preventDefault();
        if (this.callbacks.onTogglePause) {
          this.callbacks.onTogglePause();
        } else {
          this.callbacks.onToggleSmartMenu();
        }
      }
      return;
    }

    if (code === 'Tab') {
      if (this.mode === 'playing' || this.mode === 'paused') {
        e.preventDefault();
        this.callbacks.onToggleSmartMenu();
      }
      return;
    }

    if (this.mode !== 'playing') return;

    if (code === 'KeyE') {
      e.preventDefault();
      this.triggerInteract();
    } else if (code === 'Space') {
      e.preventDefault();
      if (this.activeVehicle) {
        // Handbrake handled continuously in updateVehicleDriving
        return;
      }
      if (this.fishingActive) {
        this.resolveFishingReel();
      } else if (this.currentPrompt && this.currentPrompt.type !== 'vehicle' && this.currentPrompt.type !== 'passenger') {
        this.triggerInteract();
      } else {
        this.triggerJump();
      }
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      this.triggerDash();
    } else if (code === 'KeyF') {
      this.triggerVehicleToggle();
    } else if (code === 'KeyG') {
      this.triggerPassengerToggle();
    } else if (code === 'KeyI') {
      this.toggleEngine();
    } else if (code === 'KeyR') {
      if (this.activeVehicle) this.repairActiveVehicle();
    } else if (code === 'KeyH') {
      this.triggerHorn();
    } else if (code === 'KeyL') {
      this.toggleHeadlights();
    } else if (code === 'KeyC') {
      this.cycleCameraView();
    } else if (code === 'KeyN') {
      if (this.activeVehicle || this.passengerTraffic) this.nextDrivingTrack();
    } else if (code === 'KeyP') {
      e.preventDefault();
      this.callbacks.onTogglePhotoMode?.();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.mode !== 'playing') return;
    if (e.target !== this.renderer.domElement) return;
    audioEngine.unlock();
    this.isDraggingCamera = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDraggingCamera || this.mode !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.rotateCameraBy(dx, dy);
  };

  private onPointerUp = () => {
    this.isDraggingCamera = false;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.mode !== 'playing') return;
    this.camDistance = THREE.MathUtils.clamp(this.camDistance + e.deltaY * 0.008, 5.2, 20);
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebGLContextLost?.();
  };

  private onContextRestored = () => {
    this.callbacks.onWebGLContextRestored?.();
  };

  private bindInputs() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  // ==================== COLLISION RESOLUTION ====================

  private resolveStaticCollisions(x: number, z: number, radius: number): { x: number; z: number; hit: boolean } {
    let nx = THREE.MathUtils.clamp(x, -WORLD_PLAY_LIMIT, WORLD_PLAY_LIMIT);
    let nz = THREE.MathUtils.clamp(z, -WORLD_PLAY_LIMIT, WORLD_PLAY_LIMIT);
    let hit = false;

    for (let i = 0; i < this.colliders.length; i++) {
      const b = this.colliders[i];
      const dx = nx - b.x;
      const dz = nz - b.z;
      const ox = b.hw + radius - Math.abs(dx);
      const oz = b.hd + radius - Math.abs(dz);
      if (ox > 0 && oz > 0) {
        hit = true;
        if (ox < oz) nx += dx >= 0 ? ox : -ox;
        else nz += dz >= 0 ? oz : -oz;
      }
    }

    for (let i = 0; i < this.resources.length; i++) {
      const r = this.resources[i];
      if (r.respawnTimer > 0) continue;
      const minD = (r.kind === 'tree' ? 0.65 : 0.95) + radius;
      const dx = nx - r.x;
      const dz = nz - r.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = minD - d;
        nx += (dx / d) * push;
        nz += (dz / d) * push;
        hit = true;
      }
    }

    return { x: nx, z: nz, hit };
  }

  // ==================== MAIN SIMULATION LOOP ====================

  private startLoop() {
    this.clock.start();
    this.lastRenderTimeMs = performance.now();
    const tick = () => {
      if (this.disposed) return;

      // Respect player's Frame-Rate Preference (30 FPS / 60 FPS / Unlimited) smoothly
      const fpsPref = this.save.settings.graphics?.frameRate ?? 60;
      const nowMs = performance.now();
      if (!this.isSoftwareGl && fpsPref !== 'unlimited') {
        const minInterval = fpsPref === 30 ? 31.5 : 15.2;
        if (nowMs - this.lastRenderTimeMs < minInterval) {
          this.frameId = requestAnimationFrame(tick);
          return;
        }
      }
      this.lastRenderTimeMs = nowMs;

      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      this.elapsedTotal += dt;

      this.updateDayNightAndWeather(dt);
      this.updateTraffic(dt);
      this.updateNpcs(dt);
      this.updateWildCreatures(dt);
      this.updateWorldSetpieces(dt);
      this.updateParticles(dt);

      // Gentle spin on Jacky Gleeful Creative World sculptures & fountain gem
      for (let i = 0; i < this.creativeSpinners.length; i++) {
        this.creativeSpinners[i].rotation.y += dt * 0.95;
      }

      if (this.mode === 'playing') {
        this.updatePlaying(dt);
      } else {
        this.playerHeadTargetYaw = Math.sin(this.elapsedTotal * 1.15) * 0.14;
        this.playerHeadTargetPitch =
          this.playerExpression === 'talking'
            ? Math.sin(this.elapsedTotal * 2.7) * 0.035
            : Math.sin(this.elapsedTotal * 0.85) * 0.02;
      }

      this.updatePlayerFaceAndHead(dt);
      this.updateCamera(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private getFocusPos(): [number, number] {
    if (this.activeVehicle) return [this.activeVehicle.x, this.activeVehicle.z];
    if (this.passengerTraffic) return [this.passengerTraffic.x, this.passengerTraffic.z];
    return [this.playerX, this.playerZ];
  }

  private updateDayNightAndWeather(dt: number) {
    if (this.mode === 'playing' || this.mode === 'title') {
      this.save.timeOfDay = (this.save.timeOfDay + dt * 0.045) % 24;
    }

    const hour = this.save.timeOfDay;
    const sunAngle = ((hour - 6) / 24) * Math.PI * 2;
    const sunHeight = Math.sin(sunAngle);
    const dayFactor = THREE.MathUtils.clamp((sunHeight + 0.15) / 0.55, 0, 1);
    const nightFactor = THREE.MathUtils.clamp(1 - dayFactor * 1.35, 0, 1);
    const sunsetFactor =
      Math.exp(-Math.pow((hour - 18.1) / 1.9, 2)) + Math.exp(-Math.pow((hour - 6.3) / 1.8, 2));

    const [focusX, focusZ] = this.getFocusPos();

    // Texel-snapped directional shadow target eliminates shadow edge crawling/shimmering during motion!
    const texelWorld = (this.currentShadowFrustum * 2) / Math.max(512, this.currentShadowMapSize);
    const snapX = Math.round(focusX / texelWorld) * texelWorld;
    const snapZ = Math.round(focusZ / texelWorld) * texelWorld;

    const sunOffX = Math.cos(sunAngle) * 78;
    const sunOffY = Math.max(15, sunHeight * 92);
    const sunOffZ = 38;
    this.sunLight.position.set(snapX + sunOffX, sunOffY, snapZ + sunOffZ);
    this.sunLight.target.position.set(snapX, 0, snapZ);
    this.sunLight.target.updateMatrixWorld();

    // Update sky dome uniforms (solar disc, rays, stars, moon)
    this.skySystem.skyMesh.position.set(focusX, 0, focusZ);
    this.skySystem.uniforms.sunDir.value.set(Math.cos(sunAngle), sunHeight, 0.46).normalize();
    this.skySystem.uniforms.nightFactor.value = nightFactor;
    this.skySystem.uniforms.goldenFactor.value = THREE.MathUtils.clamp(sunsetFactor, 0, 1);
    this.skySystem.uniforms.uTime.value = this.elapsedTotal;

    const activeRegion = this.mode === 'title' ? this.previewRegionId : getRegionAt(focusX, focusZ);
    const isShadow = activeRegion === 'shadow_forest';
    const weather = this.save.weather;
    const stormDim =
      weather === 'storm' ? 0.54 : weather === 'rain' ? 0.76 : weather === 'cloudy' || weather === 'fog' ? 0.82 : 1.0;

    // Sky gradient dome colors (vivid sunlit sky by day, rich golden hour at dawn/dusk, deep indigo-starry night)
    const skyTop = _colorA.set('#081024');
    _colorB.set(isShadow ? '#271e45' : weather === 'storm' ? '#3d4c61' : weather === 'cloudy' || weather === 'rain' ? '#586c87' : '#227ae0');
    skyTop.lerp(_colorB, dayFactor);
    if (sunsetFactor > 0.04 && !isShadow) skyTop.lerp(_colorB.set('#4c1d95'), sunsetFactor * 0.48);
    this.skySystem.uniforms.topColor.value.copy(skyTop);

    const skyMid = _colorA.set('#142147');
    _colorB.set(isShadow ? '#382a5d' : weather === 'storm' ? '#516278' : weather === 'cloudy' || weather === 'rain' ? '#7b8fa6' : '#7ac8f8');
    skyMid.lerp(_colorB, dayFactor);
    if (sunsetFactor > 0.04 && !isShadow) skyMid.lerp(_colorB.set('#fb923c'), sunsetFactor * 0.62);
    this.skySystem.uniforms.midColor.value.copy(skyMid);

    const skyHorizon = _colorA.set('#1b1a42');
    _colorB.set(isShadow ? '#3f3063' : weather === 'storm' ? '#64748b' : weather === 'cloudy' || weather === 'rain' ? '#94a3b8' : '#d8f2ff');
    skyHorizon.lerp(_colorB, dayFactor);
    if (sunsetFactor > 0.04 && !isShadow) skyHorizon.lerp(_colorB.set('#fdba74'), sunsetFactor * 0.68);

    if (weather === 'storm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 7 + Math.random() * 10;
        this.lightningFlash = 1.0;
        audioEngine.playSfx('thunder');
      }
      if (this.lightningFlash > 0) {
        this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);
        skyHorizon.lerp(_colorB.set('#e2e8f0'), this.lightningFlash * 0.65);
      }
    }

    this.skySystem.uniforms.bottomColor.value.copy(skyHorizon);
    (this.scene.background as THREE.Color).copy(skyHorizon);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.copy(skyHorizon);
    const baseFogDensity =
      weather === 'fog' ? 0.0135 : isShadow ? 0.008 : weather === 'storm' ? 0.0068 : weather === 'rain' ? 0.0046 : 0.0024;
    fog.density = THREE.MathUtils.damp(fog.density, baseFogDensity * this.currentFogScale, 2.5, dt);

    // Dynamic cloud tinting (golden amber at sunset, sunlit white at noon, stormy slate in rain, moonlit indigo at night)
    const cloudCol = _colorA.set('#334155').lerp(_colorB.set('#ffffff'), dayFactor);
    if (sunsetFactor > 0.08 && !isShadow) cloudCol.lerp(_colorB.set('#fed7aa'), sunsetFactor * 0.58);
    if (weather === 'storm' || weather === 'rain') cloudCol.lerp(_colorB.set('#64748b'), weather === 'storm' ? 0.62 : 0.35);
    this.skySystem.cloudMaterial.color.copy(cloudCol);
    this.skySystem.cloudMaterial.emissive.copy(sunsetFactor > 0.2 ? _colorB.set('#fb923c') : _colorB.set('#cbd5e1'));
    this.skySystem.cloudMaterial.emissiveIntensity = 0.1 + dayFactor * 0.14 + sunsetFactor * 0.18;

    this.envAmbienceAccum += dt;
    if (this.envAmbienceAccum >= 0.4) {
      this.envAmbienceAccum = 0;
      audioEngine.updateEnvironmentAmbience(weather, activeRegion);
    }

    // Drift clouds peacefully across the sky (faster in rain/storm)
    const windSpeedMult = weather === 'storm' ? 2.4 : weather === 'rain' ? 1.55 : 1.0;
    for (let i = 0; i < this.skySystem.clouds.length; i++) {
      const c = this.skySystem.clouds[i];
      c.mesh.position.x += c.speed * windSpeedMult * dt;
      if (c.mesh.position.x > 220) c.mesh.position.x = -220;
      c.mesh.position.y = c.baseY + Math.sin(this.elapsedTotal * 0.4 + i) * 0.5;
    }

    // GPU foliage wind sway uniform update
    GLOBAL_FOLIAGE_WIND_UNIFORMS.uWindTime.value = this.elapsedTotal;
    const targetWind = weather === 'storm' ? 0.38 : weather === 'rain' ? 0.25 : 0.14;
    GLOBAL_FOLIAGE_WIND_UNIFORMS.uWindStrength.value = THREE.MathUtils.damp(
      GLOBAL_FOLIAGE_WIND_UNIFORMS.uWindStrength.value,
      targetWind,
      2.2,
      dt
    );

    // Rich dynamic sunlight, golden-hour warmth & cool moonlight
    this.sunLight.intensity = (0.36 + dayFactor * 1.48) * stormDim + this.lightningFlash * 1.4;
    _colorA.set('#93c5fd').lerp(_colorB.set('#fff6e2'), dayFactor);
    if (sunsetFactor > 0.1) _colorA.lerp(_colorB.set('#ffb067'), THREE.MathUtils.clamp(sunsetFactor * 0.85, 0, 0.85));
    this.sunLight.color.copy(_colorA);
    this.skySystem.uniforms.sunColor.value.copy(_colorA);
    this.hemiLight.intensity = (0.4 + dayFactor * 0.54) * stormDim;
    this.hemiLight.color.copy(skyMid);
    this.fillLight.intensity = (0.24 + dayFactor * 0.24) * stormDim;

    // Subtle tone-mapping exposure adaptation for crisp daylight and clear, readable night exploration
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.04, 1.12, dayFactor);

    // Wet reflective road & plaza sheen during rain/storm (zero extra draw calls!)
    const targetWet = weather === 'storm' ? 1.0 : weather === 'rain' ? 0.82 : 0.0;
    if (Math.abs(this.roadWetness - targetWet) > 0.004) {
      this.roadWetness = THREE.MathUtils.damp(this.roadWetness, targetWet, 1.6, dt);
      const roadRough = THREE.MathUtils.lerp(0.8, 0.2, this.roadWetness);
      const roadEnv = THREE.MathUtils.lerp(1.0, 2.2, this.roadWetness);
      for (let i = 0; i < this.roadMaterials.length; i++) {
        this.roadMaterials[i].roughness = roadRough;
        this.roadMaterials[i].envMapIntensity = roadEnv;
      }
      const plazaRough = THREE.MathUtils.lerp(0.7, 0.26, this.roadWetness);
      for (let i = 0; i < this.plazaMaterials.length; i++) {
        this.plazaMaterials[i].roughness = plazaRough;
        this.plazaMaterials[i].envMapIntensity = roadEnv;
      }
    }

    // Night windows, warm streetlights, lamp halos & 2 pooled warm PointLights near the player
    const nightGlow = nightFactor;
    for (let i = 0; i < this.nightWindowMaterials.length; i++) {
      this.nightWindowMaterials[i].emissiveIntensity = 0.06 + nightGlow * 0.96;
    }
    for (let i = 0; i < this.streetLightMaterials.length; i++) {
      this.streetLightMaterials[i].emissiveIntensity = 0.15 + nightGlow * 1.55;
    }
    if (this.streetLampHaloMat) {
      this.streetLampHaloMat.opacity = nightGlow * 0.32;
    }
    for (let i = 0; i < this.creativeGlowMaterials.length; i++) {
      this.creativeGlowMaterials[i].emissiveIntensity = 0.65 + nightGlow * 0.85 + Math.sin(this.elapsedTotal * 2.4) * 0.12;
    }

    const allowNightPools =
      nightGlow > 0.08 && !this.isSoftwareGl && this.save.settings.graphics?.effectsQuality !== 'low';
    if (allowNightPools && this.streetLampPositions.length >= 2) {
      let best1Idx = 0;
      let best2Idx = 1;
      let best1D = Infinity;
      let best2D = Infinity;
      for (let i = 0; i < this.streetLampPositions.length; i++) {
        const [lx, , lz] = this.streetLampPositions[i];
        const dSq = (lx - focusX) * (lx - focusX) + (lz - focusZ) * (lz - focusZ);
        if (dSq < best1D) {
          best2D = best1D;
          best2Idx = best1Idx;
          best1D = dSq;
          best1Idx = i;
        } else if (dSq < best2D) {
          best2D = dSq;
          best2Idx = i;
        }
      }
      const p1 = this.streetLampPositions[best1Idx];
      const p2 = this.streetLampPositions[best2Idx];
      this.pooledStreetLights[0].position.set(p1[0], p1[1], p1[2]);
      this.pooledStreetLights[0].intensity = nightGlow * 3.8;
      this.pooledStreetLights[1].position.set(p2[0], p2[1], p2[2]);
      this.pooledStreetLights[1].intensity = nightGlow * 3.2;
    } else {
      this.pooledStreetLights[0].intensity = 0;
      this.pooledStreetLights[1].intensity = 0;
    }

    // Animated GPU ocean water uniforms (waves, sun glint, sky Fresnel)
    if (this.waterUniforms) {
      this.waterUniforms.uTime.value = this.elapsedTotal;
      this.waterUniforms.uSunDir.value.copy(this.skySystem.uniforms.sunDir.value);
      this.waterUniforms.uSunColor.value.copy(this.sunLight.color);
      this.waterUniforms.uSkyColor.value.copy(skyHorizon);
      this.waterUniforms.uWaveAmp.value = weather === 'storm' ? 0.34 : weather === 'rain' ? 0.22 : 0.15;
    }

    // Soaring coastal & skyline birds
    for (let i = 0; i < this.soaringBirds.length; i++) {
      const b = this.soaringBirds[i];
      if (!b.group.visible) continue;
      const ang = this.elapsedTotal * b.speed + b.phase;
      const bx = b.cx + Math.cos(ang) * b.radius;
      const bz = b.cz + Math.sin(ang) * b.radius;
      const by = b.alt + Math.sin(ang * 2.0 + b.phase) * 1.4;
      b.group.position.set(bx, by, bz);
      b.group.rotation.y = -ang;
      const flap = Math.sin(this.elapsedTotal * 6.5 + b.phase * 3.0) * 0.42;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // Floating ambient sunlit motes (day) or glowing fireflies (night / enchanted forest)
    if (this.ambientMotes && this.ambientMotes.visible) {
      const mMat = this.ambientMotes.material as THREE.PointsMaterial;
      const isEnchanted = activeRegion === 'enchanted_forest';
      if (nightGlow > 0.35 || isEnchanted) {
        mMat.color.set(isEnchanted ? '#c084fc' : '#fde047');
        mMat.opacity = 0.65;
        mMat.size = 0.28;
      } else {
        mMat.color.set('#fef3c7');
        mMat.opacity = weather === 'sunny' ? 0.34 : 0.16;
        mMat.size = 0.18;
      }
      const posAttr = this.ambientMotes.geometry.attributes.position as THREE.BufferAttribute;
      const drawCount = this.ambientMotes.geometry.drawRange.count || this.ambientMoteCount;
      for (let i = 0; i < Math.min(posAttr.count, drawCount); i++) {
        let mx = posAttr.getX(i) + Math.sin(this.elapsedTotal * 0.7 + this.ambientMotePhase[i]) * 0.45 * dt;
        let my = posAttr.getY(i) + Math.cos(this.elapsedTotal * 0.9 + this.ambientMotePhase[i]) * 0.22 * dt;
        let mz = posAttr.getZ(i) + Math.cos(this.elapsedTotal * 0.6 + this.ambientMotePhase[i]) * 0.45 * dt;
        if (Math.abs(mx - focusX) > 30 || Math.abs(mz - focusZ) > 30 || my < 0.6 || my > 11) {
          mx = focusX + (Math.random() - 0.5) * 56;
          mz = focusZ + (Math.random() - 0.5) * 56;
          my = groundHeightAt(mx, mz) + 1.0 + Math.random() * 6.5;
        }
        posAttr.setXYZ(i, mx, my, mz);
      }
      posAttr.needsUpdate = true;
    }

    // Weather particles (rain streaks / drifting snow)
    const showSnow = weather === 'snow' || activeRegion === 'mountain_region';
    const showRain = weather === 'rain' || weather === 'storm';
    this.weatherPoints.visible = showSnow || showRain;
    if (this.weatherPoints.visible) {
      const mat = this.weatherPoints.material as THREE.PointsMaterial;
      mat.color.set(showSnow && !showRain ? '#f8fafc' : '#bae6fd');
      mat.size = showSnow && !showRain ? 0.34 : 0.22;
      const posAttr = this.weatherPoints.geometry.attributes.position as THREE.BufferAttribute;
      const fallMult = showSnow && !showRain ? 0.22 : weather === 'storm' ? 1.35 : 1.0;
      const windX = showRain ? (weather === 'storm' ? 5.2 : 2.1) : 0;
      const drawCount = this.weatherPoints.geometry.drawRange.count || posAttr.count;
      for (let i = 0; i < Math.min(posAttr.count, drawCount); i++) {
        let py = posAttr.getY(i) - this.weatherVel[i] * fallMult * dt;
        let px = posAttr.getX(i) + (showSnow ? Math.sin(this.elapsedTotal + i) * 0.55 * dt : windX * dt);
        let pz = posAttr.getZ(i);
        if (py < 0) {
          py = 26 + Math.random() * 6;
          px = focusX + (Math.random() - 0.5) * 70;
          pz = focusZ + (Math.random() - 0.5) * 70;
        }
        posAttr.setXYZ(i, px, py, pz);
      }
      posAttr.needsUpdate = true;
    }

    // Update vehicle headlight SpotLight when NOT driving (turns off gracefully)
    if (!this.activeVehicle) {
      this.vehicleHeadlightSpot.intensity = 0;
    }

    this.weatherAccum += dt;
    if (this.weatherAccum > 210) {
      this.weatherAccum = 0;
      const pool: WeatherType[] = ['sunny', 'sunny', 'sunny', 'cloudy', 'rain', 'fog'];
      this.save.weather = pool[Math.floor(Math.random() * pool.length)];
    }
  }

  private updateTraffic(dt: number) {
    const px = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.playerZ;

    const isLateNight = this.save.timeOfDay >= 23 || this.save.timeOfDay < 5.0;

    for (let idx = 0; idx < this.traffic.length; idx++) {
      const car = this.traffic[idx];
      const isPlayerPassenger = this.passengerTraffic === car;
      // Time-of-day dynamic traffic density: calmer roads late at night
      const activeByTime = !isLateNight || idx % 2 === 0 || isPlayerPassenger;
      car.rig.group.visible = activeByTime;
      if (!activeByTime) continue;

      const r = car.radius;
      const getLoopPos = (u: number): [number, number, number] => {
        const seg = (((u % 1) + 1) % 1) * 4;
        const laneOff = car.clockwise ? 1.9 : -1.9;
        if (seg < 1) {
          return [r + laneOff, THREE.MathUtils.lerp(r, -r, seg), Math.PI];
        } else if (seg < 2) {
          return [THREE.MathUtils.lerp(r, -r, seg - 1), -r - laneOff, -Math.PI / 2];
        } else if (seg < 3) {
          return [-r - laneOff, THREE.MathUtils.lerp(-r, r, seg - 2), 0];
        } else {
          return [THREE.MathUtils.lerp(-r, r, seg - 3), r + laneOff, Math.PI / 2];
        }
      };

      const [cx, cz] = getLoopPos(car.t);
      const distPlayer = Math.hypot(cx - px, cz - pz);
      // Pause politely if pedestrian is directly in front (unless player is riding inside!)
      const slow = !isPlayerPassenger && distPlayer < 6.8 ? 0 : 1;

      car.t = (car.t + (car.clockwise ? 1 : -1) * car.speed * slow * dt + 1) % 1;
      const [nx, nz, nyaw] = getLoopPos(car.t);
      const ny = groundHeightAt(nx, nz);
      const finalYaw = car.clockwise ? nyaw : nyaw + Math.PI;
      car.x = nx;
      car.y = ny;
      car.z = nz;
      car.rotY = finalYaw;
      car.currentSpeedKmh = slow > 0 ? Math.round(car.speed * 1850) : 0;

      car.rig.group.position.set(nx, ny, nz);
      car.rig.group.rotation.y = finalYaw;
      if (slow > 0) {
        for (const w of car.rig.wheels) w.rotation.x += dt * 7;
      }

      const nightHeadlights = this.save.timeOfDay < 6.8 || this.save.timeOfDay > 18.4;
      const showTrafficBeams =
        nightHeadlights &&
        this.save.settings.graphics.effectsQuality !== 'low' &&
        distPlayer < this.currentDetailCullDist * 0.85;
      for (const bm of car.rig.headlightBeams) {
        bm.visible = showTrafficBeams;
      }
      for (const tmat of car.rig.taillightMats) {
        tmat.emissiveIntensity = slow === 0 ? 1.8 : nightHeadlights ? 0.9 : 0.25;
      }

      if (isPlayerPassenger) {
        this.playerX = nx;
        this.playerY = ny;
        this.playerZ = nz;
        this.playerRotY = finalYaw;
        this.positionPlayerInVehicle(nx, ny, nz, finalYaw, 0, car.type, true, 0);
        audioEngine.updateEngineSound(true, 0.35, car.type);
        if (!this.isDraggingCamera) {
          const targetYaw = finalYaw + Math.PI;
          let diff = targetYaw - this.camYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.camYaw += diff * Math.min(1, dt * 3.0);
        }
      }
    }
  }

  private updateNpcs(dt: number) {
    const [focusX, focusZ] = this.getFocusPos();
    const cullDist = this.currentNpcCullDist;
    const benches = this.setpieces?.benches || [];

    for (const npc of this.npcs) {
      const isCompanion = this.walkingWithNpcId === npc.def.id;
      const dxFocus = npc.x - focusX;
      const dzFocus = npc.z - focusZ;
      const inRange = isCompanion || dxFocus * dxFocus + dzFocus * dzFocus <= cullDist * cullDist;
      npc.rig.group.visible = inRange && !this.insideHomeId;
      if (!npc.rig.group.visible) continue;

      npc.wanderPhase += dt * 1.4;
      if (npc.emoteTimer > 0) {
        npc.emoteTimer = Math.max(0, npc.emoteTimer - dt);
        if (npc.emoteTimer <= 0) npc.emoteKind = null;
      }

      const dxP = this.playerX - npc.x;
      const dzP = this.playerZ - npc.z;
      const distP = Math.hypot(dxP, dzP);

      // 1. Companion "Walk Together" Mode
      if (isCompanion) {
        const goalX = this.playerX - Math.sin(this.playerRotY) * 2.1 + Math.cos(this.playerRotY) * 1.25;
        const goalZ = this.playerZ - Math.cos(this.playerRotY) * 2.1 - Math.sin(this.playerRotY) * 1.25;
        const gx = goalX - npc.x;
        const gz = goalZ - npc.z;
        const gDist = Math.hypot(gx, gz);
        if (gDist > 0.65) {
          const stepSpd = Math.min(9.2, Math.max(3.6, gDist * 2.2));
          npc.x += (gx / gDist) * stepSpd * dt;
          npc.z += (gz / gDist) * stepSpd * dt;
          npc.rotY = THREE.MathUtils.damp(npc.rotY, Math.atan2(gx, gz), 8, dt);
          const swing = Math.sin(npc.wanderPhase * 4.5) * 0.42;
          npc.rig.leftLeg.rotation.x = swing;
          npc.rig.rightLeg.rotation.x = -swing;
          npc.rig.leftArm.rotation.x = -swing * 0.7;
          npc.rig.rightArm.rotation.x = swing * 0.7;
        } else {
          npc.rotY = THREE.MathUtils.damp(npc.rotY, this.playerRotY, 6, dt);
          npc.rig.leftLeg.rotation.x = 0;
          npc.rig.rightLeg.rotation.x = 0;
          npc.rig.leftArm.rotation.x = 0;
          npc.rig.rightArm.rotation.x = npc.emoteKind === 'wave' ? -2.2 + Math.sin(this.elapsedTotal * 8) * 0.35 : 0;
        }
        npc.rig.group.position.set(npc.x, groundHeightAt(npc.x, npc.z), npc.z);
        npc.rig.group.rotation.y = npc.rotY;
        npc.rig.headGroup.rotation.y = Math.sin(npc.wanderPhase * 0.8) * 0.14;
        continue;
      }

      // 2. Active Social Emote (Wave / Laugh / Talk)
      if (npc.emoteTimer > 0 && npc.emoteKind) {
        const targetRot = Math.atan2(dxP, dzP);
        npc.rotY = THREE.MathUtils.damp(npc.rotY, targetRot, 7, dt);
        npc.rig.leftLeg.rotation.x = 0;
        npc.rig.rightLeg.rotation.x = 0;
        if (npc.emoteKind === 'wave') {
          npc.rig.rightArm.rotation.x = -2.35;
          npc.rig.rightArm.rotation.z = -0.35 + Math.sin(this.elapsedTotal * 9) * 0.3;
          npc.rig.leftArm.rotation.x = 0;
        } else if (npc.emoteKind === 'laugh') {
          npc.rig.leftArm.rotation.x = -0.55;
          npc.rig.rightArm.rotation.x = -0.55;
          npc.rig.headGroup.rotation.x = -0.1 + Math.sin(this.elapsedTotal * 12) * 0.08;
        } else {
          npc.rig.leftArm.rotation.x = Math.sin(this.elapsedTotal * 4.5) * 0.25;
          npc.rig.rightArm.rotation.x = -Math.sin(this.elapsedTotal * 4.5) * 0.25;
        }
        npc.rig.group.rotation.y = npc.rotY;
        continue;
      }
      npc.rig.rightArm.rotation.z = 0;

      // 3. Sitting on Park Bench state
      if (npc.state === 'sitting' && npc.benchId) {
        npc.stateTimer -= dt;
        const bench = benches.find((b) => b.id === npc.benchId);
        if (!bench || npc.stateTimer <= 0 || this.sittingBenchId === bench.id) {
          if (bench && bench.occupiedByNpcId === npc.def.id) bench.occupiedByNpcId = null;
          npc.benchId = null;
          npc.state = 'walking';
          npc.stateTimer = 14 + Math.random() * 10;
        } else {
          npc.x = bench.x;
          npc.z = bench.z;
          npc.rotY = bench.rotY;
          npc.rig.group.position.set(bench.x, bench.y + 0.12, bench.z);
          npc.rig.group.rotation.y = bench.rotY;
          npc.rig.leftLeg.rotation.x = -1.25;
          npc.rig.rightLeg.rotation.x = -1.25;
          npc.rig.leftArm.rotation.x = -0.22;
          npc.rig.rightArm.rotation.x = -0.22;
          npc.rig.headGroup.rotation.y = Math.sin(npc.wanderPhase * 0.6) * 0.22;
          continue;
        }
      }

      // 4. Friendly Reaction when Player Approaches (unless driving past fast)
      if (distP < 6.8 && !this.activeVehicle) {
        const targetRot = Math.atan2(dxP, dzP);
        npc.rotY = THREE.MathUtils.damp(npc.rotY, targetRot, 6, dt);
        npc.rig.leftArm.rotation.x = Math.sin(npc.wanderPhase * 2) * 0.16;
        npc.rig.rightArm.rotation.x = distP < 4.5 ? -1.45 + Math.sin(this.elapsedTotal * 5.5) * 0.22 : -Math.sin(npc.wanderPhase * 2) * 0.16;
        npc.rig.leftLeg.rotation.x = 0;
        npc.rig.rightLeg.rotation.x = 0;
        npc.rig.group.rotation.y = npc.rotY;
        npc.rig.headGroup.rotation.y = Math.sin(npc.wanderPhase * 0.8) * 0.12;
        continue;
      }

      // 5. Multi-Waypoint Living Pedestrian Patrol + Polite Vehicle Yielding + Bench Rests
      if (npc.def.routeWaypoints && npc.def.routeWaypoints.length >= 2) {
        // Yield politely if a passing vehicle or player vehicle is nearby
        let yieldForCar = false;
        if (this.activeVehicle && Math.hypot(this.activeVehicle.x - npc.x, this.activeVehicle.z - npc.z) < 5.6) {
          yieldForCar = true;
        }
        if (!yieldForCar) {
          for (const tv of this.traffic) {
            if (tv.rig.group.visible && Math.hypot(tv.x - npc.x, tv.z - npc.z) < 5.2) {
              yieldForCar = true;
              break;
            }
          }
        }

        if (yieldForCar) {
          npc.rig.leftLeg.rotation.x = 0;
          npc.rig.rightLeg.rotation.x = 0;
          npc.rig.leftArm.rotation.x = 0;
          npc.rig.rightArm.rotation.x = 0;
          npc.rig.headGroup.rotation.y = Math.sin(this.elapsedTotal * 3) * 0.32;
        } else {
          npc.stateTimer -= dt;
          // Occasionally sit on a nearby free bench to rest & people-watch
          if (npc.stateTimer <= 0) {
            const freeBench = benches.find(
              (b) => !b.occupiedByNpcId && this.sittingBenchId !== b.id && Math.hypot(b.x - npc.x, b.z - npc.z) < 11
            );
            if (freeBench) {
              freeBench.occupiedByNpcId = npc.def.id;
              npc.benchId = freeBench.id;
              npc.state = 'sitting';
              npc.stateTimer = 11 + Math.random() * 8;
              continue;
            }
            npc.stateTimer = 10 + Math.random() * 8;
          }

          const wp = npc.def.routeWaypoints[npc.waypointIdx % npc.def.routeWaypoints.length];
          const wx = wp[0] - npc.x;
          const wz = wp[1] - npc.z;
          const wDist = Math.hypot(wx, wz);
          if (wDist < 1.1) {
            npc.waypointIdx = (npc.waypointIdx + 1) % npc.def.routeWaypoints.length;
          } else {
            const walkSpd = 2.65;
            npc.x += (wx / wDist) * walkSpd * dt;
            npc.z += (wz / wDist) * walkSpd * dt;
            npc.rotY = THREE.MathUtils.damp(npc.rotY, Math.atan2(wx, wz), 6, dt);
            const swing = Math.sin(npc.wanderPhase * 3.8) * 0.38;
            npc.rig.leftLeg.rotation.x = swing;
            npc.rig.rightLeg.rotation.x = -swing;
            npc.rig.leftArm.rotation.x = -swing * 0.7;
            npc.rig.rightArm.rotation.x = swing * 0.7;
            npc.rig.group.position.set(npc.x, groundHeightAt(npc.x, npc.z), npc.z);
          }
        }
      } else if (npc.def.strolls) {
        // Gentle scenic stroll near home spot
        const sx = npc.homeX + Math.cos(npc.wanderPhase * 0.25) * 3.2;
        const sz = npc.homeZ + Math.sin(npc.wanderPhase * 0.25) * 3.2;
        const vx = sx - npc.x;
        const vz = sz - npc.z;
        npc.x += vx * dt * 0.9;
        npc.z += vz * dt * 0.9;
        npc.rotY = Math.atan2(vx, vz);
        const swing = Math.sin(npc.wanderPhase * 3.4) * 0.35;
        npc.rig.leftLeg.rotation.x = swing;
        npc.rig.rightLeg.rotation.x = -swing;
        npc.rig.leftArm.rotation.x = -swing * 0.7;
        npc.rig.rightArm.rotation.x = swing * 0.7;
        npc.rig.group.position.set(npc.x, groundHeightAt(npc.x, npc.z), npc.z);
      } else {
        npc.rig.leftArm.rotation.x = 0;
        npc.rig.rightArm.rotation.x = 0;
      }
      npc.rig.group.rotation.y = npc.rotY;
      npc.rig.headGroup.rotation.y = Math.sin(npc.wanderPhase * 0.8) * 0.18;
    }
  }

  private updateWildCreatures(dt: number) {
    const [focusX, focusZ] = this.getFocusPos();
    const detailDistSq = this.currentDetailCullDist * this.currentDetailCullDist;
    for (const cr of this.creatures) {
      const dxFocus = cr.x - focusX;
      const dzFocus = cr.z - focusZ;
      const inRange = dxFocus * dxFocus + dzFocus * dzFocus <= detailDistSq;
      cr.mesh.visible = inRange;
      if (!inRange) continue;

      cr.phase += dt * 2.5;
      const bx = cr.x + Math.cos(cr.phase * 0.35) * 2.2;
      const bz = cr.z + Math.sin(cr.phase * 0.35) * 2.2;
      const by = groundHeightAt(bx, bz);
      const hop = cr.species === 'starwing' ? Math.sin(cr.phase) * 0.25 : Math.abs(Math.sin(cr.phase)) * 0.22;
      cr.mesh.position.set(bx, by + hop, bz);
      cr.mesh.rotation.y = Math.atan2(-Math.sin(cr.phase * 0.35), Math.cos(cr.phase * 0.35));
    }

    if (this.companionMesh && this.save.activeCompanion) {
      const [targetX, targetZ] = this.getFocusPos();
      const goalX = targetX - Math.sin(this.playerRotY) * 2.4 + Math.cos(this.playerRotY) * 1.3;
      const goalZ = targetZ - Math.cos(this.playerRotY) * 2.4 - Math.sin(this.playerRotY) * 1.3;
      this.companionX = THREE.MathUtils.damp(this.companionX, goalX, 4.5, dt);
      this.companionZ = THREE.MathUtils.damp(this.companionZ, goalZ, 4.5, dt);
      const cy = groundHeightAt(this.companionX, this.companionZ);
      const bounce = Math.abs(Math.sin(this.elapsedTotal * 6)) * 0.25;
      this.companionMesh.position.set(this.companionX, cy + bounce, this.companionZ);
      this.companionMesh.rotation.y = Math.atan2(targetX - this.companionX, targetZ - this.companionZ);

      if (this.mode === 'playing') {
        this.companionAbilityTimer -= dt;
        if (this.companionAbilityTimer <= 0) {
          this.companionAbilityTimer = 30;
          if (this.save.activeCompanion === 'gleefox') {
            this.addItem('flower', 1);
            this.notify('Gleefox Found a Bloom!', 'Brought you +1 Sunpetal Flower.', 'reward');
            this.emitSaveChanged();
          } else if (this.save.activeCompanion === 'mossling') {
            this.addItem('wood', 1);
            this.notify('Mossling Gathered Timber', 'Picked up +1 Timber Wood on your walk.', 'info');
            this.emitSaveChanged();
          }
        }
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 12 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(1 - p.life / p.maxLife);
    }

    // Update pre-allocated dust & tyre-smoke ring buffer (Zero GC!)
    for (let i = 0; i < this.smokePool.length; i++) {
      const s = this.smokePool[i];
      if (!s.mesh.visible) continue;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.mesh.visible = false;
        continue;
      }
      const t = s.life / s.maxLife;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.vx *= Math.max(0, 1 - dt * 2.2);
      s.vz *= Math.max(0, 1 - dt * 2.2);
      s.mesh.scale.setScalar(s.baseScale * (0.55 + t * 1.45));
      s.mat.opacity = (1 - t) * (1 - t) * 0.42;
    }
  }

  private updatePlaying(dt: number) {
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    if (this.fishingActive) {
      this.fishingCursor += this.fishingDir * dt * 1.18;
      if (this.fishingCursor >= 1) {
        this.fishingCursor = 1;
        this.fishingDir = -1;
      } else if (this.fishingCursor <= 0) {
        this.fishingCursor = 0;
        this.fishingDir = 1;
      }
    } else if (this.activeVehicle) {
      this.updateVehicleDriving(dt);
    } else if (!this.passengerTraffic) {
      this.updatePlayerOnFoot(dt);
    }

    this.updateSlimes(dt);
    this.updateResourcesAndFarms(dt);
    this.updateActiveActivity(dt);
    this.updateNearbyPrompt();
    this.updateWaypoints();

    // Check region discovery & Jacky Gleeful Creative World arrival
    const [focusX, focusZ] = this.getFocusPos();
    const region = getRegionAt(focusX, focusZ);
    this.discoverRegion(region);

    const inCreativeWorld =
      Math.hypot(focusX - CREATIVE_WORLD_LANDMARK.x, focusZ - CREATIVE_WORLD_LANDMARK.z) <
      CREATIVE_WORLD_LANDMARK.radius;
    if (inCreativeWorld && !this.wasInCreativeWorld) {
      this.wasInCreativeWorld = true;
      this.triggerPlayerSmile(5.0);
      audioEngine.playSfx('celebrate');
      this.callbacks.onCreativeWorldWelcome();
    } else if (!inCreativeWorld && this.wasInCreativeWorld) {
      this.wasInCreativeWorld = false;
    }

    const inVeh = Boolean(this.activeVehicle || this.passengerTraffic);
    const spdRatio = this.activeVehicle ? Math.min(1, Math.abs(this.activeVehicle.speed) / 36) : 0.3;
    audioEngine.setMoodFromWorld(region, this.save.timeOfDay, inVeh, spdRatio, inCreativeWorld);

    // Auto-save every 20 seconds
    this.autoSaveAccum += dt;
    if (this.autoSaveAccum >= 20) {
      this.autoSaveAccum = 0;
      this.saveCurrentPosition();
      persistSaveData(this.save);
    }

    // Throttled HUD snapshot push (~12 Hz)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHudSnapshot();
    }
  }

  private updatePlayerOnFoot(dt: number) {
    let inputX = this.touchMoveX;
    let inputZ = this.touchMoveY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputZ += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputX += 1;

    const mag = Math.hypot(inputX, inputZ);
    const inHome = Boolean(this.insideHomeId);
    const swimming = !inHome && isInWater(this.playerX, this.playerZ);

    // Photo mode freezes walking so player can pose & orbit cleanly
    if (this.photoModeActive) {
      applyCharacterPoseAnimation(
        this.playerRig,
        this.photoModePose,
        this.save.customization,
        this.walkAnimTime,
        dt,
        this.elapsedTotal,
        { turnBank: 0, updateHead: false }
      );
      this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.playerRig.group.rotation.y = this.playerRotY;
      return;
    }

    // Seated on a bench or home sofa — moving stands up cleanly
    if (this.sittingBenchId) {
      if (mag > 0.14) {
        this.standUpFromBench();
      } else {
        applyCharacterPoseAnimation(
          this.playerRig,
          'sit',
          this.save.customization,
          this.walkAnimTime,
          dt,
          this.elapsedTotal,
          { turnBank: 0, updateHead: false }
        );
        this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
        this.playerRig.group.rotation.y = this.playerRotY;
        this.playerHeadTargetYaw = Math.sin(this.elapsedTotal * 0.6) * 0.16;
        this.playerHeadTargetPitch = 0.02;
        return;
      }
    }

    const clampPlayerPos = (nx: number, nz: number): { x: number; z: number } => {
      if (inHome) {
        return {
          x: THREE.MathUtils.clamp(nx, HOME_INTERIOR_ORIGIN.x - HOME_INTERIOR_BOUNDS.halfW, HOME_INTERIOR_ORIGIN.x + HOME_INTERIOR_BOUNDS.halfW),
          z: THREE.MathUtils.clamp(nz, HOME_INTERIOR_ORIGIN.z - HOME_INTERIOR_BOUNDS.halfD, HOME_INTERIOR_ORIGIN.z + HOME_INTERIOR_BOUNDS.halfD),
        };
      }
      return this.resolveStaticCollisions(nx, nz, 0.55);
    };

    if (this.dashTimer > 0 && !inHome) {
      this.dashTimer -= dt;
      const dashSpd = 21.5;
      const nx = this.playerX + Math.sin(this.playerRotY) * dashSpd * dt;
      const nz = this.playerZ + Math.cos(this.playerRotY) * dashSpd * dt;
      const res = clampPlayerPos(nx, nz);
      this.playerX = res.x;
      this.playerZ = res.z;
      this.playerMoveVelX = Math.sin(this.playerRotY) * dashSpd * 0.5;
      this.playerMoveVelZ = Math.cos(this.playerRotY) * dashSpd * 0.5;
      this.checkDashSlimeHits();
    } else if (mag > 0.05) {
      inputX /= mag;
      inputZ /= mag;
      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      const worldX = inputX * cosY + inputZ * sinY;
      const worldZ = -inputX * sinY + inputZ * cosY;

      const isRunning = !swimming && !inHome && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.dashTimer > 0);
      const baseSpeed = inHome ? 5.6 : swimming ? 5.8 : isRunning ? 13.8 : 10.4;
      // Smooth velocity acceleration ramp for fluid, natural footwork
      this.playerMoveVelX = THREE.MathUtils.damp(this.playerMoveVelX, worldX * baseSpeed, 13.5, dt);
      this.playerMoveVelZ = THREE.MathUtils.damp(this.playerMoveVelZ, worldZ * baseSpeed, 13.5, dt);
      const nx = this.playerX + this.playerMoveVelX * dt;
      const nz = this.playerZ + this.playerMoveVelZ * dt;
      const res = clampPlayerPos(nx, nz);
      this.playerX = res.x;
      this.playerZ = res.z;

      // Moving cancels stationary emotes smoothly
      if (this.activeEmote) {
        this.activeEmote = null;
        this.emoteTimer = 0;
      }

      const desiredRot = Math.atan2(worldX, worldZ);
      let diff = desiredRot - this.playerRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerRotY += diff * Math.min(1, dt * 12);
      this.turnBankSmooth = THREE.MathUtils.damp(
        this.turnBankSmooth,
        THREE.MathUtils.clamp(diff, -0.35, 0.35),
        10,
        dt
      );

      this.walkAnimTime += dt * (swimming ? 0.9 : inHome ? 1.25 : 1.72);
      applyCharacterPoseAnimation(
        this.playerRig,
        isRunning ? 'run' : 'walk',
        this.save.customization,
        this.walkAnimTime,
        dt,
        this.elapsedTotal,
        { turnBank: this.turnBankSmooth, updateHead: false }
      );

      const walkStyle = this.save.customization.walkStyle || 'gentleman';
      const stepFreq = isRunning
        ? 11.2
        : walkStyle === 'athletic'
          ? 7.8
          : walkStyle === 'graceful'
            ? 6.0
            : walkStyle === 'gentleman'
              ? 6.2
              : 6.6;
      const stepCycle = Math.floor((this.walkAnimTime * stepFreq) / Math.PI);
      if (stepCycle !== this.lastFootstepCycle && this.grounded) {
        this.lastFootstepCycle = stepCycle;
        const onRoad =
          inHome ||
          Math.abs(this.playerX) < 5.2 ||
          Math.abs(this.playerZ) < 5.2 ||
          Math.hypot(this.playerX, this.playerZ) < 17.5 ||
          Math.abs(Math.abs(this.playerX) - 48) < 4.8 ||
          Math.abs(Math.abs(this.playerZ) - 48) < 4.8;
        const surface: 'road' | 'grass' | 'sand' | 'water' = swimming
          ? 'water'
          : onRoad
            ? 'road'
            : getRegionAt(this.playerX, this.playerZ) === 'coastal_town'
              ? 'sand'
              : 'grass';
        audioEngine.playFootstep(surface);
      }
    } else {
      // Smooth deceleration settle when releasing movement keys
      this.playerMoveVelX = THREE.MathUtils.damp(this.playerMoveVelX, 0, 14, dt);
      this.playerMoveVelZ = THREE.MathUtils.damp(this.playerMoveVelZ, 0, 14, dt);
      if (Math.hypot(this.playerMoveVelX, this.playerMoveVelZ) > 0.12) {
        const res = clampPlayerPos(
          this.playerX + this.playerMoveVelX * dt,
          this.playerZ + this.playerMoveVelZ * dt
        );
        this.playerX = res.x;
        this.playerZ = res.z;
      }
      this.turnBankSmooth = THREE.MathUtils.damp(this.turnBankSmooth, 0, 10, dt);
      if (this.emoteTimer > 0 && this.emoteTimer < 900) {
        this.emoteTimer = Math.max(0, this.emoteTimer - dt);
        if (this.emoteTimer <= 0) this.activeEmote = null;
      }

      const idlePose = this.photoFramingActive
        ? 'photo'
        : this.playerExpression === 'talking'
          ? 'talk'
          : this.activeEmote
            ? this.activeEmote
            : this.waveTimer > 0 && this.save.customization.accessory !== 'briefcase'
              ? 'wave'
              : 'idle';

      applyCharacterPoseAnimation(
        this.playerRig,
        idlePose,
        this.save.customization,
        this.walkAnimTime,
        dt,
        this.elapsedTotal,
        { turnBank: 0, updateHead: false }
      );
    }

    const groundY = inHome ? HOME_INTERIOR_ORIGIN.y : Math.max(groundHeightAt(this.playerX, this.playerZ), WATER_LEVEL - 0.65);
    if (!this.grounded || this.playerY > groundY + 0.05) {
      this.playerVy -= 22 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= groundY) {
        this.playerY = groundY;
        this.playerVy = 0;
        this.grounded = true;
      }
    } else {
      this.playerY = groundY;
    }

    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerRotY;

    // Natural head turn anticipation while walking, or subtle breathing sway while idle
    if (mag > 0.05) {
      const strideBob = Math.sin(this.walkAnimTime * 11.5) * 0.014;
      this.playerHeadTargetPitch = 0.015 + strideBob;
      this.playerHeadTargetYaw = THREE.MathUtils.clamp(-inputX * 0.14 + this.turnBankSmooth * 0.3, -0.22, 0.22);
    } else {
      this.playerHeadTargetYaw = Math.sin(this.elapsedTotal * 0.65) * 0.09;
      this.playerHeadTargetPitch = Math.sin(this.elapsedTotal * 1.35) * 0.022;
    }
  }

  private updatePlayerFaceAndHead(dt: number) {
    if (this.smileTimer > 0) this.smileTimer = Math.max(0, this.smileTimer - dt);
    if (this.waveTimer > 0) this.waveTimer = Math.max(0, this.waveTimer - dt);
    if (this.vehicleTransitionTimer > 0) {
      this.vehicleTransitionTimer = Math.max(0, this.vehicleTransitionTimer - dt);
    }

    let expression: FaceExpression = 'neutral';
    let lookYaw: number | undefined;
    let lookPitch: number | undefined;
    let targetHeadYaw = this.playerHeadTargetYaw;
    let targetHeadPitch = this.playerHeadTargetPitch;

    const inVehicle = Boolean(this.activeVehicle || this.passengerTraffic);

    // Subtle friendly glance & warm smile when passing near an NPC on foot
    let nearFriendlyNpc = false;
    if (!inVehicle && this.mode === 'playing') {
      let bestDist = 6.2;
      let bestRelYaw = 0;
      for (let i = 0; i < this.npcs.length; i++) {
        const npc = this.npcs[i];
        const dx = npc.x - this.playerX;
        const dz = npc.z - this.playerZ;
        const d = Math.hypot(dx, dz);
        if (d < bestDist && d > 0.4) {
          let rel = Math.atan2(dx, dz) - this.playerRotY;
          while (rel > Math.PI) rel -= Math.PI * 2;
          while (rel < -Math.PI) rel += Math.PI * 2;
          if (Math.abs(rel) < 1.35) {
            bestDist = d;
            bestRelYaw = rel;
            nearFriendlyNpc = true;
          }
        }
      }
      if (nearFriendlyNpc && this.activeEmote !== 'phone') {
        targetHeadYaw = THREE.MathUtils.clamp(bestRelYaw * 0.55, -0.36, 0.36);
        targetHeadPitch = -0.02;
        lookYaw = THREE.MathUtils.clamp(bestRelYaw * 0.35, -0.28, 0.28);
      }
    }

    if (this.photoFramingActive) {
      expression = 'happy';
      targetHeadYaw = 0.18 + Math.sin(this.elapsedTotal * 0.9) * 0.04;
      targetHeadPitch = -0.03;
      lookYaw = 0;
      lookPitch = -0.02;
    } else if (this.playerExpression !== 'neutral') {
      expression = this.playerExpression;
      if (expression === 'talking') {
        lookYaw = Math.sin(this.elapsedTotal * 1.1) * 0.08;
        lookPitch = Math.sin(this.elapsedTotal * 1.9) * 0.03;
      }
    } else if (this.activeEmote === 'laugh') {
      expression = 'laughing';
      targetHeadPitch = -0.1 + Math.sin(this.elapsedTotal * 11) * 0.05;
    } else if (this.activeEmote === 'phone') {
      expression = 'thoughtful';
      targetHeadPitch = 0.24;
      targetHeadYaw = 0.12;
      lookPitch = 0.14;
      lookYaw = 0.08;
    } else if (this.activeEmote === 'talk') {
      expression = 'talking';
      targetHeadPitch = Math.sin(this.elapsedTotal * 4.5) * 0.04;
      targetHeadYaw = Math.sin(this.elapsedTotal * 2.8) * 0.09;
    } else if (this.activeEmote === 'wave' || this.activeEmote === 'photo') {
      expression = 'happy';
    } else if (this.activeEmote === 'sit') {
      expression = 'smile';
    } else if (this.smileTimer > 0) {
      expression = 'smile';
    } else if (this.activeVehicle) {
      const spd = Math.abs(this.activeVehicle.speed);
      expression = spd > 12 ? 'focused' : 'neutral';
      lookYaw = THREE.MathUtils.clamp(this.activeDriveSteer * 0.24, -0.24, 0.24);
    } else if (this.passengerTraffic) {
      expression = 'smile';
      lookYaw = Math.sin(this.elapsedTotal * 0.7) * 0.22;
    } else if (nearFriendlyNpc || this.wasInCreativeWorld) {
      expression = 'smile';
    }

    this.playerRig.headGroup.rotation.y = THREE.MathUtils.damp(
      this.playerRig.headGroup.rotation.y,
      targetHeadYaw,
      7.5,
      dt
    );
    this.playerRig.headGroup.rotation.x = THREE.MathUtils.damp(
      this.playerRig.headGroup.rotation.x,
      targetHeadPitch,
      7.5,
      dt
    );

    updateCharacterFaceAnimation(this.playerRig, dt, this.elapsedTotal, {
      expression,
      lookYaw,
      lookPitch,
    });
  }

  private updateVehicleDriving(dt: number) {
    const veh = this.activeVehicle!;
    const spec = VEHICLES.find((v) => v.id === veh.specId) || VEHICLES[0];

    let throttle = this.touchDriveThrottle !== 0 ? this.touchDriveThrottle : -this.touchMoveY;
    let steer = this.touchDriveSteer !== 0 ? -this.touchDriveSteer : -this.touchMoveX;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) throttle += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) throttle -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) steer += 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) steer -= 1;
    const handbrake = this.keys.has('Space') || this.touchHandbrake;

    throttle = THREE.MathUtils.clamp(throttle, -1, 1);
    steer = THREE.MathUtils.clamp(steer, -1, 1);

    const canAccelerate = spec.type === 'bicycle' || veh.engineOn;

    if (handbrake) {
      veh.speed = THREE.MathUtils.damp(veh.speed, 0, 7.5, dt);
      if (Math.abs(veh.speed) > 10 && Math.random() < dt * 3) {
        audioEngine.playSfx('brake');
      }
    } else if (canAccelerate && throttle > 0.05) {
      veh.speed += spec.accel * throttle * dt;
    } else if (canAccelerate && throttle < -0.05) {
      veh.speed += spec.accel * 1.15 * throttle * dt;
    } else {
      veh.speed = THREE.MathUtils.damp(veh.speed, 0, 3.0, dt);
    }

    const healthFactor = 0.65 + (veh.health / 100) * 0.35;
    veh.speed = THREE.MathUtils.clamp(veh.speed, -spec.maxSpeed * 0.45, spec.maxSpeed * healthFactor);

    const speedFactor = Math.min(1, Math.abs(veh.speed) / 4.2);
    const turnDir = veh.speed >= -0.1 ? 1 : -1;
    const driftBoost = handbrake && Math.abs(veh.speed) > 6 ? 1.35 : 1.0;
    veh.rotY += steer * spec.handling * driftBoost * speedFactor * turnDir * dt;

    const nx = veh.x + Math.sin(veh.rotY) * veh.speed * dt;
    const nz = veh.z + Math.cos(veh.rotY) * veh.speed * dt;

    if (veh.waterOnly) {
      const clampedZ = THREE.MathUtils.clamp(nz, 134, WORLD_PLAY_LIMIT - 2);
      const clampedX = THREE.MathUtils.clamp(nx, -145, 145);
      if (isOnPier(clampedX, clampedZ)) {
        veh.speed *= -0.25;
      } else {
        veh.x = clampedX;
        veh.z = clampedZ;
      }
      veh.y = WATER_LEVEL + 0.08 + Math.sin(this.elapsedTotal * 3.5) * 0.06;
    } else {
      if (isInWater(nx, nz) && !isOnPier(nx, nz)) {
        veh.speed *= -0.35;
      } else {
        const radius = spec.type === 'bus' ? 1.9 : spec.type === 'bicycle' || spec.type === 'motorcycle' ? 0.85 : 1.35;
        const res = this.resolveStaticCollisions(nx, nz, radius);
        veh.x = res.x;
        veh.z = res.z;
        if (res.hit) {
          if (Math.abs(veh.speed) > 14) {
            veh.health = Math.max(25, veh.health - 8);
          }
          veh.speed *= 0.25;
        }
      }
      veh.y = groundHeightAt(veh.x, veh.z);
    }

    veh.rig.group.position.set(veh.x, veh.y, veh.z);
    veh.rig.group.rotation.y = veh.rotY;

    // Smooth steering angle on steerable front wheels & interior steering wheel
    veh.steerAngle = THREE.MathUtils.damp(veh.steerAngle, steer * 0.42, 11, dt);
    this.activeDriveSteer = veh.steerAngle;
    for (let i = 0; i < veh.rig.frontWheelPivots.length; i++) {
      veh.rig.frontWheelPivots[i].rotation.y = veh.steerAngle;
    }
    if (veh.rig.steeringWheel) {
      veh.rig.steeringWheel.rotation.z = -veh.steerAngle * 2.1;
    }

    // Two-wheelers lean gracefully; four-wheelers feature realistic spring-damped body roll, accel squat & brake dive!
    const isTwoWheeler = spec.category === 'two_wheeler';
    const accelDelta = (veh.speed - this.vehPrevSpeed) / Math.max(dt, 0.008);
    this.vehPrevSpeed = veh.speed;

    if (isTwoWheeler) {
      const targetLean = steer * speedFactor * 0.27;
      veh.rig.group.rotation.z = THREE.MathUtils.damp(veh.rig.group.rotation.z, targetLean, 9, dt);
      veh.rig.bodyGroup.rotation.set(0, 0, 0);
      veh.rig.bodyGroup.position.y = Math.sin(this.elapsedTotal * 14) * 0.006 * speedFactor;
    } else if (veh.waterOnly) {
      const boatRoll = -steer * speedFactor * 0.14 + Math.sin(this.elapsedTotal * 2.4) * 0.03;
      const boatPitch = THREE.MathUtils.clamp(-veh.speed * 0.008, -0.12, 0.06) + Math.cos(this.elapsedTotal * 2.9) * 0.02;
      veh.rig.group.rotation.z = THREE.MathUtils.damp(veh.rig.group.rotation.z, boatRoll, 6, dt);
      veh.rig.bodyGroup.rotation.x = THREE.MathUtils.damp(veh.rig.bodyGroup.rotation.x, boatPitch, 6, dt);
    } else {
      veh.rig.group.rotation.z = THREE.MathUtils.damp(veh.rig.group.rotation.z, 0, 10, dt);
      const targetRoll = -steer * speedFactor * 0.055;
      const targetPitch = THREE.MathUtils.clamp(-accelDelta * 0.0026, -0.055, 0.055);
      this.vehSuspRoll = THREE.MathUtils.damp(this.vehSuspRoll, targetRoll, 9.5, dt);
      this.vehSuspPitch = THREE.MathUtils.damp(this.vehSuspPitch, targetPitch, 9.5, dt);
      veh.rig.bodyGroup.rotation.z = this.vehSuspRoll;
      veh.rig.bodyGroup.rotation.x = this.vehSuspPitch;
      veh.rig.bodyGroup.position.y =
        Math.sin(this.elapsedTotal * (8 + Math.abs(veh.speed) * 0.45)) * 0.012 * speedFactor;
    }

    for (const w of veh.rig.wheels) {
      w.rotation.x += veh.speed * dt * 1.9;
    }

    // Dynamic Headlights (lenses + soft light cones + real pooled SpotLight at dusk/night/lights-on)
    const isDuskOrNight = this.save.timeOfDay < 6.8 || this.save.timeOfDay > 18.4;
    const lightsActive = veh.headlightsOn || isDuskOrNight;
    const hlIntensity = lightsActive ? 2.1 : 0.25;
    for (const hm of veh.rig.headlightMeshes) {
      (hm.material as THREE.MeshStandardMaterial).emissiveIntensity = hlIntensity;
    }
    const showBeams = lightsActive && this.save.settings.graphics?.effectsQuality !== 'low';
    for (let i = 0; i < veh.rig.headlightBeams.length; i++) {
      veh.rig.headlightBeams[i].visible = showBeams;
    }

    if (lightsActive && !this.isSoftwareGl && this.save.settings.graphics?.effectsQuality !== 'low') {
      const sinR = Math.sin(veh.rotY);
      const cosR = Math.cos(veh.rotY);
      this.vehicleHeadlightSpot.position.set(veh.x + sinR * 1.7, veh.y + 1.05, veh.z + cosR * 1.7);
      this.vehicleHeadlightTarget.position.set(veh.x + sinR * 18, veh.y + 0.15, veh.z + cosR * 18);
      this.vehicleHeadlightTarget.updateMatrixWorld();
      this.vehicleHeadlightSpot.intensity = isDuskOrNight ? 4.8 : 2.2;
    } else {
      this.vehicleHeadlightSpot.intensity = 0;
    }

    // Responsive Brake Lights & Turn Signal Indicators
    const isBraking = handbrake || (throttle < -0.1 && veh.speed > 0.5);
    const brakeIntensity = isBraking ? 2.35 : lightsActive ? 0.95 : 0.45;
    for (let i = 0; i < veh.rig.taillightMats.length; i++) {
      veh.rig.taillightMats[i].emissiveIntensity = brakeIntensity;
    }
    const blinkOn = Math.sin(this.elapsedTotal * 12) > 0;
    for (let i = 0; i < veh.rig.leftIndicatorMats.length; i++) {
      veh.rig.leftIndicatorMats[i].emissiveIntensity = steer > 0.35 && blinkOn ? 2.1 : 0.05;
    }
    for (let i = 0; i < veh.rig.rightIndicatorMats.length; i++) {
      veh.rig.rightIndicatorMats[i].emissiveIntensity = steer < -0.35 && blinkOn ? 2.1 : 0.05;
    }

    // Wheel dust on off-road terrain & crisp tyre smoke during drifting / hard braking
    if (!veh.waterOnly && Math.abs(veh.speed) > 4.5) {
      this.smokeSpawnAccum += dt;
      const drifting = handbrake && Math.abs(veh.speed) > 7.5;
      const onRoad =
        Math.abs(veh.x) < 5.2 ||
        Math.abs(veh.z) < 5.2 ||
        Math.hypot(veh.x, veh.z) < 17.5 ||
        Math.abs(Math.abs(veh.x) - 48) < 4.8 ||
        Math.abs(Math.abs(veh.z) - 48) < 4.8;
      const spawnInterval = drifting ? 0.045 : !onRoad ? 0.095 : 999;
      if (this.smokeSpawnAccum >= spawnInterval) {
        this.smokeSpawnAccum = 0;
        const backX = veh.x - Math.sin(veh.rotY) * 1.45;
        const backZ = veh.z - Math.cos(veh.rotY) * 1.45;
        const dustColor = drifting
          ? '#f1f5f9'
          : getRegionAt(veh.x, veh.z) === 'coastal_town'
            ? '#e7d5ad'
            : '#c6b89e';
        this.spawnSmokeOrDust(backX, veh.y + 0.24, backZ, dustColor, drifting ? 1.15 : 0.82, drifting ? 0.72 : 0.55);
      }
    }

    // Dynamic subtle engine purr
    audioEngine.updateEngineSound(veh.engineOn, Math.abs(veh.speed) / spec.maxSpeed, spec.type);

    this.playerX = veh.x;
    this.playerY = veh.y;
    this.playerZ = veh.z;
    this.playerRotY = veh.rotY;
    const effectiveRoll = isTwoWheeler ? veh.rig.group.rotation.z : veh.rig.bodyGroup.rotation.z;
    this.positionPlayerInVehicle(veh.x, veh.y, veh.z, veh.rotY, effectiveRoll, spec.type, false, steer);

    if (!this.isDraggingCamera && Math.abs(veh.speed) > 1.2 && this.cameraView !== 'cockpit') {
      const targetYaw = veh.rotY + Math.PI;
      let diff = targetYaw - this.camYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.camYaw += diff * Math.min(1, dt * 3.8);
    }
  }

  private checkDashSlimeHits() {
    for (const s of this.slimes) {
      if (s.respawnTimer > 0 || s.hitFlash > 0.12) continue;
      const hitRad = s.variant === 'giant' ? 3.5 : 1.9;
      if (Math.hypot(s.x - this.playerX, s.z - this.playerZ) < hitRad) {
        this.damageSlime(s, 2);
      }
    }
  }

  private damageSlime(s: SlimeEntity, dmg: number) {
    s.hp -= dmg;
    s.hitFlash = 0.28;
    const ang = Math.atan2(s.x - this.playerX, s.z - this.playerZ);
    s.vx = Math.sin(ang) * 9;
    s.vz = Math.cos(ang) * 9;
    audioEngine.playSfx('slime_hit');
    this.spawnBurst(s.x, s.y + 0.9, s.z, '#c084fc', 10);

    if (s.hp <= 0) {
      s.mesh.visible = false;
      s.respawnTimer = s.variant === 'giant' ? 90 : 35;
      this.save.stats.slimesDefeated += 1;
      audioEngine.playSfx('slime_defeat');
      this.spawnBurst(s.x, s.y + 1.2, s.z, '#facc15', s.variant === 'giant' ? 28 : 14);

      if (s.variant === 'giant') {
        this.addItem('crystal', 4);
        this.addItem('slime_gel', 5);
        this.advanceAdventure('m_giant_slime_boss', 1);
        this.unlockMemory('ach_boss_slayer');
        this.notify('Giant Slime Defeated!', 'Shadow Forest ruins are peaceful again!', 'achievement');
      } else {
        this.addItem('slime_gel', 1);
        this.advanceAdventure('m_slime_outbreak', 1);
        if (this.save.stats.slimesDefeated >= 5) this.unlockMemory('ach_slime_hunter');
        this.notify('Slime Cleared!', '+1 Luminous Slime Gel keepsake', 'reward');
      }
      this.emitSaveChanged();
    }
  }

  private updateSlimes(dt: number) {
    for (const s of this.slimes) {
      if (s.respawnTimer > 0) {
        s.respawnTimer -= dt;
        if (s.respawnTimer <= 0) {
          s.hp = s.maxHp;
          s.x = s.homeX;
          s.z = s.homeZ;
          s.mesh.visible = true;
        }
        continue;
      }

      if (s.hitFlash > 0) s.hitFlash -= dt;
      if (s.attackCooldown > 0) s.attackCooldown -= dt;

      const dx = this.playerX - s.x;
      const dz = this.playerZ - s.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 55) continue;

      const aggroRange = s.variant === 'giant' ? 26 : 16;
      s.hopPhase += dt * (dist < aggroRange ? 5.2 : 2.6);
      const hop = Math.abs(Math.sin(s.hopPhase)) * (s.variant === 'giant' ? 1.1 : 0.65);
      const squash = 1 + Math.sin(s.hopPhase * 2) * 0.1;

      if (dist < aggroRange && dist > 1.2) {
        const chaseSpd = s.variant === 'giant' ? 4.4 : s.variant === 'shadow' ? 5.2 : 3.8;
        s.x += (dx / dist) * chaseSpd * dt;
        s.z += (dz / dist) * chaseSpd * dt;
        s.mesh.rotation.y = Math.atan2(dx, dz);
      }

      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.vx = THREE.MathUtils.damp(s.vx, 0, 7, dt);
      s.vz = THREE.MathUtils.damp(s.vz, 0, 7, dt);

      s.y = groundHeightAt(s.x, s.z);
      s.mesh.position.set(s.x, s.y + hop, s.z);
      s.mesh.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));

      if (
        (this.save.activeCompanion === 'tidepup' || this.save.activeCompanion === 'starwing') &&
        dist < 7 &&
        s.hitFlash <= 0 &&
        Math.random() < dt * 0.65
      ) {
        this.damageSlime(s, 1);
      }

      const contactRad = s.variant === 'giant' ? 2.5 : 1.15;
      if (
        !this.activeVehicle &&
        !this.passengerTraffic &&
        this.dashTimer <= 0 &&
        this.invulnTimer <= 0 &&
        dist < contactRad &&
        s.attackCooldown <= 0
      ) {
        s.attackCooldown = 1.3;
        this.invulnTimer = 1.1;
        this.save.hearts = Math.max(0, this.save.hearts - (s.variant === 'giant' ? 2 : 1));
        audioEngine.playSfx('hurt');
        this.spawnBurst(this.playerX, this.playerY + 1, this.playerZ, '#ef4444', 10);
        if (this.save.hearts <= 0) {
          this.save.hearts = this.save.maxHearts;
          this.playerX = -24;
          this.playerZ = 34;
          this.playerY = groundHeightAt(-24, 34);
          this.notify('Refreshed at Gleeful Care Clinic', 'All 5 hearts restored—ready to explore again!', 'info');
        }
        this.emitSaveChanged();
      }
    }
  }

  private updateResourcesAndFarms(dt: number) {
    const [focusX, focusZ] = this.getFocusPos();
    const cullSq = (this.currentDetailCullDist * 1.15) * (this.currentDetailCullDist * 1.15);
    for (const r of this.resources) {
      if (r.respawnTimer > 0) {
        r.respawnTimer -= dt;
        if (r.respawnTimer <= 0) {
          r.hp = r.maxHp;
        }
      }
      const dxFocus = r.x - focusX;
      const dzFocus = r.z - focusZ;
      const inRange = dxFocus * dxFocus + dzFocus * dzFocus <= cullSq;
      r.mesh.visible = r.respawnTimer <= 0 && inRange;
      if (r.shakeTimer > 0) {
        r.shakeTimer -= dt;
        r.mesh.rotation.z = Math.sin(r.shakeTimer * 48) * 0.14;
        if (r.shakeTimer <= 0) r.mesh.rotation.z = 0;
      }
    }

    let grewVisual = false;
    const growthMult = this.save.activeCompanion === 'mossling' ? 1.55 : 1.0;
    for (const p of this.save.farmPlots) {
      if (p.cropId && p.growth < 100) {
        const prevStep = Math.floor(p.growth / 25);
        p.growth = Math.min(100, p.growth + dt * (p.watered ? 5.2 : 1.8) * growthMult);
        if (Math.floor(p.growth / 25) !== prevStep) grewVisual = true;
      }
    }
    if (grewVisual) this.refreshFarmVisuals();
  }

  private updateActiveActivity(dt: number) {
    if (!this.activeActivity) {
      this.activityBeaconMesh.visible = false;
      return;
    }

    this.activeActivity.timeLeft -= dt;
    if (this.activeActivity.timeLeft <= 0) {
      this.notify('Activity Ended', `${this.activeActivity.title} finished. Try again whenever you like!`, 'info');
      this.activeActivity = null;
      this.activityBeaconMesh.visible = false;
      return;
    }

    const d = Math.hypot(this.playerX - this.activeActivity.targetX, this.playerZ - this.activeActivity.targetZ);
    if (d < 9.0) {
      if (this.activeActivity.checkpoints && this.activeActivity.currentCheckpoint !== undefined) {
        const nextIdx = this.activeActivity.currentCheckpoint + 1;
        if (nextIdx < this.activeActivity.checkpoints.length) {
          this.activeActivity.currentCheckpoint = nextIdx;
          const cp = this.activeActivity.checkpoints[nextIdx];
          this.activeActivity.targetX = cp.x;
          this.activeActivity.targetZ = cp.z;
          this.activeActivity.targetLabel = cp.label || `Checkpoint ${nextIdx + 1} / ${this.activeActivity.checkpoints.length}`;
          audioEngine.playSfx('spark');
          this.notify('Stop Reached!', this.activeActivity.targetLabel, 'info');
          return;
        }
      }

      const act = this.activeActivity;
      this.activeActivity = null;
      this.activityBeaconMesh.visible = false;
      this.save.stats.activitiesCompleted += 1;
      if (act.type === 'delivery') this.advanceAdventure('m_city_delivery', 1);
      audioEngine.playSfx('celebrate');
      this.notify(`Finished: ${act.title}`, 'What a great drive through Gleeful World!', 'achievement');
      this.emitSaveChanged();
      persistSaveData(this.save);
    }
  }

  private updateWaypoints() {
    if (this.activeActivity) {
      this.activityBeaconMesh.visible = true;
      this.activityBeaconMesh.position.set(
        this.activeActivity.targetX,
        groundHeightAt(this.activeActivity.targetX, this.activeActivity.targetZ) + 17,
        this.activeActivity.targetZ
      );
    } else {
      this.activityBeaconMesh.visible = false;
    }

    const tracked = this.save.trackedAdventureId
      ? ADVENTURES.find((m) => m.id === this.save.trackedAdventureId && this.save.adventures[m.id]?.status !== 'completed')
      : null;

    if (tracked) {
      this.beaconMesh.visible = true;
      this.beaconMesh.position.set(
        tracked.markerX,
        groundHeightAt(tracked.markerX, tracked.markerZ) + 17,
        tracked.markerZ
      );
    } else {
      this.beaconMesh.visible = false;
    }
  }

  private updateNearbyPrompt() {
    if (this.fishingActive) {
      this.currentPrompt = { type: 'fishing', id: 'reel', label: 'Reel In Catch', keyHint: 'E / Space' };
      return;
    }
    if (this.activeVehicle || this.passengerTraffic || this.photoModeActive) {
      this.currentPrompt = null;
      return;
    }

    if (this.sittingBenchId) {
      this.currentPrompt = {
        type: 'bench',
        id: this.sittingBenchId,
        label: 'Stand Up',
        sublabel: 'Or move with WASD / Joystick',
        keyHint: 'E / Space',
      };
      return;
    }

    let best: { prompt: InteractPrompt; dist: number } | null = null;
    const consider = (dist: number, limit: number, prompt: InteractPrompt) => {
      if (dist < limit && (!best || dist < best.dist)) {
        best = { prompt, dist };
      }
    };

    // Walkable 3D Home Interior interactive spots
    if (this.insideHomeId) {
      const lx = this.playerX - HOME_INTERIOR_ORIGIN.x;
      const lz = this.playerZ - HOME_INTERIOR_ORIGIN.z;
      consider(Math.hypot(lx - this.homeInterior.doorPos.x, lz - this.homeInterior.doorPos.z), 2.5, {
        type: 'interior_exit',
        id: 'exit_home',
        label: 'Step Outside Home',
        sublabel: 'Return to Open World',
        keyHint: 'E',
      });
      consider(Math.hypot(lx - this.homeInterior.bedPos.x, lz - this.homeInterior.bedPos.z), 2.6, {
        type: 'home_bed',
        id: 'home_bed',
        label: 'Rest & Sleep Until Morning',
        sublabel: 'Restores 5 Hearts · Sunlit Morning',
        keyHint: 'E',
      });
      consider(Math.hypot(lx - this.homeInterior.computerPos.x, lz - this.homeInterior.computerPos.z), 2.5, {
        type: 'home_computer',
        id: 'home_computer',
        label: 'Use Home Computer & Customizer',
        sublabel: 'Customize Walls, Floors, Furniture & Designs',
        keyHint: 'E',
      });
      consider(Math.hypot(lx - this.homeInterior.sofaPos.x, lz - this.homeInterior.sofaPos.z), 2.4, {
        type: 'bench',
        id: 'interior_sofa',
        label: 'Sit on Living Room Sofa',
        sublabel: 'Relax Indoors',
        keyHint: 'E',
      });
      this.currentPrompt = best ? (best as { prompt: InteractPrompt }).prompt : null;
      return;
    }

    // Jacky Gleeful Creative World Interactive Exhibits
    for (const ex of this.creativeExhibits) {
      consider(Math.hypot(ex.x - this.playerX, ex.z - this.playerZ), 4.6, {
        type: 'creative_exhibit',
        id: ex.id,
        label: ex.label,
        sublabel: ex.sublabel,
        keyHint: 'E',
      });
    }

    // Photo & Discovery Landmark Spot
    consider(
      Math.hypot(CREATIVE_WORLD_LANDMARK.photoSpotX - this.playerX, CREATIVE_WORLD_LANDMARK.photoSpotZ - this.playerZ),
      4.5,
      {
        type: 'photo_spot',
        id: 'photo_spot',
        label: 'Open Photo Spot & Snap Screenshot',
        sublabel: 'Jacky Gleeful World Landmark',
        keyHint: 'E',
      }
    );

    // NPCs
    for (const n of this.npcs) {
      consider(Math.hypot(n.x - this.playerX, n.z - this.playerZ), 4.5, {
        type: 'npc',
        id: n.def.id,
        label: `Talk to ${n.def.name}`,
        sublabel: n.def.role,
        keyHint: 'E',
      });
    }

    // Parked Free Vehicles
    for (const v of this.vehicles) {
      const spec = VEHICLES.find((s) => s.id === v.specId);
      consider(Math.hypot(v.x - this.playerX, v.z - this.playerZ), 5.4, {
        type: 'vehicle',
        id: v.id,
        label: `Drive ${spec?.name || 'Vehicle'}`,
        sublabel: 'Free · Automatic Driving Music',
        keyHint: 'F / E',
      });
    }

    // Passing City Transit / Traffic (Board as Passenger!)
    for (const tv of this.traffic) {
      consider(Math.hypot(tv.x - this.playerX, tv.z - this.playerZ), 7.8, {
        type: 'passenger',
        id: tv.id,
        label: `Ride ${tv.name} as Passenger`,
        sublabel: 'Scenic City Loop · Free Transit',
        keyHint: 'G / E',
      });
    }

    // Discovery Chests
    for (const c of this.chests) {
      if (c.opened) continue;
      consider(Math.hypot(c.x - this.playerX, c.z - this.playerZ), 3.8, {
        type: 'chest',
        id: c.id,
        label: 'Open Discovery Chest',
        keyHint: 'E',
      });
    }

    // Wild Creatures
    for (const cr of this.creatures) {
      const def = CREATURES.find((d) => d.species === cr.species);
      consider(Math.hypot(cr.mesh.position.x - this.playerX, cr.mesh.position.z - this.playerZ), 4.5, {
        type: 'creature',
        id: cr.species,
        label: `Befriend ${def?.name || cr.species}`,
        sublabel: def?.ability,
        keyHint: 'E',
      });
    }

    // Free Community Venues (Cafes, Showrooms, Boutique, Market, Furniture)
    for (const b of VENUES) {
      consider(Math.hypot(b.x - this.playerX, b.z - this.playerZ), 9.5, {
        type: 'venue',
        id: b.id,
        label: `Visit ${b.name}`,
        sublabel: 'Open Community Venue · All Free',
        keyHint: 'E',
      });
    }

    // Free Homes
    for (const p of PROPERTIES) {
      consider(Math.hypot(p.x - this.playerX, p.z - this.playerZ), 8.5, {
        type: 'property',
        id: p.id,
        label: `Enter ${p.name}`,
        sublabel: 'Free Home · Rest & Decorate',
        keyHint: 'E',
      });
    }

    // Farm plots
    for (const p of this.save.farmPlots) {
      const label = !p.cropId
        ? 'Plant Seeds (Free)'
        : p.growth >= 100
          ? 'Harvest Crop'
          : p.watered
            ? `Growing (${Math.floor(p.growth)}%)`
            : 'Water Crop';
      consider(Math.hypot(p.x - this.playerX, p.z - this.playerZ), 3.6, {
        type: 'farm',
        id: p.id,
        label,
        sublabel: 'Green Valley Farm',
        keyHint: 'E',
      });
    }

    // Coastal Pier Fishing spot
    if (isOnPier(this.playerX, this.playerZ) && this.playerZ > 142) {
      consider(1.0, 5.0, {
        type: 'fishing',
        id: 'pier_fish',
        label: 'Cast Fishing Line',
        sublabel: 'Coastal Town Pier',
        keyHint: 'E',
      });
    }

    // Central Plaza Fountain Heal
    if (this.save.hearts < this.save.maxHearts) {
      consider(Math.hypot(this.playerX, this.playerZ), 6.2, {
        type: 'heal',
        id: 'plaza_fountain',
        label: 'Rest at Gleeful Fountain',
        sublabel: 'Restore 5 Hearts',
        keyHint: 'E',
      });
    }

    // Optional resource nodes
    for (const r of this.resources) {
      if (r.respawnTimer > 0) continue;
      const d = Math.hypot(r.x - this.playerX, r.z - this.playerZ);
      if (d < 3.6) {
        consider(d, 3.6, {
          type: r.kind === 'tree' ? 'tree' : 'mineral',
          id: r.id,
          label: r.kind === 'tree' ? 'Chop Tree' : r.kind === 'crystal' ? 'Harvest Glow Crystal' : 'Mine Alpine Stone',
          keyHint: 'E',
        });
      }
    }

    // Interactive World Setpieces (Benches, Playground, Basketball, Gates, Viewpoints)
    if (this.setpieces) {
      for (const b of this.setpieces.benches) {
        consider(Math.hypot(b.x - this.playerX, b.z - this.playerZ), 3.0, {
          type: 'bench',
          id: b.id,
          label: `Sit on ${b.label}`,
          sublabel: 'Relax & Enjoy the View',
          keyHint: 'E',
        });
      }
      consider(Math.hypot(this.setpieces.playgroundX - this.playerX, this.setpieces.playgroundZ - this.playerZ), 6.2, {
        type: 'playground',
        id: 'playground_spin',
        label: 'Play on Park Swings & Carousel',
        sublabel: 'Gleeful Park Playground',
        keyHint: 'E',
      });
      consider(Math.hypot(this.setpieces.basketball.courtX - this.playerX, this.setpieces.basketball.courtZ - this.playerZ), 6.8, {
        type: 'basketball',
        id: 'basketball_shoot',
        label: 'Shoot Basketball Hoop!',
        sublabel: 'Downtown Street Court',
        keyHint: 'E',
      });
      for (const g of this.setpieces.gates) {
        consider(Math.hypot(g.x - this.playerX, g.z - this.playerZ), 3.6, {
          type: 'gate',
          id: g.id,
          label: g.isOpen ? `Close ${g.label}` : `Open ${g.label}`,
          sublabel: 'Interactive Gate',
          keyHint: 'E',
        });
      }
      for (const lm of WORLD_LANDMARKS) {
        if (lm.category === 'viewpoint' || lm.category === 'hidden') {
          consider(Math.hypot(lm.x - this.playerX, lm.z - this.playerZ), 4.8, {
            type: 'viewpoint',
            id: lm.id,
            label: `Admire ${lm.name}`,
            sublabel: 'Scenic Overlook · Press P for Photo Mode',
            keyHint: 'E',
          });
        }
      }
    }

    this.currentPrompt = best ? (best as { prompt: InteractPrompt }).prompt : null;
  }

  private computeFollowCameraTargets(outPos: THREE.Vector3, outLook: THREE.Vector3) {
    // Photo Mode Orbit Camera anywhere in the world!
    if (this.photoModeActive) {
      const horiz = Math.cos(this.photoModePitch) * this.photoModeDist;
      const vert = Math.sin(this.photoModePitch) * this.photoModeDist + 1.5;
      const cx = this.playerX + Math.sin(this.photoModeYaw) * horiz;
      const cz = this.playerZ + Math.cos(this.photoModeYaw) * horiz;
      const minY = this.insideHomeId ? HOME_INTERIOR_ORIGIN.y + 0.6 : groundHeightAt(cx, cz) + 0.85;
      const maxY = this.insideHomeId ? HOME_INTERIOR_ORIGIN.y + 4.0 : 999;
      outPos.set(
        this.insideHomeId ? THREE.MathUtils.clamp(cx, HOME_INTERIOR_ORIGIN.x - 6.1, HOME_INTERIOR_ORIGIN.x + 6.1) : cx,
        THREE.MathUtils.clamp(Math.max(this.playerY + vert, minY), minY, maxY),
        this.insideHomeId ? THREE.MathUtils.clamp(cz, HOME_INTERIOR_ORIGIN.z - 5.1, HOME_INTERIOR_ORIGIN.z + 5.1) : cz
      );
      outLook.set(this.playerX, this.playerY + 1.38, this.playerZ);
      return;
    }

    // Photo Spot postcard camera framing!
    if (this.photoFramingActive) {
      const px = CREATIVE_WORLD_LANDMARK.photoSpotX;
      const pz = CREATIVE_WORLD_LANDMARK.photoSpotZ;
      const py = groundHeightAt(px, pz) + 0.16;
      outPos.set(px + 2.8, py + 2.5, pz + 6.4);
      outLook.set(px + 0.2, py + 1.8, pz - 0.5);
      return;
    }

    const inVeh = Boolean(this.activeVehicle || this.passengerTraffic);
    const fx = this.activeVehicle ? this.activeVehicle.x : this.passengerTraffic ? this.passengerTraffic.x : this.playerX;
    const fy = this.activeVehicle ? this.activeVehicle.y : this.passengerTraffic ? this.passengerTraffic.y : this.playerY;
    const fz = this.activeVehicle ? this.activeVehicle.z : this.passengerTraffic ? this.passengerTraffic.z : this.playerZ;
    const fRot = this.activeVehicle ? this.activeVehicle.rotY : this.passengerTraffic ? this.passengerTraffic.rotY : this.playerRotY;

    // First-Person / Cockpit Dashboard Camera inside vehicles!
    if (inVeh && this.cameraView === 'cockpit') {
      const vType = this.activeVehicle
        ? VEHICLES.find((v) => v.id === this.activeVehicle!.specId)?.type
        : this.passengerTraffic?.type;
      const eyeY =
        vType === 'bus' || vType === 'fire_truck'
          ? 2.45
          : vType === 'excavator'
            ? 2.6
            : vType === 'truck' || vType === 'tractor'
              ? 2.1
              : 1.52;
      const fwd = vType === 'bus' || vType === 'fire_truck' ? 1.8 : 0.45;
      outPos.set(fx + Math.sin(fRot) * fwd, fy + eyeY, fz + Math.cos(fRot) * fwd);
      outLook.set(fx + Math.sin(fRot) * 18, fy + eyeY - 0.15, fz + Math.cos(fRot) * 18);
      return;
    }

    // Cozy Indoor Follow Camera clamped safely inside home walls & ceiling
    if (this.insideHomeId) {
      const dist = Math.min(this.camDistance, 4.6);
      const horiz = Math.cos(this.camPitch) * dist;
      const vert = Math.sin(this.camPitch) * dist + 1.65;
      const cx = THREE.MathUtils.clamp(fx + Math.sin(this.camYaw) * horiz, HOME_INTERIOR_ORIGIN.x - 6.2, HOME_INTERIOR_ORIGIN.x + 6.2);
      const cz = THREE.MathUtils.clamp(fz + Math.cos(this.camYaw) * horiz, HOME_INTERIOR_ORIGIN.z - 5.2, HOME_INTERIOR_ORIGIN.z + 5.2);
      const cy = THREE.MathUtils.clamp(fy + vert, HOME_INTERIOR_ORIGIN.y + 1.2, HOME_INTERIOR_ORIGIN.y + 3.9);
      outPos.set(cx, cy, cz);
      outLook.set(fx, fy + 1.45, fz);
      return;
    }

    const dist = inVeh ? Math.max(this.camDistance, this.cameraView === 'wide' ? 15.2 : 11.4) : this.camDistance;
    const horiz = Math.cos(this.camPitch) * dist;
    const vert = Math.sin(this.camPitch) * dist + (inVeh ? 2.4 : 2.1);

    const cx = fx + Math.sin(this.camYaw) * horiz;
    const cz = fz + Math.cos(this.camYaw) * horiz;
    const minGround = groundHeightAt(cx, cz) + 1.35;

    // Gentle speed look-ahead while driving for cinematic road sightlines
    const lookAhead = this.activeVehicle ? THREE.MathUtils.clamp(this.activeVehicle.speed * 0.085, -1.2, 2.8) : 0;
    outPos.set(cx, Math.max(fy + vert, minGround), cz);
    outLook.set(fx + Math.sin(fRot) * lookAhead, fy + 1.55, fz + Math.cos(fRot) * lookAhead);
  }

  private computeTitleCameraTargets(outPos: THREE.Vector3, outLook: THREE.Vector3) {
    const info = REGIONS[this.previewRegionId];
    const [bx, by, bz] = info.previewCamPos;
    const [lx, ly, lz] = info.previewLookAt;

    const dx = bx - lx;
    const dz = bz - lz;
    const rad = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz) + Math.sin(this.titleOrbitAngle) * 0.28;
    const cx = lx + Math.sin(angle) * rad;
    const cz = lz + Math.cos(angle) * rad;
    const cy = Math.max(by, groundHeightAt(cx, cz) + 6);

    outPos.set(cx, cy, cz);
    outLook.set(lx - 4, ly, lz);
  }

  private updateCamera(dt: number) {
    if (this.mode === 'title') {
      this.titleOrbitAngle += dt * 0.14;
      this.computeTitleCameraTargets(_camGoal, _lookGoal);
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camGoal.x, 3.2, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camGoal.y, 3.2, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camGoal.z, 3.2, dt);
      this.currentLookAt.x = THREE.MathUtils.damp(this.currentLookAt.x, _lookGoal.x, 3.4, dt);
      this.currentLookAt.y = THREE.MathUtils.damp(this.currentLookAt.y, _lookGoal.y, 3.4, dt);
      this.currentLookAt.z = THREE.MathUtils.damp(this.currentLookAt.z, _lookGoal.z, 3.4, dt);
      this.camera.lookAt(this.currentLookAt);
      return;
    }

    if (this.mode === 'transition_in') {
      this.transitionProgress = Math.min(1, this.transitionProgress + dt * 0.92);
      const t =
        this.transitionProgress < 0.5
          ? 4 * this.transitionProgress * this.transitionProgress * this.transitionProgress
          : 1 - Math.pow(-2 * this.transitionProgress + 2, 3) / 2;

      this.computeFollowCameraTargets(_camGoal, _lookGoal);
      _v1.lerpVectors(this.transitionStartPos, _camGoal, t);
      _v1.y += Math.sin(t * Math.PI) * 3.8;
      this.camera.position.copy(_v1);

      this.currentLookAt.lerpVectors(this.transitionStartLook, _lookGoal, t);
      this.camera.lookAt(this.currentLookAt);

      if (this.transitionProgress >= 1) {
        this.mode = 'playing';
        this.callbacks.onModeChanged('playing');
        this.emitHudSnapshot();
      }
      return;
    }

    if (this.mode === 'transition_out') {
      this.transitionProgress = Math.min(1, this.transitionProgress + dt * 1.05);
      const t = 1 - Math.pow(1 - this.transitionProgress, 3);
      this.computeTitleCameraTargets(_camGoal, _lookGoal);
      this.camera.position.lerpVectors(this.transitionStartPos, _camGoal, t);
      this.currentLookAt.lerpVectors(this.transitionStartLook, _lookGoal, t);
      this.camera.lookAt(this.currentLookAt);
      if (this.transitionProgress >= 1) {
        this.mode = 'title';
        this.callbacks.onModeChanged('title');
      }
      return;
    }

    this.computeFollowCameraTargets(_camGoal, _lookGoal);
    const snapRate = (this.activeVehicle || this.passengerTraffic) && this.cameraView === 'cockpit' ? 18 : 7.8;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camGoal.x, snapRate, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camGoal.y, snapRate, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camGoal.z, snapRate, dt);

    this.currentLookAt.x = THREE.MathUtils.damp(this.currentLookAt.x, _lookGoal.x, 12, dt);
    this.currentLookAt.y = THREE.MathUtils.damp(this.currentLookAt.y, _lookGoal.y, 12, dt);
    this.currentLookAt.z = THREE.MathUtils.damp(this.currentLookAt.z, _lookGoal.z, 12, dt);
    this.camera.lookAt(this.currentLookAt);

    const speedRatio = this.activeVehicle ? Math.min(1, Math.abs(this.activeVehicle.speed) / 38) : 0;
    const targetFov = (this.activeVehicle || this.passengerTraffic) && this.cameraView === 'cockpit' ? 68 + speedRatio * 6 : 58 + speedRatio * 10;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private emitHudSnapshot() {
    const [focusX, focusZ] = this.getFocusPos();
    const region = getRegionAt(focusX, focusZ);
    const inCreativeWorld =
      Math.hypot(focusX - CREATIVE_WORLD_LANDMARK.x, focusZ - CREATIVE_WORLD_LANDMARK.z) <
      CREATIVE_WORLD_LANDMARK.radius;

    const trackedDef = this.save.trackedAdventureId
      ? ADVENTURES.find((m) => m.id === this.save.trackedAdventureId && this.save.adventures[m.id]?.status !== 'completed')
      : null;
    const trackedProg = trackedDef ? this.save.adventures[trackedDef.id]?.progress || 0 : 0;

    const giant = this.slimes.find((s) => s.variant === 'giant' && s.respawnTimer <= 0);
    let bossState: HudSnapshot['bossState'] = null;
    if (giant && Math.hypot(giant.x - focusX, giant.z - focusZ) < 34) {
      bossState = { name: 'Giant Slime King', hp: giant.hp, maxHp: giant.maxHp };
    }

    const minimapEntities: HudSnapshot['minimapEntities'] = [
      { x: CREATIVE_WORLD_LANDMARK.x, z: CREATIVE_WORLD_LANDMARK.z, kind: 'creative' },
    ];
    for (const v of this.vehicles) minimapEntities.push({ x: v.x, z: v.z, kind: 'vehicle' });
    for (const n of this.npcs) minimapEntities.push({ x: n.x, z: n.z, kind: 'npc' });
    for (const s of this.slimes) {
      if (s.respawnTimer <= 0) minimapEntities.push({ x: s.x, z: s.z, kind: 'enemy' });
    }
    for (const b of VENUES) minimapEntities.push({ x: b.x, z: b.z, kind: 'venue' });
    for (const p of PROPERTIES) minimapEntities.push({ x: p.x, z: p.z, kind: 'property' });
    for (const lm of WORLD_LANDMARKS) minimapEntities.push({ x: lm.x, z: lm.z, kind: 'landmark' });
    if (trackedDef) minimapEntities.push({ x: trackedDef.markerX, z: trackedDef.markerZ, kind: 'adventure' });
    if (this.activeActivity) minimapEntities.push({ x: this.activeActivity.targetX, z: this.activeActivity.targetZ, kind: 'activity' });

    const vehSpec = this.activeVehicle ? VEHICLES.find((v) => v.id === this.activeVehicle!.specId) : null;
    const inVehicle = Boolean(this.activeVehicle || this.passengerTraffic);
    const insideHomeName = this.insideHomeId
      ? PROPERTIES.find((p) => p.id === this.insideHomeId)?.name || 'Gleeful Home'
      : null;
    const walkingWithNpcName = this.walkingWithNpcId
      ? NPCS.find((n) => n.id === this.walkingWithNpcId)?.name || null
      : null;

    this.callbacks.onHudUpdate({
      x: focusX,
      y: this.playerY,
      z: focusZ,
      rotY: this.playerRotY,
      region,
      regionName: insideHomeName || (inCreativeWorld ? CREATIVE_WORLD_LANDMARK.name : REGIONS[region].name),
      inCreativeWorld,
      hearts: this.save.hearts,
      maxHearts: this.save.maxHearts,
      timeOfDay: this.save.timeOfDay,
      weather: this.save.weather,
      inVehicle,
      passengerMode: Boolean(this.passengerTraffic),
      vehicleName: this.activeVehicle
        ? vehSpec?.name || 'Vehicle'
        : this.passengerTraffic
          ? this.passengerTraffic.name
          : null,
      vehicleType: this.activeVehicle ? vehSpec?.type || null : this.passengerTraffic ? this.passengerTraffic.type : null,
      vehicleSpeedKmh: this.activeVehicle
        ? Math.round(Math.abs(this.activeVehicle.speed) * 4.2)
        : this.passengerTraffic
          ? this.passengerTraffic.currentSpeedKmh
          : 0,
      engineOn: this.activeVehicle ? this.activeVehicle.engineOn : true,
      vehicleLocked: this.activeVehicle ? this.activeVehicle.locked : false,
      vehicleHealth: this.activeVehicle ? this.activeVehicle.health : 100,
      headlightsOn: this.activeVehicle ? this.activeVehicle.headlightsOn : false,
      cameraView: this.cameraView,
      drivingTrackName: inVehicle ? audioEngine.getCurrentDrivingTrackName() : null,
      dashCooldownRatio: Math.min(1, this.dashCooldown / 0.85),
      prompt: this.currentPrompt,
      activeActivity: this.activeActivity ? { ...this.activeActivity } : null,
      trackedAdventure: trackedDef
        ? {
            id: trackedDef.id,
            title: trackedDef.title,
            objectiveText: trackedDef.objectiveText,
            progress: trackedProg,
            targetCount: trackedDef.targetCount,
            markerX: trackedDef.markerX,
            markerZ: trackedDef.markerZ,
          }
        : null,
      bossState,
      fishingState: this.fishingActive
        ? {
            active: true,
            cursor: this.fishingCursor,
            sweetStart: this.fishingSweetStart,
            sweetEnd: this.fishingSweetEnd,
          }
        : null,
      isSwimming: !inVehicle && !this.insideHomeId && isInWater(this.playerX, this.playerZ),
      isSitting: Boolean(this.sittingBenchId),
      insideHomeId: this.insideHomeId,
      insideHomeName,
      walkingWithNpcName,
      photoModeActive: this.photoModeActive,
      minimapEntities,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material?.dispose();
      }
    });
    for (let i = 0; i < this.managedTextures.length; i++) {
      this.managedTextures[i].dispose();
    }
    this.managedTextures = [];
    if (this.playerRig) disposeCharacterRigTextures(this.playerRig);
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

export { _v2, _v3 };
