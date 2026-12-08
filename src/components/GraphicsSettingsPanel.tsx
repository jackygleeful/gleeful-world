import React, { useMemo } from 'react';
import { Monitor, Sparkles, Sliders } from 'lucide-react';
import {
  EffectsQuality,
  FrameRatePreference,
  GraphicsQualityPreset,
  GraphicsSettings,
  ShadowQuality,
  TextureQuality,
  ViewDistanceLevel,
} from '../types/game';
import {
  detectRecommendedGraphicsSettings,
  getPresetSettings,
} from '../systems/graphicsConfig';

interface GraphicsSettingsPanelProps {
  graphics: GraphicsSettings;
  onChange: (next: GraphicsSettings) => void;
  compact?: boolean;
}

const PRESET_OPTIONS: { value: GraphicsQualityPreset; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'ultra', label: 'Ultra' },
];

const SHADOW_OPTIONS: { value: ShadowQuality; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Med' },
  { value: 'high', label: 'High' },
];

const TEXTURE_OPTIONS: { value: TextureQuality; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const RESOLUTION_OPTIONS: { value: number; label: string }[] = [
  { value: 0.65, label: '65%' },
  { value: 0.8, label: '80%' },
  { value: 1.0, label: '100%' },
  { value: 1.25, label: '125%' },
  { value: 1.5, label: '150%' },
];

const VIEW_DISTANCE_OPTIONS: { value: ViewDistanceLevel; label: string }[] = [
  { value: 'short', label: 'Short' },
  { value: 'medium', label: 'Med' },
  { value: 'far', label: 'Far' },
  { value: 'ultra', label: 'Ultra' },
];

const EFFECTS_OPTIONS: { value: EffectsQuality; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const FPS_OPTIONS: { value: FrameRatePreference; label: string }[] = [
  { value: 30, label: '30 FPS' },
  { value: 60, label: '60 FPS' },
  { value: 'unlimited', label: 'Unlimited' },
];

export const GraphicsSettingsPanel: React.FC<GraphicsSettingsPanelProps> = ({
  graphics,
  onChange,
  compact = false,
}) => {
  const recommendation = useMemo(() => detectRecommendedGraphicsSettings(), []);

  const updateField = <K extends keyof GraphicsSettings>(key: K, value: GraphicsSettings[K]) => {
    onChange({ ...graphics, [key]: value });
  };

  const applyPreset = (preset: GraphicsQualityPreset) => {
    onChange(getPresetSettings(preset));
  };

  const applyRecommended = () => {
    onChange({ ...recommendation.settings });
  };

  const closestResOption = useMemo(() => {
    let best = RESOLUTION_OPTIONS[2].value;
    let bestDiff = Infinity;
    for (const opt of RESOLUTION_OPTIONS) {
      const diff = Math.abs(opt.value - graphics.renderResolution);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = opt.value;
      }
    }
    return best;
  }, [graphics.renderResolution]);

  return (
    <div className="space-y-3.5 rounded-xl bg-white/[0.04] border border-white/10 p-3.5">
      {/* Header + Auto-Recommended Action */}
      <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-white/10">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-white">
            <Sliders className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>Graphics &amp; Performance</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
            <span className="text-sky-300 font-semibold">{recommendation.profileLabel}</span>
            {' · '}
            {recommendation.summary}
          </div>
        </div>
        <button
          type="button"
          onClick={applyRecommended}
          className="px-2.5 py-1.5 rounded-lg bg-sky-500/18 hover:bg-sky-500/28 border border-sky-400/35 text-sky-200 text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <Sparkles className="w-3 h-3 text-sky-300" />
          Apply Recommended
        </button>
      </div>

      {/* Master Quality Preset */}
      <div>
        <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
          <span className="font-semibold">Quality Preset</span>
          <span className="text-[11px] text-sky-300 font-semibold capitalize">{graphics.preset}</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {PRESET_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => applyPreset(opt.value)}
              className={`py-2 rounded-lg text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                graphics.preset === opt.value
                  ? 'bg-sky-500 text-slate-950 border-sky-400'
                  : 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/10'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Granular Controls Grid */}
      <div className={compact ? 'space-y-3' : 'grid sm:grid-cols-2 gap-3'}>
        {/* Shadow Quality */}
        <div>
          <div className="text-[11px] text-slate-300 font-medium mb-1">Shadow Quality</div>
          <div className="grid grid-cols-4 gap-1">
            {SHADOW_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateField('shadowQuality', opt.value)}
                className={`py-1.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                  graphics.shadowQuality === opt.value
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Texture Quality */}
        <div>
          <div className="text-[11px] text-slate-300 font-medium mb-1">Texture Quality</div>
          <div className="grid grid-cols-3 gap-1">
            {TEXTURE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateField('textureQuality', opt.value)}
                className={`py-1.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                  graphics.textureQuality === opt.value
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* View Distance */}
        <div>
          <div className="text-[11px] text-slate-300 font-medium mb-1">View Distance</div>
          <div className="grid grid-cols-4 gap-1">
            {VIEW_DISTANCE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateField('viewDistance', opt.value)}
                className={`py-1.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                  graphics.viewDistance === opt.value
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Effects Quality */}
        <div>
          <div className="text-[11px] text-slate-300 font-medium mb-1">Effects &amp; Lighting</div>
          <div className="grid grid-cols-3 gap-1">
            {EFFECTS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateField('effectsQuality', opt.value)}
                className={`py-1.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                  graphics.effectsQuality === opt.value
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Render Resolution */}
        <div>
          <div className="flex items-center justify-between text-[11px] text-slate-300 font-medium mb-1">
            <span>Render Resolution</span>
            <span className="font-mono-num text-sky-300">{Math.round(graphics.renderResolution * 100)}%</span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {RESOLUTION_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateField('renderResolution', opt.value)}
                className={`py-1.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                  closestResOption === opt.value
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Frame Rate Limit */}
        <div>
          <div className="text-[11px] text-slate-300 font-medium mb-1">Frame-Rate Preference</div>
          <div className="grid grid-cols-3 gap-1">
            {FPS_OPTIONS.map((opt) => (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => updateField('frameRate', opt.value)}
                className={`py-1.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                  graphics.frameRate === opt.value
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Anti-Aliasing Toggle */}
      <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
        <div className="flex items-start gap-2 min-w-0">
          <Monitor className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-200">Anti-Aliasing (Smooth Edges)</div>
            <div className="text-[11px] text-slate-400">
              Reduces jagged edges · Takes full effect on next reload
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => updateField('antiAliasing', !graphics.antiAliasing)}
          aria-pressed={graphics.antiAliasing}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            graphics.antiAliasing
              ? 'bg-emerald-400 text-slate-950 border-emerald-300'
              : 'bg-white/5 text-slate-300 border-white/15'
          }`}
        >
          {graphics.antiAliasing ? 'On' : 'Off'}
        </button>
      </div>
    </div>
  );
};
