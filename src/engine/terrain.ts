import * as THREE from 'three';
import { RegionId } from '../types/game';

export const WORLD_PLAY_LIMIT = 192;
export const WATER_LEVEL = -0.35;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function getRegionAt(x: number, z: number): RegionId {
  if (z > 74 && x > -95 && x < 95) return 'coastal_town';
  if (x >= 72 && z <= -74) return 'shadow_forest';
  if (x >= 72) return 'enchanted_forest';
  if (z <= -74 && x < 72) return 'mountain_region';
  if (x <= -70) return 'green_valley';
  return 'gleeful_city';
}

export function isOnMainRoad(x: number, z: number): boolean {
  if (Math.abs(x) <= 64 && Math.abs(z) <= 64) {
    if (Math.abs(x) < 5.5 || Math.abs(z) < 5.5) return true;
    if (Math.abs(Math.abs(x) - 48) < 4.5 && Math.abs(z) <= 52) return true;
    if (Math.abs(Math.abs(z) - 48) < 4.5 && Math.abs(x) <= 52) return true;
  }
  if (x <= 0 && x >= -135 && Math.abs(z) < 4.2) return true;
  if (z >= 0 && z <= 116 && Math.abs(x) < 4.5) return true;
  if (x >= 0 && x <= 140 && Math.abs(z) < 4.0) return true;
  if (z <= 0 && z >= -130 && Math.abs(x + 12) < 4.2 && z < -48) return true;
  if (x >= 46 && x <= 136 && z <= -46 && z >= -134 && Math.abs(x + z) < 7) return true;
  return false;
}

export function isOnPier(x: number, z: number): boolean {
  return Math.abs(x) <= 5.5 && z >= 116 && z <= 156;
}

export function groundHeightAt(x: number, z: number): number {
  if (isOnPier(x, z)) {
    return 0.65;
  }

  const distFromCity = Math.max(Math.abs(x) - 62, Math.abs(z) - 62, 0);
  const cityBlend = smoothstep(0, 24, distFromCity);

  const coastSlope = smoothstep(95, 148, z) * smoothstep(130, 80, Math.abs(x));
  const beachDrop = -coastSlope * 2.8;

  let mountain = 0;
  if (z < -68 && x < 78) {
    const northFactor = smoothstep(-68, -140, z) * smoothstep(78, 20, x) * smoothstep(-165, -90, x);
    const ridges =
      Math.sin(x * 0.045) * Math.cos(z * 0.04) * 3.8 +
      Math.sin(x * 0.09 + 1.2) * Math.sin(z * 0.08) * 1.6;
    mountain = northFactor * (9.5 + Math.max(0, ridges));
    const dCabin = Math.hypot(x + 58, z + 124);
    if (dCabin < 20) {
      const flatBlend = smoothstep(20, 8, dCabin);
      mountain = THREE.MathUtils.lerp(mountain, 4.8, flatBlend);
    }
    const dRoad = Math.abs(x + 12);
    if (dRoad < 12 && z > -136) {
      const roadFlat = smoothstep(12, 4, dRoad);
      mountain = THREE.MathUtils.lerp(mountain, Math.min(mountain, 3.8), roadFlat);
    }
  }

  const gentleHills =
    cityBlend *
    (Math.sin(x * 0.032) * Math.cos(z * 0.032) * 1.45 +
      Math.sin(x * 0.075 + z * 0.06) * 0.45);

  const dFarm = Math.hypot(x + 120, z - 18);
  const farmFlat = smoothstep(26, 12, dFarm);

  const dBoss = Math.hypot(x - 132, z + 134);
  const bossFlat = smoothstep(32, 16, dBoss);

  const dCreative = Math.hypot(x - 74, z - 64);
  const creativeFlat = smoothstep(32, 20, dCreative);

  let h =
    (gentleHills + mountain) * (1 - farmFlat * 0.85) * (1 - bossFlat * 0.75) * (1 - creativeFlat) +
    beachDrop * (1 - creativeFlat);

  if (Math.abs(x) <= 66 && Math.abs(z) <= 66) {
    h = 0;
  } else if (dCreative < 24) {
    h = 0;
  } else if (isOnMainRoad(x, z) && z < 118 && z > -74) {
    h *= 0.25;
  }

  return h;
}

