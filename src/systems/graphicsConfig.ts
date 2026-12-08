import {
  EffectsQuality,
  FrameRatePreference,
  GraphicsQualityPreset,
  GraphicsSettings,
  ShadowQuality,
  TextureQuality,
  ViewDistanceLevel,
} from '../types/game';

export const GRAPHICS_PRESETS: Record<GraphicsQualityPreset, GraphicsSettings> = {
  low: {
    preset: 'low',
    shadowQuality: 'off',
    textureQuality: 'low',
    antiAliasing: false,
    renderResolution: 0.75,
    viewDistance: 'short',
    effectsQuality: 'low',
    frameRate: 30,
  },
  medium: {
    preset: 'medium',
    shadowQuality: 'low',
    textureQuality: 'medium',
    antiAliasing: true,
    renderResolution: 0.9,
    viewDistance: 'medium',
    effectsQuality: 'medium',
    frameRate: 60,
  },
  high: {
    preset: 'high',
    shadowQuality: 'medium',
    textureQuality: 'high',
    antiAliasing: true,
    renderResolution: 1.0,
    viewDistance: 'far',
    effectsQuality: 'high',
    frameRate: 60,
  },
  ultra: {
    preset: 'ultra',
    shadowQuality: 'high',
    textureQuality: 'high',
    antiAliasing: true,
    renderResolution: 1.25,
    viewDistance: 'ultra',
    effectsQuality: 'high',
    frameRate: 'unlimited',
  },
};

export interface DeviceGraphicsRecommendation {
  settings: GraphicsSettings;
  profileLabel: string;
  summary: string;
  isMobile: boolean;
  isSoftwareGl: boolean;
}

const VALID_PRESETS = new Set<GraphicsQualityPreset>(['low', 'medium', 'high', 'ultra']);
const VALID_SHADOWS = new Set<ShadowQuality>(['off', 'low', 'medium', 'high']);
const VALID_TEXTURES = new Set<TextureQuality>(['low', 'medium', 'high']);
const VALID_VIEW_DISTANCES = new Set<ViewDistanceLevel>(['short', 'medium', 'far', 'ultra']);
const VALID_EFFECTS = new Set<EffectsQuality>(['low', 'medium', 'high']);

export function mapPresetToLegacyQuality(preset: GraphicsQualityPreset): 'low' | 'medium' | 'high' {
  if (preset === 'low') return 'low';
  if (preset === 'medium') return 'medium';
  return 'high';
}

export function getPresetSettings(preset: GraphicsQualityPreset): GraphicsSettings {
  return { ...GRAPHICS_PRESETS[preset] };
}

