import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Car,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  Disc3,
  Heart,
  Lightbulb,
  Lock,
  Menu,
  Moon,
  Pause,
  Power,
  SkipForward,
  Smile,
  Snowflake,
  Sparkles,
  Sun,
  Unlock,
  Users,
  Volume2,
  Waves,
  Wrench,
  Zap,
} from 'lucide-react';
import { AudioSettings, HudSnapshot, PlayerCustomization } from '../types/game';
import { PlayerAvatarPortrait } from './PlayerAvatarPortrait';

interface GameHUDProps {
  hud: HudSnapshot;
  customization: PlayerCustomization;
  settings: AudioSettings;
  onOpenMenu: () => void;
  onOpenPause: () => void;
  onOpenPhotoMode: () => void;
  onExitHomeInterior: () => void;
  onStandUp: () => void;
  onStopWalkingWithNpc: () => void;
  onInteract: () => void;
  onDash: () => void;
  onJump: () => void;
  onVehicleToggle: () => void;
  onPassengerToggle: () => void;
  onHorn: () => void;
  onHeadlights: () => void;
  onToggleEngine: () => void;
  onToggleLock: () => void;
  onRepairVehicle: () => void;
  onCycleCamera: () => void;
  onNextDrivingTrack: () => void;
  onCancelActivity: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchDrive: (steer: number, throttle: number, handbrake: boolean) => void;
  onTriggerEmote?: (emote: 'wave' | 'laugh' | 'talk' | 'phone' | 'sit' | 'photo') => void;
}