export function isInWater(x: number, z: number): boolean {
  if (isOnPier(x, z)) return false;
  return groundHeightAt(x, z) < WATER_LEVEL - 0.1;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(10, 18, 30, 0.48)');
  grad.addColorStop(0.38, 'rgba(12, 22, 36, 0.28)');
  grad.addColorStop(0.72, 'rgba(15, 28, 42, 0.10)');
  grad.addColorStop(1, 'rgba(15, 28, 42, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createTerrainDetailTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(4109);

  // Clean sunlit neutral base (multiplied by rich biome vertex colors)
  ctx.fillStyle = '#f3f6ef';
  ctx.fillRect(0, 0, size, size);

  // Soft painterly organic terrain dappling
  for (let i = 0; i < 1200; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const r = 6 + rand() * 22;
    const bright = rand() > 0.48;
    ctx.fillStyle = bright ? 'rgba(255, 255, 246, 0.11)' : 'rgba(164, 188, 152, 0.12)';
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * 0.55, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine mineral grain & sunlit grass blade micro-strokes
  for (let i = 0; i < 720; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 5 + rand() * 8;
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(255, 255, 255, 0.14)' : 'rgba(128, 154, 118, 0.12)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 4, y - len);
    ctx.stroke();
  }

  // Subtle pebble flecks for tactile closeup fidelity
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(130,142,126,0.12)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(46, 46);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createPlazaTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(8821);

  // Warm honed travertine / limestone campus plaza tiles
  ctx.fillStyle = '#e7e1d4';
  ctx.fillRect(0, 0, size, size);

  const step = 64;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const shade = ((row * 7 + col * 11) % 5) * 3 - 6;
      const x = col * step;
      const y = row * step;
      ctx.fillStyle = `rgb(${233 + shade}, ${227 + shade}, ${214 + shade})`;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);

      // Subtle limestone top-left bevel highlight & bottom-right bevel shadow
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(x + 2, y + 2, step - 4, 2);
      ctx.fillRect(x + 2, y + 2, 2, step - 4);
      ctx.fillStyle = 'rgba(130, 120, 105, 0.16)';
      ctx.fillRect(x + 2, y + step - 4, step - 4, 2);
      ctx.fillRect(x + step - 4, y + 2, 2, step - 4);

      // Delicate mineral veining inside each stone slab
      ctx.strokeStyle = 'rgba(176, 166, 148, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 6 + rand() * 14, y + 10 + rand() * 36);
      ctx.quadraticCurveTo(
        x + step * 0.5,
        y + 12 + rand() * 36,
        x + step - 8 - rand() * 10,
        y + 10 + rand() * 36
      );
      ctx.stroke();
    }
  }

  // Crisp subtle mortar joints
  ctx.strokeStyle = 'rgba(138, 129, 114, 0.38)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(2026);

  // Clean modern architectural asphalt base
  ctx.fillStyle = '#414b59';
  ctx.fillRect(0, 0, size, size);

  // Subtle realistic wheel-path wear bands in both lanes
  const laneGradL = ctx.createLinearGradient(115, 0, 215, 0);
  laneGradL.addColorStop(0, 'rgba(30, 38, 48, 0)');
  laneGradL.addColorStop(0.5, 'rgba(26, 33, 44, 0.22)');
  laneGradL.addColorStop(1, 'rgba(30, 38, 48, 0)');
  ctx.fillStyle = laneGradL;
  ctx.fillRect(115, 0, 100, size);

  const laneGradR = ctx.createLinearGradient(297, 0, 397, 0);
  laneGradR.addColorStop(0, 'rgba(30, 38, 48, 0)');
  laneGradR.addColorStop(0.5, 'rgba(26, 33, 44, 0.22)');
  laneGradR.addColorStop(1, 'rgba(30, 38, 48, 0)');
  ctx.fillStyle = laneGradR;
  ctx.fillRect(297, 0, 100, size);

  // Fine mineral asphalt aggregate grain
  for (let i = 0; i < 4200; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const shade = 56 + Math.floor(rand() * 28);
    ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade + 13})`;
    ctx.fillRect(px, py, 2, 2);
  }

  // Travertine concrete sidewalk curb edges with subtle inner gutter shadow
  ctx.fillStyle = '#d9d5ca';
  ctx.fillRect(0, 0, 24, size);
  ctx.fillRect(size - 24, 0, 24, size);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.fillRect(24, 0, 5, size);
  ctx.fillRect(size - 29, 0, 5, size);
  // Curb stone expansion joints
  ctx.fillStyle = 'rgba(120, 114, 102, 0.35)';
  for (let y = 0; y < size; y += 64) {
    ctx.fillRect(0, y, 24, 2);
    ctx.fillRect(size - 24, y, 24, 2);
  }

  // Dedicated emerald campus bike-lane shoulders
  ctx.fillStyle = 'rgba(46, 160, 88, 0.52)';
  ctx.fillRect(30, 0, 34, size);
  ctx.fillRect(size - 64, 0, 34, size);

  // Crisp reflective white lane edge markings
  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  ctx.fillRect(68, 0, 7, size);
  ctx.fillRect(size - 75, 0, 7, size);

  // Center warm-amber dashed divider
  ctx.fillStyle = '#fbbc04';
  for (let y = 24; y < size; y += 128) {
    ctx.fillRect(250, y, 12, 66);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createCrosswalkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = 'rgba(248, 250, 252, 0.86)';
  for (let x = 18; x < 238; x += 32) {
    ctx.fillRect(x, 12, 18, 104);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createBuildingFacadeTexture(
  baseHex: string,
  windowHex: string,
  maxAnisotropy: number
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 512;
  const albedo = document.createElement('canvas');
  albedo.width = w;
  albedo.height = h;
  const actx = albedo.getContext('2d')!;

  const emis = document.createElement('canvas');
  emis.width = w;
  emis.height = h;
  const ectx = emis.getContext('2d')!;

  const rand = seededRand(baseHex.length * 911 + windowHex.charCodeAt(1) * 37);

  // Clean sunlit architectural concrete / stucco base
  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, w, h);

  // Fine architectural plaster texture
  for (let i = 0; i < 1600; i++) {
    const px = rand() * w;
    const py = rand() * h;
    actx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.045)';
    actx.fillRect(px, py, 3, 3);
  }

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // Sleek horizontal floor spandrels & stone shadow lines
  for (let y = 0; y < h; y += 84) {
    actx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    actx.fillRect(0, y, w, 9);
    actx.fillStyle = 'rgba(30, 41, 59, 0.16)';
    actx.fillRect(0, y + 9, w, 6);
  }

  // Modern panoramic curtain-wall glass bays with realistic mullions & warm interior depth
  const warmRoomColors = ['#fde68a', '#fed7aa', '#fef3c7', '#ffedd5'];
  for (let row = 0; row < 6; row++) {
    const wy = 18 + row * 84;
    for (let col = 0; col < 5; col++) {
      const wx = 16 + col * 100;

      // Exterior window reveal shadow
      actx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      actx.fillRect(wx - 5, wy - 5, 90, 62);

      // Brushed aluminum mullion frame
      actx.fillStyle = '#cbd5e1';
      actx.fillRect(wx - 3, wy - 3, 86, 58);

      // Sky-reflecting glass gradient
      const grad = actx.createLinearGradient(wx, wy, wx + 80, wy + 52);
      grad.addColorStop(0, '#cfeefd');
      grad.addColorStop(0.42, windowHex);
      grad.addColorStop(1, '#162d4c');
      actx.fillStyle = grad;
      actx.fillRect(wx, wy, 80, 52);

      // Subtle interior horizontal shelf/blind silhouette for depth
      actx.fillStyle = 'rgba(205, 148, 92, 0.2)';
      actx.fillRect(wx, wy, 80, 12);
      actx.fillStyle = 'rgba(15, 23, 42, 0.18)';
      actx.fillRect(wx, wy + 34, 80, 18);

      // Center vertical mullion bar
      actx.fillStyle = 'rgba(226, 232, 240, 0.55)';
      actx.fillRect(wx + 39, wy, 2, 52);

      // Crisp diagonal sky reflection sheen
      actx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      actx.beginPath();
      actx.moveTo(wx + 8, wy);
      actx.lineTo(wx + 32, wy);
      actx.lineTo(wx + 12, wy + 52);
      actx.lineTo(wx, wy + 52);
      actx.closePath();
      actx.fill();

      // Varied warm cozy interior lighting for dusk/night
      const litHash = (row * 7 + col * 5) % 5;
      if (litHash !== 0) {
        const roomCol = warmRoomColors[(row + col) % warmRoomColors.length];
        const eGrad = ectx.createLinearGradient(wx, wy, wx, wy + 52);
        eGrad.addColorStop(0, roomCol);
        eGrad.addColorStop(1, '#f59e0b');
        ectx.fillStyle = eGrad;
        ectx.fillRect(wx + 2, wy + 2, 76, 48);
        // Darken center mullion on emissive map too
        ectx.fillStyle = '#000000';
        ectx.fillRect(wx + 39, wy, 2, 52);
      }
    }
  }

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = Math.min(8, maxAnisotropy);

  const emissiveMap = new THREE.CanvasTexture(emis);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;

  return { map, emissiveMap };
}

// ==================== SHARED GPU FOLIAGE WIND-SWAY SHADER ====================

export interface FoliageWindUniforms {
  uWindTime: { value: number };
  uWindStrength: { value: number };
}

export const GLOBAL_FOLIAGE_WIND_UNIFORMS: FoliageWindUniforms = {
  uWindTime: { value: 0 },
  uWindStrength: { value: 0.14 },
};

export function attachFoliageWindShader(
  material: THREE.MeshStandardMaterial,
  swayScale = 1.0,
  heightPivot = 0.0
): THREE.MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = GLOBAL_FOLIAGE_WIND_UNIFORMS.uWindTime;
    shader.uniforms.uWindStrength = GLOBAL_FOLIAGE_WIND_UNIFORMS.uWindStrength;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWindTime;
        uniform float uWindStrength;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float gwH = max(0.0, position.y - (${heightPivot.toFixed(2)}));
        vec4 gwWorld = modelMatrix * vec4(position, 1.0);
        #ifdef USE_INSTANCING
          gwWorld = modelMatrix * instanceMatrix * vec4(position, 1.0);
        #endif
        float gwPhase = uWindTime * 1.9 + gwWorld.x * 0.24 + gwWorld.z * 0.19;
        float gwAmp = uWindStrength * (${swayScale.toFixed(3)}) * min(1.8, gwH * 0.65);
        transformed.x += sin(gwPhase) * gwAmp;
        transformed.z += cos(gwPhase * 0.83) * gwAmp * 0.65;`
      );
  };
  material.customProgramCacheKey = () => `gleeful_wind_${swayScale.toFixed(2)}_${heightPivot.toFixed(1)}`;
  return material;
}

