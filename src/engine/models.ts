import * as THREE from 'three';
import { attachFoliageWindShader } from './terrain';
import {
  AgeGroup,
  BodyBuild,
  CreatureSpecies,
  EyeColor,
  EyeShape,
  EyebrowStyle,
  FaceShape,
  FacialHairStyle,
  GenderPresentation,
  LipShape,
  NoseShape,
  OutfitStyle,
  PlayerCustomization,
  ShoeStyle,
  StudioAnimationPreset,
  VehicleType,
} from '../types/game';

export type FaceExpression =
  | 'neutral'
  | 'smile'
  | 'happy'
  | 'serious'
  | 'surprised'
  | 'thoughtful'
  | 'talking'
  | 'laughing'
  | 'focused';

export interface FaceAnimRig {
  leftEyeSocket: THREE.Group;
  rightEyeSocket: THREE.Group;
  noseGroup: THREE.Group;
  leftEyePivot: THREE.Group;
  rightEyePivot: THREE.Group;
  leftUpperLid: THREE.Group;
  rightUpperLid: THREE.Group;
  leftLowerLid: THREE.Group;
  rightLowerLid: THREE.Group;
  leftBrow: THREE.Object3D;
  rightBrow: THREE.Object3D;
  upperLipGroup: THREE.Group;
  lowerLipGroup: THREE.Group;
  mouthCavity: THREE.Mesh;
  leftSmileCorner: THREE.Mesh;
  rightSmileCorner: THREE.Mesh;
  baseLipScaleX: number;
  baseUpperLipScaleY: number;
  baseLowerLipScaleY: number;
  blinkTimer: number;
  nextBlinkAt: number;
  isDoubleBlink: boolean;
  saccadeTimer: number;
  nextSaccadeAt: number;
  targetEyeYaw: number;
  targetEyePitch: number;
  eyeYaw: number;
  eyePitch: number;
  smileAmount: number;
  talkAmount: number;
  laughAmount: number;
  surpriseAmount: number;
  thoughtfulAmount: number;
  seriousAmount: number;
  browLift: number;
}

export interface CharacterRig {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  torsoGroup: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  headGroup: THREE.Group;
  torsoMesh: THREE.Mesh;
  leftSleeveMesh: THREE.Mesh;
  rightSleeveMesh: THREE.Mesh;
  leftCuff: THREE.Mesh;
  rightCuff: THREE.Mesh;
  baseCollar: THREE.Mesh;
  baseStripe: THREE.Mesh;
  jacketMat: THREE.MeshStandardMaterial;
  shirtMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  faceMat: THREE.MeshStandardMaterial | null;
  eyeballMat: THREE.MeshPhysicalMaterial | null;
  browMat: THREE.MeshStandardMaterial | null;
  lipMat: THREE.MeshStandardMaterial | null;
  lowerLipMat: THREE.MeshStandardMaterial | null;
  faceTexture: THREE.CanvasTexture | null;
  faceBumpTexture: THREE.CanvasTexture | null;
  faceRoughnessTexture: THREE.CanvasTexture | null;
  eyeTexture: THREE.CanvasTexture | null;
  likenessFaceGroup: THREE.Group | null;
  faceAnim: FaceAnimRig | null;
  classicFaceGroup: THREE.Group;
  headMesh: THREE.Mesh;
  hairContainer: THREE.Group;
  outfitContainer: THREE.Group;
  glassesContainer: THREE.Group;
  earringContainer: THREE.Group;
  watchContainer: THREE.Group;
  handPropContainer: THREE.Group;
  phoneProp: THREE.Group;
  accessoryContainer: THREE.Group;
  leftShoeContainer: THREE.Group;
  rightShoeContainer: THREE.Group;
  allowLikeness: boolean;
  appliedHeightScale: number;
  appliedFaceShape: FaceShape;
  appliedGender: GenderPresentation;
  appliedAgeGroup: AgeGroup;
  appliedEyeColor: EyeColor;
  appliedJawline: number;
  appliedCheekbones: number;
}

let cachedHairStrandBump: THREE.CanvasTexture | null = null;
let cachedTailoredFabricBump: THREE.CanvasTexture | null = null;

function getHairStrandBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedHairStrandBump) return cachedHairStrandBump;
  const W = 256;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, W, H);
  let s = 19283746;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 420; i++) {
    const x = rnd() * W;
    const shade = Math.round(92 + rnd() * 72);
    ctx.strokeStyle = `rgba(${shade},${shade},${shade},0.55)`;
    ctx.lineWidth = 0.8 + rnd() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    const wave = (rnd() - 0.5) * 14;
    ctx.bezierCurveTo(x + wave, H * 0.33, x - wave, H * 0.66, x + wave * 0.5, H);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  cachedHairStrandBump = tex;
  return tex;
}

function getTailoredFabricBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedTailoredFabricBump) return cachedTailoredFabricBump;
  const W = 128;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, W, H);
  // Subtle tailored wool twill cross-weave
  for (let y = 0; y < H; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(155,155,155,0.28)' : 'rgba(105,105,105,0.28)';
    ctx.fillRect(0, y, W, 2);
  }
  for (let x = 0; x < W; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(150,150,150,0.24)' : 'rgba(108,108,108,0.24)';
    ctx.fillRect(x, 0, 2, H);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.needsUpdate = true;
  cachedTailoredFabricBump = tex;
  return tex;
}

export interface VehicleRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  bodyMat: THREE.MeshPhysicalMaterial;
  wheels: THREE.Object3D[];
  frontWheelPivots: THREE.Object3D[];
  steeringWheel?: THREE.Object3D;
  headlightMeshes: THREE.Mesh[];
  headlightBeams: THREE.Mesh[];
  taillightMats: THREE.MeshStandardMaterial[];
  leftIndicatorMats: THREE.MeshStandardMaterial[];
  rightIndicatorMats: THREE.MeshStandardMaterial[];
  headlightSpot: THREE.SpotLight | null;
}

export function createContactShadow(texture: THREE.CanvasTexture, radius = 0.85): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    opacity: 0.48,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0.035;
  return m;
}

