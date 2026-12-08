import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Footprints,
  Play,
  RotateCcw,
  RotateCw,
  Smile,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  applyCharacterCustomization,
  applyCharacterPoseAnimation,
  buildCharacterRig,
  CharacterRig,
  disposeCharacterRigTextures,
  FaceExpression,
  updateCharacterFaceAnimation,
} from '../engine/models';
import {
  PlayerCustomization,
  StudioAnimationPreset,
  StudioLightingPreset,
} from '../types/game';

function createPreviewShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(15,23,42,0.72)');
  g.addColorStop(1, 'rgba(15,23,42,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export type PreviewViewPreset =
  | 'front'
  | 'front_body'
  | 'three_quarter'
  | 'profile'
  | 'back'
  | 'full_body';

interface PlayerAvatarPreview3DProps {
  customization: PlayerCustomization;
  compareCustomization?: PlayerCustomization | null;
  isComparingBefore?: boolean;
  height?: number;
  defaultPreset?: PreviewViewPreset;
  focusPreset?: PreviewViewPreset | null;
  allowWalkToggle?: boolean;
  allowFullStudioControls?: boolean;
  className?: string;
}

interface OrbitState {
  yaw: number;
  pitch: number;
  distance: number;
  targetY: number;
}

const VIEW_PRESETS: Record<PreviewViewPreset, { label: string } & OrbitState> = {
  front: { label: 'Face', yaw: 0, pitch: 0.04, distance: 1.05, targetY: 1.66 },
  front_body: { label: 'Front', yaw: 0, pitch: 0.09, distance: 2.85, targetY: 1.05 },
  three_quarter: { label: '3/4', yaw: 0.48, pitch: 0.08, distance: 1.5, targetY: 1.5 },
  profile: { label: 'Side', yaw: 1.48, pitch: 0.04, distance: 1.32, targetY: 1.58 },
  back: { label: 'Back', yaw: Math.PI, pitch: 0.1, distance: 2.95, targetY: 1.05 },
  full_body: { label: 'Full Body', yaw: 0.3, pitch: 0.11, distance: 3.08, targetY: 1.0 },
};

const COMPACT_PRESETS: PreviewViewPreset[] = ['front', 'three_quarter', 'profile', 'full_body'];
const FULL_PRESETS: PreviewViewPreset[] = ['front', 'front_body', 'three_quarter', 'profile', 'back', 'full_body'];

const STUDIO_ANIMATION_OPTIONS: { id: StudioAnimationPreset; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'walk', label: 'Walk' },
  { id: 'run', label: 'Run' },
  { id: 'wave', label: 'Wave' },
  { id: 'laugh', label: 'Laugh' },
  { id: 'talk', label: 'Talk' },
  { id: 'phone', label: 'Phone' },
  { id: 'sit', label: 'Sit' },
  { id: 'photo', label: 'Photo' },
];

const COMPACT_EXPRESSIONS: { id: FaceExpression; label: string }[] = [
  { id: 'neutral', label: 'Calm' },
  { id: 'smile', label: 'Smile' },
  { id: 'talking', label: 'Talk' },
];

const FULL_EXPRESSIONS: { id: FaceExpression; label: string }[] = [
  { id: 'neutral', label: 'Calm' },
  { id: 'smile', label: 'Smile' },
  { id: 'happy', label: 'Happy' },
  { id: 'serious', label: 'Serious' },
  { id: 'surprised', label: 'Surprised' },
  { id: 'thoughtful', label: 'Thoughtful' },
  { id: 'talking', label: 'Talk' },
  { id: 'laughing', label: 'Laugh' },
];

const LIGHTING_PRESETS: Record<
  StudioLightingPreset,
  {
    label: string;
    bg: string;
    hemiSky: string;
    hemiGround: string;
    hemiInt: number;
    keyColor: string;
    keyInt: number;
    fillColor: string;
    fillInt: number;
    rimColor: string;
    rimInt: number;
    exposure: number;
  }
