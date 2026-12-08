import React, { useState } from 'react';
import {
  Compass,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Car,
  X,
} from 'lucide-react';
import { GAME_MOTTO, REGION_LIST } from '../data/worldData';
import { AudioSettings, RegionId, SaveData } from '../types/game';
import { PlayerAvatarPortrait } from './PlayerAvatarPortrait';
import { PWAInstallButton } from './PWAInstallButton';
import { GraphicsSettingsPanel } from './GraphicsSettingsPanel';
import { mapPresetToLegacyQuality } from '../systems/graphicsConfig';

const APP_ICON_SRC = '/src/assets/images/gleeful_world_icon_1796497137537.jpg';

interface TitleMenuProps {
  hasExistingSave: boolean;
  saveData: SaveData;
  previewRegion: RegionId;
  onSelectPreviewRegion: (id: RegionId) => void;
  onContinue: () => void;
  onNewGame: () => void;
  onOpenCharacterStudio: () => void;
  onUpdateSettings: (partial: Partial<AudioSettings>) => void;
}

export const TitleMenu: React.FC<TitleMenuProps> = ({
  hasExistingSave,
  saveData,
  previewRegion,
  onSelectPreviewRegion,
  onContinue,
  onNewGame,
  onOpenCharacterStudio,
  onUpdateSettings,
}) => {
  const [openDrawer, setOpenDrawer] = useState<'none' | 'explore' | 'settings' | 'credits'>('none');
  const [confirmNewGame, setConfirmNewGame] = useState(false);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex">
      {/* Sleek Left-Side Site Navigation Panel */}
      <aside className="pointer-events-auto relative h-full w-full max-w-[330px] sm:w-[348px] bg-slate-950/92 border-r border-white/10 flex flex-col justify-between px-6 sm:px-7 py-6 sm:py-8 text-white shadow-2xl overflow-y-auto sleek-scroll">
        {/* Top Brand Identity */}
        <div>
          <div className="flex items-center gap-3.5">
            <img
              src={APP_ICON_SRC}
              alt="Gleeful World"
              className="w-12 h-12 rounded-2xl border border-purple-400/45 object-cover shadow-lg shrink-0"
            />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-sky-400">
                Gleeful Studios Presents
              </div>
              <h1 className="font-display text-3xl sm:text-[36px] font-extrabold tracking-tight leading-[1.02] text-white">
                Gleeful World
              </h1>
            </div>
          </div>
          <p className="mt-3 text-sm text-slate-200 leading-relaxed font-medium">
            {GAME_MOTTO}
          </p>
          <div className="mt-2 text-xs text-purple-300/90">
            100% Free Open World · No Levels · No Limits
          </div>

          {/* Active Character Card (Click to Open Character Studio) */}
          <button
            type="button"
            onClick={onOpenCharacterStudio}
            className="mt-4 w-full p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-amber-400/25 hover:border-amber-400/50 flex items-center gap-3 text-left cursor-pointer transition-colors"
          >
            <PlayerAvatarPortrait customization={saveData.customization} size={46} className="rounded-xl" />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] uppercase tracking-[0.18em] text-amber-300 font-semibold">
                Active Character
              </div>
              <div className="text-sm font-semibold text-white truncate">{saveData.playerName}</div>
              <div className="text-[11px] text-slate-400 capitalize truncate">
                {(saveData.customization.outfitStyle || 'classic_suit').replace(/_/g, ' ')} ·{' '}
                {saveData.customization.hairStyle.replace(/_/g, ' ')}
              </div>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 shrink-0">Edit</span>
          </button>

          <div className="mt-5 h-px bg-white/10" />

          {/* Clean Site-Style Vertical Menu */}
          <nav className="mt-6 flex flex-col gap-1.5">
            {hasExistingSave && (
              <button
                onClick={onContinue}
                className="group w-full flex items-center justify-between px-4 py-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-[15px] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Play className="w-4 h-4 fill-current" />
                  Continue Living
                </span>
                <span className="text-xs font-mono-num opacity-80">
                  {saveData.discoveredRegions.length}/6 Regions
                </span>
              </button>
            )}

            <button
              onClick={onOpenCharacterStudio}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-amber-400/14 hover:bg-amber-400/22 border border-amber-400/35 text-amber-100 text-[15px] font-semibold transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-amber-300" />
                Character Studio
              </span>
              <span className="text-xs text-amber-300 font-bold">42 Free</span>
            </button>

            <button
              onClick={() => {
                if (hasExistingSave) {
                  setConfirmNewGame(true);
                } else {
                  onContinue();
                }
              }}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-[15px] font-medium transition-colors cursor-pointer ${
                hasExistingSave
                  ? 'text-slate-200 hover:bg-white/[0.07]'
                  : 'bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold'
              }`}
            >
              <span className="flex items-center gap-2.5">
                {hasExistingSave ? <RotateCcw className="w-4 h-4 text-slate-400" /> : <Play className="w-4 h-4 fill-current" />}
                {hasExistingSave ? 'Start Fresh World' : 'Enter Gleeful World'}
              </span>
            </button>

            <button
              onClick={() => setOpenDrawer(openDrawer === 'explore' ? 'none' : 'explore')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-[15px] font-medium transition-colors cursor-pointer ${
                openDrawer === 'explore' ? 'bg-white/12 text-white' : 'text-slate-200 hover:bg-white/[0.07]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-sky-400" />
                Preview Regions
              </span>
              <span className="text-xs text-slate-400">6 Worlds</span>
            </button>

            <button
              onClick={() => setOpenDrawer(openDrawer === 'settings' ? 'none' : 'settings')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-[15px] font-medium transition-colors cursor-pointer ${
                openDrawer === 'settings' ? 'bg-white/12 text-white' : 'text-slate-200 hover:bg-white/[0.07]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Settings className="w-4 h-4 text-slate-400" />
                Audio & Settings
              </span>
            </button>

            <button
              onClick={() => setOpenDrawer(openDrawer === 'credits' ? 'none' : 'credits')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-[15px] font-medium transition-colors cursor-pointer ${
                openDrawer === 'credits' ? 'bg-white/12 text-white' : 'text-slate-200 hover:bg-white/[0.07]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-purple-400" />
                About & Credits
              </span>
            </button>
          </nav>

          {confirmNewGame && (
            <div className="mt-4 p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-xs">
              <div className="font-semibold text-amber-200">Start a fresh sandbox?</div>
              <p className="text-slate-300 mt-1">
                Your current world will be backed up locally before resetting.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => {
                    setConfirmNewGame(false);
                    onNewGame();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-semibold cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  onClick={() => setConfirmNewGame(false)}
                  className="px-3 py-1.5 rounded-lg bg-white/10 text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Creator Footer */}
        <div className="pt-4 border-t border-white/10 text-xs text-slate-400 space-y-2.5">
          <PWAInstallButton className="w-full" />
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span>Created by Jacky Gleeful</span>
              <button
                onClick={() => onUpdateSettings({ muted: !saveData.settings.muted })}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer"
                aria-label="Toggle audio mute"
              >
                {saveData.settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
            <div className="text-[11px] text-slate-500">
              Free Living · Jacky Gleeful Creative World · Driving Radio
            </div>
          </div>
        </div>
      </aside>

      {/* Responsive Secondary Panel (Overlay sheet on mobile, side drawer on desktop) */}
      {openDrawer !== 'none' && (
        <div className="pointer-events-auto fixed inset-4 z-30 md:static md:inset-auto md:my-auto md:ml-4 md:w-[356px] max-h-[88vh] overflow-y-auto sleek-scroll rounded-2xl bg-slate-950/96 border border-white/14 p-5 text-white shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base">
              {openDrawer === 'explore'
                ? 'Live World Camera'
                : openDrawer === 'settings'
                  ? 'Audio & Quality'
                  : 'About Gleeful World'}
            </h2>
            <button
              onClick={() => setOpenDrawer('none')}
              className="p-1 rounded-lg hover:bg-white/10 text-slate-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {openDrawer === 'explore' && (
            <div className="space-y-2">
              <p className="text-xs text-slate-400 mb-3">
                Preview any of the six open-world regions live in the background before jumping in.
              </p>
              {REGION_LIST.map((reg) => {
                const active = previewRegion === reg.id;
                return (
                  <button
                    key={reg.id}
                    onClick={() => onSelectPreviewRegion(reg.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-500/18 border-sky-400/50 text-white'
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">{reg.name}</span>
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: reg.color }} />
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">{reg.subtitle}</div>
                  </button>
                );
              })}
            </div>
          )}

          {openDrawer === 'settings' && (
            <div className="space-y-4 text-sm">
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                  <span>Ambient World Music</span>
                  <span className="font-mono-num">{Math.round(saveData.settings.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={saveData.settings.musicVolume}
                  onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-200">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Car className="w-3.5 h-3.5 text-purple-400" />
                    Driving Music Volume
                  </span>
                  <span className="font-mono-num">{Math.round(saveData.settings.drivingMusicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={saveData.settings.drivingMusicVolume}
                  onChange={(e) => onUpdateSettings({ drivingMusicVolume: Number(e.target.value) })}
                  className="w-full accent-purple-400"
                />
                <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveData.settings.drivingMusicMuted}
                    onChange={(e) => onUpdateSettings({ drivingMusicMuted: e.target.checked })}
                    className="accent-purple-400"
                  />
                  Mute automatic driving music only
                </label>
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                  <span>Environmental & Weather Ambience</span>
                  <span className="font-mono-num">{Math.round((saveData.settings.ambienceVolume ?? 0.45) * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={saveData.settings.ambienceVolume ?? 0.45}
                  onChange={(e) => onUpdateSettings({ ambienceVolume: Number(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                  <span>Sound Effects & Engine</span>
                  <span className="font-mono-num">{Math.round(saveData.settings.sfxVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={saveData.settings.sfxVolume}
                  onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                  <span>Camera Sensitivity</span>
                  <span className="font-mono-num">{Math.round(saveData.settings.cameraSensitivity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={2}
                  step={0.1}
                  value={saveData.settings.cameraSensitivity}
                  onChange={(e) => onUpdateSettings({ cameraSensitivity: Number(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </div>

              <GraphicsSettingsPanel
                compact
                graphics={saveData.settings.graphics}
                onChange={(nextGraphics) =>
                  onUpdateSettings({
                    graphics: nextGraphics,
                    quality: mapPresetToLegacyQuality(nextGraphics.preset),
                  })
                }
              />

              <div>
                <div className="text-xs text-slate-300 mb-1.5">Touch Controls (Mobile / Android)</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['auto', 'on', 'off'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => onUpdateSettings({ showTouchControls: mode })}
                      className={`py-1.5 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                        saveData.settings.showTouchControls === mode
                          ? 'bg-sky-500 text-slate-950 border-sky-400'
                          : 'bg-white/5 text-slate-300 border-white/10'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {openDrawer === 'credits' && (
            <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
              <div>
                <div className="font-bold text-white text-sm">JACKY GLEEFUL</div>
                <div className="text-purple-300">Artist | Music Producer | Content Creator</div>
              </div>
              <div>
                <div className="font-bold text-white">GLEEFUL RECORDS</div>
                <div className="text-slate-400">Original Sounds. Unique Melodies. Music That Connects.</div>
              </div>
              <div>
                <div className="font-bold text-white">GLEEFUL STUDIOS</div>
                <div className="text-slate-400">Stories. Entertainment. Imagination. Creativity Without Limits.</div>
              </div>
              <p className="pt-2 border-t border-white/10 text-slate-300">
                Gleeful World is a completely free open-world sandbox: drive 17 free vehicles, ride city buses and taxis
                as a passenger, decorate all 5 homes, visit Jacky Gleeful Creative World, befriend creatures, and explore
                6 sunlit regions at your own pace.
              </p>
              <div className="pt-1 text-sky-300 font-medium">{GAME_MOTTO}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