function formatClock(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${ampm}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  customization,
  settings,
  onOpenMenu,
  onOpenPause,
  onOpenPhotoMode,
  onExitHomeInterior,
  onStandUp,
  onStopWalkingWithNpc,
  onInteract,
  onDash,
  onJump,
  onVehicleToggle,
  onPassengerToggle,
  onHorn,
  onHeadlights,
  onToggleEngine,
  onToggleLock,
  onRepairVehicle,
  onCycleCamera,
  onNextDrivingTrack,
  onCancelActivity,
  onTouchMove,
  onTouchDrive,
  onTriggerEmote,
}) => {
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [emotesOpen, setEmotesOpen] = useState(false);
  const [joyOffset, setJoyOffset] = useState({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const driveStateRef = useRef({ steer: 0, throttle: 0, handbrake: false });

  useEffect(() => {
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setIsTouchDevice(hasTouch);
  }, []);

  const showTouch = settings.showTouchControls === 'on' || (settings.showTouchControls === 'auto' && isTouchDevice);

  const pushDrive = (partial: Partial<{ steer: number; throttle: number; handbrake: boolean }>) => {
    driveStateRef.current = { ...driveStateRef.current, ...partial };
    onTouchDrive(driveStateRef.current.steer, driveStateRef.current.throttle, driveStateRef.current.handbrake);
  };

  // Crisp radar minimap
  useEffect(() => {
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = 128;
    const cx = size / 2;
    const cy = size / 2;
    const scale = 0.72;

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - hud.x * scale, 0);
    ctx.lineTo(cx - hud.x * scale, size);
    ctx.moveTo(0, cy - hud.z * scale);
    ctx.lineTo(size, cy - hud.z * scale);
    ctx.stroke();

    for (const e of hud.minimapEntities) {
      const mx = cx + (e.x - hud.x) * scale;
      const my = cy + (e.z - hud.z) * scale;
      if (mx < 3 || mx > size - 3 || my < 3 || my > size - 3) continue;

      if (e.kind === 'creative') {
        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.moveTo(mx, my - 5);
        ctx.lineTo(mx + 5, my);
        ctx.lineTo(mx, my + 5);
        ctx.lineTo(mx - 5, my);
        ctx.closePath();
        ctx.fill();
        continue;
      }

      ctx.fillStyle =
        e.kind === 'activity'
          ? '#22d3ee'
          : e.kind === 'adventure' || e.kind === 'landmark'
            ? '#facc15'
            : e.kind === 'vehicle'
              ? '#38bdf8'
              : e.kind === 'venue'
                ? '#4ade80'
                : e.kind === 'property'
                  ? '#f59e0b'
                  : e.kind === 'enemy'
                    ? '#f43f5e'
                    : '#e2e8f0';
      const r = e.kind === 'adventure' || e.kind === 'activity' ? 4 : e.kind === 'landmark' ? 3 : 2.5;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player heading arrow
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-hud.rotY + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.2, 4.5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-4.2, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [hud]);

  const WeatherIcon =
    hud.weather === 'rain'
      ? CloudRain
      : hud.weather === 'storm'
        ? CloudLightning
        : hud.weather === 'snow'
          ? Snowflake
          : hud.weather === 'fog'
            ? CloudFog
            : hud.weather === 'cloudy'
              ? Cloud
              : hud.timeOfDay < 6 || hud.timeOfDay > 19.5
                ? Moon
                : Sun;

  const fullHearts = Math.floor(hud.hearts / 2);
  const halfHeart = hud.hearts % 2 === 1;

  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, id: e.pointerId };
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyOriginRef.current || joyOriginRef.current.id !== e.pointerId) return;
    const dx = e.clientX - joyOriginRef.current.x;
    const dy = e.clientY - joyOriginRef.current.y;
    const maxR = 42;
    const dist = Math.hypot(dx, dy);
    const clampedX = dist > maxR ? (dx / dist) * maxR : dx;
    const clampedY = dist > maxR ? (dy / dist) * maxR : dy;
    setJoyOffset({ x: clampedX, y: clampedY });
    onTouchMove(clampedX / maxR, clampedY / maxR);
  };

  const handleJoyEnd = () => {
    joyOriginRef.current = null;
    setJoyOffset({ x: 0, y: 0 });
    onTouchMove(0, 0);
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Subtle Cockpit Windshield Framing when in First-Person Cockpit Camera */}
      {hud.inVehicle && hud.cameraView === 'cockpit' && (
        <div className="fixed inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent pointer-events-none border-t border-white/10" />
      )}

      {/* TOP LEFT: Player Portrait, Five-Heart Health & Region (ZERO levels, ZERO XP, ZERO currency!) */}
      <div className="absolute top-4 left-4 flex flex-col gap-2">
        <div className="pointer-events-auto bg-slate-950/88 border border-white/12 rounded-xl px-2.5 sm:px-3.5 py-2 text-white shadow-lg flex items-center gap-3">
          {/* Compact Player Avatar Portrait */}
          <PlayerAvatarPortrait customization={customization} size={34} className="rounded-full" />

          {/* 5 Hearts */}
          <div className="flex items-center gap-1" aria-label={`Health ${hud.hearts / 2} of 5 hearts`}>
            {Array.from({ length: 5 }).map((_, i) => {
              const filled = i < fullHearts;
              const half = !filled && i === fullHearts && halfHeart;
              return (
                <Heart
                  key={i}
                  className={`w-4 h-4 ${
                    filled
                      ? 'text-rose-500 fill-rose-500'
                      : half
                        ? 'text-rose-400 fill-rose-400/50'
                        : 'text-slate-600'
                  }`}
                />
              );
            })}
          </div>

          <div className="h-4 w-px bg-white/12" />

          {/* Current Location */}
          <div className="flex items-center gap-2 text-xs">
            {hud.inCreativeWorld && <Sparkles className="w-3.5 h-3.5 text-purple-300" />}
            <span className={`font-semibold ${hud.inCreativeWorld ? 'text-purple-200' : 'text-white'}`}>
              {hud.regionName}
            </span>
          </div>

          <div className="h-4 w-px bg-white/12 hidden sm:block" />

          {/* Time & Weather */}
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-300">
            <WeatherIcon className="w-3.5 h-3.5 text-amber-300" />
            <span className="font-mono-num">{formatClock(hud.timeOfDay)}</span>
          </div>
        </div>

        {/* Contextual Living World Quick Controls (Inside Home / Seated / Walking With Friend) */}
        {(hud.insideHomeName || hud.isSitting || hud.walkingWithNpcName) && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {hud.insideHomeName && (
              <button
                onClick={onExitHomeInterior}
                className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold shadow-lg cursor-pointer"
              >
                Step Outside {hud.insideHomeName}
              </button>
            )}
            {hud.isSitting && (
              <button
                onClick={onStandUp}
                className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold shadow-lg cursor-pointer"
              >
                Stand Up
              </button>
            )}
            {hud.walkingWithNpcName && (
              <button
                onClick={onStopWalkingWithNpc}
                className="px-3 py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-emerald-400/40 text-emerald-200 text-xs font-semibold shadow-lg cursor-pointer"
              >
                Walking with {hud.walkingWithNpcName} · End Walk
              </button>
            )}
          </div>
        )}

        {/* Optional Tracked Adventure Card */}
        {hud.trackedAdventure && !hud.activeActivity && (
          <div className="bg-slate-950/84 border border-purple-400/25 rounded-xl px-3.5 py-2 text-white max-w-[270px]">
            <div className="text-[10px] uppercase tracking-[0.18em] text-purple-300 font-semibold">
              Optional Waypoint
            </div>
            <div className="text-xs font-semibold mt-0.5">{hud.trackedAdventure.title}</div>
            <div className="text-[11px] text-slate-300 mt-0.5 flex items-center justify-between gap-2">
              <span>{hud.trackedAdventure.objectiveText}</span>
              <span className="font-mono-num text-purple-200">
                {hud.trackedAdventure.progress}/{hud.trackedAdventure.targetCount}
              </span>
            </div>
          </div>
        )}

        {/* Active Optional Activity Timer Card */}
        {hud.activeActivity && (
          <div className="pointer-events-auto bg-slate-950/90 border border-cyan-400/40 rounded-xl px-3.5 py-2.5 text-white max-w-[285px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-[0.18em] text-cyan-300 font-semibold">
                {hud.activeActivity.title}
              </span>
              <span className="text-xs font-mono-num font-bold text-amber-300">
                {Math.ceil(hud.activeActivity.timeLeft)}s
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-200">{hud.activeActivity.targetLabel}</span>
              <button
                onClick={onCancelActivity}
                className="text-[10px] text-slate-400 hover:text-white underline cursor-pointer"
              >
                End
              </button>
            </div>
          </div>
        )}
      </div>

      {/* TOP CENTER: Giant Slime Boss Health Bar (only when in Shadow Forest Ruins) */}
      {hud.bossState && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-[280px] sm:w-[340px] bg-slate-950/90 border border-purple-400/40 rounded-xl px-4 py-2.5 text-white shadow-xl">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-purple-300">{hud.bossState.name}</span>
            <span className="font-mono-num">
              {hud.bossState.hp}/{hud.bossState.maxHp}
            </span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-purple-500 transition-all"
              style={{ width: `${(hud.bossState.hp / hud.bossState.maxHp) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* TOP RIGHT: Minimap & Menu Button */}
      <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenPhotoMode}
            title="Photo Mode (P)"
            aria-label="Open Photo Mode"
            className="pointer-events-auto bg-slate-950/88 hover:bg-slate-900 border border-white/15 rounded-xl p-2 text-white shadow-lg cursor-pointer"
          >
            <Camera className="w-4 h-4 text-amber-300" />
          </button>
          <button
            onClick={onOpenPause}
            title="Pause Game (Esc)"
            aria-label="Pause Game"
            className="pointer-events-auto bg-slate-950/88 hover:bg-slate-900 border border-white/15 rounded-xl p-2 text-white shadow-lg cursor-pointer"
          >
            <Pause className="w-4 h-4 text-purple-300" />
          </button>
          <button
            onClick={onOpenMenu}
            className="pointer-events-auto bg-slate-950/88 hover:bg-slate-900 border border-white/15 rounded-xl px-3.5 py-2 text-white text-xs font-semibold flex items-center gap-2 shadow-lg cursor-pointer"
          >
            <Menu className="w-4 h-4 text-sky-400" />
            <span className="hidden sm:inline">World Menu</span>
            <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">Tab</span>
          </button>
        </div>

        <div className="hidden sm:block rounded-xl overflow-hidden border border-white/15 shadow-xl bg-slate-950">
          <canvas ref={mapCanvasRef} width={128} height={128} className="block w-[128px] h-[128px]" />
        </div>
      </div>

      {/* CENTER-BOTTOM: Context Interaction Prompt */}
      {hud.prompt && !hud.fishingState && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2">
          <button
            onClick={onInteract}
            className={`pointer-events-auto border rounded-xl px-4 py-2.5 text-white shadow-2xl flex items-center gap-3 cursor-pointer ${
              hud.prompt.type === 'creative_exhibit' || hud.prompt.type === 'photo_spot'
                ? 'bg-[#1a0d36]/95 border-purple-400/50 hover:bg-[#26124d]'
                : 'bg-slate-950/92 border-sky-400/45 hover:bg-slate-900'
            }`}
          >
            <span
              className={`px-2 py-0.5 rounded-md font-mono font-bold text-xs ${
                hud.prompt.type === 'creative_exhibit' || hud.prompt.type === 'photo_spot'
                  ? 'bg-purple-500 text-white'
                  : 'bg-sky-400 text-slate-950'
              }`}
            >
              {hud.prompt.keyHint}
            </span>
            <div className="text-left">
              <div className="text-sm font-semibold leading-tight">{hud.prompt.label}</div>
              {hud.prompt.sublabel && <div className="text-[11px] text-slate-300">{hud.prompt.sublabel}</div>}
            </div>
          </button>
        </div>
      )}

      {/* FISHING TIMING BAR */}
      {hud.fishingState && (
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 w-[300px] bg-slate-950/94 border border-sky-400/45 rounded-2xl p-4 text-white shadow-2xl pointer-events-auto">
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span className="text-sky-300">Harbor Fishing</span>
            <span>Press E / Tap to Reel</span>
          </div>
          <div className="relative h-5 rounded-lg bg-slate-800 overflow-hidden">
            <div
              className="absolute top-0 bottom-0 bg-sky-400/60 border-x border-sky-200"
              style={{
                left: `${hud.fishingState.sweetStart * 100}%`,
                width: `${(hud.fishingState.sweetEnd - hud.fishingState.sweetStart) * 100}%`,
              }}
            />
            <div
              className="absolute top-0 bottom-0 w-1.5 bg-amber-300"
              style={{ left: `calc(${hud.fishingState.cursor * 100}% - 3px)` }}
            />
          </div>
          <button
            onClick={onInteract}
            className="mt-3 w-full py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold cursor-pointer"
          >
            Reel In Catch
          </button>
        </div>
      )}

      {/* VEHICLE & AUTOMATIC DRIVING MUSIC BAR (Top-center on touch devices so it never collides with pedals) */}
      {hud.inVehicle && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 pointer-events-auto bg-slate-950/92 border border-white/15 rounded-2xl px-3.5 py-2 text-white shadow-2xl flex flex-wrap items-center justify-center gap-2.5 max-w-[94vw] ${
            showTouch && !hud.passengerMode ? 'top-16 sm:top-4' : 'bottom-4'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Car className={`w-5 h-5 ${hud.passengerMode ? 'text-purple-400' : 'text-sky-400'}`} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold">{hud.vehicleName}</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-purple-300">
                  {hud.passengerMode ? 'Passenger' : hud.engineOn ? 'Driver' : 'Engine Off'}
                </span>
              </div>
              {hud.drivingTrackName && (
                <div className="flex items-center gap-1.5 text-[11px] text-sky-300 mt-0.5">
                  <Disc3 className="w-3 h-3 animate-spin" />
                  <span>{hud.drivingTrackName}</span>
                  <button
                    onClick={onNextDrivingTrack}
                    title="Next Driving Track (N)"
                    className="p-0.5 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <SkipForward className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="h-7 w-px bg-white/12 hidden sm:block" />

          <div className="font-mono-num text-xl font-bold text-white min-w-[74px] text-center">
            {hud.vehicleSpeedKmh} <span className="text-[11px] font-normal text-slate-400">km/h</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onCycleCamera}
              title="Camera View (C)"
              className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-semibold flex items-center gap-1 capitalize cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-sky-300" />
              {hud.cameraView}
            </button>

            {!hud.passengerMode && hud.vehicleType !== 'bicycle' && (
              <button
                onClick={onToggleEngine}
                title="Engine On/Off (I)"
                className={`p-2 rounded-lg text-xs cursor-pointer ${
                  hud.engineOn ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-400'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
              </button>
            )}

            {!hud.passengerMode && (
              <>
                <button
                  onClick={onHeadlights}
                  title="Headlights (L)"
                  className={`p-2 rounded-lg text-xs cursor-pointer ${
                    hud.headlightsOn ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onToggleLock}
                  title="Lock / Unlock Doors"
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/15 text-slate-300 cursor-pointer"
                >
                  {hud.vehicleLocked ? <Lock className="w-3.5 h-3.5 text-amber-300" /> : <Unlock className="w-3.5 h-3.5" />}
                </button>
                {hud.vehicleHealth < 100 && (
                  <button
                    onClick={onRepairVehicle}
                    title="Repair Free (R)"
                    className="px-2 py-1.5 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/35 text-emerald-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    {hud.vehicleHealth}%
                  </button>
                )}
              </>
            )}

            <button
              onClick={onHorn}
              title="Horn (H)"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onVehicleToggle}
              className="px-3 py-1.5 rounded-lg bg-rose-500/25 hover:bg-rose-500/35 text-rose-200 text-xs font-semibold cursor-pointer"
            >
              {hud.passengerMode ? 'Hop Off (F)' : 'Exit (F)'}
            </button>
          </div>
        </div>
      )}

      {/* ON-FOOT QUICK EMOTES & DESKTOP CONTROLS HINT */}
      {!hud.inVehicle && (
        <div
          className={`absolute left-4 flex flex-col items-start gap-2 ${
            showTouch ? 'bottom-38' : 'bottom-4'
          }`}
        >
          {onTriggerEmote && (
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                onClick={() => setEmotesOpen((v) => !v)}
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors ${
                  emotesOpen
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-950/84 text-white border-white/12 hover:bg-slate-900'
                }`}
              >
                <Smile className="w-3.5 h-3.5" />
                <span>Actions</span>
              </button>

              {emotesOpen && (
                <div className="flex items-center gap-1 bg-slate-950/92 border border-white/12 rounded-xl p-1 shadow-xl">
                  {(
                    [
                      ['wave', 'Wave'],
                      ['laugh', 'Laugh'],
                      ['talk', 'Talk'],
                      ['phone', 'Phone'],
                      ['sit', 'Sit'],
                      ['photo', 'Pose'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => {
                        onTriggerEmote(id);
                        setEmotesOpen(false);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-200 hover:bg-white/12 hover:text-white cursor-pointer"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {!showTouch && (
            <div className="hidden md:flex items-center gap-3 bg-slate-950/78 border border-white/10 rounded-xl px-3.5 py-2 text-[11px] text-slate-300">
              <span>WASD Move</span>
              <span>·</span>
              <span>Shift Run / Dash</span>
              <span>·</span>
              <span>Space Jump</span>
              <span>·</span>
              <span>F Drive</span>
              <span>·</span>
              <span>G Transit</span>
              <span>·</span>
              <span>C Camera</span>
              <span>·</span>
              <span>P Photo</span>
              {hud.isSwimming && (
                <>
                  <span>·</span>
                  <span className="text-sky-300 flex items-center gap-1">
                    <Waves className="w-3 h-3" /> Swimming
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* MOBILE / ANDROID TOUCH CONTROLS — ON FOOT */}
      {showTouch && !hud.inVehicle && (
        <>
          <div
            onPointerDown={handleJoyStart}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyEnd}
            onPointerCancel={handleJoyEnd}
            className="pointer-events-auto touch-none absolute bottom-6 left-6 w-28 h-28 rounded-full bg-slate-950/65 border-2 border-white/25 flex items-center justify-center"
          >
            <div
              className="w-12 h-12 rounded-full bg-sky-400/90 border-2 border-white shadow-lg"
              style={{ transform: `translate(${joyOffset.x}px, ${joyOffset.y}px)` }}
            />
          </div>

          <div className="pointer-events-auto absolute bottom-6 right-5 grid grid-cols-2 gap-2.5">
            <button
              onClick={onInteract}
              className="w-14 h-14 rounded-2xl bg-sky-500 active:scale-95 text-slate-950 font-bold text-xs shadow-lg flex items-center justify-center"
            >
              ACT
            </button>
            <button
              onClick={onDash}
              className="w-14 h-14 rounded-2xl bg-amber-400 active:scale-95 text-slate-950 font-bold text-xs shadow-lg flex flex-col items-center justify-center"
            >
              <Zap className="w-4 h-4" />
              DASH
            </button>
            <button
              onClick={onJump}
              className="w-14 h-14 rounded-2xl bg-slate-900/90 border border-white/20 text-white font-semibold text-xs shadow-lg"
            >
              JUMP
            </button>
            <button
              onClick={onVehicleToggle}
              className="w-14 h-14 rounded-2xl bg-slate-900/90 border border-white/20 text-white font-semibold text-[11px] shadow-lg flex flex-col items-center justify-center"
            >
              <Car className="w-4 h-4 text-sky-400" />
              DRIVE
            </button>
            <button
              onClick={onPassengerToggle}
              className="col-span-2 py-2 rounded-xl bg-purple-600/90 border border-purple-300/30 text-white font-semibold text-xs shadow-lg flex items-center justify-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5" />
              Ride Transit
            </button>
          </div>
        </>
      )}

      {/* MOBILE / ANDROID DEDICATED TOUCH DRIVING CONTROLS */}
      {showTouch && hud.inVehicle && !hud.passengerMode && (
        <>
          {/* Left: Steer Left / Right Buttons */}
          <div className="pointer-events-auto touch-none absolute bottom-5 left-5 flex items-center gap-3">
            <button
              onPointerDown={() => pushDrive({ steer: -1 })}
              onPointerUp={() => pushDrive({ steer: 0 })}
              onPointerLeave={() => pushDrive({ steer: 0 })}
              onPointerCancel={() => pushDrive({ steer: 0 })}
              className="w-16 h-16 rounded-2xl bg-slate-950/88 border-2 border-white/25 text-white font-bold text-xl active:bg-sky-500 active:text-slate-950"
            >
              ◀
            </button>
            <button
              onPointerDown={() => pushDrive({ steer: 1 })}
              onPointerUp={() => pushDrive({ steer: 0 })}
              onPointerLeave={() => pushDrive({ steer: 0 })}
              onPointerCancel={() => pushDrive({ steer: 0 })}
              className="w-16 h-16 rounded-2xl bg-slate-950/88 border-2 border-white/25 text-white font-bold text-xl active:bg-sky-500 active:text-slate-950"
            >
              ▶
            </button>
          </div>

          {/* Right: Gas, Brake/Reverse, Handbrake */}
          <div className="pointer-events-auto touch-none absolute bottom-5 right-5 flex items-end gap-2.5">
            <button
              onPointerDown={() => pushDrive({ handbrake: true })}
              onPointerUp={() => pushDrive({ handbrake: false })}
              onPointerLeave={() => pushDrive({ handbrake: false })}
              onPointerCancel={() => pushDrive({ handbrake: false })}
              className="w-14 h-14 rounded-2xl bg-amber-400/90 text-slate-950 font-bold text-[11px] shadow-lg"
            >
              DRIFT
            </button>
            <button
              onPointerDown={() => pushDrive({ throttle: -1 })}
              onPointerUp={() => pushDrive({ throttle: 0 })}
              onPointerLeave={() => pushDrive({ throttle: 0 })}
              onPointerCancel={() => pushDrive({ throttle: 0 })}
              className="w-16 h-16 rounded-2xl bg-rose-500/88 text-white font-bold text-xs shadow-lg"
            >
              BRAKE
            </button>
            <button
              onPointerDown={() => pushDrive({ throttle: 1 })}
              onPointerUp={() => pushDrive({ throttle: 0 })}
              onPointerLeave={() => pushDrive({ throttle: 0 })}
              onPointerCancel={() => pushDrive({ throttle: 0 })}
              className="w-16 h-20 rounded-2xl bg-emerald-500/92 text-slate-950 font-extrabold text-xs shadow-lg"
            >
              GAS
            </button>
          </div>
        </>
      )}
    </div>
  );
};