export function detectSoftwareWebGLRenderer(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

let cachedRecommendation: DeviceGraphicsRecommendation | null = null;

export function detectRecommendedGraphicsSettings(): DeviceGraphicsRecommendation {
  if (cachedRecommendation) {
    return {
      ...cachedRecommendation,
      settings: { ...cachedRecommendation.settings },
    };
  }

  if (typeof navigator === 'undefined' || typeof window === 'undefined') {
    cachedRecommendation = {
      settings: getPresetSettings('high'),
      profileLabel: 'Balanced Desktop',
      summary: 'Crisp shadows, high-detail textures, and smooth 60 FPS pacing.',
      isMobile: false,
      isSoftwareGl: false,
    };
    return { ...cachedRecommendation, settings: { ...cachedRecommendation.settings } };
  }

  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const touchPoints = navigator.maxTouchPoints || 0;
  const smallViewport = Math.min(window.innerWidth || 1280, window.innerHeight || 720) <= 820;
  const isMobile = isMobileUa || (touchPoints > 1 && smallViewport);
  const cores = navigator.hardwareConcurrency || 4;
  const deviceMem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;
  const isSoftwareGl = detectSoftwareWebGLRenderer();

  let rec: DeviceGraphicsRecommendation;

  if (isSoftwareGl) {
    rec = {
      settings: {
        ...GRAPHICS_PRESETS.low,
        renderResolution: 0.75,
        shadowQuality: 'off',
        effectsQuality: 'low',
        frameRate: 30,
      },
      profileLabel: 'Compatibility Safe Mode',
      summary: 'Software WebGL detected — tuned for responsive, stutter-free playback.',
      isMobile,
      isSoftwareGl: true,
    };
  } else if (isMobile) {
    if (cores >= 8 && deviceMem >= 6) {
      rec = {
        settings: {
          ...GRAPHICS_PRESETS.medium,
          textureQuality: 'high',
          renderResolution: 0.95,
          viewDistance: 'far',
          frameRate: 60,
        },
        profileLabel: isAndroid ? 'Android High-Performance' : 'Mobile High-Performance',
        summary: 'Tuned for smooth 60 FPS with crisp mobile textures and clean shadows.',
        isMobile: true,
        isSoftwareGl: false,
      };
    } else if (cores <= 4 || deviceMem <= 3) {
      rec = {
        settings: {
          ...GRAPHICS_PRESETS.low,
          textureQuality: 'medium',
          renderResolution: 0.8,
          viewDistance: 'medium',
          frameRate: 30,
        },
        profileLabel: isAndroid ? 'Android Battery Saver' : 'Mobile Smooth Mode',
        summary: 'Lightweight lighting and effects for cool, consistent mobile frame rates.',
        isMobile: true,
        isSoftwareGl: false,
      };
    } else {
      rec = {
        settings: {
          ...GRAPHICS_PRESETS.medium,
          renderResolution: 0.85,
          frameRate: 60,
        },
        profileLabel: isAndroid ? 'Android Balanced' : 'Mobile Balanced',
        summary: 'Balanced shadows, smooth ocean waves, and responsive touch controls.',
        isMobile: true,
        isSoftwareGl: false,
      };
    }
  } else {
    if (cores >= 8 && deviceMem >= 8) {
      rec = {
        settings: getPresetSettings('high'),
        profileLabel: 'High-Detail PC',
        summary: 'Rich dynamic shadows, full textures, animated water & atmospheric effects at 60 FPS.',
        isMobile: false,
        isSoftwareGl: false,
      };
    } else if (cores <= 4) {
      rec = {
        settings: getPresetSettings('medium'),
        profileLabel: 'Balanced Laptop / PC',
        summary: 'Smooth 60 FPS with clean lighting, soft shadows, and optimized draw distance.',
        isMobile: false,
        isSoftwareGl: false,
      };
    } else {
      rec = {
        settings: getPresetSettings('high'),
        profileLabel: 'Desktop Standard',
        summary: 'Modern sunlit lighting, detailed vehicles, and smooth 60 FPS gameplay.',
        isMobile: false,
        isSoftwareGl: false,
      };
    }
  }

  cachedRecommendation = rec;
  return { ...rec, settings: { ...rec.settings } };
}

export function sanitizeGraphicsSettings(
  raw: unknown,
  legacyQuality?: 'low' | 'medium' | 'high'
): GraphicsSettings {
  const recommended = detectRecommendedGraphicsSettings().settings;
  const fallbackPreset: GraphicsQualityPreset =
    legacyQuality === 'low'
      ? 'low'
      : legacyQuality === 'medium'
        ? 'medium'
        : legacyQuality === 'high'
          ? 'high'
          : recommended.preset;
  const base = raw ? getPresetSettings(fallbackPreset) : recommended;

  if (!raw || typeof raw !== 'object') {
    return legacyQuality ? getPresetSettings(fallbackPreset) : { ...recommended };
  }

  const g = raw as Partial<GraphicsSettings>;
  const preset: GraphicsQualityPreset =
    typeof g.preset === 'string' && VALID_PRESETS.has(g.preset as GraphicsQualityPreset)
      ? (g.preset as GraphicsQualityPreset)
      : base.preset;
  const presetBase = GRAPHICS_PRESETS[preset];

  const shadowQuality: ShadowQuality =
    typeof g.shadowQuality === 'string' && VALID_SHADOWS.has(g.shadowQuality as ShadowQuality)
      ? (g.shadowQuality as ShadowQuality)
      : presetBase.shadowQuality;

  const textureQuality: TextureQuality =
    typeof g.textureQuality === 'string' && VALID_TEXTURES.has(g.textureQuality as TextureQuality)
      ? (g.textureQuality as TextureQuality)
      : presetBase.textureQuality;

  const viewDistance: ViewDistanceLevel =
    typeof g.viewDistance === 'string' && VALID_VIEW_DISTANCES.has(g.viewDistance as ViewDistanceLevel)
      ? (g.viewDistance as ViewDistanceLevel)
      : presetBase.viewDistance;

  const effectsQuality: EffectsQuality =
    typeof g.effectsQuality === 'string' && VALID_EFFECTS.has(g.effectsQuality as EffectsQuality)
      ? (g.effectsQuality as EffectsQuality)
      : presetBase.effectsQuality;

  const frameRate: FrameRatePreference =
    g.frameRate === 30 || g.frameRate === 60 || g.frameRate === 'unlimited'
      ? g.frameRate
      : presetBase.frameRate;

  const renderResolution =
    typeof g.renderResolution === 'number' && Number.isFinite(g.renderResolution)
      ? Math.round(Math.max(0.65, Math.min(1.5, g.renderResolution)) * 100) / 100
      : presetBase.renderResolution;

  return {
    preset,
    shadowQuality,
    textureQuality,
    antiAliasing: typeof g.antiAliasing === 'boolean' ? g.antiAliasing : presetBase.antiAliasing,
    renderResolution,
    viewDistance,
    effectsQuality,
    frameRate,
  };
}

export function getViewDistanceConfig(level: ViewDistanceLevel): {
  cameraFar: number;
  fogScale: number;
  detailCullDist: number;
  npcCullDist: number;
} {
  switch (level) {
    case 'short':
      return { cameraFar: 280, fogScale: 1.38, detailCullDist: 95, npcCullDist: 105 };
    case 'medium':
      return { cameraFar: 380, fogScale: 1.12, detailCullDist: 140, npcCullDist: 150 };
    case 'far':
      return { cameraFar: 520, fogScale: 0.94, detailCullDist: 210, npcCullDist: 220 };
    case 'ultra':
      return { cameraFar: 660, fogScale: 0.8, detailCullDist: 320, npcCullDist: 320 };
  }
}

export function getShadowMapConfig(quality: ShadowQuality): {
  enabled: boolean;
  mapSize: number;
  frustumHalf: number;
} {
  switch (quality) {
    case 'off':
      return { enabled: false, mapSize: 512, frustumHalf: 48 };
    case 'low':
      return { enabled: true, mapSize: 1024, frustumHalf: 52 };
    case 'medium':
      return { enabled: true, mapSize: 2048, frustumHalf: 68 };
    case 'high':
      return { enabled: true, mapSize: 3072, frustumHalf: 84 };
  }
}

export function getAnisotropyForQuality(quality: TextureQuality, maxSupported: number): number {
  const cap = Math.max(1, maxSupported || 4);
  if (quality === 'low') return 1;
  if (quality === 'medium') return Math.min(4, cap);
  return Math.min(8, cap);
}