// ==================== ANIMATED REFLECTIVE COASTAL WATER MATERIAL ====================

export interface AnimatedWaterUniforms {
  uTime: { value: number };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uSkyColor: { value: THREE.Color };
  uWaveAmp: { value: number };
}

export function createAnimatedWaterMaterial(): {
  material: THREE.MeshPhysicalMaterial;
  uniforms: AnimatedWaterUniforms;
} {
  const uniforms: AnimatedWaterUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.45, 0.75, 0.48).normalize() },
    uSunColor: { value: new THREE.Color('#fff5dc') },
    uSkyColor: { value: new THREE.Color('#8ad3fb') },
    uWaveAmp: { value: 0.16 },
  };

  const material = new THREE.MeshPhysicalMaterial({
    color: '#0c8ec7',
    roughness: 0.12,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.9,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uSunDir = uniforms.uSunDir;
    shader.uniforms.uSunColor = uniforms.uSunColor;
    shader.uniforms.uSkyColor = uniforms.uSkyColor;
    shader.uniforms.uWaveAmp = uniforms.uWaveAmp;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWaveAmp;
        varying vec3 vWaterWorldPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wPos0 = modelMatrix * vec4(transformed, 1.0);
        float w1 = sin(wPos0.x * 0.14 + uTime * 1.45 + wPos0.z * 0.08);
        float w2 = cos(wPos0.z * 0.22 - uTime * 1.85 + wPos0.x * 0.06);
        float w3 = sin((wPos0.x - wPos0.z) * 0.34 + uTime * 2.4) * 0.35;
        transformed.y += (w1 * 0.55 + w2 * 0.45 + w3) * uWaveAmp;
        vWaterWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyColor;
        varying vec3 vWaterWorldPos;`
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 wViewDir = normalize(cameraPosition - vWaterWorldPos);
        float r1 = sin(vWaterWorldPos.x * 0.85 + uTime * 2.1 + sin(vWaterWorldPos.z * 0.55));
        float r2 = cos(vWaterWorldPos.z * 1.1 - uTime * 2.4 + cos(vWaterWorldPos.x * 0.45));
        vec3 rippleN = normalize(vec3(r1 * 0.09, 1.0, r2 * 0.09));
        float fresnel = pow(1.0 - max(dot(wViewDir, rippleN), 0.0), 3.4);
        vec3 halfVec = normalize(uSunDir + wViewDir);
        float sunSpec = pow(max(dot(rippleN, halfVec), 0.0), 96.0) * 1.15;
        float shoreBlend = 1.0 - smoothstep(106.0, 146.0, vWaterWorldPos.z);
        float shoreWave = smoothstep(0.68, 0.96, sin(vWaterWorldPos.z * 0.65 - uTime * 2.2 + r1 * 0.8)) * shoreBlend;
        vec3 shallowTint = vec3(0.14, 0.72, 0.84);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, shallowTint, shoreBlend * 0.32);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uSkyColor, fresnel * 0.48);
        gl_FragColor.rgb += uSunColor * sunSpec;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.95, 0.99, 1.0), shoreWave * 0.45);
        #include <dithering_fragment>`
      );
  };
  material.customProgramCacheKey = () => 'gleeful_animated_water_v2';

  return { material, uniforms };
}

