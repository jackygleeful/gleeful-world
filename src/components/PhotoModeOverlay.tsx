import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  SlidersHorizontal,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

type PhotoFilterId = 'natural' | 'golden' | 'vivid' | 'film' | 'noir';
type PhotoPoseId = 'photo' | 'wave' | 'laugh' | 'idle';

const FILTER_DEFS: Array<{ id: PhotoFilterId; label: string; canvasFilter: string; tint?: string }> = [
  { id: 'natural', label: 'Natural', canvasFilter: 'none' },
  { id: 'golden', label: 'Golden', canvasFilter: 'sepia(0.24) saturate(1.22) brightness(1.04)', tint: 'rgba(251, 191, 36, 0.08)' },
  { id: 'vivid', label: 'Vivid', canvasFilter: 'contrast(1.1) saturate(1.32)', tint: 'rgba(56, 189, 248, 0.04)' },
  { id: 'film', label: 'Film', canvasFilter: 'contrast(1.06) sepia(0.14) saturate(0.92)', tint: 'rgba(244, 114, 182, 0.05)' },
  { id: 'noir', label: 'Noir', canvasFilter: 'grayscale(1) contrast(1.18)', tint: 'rgba(15, 23, 42, 0.06)' },
];

interface PhotoModeOverlayProps {
  regionName: string;
  photosTaken: number;
  onAdjustCamera: (dYaw: number, dPitch: number, dDist: number) => void;
  onSetPose: (pose: PhotoPoseId) => void;
  onSetTime: (hour: number) => void;
  onCaptureCanvas: () => string;
  onPhotoCaptured: () => void;
  onClose: () => void;
}

export const PhotoModeOverlay: React.FC<PhotoModeOverlayProps> = ({
  regionName,
  photosTaken,
  onAdjustCamera,
  onSetPose,
  onSetTime,
  onCaptureCanvas,
  onPhotoCaptured,
  onClose,
}) => {
  const [filterId, setFilterId] = useState<PhotoFilterId>('natural');
  const [poseId, setPoseId] = useState<PhotoPoseId>('photo');
  const [hudHidden, setHudHidden] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [flash, setFlash] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const activeFilter = FILTER_DEFS.find((f) => f.id === filterId) || FILTER_DEFS[0];

  const handleCapture = () => {
    const rawUrl = onCaptureCanvas();
    if (!rawUrl) return;

    setFlash(true);
    window.setTimeout(() => setFlash(false), 180);

    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.filter = activeFilter.canvasFilter;
      ctx.drawImage(img, 0, 0);
      ctx.filter = 'none';

      // Subtle Gleeful World keepsake signature in bottom-right corner
      ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
      ctx.fillRect(c.width - 252, c.height - 46, 236, 30);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 13px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`Gleeful World · ${regionName}`, c.width - 26, c.height - 26);

      const finalUrl = c.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = finalUrl;
      a.download = `gleeful-world-photo-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.png`;
      a.click();

      onPhotoCaptured();
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2600);
    };
    img.src = rawUrl;
  };

  return (
    <div className="fixed inset-0 z-30 pointer-events-none select-none">
      {/* Subtle live color-grade tint (zero backdrop-blur!) */}
      {activeFilter.tint && (
        <div className="fixed inset-0 pointer-events-none" style={{ backgroundColor: activeFilter.tint }} />
      )}

      {/* Brief shutter flash */}
      {flash && <div className="fixed inset-0 bg-white/70 pointer-events-none" />}

      {/* Minimal Top Bar */}
      <div className="absolute top-4 inset-x-4 flex items-center justify-between">
        {!hudHidden ? (
          <div className="pointer-events-auto bg-slate-950/90 border border-white/15 rounded-xl px-3.5 py-2 text-white flex items-center gap-2.5 text-xs">
            <Camera className="w-4 h-4 text-sky-400" />
            <span className="font-bold">Photo Mode</span>
            <span className="text-slate-400">· {regionName}</span>
            <span className="text-slate-400 hidden sm:inline">· {photosTaken} saved</span>
          </div>
        ) : (
          <div />
        )}

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => setHudHidden((v) => !v)}
            className="px-3 py-2 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-white/15 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {hudHidden ? <Eye className="w-3.5 h-3.5 text-sky-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-300" />}
            {hudHidden ? 'Show Controls' : 'Hide UI'}
          </button>
          <button
            onClick={onClose}
            className="px-3 py-2 rounded-xl bg-rose-500/25 hover:bg-rose-500/35 border border-rose-400/35 text-rose-100 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Exit Photo Mode
          </button>
        </div>
      </div>

      {/* Collapsible Bottom Control Dock (Center viewport stays 100% unobstructed!) */}
      {!hudHidden && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[94vw] max-w-3xl pointer-events-auto">
          <div className="bg-slate-950/92 border border-white/15 rounded-2xl p-3.5 text-white shadow-2xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Camera Orbit & Zoom Controls */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onAdjustCamera(-0.28, 0, 0)}
                  title="Orbit Left"
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/15 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onAdjustCamera(0.28, 0, 0)}
                  title="Orbit Right"
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/15 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onAdjustCamera(0, 0.1, 0)}
                  title="Raise Camera"
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/15 cursor-pointer"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onAdjustCamera(0, -0.1, 0)}
                  title="Lower Camera"
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/15 cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onAdjustCamera(0, 0, -0.75)}
                  title="Zoom In"
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/15 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onAdjustCamera(0, 0, 0.75)}
                  title="Zoom Out"
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/15 cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setDockCollapsed((v) => !v)}
                  className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
                  {dockCollapsed ? 'Filters & Poses' : 'Compact'}
                </button>
                <button
                  onClick={handleCapture}
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  {savedNotice ? 'Photo Saved!' : 'Capture & Save PNG'}
                </button>
              </div>
            </div>

            {!dockCollapsed && (
              <div className="pt-2.5 border-t border-white/10 grid sm:grid-cols-3 gap-3 text-xs">
                {/* Filters */}
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1.5">
                    Color Grade
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {FILTER_DEFS.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setFilterId(f.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          filterId === f.id ? 'bg-sky-500 text-slate-950' : 'bg-white/10 hover:bg-white/15 text-slate-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Poses */}
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1.5">
                    Avatar Pose
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ['photo', 'Gentleman'],
                        ['wave', 'Wave'],
                        ['laugh', 'Laugh'],
                        ['idle', 'Relaxed'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        onClick={() => {
                          setPoseId(id);
                          onSetPose(id);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          poseId === id ? 'bg-amber-400 text-slate-950' : 'bg-white/10 hover:bg-white/15 text-slate-200'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Lighting / Time of Day */}
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1.5 flex items-center gap-1">
                    <Sun className="w-3 h-3 text-amber-300" />
                    Lighting Time
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { label: 'Morning', h: 9.2 },
                      { label: 'Golden', h: 17.6 },
                      { label: 'Sunset', h: 18.6 },
                      { label: 'Night', h: 21.8 },
                    ].map((t) => (
                      <button
                        key={t.label}
                        onClick={() => onSetTime(t.h)}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-slate-200 cursor-pointer"
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