> = {
  editorial: {
    label: 'Editorial',
    bg: '#090f1d',
    hemiSky: '#f8fafc',
    hemiGround: '#1e293b',
    hemiInt: 0.88,
    keyColor: '#fff5e6',
    keyInt: 1.9,
    fillColor: '#dbeafe',
    fillInt: 0.78,
    rimColor: '#fde68a',
    rimInt: 0.9,
    exposure: 1.06,
  },
  runway: {
    label: 'Runway',
    bg: '#101522',
    hemiSky: '#ffffff',
    hemiGround: '#334155',
    hemiInt: 1.05,
    keyColor: '#ffffff',
    keyInt: 2.25,
    fillColor: '#e2e8f0',
    fillInt: 0.95,
    rimColor: '#bae6fd',
    rimInt: 1.15,
    exposure: 1.12,
  },
  golden: {
    label: 'Golden Hour',
    bg: '#161015',
    hemiSky: '#fef3c7',
    hemiGround: '#3b241d',
    hemiInt: 0.82,
    keyColor: '#ffd194',
    keyInt: 2.2,
    fillColor: '#fda4af',
    fillInt: 0.65,
    rimColor: '#fbbf24',
    rimInt: 1.2,
    exposure: 1.08,
  },
  noir: {
    label: 'Noir Studio',
    bg: '#05070d',
    hemiSky: '#cbd5e1',
    hemiGround: '#090d16',
    hemiInt: 0.45,
    keyColor: '#f8fafc',
    keyInt: 2.1,
    fillColor: '#64748b',
    fillInt: 0.32,
    rimColor: '#f59e0b',
    rimInt: 1.45,
    exposure: 1.0,
  },
};

const MIN_PITCH = -0.52;
const MAX_PITCH = 0.68;
const MIN_DISTANCE = 0.72;
const MAX_DISTANCE = 3.85;

/**
 * Interactive 360° orbit & zoom 3D character studio viewport using the exact
 * sculpted in-game player rig with live 9-pose animations, 8 expressions,
 * 4 studio lighting presets, and before/after comparison.
 */