function disposeGroupChildren(container: THREE.Group, sharedMaterials: Set<THREE.Material>) {
  while (container.children.length > 0) {
    const child = container.children[0];
    container.remove(child);
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => {
            if (!sharedMaterials.has(m)) m.dispose();
          });
        } else if (obj.material && !sharedMaterials.has(obj.material)) {
          obj.material.dispose();
        }
      }
    });
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '8');
  const n = parseInt(full.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbStr(r: number, g: number, b: number, a = 1): string {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return a >= 1 ? `rgb(${cr},${cg},${cb})` : `rgba(${cr},${cg},${cb},${a})`;
}

/**
 * Smoothly vertex-sculpts a high-resolution SphereGeometry into an anatomical stylized human head.
 * Default ('oval', 'masculine', 'adult') preserves the uploaded reference likeness faithfully;
 * additional face shapes, gender presentations, and age groups refine jaw, cheekbones, and chin.
 */
export function createSculptedLikenessHeadGeometry(
  faceShape: FaceShape = 'oval',
  gender: GenderPresentation = 'masculine',
  ageGroup: AgeGroup = 'adult',
  jawlineSharpness = 0,
  cheekboneProminence = 0
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.256, 48, 36, -Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  const jawCtrl = THREE.MathUtils.clamp(jawlineSharpness, -1, 1);
  const cheekCtrl = THREE.MathUtils.clamp(cheekboneProminence, -1, 1);

  const isFem = gender === 'feminine';
  const isNeutral = gender === 'neutral';
  const widthMul =
    faceShape === 'round'
      ? 1.0
      : faceShape === 'square'
        ? 0.97
        : faceShape === 'angular'
          ? 0.91
          : faceShape === 'heart'
            ? 0.93
            : 0.94;
  const heightMul =
    faceShape === 'round'
      ? 1.03
      : faceShape === 'angular'
        ? 1.09
        : isFem
          ? 1.06
          : 1.07;
  const baseJawNarrow =
    faceShape === 'square'
      ? 0.11
      : faceShape === 'heart'
        ? 0.28
        : faceShape === 'angular'
          ? 0.23
          : faceShape === 'round'
            ? 0.15
            : isFem
              ? 0.25
              : isNeutral
                ? 0.22
                : 0.2;
  const jawNarrowStrength = THREE.MathUtils.clamp(baseJawNarrow - jawCtrl * 0.045, 0.06, 0.34);
  const browRidgeBoost = isFem ? 0.0055 : isNeutral ? 0.008 : 0.011;
  const baseCheekBoost =
    faceShape === 'round'
      ? 0.015
      : faceShape === 'angular'
        ? 0.012
        : isFem
          ? 0.0115
          : 0.01;
  const cheekBoost = baseCheekBoost + cheekCtrl * 0.0075;
  const chinProj =
    (faceShape === 'square'
      ? 0.029
      : faceShape === 'heart'
        ? 0.022
        : faceShape === 'round'
          ? 0.019
          : 0.026) +
    jawCtrl * 0.0055;
  const ageGaunt = ageGroup === 'senior' ? 0.005 : ageGroup === 'mature' ? 0.0025 : 0;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    x *= widthMul;
    y *= heightMul;
    z *= 1.02;

    const absX = Math.abs(x);

    if (z > 0.08) {
      // 1. Subtle recessed natural eye sockets
      const dxEye = (absX - 0.088) / 0.056;
      const dyEye = (y - 0.036) / 0.044;
      const dEye2 = dxEye * dxEye + dyEye * dyEye;
      if (dEye2 < 2.2) {
        const socket = Math.exp(-dEye2 * 1.45);
        z -= socket * 0.019;
      }

      // 2. Brow ridge & supraorbital fullness
      const dxBrow = (absX - 0.075) / 0.088;
      const dyBrow = (y - 0.086) / 0.038;
      const brow = Math.exp(-(dxBrow * dxBrow + dyBrow * dyBrow) * 1.35);
      z += brow * browRidgeBoost;

      // 3. Cheekbone & mid-cheek fullness
      const dxCheek = (absX - 0.128) / 0.078;
      const dyCheek = (y + 0.022) / 0.072;
      const cheek = Math.exp(-(dxCheek * dxCheek + dyCheek * dyCheek) * 1.25);
      x += Math.sign(x) * cheek * cheekBoost;
      z += cheek * (0.008 + cheekCtrl * 0.0055 - ageGaunt * 0.35);

      // 4. Subtle philtrum / mouth mound
      const dxMouth = x / 0.085;
      const dyMouth = (y + 0.095) / 0.062;
      const mouthMound = Math.exp(-(dxMouth * dxMouth + dyMouth * dyMouth) * 1.35);
      z += mouthMound * 0.012;
    }

    // 5. Jawline taper & sculpted chin
    if (y < -0.04) {
      const lowerT = Math.min(1, (-0.04 - y) / 0.23);
      const jawNarrow = 1 - lowerT * lowerT * (z > 0 ? jawNarrowStrength : jawNarrowStrength * 0.8);
      x *= jawNarrow;

      // Sculpted jawline angle emphasis (square face or positive jawlineSharpness slider)
      const jawCornerWeight = (faceShape === 'square' ? 0.009 : 0) + Math.max(0, jawCtrl) * 0.007;
      if (jawCornerWeight > 0 && y > -0.18 && absX > 0.105 && z > -0.04) {
        x += Math.sign(x) * jawCornerWeight * (1 - Math.abs(y + 0.12) / 0.09);
      }

      // Subtle lower-cheek hollowing on mature/senior faces or sharp cheekbones
      const hollow = ageGaunt + Math.max(0, cheekCtrl) * 0.0025;
      if (hollow > 0 && absX > 0.09 && z > 0.04) {
        x -= Math.sign(x) * hollow * lowerT;
      }

      if (z > 0.0) {
        const dxChin = x / (faceShape === 'square' ? 0.105 : faceShape === 'heart' ? 0.072 : 0.088);
        const dyChin = (y + 0.188) / 0.072;
        const chin = Math.exp(-(dxChin * dxChin + dyChin * dyChin) * 1.3);
        z += chin * chinProj;
        y -= chin * (isFem ? 0.013 : 0.016);
      } else {
        z += lowerT * 0.025;
      }
    }

    // 6. Subtle temple slimming right above ears
    const dxTemple = (absX - 0.22) / 0.06;
    const dyTemple = (y - 0.04) / 0.075;
    const temple = Math.exp(-(dxTemple * dxTemple + dyTemple * dyTemple) * 1.6);
    x -= Math.sign(x) * temple * 0.006;

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

const EYE_PALETTES: Record<
  EyeColor,
  { core: string; mid: string; outer: string; limbal: string; fiberLight: string; fiberDark: string }
> = {
  hazel: {
    core: '#2a1d0f',
    mid: '#594522',
    outer: '#7d683b',
    limbal: '#2b2010',
    fiberLight: 'rgba(156, 134, 76, 0.34)',
    fiberDark: 'rgba(34, 24, 12, 0.34)',
  },
  dark_brown: {
    core: '#1e120a',
    mid: '#4a2c16',
    outer: '#6b4223',
    limbal: '#22140a',
    fiberLight: 'rgba(135, 88, 52, 0.3)',
    fiberDark: 'rgba(26, 14, 8, 0.38)',
  },
  amber: {
    core: '#351c08',
    mid: '#8a5216',
    outer: '#c4832c',
    limbal: '#42260b',
    fiberLight: 'rgba(225, 172, 74, 0.42)',
    fiberDark: 'rgba(65, 34, 10, 0.32)',
  },
  emerald: {
    core: '#162f20',
    mid: '#2e6b46',
    outer: '#589e68',
    limbal: '#163824',
    fiberLight: 'rgba(145, 212, 140, 0.38)',
    fiberDark: 'rgba(18, 46, 28, 0.34)',
  },
  sapphire: {
    core: '#142a46',
    mid: '#2b6199',
    outer: '#5698d4',
    limbal: '#163559',
    fiberLight: 'rgba(148, 206, 250, 0.4)',
    fiberDark: 'rgba(18, 45, 76, 0.34)',
  },
  charcoal: {
    core: '#272f38',
    mid: '#5a6878',
    outer: '#8c9cad',
    limbal: '#2c3642',
    fiberLight: 'rgba(195, 210, 224, 0.38)',
    fiberDark: 'rgba(35, 44, 54, 0.34)',
  },
  violet: {
    core: '#2b1544',
    mid: '#63349b',
    outer: '#9b6ee0',
    limbal: '#2a1640',
    fiberLight: 'rgba(192, 155, 245, 0.42)',
    fiberDark: 'rgba(42, 18, 68, 0.36)',
  },
};

/**
 * Generates a realistic iris + sclera CanvasTexture for the articulated 3D eyeballs.
 */
export function createEyeTexture(eyeColor: EyeColor = 'hazel'): THREE.CanvasTexture {
  const W = 256;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const pal = EYE_PALETTES[eyeColor] || EYE_PALETTES.hazel;

  ctx.fillStyle = '#f6f3ee';
  ctx.fillRect(0, 0, W, H);

  const scleraShade = ctx.createRadialGradient(W * 0.5, H * 0.5, 14, W * 0.5, H * 0.5, 72);
  scleraShade.addColorStop(0, 'rgba(255,255,255,0)');
  scleraShade.addColorStop(0.7, 'rgba(214,195,186,0.18)');
  scleraShade.addColorStop(1, 'rgba(180,145,138,0.42)');
  ctx.fillStyle = scleraShade;
  ctx.fillRect(0, 0, W, H);

  const cx = W * 0.5;
  const cy = H * 0.5;
  const irisR = 23;

  const irisGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, irisR);
  irisGrad.addColorStop(0, pal.core);
  irisGrad.addColorStop(0.45, pal.mid);
  irisGrad.addColorStop(0.76, pal.outer);
  irisGrad.addColorStop(0.92, pal.limbal);
  irisGrad.addColorStop(1, '#141110');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? pal.fiberLight : pal.fiberDark;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 8.5, cy + Math.sin(a) * 8.5);
    ctx.lineTo(cx + Math.cos(a) * (irisR - 2.2), cy + Math.sin(a) * (irisR - 2.2));
    ctx.stroke();
  }

  ctx.fillStyle = '#0a090c';
  ctx.beginPath();
  ctx.arc(cx, cy, 10.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(cx - 5.2, cy - 5.2, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  ctx.beginPath();
  ctx.arc(cx + 5.8, cy + 4.4, 1.8, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createHazelEyeTexture(): THREE.CanvasTexture {
  return createEyeTexture('hazel');
}

/**
 * Generates paired high-resolution PBR maps (1024x1024 Albedo + 512x512 Bump + 512x512 Roughness)
 * supporting Jacky's authentic reference likeness plus every facial hair, eyebrow, gender, and age style.
 */
export function createPlayerFaceMaps(
  skinTone: string,
  hairColor: string,
  options?: {
    facialHair?: FacialHairStyle;
    eyebrowStyle?: EyebrowStyle;
    gender?: GenderPresentation;
    ageGroup?: AgeGroup;
    presetId?: string;
    hairStyle?: string;
  }
): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const BW = 512;
  const BH = 512;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = BW;
  bumpCanvas.height = BH;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = BW;
  roughCanvas.height = BH;
  const rCtx = roughCanvas.getContext('2d')!;

  const facialHair: FacialHairStyle = options?.facialHair ?? 'groomed_beard';
  const eyebrowStyle: EyebrowStyle = options?.eyebrowStyle ?? 'arched';
  const gender: GenderPresentation = options?.gender ?? 'masculine';
  const ageGroup: AgeGroup = options?.ageGroup ?? 'adult';
  const isJackyLikeness =
    !options?.presetId ||
    options.presetId === 'jacky_gentleman' ||
    options.presetId === 'jacky_explorer';

  const [sr, sg, sb] = hexToRgb(skinTone || '#dfab88');
  const [hr, hg, hb] = hexToRgb(hairColor || '#141418');
  // Hair-tinted beard & brow pigments (supports silver, blonde, auburn, brown, and jet black!)
  const isLightHair = hr + hg + hb > 360;
  const br = isLightHair ? Math.round(hr * 0.72) : Math.min(90, Math.round(hr * 0.78 + 8));
  const bg = isLightHair ? Math.round(hg * 0.72) : Math.min(82, Math.round(hg * 0.78 + 8));
  const bb = isLightHair ? Math.round(hb * 0.72) : Math.min(88, Math.round(hb * 0.78 + 10));

  let seed = 42982025;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // --- Base Maps ---
  ctx.fillStyle = rgbStr(sr, sg, sb);
  ctx.fillRect(0, 0, W, H);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, BW, BH);

  // Balanced organic skin roughness (~0.64 matte warm skin, never plastic)
  rCtx.fillStyle = '#a4a4a4';
  rCtx.fillRect(0, 0, BW, BH);

  const faceGrad = ctx.createLinearGradient(0, 220, 0, 880);
  faceGrad.addColorStop(0, rgbStr(sr + 12, sg + 7, sb + 4, 0.34));
  faceGrad.addColorStop(0.45, rgbStr(sr, sg, sb, 0));
  faceGrad.addColorStop(0.76, rgbStr(sr - 14, sg - 17, sb - 15, 0.28));
  faceGrad.addColorStop(1, rgbStr(sr - 26, sg - 28, sb - 24, 0.5));
  ctx.fillStyle = faceGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle organic skin micro-variation & pores
  for (let i = 0; i < 4200; i++) {
    const px = 210 + rand() * 604;
    const py = 260 + rand() * 540;
    const rad = 1.2 + rand() * 2.8;
    const warm = rand() > 0.5;
    ctx.fillStyle = warm
      ? rgbStr(sr + 8, sg + 2, sb - 2, 0.05)
      : rgbStr(sr - 14, sg - 16, sb - 14, 0.05);
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();

    if (i % 2 === 0) {
      bCtx.fillStyle = warm ? 'rgba(138,138,138,0.22)' : 'rgba(116,116,116,0.22)';
      bCtx.fillRect(px * 0.5, py * 0.5, 1.5, 1.5);
    }
  }

  // Soft warm rosy flush on cheeks & nose
  const drawFlush = (x: number, y: number, rx: number, ry: number, alpha: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
    g.addColorStop(0, rgbStr(sr + 16, sg - 24, sb - 20, alpha));
    g.addColorStop(1, rgbStr(sr + 16, sg - 24, sb - 20, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  const cheekAlpha = gender === 'feminine' ? 0.3 : 0.22;
  drawFlush(410, 546, 74, 50, cheekAlpha);
  drawFlush(614, 546, 74, 50, cheekAlpha);
  drawFlush(512, 534, 48, 38, 0.18);

  // Natural satin glow on nose bridge & cheekbones in roughness map
  const drawRoughGlow = (x: number, y: number, r: number, val: string, alpha: number) => {
    const g = rCtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(${val},${alpha})`);
    g.addColorStop(1, `rgba(${val},0)`);
    rCtx.fillStyle = g;
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  };
  drawRoughGlow(256, 266, 28, '124,124,124', 0.45);
  drawRoughGlow(208, 268, 30, '136,136,136', 0.35);
  drawRoughGlow(304, 268, 30, '136,136,136', 0.35);

  // Subtle eye-socket ambient shading & eyelid creases
  for (const side of [-1, 1]) {
    const ex = 512 + side * 62;
    const ey = 468;
    const g = ctx.createRadialGradient(ex, ey, 8, ex, ey, 46);
    g.addColorStop(0, rgbStr(sr - 34, sg - 36, sb - 32, 0.44));
    g.addColorStop(0.6, rgbStr(sr - 22, sg - 24, sb - 22, 0.22));
    g.addColorStop(1, rgbStr(sr - 22, sg - 24, sb - 22, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ex, ey, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = rgbStr(sr - 46, sg - 48, sb - 44, 0.54);
    ctx.lineWidth = gender === 'feminine' ? 2.6 : 3.2;
    ctx.beginPath();
    ctx.moveTo(ex - side * 28, ey - 14);
    ctx.quadraticCurveTo(ex, ey - 29, ex + side * 29, ey - 10);
    ctx.stroke();

    // Subtle soft winged lash definition for feminine characters
    if (gender === 'feminine') {
      ctx.strokeStyle = rgbStr(24, 20, 26, 0.58);
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(ex - side * 22, ey - 6);
      ctx.quadraticCurveTo(ex + side * 8, ey - 12, ex + side * 31, ey - 14);
      ctx.stroke();
    }

    ctx.strokeStyle = rgbStr(sr - 42, sg - 44, sb - 40, 0.32);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(ex - 22, ey + 11);
    ctx.quadraticCurveTo(ex, ey + 18, ex + 22, ey + 11);
    ctx.stroke();
  }

  // Subtle distinguished age expression lines for mature / senior characters
  if (ageGroup === 'mature' || ageGroup === 'senior') {
    const lineAlpha = ageGroup === 'senior' ? 0.38 : 0.2;
    ctx.strokeStyle = rgbStr(sr - 48, sg - 46, sb - 42, lineAlpha);
    ctx.lineWidth = ageGroup === 'senior' ? 2.6 : 1.9;
    // Soft forehead lines
    for (let i = 0; i < (ageGroup === 'senior' ? 3 : 2); i++) {
      const fy = 342 + i * 18;
      ctx.beginPath();
      ctx.moveTo(436, fy);
      ctx.quadraticCurveTo(512, fy - 6, 588, fy);
      ctx.stroke();
    }
    // Warm laugh lines (nasolabial & outer eye crow's feet)
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(512 + side * 42, 560);
      ctx.quadraticCurveTo(512 + side * 66, 614, 512 + side * 56, 668);
      ctx.stroke();
      if (ageGroup === 'senior') {
        ctx.beginPath();
        ctx.moveTo(512 + side * 98, 468);
        ctx.lineTo(512 + side * 124, 460);
        ctx.moveTo(512 + side * 98, 474);
        ctx.lineTo(512 + side * 122, 480);
        ctx.stroke();
      }
    }
  }

  // Nose bridge highlight & side contour
  const noseSideGrad = ctx.createLinearGradient(474, 496, 550, 496);
  noseSideGrad.addColorStop(0, rgbStr(sr - 22, sg - 24, sb - 22, 0.22));
  noseSideGrad.addColorStop(0.5, rgbStr(sr + 16, sg + 11, sb + 8, 0.24));
  noseSideGrad.addColorStop(1, rgbStr(sr - 22, sg - 24, sb - 22, 0.22));
  ctx.fillStyle = noseSideGrad;
  ctx.fillRect(476, 456, 72, 108);

  // Authentic subtle left-cheek beauty marks preserved on Jacky's likeness
  if (isJackyLikeness) {
    ctx.fillStyle = rgbStr(sr - 68, sg - 66, sb - 58, 0.68);
    ctx.beginPath();
    ctx.arc(624, 548, 3.2, 0, Math.PI * 2);
    ctx.arc(642, 578, 2.6, 0, Math.PI * 2);
    ctx.arc(602, 502, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shaped Eyebrows matching eyebrowStyle
  const browThickness =
    eyebrowStyle === 'strong'
      ? 1.28
      : eyebrowStyle === 'refined'
        ? 0.68
        : eyebrowStyle === 'soft'
          ? 0.88
          : eyebrowStyle === 'straight'
            ? 0.98
            : 1.05;
  const browArchHeight =
    eyebrowStyle === 'refined'
      ? 16
      : eyebrowStyle === 'arched'
        ? 14
        : eyebrowStyle === 'straight'
          ? 6
          : eyebrowStyle === 'strong'
            ? 9
            : 11;

  for (const side of [-1, 1]) {
    ctx.save();
    const innerX = 512 + side * 22;
    const peakX = 512 + side * 66;
    const outerX = 512 + side * 104;

    ctx.fillStyle = rgbStr(br, bg, bb, eyebrowStyle === 'refined' ? 0.56 : 0.72);
    ctx.beginPath();
    ctx.moveTo(innerX, 420 - (browThickness - 1) * 4);
    ctx.quadraticCurveTo(peakX, 412 - browArchHeight, outerX, 422);
    ctx.quadraticCurveTo(peakX, 418 - browArchHeight * 0.25 + browThickness * 4, innerX, 430 + browThickness * 4);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgbStr(br, bg, bb, 0.92);
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.1 * browThickness;
    const hairs = eyebrowStyle === 'refined' ? 24 : 34;
    for (let i = 0; i < hairs; i++) {
      const t = i / (hairs - 1);
      const bx = innerX + (outerX - innerX) * t;
      const arch = Math.sin(t * Math.PI) * browArchHeight;
      const by = 427 - arch + (rand() - 0.5) * 3.5;
      ctx.beginPath();
      ctx.moveTo(bx, by + 4.5 * browThickness);
      ctx.lineTo(bx + side * 7.5, by - 6 * browThickness);
      ctx.stroke();
    }
    ctx.restore();

    rCtx.fillStyle = 'rgba(218,218,218,0.85)';
    rCtx.beginPath();
    rCtx.ellipse(256 + side * 34, 209, 24, 6.5 * browThickness, side * 0.08, 0, Math.PI * 2);
    rCtx.fill();
    bCtx.fillStyle = 'rgba(195,195,195,0.6)';
    bCtx.beginPath();
    bCtx.ellipse(256 + side * 34, 209, 23, 5.5 * browThickness, side * 0.08, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Natural lip undertone backing the articulated 3D lips
  const lipTintR = gender === 'feminine' ? Math.min(228, sr + 8) : Math.min(224, sr - 10);
  const lipTintG = gender === 'feminine' ? Math.max(84, sg - 58) : Math.max(96, sg - 46);
  const lipTintB = gender === 'feminine' ? Math.max(88, sb - 22) : Math.max(90, sb - 20);
  ctx.fillStyle = rgbStr(lipTintR, lipTintG, lipTintB, 0.78);
  ctx.beginPath();
  ctx.ellipse(512, 640, 44, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- Facial Hair Variations (clean_shaven, stubble, mustache, goatee, groomed_beard, full_beard) ---
  if (facialHair !== 'clean_shaven') {
    const drawMustache = (density: number, alphaMul: number) => {
      ctx.lineCap = 'round';
      for (let i = 0; i < density; i++) {
        const u = (rand() - 0.5) * 2;
        const absU = Math.abs(u);
        const mx = 512 + u * 70;
        const archY = 610 + absU * absU * 27 + (rand() - 0.5) * 13;
        if (absU < 0.08 && rand() < 0.42) continue;
        ctx.strokeStyle = rgbStr(br, bg, bb, (0.68 + rand() * 0.28) * alphaMul);
        ctx.lineWidth = 1.55 + rand() * 1.35;
        ctx.beginPath();
        ctx.moveTo(mx, archY);
        ctx.lineTo(mx + Math.sign(u) * (3.0 + rand() * 3.8), archY + 7.0 + rand() * 4.2);
        ctx.stroke();
        if (i % 2 === 0) {
          bCtx.fillStyle = 'rgba(205,205,205,0.45)';
          bCtx.fillRect(mx * 0.5, archY * 0.5, 1.4, 2.2);
        }
      }
    };

    const drawBeardRoughness = (rx: number, ry: number, alpha: number) => {
      const beardRough = rCtx.createRadialGradient(256, 386, 20, 256, 382, rx);
      beardRough.addColorStop(0, `rgba(222,222,222,${alpha})`);
      beardRough.addColorStop(0.7, `rgba(205,205,205,${alpha * 0.55})`);
      beardRough.addColorStop(1, 'rgba(205,205,205,0)');
      rCtx.fillStyle = beardRough;
      rCtx.beginPath();
      rCtx.ellipse(256, 384, rx, ry, 0, 0, Math.PI * 2);
      rCtx.fill();
    };

    if (facialHair === 'mustache') {
      drawMustache(310, 1.0);
    } else if (facialHair === 'stubble') {
      const jawShadow = ctx.createRadialGradient(512, 774, 30, 512, 770, 240);
      jawShadow.addColorStop(0, rgbStr(br, bg, bb, 0.22));
      jawShadow.addColorStop(0.65, rgbStr(br, bg, bb, 0.1));
      jawShadow.addColorStop(1, rgbStr(br, bg, bb, 0));
      ctx.fillStyle = jawShadow;
      ctx.beginPath();
      ctx.ellipse(512, 770, 248, 108, 0, 0, Math.PI * 2);
      ctx.fill();
      drawBeardRoughness(130, 62, 0.5);
      drawMustache(160, 0.48);

      for (let i = 0; i < 680; i++) {
        const u = (rand() - 0.5) * 2;
        const bx = 512 + u * 230;
        const absU = Math.abs(u);
        const topEdge = 678 - absU * 66;
        const botEdge = 842 - absU * 34;
        const by = topEdge + rand() * (botEdge - topEdge);
        if (Math.hypot((bx - 512) * 1.15, (by - 684) * 1.1) < 32 && rand() < 0.78) continue;
        ctx.strokeStyle = rgbStr(br, bg, bb, 0.28 + rand() * 0.26);
        ctx.lineWidth = 1.3 + rand() * 0.6;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + (rand() - 0.5) * 2.5, by + 3.6 + rand() * 3.2);
        ctx.stroke();
      }
    } else if (facialHair === 'goatee') {
      const chinShadow = ctx.createRadialGradient(512, 764, 16, 512, 764, 118);
      chinShadow.addColorStop(0, rgbStr(br, bg, bb, 0.54));
      chinShadow.addColorStop(0.68, rgbStr(br, bg, bb, 0.2));
      chinShadow.addColorStop(1, rgbStr(br, bg, bb, 0));
      ctx.fillStyle = chinShadow;
      ctx.beginPath();
      ctx.ellipse(512, 764, 108, 86, 0, 0, Math.PI * 2);
      ctx.fill();
      drawBeardRoughness(66, 52, 0.85);
      drawMustache(280, 0.96);

      for (let i = 0; i < 620; i++) {
        const u = (rand() - 0.5) * 2;
        const bx = 512 + u * 96;
        const by = 682 + rand() * 144;
        if (Math.hypot((bx - 512) * 1.15, (by - 686) * 1.1) < 28 && rand() < 0.75) continue;
        ctx.strokeStyle = rgbStr(br, bg, bb, 0.56 + rand() * 0.36);
        ctx.lineWidth = 1.7 + rand() * 1.0;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + (rand() - 0.5) * 3.5, by + 8 + rand() * 7);
        ctx.stroke();
      }
    } else {
      // 'groomed_beard' (Jacky's signature sculpted gentleman beard) OR 'full_beard' (fuller distinguished beard)
      const isFull = facialHair === 'full_beard';
      const jawShadow = ctx.createRadialGradient(512, 780, 34, 512, 772, isFull ? 268 : 252);
      jawShadow.addColorStop(0, rgbStr(br, bg, bb, isFull ? 0.68 : 0.54));
      jawShadow.addColorStop(0.58, rgbStr(br, bg, bb, isFull ? 0.36 : 0.24));
      jawShadow.addColorStop(1, rgbStr(br, bg, bb, 0));
      ctx.fillStyle = jawShadow;
      ctx.beginPath();
      ctx.ellipse(512, 774, isFull ? 268 : 256, isFull ? 124 : 114, 0, 0, Math.PI * 2);
      ctx.fill();
      drawBeardRoughness(136, 66, 0.92);
      drawMustache(isFull ? 340 : 290, 1.0);

      const beardStrokes = isFull ? 1650 : 1150;
      for (let i = 0; i < beardStrokes; i++) {
        const u = (rand() - 0.5) * 2;
        const bx = 512 + u * (isFull ? 248 : 238);
        const absU = Math.abs(u);
        const topEdge = (isFull ? 660 : 682) - absU * (isFull ? 82 : 70) + absU * absU * 18;
        const botEdge = (isFull ? 868 : 852) - absU * 34;
        const by = topEdge + rand() * (botEdge - topEdge);

        const distUnderLip = Math.hypot((bx - 512) * 1.15, (by - 686) * 1.1);
        if (distUnderLip < (isFull ? 24 : 34) && rand() < 0.8) continue;

        const depthRatio = (by - topEdge) / Math.max(1, botEdge - topEdge);
        const isCheekUpper = absU > 0.35 && depthRatio < 0.48;
        if (!isFull && isCheekUpper && rand() < 0.48) continue;

        const alpha = isCheekUpper && !isFull ? 0.34 + rand() * 0.34 : 0.62 + rand() * 0.36;
        ctx.strokeStyle = rgbStr(br, bg, bb, alpha);
        ctx.lineWidth = isCheekUpper && !isFull ? 1.5 + rand() * 0.7 : 1.9 + rand() * 1.15;
        const len = isFull ? 10 + rand() * 9.5 : isCheekUpper ? 6.5 + rand() * 6 : 8.5 + rand() * 8.5;
        const driftX = (rand() - 0.5) * 4.2 - Math.sign(u) * 1.2;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + driftX, by + len);
        ctx.stroke();

        if (i % 3 === 0) {
          bCtx.fillStyle = isCheekUpper ? 'rgba(175,175,175,0.32)' : 'rgba(210,210,210,0.48)';
          bCtx.fillRect(bx * 0.5, by * 0.5, 1.5, 2.5);
        }
      }

      // Natural wispy cheek stubble climbing softly toward sideburns
      for (const side of [-1, 1]) {
        const stubbleCount = isFull ? 380 : 270;
        for (let i = 0; i < stubbleCount; i++) {
          const t = rand();
          const cx = 512 + side * (112 + t * 128 + (rand() - 0.5) * 34);
          const cy = (isFull ? 550 : 570) + (1 - t) * 86 + rand() * 116;
          ctx.strokeStyle = rgbStr(br, bg, bb, (isFull ? 0.42 : 0.25) + rand() * 0.36);
          ctx.lineWidth = 1.4 + rand() * 0.85;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx - side * 2.2 + (rand() - 0.5) * 3.5, cy + 6 + rand() * 6.5);
          ctx.stroke();
        }
      }
    }
  }

  // --- Hairline, Temple Sideburns & Back Nape Hair ---
  ctx.fillStyle = rgbStr(hr, hg, hb, 0.96);
  ctx.fillRect(0, 0, W, 304);
  ctx.fillRect(0, 290, 184, 470);
  ctx.fillRect(W - 184, 290, 184, 470);

  const sideburnLen = gender === 'feminine' ? 512 : 582;
  for (const side of [-1, 1]) {
    const earX = side < 0 ? 256 : 768;
    ctx.fillStyle = rgbStr(hr, hg, hb, 0.95);
    ctx.beginPath();
    ctx.moveTo(earX - side * 84, 296);
    ctx.quadraticCurveTo(earX - side * 32, 356, earX - side * 20, 476);
    ctx.quadraticCurveTo(earX - side * 4, sideburnLen - 34, earX - side * 30, sideburnLen);
    ctx.lineTo(earX + side * 76, sideburnLen - 8);
    ctx.lineTo(earX + side * 88, 296);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgbStr(hr, hg, hb, 0.92);
    ctx.lineWidth = 4.0;
    const wisps = gender === 'feminine' ? 14 : 18;
    for (let w = 0; w < wisps; w++) {
      const wy = 324 + w * 14;
      const wx = earX - side * (26 + Math.sin(w * 0.65) * 13);
      ctx.beginPath();
      ctx.moveTo(wx + side * 28, wy - 8);
      ctx.quadraticCurveTo(wx, wy + 4, wx - side * (16 + (w % 3) * 6), wy + 18);
      ctx.stroke();
    }
  }

  const hairlineGrad = ctx.createLinearGradient(0, 284, 0, 358);
  hairlineGrad.addColorStop(0, rgbStr(hr, hg, hb, 0.95));
  hairlineGrad.addColorStop(0.52, rgbStr(hr, hg, hb, 0.34));
  hairlineGrad.addColorStop(1, rgbStr(hr, hg, hb, 0));
  ctx.fillStyle = hairlineGrad;
  ctx.fillRect(220, 284, 584, 74);

  const albedo = new THREE.CanvasTexture(canvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = 4;
  albedo.needsUpdate = true;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.anisotropy = 4;
  bump.needsUpdate = true;

  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.anisotropy = 4;
  roughness.needsUpdate = true;

  return { albedo, bump, roughness };
}

/**
 * Animates natural blinking, subtle eye saccades/look-at, warm smiles, gentle talking lips,
 * and subtle eyebrow inflection on the main player character rig.
 */
export function updateCharacterFaceAnimation(
  rig: CharacterRig,
  dt: number,
  elapsed: number,
  options?: {
    expression?: FaceExpression;
    lookYaw?: number;
    lookPitch?: number;
  }
) {
  const anim = rig.faceAnim;
  if (!anim || !rig.likenessFaceGroup?.visible) return;

  const expr: FaceExpression = options?.expression || 'neutral';

  // 1. Natural Randomized Blinking (with occasional realistic double-blink)
  anim.blinkTimer += dt;
  let blinkClosed = 0;
  const blinkDur = 0.15;
  if (anim.blinkTimer >= anim.nextBlinkAt) {
    const t = anim.blinkTimer - anim.nextBlinkAt;
    if (t < blinkDur) {
      blinkClosed = Math.sin((t / blinkDur) * Math.PI);
    } else if (anim.isDoubleBlink && t < blinkDur * 2.35) {
      const t2 = t - blinkDur * 1.35;
      if (t2 > 0 && t2 < blinkDur) {
        blinkClosed = Math.sin((t2 / blinkDur) * Math.PI);
      }
    } else {
      anim.blinkTimer = 0;
      anim.nextBlinkAt = 2.6 + Math.random() * 3.1;
      anim.isDoubleBlink = Math.random() < 0.22;
    }
  }

  // 2. Subtle Organic Eye Movement (micro-saccades blended with optional target gaze)
  anim.saccadeTimer += dt;
  if (anim.saccadeTimer >= anim.nextSaccadeAt) {
    anim.saccadeTimer = 0;
    anim.nextSaccadeAt = 1.4 + Math.random() * 2.4;
    anim.targetEyeYaw = (Math.random() - 0.5) * 0.24;
    anim.targetEyePitch = (Math.random() - 0.5) * 0.12;
  }

  const desiredYaw =
    options?.lookYaw !== undefined
      ? THREE.MathUtils.clamp(options.lookYaw, -0.32, 0.32) + anim.targetEyeYaw * 0.25
      : anim.targetEyeYaw;
  const desiredPitch =
    options?.lookPitch !== undefined
      ? THREE.MathUtils.clamp(options.lookPitch, -0.18, 0.18) + anim.targetEyePitch * 0.25
      : anim.targetEyePitch;

  anim.eyeYaw = THREE.MathUtils.damp(anim.eyeYaw, desiredYaw, 11, dt);
  anim.eyePitch = THREE.MathUtils.damp(anim.eyePitch, desiredPitch, 11, dt);

  anim.leftEyePivot.rotation.y = anim.eyeYaw;
  anim.rightEyePivot.rotation.y = anim.eyeYaw;
  anim.leftEyePivot.rotation.x = anim.eyePitch;
  anim.rightEyePivot.rotation.x = anim.eyePitch;

  // 3. Expression Blending (Smooth, natural, expressive across all 9 moods)
  const targetSmile =
    expr === 'laughing'
      ? 1.1
      : expr === 'happy'
        ? 1.0
        : expr === 'smile'
          ? 0.78
          : expr === 'talking'
            ? 0.34
            : expr === 'serious' || expr === 'focused'
              ? 0.02
              : expr === 'thoughtful'
                ? 0.08
                : expr === 'surprised'
                  ? 0.1
                  : 0.16;
  const targetTalk = expr === 'talking' ? 1.0 : 0.0;
  const targetLaugh = expr === 'laughing' ? 1.0 : 0.0;
  const targetSurprise = expr === 'surprised' ? 1.0 : 0.0;
  const targetThoughtful = expr === 'thoughtful' ? 1.0 : 0.0;
  const targetSerious = expr === 'serious' || expr === 'focused' ? 1.0 : 0.0;

  const targetBrow =
    expr === 'surprised'
      ? 0.0115
      : expr === 'laughing'
        ? 0.0075 + Math.sin(elapsed * 9.0) * 0.002
        : expr === 'happy'
          ? 0.0065
          : expr === 'smile'
            ? 0.004
            : expr === 'talking'
              ? Math.sin(elapsed * 3.2) * 0.003 + 0.002
              : expr === 'serious' || expr === 'focused'
                ? -0.0048
                : expr === 'thoughtful'
                  ? 0.001
                  : Math.sin(elapsed * 0.8) * 0.0008;

  anim.smileAmount = THREE.MathUtils.damp(anim.smileAmount, targetSmile, 6.5, dt);
  anim.talkAmount = THREE.MathUtils.damp(anim.talkAmount, targetTalk, 10, dt);
  anim.laughAmount = THREE.MathUtils.damp(anim.laughAmount, targetLaugh, 8.5, dt);
  anim.surpriseAmount = THREE.MathUtils.damp(anim.surpriseAmount, targetSurprise, 9, dt);
  anim.thoughtfulAmount = THREE.MathUtils.damp(anim.thoughtfulAmount, targetThoughtful, 7, dt);
  anim.seriousAmount = THREE.MathUtils.damp(anim.seriousAmount, targetSerious, 7, dt);
  anim.browLift = THREE.MathUtils.damp(anim.browLift, targetBrow, 7, dt);

  // Upper & Lower Eyelid Pose (blinking + Duchenne smile + wide surprise + poised serious)
  const upperOpenX =
    -0.82 +
    anim.eyePitch * 0.35 +
    anim.seriousAmount * 0.12 +
    anim.thoughtfulAmount * 0.07 -
    anim.surpriseAmount * 0.2;
  const upperClosedX = 0.28;
  const upperX = THREE.MathUtils.lerp(upperOpenX, upperClosedX, blinkClosed);
  anim.leftUpperLid.rotation.x = upperX;
  anim.rightUpperLid.rotation.x = upperX;

  const lowerX =
    0.86 -
    anim.smileAmount * 0.14 -
    anim.laughAmount * 0.08 +
    anim.surpriseAmount * 0.08 -
    blinkClosed * 0.12;
  anim.leftLowerLid.rotation.x = lowerX;
  anim.rightLowerLid.rotation.x = lowerX;

  // Natural Eyebrow Inflection (including thoughtful asymmetric brow raise & serious subtle furrow)
  anim.leftBrow.position.y = anim.browLift - anim.thoughtfulAmount * 0.0028;
  anim.rightBrow.position.y = anim.browLift + anim.thoughtfulAmount * 0.0055;
  anim.leftBrow.rotation.z = -anim.seriousAmount * 0.065 + anim.surpriseAmount * 0.04;
  anim.rightBrow.rotation.z = anim.seriousAmount * 0.065 - anim.surpriseAmount * 0.04;

  // Subtle Natural Talking, Laughing & Surprised Mouth Articulation
  const speechWave =
    anim.talkAmount *
    Math.max(0, Math.sin(elapsed * 9.5) * 0.55 + Math.sin(elapsed * 15.2) * 0.35 + 0.25);
  const laughWave = anim.laughAmount * (0.58 + Math.sin(elapsed * 11.5) * 0.28);
  const mouthOpen = Math.max(speechWave, laughWave, anim.surpriseAmount * 0.72);

  const lipX = anim.baseLipScaleX || 1;
  const lipWidthMod =
    1 + anim.smileAmount * 0.08 - speechWave * 0.04 - anim.surpriseAmount * 0.18 + anim.laughAmount * 0.06;

  anim.upperLipGroup.position.y =
    -0.095 + anim.smileAmount * 0.0025 + mouthOpen * 0.0018 - anim.seriousAmount * 0.0012;
  anim.upperLipGroup.scale.set(lipX * lipWidthMod, anim.baseUpperLipScaleY || 1, 1);

  anim.lowerLipGroup.position.y =
    -0.111 + anim.smileAmount * 0.0015 - mouthOpen * 0.0125 + anim.seriousAmount * 0.001;
  anim.lowerLipGroup.scale.set(lipX * (lipWidthMod - 0.01), anim.baseLowerLipScaleY || 1, 1);

  // Soft recessed inner mouth cavity shows subtly when talking, laughing, or surprised
  anim.mouthCavity.visible = mouthOpen > 0.14;
  anim.mouthCavity.scale.set(
    (0.85 + mouthOpen * 0.24 - anim.surpriseAmount * 0.22) * lipX,
    0.25 + mouthOpen * 1.15,
    1
  );

  // Gentle upward corner warmth on friendly smiles & laughs
  const cornerLift = anim.smileAmount * 0.0065 - anim.seriousAmount * 0.0018;
  anim.leftSmileCorner.position.y = -0.102 + cornerLift;
  anim.rightSmileCorner.position.y = -0.102 + cornerLift;
  anim.leftSmileCorner.visible = anim.smileAmount > 0.22;
  anim.rightSmileCorner.visible = anim.smileAmount > 0.22;
}

function buildShoeMeshes(
  container: THREE.Group,
  style: ShoeStyle,
  shoeMat: THREE.MeshStandardMaterial,
  soleColor = '#111827'
) {
  const soleMat = new THREE.MeshStandardMaterial({
    color: style === 'sneaker' ? '#f8fafc' : soleColor,
    roughness: 0.62,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: style === 'traditional_mojri' ? '#d4af37' : '#cbd5e1',
    roughness: 0.25,
    metalness: 0.78,
  });

  if (style === 'oxford' || style === 'loafer' || style === 'traditional_mojri') {
    const vamp = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.125, 0.34), shoeMat);
    vamp.position.set(0, -0.635, 0.055);
    vamp.castShadow = true;
    container.add(vamp);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.098, 12, 10), shoeMat);
    toeCap.position.set(0, -0.65, 0.215);
    toeCap.scale.set(0.96, 0.56, style === 'traditional_mojri' ? 1.15 : 0.92);
    container.add(toeCap);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.036, 0.37), soleMat);
    sole.position.set(0, -0.702, 0.065);
    container.add(sole);

    const heel = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.045, 0.11), soleMat);
    heel.position.set(0, -0.705, -0.065);
    container.add(heel);

    if (style === 'loafer' || style === 'traditional_mojri') {
      const bit = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.045), accentMat);
      bit.position.set(0, -0.578, 0.12);
      container.add(bit);
    }
  } else if (style === 'chelsea_boot') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.108, 0.22, 12), shoeMat);
    shaft.position.set(0, -0.54, 0.01);
    shaft.castShadow = true;
    container.add(shaft);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.135, 0.35), shoeMat);
    foot.position.set(0, -0.635, 0.055);
    foot.castShadow = true;
    container.add(foot);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.218, 0.045, 0.37), soleMat);
    sole.position.set(0, -0.705, 0.055);
    container.add(sole);
  } else if (style === 'heeled_boot') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.096, 0.2, 12), shoeMat);
    shaft.position.set(0, -0.55, 0.01);
    shaft.castShadow = true;
    container.add(shaft);

    const vamp = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.105, 0.31), shoeMat);
    vamp.position.set(0, -0.642, 0.06);
    vamp.castShadow = true;
    container.add(vamp);

    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), shoeMat);
    toe.position.set(0, -0.655, 0.205);
    toe.scale.set(0.92, 0.5, 1.0);
    container.add(toe);

    const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.085, 8), shoeMat);
    heel.position.set(0, -0.688, -0.07);
    container.add(heel);
  } else {
    // 'sneaker'
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.15, 0.33), shoeMat);
    boot.position.set(0, -0.625, 0.045);
    boot.castShadow = true;
    container.add(boot);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.055, 0.355), soleMat);
    sole.position.set(0, -0.695, 0.045);
    container.add(sole);
  }
}

export function buildCharacterRig(
  custom: PlayerCustomization,
  shadowTex: THREE.CanvasTexture,
  options?: { isPlayerLikeness?: boolean }
): CharacterRig {
  const group = new THREE.Group();
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  const allowLikeness = Boolean(options?.isPlayerLikeness || custom.facePreset === 'likeness');

  const fabricBump = getTailoredFabricBumpTexture();
  const hairBump = getHairStrandBumpTexture();

  const jacketMat = new THREE.MeshStandardMaterial({
    color: custom.jacketColor,
    roughness: 0.48,
    metalness: 0.06,
    bumpMap: fabricBump,
    bumpScale: 0.0032,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: custom.shirtColor || '#f8fafc',
    roughness: 0.54,
    metalness: 0.02,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: custom.pantsColor,
    roughness: 0.64,
    metalness: 0.04,
    bumpMap: fabricBump,
    bumpScale: 0.0028,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: custom.hairColor,
    roughness: 0.52,
    metalness: 0.09,
    bumpMap: hairBump,
    bumpScale: 0.0075,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: custom.skinTone,
    roughness: 0.62,
    metalness: 0.01,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: custom.shoeColor || '#111114',
    roughness: 0.24,
    metalness: 0.2,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.32,
    metalness: 0.14,
  });

  const makeLeg = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.72, 0);
    const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.114, 0.37, 8, 12), pantsMat);
    legMesh.position.y = -0.28;
    legMesh.castShadow = true;
    pivot.add(legMesh);

    const shoeContainer = new THREE.Group();
    pivot.add(shoeContainer);
    return { pivot, shoeContainer };
  };

  const leftLegBuilt = makeLeg(-0.155);
  const rightLegBuilt = makeLeg(0.155);
  const leftLeg = leftLegBuilt.pivot;
  const rightLeg = rightLegBuilt.pivot;
  bodyRoot.add(leftLeg, rightLeg);

  const torsoGroup = new THREE.Group();
  bodyRoot.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.268, 0.33, 8, 14), jacketMat);
  torsoMesh.scale.set(1.08, 1.0, 0.72);
  torsoMesh.position.y = 1.06;
  torsoMesh.castShadow = true;
  torsoGroup.add(torsoMesh);

  const baseCollar = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.052, 8, 16), trimMat);
  baseCollar.rotation.x = Math.PI / 2;
  baseCollar.position.y = 1.4;
  torsoGroup.add(baseCollar);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.112, 0.19, 14), skinMat);
  neck.position.set(0, 1.455, 0);
  torsoGroup.add(neck);

  const baseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.52, 0.04), trimMat);
  baseStripe.position.set(0, 1.05, 0.19);
  torsoGroup.add(baseStripe);

  const outfitContainer = new THREE.Group();
  torsoGroup.add(outfitContainer);

  const makeArm = (xOffset: number, isLeft: boolean) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 1.32, 0);
    const sleeveMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.35, 8, 12), jacketMat);
    sleeveMesh.position.y = -0.24;
    sleeveMesh.castShadow = true;
    pivot.add(sleeveMesh);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.07, 0.055, 12), shirtMat);
    cuff.position.y = -0.455;
    pivot.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), skinMat);
    hand.position.y = -0.52;
    pivot.add(hand);

    const extraContainer = new THREE.Group();
    extraContainer.position.y = isLeft ? -0.46 : -0.54;
    pivot.add(extraContainer);

    return { pivot, sleeveMesh, cuff, extraContainer };
  };

  const leftArmBuilt = makeArm(-0.365, true);
  const rightArmBuilt = makeArm(0.365, false);
  const leftArm = leftArmBuilt.pivot;
  const rightArm = rightArmBuilt.pivot;
  torsoGroup.add(leftArm, rightArm);

  // Sleek 3D Smartphone Prop mounted on right hand (hidden unless in 'phone' animation)
  const phoneProp = new THREE.Group();
  phoneProp.position.set(-0.025, -0.52, 0.075);
  phoneProp.rotation.set(0.38, -0.22, 0.14);
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.088, 0.165, 0.014),
    new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.24, metalness: 0.85 })
  );
  phoneProp.add(phoneBody);
  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.078, 0.152),
    new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#38bdf8',
      emissiveIntensity: 0.52,
      roughness: 0.12,
    })
  );
  phoneScreen.position.z = 0.0076;
  phoneProp.add(phoneScreen);
  phoneProp.visible = false;
  rightArm.add(phoneProp);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0);

  const initialFaceShape: FaceShape = custom.faceShape || 'oval';
  const initialGender: GenderPresentation = custom.genderPresentation || 'masculine';
  const initialAgeGroup: AgeGroup = custom.ageGroup || 'adult';
  const initialEyeColor: EyeColor = custom.eyeColor || 'hazel';
  const initialJawline = THREE.MathUtils.clamp(custom.jawlineSharpness ?? 0.15, -1, 1);
  const initialCheekbones = THREE.MathUtils.clamp(custom.cheekboneProminence ?? 0.12, -1, 1);

  const headGeo = allowLikeness
    ? createSculptedLikenessHeadGeometry(
        initialFaceShape,
        initialGender,
        initialAgeGroup,
        initialJawline,
        initialCheekbones
      )
    : new THREE.SphereGeometry(0.255, 18, 16);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Classic stylized NPC / optional classic face group
  const classicFaceGroup = new THREE.Group();
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.12, metalness: 0.2 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.18 });
  const blushMat = new THREE.MeshStandardMaterial({ color: '#fda4af', roughness: 0.75 });
  for (const sx of [-0.088, 0.088]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), eyeWhiteMat);
    sclera.position.set(sx, 0.025, 0.22);
    classicFaceGroup.add(sclera);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat);
    pupil.position.set(sx, 0.025, 0.248);
    classicFaceGroup.add(pupil);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), blushMat);
    cheek.scale.set(1.2, 0.7, 0.4);
    cheek.position.set(sx * 1.45, -0.045, 0.225);
    classicFaceGroup.add(cheek);
  }
  headGroup.add(classicFaceGroup);

  let likenessFaceGroup: THREE.Group | null = null;
  let faceMat: THREE.MeshStandardMaterial | null = null;
  let eyeballMat: THREE.MeshPhysicalMaterial | null = null;
  let browMat: THREE.MeshStandardMaterial | null = null;
  let lipMat: THREE.MeshStandardMaterial | null = null;
  let lowerLipMat: THREE.MeshStandardMaterial | null = null;
  let eyeTexture: THREE.CanvasTexture | null = null;
  let faceAnim: FaceAnimRig | null = null;

  if (allowLikeness) {
    faceMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.68,
      metalness: 0.01,
      bumpScale: 0.0042,
    });
    likenessFaceGroup = new THREE.Group();

    lipMat = new THREE.MeshStandardMaterial({
      color: '#ca8178',
      roughness: 0.48,
      metalness: 0.02,
    });
    lowerLipMat = new THREE.MeshStandardMaterial({
      color: '#d89188',
      roughness: 0.42,
      metalness: 0.02,
    });
    const innerEarMat = new THREE.MeshStandardMaterial({
      color: '#b87659',
      roughness: 0.78,
    });
    browMat = new THREE.MeshStandardMaterial({
      color: '#131217',
      roughness: 0.84,
      metalness: 0.02,
    });
    const nostrilMat = new THREE.MeshStandardMaterial({
      color: '#6e402f',
      roughness: 0.9,
    });
    const mouthCavityMat = new THREE.MeshStandardMaterial({
      color: '#4c2123',
      roughness: 0.9,
    });

    eyeTexture = createEyeTexture(initialEyeColor);
    eyeballMat = new THREE.MeshPhysicalMaterial({
      map: eyeTexture,
      roughness: 0.09,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });

    // 1. Sculpted 3D Nose (grouped for real-time noseShape morphing)
    const noseGroup = new THREE.Group();
    const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.0185, 0.066, 8, 12), skinMat);
    noseBridge.position.set(0, 0.004, 0.252);
    noseBridge.rotation.x = -0.36;
    noseBridge.scale.set(0.9, 1.0, 1.16);
    noseGroup.add(noseBridge);

    const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.031, 16, 14), skinMat);
    noseTip.position.set(0, -0.031, 0.283);
    noseTip.scale.set(0.96, 0.85, 1.1);
    noseGroup.add(noseTip);

    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), skinMat);
      wing.position.set(sx * 0.0225, -0.04, 0.264);
      wing.scale.set(0.9, 0.74, 0.94);
      noseGroup.add(wing);

      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), nostrilMat);
      nostril.position.set(sx * 0.014, -0.048, 0.27);
      nostril.scale.set(1.1, 0.55, 1.25);
      noseGroup.add(nostril);
    }
    likenessFaceGroup.add(noseGroup);

    // 2. Articulated 3D Eyeballs & Blinking Eyelids
    const makeArticulatedEye = (sx: number) => {
      const socketGroup = new THREE.Group();
      socketGroup.position.set(sx * 0.088, 0.036, 0.208);

      const eyePivot = new THREE.Group();
      const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.0355, 18, 14, -Math.PI / 2), eyeballMat!);
      eyePivot.add(eyeball);
      socketGroup.add(eyePivot);

      const upperLid = new THREE.Group();
      const upperShell = new THREE.Mesh(
        new THREE.SphereGeometry(0.0392, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        skinMat
      );
      upperLid.add(upperShell);

      const lashGeo = new THREE.TorusGeometry(0.0394, 0.0036, 6, 16, Math.PI * 0.86);
      lashGeo.rotateZ(Math.PI * 0.07);
      lashGeo.rotateX(Math.PI / 2);
      const lashRim = new THREE.Mesh(lashGeo, browMat!);
      lashRim.position.y = -0.001;
      upperLid.add(lashRim);

      upperLid.rotation.x = -0.82;
      socketGroup.add(upperLid);

      const lowerLid = new THREE.Group();
      const lowerShell = new THREE.Mesh(
        new THREE.SphereGeometry(0.0388, 14, 10, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48),
        skinMat
      );
      lowerLid.add(lowerShell);
      lowerLid.rotation.x = 0.86;
      socketGroup.add(lowerLid);

      likenessFaceGroup!.add(socketGroup);
      return { socketGroup, eyePivot, upperLid, lowerLid };
    };

    const leftEye = makeArticulatedEye(-1);
    const rightEye = makeArticulatedEye(1);

    // 3. Sculpted 3D Arched Eyebrows
    const makeBrow = (sx: number) => {
      const browHolder = new THREE.Group();
      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.032, 0.073, 0.244),
        new THREE.Vector3(sx * 0.088, 0.09, 0.236),
        new THREE.Vector3(sx * 0.136, 0.074, 0.205),
      ]);
      const browMesh = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 12, 0.0112, 7, false), browMat!);
      browMesh.scale.set(1, 0.82, 0.72);
      browHolder.add(browMesh);
      likenessFaceGroup!.add(browHolder);
      return browHolder;
    };
    const leftBrow = makeBrow(-1);
    const rightBrow = makeBrow(1);

    // 4. Articulated Sculpted 3D Lips & Smile / Talking Rig
    const upperLipGroup = new THREE.Group();
    upperLipGroup.position.set(0, -0.095, 0.247);
    const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, 0.044, 6, 12), lipMat);
    upperLip.rotation.z = Math.PI / 2;
    upperLip.scale.set(1.0, 0.92, 0.76);
    upperLipGroup.add(upperLip);
    likenessFaceGroup.add(upperLipGroup);

    const lowerLipGroup = new THREE.Group();
    lowerLipGroup.position.set(0, -0.111, 0.244);
    const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0125, 0.04, 6, 12), lowerLipMat);
    lowerLip.rotation.z = Math.PI / 2;
    lowerLip.scale.set(1.0, 0.95, 0.84);
    lowerLipGroup.add(lowerLip);
    likenessFaceGroup.add(lowerLipGroup);

    const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), mouthCavityMat);
    mouthCavity.position.set(0, -0.104, 0.236);
    mouthCavity.scale.set(1.1, 0.35, 0.45);
    mouthCavity.visible = false;
    likenessFaceGroup.add(mouthCavity);

    const leftSmileCorner = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 8, 8), lipMat);
    leftSmileCorner.position.set(-0.032, -0.101, 0.241);
    leftSmileCorner.scale.set(1.1, 0.75, 0.65);
    likenessFaceGroup.add(leftSmileCorner);

    const rightSmileCorner = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 8, 8), lipMat);
    rightSmileCorner.position.set(0.032, -0.101, 0.241);
    rightSmileCorner.scale.set(1.1, 0.75, 0.65);
    likenessFaceGroup.add(rightSmileCorner);

    // 5. Sculpted 3D Ears
    for (const sx of [-1, 1]) {
      const earGroup = new THREE.Group();
      earGroup.position.set(sx * 0.233, -0.01, -0.016);
      earGroup.rotation.y = sx * -0.28;
      earGroup.rotation.z = sx * -0.07;

      const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), skinMat);
      earOuter.scale.set(0.36, 1.18, 0.84);
      earGroup.add(earOuter);

      const earHelix = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0085, 8, 16, Math.PI * 1.45), skinMat);
      earHelix.rotation.y = sx * Math.PI * 0.5;
      earHelix.rotation.x = -0.35;
      earHelix.position.set(sx * 0.006, 0.008, -0.004);
      earHelix.scale.set(0.85, 1.25, 0.75);
      earGroup.add(earHelix);

      const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.031, 10, 8), innerEarMat);
      earInner.position.set(sx * 0.009, 0.002, 0.006);
      earInner.scale.set(0.3, 0.9, 0.64);
      earGroup.add(earInner);

      const earLobe = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), skinMat);
      earLobe.position.set(sx * -0.001, -0.049, 0.005);
      earLobe.scale.set(0.62, 0.9, 0.8);
      earGroup.add(earLobe);

      likenessFaceGroup.add(earGroup);
    }

    headGroup.add(likenessFaceGroup);

    faceAnim = {
      leftEyeSocket: leftEye.socketGroup,
      rightEyeSocket: rightEye.socketGroup,
      noseGroup,
      leftEyePivot: leftEye.eyePivot,
      rightEyePivot: rightEye.eyePivot,
      leftUpperLid: leftEye.upperLid,
      rightUpperLid: rightEye.upperLid,
      leftLowerLid: leftEye.lowerLid,
      rightLowerLid: rightEye.lowerLid,
      leftBrow,
      rightBrow,
      upperLipGroup,
      lowerLipGroup,
      mouthCavity,
      leftSmileCorner,
      rightSmileCorner,
      baseLipScaleX: 1,
      baseUpperLipScaleY: 1,
      baseLowerLipScaleY: 1,
      blinkTimer: 0,
      nextBlinkAt: 2.2 + Math.random() * 2.5,
      isDoubleBlink: false,
      saccadeTimer: 0,
      nextSaccadeAt: 1.5,
      targetEyeYaw: 0,
      targetEyePitch: 0,
      eyeYaw: 0,
      eyePitch: 0,
      smileAmount: 0.14,
      talkAmount: 0,
      laughAmount: 0,
      surpriseAmount: 0,
      thoughtfulAmount: 0,
      seriousAmount: 0,
      browLift: 0,
    };
  }

  const hairContainer = new THREE.Group();
  headGroup.add(hairContainer);

  const glassesContainer = new THREE.Group();
  headGroup.add(glassesContainer);

  const earringContainer = new THREE.Group();
  headGroup.add(earringContainer);

  const accessoryContainer = new THREE.Group();
  torsoGroup.add(accessoryContainer);
  torsoGroup.add(headGroup);

  group.add(createContactShadow(shadowTex, 0.72));

  const rig: CharacterRig = {
    group,
    bodyRoot,
    torsoGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    headGroup,
    torsoMesh,
    leftSleeveMesh: leftArmBuilt.sleeveMesh,
    rightSleeveMesh: rightArmBuilt.sleeveMesh,
    leftCuff: leftArmBuilt.cuff,
    rightCuff: rightArmBuilt.cuff,
    baseCollar,
    baseStripe,
    jacketMat,
    shirtMat,
    pantsMat,
    hairMat,
    skinMat,
    shoeMat,
    faceMat,
    eyeballMat,
    browMat,
    lipMat,
    lowerLipMat,
    faceTexture: null,
    faceBumpTexture: null,
    faceRoughnessTexture: null,
    eyeTexture,
    likenessFaceGroup,
    faceAnim,
    classicFaceGroup,
    headMesh,
    hairContainer,
    outfitContainer,
    glassesContainer,
    earringContainer,
    watchContainer: leftArmBuilt.extraContainer,
    handPropContainer: rightArmBuilt.extraContainer,
    phoneProp,
    accessoryContainer,
    leftShoeContainer: leftLegBuilt.shoeContainer,
    rightShoeContainer: rightLegBuilt.shoeContainer,
    allowLikeness,
    appliedHeightScale: 1,
    appliedFaceShape: initialFaceShape,
    appliedGender: initialGender,
    appliedAgeGroup: initialAgeGroup,
    appliedEyeColor: initialEyeColor,
    appliedJawline: initialJawline,
    appliedCheekbones: initialCheekbones,
  };

  applyCharacterCustomization(rig, custom);
  return rig;
}

export function disposeCharacterRigTextures(rig: CharacterRig) {
  const shared = new Set<THREE.Material>([
    rig.jacketMat,
    rig.shirtMat,
    rig.pantsMat,
    rig.hairMat,
    rig.skinMat,
    rig.shoeMat,
  ]);
  if (rig.faceMat) shared.add(rig.faceMat);
  if (rig.eyeballMat) shared.add(rig.eyeballMat);
  if (rig.browMat) shared.add(rig.browMat);
  if (rig.lipMat) shared.add(rig.lipMat);
  if (rig.lowerLipMat) shared.add(rig.lowerLipMat);

  disposeGroupChildren(rig.hairContainer, shared);
  disposeGroupChildren(rig.outfitContainer, shared);
  disposeGroupChildren(rig.glassesContainer, shared);
  disposeGroupChildren(rig.earringContainer, shared);
  disposeGroupChildren(rig.watchContainer, shared);
  disposeGroupChildren(rig.handPropContainer, shared);
  disposeGroupChildren(rig.accessoryContainer, shared);
  disposeGroupChildren(rig.leftShoeContainer, shared);
  disposeGroupChildren(rig.rightShoeContainer, shared);

  rig.faceTexture?.dispose();
  rig.faceBumpTexture?.dispose();
  rig.faceRoughnessTexture?.dispose();
  rig.eyeTexture?.dispose();
  rig.faceTexture = null;
  rig.faceBumpTexture = null;
  rig.faceRoughnessTexture = null;
  rig.eyeTexture = null;
}

export function applyCharacterCustomization(rig: CharacterRig, custom: PlayerCustomization) {
  const outfitStyle: OutfitStyle = custom.outfitStyle || (rig.allowLikeness ? 'classic_suit' : 'casual_jacket');
  const faceShape: FaceShape = custom.faceShape || 'oval';
  const gender: GenderPresentation = custom.genderPresentation || 'masculine';
  const ageGroup: AgeGroup = custom.ageGroup || 'adult';
  const eyeColor: EyeColor = custom.eyeColor || 'hazel';
  const eyebrowStyle: EyebrowStyle = custom.eyebrowStyle || 'arched';
  const facialHair: FacialHairStyle = custom.facialHair ?? (rig.allowLikeness ? 'groomed_beard' : 'clean_shaven');
  const shoeStyle: ShoeStyle = custom.shoeStyle || (outfitStyle === 'casual_jacket' || outfitStyle === 'athletic' ? 'sneaker' : 'oxford');
  const bodyBuild: BodyBuild = custom.bodyBuild || 'average';
  const heightScale = THREE.MathUtils.clamp(custom.heightScale ?? 1.0, 0.9, 1.1);
  const shoulderWidth = THREE.MathUtils.clamp(custom.shoulderWidth ?? 1.0, 0.88, 1.14);
  const waistRatio = THREE.MathUtils.clamp(custom.waistRatio ?? 1.0, 0.88, 1.12);
  const jawlineSharpness = THREE.MathUtils.clamp(custom.jawlineSharpness ?? 0.15, -1, 1);
  const cheekboneProminence = THREE.MathUtils.clamp(custom.cheekboneProminence ?? 0.12, -1, 1);
  const eyeShape: EyeShape = custom.eyeShape || 'almond';
  const noseShape: NoseShape = custom.noseShape || 'refined';
  const lipShape: LipShape = custom.lipShape || 'natural';

  // Base materials
  rig.jacketMat.color.set(custom.jacketColor);
  rig.shirtMat.color.set(custom.shirtColor || '#f8fafc');
  rig.pantsMat.color.set(custom.pantsColor);
  rig.hairMat.color.set(custom.hairColor);
  rig.skinMat.color.set(custom.skinTone);
  rig.shoeMat.color.set(custom.shoeColor || '#111114');
  rig.shoeMat.roughness = shoeStyle === 'sneaker' ? 0.56 : 0.22;
  rig.shoeMat.metalness = shoeStyle === 'sneaker' ? 0.08 : 0.24;

  // Fabric sheen per outfit type
  rig.jacketMat.roughness =
    outfitStyle === 'luxury_evening' || outfitStyle === 'leather_biker' || outfitStyle === 'evening_gown'
      ? 0.3
      : outfitStyle === 'indian_formal' ||
          outfitStyle === 'sherwani_wedding' ||
          outfitStyle === 'saree_drape' ||
          outfitStyle === 'fantasy_regal'
        ? 0.38
        : outfitStyle === 'winter_coat' || outfitStyle === 'trench_coat'
          ? 0.72
          : outfitStyle === 'linen_resort' || outfitStyle === 'polo_chinos' || outfitStyle === 'kurta_pajama'
            ? 0.64
            : 0.48;
  rig.jacketMat.metalness = outfitStyle === 'leather_biker' ? 0.18 : 0.06;

  // Shirt & summer resort outfits use crisp shirt material for torso & sleeves
  const shirtOnly = outfitStyle === 'shirt_trousers' || outfitStyle === 'linen_resort';
  rig.torsoMesh.material = shirtOnly ? rig.shirtMat : rig.jacketMat;
  rig.leftSleeveMesh.material = shirtOnly ? rig.shirtMat : rig.jacketMat;
  rig.rightSleeveMesh.material = shirtOnly ? rig.shirtMat : rig.jacketMat;

  // Crisp white shirt cuffs on tailored suits, blazers & formal coats
  const showCuffs =
    outfitStyle === 'classic_suit' ||
    outfitStyle === 'navy_suit' ||
    outfitStyle === 'double_breasted_exec' ||
    outfitStyle === 'three_piece' ||
    outfitStyle === 'smart_blazer' ||
    outfitStyle === 'luxury_evening' ||
    outfitStyle === 'winter_coat' ||
    outfitStyle === 'trench_coat';
  rig.leftCuff.visible = showCuffs;
  rig.rightCuff.visible = showCuffs;

  // Hide legacy hoodie stripe/collar on tailored outfits
  const isClassicHoodie = !rig.allowLikeness && outfitStyle === 'casual_jacket';
  rig.baseCollar.visible = isClassicHoodie;
  rig.baseStripe.visible = isClassicHoodie;

  // Body Build, Shoulder Width, Waist Ratio & Height Proportions
  const widthMap: Record<BodyBuild, { sx: number; sz: number; torsoX: number; armX: number }> = {
    slim: { sx: 0.91, sz: 0.92, torsoX: 0.98, armX: 0.345 },
    average: { sx: 1.0, sz: 1.0, torsoX: 1.08, armX: 0.368 },
    athletic: { sx: 1.04, sz: 1.02, torsoX: 1.15, armX: 0.392 },
    broad: { sx: 1.1, sz: 1.08, torsoX: 1.2, armX: 0.405 },
  };
  const bSpec = widthMap[bodyBuild] || widthMap.average;
  const femSlim = gender === 'feminine' ? 0.93 : 1.0;
  const rootSx = bSpec.sx * femSlim * THREE.MathUtils.lerp(1, waistRatio, 0.65);
  const rootSz = bSpec.sz * femSlim * THREE.MathUtils.lerp(1, waistRatio, 0.55);
  rig.bodyRoot.scale.set(rootSx, heightScale, rootSz);

  const upperFactor = shoulderWidth * (gender === 'feminine' ? 0.94 : 1.0);
  rig.torsoMesh.scale.set(bSpec.torsoX * upperFactor, 1.0, 0.72 * THREE.MathUtils.lerp(1, waistRatio, 0.35));
  rig.leftArm.position.x = -bSpec.armX * upperFactor;
  rig.rightArm.position.x = bSpec.armX * upperFactor;
  // Keep head un-stretched horizontally so facial proportions stay natural across body builds & sliders!
  const invX = 1 / rootSx;
  const invZ = 1 / rootSz;
  rig.headGroup.scale.set(
    THREE.MathUtils.lerp(1, invX, 0.78),
    1,
    THREE.MathUtils.lerp(1, invZ, 0.78)
  );
  rig.appliedHeightScale = heightScale;

  // Likeness Head, Facial Morphs, Eye Color & PBR Skin/Facial-Hair Maps
  const useLikeness = rig.allowLikeness && custom.facePreset !== 'classic' && Boolean(rig.likenessFaceGroup && rig.faceMat);

  if (useLikeness && rig.faceMat && rig.likenessFaceGroup) {
    // Re-sculpt head geometry when face shape / gender / age / jawline / cheekbones change
    if (
      rig.appliedFaceShape !== faceShape ||
      rig.appliedGender !== gender ||
      rig.appliedAgeGroup !== ageGroup ||
      Math.abs(rig.appliedJawline - jawlineSharpness) > 0.01 ||
      Math.abs(rig.appliedCheekbones - cheekboneProminence) > 0.01
    ) {
      const nextGeo = createSculptedLikenessHeadGeometry(
        faceShape,
        gender,
        ageGroup,
        jawlineSharpness,
        cheekboneProminence
      );
      rig.headMesh.geometry.dispose();
      rig.headMesh.geometry = nextGeo;
      rig.appliedFaceShape = faceShape;
      rig.appliedGender = gender;
      rig.appliedAgeGroup = ageGroup;
      rig.appliedJawline = jawlineSharpness;
      rig.appliedCheekbones = cheekboneProminence;
    }

    // Rebuild iris texture only when eye color changes
    if (rig.eyeballMat && rig.appliedEyeColor !== eyeColor) {
      rig.eyeTexture?.dispose();
      rig.eyeTexture = createEyeTexture(eyeColor);
      rig.eyeballMat.map = rig.eyeTexture;
      rig.eyeballMat.needsUpdate = true;
      rig.appliedEyeColor = eyeColor;
    }

    // Match 3D eyebrows & lip warmth to character palette
    if (rig.browMat) {
      const [hr, hg, hb] = hexToRgb(custom.hairColor || '#141418');
      const light = hr + hg + hb > 360;
      rig.browMat.color.setRGB(
        (light ? hr * 0.72 : Math.min(82, hr * 0.75 + 10)) / 255,
        (light ? hg * 0.72 : Math.min(76, hg * 0.75 + 10)) / 255,
        (light ? hb * 0.72 : Math.min(80, hb * 0.75 + 12)) / 255
      );
    }
    if (rig.faceAnim) {
      const browYScale =
        eyebrowStyle === 'strong' ? 1.24 : eyebrowStyle === 'refined' ? 0.66 : eyebrowStyle === 'soft' ? 0.88 : 1.02;
      rig.faceAnim.leftBrow.scale.set(1, browYScale, 1);
      rig.faceAnim.rightBrow.scale.set(1, browYScale, 1);

      // Eye Shape Morph (almond, round, sharp, hooded, wide)
      const eyeSpec: Record<EyeShape, { sx: number; sy: number; tilt: number }> = {
        almond: { sx: 1.02, sy: 0.96, tilt: 0.05 },
        round: { sx: 1.0, sy: 1.12, tilt: 0.0 },
        sharp: { sx: 1.08, sy: 0.86, tilt: 0.09 },
        hooded: { sx: 1.02, sy: 0.88, tilt: -0.02 },
        wide: { sx: 1.08, sy: 1.1, tilt: 0.02 },
      };
      const es = eyeSpec[eyeShape] || eyeSpec.almond;
      rig.faceAnim.leftEyeSocket.scale.set(es.sx, es.sy, 1);
      rig.faceAnim.rightEyeSocket.scale.set(es.sx, es.sy, 1);
      rig.faceAnim.leftEyeSocket.rotation.z = -es.tilt;
      rig.faceAnim.rightEyeSocket.rotation.z = es.tilt;

      // Nose Shape Morph (refined, straight, aquiline, broad, button)
      const noseSpec: Record<NoseShape, { sx: number; sy: number; sz: number; py: number }> = {
        refined: { sx: 0.96, sy: 1.0, sz: 1.0, py: 0 },
        straight: { sx: 1.02, sy: 1.04, sz: 1.04, py: 0 },
        aquiline: { sx: 0.92, sy: 1.06, sz: 1.1, py: -0.002 },
        broad: { sx: 1.16, sy: 0.98, sz: 0.96, py: -0.001 },
        button: { sx: 0.94, sy: 0.9, sz: 0.9, py: 0.004 },
      };
      const ns = noseSpec[noseShape] || noseSpec.refined;
      rig.faceAnim.noseGroup.scale.set(ns.sx, ns.sy, ns.sz);
      rig.faceAnim.noseGroup.position.y = ns.py;

      // Lip Shape Morph (natural, full, thin, wide, sculpted)
      const lipSpec: Record<LipShape, { lx: number; uy: number; ly: number }> = {
        natural: { lx: 1.0, uy: 1.0, ly: 1.0 },
        full: { lx: 1.04, uy: 1.24, ly: 1.28 },
        thin: { lx: 0.94, uy: 0.74, ly: 0.78 },
        wide: { lx: 1.16, uy: 0.96, ly: 1.0 },
        sculpted: { lx: 1.06, uy: 1.12, ly: 1.08 },
      };
      const ls = lipSpec[lipShape] || lipSpec.natural;
      rig.faceAnim.baseLipScaleX = ls.lx;
      rig.faceAnim.baseUpperLipScaleY = ls.uy;
      rig.faceAnim.baseLowerLipScaleY = ls.ly;
      rig.faceAnim.upperLipGroup.scale.set(ls.lx, ls.uy, 1);
      rig.faceAnim.lowerLipGroup.scale.set(ls.lx, ls.ly, 1);
    }
    if (rig.lipMat && rig.lowerLipMat) {
      const [sr, sg, sb] = hexToRgb(custom.skinTone || '#dfab88');
      const femBoost = gender === 'feminine' ? 14 : 0;
      rig.lipMat.color.setRGB(
        Math.min(235, Math.max(85, sr - 14 + femBoost)) / 255,
        Math.min(185, Math.max(55, sg - 48 - femBoost * 0.5)) / 255,
        Math.min(180, Math.max(55, sb - 24 - femBoost * 0.25)) / 255
      );
      rig.lowerLipMat.color.setRGB(
        Math.min(240, Math.max(95, sr - 4 + femBoost)) / 255,
        Math.min(195, Math.max(62, sg - 36 - femBoost * 0.4)) / 255,
        Math.min(190, Math.max(62, sb - 16 - femBoost * 0.2)) / 255
      );
    }

    rig.faceTexture?.dispose();
    rig.faceBumpTexture?.dispose();
    rig.faceRoughnessTexture?.dispose();

    const maps = createPlayerFaceMaps(custom.skinTone, custom.hairColor, {
      facialHair,
      eyebrowStyle,
      gender,
      ageGroup,
      presetId: custom.characterId,
      hairStyle: custom.hairStyle,
    });
    rig.faceTexture = maps.albedo;
    rig.faceBumpTexture = maps.bump;
    rig.faceRoughnessTexture = maps.roughness;

    rig.faceMat.map = maps.albedo;
    rig.faceMat.bumpMap = maps.bump;
    rig.faceMat.roughnessMap = maps.roughness;
    rig.faceMat.needsUpdate = true;

    rig.headMesh.material = rig.faceMat;
    rig.headMesh.scale.set(1, 1, 1);
    rig.likenessFaceGroup.visible = true;
    rig.classicFaceGroup.visible = false;
  } else {
    rig.headMesh.material = rig.skinMat;
    rig.headMesh.scale.set(1, 1, 1);
    if (rig.likenessFaceGroup) rig.likenessFaceGroup.visible = false;
    rig.classicFaceGroup.visible = true;
  }

  // Shared materials set so disposal never destroys core rig materials
  const shared = new Set<THREE.Material>([
    rig.jacketMat,
    rig.shirtMat,
    rig.pantsMat,
    rig.hairMat,
    rig.skinMat,
    rig.shoeMat,
  ]);
  if (rig.faceMat) shared.add(rig.faceMat);
  if (rig.eyeballMat) shared.add(rig.eyeballMat);
  if (rig.browMat) shared.add(rig.browMat);
  if (rig.lipMat) shared.add(rig.lipMat);
  if (rig.lowerLipMat) shared.add(rig.lowerLipMat);

  disposeGroupChildren(rig.hairContainer, shared);
  disposeGroupChildren(rig.outfitContainer, shared);
  disposeGroupChildren(rig.glassesContainer, shared);
  disposeGroupChildren(rig.earringContainer, shared);
  disposeGroupChildren(rig.watchContainer, shared);
  disposeGroupChildren(rig.handPropContainer, shared);
  disposeGroupChildren(rig.accessoryContainer, shared);
  disposeGroupChildren(rig.leftShoeContainer, shared);
  disposeGroupChildren(rig.rightShoeContainer, shared);

  // =========================================================================
  // 1. SHOES (Per-Foot Tailored Footwear)
  // =========================================================================
  buildShoeMeshes(rig.leftShoeContainer, shoeStyle, rig.shoeMat);
  buildShoeMeshes(rig.rightShoeContainer, shoeStyle, rig.shoeMat);

  // =========================================================================
  // 2. TAILORED 3D OUTFITS (12 Distinct Styles)
  // =========================================================================
  const tieColor = custom.tieColor || '#7f1d1d';
  const tieMat = new THREE.MeshStandardMaterial({ color: tieColor, roughness: 0.34, metalness: 0.12 });
  const vestMat = new THREE.MeshStandardMaterial({
    color: custom.pantsColor || custom.jacketColor,
    roughness: 0.44,
    metalness: 0.08,
  });
  const lapelMat = new THREE.MeshStandardMaterial({
    color: outfitStyle === 'luxury_evening' ? '#09090b' : custom.jacketColor,
    roughness: outfitStyle === 'luxury_evening' ? 0.16 : 0.42,
    metalness: outfitStyle === 'luxury_evening' ? 0.28 : 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.22, metalness: 0.88 });
  const silverMat = new THREE.MeshStandardMaterial({ color: '#d1d5db', roughness: 0.2, metalness: 0.88 });
  const darkButtonMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.28, metalness: 0.4 });

  const addSuitTailoring = (opts: {
    withTie?: boolean;
    withBowTie?: boolean;
    withVest?: boolean;
    peakLapels?: boolean;
    openShirt?: boolean;
    doubleBreasted?: boolean;
    longCoat?: boolean;
  }) => {
    // Crisp white dress shirt V-front & spread collar
    const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.35, 0.055), rig.shirtMat);
    shirtFront.position.set(0, 1.24, 0.175);
    rig.outfitContainer.add(shirtFront);

    for (const sx of [-1, 1]) {
      const collarLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.062, 0.036), rig.shirtMat);
      collarLeaf.position.set(sx * 0.062, 1.385, 0.162);
      collarLeaf.rotation.z = sx * (opts.openShirt ? 0.46 : 0.28);
      collarLeaf.rotation.y = sx * -0.35;
      rig.outfitContainer.add(collarLeaf);
    }

    // Optional Waistcoat / Three-Piece Vest
    if (opts.withVest) {
      const vestPanel = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.34, 0.068), vestMat);
      vestPanel.position.set(0, 1.07, 0.178);
      rig.outfitContainer.add(vestPanel);
      for (let b = 0; b < 3; b++) {
        const vb = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), goldMat);
        vb.position.set(0, 1.15 - b * 0.075, 0.214);
        rig.outfitContainer.add(vb);
      }
      // Subtle pocket-watch gold chain curving across waistcoat
      const chainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 1.02, 0.216),
        new THREE.Vector3(0.055, 0.985, 0.214),
        new THREE.Vector3(0.11, 1.015, 0.205),
      ]);
      const chain = new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 10, 0.0045, 6, false), goldMat);
      rig.outfitContainer.add(chain);
    }

    // Silk Tie or Tuxedo Bow Tie
    if (opts.withTie) {
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.048, 4), tieMat);
      knot.position.set(0, 1.352, 0.205);
      knot.rotation.x = Math.PI;
      knot.rotation.y = Math.PI / 4;
      rig.outfitContainer.add(knot);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.29, 0.018), tieMat);
      blade.position.set(0, 1.19, 0.206);
      rig.outfitContainer.add(blade);

      const tieTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.052, 4), tieMat);
      tieTip.position.set(0, 1.03, 0.206);
      tieTip.rotation.x = Math.PI;
      tieTip.rotation.y = Math.PI / 4;
      rig.outfitContainer.add(tieTip);

      // Sleek gold tie clip
      const tieBar = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.008, 0.022), goldMat);
      tieBar.position.set(0.004, 1.21, 0.209);
      rig.outfitContainer.add(tieBar);
    } else if (opts.withBowTie) {
      for (const sx of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.068, 4), tieMat);
        wing.position.set(sx * 0.04, 1.362, 0.206);
        wing.rotation.z = sx * (Math.PI / 2);
        wing.scale.set(0.85, 1, 0.45);
        rig.outfitContainer.add(wing);
      }
      const centerKnot = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.028, 0.022), tieMat);
      centerKnot.position.set(0, 1.362, 0.208);
      rig.outfitContainer.add(centerKnot);

      // Satin tuxedo cummerbund
      const cummerbund = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.242, 0.11, 18), lapelMat);
      cummerbund.scale.set(1.06, 1, 0.74);
      cummerbund.position.set(0, 0.85, 0);
      rig.outfitContainer.add(cummerbund);
    }

    // Sculpted Suit Lapels (left & right)
    for (const sx of [-1, 1]) {
      const lapel = new THREE.Mesh(
        new THREE.BoxGeometry(opts.peakLapels ? 0.095 : 0.078, 0.37, 0.042),
        lapelMat
      );
      lapel.position.set(sx * 0.098, 1.215, 0.184);
      lapel.rotation.z = sx * -0.26;
      lapel.rotation.y = sx * -0.18;
      rig.outfitContainer.add(lapel);

      if (opts.peakLapels) {
        const peak = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.075, 4), lapelMat);
        peak.position.set(sx * 0.138, 1.315, 0.185);
        peak.rotation.z = sx * -0.82;
        peak.scale.set(1, 1, 0.4);
        rig.outfitContainer.add(peak);
      }
    }

    // Suit Jacket Buttons
    const btnMat = opts.doubleBreasted ? goldMat : darkButtonMat;
    if (opts.doubleBreasted) {
      for (const sx of [-0.055, 0.055]) {
        for (let r = 0; r < 2; r++) {
          const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 10), btnMat);
          btn.rotation.x = Math.PI / 2;
          btn.position.set(sx, 1.03 - r * 0.09, 0.205);
          rig.outfitContainer.add(btn);
        }
      }
    } else if (!opts.withVest) {
      for (let r = 0; r < 2; r++) {
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 10), btnMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(0.018, 1.02 - r * 0.095, 0.205);
        rig.outfitContainer.add(btn);
      }
    }

    // Tailored Blazer Skirt / Winter Overcoat Hem
    const skirtHeight = opts.longCoat ? 0.44 : 0.17;
    const skirtY = opts.longCoat ? 0.64 : 0.77;
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.245, opts.longCoat ? 0.28 : 0.258, skirtHeight, 18, 1, true, Math.PI * 0.12, Math.PI * 1.76),
      rig.jacketMat
    );
    skirt.scale.set(1.06, 1, 0.76);
    skirt.position.set(0, skirtY, 0);
    skirt.rotation.y = Math.PI; // Open vent neatly at the front!
    rig.outfitContainer.add(skirt);

    // Subtle breast welt pocket
    const welt = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.014, 0.016), lapelMat);
    welt.position.set(0.145, 1.21, 0.184);
    welt.rotation.y = -0.28;
    rig.outfitContainer.add(welt);
  };

  if (outfitStyle === 'classic_suit') {
    addSuitTailoring({ withTie: true, peakLapels: true });
  } else if (outfitStyle === 'navy_suit') {
    addSuitTailoring({ withTie: true, peakLapels: false, doubleBreasted: true });
  } else if (outfitStyle === 'double_breasted_exec') {
    addSuitTailoring({ withTie: true, peakLapels: true, doubleBreasted: true });
    // Subtle gold lapel pin on executive double-breasted suit
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), goldMat);
    pin.position.set(0.118, 1.305, 0.205);
    rig.outfitContainer.add(pin);
  } else if (outfitStyle === 'three_piece') {
    addSuitTailoring({ withTie: true, withVest: true, peakLapels: false });
  } else if (outfitStyle === 'smart_blazer') {
    addSuitTailoring({ openShirt: true, peakLapels: false });
  } else if (outfitStyle === 'turtleneck_blazer') {
    addSuitTailoring({ openShirt: false, peakLapels: false });
    const knitMat = new THREE.MeshStandardMaterial({ color: custom.shirtColor || '#18181b', roughness: 0.72 });
    const turtle = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.13, 0.145, 16), knitMat);
    turtle.position.set(0, 1.41, 0);
    rig.outfitContainer.add(turtle);
  } else if (outfitStyle === 'luxury_evening') {
    addSuitTailoring({ withBowTie: true, peakLapels: true });
  } else if (outfitStyle === 'evening_gown') {
    // Sculpted floor-length luxury evening gown with draped satin sash
    const bodiceTrim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.014, 8, 22), goldMat);
    bodiceTrim.rotation.x = Math.PI / 2;
    bodiceTrim.scale.set(1.06, 0.74, 1);
    bodiceTrim.position.set(0, 1.33, 0);
    rig.outfitContainer.add(bodiceTrim);

    const waistSash = new THREE.Mesh(new THREE.CylinderGeometry(0.244, 0.242, 0.085, 20), tieMat);
    waistSash.scale.set(1.06, 1, 0.76);
    waistSash.position.set(0, 0.85, 0);
    rig.outfitContainer.add(waistSash);

    const gownSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.36, 0.82, 22), rig.jacketMat);
    gownSkirt.scale.set(1.06, 1, 0.78);
    gownSkirt.position.set(0, 0.44, 0);
    gownSkirt.castShadow = true;
    rig.outfitContainer.add(gownSkirt);

    const hemShimmer = new THREE.Mesh(new THREE.TorusGeometry(0.356, 0.012, 8, 24), goldMat);
    hemShimmer.rotation.x = Math.PI / 2;
    hemShimmer.scale.set(1.06, 0.78, 1);
    hemShimmer.position.set(0, 0.04, 0);
    rig.outfitContainer.add(hemShimmer);
  } else if (outfitStyle === 'winter_coat') {
    addSuitTailoring({ openShirt: false, peakLapels: true, doubleBreasted: true, longCoat: true });
    const turtle = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.128, 0.14, 14), vestMat);
    turtle.position.set(0, 1.41, 0);
    rig.outfitContainer.add(turtle);
  } else if (outfitStyle === 'trench_coat') {
    addSuitTailoring({ openShirt: true, peakLapels: true, doubleBreasted: true, longCoat: true });
    // Classic trench coat waist tie belt & shoulder storm gun-flap
    const trenchBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.252, 0.068, 20), rig.jacketMat);
    trenchBelt.scale.set(1.07, 1, 0.77);
    trenchBelt.position.set(0, 0.84, 0);
    rig.outfitContainer.add(trenchBelt);
    const trenchBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.068, 0.024), darkButtonMat);
    trenchBuckle.position.set(0.02, 0.84, 0.194);
    rig.outfitContainer.add(trenchBuckle);
    for (const sx of [-1, 1]) {
      const shoulderTab = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 0.07), rig.jacketMat);
      shoulderTab.position.set(sx * 0.25, 1.375, 0);
      shoulderTab.rotation.z = sx * -0.15;
      rig.outfitContainer.add(shoulderTab);
    }
  } else if (outfitStyle === 'shirt_trousers' || outfitStyle === 'linen_resort') {
    const isResort = outfitStyle === 'linen_resort';
    for (const sx of [-1, 1]) {
      const collarLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.056, 0.032), rig.shirtMat);
      collarLeaf.position.set(sx * (isResort ? 0.072 : 0.062), 1.385, 0.155);
      collarLeaf.rotation.z = sx * (isResort ? 0.56 : 0.34);
      collarLeaf.rotation.y = sx * -0.32;
      rig.outfitContainer.add(collarLeaf);
    }
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.044, isResort ? 0.44 : 0.5, 0.022), rig.shirtMat);
    placket.position.set(0, isResort ? 1.09 : 1.12, 0.192);
    rig.outfitContainer.add(placket);
    for (let b = 0; b < (isResort ? 3 : 4); b++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), silverMat);
      btn.position.set(0, (isResort ? 1.22 : 1.29) - b * 0.1, 0.205);
      rig.outfitContainer.add(btn);
    }
  } else if (outfitStyle === 'polo_chinos') {
    for (const sx of [-1, 1]) {
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.052, 0.03), rig.jacketMat);
      collar.position.set(sx * 0.06, 1.385, 0.158);
      collar.rotation.z = sx * 0.36;
      collar.rotation.y = sx * -0.3;
      rig.outfitContainer.add(collar);
    }
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.2, 0.022), rig.shirtMat);
    placket.position.set(0, 1.27, 0.192);
    rig.outfitContainer.add(placket);
    for (let b = 0; b < 2; b++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), silverMat);
      btn.position.set(0, 1.31 - b * 0.065, 0.205);
      rig.outfitContainer.add(btn);
    }
    const crest = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), goldMat);
    crest.scale.set(1, 1.1, 0.35);
    crest.position.set(0.13, 1.22, 0.188);
    rig.outfitContainer.add(crest);
  } else if (outfitStyle === 'minimalist') {
    const turtle = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.132, 0.15, 14), vestMat);
    turtle.position.set(0, 1.415, 0);
    rig.outfitContainer.add(turtle);
    const centerPanel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.56, 0.045), vestMat);
    centerPanel.position.set(0, 1.1, 0.18);
    rig.outfitContainer.add(centerPanel);
  } else if (outfitStyle === 'indian_formal' || outfitStyle === 'sherwani_wedding') {
    const isWedding = outfitStyle === 'sherwani_wedding';
    const nehruCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.138, 0.105, 16), rig.jacketMat);
    nehruCollar.position.set(0, 1.41, 0);
    rig.outfitContainer.add(nehruCollar);

    const collarGold = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.011, 8, 18), goldMat);
    collarGold.rotation.x = Math.PI / 2;
    collarGold.position.set(0, 1.455, 0);
    rig.outfitContainer.add(collarGold);

    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.62, 0.032), goldMat);
    placket.position.set(0, 1.07, 0.194);
    rig.outfitContainer.add(placket);

    for (let b = 0; b < 5; b++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), goldMat);
      btn.position.set(0, 1.33 - b * 0.095, 0.212);
      rig.outfitContainer.add(btn);
    }

    const tunic = new THREE.Mesh(
      new THREE.CylinderGeometry(0.246, isWedding ? 0.292 : 0.278, isWedding ? 0.44 : 0.38, 18),
      rig.jacketMat
    );
    tunic.scale.set(1.06, 1, 0.76);
    tunic.position.set(0, isWedding ? 0.64 : 0.67, 0);
    rig.outfitContainer.add(tunic);

    const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(isWedding ? 0.289 : 0.275, 0.012, 8, 22), goldMat);
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.scale.set(1.06, 0.76, 1);
    hemTrim.position.set(0, isWedding ? 0.43 : 0.49, 0);
    rig.outfitContainer.add(hemTrim);

    // Ceremonial draped silk stole / dupatta for royal wedding Sherwani
    if (isWedding) {
      const stole = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.74, 0.028), tieMat);
      stole.position.set(-0.08, 1.05, 0.196);
      stole.rotation.z = 0.26;
      rig.outfitContainer.add(stole);
      const stoleBorder = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.74, 0.03), goldMat);
      stoleBorder.position.set(-0.04, 1.05, 0.198);
      stoleBorder.rotation.z = 0.26;
      rig.outfitContainer.add(stoleBorder);
    }
  } else if (outfitStyle === 'kurta_pajama') {
    const mandarin = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.132, 0.085, 16), rig.jacketMat);
    mandarin.position.set(0, 1.405, 0);
    rig.outfitContainer.add(mandarin);
    const kurtaPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.28, 0.024), tieMat);
    kurtaPlacket.position.set(0, 1.24, 0.194);
    rig.outfitContainer.add(kurtaPlacket);
    for (let b = 0; b < 3; b++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), goldMat);
      btn.position.set(0, 1.32 - b * 0.08, 0.208);
      rig.outfitContainer.add(btn);
    }
    const kurtaHem = new THREE.Mesh(new THREE.CylinderGeometry(0.246, 0.27, 0.36, 18), rig.jacketMat);
    kurtaHem.scale.set(1.06, 1, 0.76);
    kurtaHem.position.set(0, 0.67, 0);
    rig.outfitContainer.add(kurtaHem);
  } else if (outfitStyle === 'saree_drape') {
    // Graceful traditional saree: pleated skirt + gold border + diagonal silk pallu drape
    const sareeSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.242, 0.32, 0.78, 22), rig.pantsMat);
    sareeSkirt.scale.set(1.06, 1, 0.78);
    sareeSkirt.position.set(0, 0.45, 0);
    rig.outfitContainer.add(sareeSkirt);

    const waistGold = new THREE.Mesh(new THREE.TorusGeometry(0.244, 0.014, 8, 22), goldMat);
    waistGold.rotation.x = Math.PI / 2;
    waistGold.scale.set(1.06, 0.78, 1);
    waistGold.position.set(0, 0.84, 0);
    rig.outfitContainer.add(waistGold);

    const pallu = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.034), tieMat);
    pallu.position.set(-0.04, 1.12, 0.195);
    pallu.rotation.z = -0.36;
    rig.outfitContainer.add(pallu);

    const palluTrim = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.72, 0.036), goldMat);
    palluTrim.position.set(0.02, 1.12, 0.197);
    palluTrim.rotation.z = -0.36;
    rig.outfitContainer.add(palluTrim);

    const palluBack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.028), tieMat);
    palluBack.position.set(-0.14, 1.02, -0.19);
    palluBack.rotation.z = 0.08;
    rig.outfitContainer.add(palluBack);
  } else if (outfitStyle === 'casual_jacket' || outfitStyle === 'streetwear_bomber') {
    const isBomber = outfitStyle === 'streetwear_bomber';
    const tee = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.54, 0.048), rig.shirtMat);
    tee.position.set(0, 1.11, 0.178);
    rig.outfitContainer.add(tee);
    for (const sx of [-1, 1]) {
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.54, 0.02), silverMat);
      zip.position.set(sx * 0.088, 1.1, 0.194);
      rig.outfitContainer.add(zip);
    }
    const bomberCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.036, 8, 16),
      isBomber ? vestMat : rig.jacketMat
    );
    bomberCollar.rotation.x = Math.PI / 2;
    bomberCollar.position.set(0, 1.39, 0);
    rig.outfitContainer.add(bomberCollar);
    if (isBomber) {
      const ribHem = new THREE.Mesh(new THREE.CylinderGeometry(0.246, 0.242, 0.075, 18), vestMat);
      ribHem.scale.set(1.06, 1, 0.76);
      ribHem.position.set(0, 0.82, 0);
      rig.outfitContainer.add(ribHem);
    }
  } else if (outfitStyle === 'varsity_jacket') {
    const ribMat = new THREE.MeshStandardMaterial({ color: custom.shirtColor || '#f8fafc', roughness: 0.68 });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.034, 8, 16), ribMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.39, 0);
    rig.outfitContainer.add(collar);
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.248, 0.244, 0.07, 18), ribMat);
    hem.scale.set(1.06, 1, 0.76);
    hem.position.set(0, 0.82, 0);
    rig.outfitContainer.add(hem);
    for (let b = 0; b < 4; b++) {
      const snap = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), ribMat);
      snap.position.set(0, 1.28 - b * 0.11, 0.204);
      rig.outfitContainer.add(snap);
    }
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.02), tieMat);
    patch.position.set(0.125, 1.21, 0.19);
    rig.outfitContainer.add(patch);
  } else if (outfitStyle === 'leather_biker') {
    const tee = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.44, 0.045), rig.shirtMat);
    tee.position.set(0, 1.18, 0.178);
    rig.outfitContainer.add(tee);
    for (const sx of [-1, 1]) {
      const motoLapel = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.26, 0.038), rig.jacketMat);
      motoLapel.position.set(sx * 0.1, 1.27, 0.186);
      motoLapel.rotation.z = sx * -0.34;
      rig.outfitContainer.add(motoLapel);
      const snap = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), silverMat);
      snap.position.set(sx * 0.135, 1.33, 0.206);
      rig.outfitContainer.add(snap);
    }
    const diagZip = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.48, 0.02), silverMat);
    diagZip.position.set(0.04, 1.07, 0.198);
    diagZip.rotation.z = -0.14;
    rig.outfitContainer.add(diagZip);
  } else if (outfitStyle === 'athletic') {
    const stripeMat = new THREE.MeshStandardMaterial({ color: tieColor, roughness: 0.42 });
    const chestBand = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.085, 0.39), stripeMat);
    chestBand.position.set(0, 1.16, 0);
    rig.outfitContainer.add(chestBand);
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.46, 0.026), rig.shirtMat);
    zip.position.set(0, 1.14, 0.194);
    rig.outfitContainer.add(zip);
  } else if (outfitStyle === 'fantasy_regal') {
    const highCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.12, 16), rig.jacketMat);
    highCollar.position.set(0, 1.41, 0);
    rig.outfitContainer.add(highCollar);
    for (const sx of [-1, 1]) {
      const epaulette = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.042, 0.15), goldMat);
      epaulette.position.set(sx * 0.31, 1.385, 0);
      epaulette.rotation.z = sx * -0.14;
      rig.outfitContainer.add(epaulette);
    }
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.62, 0.036), tieMat);
    sash.position.set(0, 1.11, 0.194);
    sash.rotation.z = -0.45;
    rig.outfitContainer.add(sash);
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), goldMat);
    emblem.position.set(0, 1.24, 0.215);
    rig.outfitContainer.add(emblem);
  }

  // Tailored Waist Belt + Metallic Buckle (cleanly omitted on long coats, gowns, sarees, and kurtas/sherwanis)
  const beltStyle = custom.beltStyle || 'none';
  const hideBelt =
    outfitStyle === 'winter_coat' ||
    outfitStyle === 'trench_coat' ||
    outfitStyle === 'indian_formal' ||
    outfitStyle === 'sherwani_wedding' ||
    outfitStyle === 'kurta_pajama' ||
    outfitStyle === 'evening_gown' ||
    outfitStyle === 'saree_drape';
  if (beltStyle !== 'none' && !hideBelt) {
    const beltMat = new THREE.MeshStandardMaterial({
      color: beltStyle === 'brown_silver' ? '#5c341d' : '#111114',
      roughness: 0.36,
      metalness: 0.12,
    });
    const buckleMat = beltStyle === 'black_gold' ? goldMat : silverMat;
    const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.244, 0.244, 0.046, 18), beltMat);
    strap.scale.set(1.06, 1, 0.75);
    strap.position.set(0, 0.79, 0);
    rig.outfitContainer.add(strap);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.054, 0.022), buckleMat);
    buckle.position.set(0, 0.79, 0.188);
    rig.outfitContainer.add(buckle);
  }

  // =========================================================================
  // 3. SCULPTED 3D HAIRSTYLES (12 Distinct Styles)
  // =========================================================================
  if (useLikeness) {
    for (const sx of [-1, 1]) {
      const templeTuft = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), rig.hairMat);
      templeTuft.position.set(sx * 0.222, 0.068, 0.018);
      templeTuft.scale.set(0.4, 1.12, 1.32);
      rig.hairContainer.add(templeTuft);

      const napeTuft = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), rig.hairMat);
      napeTuft.position.set(sx * 0.16, -0.052, -0.164);
      napeTuft.scale.set(0.72, 1.12, 0.8);
      rig.hairContainer.add(napeTuft);
    }
    const backNape = new THREE.Mesh(new THREE.SphereGeometry(0.112, 12, 10), rig.hairMat);
    backNape.position.set(0, -0.044, -0.194);
    backNape.scale.set(1.42, 1.02, 0.62);
    rig.hairContainer.add(backNape);
  }

  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(useLikeness ? 0.266 : 0.27, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
    rig.hairMat
  );
  capDome.position.y = useLikeness ? 0.036 : 0.02;
  if (useLikeness) capDome.scale.set(0.96, 1.06, 1.03);
  rig.hairContainer.add(capDome);

  if (custom.hairStyle === 'gentleman_wave') {
    // Signature sculpted modern gentleman wavy volume swept back & gently to the side
    const waveCrest = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), rig.hairMat);
    waveCrest.position.set(-0.025, 0.215, 0.055);
    waveCrest.scale.set(1.08, 0.52, 1.04);
    waveCrest.rotation.z = -0.12;
    rig.hairContainer.add(waveCrest);

    const sideSweep = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.18, 8, 10), rig.hairMat);
    sideSweep.position.set(0.075, 0.21, 0.085);
    sideSweep.rotation.z = 1.25;
    sideSweep.rotation.y = 0.28;
    rig.hairContainer.add(sideSweep);

    const frontQuiff = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.14, 8, 10), rig.hairMat);
    frontQuiff.position.set(-0.075, 0.205, 0.135);
    frontQuiff.rotation.z = 1.38;
    frontQuiff.rotation.x = -0.25;
    rig.hairContainer.add(frontQuiff);

    const backCrown = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 10), rig.hairMat);
    backCrown.position.set(0, 0.14, -0.095);
    backCrown.scale.set(1.12, 0.78, 0.96);
    rig.hairContainer.add(backCrown);
  } else if (custom.hairStyle === 'slick_back') {
    const slickTop = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), rig.hairMat);
    slickTop.position.set(0, 0.165, -0.025);
    slickTop.scale.set(1.04, 0.62, 1.18);
    rig.hairContainer.add(slickTop);
    for (let i = -2; i <= 2; i++) {
      const ridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.24, 6, 8), rig.hairMat);
      ridge.position.set(i * 0.058, 0.24 - Math.abs(i) * 0.015, 0.02);
      ridge.rotation.x = Math.PI / 2 - 0.16;
      rig.hairContainer.add(ridge);
    }
  } else if (custom.hairStyle === 'side_part') {
    const mainWave = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), rig.hairMat);
    mainWave.position.set(0.055, 0.195, 0.035);
    mainWave.scale.set(1.06, 0.58, 1.1);
    rig.hairContainer.add(mainWave);
    const smallSide = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), rig.hairMat);
    smallSide.position.set(-0.14, 0.165, 0.01);
    smallSide.scale.set(0.85, 0.56, 1.15);
    rig.hairContainer.add(smallSide);
  } else if (custom.hairStyle === 'curly_fade') {
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      const r = i < 9 ? 0.125 : 0.055;
      const curl = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), rig.hairMat);
      curl.position.set(
        Math.cos(angle) * r,
        0.245 + (i % 3) * 0.022,
        Math.sin(angle) * r + 0.01
      );
      rig.hairContainer.add(curl);
    }
  } else if (custom.hairStyle === 'long_waves') {
    const backCurtain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.258, 0.285, 0.44, 16, 1, false, Math.PI * 0.34, Math.PI * 1.32),
      rig.hairMat
    );
    backCurtain.position.set(0, -0.1, -0.02);
    rig.hairContainer.add(backCurtain);
    for (const sx of [-1, 1]) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.34, 8, 10), rig.hairMat);
      lock.position.set(sx * 0.215, -0.07, 0.055);
      lock.rotation.z = sx * 0.08;
      rig.hairContainer.add(lock);
    }
    const topPart = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), rig.hairMat);
    topPart.position.set(0, 0.165, 0.01);
    topPart.scale.set(1.14, 0.62, 1.12);
    rig.hairContainer.add(topPart);
  } else if (custom.hairStyle === 'bob') {
    const sides = new THREE.Mesh(
      new THREE.CylinderGeometry(0.268, 0.282, 0.28, 16, 1, false, Math.PI * 0.26, Math.PI * 1.48),
      rig.hairMat
    );
    sides.position.y = -0.04;
    rig.hairContainer.add(sides);
    const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), rig.hairMat);
    bangs.position.set(0.04, 0.185, 0.14);
    bangs.scale.set(1.25, 0.45, 0.65);
    rig.hairContainer.add(bangs);
  } else if (custom.hairStyle === 'ponytail') {
    const tieBand = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.016, 8, 14), tieMat);
    tieBand.position.set(0, 0.12, -0.245);
    tieBand.rotation.x = 0.5;
    rig.hairContainer.add(tieBand);

    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.32, 8, 12), rig.hairMat);
    tail.position.set(0, -0.04, -0.31);
    tail.rotation.x = -0.35;
    rig.hairContainer.add(tail);
  } else if (custom.hairStyle === 'elegant_bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.118, 14, 12), rig.hairMat);
    bun.position.set(0, 0.17, -0.235);
    bun.scale.set(1.06, 0.94, 0.92);
    rig.hairContainer.add(bun);

    const pin = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.011, 8, 16), goldMat);
    pin.position.set(0, 0.165, -0.215);
    pin.rotation.x = 0.35;
    rig.hairContainer.add(pin);
  } else if (custom.hairStyle === 'pixie') {
    const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), rig.hairMat);
    fringe.position.set(-0.04, 0.195, 0.12);
    fringe.scale.set(1.18, 0.48, 0.78);
    rig.hairContainer.add(fringe);
  } else if (custom.hairStyle === 'spiky') {
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.19, 7), rig.hairMat);
      const a = (i - 2) * 0.35;
      spike.position.set(Math.sin(a) * 0.14, 0.27, Math.cos(a) * 0.08 - 0.03);
      spike.rotation.z = -a * 0.7;
      rig.hairContainer.add(spike);
    }
  } else if (custom.hairStyle === 'cap') {
    const capFrontMat = new THREE.MeshStandardMaterial({
      color: useLikeness ? '#606674' : custom.jacketColor,
      roughness: 0.54,
    });
    const capMeshBackMat = new THREE.MeshStandardMaterial({
      color: useLikeness ? '#3c414d' : custom.jacketColor,
      roughness: 0.78,
    });
    const crownFront = new THREE.Mesh(
      new THREE.SphereGeometry(0.275, 18, 12, -Math.PI * 0.1, Math.PI * 1.2, 0, Math.PI * 0.5),
      capFrontMat
    );
    crownFront.position.set(0, 0.055, 0.01);
    crownFront.scale.set(0.97, 1.08, 1.04);
    rig.hairContainer.add(crownFront);

    const crownBack = new THREE.Mesh(
      new THREE.SphereGeometry(0.273, 16, 10, Math.PI * 0.9, Math.PI * 1.2, 0, Math.PI * 0.5),
      capMeshBackMat
    );
    crownBack.position.set(0, 0.052, -0.005);
    crownBack.scale.set(0.97, 1.06, 1.03);
    rig.hairContainer.add(crownBack);

    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.25, 0.028, 16, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
      capFrontMat
    );
    brim.position.set(0, 0.138, 0.155);
    brim.rotation.x = 0.09;
    brim.scale.set(1.06, 1, 1.38);
    rig.hairContainer.add(brim);
  } else if (custom.hairStyle === 'crown') {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.158, 0.095, 8), goldMat);
    ring.position.y = 0.295;
    rig.hairContainer.add(ring);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.065, 4), goldMat);
      tip.position.set(Math.cos(a) * 0.16, 0.355, Math.sin(a) * 0.16);
      rig.hairContainer.add(tip);
    }
  }

  // =========================================================================
  // 4. EYEWEAR (Sleek 3D Glasses & Sunglasses)
  // =========================================================================
  const glassesStyle = custom.glassesStyle || (custom.accessory === 'shades' ? 'sunglasses' : 'none');
  if (glassesStyle !== 'none') {
    const frameMat =
      glassesStyle === 'aviator' || glassesStyle === 'gold_wire'
        ? goldMat
        : glassesStyle === 'tortoise'
          ? new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.3, metalness: 0.22 })
          : new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.25, metalness: 0.65 });
    const isDarkLens = glassesStyle === 'sunglasses' || glassesStyle === 'aviator';
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: isDarkLens ? '#0f172a' : '#e0f2fe',
      roughness: 0.06,
      metalness: isDarkLens ? 0.55 : 0.1,
      transparent: true,
      opacity: isDarkLens ? 0.86 : 0.28,
    });

    for (const sx of [-1, 1]) {
      if (glassesStyle === 'gold_wire' || glassesStyle === 'aviator') {
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(glassesStyle === 'aviator' ? 0.056 : 0.048, 0.006, 8, 18),
          frameMat
        );
        rim.position.set(sx * 0.088, 0.036, 0.258);
        if (glassesStyle === 'aviator') rim.scale.set(1.06, 0.92, 1);
        rig.glassesContainer.add(rim);

        const lens = new THREE.Mesh(
          new THREE.CircleGeometry(glassesStyle === 'aviator' ? 0.054 : 0.046, 16),
          lensMat
        );
        lens.position.set(sx * 0.088, 0.036, 0.257);
        rig.glassesContainer.add(lens);
      } else {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.068, 0.014), frameMat);
        frame.position.set(sx * 0.088, 0.036, 0.256);
        rig.glassesContainer.add(frame);

        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.054, 0.018), lensMat);
        lens.position.set(sx * 0.088, 0.036, 0.258);
        rig.glassesContainer.add(lens);
      }

      // Sleek side temple arms resting smoothly above ears
      const templeArm = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.012, 0.25), frameMat);
      templeArm.position.set(sx * 0.145, 0.04, 0.135);
      rig.glassesContainer.add(templeArm);
    }

    // Nose bridge bar
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.01, 0.012), frameMat);
    bridge.position.set(0, 0.046, 0.258);
    rig.glassesContainer.add(bridge);
  }

  // =========================================================================
  // 5. LUXURY WRISTWATCH (Mounted on Left Wrist)
  // =========================================================================
  const watchStyle = custom.watchStyle || 'none';
  if (watchStyle !== 'none') {
    const strapMat =
      watchStyle === 'gold_chronograph'
        ? goldMat
        : watchStyle === 'silver_classic'
          ? silverMat
          : watchStyle === 'leather_dress'
            ? new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.45 })
            : new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 8, 16), strapMat);
    band.rotation.x = Math.PI / 2;
    rig.watchContainer.add(band);

    const dialCase = new THREE.Mesh(
      watchStyle === 'smart_sport'
        ? new THREE.BoxGeometry(0.052, 0.062, 0.022)
        : new THREE.CylinderGeometry(0.034, 0.034, 0.02, 14),
      watchStyle === 'smart_sport' ? strapMat : watchStyle === 'silver_classic' ? silverMat : goldMat
    );
    if (watchStyle !== 'smart_sport') dialCase.rotation.z = Math.PI / 2;
    dialCase.position.set(-0.074, 0, 0.015);
    rig.watchContainer.add(dialCase);

    const face = new THREE.Mesh(
      new THREE.CircleGeometry(0.026, 12),
      new THREE.MeshStandardMaterial({
        color: watchStyle === 'smart_sport' ? '#0ea5e9' : '#0f172a',
        emissive: watchStyle === 'smart_sport' ? '#0284c7' : '#000000',
        emissiveIntensity: watchStyle === 'smart_sport' ? 0.35 : 0,
        roughness: 0.12,
      })
    );
    face.rotation.y = -Math.PI / 2;
    face.position.set(-0.086, 0, 0.015);
    rig.watchContainer.add(face);
  }

  // =========================================================================
  // 6. EXTRA ACCESSORIES (Pocket Square, Briefcase, Earrings, Scarf, Backpack, Cape)
  // =========================================================================
  if (custom.accessory === 'pocket_square') {
    const sqMat = new THREE.MeshStandardMaterial({
      color: custom.shirtColor === '#0f172a' ? '#f8fafc' : custom.tieColor || '#f8fafc',
      roughness: 0.38,
    });
    const sq = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.04, 3), sqMat);
    sq.position.set(0.146, 1.232, 0.188);
    sq.rotation.y = -0.25;
    sq.scale.set(1.05, 0.8, 0.28);
    rig.accessoryContainer.add(sq);
  } else if (custom.accessory === 'briefcase') {
    const leatherMat = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.36, metalness: 0.12 });
    const caseBody = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.3, 0.41), leatherMat);
    caseBody.position.set(0.055, -0.21, 0.02);
    caseBody.castShadow = true;
    rig.handPropContainer.add(caseBody);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 8, 12, Math.PI), leatherMat);
    handle.position.set(0.055, -0.04, 0.02);
    handle.rotation.y = Math.PI / 2;
    rig.handPropContainer.add(handle);

    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.028, 0.038), goldMat);
    clasp.position.set(0.055, -0.088, 0.02);
    rig.handPropContainer.add(clasp);
  } else if (custom.accessory === 'earrings') {
    for (const sx of [-1, 1]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.005, 8, 14), goldMat);
      hoop.position.set(sx * 0.236, -0.072, -0.01);
      hoop.rotation.y = Math.PI / 2;
      rig.earringContainer.add(hoop);
    }
  } else if (custom.accessory === 'backpack') {
    const bpMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.58 });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.19), bpMat);
    pack.position.set(0, 1.08, -0.255);
    pack.castShadow = true;
    rig.accessoryContainer.add(pack);
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.19, 0.055),
      new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.48 })
    );
    pocket.position.set(0, 0.96, -0.36);
    rig.accessoryContainer.add(pocket);
  } else if (custom.accessory === 'scarf') {
    const scarfMat = new THREE.MeshStandardMaterial({
      color: custom.tieColor || '#7f1d1d',
      roughness: 0.76,
    });
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.052, 8, 16), scarfMat);
    wrap.rotation.x = Math.PI / 2;
    wrap.position.set(0, 1.41, 0);
    rig.accessoryContainer.add(wrap);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.038), scarfMat);
    tail.position.set(0.11, 1.21, 0.19);
    tail.rotation.z = -0.08;
    rig.accessoryContainer.add(tail);
  } else if (custom.accessory === 'cape') {
    const capeMat = new THREE.MeshStandardMaterial({
      color: custom.tieColor || '#7c3aed',
      roughness: 0.65,
      side: THREE.DoubleSide,
    });
    const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.9), capeMat);
    cape.position.set(0, 0.98, -0.23);
    cape.rotation.x = 0.16;
    rig.accessoryContainer.add(cape);
  }
}

/**
 * Shared smooth 9-pose character animation solver used by both the 360° Character Studio
 * and live open-world gameplay (idle, 4 walk styles, run + turn bank, wave, laugh, talk, phone, sit, photo).
 */
export function applyCharacterPoseAnimation(
  rig: CharacterRig,
  pose: StudioAnimationPreset,
  custom: PlayerCustomization,
  animTime: number,
  dt: number,
  elapsed: number,
  options?: { turnBank?: number; updateHead?: boolean }
) {
  const walkStyle = custom.walkStyle || 'gentleman';
  const turnBank = THREE.MathUtils.clamp(options?.turnBank ?? 0, -0.35, 0.35);
  const updateHead = options?.updateHead !== false;
  const hasBriefcase = custom.accessory === 'briefcase';

  // Toggle sleek 3D phone prop strictly during phone animation
  rig.phoneProp.visible = pose === 'phone';
  rig.handPropContainer.visible = pose !== 'phone' && pose !== 'wave';

  let rootY = 0;
  let torsoRotX = 0;
  let torsoRotY = 0;
  let torsoRotZ = 0;
  let leftLegX = 0;
  let rightLegX = 0;
  let leftLegZ = 0;
  let rightLegZ = 0;
  let leftArmX = 0;
  let rightArmX = 0;
  let leftArmZ = 0.07;
  let rightArmZ = -0.07;
  let headX = 0;
  let headY = 0;
  let headZ = 0;

  if (pose === 'idle') {
    const breath = Math.sin(elapsed * 2.1);
    const weightShift = Math.sin(elapsed * 0.72) * 0.028;
    rootY = breath * 0.008;
    torsoRotZ = weightShift;
    torsoRotY = Math.sin(elapsed * 0.55) * 0.04;
    leftArmX = Math.sin(elapsed * 1.45) * 0.03;
    rightArmX = -Math.sin(elapsed * 1.45) * 0.03;
    leftArmZ = 0.075 + breath * 0.012;
    rightArmZ = -0.075 - breath * 0.012;
    headY = Math.sin(elapsed * 0.62) * 0.08;
    headX = Math.sin(elapsed * 1.1) * 0.025;
  } else if (pose === 'walk') {
    const stride =
      walkStyle === 'athletic'
        ? 0.78
        : walkStyle === 'natural'
          ? 0.66
          : walkStyle === 'graceful'
            ? 0.58
            : 0.62;
    const armRatio =
      walkStyle === 'athletic'
        ? 0.92
        : walkStyle === 'graceful'
          ? 0.58
          : walkStyle === 'natural'
            ? 0.7
            : 0.64;
    const freq = walkStyle === 'athletic' ? 7.8 : walkStyle === 'graceful' ? 6.0 : walkStyle === 'gentleman' ? 6.2 : 6.6;
    const s = Math.sin(animTime * freq);
    const c = Math.abs(Math.cos(animTime * freq));
    leftLegX = s * stride;
    rightLegX = -s * stride;
    leftArmX = -s * stride * armRatio;
    rightArmX = hasBriefcase ? s * stride * armRatio * 0.35 : s * stride * armRatio;
    leftArmZ = walkStyle === 'gentleman' ? 0.085 : 0.055;
    rightArmZ = walkStyle === 'gentleman' ? -0.085 : -0.055;
    rootY = c * (walkStyle === 'athletic' ? 0.044 : walkStyle === 'gentleman' ? 0.024 : 0.032);
    torsoRotX = walkStyle === 'athletic' ? 0.075 : walkStyle === 'gentleman' ? -0.02 : 0.015;
    torsoRotY = s * (walkStyle === 'graceful' ? 0.1 : walkStyle === 'gentleman' ? 0.07 : 0.06);
    torsoRotZ = -turnBank * 0.45 + (walkStyle === 'graceful' ? s * 0.032 : Math.cos(animTime * freq) * 0.016);
    headY = -torsoRotY * 0.5 + turnBank * 0.35;
    headX = -torsoRotX * 0.4;
  } else if (pose === 'run') {
    const s = Math.sin(animTime * 11.2);
    const c = Math.abs(Math.cos(animTime * 11.2));
    leftLegX = s * 1.05;
    rightLegX = -s * 1.05;
    leftArmX = -s * 1.08 - 0.18;
    rightArmX = s * 1.08 - 0.18;
    leftArmZ = 0.14;
    rightArmZ = -0.14;
    rootY = c * 0.078;
    torsoRotX = 0.16;
    torsoRotY = s * 0.12;
    torsoRotZ = -turnBank * 0.75;
    headY = turnBank * 0.45;
    headX = -0.11;
  } else if (pose === 'wave') {
    const waveOsc = Math.sin(elapsed * 8.2);
    rootY = Math.sin(elapsed * 2.2) * 0.01;
    torsoRotZ = -0.05;
    torsoRotY = 0.08;
    rightArmX = -2.42;
    rightArmZ = -0.42 + waveOsc * 0.32;
    leftArmX = 0.08;
    leftArmZ = 0.12;
    headZ = 0.07 + waveOsc * 0.025;
    headY = -0.06;
  } else if (pose === 'laugh') {
    const chuck = Math.sin(elapsed * 11.0);
    rootY = Math.abs(chuck) * 0.028;
    torsoRotX = -0.06 + chuck * 0.05;
    torsoRotZ = Math.sin(elapsed * 3.5) * 0.04;
    leftArmX = -0.45 + chuck * 0.12;
    rightArmX = -0.52 - chuck * 0.12;
    leftArmZ = 0.24;
    rightArmZ = -0.24;
    headX = -0.12 + chuck * 0.065;
    headZ = Math.sin(elapsed * 4.2) * 0.06;
  } else if (pose === 'talk') {
    const g1 = Math.sin(elapsed * 3.8);
    const g2 = Math.cos(elapsed * 5.2);
    rootY = Math.sin(elapsed * 2.0) * 0.008;
    torsoRotY = g1 * 0.07;
    torsoRotZ = g2 * 0.025;
    rightArmX = -0.68 + g1 * 0.24;
    rightArmZ = -0.22 - g2 * 0.12;
    leftArmX = -0.42 + g2 * 0.18;
    leftArmZ = 0.18 + g1 * 0.08;
    headX = Math.sin(elapsed * 4.6) * 0.05;
    headY = g1 * 0.1;
  } else if (pose === 'phone') {
    rootY = Math.sin(elapsed * 1.9) * 0.006;
    torsoRotX = 0.05;
    torsoRotY = -0.08;
    rightArmX = -0.96 + Math.sin(elapsed * 2.4) * 0.025;
    rightArmZ = 0.22;
    leftArmX = -0.12;
    leftArmZ = 0.1;
    headX = 0.26 + Math.sin(elapsed * 1.6) * 0.02;
    headY = 0.1;
  } else if (pose === 'sit') {
    rootY = -0.27;
    torsoRotX = -0.03;
    leftLegX = -1.32;
    rightLegX = -1.32;
    leftLegZ = -0.05;
    rightLegZ = 0.05;
    leftArmX = -0.48;
    rightArmX = -0.48;
    leftArmZ = 0.14;
    rightArmZ = -0.14;
    headY = Math.sin(elapsed * 0.7) * 0.1;
    headX = 0.02;
  } else if (pose === 'photo') {
    // Editorial gentleman / runway hero pose
    rootY = Math.sin(elapsed * 1.8) * 0.006;
    torsoRotY = -0.22;
    torsoRotZ = 0.035;
    torsoRotX = -0.03;
    leftLegX = 0.14;
    rightLegX = -0.14;
    leftLegZ = -0.05;
    rightLegZ = 0.05;
    rightArmX = -0.42;
    rightArmZ = 0.18;
    leftArmX = 0.08;
    leftArmZ = 0.14;
    headY = 0.22;
    headX = -0.03;
    headZ = -0.03;
  }

  const speed = 10.5;
  rig.bodyRoot.position.y = THREE.MathUtils.damp(rig.bodyRoot.position.y, rootY, speed, dt);
  rig.torsoGroup.rotation.x = THREE.MathUtils.damp(rig.torsoGroup.rotation.x, torsoRotX, speed, dt);
  rig.torsoGroup.rotation.y = THREE.MathUtils.damp(rig.torsoGroup.rotation.y, torsoRotY, speed, dt);
  rig.torsoGroup.rotation.z = THREE.MathUtils.damp(rig.torsoGroup.rotation.z, torsoRotZ, speed, dt);
  rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, leftLegX, speed, dt);
  rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, rightLegX, speed, dt);
  rig.leftLeg.rotation.z = THREE.MathUtils.damp(rig.leftLeg.rotation.z, leftLegZ, speed, dt);
  rig.rightLeg.rotation.z = THREE.MathUtils.damp(rig.rightLeg.rotation.z, rightLegZ, speed, dt);
  rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, leftArmX, speed, dt);
  rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, rightArmX, speed, dt);
  rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, leftArmZ, speed, dt);
  rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, rightArmZ, speed, dt);

  if (updateHead) {
    rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, headX, 8, dt);
    rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, headY, 8, dt);
    rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, headZ, 8, dt);
  }

  // Subtle organic hair micro-sway during movement & breeze (keeps scalp seated firmly)
  const hairStyle = custom.hairStyle;
  const hairSwayFactor =
    hairStyle === 'long_waves' || hairStyle === 'ponytail'
      ? 1.0
      : hairStyle === 'bob' || hairStyle === 'gentleman_wave' || hairStyle === 'curly_fade'
        ? 0.45
        : 0.12;
  const moveEnergy = pose === 'run' ? 1.5 : pose === 'walk' ? 0.9 : 0.25;
  const targetHairZ = Math.sin(elapsed * 2.8 + animTime * 4.0) * 0.014 * hairSwayFactor * moveEnergy - turnBank * 0.04 * hairSwayFactor;
  const targetHairX = Math.cos(elapsed * 2.1 + animTime * 5.2) * 0.01 * hairSwayFactor * moveEnergy;
  rig.hairContainer.rotation.z = THREE.MathUtils.damp(rig.hairContainer.rotation.z, targetHairZ, 9, dt);
  rig.hairContainer.rotation.x = THREE.MathUtils.damp(rig.hairContainer.rotation.x, targetHairX, 9, dt);
}

export function buildVehicleModel(
  type: VehicleType,
  colorHex: string,
  shadowTex: THREE.CanvasTexture
): VehicleRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const wheels: THREE.Object3D[] = [];
  const frontWheelPivots: THREE.Object3D[] = [];
  const headlightMeshes: THREE.Mesh[] = [];
  const headlightBeams: THREE.Mesh[] = [];
  const taillightMats: THREE.MeshStandardMaterial[] = [];
  const leftIndicatorMats: THREE.MeshStandardMaterial[] = [];
  const rightIndicatorMats: THREE.MeshStandardMaterial[] = [];

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    metalness: 0.42,
    roughness: 0.19,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
  });
  const cabinGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#1e3a5f',
    metalness: 0.16,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', metalness: 0.9, roughness: 0.14 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: '#18202c', roughness: 0.72, metalness: 0.18 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1b222c', roughness: 0.88, metalness: 0.05 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.85, roughness: 0.18 });
  const hubMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.32 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fefce8',
    emissive: '#fef08a',
    emissiveIntensity: 0.45,
    roughness: 0.12,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 0.65,
    roughness: 0.16,
  });
  taillightMats.push(taillightMat);

  const leftIndMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#fbbf24',
    emissiveIntensity: 0.06,
    roughness: 0.2,
  });
  const rightIndMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#fbbf24',
    emissiveIntensity: 0.06,
    roughness: 0.2,
  });
  leftIndicatorMats.push(leftIndMat);
  rightIndicatorMats.push(rightIndMat);

  const beamMat = new THREE.MeshBasicMaterial({
    color: '#fef3c7',
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const addHeadlightBeam = (x: number, y: number, z: number, length = 5.4, radius = 0.88) => {
    const coneGeo = new THREE.ConeGeometry(radius, length, 10, 1, true);
    coneGeo.rotateX(-Math.PI / 2);
    coneGeo.translate(0, 0, length / 2);
    const beam = new THREE.Mesh(coneGeo, beamMat);
    beam.position.set(x, y - 0.05, z + 0.05);
    beam.rotation.x = 0.065;
    beam.visible = false;
    bodyGroup.add(beam);
    headlightBeams.push(beam);
  };

  const addWheel = (x: number, y: number, z: number, radius = 0.36, width = 0.24, steerable = false) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 20), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spinGroup.add(tire);

    // Sidewall tread shoulder bevel ring
    const innerRim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, width + 0.015, 16), alloyMat);
    innerRim.rotation.z = Math.PI / 2;
    spinGroup.add(innerRim);

    // Crisp recessed center hub & 2 crossed alloy spokes so wheel rotation reads clearly
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, width + 0.032, 10), hubMat);
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(hub);

    const spokeA = new THREE.Mesh(new THREE.BoxGeometry(width + 0.026, radius * 1.12, radius * 0.14), chromeMat);
    const spokeB = new THREE.Mesh(new THREE.BoxGeometry(width + 0.026, radius * 0.14, radius * 1.12), chromeMat);
    spinGroup.add(spokeA, spokeB);

    pivot.add(spinGroup);
    group.add(pivot);
    wheels.push(spinGroup);
    if (steerable) frontWheelPivots.push(pivot);
  };

  if (type === 'boat') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, 4.8), bodyMat);
    hull.position.y = 0.45;
    hull.castShadow = true;
    bodyGroup.add(hull);

    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.52, 1.9, 4), bodyMat);
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.scale.set(1, 1, 0.42);
    bow.position.set(0, 0.46, 3.25);
    bodyGroup.add(bow);

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.08, 3.8),
      new THREE.MeshStandardMaterial({ color: '#d99b5c', roughness: 0.68 })
    );
    deck.position.set(0, 0.82, 0.15);
    bodyGroup.add(deck);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.16, 4.7),
      new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.24, metalness: 0.25 })
    );
    stripe.position.y = 0.56;
    bodyGroup.add(stripe);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.52, 0.9), cabinGlassMat);
    windshield.position.set(0, 1.08, 0.65);
    windshield.rotation.x = -0.35;
    bodyGroup.add(windshield);

    const motor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.65, 0.45), darkTrimMat);
    motor.position.set(0, 0.55, -2.55);
    bodyGroup.add(motor);

    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), headlightMat);
    hl.position.set(0, 0.88, 2.5);
    bodyGroup.add(hl);
    headlightMeshes.push(hl);
    addHeadlightBeam(0, 0.88, 2.55, 6.2, 1.05);

    return {
      group,
      bodyGroup,
      bodyMat,
      wheels,
      frontWheelPivots,
      headlightMeshes,
      headlightBeams,
      taillightMats,
      leftIndicatorMats,
      rightIndicatorMats,
      headlightSpot: null,
    };
  }

  if (type === 'bicycle' || type === 'motorcycle' || type === 'scooter') {
    const isMoto = type === 'motorcycle';
    const isScooter = type === 'scooter';
    const wRad = isScooter ? 0.28 : isMoto ? 0.36 : 0.35;
    addWheel(0, wRad, 0.84, wRad, isMoto ? 0.2 : isScooter ? 0.16 : 0.08, true);
    addWheel(0, wRad, -0.84, wRad, isMoto ? 0.22 : isScooter ? 0.16 : 0.08, false);

    if (type === 'bicycle') {
      const redMat = new THREE.MeshStandardMaterial({ color: '#ea4335', roughness: 0.32 });
      const yellowMat = new THREE.MeshStandardMaterial({ color: '#fbbc04', roughness: 0.34 });
      const blueMat = new THREE.MeshStandardMaterial({ color: '#4285f4', roughness: 0.32 });
      const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 8), bodyMat);
      downTube.rotation.x = Math.PI / 2.6;
      downTube.position.set(0, 0.68, 0.14);
      bodyGroup.add(downTube);

      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 8), blueMat);
      topBar.rotation.x = Math.PI / 2;
      topBar.position.set(0, 0.9, 0.05);
      bodyGroup.add(topBar);

      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.78, 8), redMat);
      fork.position.set(0, 0.72, 0.74);
      fork.rotation.x = -0.22;
      bodyGroup.add(fork);

      const basket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.32), yellowMat);
      basket.position.set(0, 0.96, 0.88);
      bodyGroup.add(basket);
    } else if (isScooter) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 1.35), bodyMat);
      deck.position.set(0, 0.42, 0);
      bodyGroup.add(deck);
      const legShield = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.22), bodyMat);
      legShield.position.set(0, 0.76, 0.62);
      legShield.rotation.x = -0.15;
      bodyGroup.add(legShield);
      const rearCowling = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.78), bodyMat);
      rearCowling.position.set(0, 0.62, -0.52);
      bodyGroup.add(rearCowling);
    } else {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 1.58), bodyMat);
      frame.position.set(0, 0.68, 0);
      frame.castShadow = true;
      bodyGroup.add(frame);
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.72, 8), chromeMat);
      exhaust.rotation.x = Math.PI / 2 - 0.12;
      exhaust.position.set(0.24, 0.42, -0.55);
      bodyGroup.add(exhaust);
    }

    const seat = new THREE.Mesh(new THREE.BoxGeometry(isMoto ? 0.38 : 0.3, 0.14, 0.54), darkTrimMat);
    seat.position.set(0, isScooter ? 0.86 : 0.94, -0.28);
    bodyGroup.add(seat);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 8), chromeMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.1, 0.64);
    bodyGroup.add(handlebar);

    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), headlightMat);
    hl.position.set(0, 0.94, 0.88);
    bodyGroup.add(hl);
    headlightMeshes.push(hl);
    addHeadlightBeam(0, 0.94, 0.92, 4.8, 0.72);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.06), taillightMat);
    tl.position.set(0, isScooter ? 0.74 : 0.82, -0.92);
    bodyGroup.add(tl);

    group.add(createContactShadow(shadowTex, 1.15));
    return {
      group,
      bodyGroup,
      bodyMat,
      wheels,
      frontWheelPivots,
      headlightMeshes,
      headlightBeams,
      taillightMats,
      leftIndicatorMats,
      rightIndicatorMats,
      headlightSpot: null,
    };
  }

  // Cheerful 3-wheel Auto-Rickshaw
  if (type === 'rickshaw') {
    const greenLower = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.4 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.58 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.72, 2.55), greenLower);
    base.position.y = 0.68;
    base.castShadow = true;
    bodyGroup.add(base);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.95, 0.58), bodyMat);
    nose.position.set(0, 0.86, 1.12);
    bodyGroup.add(nose);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.62, 0.1), cabinGlassMat);
    windshield.position.set(0, 1.48, 1.18);
    bodyGroup.add(windshield);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.24, 2.45), canopyMat);
    canopy.position.set(0, 1.94, -0.05);
    canopy.castShadow = true;
    bodyGroup.add(canopy);

    for (const sx of [-0.68, 0.68]) {
      for (const sz of [-1.1, 0.95]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 6), chromeMat);
        post.position.set(sx, 1.42, sz);
        bodyGroup.add(post);
      }
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.06), taillightMat);
      tl.position.set(sx * 0.78, 0.72, -1.29);
      bodyGroup.add(tl);
    }

    addWheel(0, 0.3, 1.12, 0.3, 0.18, true);
    addWheel(-0.76, 0.3, -0.82, 0.3, 0.18, false);
    addWheel(0.76, 0.3, -0.82, 0.3, 0.18, false);

    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), headlightMat);
    hl.position.set(0, 0.78, 1.44);
    bodyGroup.add(hl);
    headlightMeshes.push(hl);
    addHeadlightBeam(0, 0.78, 1.48, 5.0, 0.78);
    group.add(createContactShadow(shadowTex, 1.55));
    return {
      group,
      bodyGroup,
      bodyMat,
      wheels,
      frontWheelPivots,
      headlightMeshes,
      headlightBeams,
      taillightMats,
      leftIndicatorMats,
      rightIndicatorMats,
      headlightSpot: null,
    };
  }

  // Countryside Tractor
  if (type === 'tractor') {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 2.2), bodyMat);
    hood.position.set(0, 1.02, 0.55);
    hood.castShadow = true;
    bodyGroup.add(hood);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.25, 1.35), cabinGlassMat);
    cab.position.set(0, 1.65, -0.75);
    cab.castShadow = true;
    bodyGroup.add(cab);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 1.52), bodyMat);
    roof.position.set(0, 2.32, -0.75);
    bodyGroup.add(roof);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 8), darkTrimMat);
    exhaust.position.set(0.45, 1.85, 1.05);
    bodyGroup.add(exhaust);

    // Big rear wheels + smaller steerable front wheels
    addWheel(-0.88, 0.68, -0.78, 0.68, 0.38, false);
    addWheel(0.88, 0.68, -0.78, 0.68, 0.38, false);
    addWheel(-0.68, 0.38, 1.18, 0.38, 0.24, true);
    addWheel(0.68, 0.38, 1.18, 0.38, 0.24, true);

    for (const sx of [-0.42, 0.42]) {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), headlightMat.clone());
      hl.position.set(sx, 1.05, 1.66);
      bodyGroup.add(hl);
      headlightMeshes.push(hl);
      addHeadlightBeam(sx, 1.05, 1.68, 5.2, 0.72);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.06), taillightMat);
      tl.position.set(sx * 1.1, 1.15, -1.44);
      bodyGroup.add(tl);
    }
    group.add(createContactShadow(shadowTex, 2.0));
    return {
      group,
      bodyGroup,
      bodyMat,
      wheels,
      frontWheelPivots,
      headlightMeshes,
      headlightBeams,
      taillightMats,
      leftIndicatorMats,
      rightIndicatorMats,
      headlightSpot: null,
    };
  }

  // Full-size City Transit Bus
  if (type === 'bus') {
    const length = 7.4;
    const width = 2.35;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(width, 1.1, length), bodyMat);
    lower.position.y = 0.98;
    lower.castShadow = true;
    lower.receiveShadow = true;
    bodyGroup.add(lower);

    const glassBand = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, 1.05, length - 0.16), cabinGlassMat);
    glassBand.position.y = 2.02;
    bodyGroup.add(glassBand);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.24, length), chromeMat);
    roof.position.y = 2.66;
    roof.castShadow = true;
    bodyGroup.add(roof);

    const destSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.26, 0.08),
      new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#fbbc04', emissiveIntensity: 0.9 })
    );
    destSign.position.set(0, 2.38, length / 2 + 0.02);
    bodyGroup.add(destSign);

    for (const sx of [-0.82, 0.82]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), headlightMat.clone());
      hl.position.set(sx, 0.85, length / 2 + 0.02);
      bodyGroup.add(hl);
      headlightMeshes.push(hl);
      addHeadlightBeam(sx, 0.85, length / 2 + 0.04, 6.2, 0.9);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), taillightMat);
      tl.position.set(sx, 0.92, -length / 2 - 0.02);
      bodyGroup.add(tl);

      const ind = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), sx > 0 ? leftIndMat : rightIndMat);
      ind.position.set(sx * 1.24, 0.85, length / 2 + 0.02);
      bodyGroup.add(ind);
    }

    addWheel(-width / 2, 0.44, 2.25, 0.44, 0.28, true);
    addWheel(width / 2, 0.44, 2.25, 0.44, 0.28, true);
    addWheel(-width / 2, 0.44, -2.25, 0.44, 0.28, false);
    addWheel(width / 2, 0.44, -2.25, 0.44, 0.28, false);

    group.add(createContactShadow(shadowTex, 3.8));
    return {
      group,
      bodyGroup,
      bodyMat,
      wheels,
      frontWheelPivots,
      headlightMeshes,
      headlightBeams,
      taillightMats,
      leftIndicatorMats,
      rightIndicatorMats,
      headlightSpot: null,
    };
  }

  // 4-wheeled stylized vehicles (sedan, luxury, hatchback, sports, supercar, suv, truck, delivery, taxi, police, ambulance, fire_truck, excavator)
  const isSports = type === 'sports' || type === 'supercar';
  const isSupercar = type === 'supercar';
  const isLuxury = type === 'luxury';
  const isHatch = type === 'hatchback';
  const isSuv = type === 'suv';
  const isTruck = type === 'truck';
  const isDelivery = type === 'delivery';
  const isAmbulance = type === 'ambulance';
  const isFireTruck = type === 'fire_truck';
  const isExcavator = type === 'excavator';
  const isPolice = type === 'police';
  const isTaxi = type === 'taxi';

  const length = isFireTruck
    ? 6.1
    : isExcavator
      ? 5.3
      : isLuxury
        ? 5.05
        : isTruck || isAmbulance || isDelivery
          ? 4.95
          : isSuv
            ? 4.5
            : isHatch
              ? 3.7
              : isSupercar
                ? 4.55
                : 4.25;
  const width = isFireTruck || isExcavator
    ? 2.28
    : isSupercar
      ? 2.18
      : isSports || isLuxury
        ? 2.08
        : isAmbulance || isDelivery
          ? 2.1
          : 1.96;
  const chassisH = isFireTruck || isExcavator
    ? 0.94
    : isSupercar
      ? 0.5
      : isSports
        ? 0.56
        : isSuv || isTruck || isAmbulance || isDelivery
          ? 0.82
          : isLuxury
            ? 0.68
            : 0.66;
  const wheelY = isFireTruck || isExcavator ? 0.5 : isSuv || isTruck || isAmbulance || isDelivery ? 0.42 : 0.38;
  const wheelRad = isFireTruck || isExcavator ? 0.5 : isSuv || isTruck || isAmbulance || isDelivery ? 0.42 : 0.38;

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(width, chassisH, length), bodyMat);
  chassis.position.y = wheelY + chassisH * 0.42;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyGroup.add(chassis);

  // Sculpted lower rocker trim & twin chrome exhaust tips for crisp automotive silhouette
  const rocker = new THREE.Mesh(new THREE.BoxGeometry(width + 0.03, 0.12, length * 0.64), darkTrimMat);
  rocker.position.set(0, wheelY + 0.06, 0);
  bodyGroup.add(rocker);

  for (const ex of [-width * 0.28, width * 0.28]) {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.18, 8), chromeMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(ex, wheelY + 0.02, -length / 2 - 0.06);
    bodyGroup.add(tip);
  }

  const fBumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.22, 0.24), darkTrimMat);
  fBumper.position.set(0, wheelY + 0.08, length / 2 + 0.04);
  bodyGroup.add(fBumper);

  const rBumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.22, 0.24), darkTrimMat);
  rBumper.position.set(0, wheelY + 0.08, -length / 2 - 0.04);
  bodyGroup.add(rBumper);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(width * 0.56, 0.22, 0.08), chromeMat);
  grille.position.set(0, wheelY + 0.3, length / 2 + 0.01);
  bodyGroup.add(grille);

  const cabinW = width - 0.22;
  const cabinH = isSupercar
    ? 0.56
    : isSports
      ? 0.6
      : isAmbulance || isDelivery || isFireTruck
        ? 1.18
        : isExcavator
          ? 0.96
          : isSuv
            ? 0.8
            : isLuxury
              ? 0.74
              : 0.72;
  const cabinL = isFireTruck
    ? 4.65
    : isExcavator
      ? 1.65
      : isTruck
        ? 1.78
        : isAmbulance || isDelivery
          ? 3.65
          : isLuxury
            ? 2.68
            : isSuv
              ? 2.65
              : isHatch
                ? 2.35
                : isSports
                  ? 1.92
                  : 2.22;
  const cabinZ = isFireTruck
    ? -0.25
    : isExcavator
      ? 1.2
      : isTruck
        ? 0.55
        : isAmbulance || isDelivery
          ? -0.4
          : isLuxury
            ? -0.22
            : -0.16;

  if (isAmbulance || isDelivery || isFireTruck) {
    // Rear opaque cargo/rescue body + front translucent driver cab so driver face is clearly visible!
    const cargoL = isFireTruck ? 3.45 : 2.42;
    const cargoZ = isFireTruck ? -1.08 : -0.96;
    const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(cabinW, cabinH, cargoL), bodyMat);
    cargoBox.position.set(0, wheelY + chassisH * 0.85 + cabinH * 0.45, cargoZ);
    cargoBox.castShadow = true;
    bodyGroup.add(cargoBox);

    const frontCabH = isFireTruck ? 0.96 : 0.86;
    const frontCabL = isFireTruck ? 1.48 : 1.24;
    const frontCabZ = isFireTruck ? 1.48 : 0.86;
    const frontCab = new THREE.Mesh(new THREE.BoxGeometry(cabinW - 0.04, frontCabH, frontCabL), cabinGlassMat);
    frontCab.position.set(0, wheelY + chassisH * 0.85 + frontCabH * 0.46, frontCabZ);
    bodyGroup.add(frontCab);

    const frontRoof = new THREE.Mesh(new THREE.BoxGeometry(cabinW + 0.04, 0.12, frontCabL + 0.06), bodyMat);
    frontRoof.position.set(0, wheelY + chassisH * 0.85 + frontCabH * 0.94, frontCabZ);
    bodyGroup.add(frontRoof);
  } else {
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(cabinW, cabinH, cabinL), cabinGlassMat);
    cabin.position.set(0, wheelY + chassisH * 0.85 + cabinH * 0.45, cabinZ);
    cabin.castShadow = true;
    bodyGroup.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(cabinW + 0.06, 0.11, cabinL - 0.12), bodyMat);
    roof.position.set(0, wheelY + chassisH * 0.85 + cabinH * 0.94, cabinZ);
    bodyGroup.add(roof);
  }

  // Interior dashboard console & steerable wheel visible in both exterior and first-person cockpit views
  const dashZ = isFireTruck ? 1.98 : isAmbulance || isDelivery ? 1.26 : cabinZ + cabinL * 0.36;
  const dashY = wheelY + chassisH * 0.88 + 0.12;
  const dashConsole = new THREE.Mesh(new THREE.BoxGeometry(cabinW - 0.16, 0.22, 0.34), darkTrimMat);
  dashConsole.position.set(0, dashY - 0.02, dashZ);
  bodyGroup.add(dashConsole);

  const steeringWheelGroup = new THREE.Group();
  steeringWheelGroup.position.set(0.38, dashY + 0.12, dashZ - 0.16);
  steeringWheelGroup.rotation.x = 0.45;
  const steeringRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 6, 16), darkTrimMat);
  const steeringSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.026, 0.024), chromeMat);
  steeringWheelGroup.add(steeringRim, steeringSpoke);
  bodyGroup.add(steeringWheelGroup);

  // Side mirrors
  for (const side of [-1, 1]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.14), bodyMat);
    mirror.position.set(side * (width / 2 + 0.08), wheelY + chassisH * 0.95, cabinZ + cabinL * 0.36);
    bodyGroup.add(mirror);
  }

  // Type-specific signature details
  if (isLuxury) {
    const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.9, roughness: 0.18 });
    const chromeBelt = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.06, length - 0.35), chromeMat);
    chromeBelt.position.set(0, wheelY + chassisH * 0.82, 0);
    const goldGrille = new THREE.Mesh(new THREE.BoxGeometry(width * 0.52, 0.28, 0.1), goldTrimMat);
    goldGrille.position.set(0, wheelY + 0.32, length / 2 + 0.02);
    const ornament = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), goldTrimMat);
    ornament.position.set(0, wheelY + chassisH + 0.05, length / 2 - 0.15);
    bodyGroup.add(chromeBelt, goldGrille, ornament);
  } else if (isFireTruck) {
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(width + 0.05, 0.24, length - 0.25), stripeMat);
    stripe.position.set(0, wheelY + chassisH * 0.68, 0);
    // Twin chrome side rescue ladders & roof lightbars
    for (const side of [-0.42, 0.42]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 3.6), chromeMat);
      rail.position.set(side, wheelY + chassisH * 0.85 + cabinH + 0.12, -0.95);
      bodyGroup.add(rail);
    }
    for (let r = 0; r < 7; r++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.07), chromeMat);
      rung.position.set(0, wheelY + chassisH * 0.85 + cabinH + 0.12, -2.55 + r * 0.52);
      bodyGroup.add(rung);
    }
    const barRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.2, 0.3),
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.45 })
    );
    barRed.position.set(-0.34, wheelY + chassisH * 0.85 + 1.12, 1.56);
    const barBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.2, 0.3),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.45 })
    );
    barBlue.position.set(0.34, wheelY + chassisH * 0.85 + 1.12, 1.56);
    bodyGroup.add(stripe, barRed, barBlue);
  } else if (isExcavator) {
    const steelMat = new THREE.MeshStandardMaterial({ color: '#ca8a04', metalness: 0.35, roughness: 0.55 });
    const hazardMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.7 });
    // Tilted heavy-duty dump bed behind cab
    const dumpBed = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, 1.05, 2.75), steelMat);
    dumpBed.position.set(0, wheelY + chassisH * 0.95 + 0.45, -1.05);
    dumpBed.castShadow = true;
    const bedVisor = new THREE.Mesh(new THREE.BoxGeometry(width - 0.14, 0.12, 0.85), steelMat);
    bedVisor.position.set(0, wheelY + chassisH * 0.95 + 1.02, 0.58);
    const hazardStripe = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.18, 2.6), hazardMat);
    hazardStripe.position.set(0, wheelY + chassisH * 0.62, -1.05);
    const amberBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 0.22, 10),
      new THREE.MeshStandardMaterial({ color: '#fbbf24', emissive: '#f59e0b', emissiveIntensity: 1.5 })
    );
    amberBeacon.position.set(0, wheelY + chassisH * 0.85 + cabinH + 0.16, 1.25);
    bodyGroup.add(dumpBed, bedVisor, hazardStripe, amberBeacon);
  } else if (isSports) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(width * 0.96, 0.09, 0.38), darkTrimMat);
    wing.position.set(0, wheelY + chassisH + (isSupercar ? 0.32 : 0.24), -length / 2 + 0.32);
    bodyGroup.add(wing);
  } else if (isTruck) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(width - 0.16, 0.38, 1.95), darkTrimMat);
    bed.position.set(0, wheelY + chassisH * 0.92, -1.35);
    bodyGroup.add(bed);
  } else if (isDelivery) {
    const bandMat = new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: 0.32 });
    const band = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.28, length - 0.24), bandMat);
    band.position.set(0, wheelY + chassisH * 0.65, 0);
    const goldAccent = new THREE.Mesh(
      new THREE.BoxGeometry(cabinW + 0.05, 0.2, 2.2),
      new THREE.MeshStandardMaterial({ color: '#fbbc04', roughness: 0.32 })
    );
    goldAccent.position.set(0, wheelY + chassisH + 0.55, -0.95);
    const roofRack = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.85, 0.1, 2.1), chromeMat);
    roofRack.position.set(0, wheelY + chassisH * 0.85 + cabinH + 0.1, -0.95);
    bodyGroup.add(band, goldAccent, roofRack);
  } else if (isTaxi) {
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.22, 0.34),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fbbc04', emissiveIntensity: 0.95 })
    );
    sign.position.set(0, wheelY + chassisH * 0.85 + cabinH + 0.14, cabinZ + 0.15);
    bodyGroup.add(sign);
  } else if (isPolice) {
    const barRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.16, 0.26),
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.3 })
    );
    barRed.position.set(-0.24, wheelY + chassisH * 0.85 + cabinH + 0.12, cabinZ + 0.1);
    const barBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.16, 0.26),
      new THREE.MeshStandardMaterial({ color: '#3b82f6', emissive: '#3b82f6', emissiveIntensity: 1.3 })
    );
    barBlue.position.set(0.24, wheelY + chassisH * 0.85 + cabinH + 0.12, cabinZ + 0.1);
    bodyGroup.add(barRed, barBlue);
  } else if (isAmbulance) {
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35 });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.24, length - 0.2), stripeMat);
    stripe.position.set(0, wheelY + chassisH * 0.65, 0);
    const beacon = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.18, 0.28),
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.25 })
    );
    beacon.position.set(0, wheelY + chassisH * 0.85 + cabinH + 0.14, 0.95);
    const ambWin = new THREE.Mesh(new THREE.BoxGeometry(cabinW + 0.04, 0.56, 0.8), cabinGlassMat);
    ambWin.position.set(0, wheelY + chassisH + 0.42, 1.05);
    bodyGroup.add(stripe, beacon, ambWin);
  }

  for (const sx of [-width * 0.36, width * 0.36]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), headlightMat.clone());
    hl.position.set(sx, wheelY + chassisH * 0.5, length / 2 + 0.02);
    bodyGroup.add(hl);
    headlightMeshes.push(hl);
    addHeadlightBeam(sx, wheelY + chassisH * 0.5, length / 2 + 0.04, 5.8, 0.82);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.15, 0.08), taillightMat);
    tl.position.set(sx, wheelY + chassisH * 0.5, -length / 2 - 0.02);
    bodyGroup.add(tl);

    // Front & rear amber turn indicators
    const indMat = sx > 0 ? leftIndMat : rightIndMat;
    const fInd = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.08), indMat);
    fInd.position.set(sx * 1.26, wheelY + chassisH * 0.48, length / 2 + 0.02);
    const rInd = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.08), indMat);
    rInd.position.set(sx * 1.26, wheelY + chassisH * 0.48, -length / 2 - 0.02);
    bodyGroup.add(fInd, rInd);
  }

  const wz = length * 0.32;
  addWheel(-width / 2 - 0.02, wheelY, wz, wheelRad, 0.24, true);
  addWheel(width / 2 + 0.02, wheelY, wz, wheelRad, 0.24, true);
  addWheel(-width / 2 - 0.02, wheelY, -wz, wheelRad, 0.24, false);
  addWheel(width / 2 + 0.02, wheelY, -wz, wheelRad, 0.24, false);

  group.add(createContactShadow(shadowTex, length * 0.56));

  return {
    group,
    bodyGroup,
    bodyMat,
    wheels,
    frontWheelPivots,
    steeringWheel: steeringWheelGroup,
    headlightMeshes,
    headlightBeams,
    taillightMats,
    leftIndicatorMats,
    rightIndicatorMats,
    headlightSpot: null,
  };
}

export function buildSlimeModel(
  variant: 'purple' | 'blue' | 'green' | 'shadow' | 'giant',
  shadowTex: THREE.CanvasTexture
): THREE.Group {
  const group = new THREE.Group();
  const isGiant = variant === 'giant';
  const scale = isGiant ? 2.8 : 1.0;

  const colorMap = {
    purple: { outer: '#a855f7', inner: '#6b21a8', emissive: '#581c87' },
    blue: { outer: '#38bdf8', inner: '#0369a1', emissive: '#0c4a6e' },
    green: { outer: '#4ade80', inner: '#15803d', emissive: '#14532d' },
    shadow: { outer: '#312e81', inner: '#0f172a', emissive: '#4338ca' },
    giant: { outer: '#7e22ce', inner: '#1e1b4b', emissive: '#9333ea' },
  }[variant];

  const outerMat = new THREE.MeshPhysicalMaterial({
    color: colorMap.outer,
    emissive: colorMap.emissive,
    emissiveIntensity: isGiant ? 0.55 : 0.22,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: colorMap.inner,
    roughness: 0.42,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.62 * scale, 20, 16), outerMat);
  body.scale.set(1.12, 0.82, 1.12);
  body.position.y = 0.5 * scale;
  body.castShadow = true;
  group.add(body);

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.28 * scale, 12, 10), coreMat);
  core.position.y = 0.44 * scale;
  group.add(core);

  const eyeColor = variant === 'shadow' || isGiant ? '#facc15' : '#0f172a';
  const eyeMat = new THREE.MeshStandardMaterial({
    color: eyeColor,
    emissive: variant === 'shadow' || isGiant ? '#f59e0b' : '#000000',
    emissiveIntensity: 0.8,
    roughness: 0.2,
  });
  for (const sx of [-0.2 * scale, 0.2 * scale]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085 * scale, 8, 8), eyeMat);
    eye.position.set(sx, 0.56 * scale, 0.55 * scale);
    group.add(eye);
  }

  if (isGiant) {
    const crownMat = new THREE.MeshStandardMaterial({
      color: '#fbbc04',
      metalness: 0.85,
      roughness: 0.18,
      emissive: '#a16207',
      emissiveIntensity: 0.35,
    });
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.45, 0.55, 6), crownMat);
    crown.position.y = 1.15 * scale;
    group.add(crown);
  }

  group.add(createContactShadow(shadowTex, 0.72 * scale));
  return group;
}

export function buildCreatureModel(
  species: CreatureSpecies,
  shadowTex: THREE.CanvasTexture
): THREE.Group {
  const group = new THREE.Group();
  const palette: Record<CreatureSpecies, { body: string; accent: string }> = {
    gleefox: { body: '#fb923c', accent: '#fef3c7' },
    mossling: { body: '#4ade80', accent: '#fde047' },
    tidepup: { body: '#38bdf8', accent: '#e0f2fe' },
    starwing: { body: '#c084fc', accent: '#fef08a' },
  };
  const pal = palette[species];

  const bodyMat = new THREE.MeshStandardMaterial({ color: pal.body, roughness: 0.48, metalness: 0.05 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: pal.accent,
    roughness: 0.3,
    emissive: species === 'starwing' ? '#a855f7' : '#000000',
    emissiveIntensity: species === 'starwing' ? 0.45 : 0,
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.14 });

  if (species === 'starwing') {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), bodyMat);
    orb.position.y = 1.15;
    orb.castShadow = true;
    group.add(orb);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.32), accentMat);
      wing.position.set(side * 0.45, 1.2, -0.05);
      wing.rotation.z = side * 0.25;
      group.add(wing);
    }

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16), accentMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.58;
    group.add(halo);

    for (const sx of [-0.11, 0.11]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
      eye.position.set(sx, 1.18, 0.31);
      group.add(eye);
    }
  } else {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.38, 6, 12), bodyMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.46, 0);
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), bodyMat);
    head.position.set(0, 0.72, 0.34);
    head.castShadow = true;
    group.add(head);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), accentMat);
    belly.position.set(0, 0.42, 0.22);
    group.add(belly);

    if (species === 'mossling') {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 6), accentMat);
      leaf.position.set(0, 1.05, 0.34);
      group.add(leaf);
    } else {
      for (const sx of [-0.14, 0.14]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 6), accentMat);
        ear.position.set(sx, 0.98, 0.32);
        ear.rotation.z = sx * -1.2;
        group.add(ear);
      }
    }

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 8), accentMat);
    tail.position.set(0, 0.56, -0.45);
    tail.rotation.x = -0.8;
    group.add(tail);

    for (const sx of [-0.1, 0.1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
      eye.position.set(sx, 0.75, 0.59);
      group.add(eye);
    }
  }

  group.add(createContactShadow(shadowTex, 0.6));
  return group;
}

const cachedFoliageMats = new Map<string, THREE.MeshStandardMaterial>();
function getWindFoliageMat(
  key: string,
  params: THREE.MeshStandardMaterialParameters,
  swayScale = 1.0,
  heightPivot = 0.0
): THREE.MeshStandardMaterial {
  let mat = cachedFoliageMats.get(key);
  if (!mat) {
    mat = attachFoliageWindShader(new THREE.MeshStandardMaterial(params), swayScale, heightPivot);
    cachedFoliageMats.set(key, mat);
  }
  return mat;
}

// Upgraded Lush Layered Stylized Trees with GPU Breeze Sway (California Redwood, Sunlit Oak, Curved Palm, Crystal Tree)
export function buildTreeModel(
  variant: 'oak' | 'pine' | 'palm' | 'enchanted' | 'shadow'
): THREE.Group {
  const group = new THREE.Group();

  const trunkColor =
    variant === 'shadow'
      ? '#312e47'
      : variant === 'enchanted'
        ? '#6b21a8'
        : variant === 'palm'
          ? '#b07b42'
          : variant === 'pine'
            ? '#7c4529' // California redwood cinnamon bark
            : '#7a5234';

  const trunkMat = new THREE.MeshStandardMaterial({ color: trunkColor, roughness: 0.88 });

  if (variant === 'palm') {
    // Segmented curved beach palm trunk
    const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.9, 8), trunkMat);
    s1.position.set(0, 0.95, 0);
    s1.rotation.z = 0.06;
    s1.castShadow = true;
    const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.8, 8), trunkMat);
    s2.position.set(-0.14, 2.65, 0);
    s2.rotation.z = 0.12;
    s2.castShadow = true;
    const s3 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.5, 8), trunkMat);
    s3.position.set(-0.36, 4.15, 0);
    s3.rotation.z = 0.16;
    s3.castShadow = true;
    group.add(s1, s2, s3);

    const frondMat = getWindFoliageMat('palm_frond', { color: '#2ea043', roughness: 0.65 }, 1.25, -0.5);
    const tipMat = getWindFoliageMat('palm_tip', { color: '#56c257', roughness: 0.62 }, 1.55, -0.5);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const frondGroup = new THREE.Group();
      frondGroup.position.set(-0.48, 4.82, 0);
      frondGroup.rotation.y = angle;
      const fBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 1.35), frondMat);
      fBase.position.set(0, 0.15, 0.65);
      fBase.rotation.x = -0.18;
      const fTip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 1.15), tipMat);
      fTip.position.set(0, -0.1, 1.72);
      fTip.rotation.x = 0.42;
      frondGroup.add(fBase, fTip);
      group.add(frondGroup);
    }
    return group;
  }

  if (variant === 'pine') {
    // Tall California Redwood / Cypress with 4 layered sunlit evergreen tiers
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.44, 4.2, 9), trunkMat);
    trunk.position.y = 2.1;
    trunk.castShadow = true;
    group.add(trunk);

    const tiers = [
      { y: 2.8, r: 2.05, h: 2.3, col: '#1f6f3e', k: 'pine_0' },
      { y: 4.3, r: 1.65, h: 2.2, col: '#258547', k: 'pine_1' },
      { y: 5.7, r: 1.25, h: 2.0, col: '#319c53', k: 'pine_2' },
      { y: 6.9, r: 0.8, h: 1.6, col: '#48b863', k: 'pine_3' },
    ];
    for (const t of tiers) {
      const mat = getWindFoliageMat(t.k, { color: t.col, roughness: 0.78 }, 0.8, -1.2);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 9), mat);
      cone.position.y = t.y;
      cone.castShadow = true;
      cone.receiveShadow = true;
      group.add(cone);
    }
    return group;
  }

  const trunkH = 2.6;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, trunkH, 9), trunkMat);
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  group.add(trunk);

  if (variant === 'enchanted') {
    const canopyMat = getWindFoliageMat(
      'ench_main',
      {
        color: '#d8b4fe',
        emissive: '#9333ea',
        emissiveIntensity: 0.35,
        roughness: 0.28,
        metalness: 0.15,
      },
      0.85,
      -1.2
    );
    const highlightMat = getWindFoliageMat(
      'ench_hi',
      {
        color: '#67e8f9',
        emissive: '#06b6d4',
        emissiveIntensity: 0.42,
        roughness: 0.2,
      },
      1.05,
      -1.2
    );
    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55, 1), canopyMat);
    c1.position.set(0, 3.65, 0);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 1), highlightMat);
    c2.position.set(0.8, 4.25, 0.35);
    const c3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), canopyMat);
    c3.position.set(-0.75, 3.9, -0.35);
    group.add(c1, c2, c3);
  } else if (variant === 'shadow') {
    const canopyMat = getWindFoliageMat('shadow_canopy', { color: '#3b3768', roughness: 0.85 }, 0.65, -1.2);
    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 1), canopyMat);
    c1.position.set(0, 3.35, 0);
    c1.scale.set(1.22, 0.78, 1.22);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), canopyMat);
    c2.position.set(0.7, 3.8, -0.2);
    group.add(c1, c2);
  } else {
    // Lush sunlit California Oak (3-tone layered puffy canopy)
    const shadeMat = getWindFoliageMat('oak_shade', { color: '#2b8a44', roughness: 0.78 }, 0.8, -1.4);
    const midMat = getWindFoliageMat('oak_mid', { color: '#3eb053', roughness: 0.74 }, 0.95, -1.4);
    const sunMat = getWindFoliageMat('oak_sun', { color: '#65cc5c', roughness: 0.7 }, 1.1, -1.4);

    const puffs: Array<[number, number, number, number, THREE.MeshStandardMaterial]> = [
      [0, 3.45, 0, 1.55, midMat],
      [-0.85, 3.25, 0.5, 1.15, shadeMat],
      [0.9, 3.35, -0.4, 1.12, shadeMat],
      [0.2, 4.35, 0.25, 1.18, sunMat],
      [-0.5, 4.05, -0.55, 1.0, midMat],
    ];
    for (const [px, py, pz, r, mat] of puffs) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
      puff.position.set(px, py, pz);
      puff.castShadow = true;
      puff.receiveShadow = true;
      group.add(puff);
    }
  }

  return group;
}

// Upgraded Modern Campus / Sunlit Architecture (Swooping Canopies, Timber Soffits, Glass Curtain Walls & Planters)
export function buildCompositeBuilding(options: {
  width: number;
  height: number;
  depth: number;
  color: string;
  accentColor: string;
  facadeMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  pitchedRoof?: boolean;
  awning?: boolean;
  swoopCanopy?: boolean;
  nightMaterials: THREE.MeshStandardMaterial[];
}): THREE.Group {
  const group = new THREE.Group();
  const {
    width,
    height,
    depth,
    accentColor,
    facadeMap,
    emissiveMap,
    pitchedRoof,
    awning,
    swoopCanopy,
    nightMaterials,
  } = options;

  // Warm travertine stone terrace plinth
  const plinthMat = new THREE.MeshStandardMaterial({ color: '#e5e0d5', roughness: 0.75 });
  const timberMat = new THREE.MeshStandardMaterial({ color: '#c98a4b', roughness: 0.65, metalness: 0.04 });
  const glassLobbyMat = new THREE.MeshPhysicalMaterial({
    color: '#7dd3fc',
    metalness: 0.15,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.85,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 1.0, 0.55, depth + 1.0), plinthMat);
  plinth.position.y = 0.275;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Main architectural glass-and-plaster body
  const bodyMat = new THREE.MeshStandardMaterial({
    map: facadeMap,
    emissive: new THREE.Color('#fde68a'),
    emissiveMap,
    emissiveIntensity: 0.05,
    roughness: 0.36,
    metalness: 0.18,
  });
  nightMaterials.push(bodyMat);

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), bodyMat);
  body.position.y = 0.55 + height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Warm cedar timber vertical architectural fins on corners
  for (const sx of [-width / 2 - 0.06, width / 2 + 0.06]) {
    for (const sz of [-depth / 2 + 0.4, depth / 2 - 0.4]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, height + 0.2, 0.55), timberMat);
      fin.position.set(sx, 0.55 + height / 2, sz);
      group.add(fin);
    }
  }

  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.38, metalness: 0.18 });
  const canopySilverMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.32, metalness: 0.35 });

  // Roofline: Iconic Pelican-Campus-inspired swooping scalloped canopy, pitched cedar roof, or modern terraced parapet
  if (swoopCanopy) {
    // Sweeping cantilevered campus pavilion roof with timber underside
    const soffit = new THREE.Mesh(new THREE.BoxGeometry(width + 2.4, 0.22, depth + 2.4), timberMat);
    soffit.position.y = 0.55 + height + 0.12;
    soffit.castShadow = true;
    group.add(soffit);

    const waveCurve = new THREE.Mesh(
      new THREE.CylinderGeometry(width * 0.62, width * 0.62, depth + 2.6, 16, 1, false, -Math.PI * 0.32, Math.PI * 0.64),
      canopySilverMat
    );
    waveCurve.rotation.x = Math.PI / 2;
    waveCurve.scale.set(1, 1, 0.28);
    waveCurve.position.y = 0.55 + height + 0.15;
    waveCurve.castShadow = true;
    group.add(waveCurve);

    const accentTrim = new THREE.Mesh(new THREE.BoxGeometry(width + 2.5, 0.26, 0.32), accentMat);
    accentTrim.position.set(0, 0.55 + height + 0.22, depth / 2 + 1.15);
    group.add(accentTrim);
  } else if (pitchedRoof) {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(width, depth) * 0.78, height * 0.52, 4), accentMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.55 + height + height * 0.26;
    roof.castShadow = true;
    group.add(roof);
  } else {
    const soffit = new THREE.Mesh(new THREE.BoxGeometry(width + 1.1, 0.26, depth + 1.1), timberMat);
    soffit.position.y = 0.55 + height + 0.13;
    group.add(soffit);
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(width + 1.2, 0.42, depth + 1.2), canopySilverMat);
    parapet.position.y = 0.55 + height + 0.44;
    group.add(parapet);
    const skylight = new THREE.Mesh(new THREE.BoxGeometry(width * 0.48, 0.72, depth * 0.42), glassLobbyMat);
    skylight.position.set(0, 0.55 + height + 0.95, 0);
    group.add(skylight);
  }

  // Inviting recessed glass storefront & front door
  const storefront = new THREE.Mesh(new THREE.BoxGeometry(width * 0.52, 2.8, 0.24), glassLobbyMat);
  storefront.position.set(0, 1.95, depth / 2 + 0.04);
  group.add(storefront);

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.55, 0.3), timberMat);
  doorFrame.position.set(0, 1.82, depth / 2 + 0.08);
  group.add(doorFrame);

  const doorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.3, 0.34),
    new THREE.MeshStandardMaterial({
      color: '#0f172a',
      emissive: '#fde68a',
      emissiveIntensity: 0.45,
      roughness: 0.2,
    })
  );
  doorGlass.position.set(0, 1.8, depth / 2 + 0.09);
  group.add(doorGlass);

  if (awning) {
    const awn = new THREE.Mesh(new THREE.BoxGeometry(width * 0.7, 0.24, 1.75), accentMat);
    awn.position.set(0, 3.45, depth / 2 + 0.82);
    awn.rotation.x = 0.15;
    awn.castShadow = true;
    group.add(awn);
  }

  // Flanking landscaped planter boxes with stylized emerald shrubs
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#34a853', roughness: 0.78 });
  for (const side of [-1, 1]) {
    const px = side * (width * 0.36);
    const pz = depth / 2 + 0.72;
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.75), plinthMat);
    box.position.set(px, 0.55, pz);
    group.add(box);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 1), shrubMat);
    bush.scale.set(1.3, 0.8, 0.85);
    bush.position.set(px, 0.96, pz);
    group.add(bush);
  }

  return group;
}

// Colorful Sunlit Campus Patio Umbrella & Table Prop (Pelican Campus plaza signature)
export function buildCampusUmbrellaSet(canopyColor: string): THREE.Group {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.7, roughness: 0.28 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#d99b5c', roughness: 0.68 });
  const fabricMat = new THREE.MeshStandardMaterial({ color: canopyColor, roughness: 0.62, side: THREE.DoubleSide });

  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.1, 14), woodMat);
  tableTop.position.y = 0.85;
  tableTop.castShadow = true;
  group.add(tableTop);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.75, 8), poleMat);
  pole.position.y = 1.38;
  group.add(pole);

  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.65, 8), fabricMat);
  canopy.position.y = 2.78;
  canopy.castShadow = true;
  group.add(canopy);

  // Two cute stools
  for (const sx of [-1.25, 1.25]) {
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.48, 10), woodMat);
    seat.position.set(sx, 0.24, 0);
    seat.castShadow = true;
    group.add(seat);
  }

  return group;
}

export function buildParkBench(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#c98a4b', roughness: 0.7 });
  const legMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.4 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.62), woodMat);
  seat.position.y = 0.5;
  seat.castShadow = true;
  group.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, 0.1), woodMat);
  back.position.set(0, 0.82, -0.28);
  back.rotation.x = -0.18;
  back.castShadow = true;
  group.add(back);

  for (const sx of [-0.82, 0.82]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.56), legMat);
    leg.position.set(sx, 0.25, 0);
    group.add(leg);
  }
  return group;
}

export function buildPlacedStructureModel(
  type: 'wooden_house' | 'campfire' | 'storage_chest' | 'fence' | 'garden_lamp'
): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#a86532', roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#c2572b', roughness: 0.62 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 });

  if (type === 'wooden_house') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.4, 4.6), stoneMat);
    base.position.y = 0.2;
    group.add(base);

    const walls = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.0, 4.2), woodMat);
    walls.position.y = 1.9;
    walls.castShadow = true;
    walls.receiveShadow = true;
    group.add(walls);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.1, 2.2, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.45;
    roof.castShadow = true;
    group.add(roof);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.0, 0.16),
      new THREE.MeshStandardMaterial({ color: '#5c2d0e', roughness: 0.72 })
    );
    door.position.set(0, 1.4, 2.12);
    group.add(door);

    const winMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.65,
    });
    for (const sx of [-1.45, 1.45]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.15), winMat);
      win.position.set(sx, 2.1, 2.12);
      group.add(win);
    }
  } else if (type === 'campfire') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), stoneMat);
      rock.position.set(Math.cos(a) * 0.65, 0.15, Math.sin(a) * 0.65);
      group.add(rock);
    }
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 0.95, 7),
      new THREE.MeshStandardMaterial({
        color: '#fb923c',
        emissive: '#f97316',
        emissiveIntensity: 1.4,
        roughness: 0.2,
      })
    );
    flame.position.y = 0.5;
    group.add(flame);
  } else if (type === 'storage_chest') {
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.78), woodMat);
    chest.position.y = 0.4;
    chest.castShadow = true;
    group.add(chest);
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 0.16, 0.82),
      new THREE.MeshStandardMaterial({ color: '#fbbc04', metalness: 0.82, roughness: 0.22 })
    );
    band.position.y = 0.56;
    group.add(band);
  } else if (type === 'fence') {
    for (const sx of [-1.1, 0, 1.1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 0.18), woodMat);
      post.position.set(sx, 0.575, 0);
      post.castShadow = true;
      group.add(post);
    }
    for (const sy of [0.38, 0.82]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 0.1), woodMat);
      rail.position.set(0, sy, 0);
      group.add(rail);
    }
  } else if (type === 'garden_lamp') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.6, 8), woodMat);
    pole.position.y = 1.3;
    group.add(pole);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: '#c084fc',
        emissive: '#a855f7',
        emissiveIntensity: 1.5,
        roughness: 0.15,
      })
    );
    crystal.position.y = 2.75;
    group.add(crystal);
  }

  return group;
}

export function buildTreasureChestModel(opened: boolean): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: '#8a4c21', roughness: 0.58 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fbbc04',
    metalness: 0.85,
    roughness: 0.18,
    emissive: opened ? '#000000' : '#ca8a04',
    emissiveIntensity: opened ? 0 : 0.45,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 0.86), baseMat);
  base.position.y = 0.36;
  base.castShadow = true;
  group.add(base);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.32, 0.88), goldMat);
  lid.position.set(0, opened ? 0.95 : 0.82, opened ? -0.35 : 0);
  lid.rotation.x = opened ? -1.1 : 0;
  group.add(lid);

  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.12), goldMat);
  lock.position.set(0, 0.56, 0.45);
  group.add(lock);

  return group;
}
