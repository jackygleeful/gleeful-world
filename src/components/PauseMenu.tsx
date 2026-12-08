import React, { useState } from 'react';
import {
  BookOpen,
  Compass,
  LogOut,
  Play,
  Save,
  Settings,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GAME_MOTTO, REGIONS } from '../data/worldData';
import { AudioSettings, SaveData, SmartMenuTab } from '../types/game';
import { PlayerAvatarPortrait } from './PlayerAvatarPortrait';
import { PWAInstallButton } from './PWAInstallButton';

interface PauseMenuProps {
  saveData: SaveData;
  currentRegionName: string;
  onResume: () => void;
  onOpenCharacterStudio: () => void;
  onOpenWorldMenu: (tab: SmartMenuTab) => void;
  onManualSave: () => void;
  onUpdateSettings: (partial: Partial<AudioSettings>) => void;
  onReturnToTitle: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  saveData,
  currentRegionName,
  onResume,
  onOpenCharacterStudio,
  onOpenWorldMenu,
  onManualSave,
  onUpdateSettings,
  onReturnToTitle,
}) => {
  const [showControls, setShowControls] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = () => {
    onManualSave();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  const formattedSavedTime = new Date(saveData.savedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const activeRegionSubtitle =
    Object.values(REGIONS).find((r) => r.name === currentRegionName)?.subtitle || 'Free Open-World Sandbox';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/76">
      <div className="w-full max-w-md rounded-2xl bg-slate-950/96 border border-white/14 shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/10 bg-[#130b29]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-[0.22em] text-purple-300 font-semibold">
                Game Paused
              </div>
              <h2 className="font-display font-extrabold text-2xl text-white mt-0.5">Gleeful World</h2>
            </div>
            <button
              onClick={() => onUpdateSettings({ muted: !saveData.settings.muted })}
              aria-label="Toggle mute"
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer"
            >
              {saveData.settings.muted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-sky-300" />}
            </button>
          </div>
          <p className="text-xs text-slate-300 mt-1.5">{GAME_MOTTO}</p>

          {/* Explorer Snapshot */}
          <div className="mt-3.5 pt-3 border-t border-white/10 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <PlayerAvatarPortrait customization={saveData.customization} size={44} className="rounded-xl" />
              <div className="min-w-0">
                <div className="font-semibold text-white truncate">{saveData.playerName}</div>
                <div className="text-[11px] text-sky-300 truncate">
                  {currentRegionName} · {activeRegionSubtitle}
                </div>
              </div>
            </div>
            <div className="text-right text-[11px] text-slate-400 shrink-0">
              <div>{saveData.discoveredRegions.length}/6 Regions</div>
              <div>Saved {formattedSavedTime}</div>
            </div>
          </div>
        </div>

        {/* Main Actions or Controls Reference */}
        <div className="p-5 space-y-2.5 max-h-[65vh] overflow-y-auto sleek-scroll">
          {!showControls ? (
            <>
              <button
                onClick={onResume}
                className="w-full py-3 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume Adventure
              </button>

              <button
                onClick={() => onOpenWorldMenu('map')}
                className="w-full py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/10 text-white font-semibold text-sm flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4 text-sky-400" />
                  World Map, Vehicles &amp; Homes
                </span>
                <span className="text-[11px] font-mono text-slate-400">Tab</span>
              </button>

              <button
                onClick={onOpenCharacterStudio}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-400/14 hover:bg-amber-400/22 border border-amber-400/35 text-amber-100 font-semibold text-sm flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-amber-300" />
                  Character Studio &amp; Wardrobe
                </span>
                <span className="text-[11px] text-amber-300 font-bold">42 Free</span>
              </button>

              <button
                onClick={handleSave}
                className="w-full py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/10 text-white font-semibold text-sm flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Save className="w-4 h-4 text-emerald-400" />
                  {savedNotice ? 'Progress Saved!' : 'Save Progress Now'}
                </span>
                <span className="text-[11px] text-emerald-300">{savedNotice ? 'Done' : 'Local'}</span>
              </button>

              <button
                onClick={() => onOpenWorldMenu('settings')}
                className="w-full py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/10 text-white font-semibold text-sm flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Settings className="w-4 h-4 text-purple-300" />
                  Audio, Graphics &amp; Controls
                </span>
                <span className="text-[11px] text-sky-300 font-semibold capitalize">
                  {saveData.settings.graphics?.preset ?? saveData.settings.quality}
                </span>
              </button>

              <button
                onClick={() => setShowControls(true)}
                className="w-full py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/10 text-white font-semibold text-sm flex items-center gap-2.5 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-amber-300" />
                Controls Guide (PC & Android)
              </button>

              <PWAInstallButton className="w-full" />

              <div className="pt-2 border-t border-white/10">
                <button
                  onClick={onReturnToTitle}
                  className="w-full py-2.5 px-4 rounded-xl bg-rose-500/18 hover:bg-rose-500/28 border border-rose-400/30 text-rose-200 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Return to Title Screen
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-white">Controls Guide</h3>
                <button
                  onClick={() => setShowControls(false)}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer"
                >
                  Back
                </button>
              </div>

              <div className="space-y-1.5 bg-white/[0.04] border border-white/10 rounded-xl p-3.5">
                <div className="font-semibold text-sky-300 mb-2">Keyboard & Mouse (PC)</div>
                {[
                  ['WASD / Arrows', 'Walk, swim, or steer & drive'],
                  ['Drag Mouse / Wheel', 'Rotate camera & zoom'],
                  ['E', 'Talk, visit venues, harvest, or enter'],
                  ['Space', 'Jump on foot / Handbrake drift in car'],
                  ['Shift', 'Dash on foot / Speed boost in vehicle'],
                  ['F / G', 'Drive vehicle / Ride passing city transit'],
                  ['C / I / L / H / R', 'Camera / Engine / Lights / Horn / Free Repair'],
                  ['N', 'Skip to next Driving Radio track'],
                  ['Tab / Esc', 'World Smart Menu / Pause Menu'],
                ].map(([key, desc]) => (
                  <div key={key} className="flex items-center justify-between gap-3 py-1 border-b border-white/5 last:border-0">
                    <span className="font-mono text-amber-300 font-semibold shrink-0">{key}</span>
                    <span className="text-slate-300 text-right">{desc}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 bg-white/[0.04] border border-white/10 rounded-xl p-3.5">
                <div className="font-semibold text-purple-300 mb-1.5">Touch Controls (Android & Mobile)</div>
                <p className="text-slate-300 leading-relaxed">
                  Use the left virtual thumbstick on foot, drag anywhere on screen to look around, and tap ACT, DASH,
                  JUMP, DRIVE, or Ride Transit. Entering any vehicle switches automatically to dedicated Left/Right
                  steering and Gas/Brake/Drift pedals.
                </p>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span>Created by Jacky Gleeful · Presented by Gleeful Studios</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