export const PlayerAvatarPreview3D: React.FC<PlayerAvatarPreview3DProps> = ({
  customization,
  compareCustomization = null,
  isComparingBefore = false,
  height = 276,
  defaultPreset = 'three_quarter',
  focusPreset = null,
  allowWalkToggle = false,
  allowFullStudioControls = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CharacterRig | null>(null);
  const lightsRef = useRef<{
    scene: THREE.Scene;
    renderer: THREE.WebGLRenderer;
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    fill: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
  } | null>(null);

  const displayedCustomization =
    isComparingBefore && compareCustomization ? compareCustomization : customization;
  const customRef = useRef<PlayerCustomization>(displayedCustomization);
  customRef.current = displayedCustomization;

  const initialPreset = VIEW_PRESETS[defaultPreset] || VIEW_PRESETS.three_quarter;
  const targetOrbitRef = useRef<OrbitState>({
    yaw: initialPreset.yaw,
    pitch: initialPreset.pitch,
    distance: initialPreset.distance,
    targetY: initialPreset.targetY,
  });

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastPinchDistRef = useRef<number | null>(null);
  const expressionRef = useRef<FaceExpression>('neutral');
  const poseRef = useRef<StudioAnimationPreset>('idle');

  const [activePreset, setActivePreset] = useState<PreviewViewPreset>(defaultPreset);
  const [expression, setExpression] = useState<FaceExpression>('neutral');
  const [activePose, setActivePose] = useState<StudioAnimationPreset>('idle');
  const [lighting, setLighting] = useState<StudioLightingPreset>('editorial');
  const [controlTray, setControlTray] = useState<'pose' | 'expression' | 'lighting'>('pose');

  useEffect(() => {
    expressionRef.current = expression;
  }, [expression]);

  useEffect(() => {
    poseRef.current = activePose;
  }, [activePose]);

  // Smoothly re-frame camera when studio tab requests a focus view (e.g., Face Close-up)
  useEffect(() => {
    if (!focusPreset) return;
    const p = VIEW_PRESETS[focusPreset];
    if (!p) return;
    setActivePreset(focusPreset);
    targetOrbitRef.current = {
      yaw: p.yaw,
      pitch: p.pitch,
      distance: p.distance,
      targetY: p.targetY,
    };
  }, [focusPreset]);

  // Dynamically update studio lighting without recreating WebGL context
  useEffect(() => {
    const refs = lightsRef.current;
    if (!refs) return;
    const preset = LIGHTING_PRESETS[lighting] || LIGHTING_PRESETS.editorial;
    refs.scene.background = new THREE.Color(preset.bg);
    refs.hemi.color.set(preset.hemiSky);
    refs.hemi.groundColor.set(preset.hemiGround);
    refs.hemi.intensity = preset.hemiInt;
    refs.key.color.set(preset.keyColor);
    refs.key.intensity = preset.keyInt;
    refs.fill.color.set(preset.fillColor);
    refs.fill.intensity = preset.fillInt;
    refs.rim.color.set(preset.rimColor);
    refs.rim.intensity = preset.rimInt;
    refs.renderer.toneMappingExposure = preset.exposure;
  }, [lighting]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const getDims = () => ({
      w: Math.max(240, container.clientWidth || 320),
      h: Math.max(200, container.clientHeight || height),
    });
    const initDims = getDims();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(LIGHTING_PRESETS.editorial.bg);

    const camera = new THREE.PerspectiveCamera(31, initDims.w / initDims.h, 0.08, 30);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initDims.w, initDims.h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = LIGHTING_PRESETS.editorial.exposure;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight('#f8fafc', '#1e293b', 0.88);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff5e6', 1.9);
    keyLight.position.set(2.3, 3.2, 3.1);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#dbeafe', 0.78);
    fillLight.position.set(-2.5, 1.9, 2.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#fde68a', 0.9);
    rimLight.position.set(-1.9, 2.5, -2.8);
    scene.add(rimLight);

    lightsRef.current = {
      scene,
      renderer,
      hemi,
      key: keyLight,
      fill: fillLight,
      rim: rimLight,
    };

    // Sleek obsidian studio pedestal with champagne-gold inlay ring
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.86, 0.09, 44),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.34, metalness: 0.3 })
    );
    plinth.position.y = -0.045;
    scene.add(plinth);

    const plinthRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.01, 10, 48),
      new THREE.MeshStandardMaterial({
        color: '#d4af37',
        emissive: '#b45309',
        emissiveIntensity: 0.25,
        roughness: 0.22,
        metalness: 0.88,
      })
    );
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = 0.002;
    scene.add(plinthRing);

    const shadowTex = createPreviewShadowTexture();
    const rig = buildCharacterRig(customRef.current, shadowTex, { isPlayerLikeness: true });
    scene.add(rig.group);
    rigRef.current = rig;

    const currentOrbit: OrbitState = { ...targetOrbitRef.current };
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let animTime = 0;

    const animate = (now: number) => {
      frameId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;
      animTime += dt;

      const hScale = rig.appliedHeightScale || 1;
      const target = targetOrbitRef.current;
      const sitAdjust = poseRef.current === 'sit' ? -0.18 : 0;
      const adjustedTargetY = target.targetY * THREE.MathUtils.lerp(1, hScale, 0.72) + sitAdjust;
      currentOrbit.yaw = THREE.MathUtils.damp(currentOrbit.yaw, target.yaw, 10, dt);
      currentOrbit.pitch = THREE.MathUtils.damp(currentOrbit.pitch, target.pitch, 10, dt);
      currentOrbit.distance = THREE.MathUtils.damp(currentOrbit.distance, target.distance, 10, dt);
      currentOrbit.targetY = THREE.MathUtils.damp(currentOrbit.targetY, adjustedTargetY, 8, dt);

      const cosPitch = Math.cos(currentOrbit.pitch);
      const camX = Math.sin(currentOrbit.yaw) * cosPitch * currentOrbit.distance;
      const camY = currentOrbit.targetY + Math.sin(currentOrbit.pitch) * currentOrbit.distance;
      const camZ = Math.cos(currentOrbit.yaw) * cosPitch * currentOrbit.distance;
      camera.position.set(camX, camY, camZ);
      camera.lookAt(0, currentOrbit.targetY, 0);

      // Live 9-pose body & head animation via shared solver
      const pose = poseRef.current;
      applyCharacterPoseAnimation(rig, pose, customRef.current, animTime, dt, elapsed, {
        turnBank: 0,
        updateHead: true,
      });

      // Automatically pair matching natural expression when previewing expressive poses
      const manualExpr = expressionRef.current;
      const effectiveExpr: FaceExpression =
        manualExpr !== 'neutral'
          ? manualExpr
          : pose === 'laugh'
            ? 'laughing'
            : pose === 'talk'
              ? 'talking'
              : pose === 'phone'
                ? 'thoughtful'
                : pose === 'wave' || pose === 'photo'
                  ? 'happy'
                  : 'neutral';

      const wrappedYaw = Math.atan2(Math.sin(currentOrbit.yaw), Math.cos(currentOrbit.yaw));
      const lookAtCamYaw =
        pose === 'phone'
          ? 0.08
          : Math.abs(wrappedYaw) < 1.2
            ? THREE.MathUtils.clamp(wrappedYaw * 0.25, -0.24, 0.24)
            : 0;
      const lookAtCamPitch =
        pose === 'phone' ? 0.14 : THREE.MathUtils.clamp(-currentOrbit.pitch * 0.2, -0.14, 0.14);

      updateCharacterFaceAnimation(rig, dt, elapsed, {
        expression: effectiveExpr,
        lookYaw: lookAtCamYaw,
        lookPitch: lookAtCamPitch,
      });

      renderer.render(scene, camera);
    };
    frameId = requestAnimationFrame(animate);

    const handleResize = () => {
      const dims = getDims();
      camera.aspect = dims.w / dims.h;
      camera.updateProjectionMatrix();
      renderer.setSize(dims.w, dims.h);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      ro?.disconnect();
      window.removeEventListener('resize', handleResize);
      disposeCharacterRigTextures(rig);
      shadowTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      renderer.dispose();
      rigRef.current = null;
      lightsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height]);

  useEffect(() => {
    if (rigRef.current) {
      applyCharacterCustomization(rigRef.current, displayedCustomization);
    }
  }, [displayedCustomization]);

  const applyZoomDelta = (delta: number) => {
    const nextDist = THREE.MathUtils.clamp(
      targetOrbitRef.current.distance + delta,
      MIN_DISTANCE,
      MAX_DISTANCE
    );
    targetOrbitRef.current.distance = nextDist;
    const fullBodyBlend = THREE.MathUtils.clamp((nextDist - 1.35) / 1.55, 0, 1);
    targetOrbitRef.current.targetY = THREE.MathUtils.lerp(1.66, 1.0, fullBodyBlend);
  };

  const selectPreset = (preset: PreviewViewPreset) => {
    setActivePreset(preset);
    const p = VIEW_PRESETS[preset];
    targetOrbitRef.current = {
      yaw: p.yaw,
      pitch: p.pitch,
      distance: p.distance,
      targetY: p.targetY,
    };
  };

  const presetKeys = allowFullStudioControls ? FULL_PRESETS : COMPACT_PRESETS;

  return (
    <div className={`rounded-2xl overflow-hidden border border-white/12 bg-slate-950 flex flex-col ${className}`}>
      <div className="relative flex-1 min-h-0">
        <div
          ref={mountRef}
          onPointerDown={(e) => {
            activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (activePointersRef.current.size === 2) {
              const pts = Array.from(activePointersRef.current.values());
              lastPinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
            }
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!activePointersRef.current.has(e.pointerId)) return;
            const prev = activePointersRef.current.get(e.pointerId)!;
            activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

            if (activePointersRef.current.size === 2) {
              const pts = Array.from(activePointersRef.current.values());
              const pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
              if (lastPinchDistRef.current !== null) {
                const delta = (lastPinchDistRef.current - pinchDist) * 0.008;
                applyZoomDelta(delta);
              }
              lastPinchDistRef.current = pinchDist;
              return;
            }

            const dx = e.clientX - prev.x;
            const dy = e.clientY - prev.y;
            targetOrbitRef.current.yaw -= dx * 0.011;
            targetOrbitRef.current.pitch = THREE.MathUtils.clamp(
              targetOrbitRef.current.pitch + dy * 0.008,
              MIN_PITCH,
              MAX_PITCH
            );
          }}
          onPointerUp={(e) => {
            activePointersRef.current.delete(e.pointerId);
            if (activePointersRef.current.size < 2) lastPinchDistRef.current = null;
          }}
          onPointerCancel={(e) => {
            activePointersRef.current.delete(e.pointerId);
            if (activePointersRef.current.size < 2) lastPinchDistRef.current = null;
          }}
          onWheel={(e) => {
            e.preventDefault();
            applyZoomDelta(e.deltaY * 0.0014);
          }}
          className="relative w-full h-full cursor-grab active:cursor-grabbing touch-none select-none"
          style={className.includes('h-full') ? undefined : { height }}
        />

        {/* Before / After Comparison Indicator */}
        {compareCustomization && isComparingBefore && (
          <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 text-[11px] font-black tracking-wide shadow-lg pointer-events-none">
            Viewing Original (Before)
          </div>
        )}

        {/* Floating Zoom & Reset Controls */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => applyZoomDelta(-0.26)}
            title="Zoom In"
            aria-label="Zoom In"
            className="w-8 h-8 rounded-lg bg-slate-950/90 border border-white/15 hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => applyZoomDelta(0.26)}
            title="Zoom Out"
            aria-label="Zoom Out"
            className="w-8 h-8 rounded-lg bg-slate-950/90 border border-white/15 hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => selectPreset(activePreset)}
            title="Reset Camera"
            aria-label="Reset Camera"
            className="w-8 h-8 rounded-lg bg-slate-950/90 border border-white/15 hover:bg-slate-800 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-slate-950/85 border border-white/10 text-[10px] text-slate-300 pointer-events-none flex items-center gap-1.5">
          <RotateCw className="w-3 h-3 text-amber-400" />
          360° Drag · Scroll / pinch zoom
        </div>
      </div>

      {/* Studio Camera, Animation, Expression & Lighting Dock */}
      <div className="px-3 py-2.5 bg-[#080d18] border-t border-white/10 space-y-2 shrink-0">
        {/* Row 1: Camera Angles + Tray Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap gap-1">
            {presetKeys.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => selectPreset(key)}
                className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-colors cursor-pointer ${
                  activePreset === key
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/[0.06] text-slate-300 hover:bg-white/14'
                }`}
              >
                {VIEW_PRESETS[key].label}
              </button>
            ))}
          </div>

          {allowFullStudioControls ? (
            <div className="flex items-center gap-1 bg-white/[0.04] p-0.5 rounded-lg border border-white/10">
              <button
                type="button"
                onClick={() => setControlTray('pose')}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                  controlTray === 'pose' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Play className="w-2.5 h-2.5" />
                Pose
              </button>
              <button
                type="button"
                onClick={() => setControlTray('expression')}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                  controlTray === 'expression' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Smile className="w-2.5 h-2.5" />
                Mood
              </button>
              <button
                type="button"
                onClick={() => setControlTray('lighting')}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                  controlTray === 'lighting' ? 'bg-purple-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sun className="w-2.5 h-2.5" />
                Light
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              {allowWalkToggle && (
                <button
                  type="button"
                  onClick={() => setActivePose((p) => (p === 'walk' ? 'idle' : 'walk'))}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold flex items-center gap-1 cursor-pointer ${
                    activePose === 'walk'
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-white/[0.07] text-slate-300 hover:bg-white/15'
                  }`}
                >
                  <Footprints className="w-3 h-3" />
                  {activePose === 'walk' ? 'Walking' : 'Idle'}
                </button>
              )}
              {COMPACT_EXPRESSIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setExpression(opt.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
                    expression === opt.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/[0.06] text-slate-300 hover:bg-white/14'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Row 2 (Full Studio Mode): Active Pose / Expression / Lighting Strip */}
        {allowFullStudioControls && (
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {controlTray === 'pose' &&
              STUDIO_ANIMATION_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setActivePose(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    activePose === opt.id
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-white/[0.05] text-slate-300 hover:bg-white/12'
                  }`}
                >
                  {opt.label}
                </button>
              ))}

            {controlTray === 'expression' &&
              FULL_EXPRESSIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setExpression(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    expression === opt.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/[0.05] text-slate-300 hover:bg-white/12'
                  }`}
                >
                  {opt.label}
                </button>
              ))}

            {controlTray === 'lighting' &&
              (Object.keys(LIGHTING_PRESETS) as StudioLightingPreset[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLighting(id)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    lighting === id
                      ? 'bg-purple-400 text-slate-950'
                      : 'bg-white/[0.05] text-slate-300 hover:bg-white/12'
                  }`}
                >
                  {LIGHTING_PRESETS[id].label}
                </button>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};