export function buildTerrainMesh(maxAnisotropy = 4): THREE.Mesh {
  const size = 560;
  const segs = 148;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = groundHeightAt(x, z);
    pos.setY(i, y);

    const region = getRegionAt(x, z);
    const patch = Math.sin(x * 0.08) * Math.cos(z * 0.08) * 0.045 + Math.sin(x * 0.19 + z * 0.15) * 0.02;

    if (y < WATER_LEVEL + 0.22 && z > 88) {
      // Sunlit golden wet beach sand
      c.setRGB(0.93 + patch * 0.5, 0.85 + patch * 0.5, 0.63);
    } else if (region === 'coastal_town' && z > 94) {
      // Warm cream-gold California beach sand
      c.setRGB(0.96 + patch * 0.4, 0.89 + patch * 0.4, 0.69);
    } else if (region === 'gleeful_city') {
      // Manicured sunlit California campus emerald/lime lawn
      c.setRGB(0.43 + patch, 0.76 + patch, 0.36 + patch * 0.5);
    } else if (region === 'green_valley') {
      // Lush golden-sun meadow grass
      c.setRGB(0.39 + patch, 0.74 + patch, 0.31 + patch * 0.4);
    } else if (region === 'enchanted_forest') {
      // Vibrant mint-teal enchanted glade moss
      c.setRGB(0.28 + patch, 0.68 + patch, 0.58 + patch * 0.6);
    } else if (region === 'shadow_forest') {
      // Stylized twilight indigo-moss floor (clean, readable, never muddy black)
      c.setRGB(0.26 + patch * 0.5, 0.3 + patch * 0.5, 0.44);
    } else if (region === 'mountain_region') {
      if (y > 6.5) {
        c.setRGB(0.95 + patch * 0.3, 0.97, 1.0);
      } else if (y > 3.2) {
        c.setRGB(0.6 + patch, 0.64 + patch, 0.68);
      } else {
        c.setRGB(0.4 + patch, 0.67 + patch, 0.42);
      }
    } else {
      c.setRGB(0.42 + patch, 0.75 + patch, 0.35);
    }

    colors[i * 3] = Math.min(1, Math.max(0, c.r));
    colors[i * 3 + 1] = Math.min(1, Math.max(0, c.g));
    colors[i * 3 + 2] = Math.min(1, Math.max(0, c.b));
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const detailMap = createTerrainDetailTexture(maxAnisotropy);
  const mat = new THREE.MeshStandardMaterial({
    map: detailMap,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}
