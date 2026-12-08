import { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { WebGLRecoveryOverlay } from './components/AppErrorBoundary';
import { CharacterStudioModal } from './components/CharacterStudioModal';
import { CreativeCentreModal } from './components/CreativeCentreModal';
import { GameHUD } from './components/GameHUD';
import { InteractionModal } from './components/InteractionModal';
import { LaunchScreen } from './components/LaunchScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PauseMenu } from './components/PauseMenu';
import { PhotoModeOverlay } from './components/PhotoModeOverlay';
import { SmartMenu } from './components/SmartMenu';
import { TitleMenu } from './components/TitleMenu';
import { GleefulEngine } from './engine/GleefulEngine';
import {
  backupBeforeNewGame,
  createDefaultSave,
  importSaveJson,
  loadSaveData,
  persistSaveData,
} from './systems/saveSystem';
import {
  CreativeExhibitTab,
  GameMode,
  HudSnapshot,
  NpcDef,
  RegionId,
  SaveData,
  SmartMenuTab,
  ToastMessage,
} from './types/game';

const INITIAL_HUD: HudSnapshot = {
  x: 0,
  y: 0,
  z: 14,
  rotY: Math.PI,
  region: 'gleeful_city',
  regionName: 'Gleeful City',
  inCreativeWorld: false,
  hearts: 10,
  maxHearts: 10,
  timeOfDay: 10.5,
  weather: 'sunny',
  inVehicle: false,
  passengerMode: false,
  vehicleName: null,
  vehicleType: null,
  vehicleSpeedKmh: 0,
  engineOn: true,
  vehicleLocked: false,
  vehicleHealth: 100,
  headlightsOn: false,
  cameraView: 'chase',
  drivingTrackName: null,
  dashCooldownRatio: 0,
  prompt: null,
  activeActivity: null,
  trackedAdventure: null,
  bossState: null,
  fishingState: null,
  isSwimming: false,
  isSitting: false,
  insideHomeId: null,
  insideHomeName: null,
  walkingWithNpcName: null,
  photoModeActive: false,
  minimapEntities: [],
};

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GleefulEngine | null>(null);

  const initialLoadRef = useRef(loadSaveData());
  const [saveData, setSaveData] = useState<SaveData>(initialLoadRef.current.data);
  const [hasExistingSave, setHasExistingSave] = useState<boolean>(initialLoadRef.current.hasExisting);
  const [mode, setMode] = useState<GameMode>('title');
  const [previewRegion, setPreviewRegion] = useState<RegionId>('gleeful_city');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Special Jacky Gleeful Creative World Welcome Banner
  const [creativeWelcomeVisible, setCreativeWelcomeVisible] = useState(false);
  const creativeWelcomeTimerRef = useRef<number | null>(null);

  // App lifecycle & recovery
  const [engineReady, setEngineReady] = useState(false);
  const [webglLost, setWebglLost] = useState(false);

  // Overlays
  const [pauseOpen, setPauseOpen] = useState(false);
  const [smartMenuOpen, setSmartMenuOpen] = useState(false);
  const [smartMenuTab, setSmartMenuTab] = useState<SmartMenuTab>('map');
  const [characterStudioOpen, setCharacterStudioOpen] = useState(false);
  const [activeNpc, setActiveNpc] = useState<NpcDef | null>(null);
  const [activeVenueId, setActiveVenueId] = useState<string | null>(null);
  const [activePropertyId, setActivePropertyId] = useState<string | null>(null);
  const [creativeExhibitTab, setCreativeExhibitTab] = useState<CreativeExhibitTab | null>(null);
  const [photoModeOpen, setPhotoModeOpen] = useState(false);

  const hasNonPauseModalRef = useRef(false);
  useEffect(() => {
    hasNonPauseModalRef.current =
      smartMenuOpen ||
      characterStudioOpen ||
      photoModeOpen ||
      Boolean(activeNpc || activeVenueId || activePropertyId || creativeExhibitTab);
    if (activeNpc) {
      engineRef.current?.setPlayerExpression('talking');
    } else if (creativeExhibitTab || photoModeOpen) {
      engineRef.current?.setPlayerExpression('smile');
    } else {
      engineRef.current?.setPlayerExpression('neutral');
    }
  }, [smartMenuOpen, characterStudioOpen, photoModeOpen, activeNpc, activeVenueId, activePropertyId, creativeExhibitTab]);

  const pushToast = useCallback((toast: ToastMessage) => {
    setToasts((prev) => [...prev.slice(-3), toast]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== toast.id));
    }, 3800);
  }, []);

  const triggerCreativeWelcome = useCallback(() => {
    setCreativeWelcomeVisible(true);
    if (creativeWelcomeTimerRef.current) clearTimeout(creativeWelcomeTimerRef.current);
    creativeWelcomeTimerRef.current = window.setTimeout(() => {
      setCreativeWelcomeVisible(false);
    }, 6800);
  }, []);

  const closeAllModals = useCallback(() => {
    setPauseOpen(false);
    setSmartMenuOpen(false);
    setCharacterStudioOpen(false);
    setPhotoModeOpen(false);
    setActiveNpc(null);
    setActiveVenueId(null);
    setActivePropertyId(null);
    setCreativeExhibitTab(null);
    engineRef.current?.setPhotoMode(false);
    engineRef.current?.setPhotoFraming(false);
    engineRef.current?.setPaused(false);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const engine = new GleefulEngine(el, initialLoadRef.current.data, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onSaveChanged: (next) => {
        setSaveData({ ...next });
        setHasExistingSave(true);
      },
      onToast: pushToast,
      onOpenNpc: (npc) => {
        setPauseOpen(false);
        setSmartMenuOpen(false);
        setActiveVenueId(null);
        setActivePropertyId(null);
        setCreativeExhibitTab(null);
        setActiveNpc(npc);
      },
      onOpenVenue: (vid) => {
        setPauseOpen(false);
        setSmartMenuOpen(false);
        setActiveNpc(null);
        setActivePropertyId(null);
        setCreativeExhibitTab(null);
        setActiveVenueId(vid);
      },
      onOpenProperty: (pid) => {
        setPauseOpen(false);
        setSmartMenuOpen(false);
        setActiveNpc(null);
        setActiveVenueId(null);
        setCreativeExhibitTab(null);
        setActivePropertyId(pid);
      },
      onOpenCreativeExhibit: (tab) => {
        setPauseOpen(false);
        setSmartMenuOpen(false);
        setActiveNpc(null);
        setActiveVenueId(null);
        setActivePropertyId(null);
        setCreativeExhibitTab(tab);
      },
      onCreativeWorldWelcome: triggerCreativeWelcome,
      onModeChanged: (nextMode) => setMode(nextMode),
      onReady: () => setEngineReady(true),
      onWebGLContextLost: () => setWebglLost(true),
      onWebGLContextRestored: () => setWebglLost(false),
      onToggleSmartMenu: () => {
        setPauseOpen(false);
        setCharacterStudioOpen(false);
        setPhotoModeOpen(false);
        setActiveNpc(null);
        setActiveVenueId(null);
        setActivePropertyId(null);
        setCreativeExhibitTab(null);
        engine.setPhotoMode(false);
        engine.setPhotoFraming(false);
        setSmartMenuOpen((open) => {
          const next = !open;
          engine.setPaused(next);
          return next;
        });
      },
      onTogglePhotoMode: () => {
        setPauseOpen(false);
        setSmartMenuOpen(false);
        setCharacterStudioOpen(false);
        setActiveNpc(null);
        setActiveVenueId(null);
        setActivePropertyId(null);
        setCreativeExhibitTab(null);
        engine.setPaused(false);
        setPhotoModeOpen((open) => {
          const next = !open;
          engine.setPhotoMode(next);
          return next;
        });
      },
      onTogglePause: () => {
        if (hasNonPauseModalRef.current) {
          setSmartMenuOpen(false);
          setCharacterStudioOpen(false);
          setPhotoModeOpen(false);
          setActiveNpc(null);
          setActiveVenueId(null);
          setActivePropertyId(null);
          setCreativeExhibitTab(null);
          setPauseOpen(false);
          engine.setPhotoMode(false);
          engine.setPhotoFraming(false);
          engine.setPaused(false);
          return;
        }
        setPauseOpen((open) => {
          const next = !open;
          engine.setPaused(next);
          return next;
        });
      },
    });

    engineRef.current = engine;

    if (initialLoadRef.current.migratedFromLegacy) {
      pushToast({
        id: 'migrated',
        title: 'Save Preserved & Upgraded',
        subtitle: 'Your world progress migrated smoothly—everything in Gleeful World is now 100% free!',
        tone: 'reward',
      });
    }

    return () => {
      if (creativeWelcomeTimerRef.current) clearTimeout(creativeWelcomeTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [pushToast, triggerCreativeWelcome]);

  const handleContinue = () => {
    engineRef.current?.startGameTransition();
  };

  const handleNewGame = () => {
    backupBeforeNewGame();
    const fresh = createDefaultSave();
    persistSaveData(fresh);
    engineRef.current?.syncFromSaveData(fresh);
    setHasExistingSave(true);
    engineRef.current?.startGameTransition();
  };

  const handleImportSave = (jsonStr: string) => {
    const imported = importSaveJson(jsonStr);
    if (!imported) {
      pushToast({ id: `imp_${Date.now()}`, title: 'Invalid Save JSON', tone: 'warning' });
      return;
    }
    engineRef.current?.syncFromSaveData(imported);
    pushToast({ id: `imp_ok_${Date.now()}`, title: 'Save Imported', subtitle: 'Progress restored safely.', tone: 'reward' });
  };

  // Support Android native hardware back button bridging via CustomEvent('gleeful:back')
  useEffect(() => {
    const onNativeBack = () => {
      if (characterStudioOpen) {
        setCharacterStudioOpen(false);
        if (mode !== 'title') engineRef.current?.setPaused(false);
        return;
      }
      if (mode !== 'playing' && mode !== 'paused') return;
      if (pauseOpen || smartMenuOpen || photoModeOpen || activeNpc || activeVenueId || activePropertyId || creativeExhibitTab) {
        closeAllModals();
      } else {
        setPauseOpen(true);
        engineRef.current?.setPaused(true);
      }
    };
    window.addEventListener('gleeful:back', onNativeBack);
    return () => window.removeEventListener('gleeful:back', onNativeBack);
  }, [
    mode,
    characterStudioOpen,
    photoModeOpen,
    pauseOpen,
    smartMenuOpen,
    activeNpc,
    activeVenueId,
    activePropertyId,
    creativeExhibitTab,
    closeAllModals,
  ]);

  const hasModal =
    pauseOpen ||
    smartMenuOpen ||
    characterStudioOpen ||
    photoModeOpen ||
    Boolean(activeNpc || activeVenueId || activePropertyId || creativeExhibitTab);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950">
      {/* Branded Standalone Launch / World Loading Splash */}
      <LaunchScreen ready={engineReady} />

      {/* Live 3D Open-World Viewport */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* Site-Based Left Title Menu */}
      {mode === 'title' && !characterStudioOpen && (
        <TitleMenu
          hasExistingSave={hasExistingSave}
          saveData={saveData}
          previewRegion={previewRegion}
          onSelectPreviewRegion={(id) => {
            setPreviewRegion(id);
            engineRef.current?.setPreviewRegion(id);
          }}
          onContinue={handleContinue}
          onNewGame={handleNewGame}
          onOpenCharacterStudio={() => setCharacterStudioOpen(true)}
          onUpdateSettings={(p) => engineRef.current?.updateSettings(p)}
        />
      )}

      {/* Smooth Transition Curtain Hint */}
      {(mode === 'transition_in' || mode === 'transition_out') && (
        <div className="fixed inset-x-0 bottom-8 z-20 pointer-events-none flex justify-center">
          <div className="bg-slate-950/82 border border-white/12 rounded-xl px-5 py-2.5 text-white text-xs tracking-wide font-medium">
            {mode === 'transition_in'
              ? 'Entering Gleeful World — Your World, Your Life, Your Adventure...'
              : 'Returning to Gleeful World Overview...'}
          </div>
        </div>
      )}

      {/* Special Animated Welcome Banner on Entering Jacky Gleeful Creative World */}
      {creativeWelcomeVisible && mode === 'playing' && !hasModal && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 pointer-events-none w-[92vw] max-w-xl animate-[fadeIn_0.5s_ease-out]">
          <div className="bg-[#160b2e]/94 border border-purple-400/50 rounded-2xl px-6 py-4 text-center text-white shadow-2xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.22em] text-amber-300 font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              Jacky Gleeful Creative World
            </div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-white mt-1">
              Welcome to the World of Jacky Gleeful!
            </h2>
            <p className="text-xs sm:text-sm text-purple-100/90 mt-1">
              Explore music, creativity, entertainment, and imagination.
            </p>
            <p className="text-[11px] sm:text-xs text-sky-300 font-medium mt-1">
              Discover Gleeful Records. Experience Gleeful Studios. Visit Jacky Gleeful.
            </p>
          </div>
        </div>
      )}

      {/* In-Game HUD */}
      {mode === 'playing' && !hasModal && (
        <GameHUD
          hud={hud}
          customization={saveData.customization}
          settings={saveData.settings}
          onOpenMenu={() => {
            setPauseOpen(false);
            setSmartMenuOpen(true);
            engineRef.current?.setPaused(true);
          }}
          onOpenPause={() => {
            setSmartMenuOpen(false);
            setPauseOpen(true);
            engineRef.current?.setPaused(true);
          }}
          onOpenPhotoMode={() => {
            setPhotoModeOpen(true);
            engineRef.current?.setPhotoMode(true);
          }}
          onExitHomeInterior={() => engineRef.current?.exitHomeInterior()}
          onStandUp={() => engineRef.current?.standUpFromBench()}
          onStopWalkingWithNpc={() => engineRef.current?.stopWalkingWithNpc()}
          onInteract={() => engineRef.current?.triggerInteract()}
          onDash={() => engineRef.current?.triggerDash()}
          onJump={() => engineRef.current?.triggerJump()}
          onVehicleToggle={() => engineRef.current?.triggerVehicleToggle()}
          onPassengerToggle={() => engineRef.current?.triggerPassengerToggle()}
          onHorn={() => engineRef.current?.triggerHorn()}
          onHeadlights={() => engineRef.current?.toggleHeadlights()}
          onToggleEngine={() => engineRef.current?.toggleEngine()}
          onToggleLock={() => engineRef.current?.toggleVehicleLock()}
          onRepairVehicle={() => engineRef.current?.repairActiveVehicle()}
          onCycleCamera={() => engineRef.current?.cycleCameraView()}
          onNextDrivingTrack={() => engineRef.current?.nextDrivingTrack()}
          onCancelActivity={() => engineRef.current?.cancelActivity()}
          onTriggerEmote={(emote) => engineRef.current?.triggerEmote(emote)}
          onTouchMove={(x, y) => engineRef.current?.setTouchInput(x, y)}
          onTouchDrive={(s, t, hb) => engineRef.current?.setTouchDriveInput(s, t, hb)}
        />
      )}

      {/* Anywhere Photo Mode Overlay */}
      {photoModeOpen && mode === 'playing' && (
        <PhotoModeOverlay
          regionName={hud.regionName}
          photosTaken={saveData.stats.photosTaken || 0}
          onAdjustCamera={(dy, dp, dd) => engineRef.current?.adjustPhotoCamera(dy, dp, dd)}
          onSetPose={(pose) => engineRef.current?.setPhotoPose(pose)}
          onSetTime={(h) => engineRef.current?.setTimeOfDay(h)}
          onCaptureCanvas={() => engineRef.current?.captureScreenshotDataUrl() || ''}
          onPhotoCaptured={() => engineRef.current?.recordPhotoTaken()}
          onClose={() => {
            setPhotoModeOpen(false);
            engineRef.current?.setPhotoMode(false);
          }}
        />
      )}

      {/* Dedicated Pause Menu (Esc / Pause Button) */}
      {pauseOpen && (
        <PauseMenu
          saveData={saveData}
          currentRegionName={hud.regionName}
          onResume={closeAllModals}
          onOpenCharacterStudio={() => {
            setPauseOpen(false);
            setCharacterStudioOpen(true);
            engineRef.current?.setPaused(true);
          }}
          onOpenWorldMenu={(tab) => {
            setPauseOpen(false);
            setSmartMenuTab(tab);
            setSmartMenuOpen(true);
            engineRef.current?.setPaused(true);
          }}
          onManualSave={() => engineRef.current?.manualSave()}
          onUpdateSettings={(p) => engineRef.current?.updateSettings(p)}
          onReturnToTitle={() => {
            setPauseOpen(false);
            engineRef.current?.returnToTitle();
          }}
        />
      )}

      {/* Smart World Menu */}
      {smartMenuOpen && (
        <SmartMenu
          saveData={saveData}
          playerX={hud.x}
          playerZ={hud.z}
          activeTab={smartMenuTab}
          onChangeTab={setSmartMenuTab}
          onClose={closeAllModals}
          onOpenCharacterStudio={() => {
            setSmartMenuOpen(false);
            setCharacterStudioOpen(true);
            engineRef.current?.setPaused(true);
          }}
          onFastTravel={(r) => {
            setSmartMenuOpen(false);
            engineRef.current?.fastTravel(r);
          }}
          onFastTravelCoords={(x, z, label) => {
            setSmartMenuOpen(false);
            engineRef.current?.fastTravelToCoords(x, z, label);
          }}
          onFastTravelCreativeWorld={() => {
            setSmartMenuOpen(false);
            engineRef.current?.fastTravelToCreativeWorld();
          }}
          onFastTravelProperty={(pid) => {
            setSmartMenuOpen(false);
            engineRef.current?.fastTravelToProperty(pid);
          }}
          onEnterHomeInterior={(pid) => {
            setSmartMenuOpen(false);
            engineRef.current?.enterHomeInterior(pid);
          }}
          onApplyHomeDesign={(designId, pid) => engineRef.current?.applyHomeDesign(designId, pid)}
          onTrackAdventure={(id) => engineRef.current?.trackAdventure(id)}
          onStartActivity={(t) => {
            setSmartMenuOpen(false);
            engineRef.current?.startActivity(t);
          }}
          onConsumeItem={(id) => engineRef.current?.consumeItem(id)}
          onBuildFreeStructure={(id) => engineRef.current?.buildFreeStructure(id)}
          onSelectVehicle={(specId, col) => engineRef.current?.selectOrCustomizeVehicle(specId, col)}
          onSummonVehicle={() => engineRef.current?.summonActiveVehicle(true)}
          onRepairVehicle={() => engineRef.current?.repairActiveVehicle()}
          onRestProperty={(id) => engineRef.current?.restAtProperty(id)}
          onDecorateProperty={(pid, did) => engineRef.current?.decorateProperty(pid, did)}
          onSetCompanion={(s) => engineRef.current?.setActiveCompanion(s)}
          onUpdateCustomization={(p) => engineRef.current?.updateCustomization(p)}
          onApplyOutfit={(id) => engineRef.current?.applyOutfitPreset(id)}
          onUpdateSettings={(p) => engineRef.current?.updateSettings(p)}
          onUpdatePlayerName={(name) => engineRef.current?.updatePlayerName(name)}
          onSetWeather={(w) => engineRef.current?.setWeather(w)}
          onSetTime={(h) => engineRef.current?.setTimeOfDay(h)}
          onManualSave={() => engineRef.current?.manualSave()}
          onImportSave={handleImportSave}
          onReturnToTitle={() => {
            setSmartMenuOpen(false);
            engineRef.current?.returnToTitle();
          }}
        />
      )}

      {/* Dedicated Full-Screen Character Studio (42 Characters + 32 Free Outfits) */}
      <CharacterStudioModal
        open={characterStudioOpen}
        playerName={saveData.playerName}
        customization={saveData.customization}
        savedCharacters={saveData.savedCharacters || []}
        onClose={() => {
          setCharacterStudioOpen(false);
          if (mode !== 'title') {
            engineRef.current?.setPaused(false);
          }
        }}
        onApply={(nextCustom, nextName) => {
          engineRef.current?.replaceCustomization(nextCustom, nextName);
        }}
        onSaveSlot={(slotName, nextCustom, existingId) => {
          engineRef.current?.replaceCustomization(nextCustom, slotName);
          engineRef.current?.saveCharacterSlot(slotName, existingId);
        }}
        onRenameSlot={(slotId, name) => {
          engineRef.current?.renameCharacterSlot(slotId, name);
        }}
        onDuplicateSlot={(slotId) => {
          engineRef.current?.duplicateCharacterSlot(slotId);
        }}
        onDeleteSlot={(slotId) => {
          engineRef.current?.deleteCharacterSlot(slotId);
        }}
      />

      {/* NPC / Free Venue / Free Home Interaction Modal */}
      {(activeNpc || activeVenueId || activePropertyId) && (
        <InteractionModal
          saveData={saveData}
          npc={activeNpc}
          venueId={activeVenueId}
          propertyId={activePropertyId}
          walkingWithNpcName={hud.walkingWithNpcName}
          onClose={closeAllModals}
          onTrackAdventure={(id) => engineRef.current?.trackAdventure(id)}
          onStartActivity={(t) => engineRef.current?.startActivity(t)}
          onTakeFreeItem={(id, qty) => engineRef.current?.takeFreeItem(id, qty)}
          onSelectVehicle={(specId, col) => engineRef.current?.selectOrCustomizeVehicle(specId, col)}
          onApplyOutfit={(id) => engineRef.current?.applyOutfitPreset(id)}
          onRestProperty={(id) => engineRef.current?.restAtProperty(id)}
          onEnterHomeInterior={(pid) => engineRef.current?.enterHomeInterior(pid)}
          onUpdateHomeCustomization={(pid, partial) => engineRef.current?.updateHomeCustomization(pid, partial)}
          onSaveHomeDesign={(name, pid) => engineRef.current?.saveHomeDesign(name, pid)}
          onApplyHomeDesign={(designId, pid) => engineRef.current?.applyHomeDesign(designId, pid)}
          onDeleteHomeDesign={(designId) => engineRef.current?.deleteHomeDesign(designId)}
          onDecorateProperty={(pid, did) => engineRef.current?.decorateProperty(pid, did)}
          onRemoveDecoration={(pid, idx) => engineRef.current?.removePropertyDecoration(pid, idx)}
          onNpcSocialAction={(npcId, action) => engineRef.current?.performNpcSocialAction(npcId, action)}
          onOpenVenueFromNpc={(vid) => {
            setActiveNpc(null);
            setActiveVenueId(vid);
          }}
          onOpenCreativeExhibit={(tab) => {
            setActiveNpc(null);
            setCreativeExhibitTab(tab);
          }}
        />
      )}

      {/* Jacky Gleeful Experience Centre & Photo Spot Modal */}
      {creativeExhibitTab && (
        <CreativeCentreModal
          initialTab={creativeExhibitTab}
          visitedExhibits={saveData.visitedExhibits}
          onRecordVisit={(id) => engineRef.current?.recordCreativeExhibitVisit(id)}
          onCaptureScreenshot={() => engineRef.current?.captureScreenshotDataUrl() || ''}
          onSetPhotoFraming={(active) => engineRef.current?.setPhotoFraming(active)}
          onClose={closeAllModals}
        />
      )}

      {/* Clean Non-Intrusive Toast Stack */}
      <div className="fixed top-20 right-4 z-50 pointer-events-none flex flex-col gap-2 max-w-[300px]">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2.5 rounded-xl border shadow-xl text-white ${
              t.tone === 'achievement'
                ? 'bg-amber-950/95 border-amber-400/50'
                : t.tone === 'creative'
                  ? 'bg-[#1a0d36]/95 border-purple-400/50'
                  : t.tone === 'reward'
                    ? 'bg-emerald-950/95 border-emerald-400/45'
                    : t.tone === 'warning'
                      ? 'bg-rose-950/95 border-rose-400/45'
                      : 'bg-slate-950/92 border-white/15'
            }`}
          >
            <div className="text-xs font-bold">{t.title}</div>
            {t.subtitle && <div className="text-[11px] text-slate-200/85 mt-0.5">{t.subtitle}</div>}
          </div>
        ))}
      </div>
      {/* Offline Playability Indicator & WebGL Context Recovery */}
      <OfflineIndicator />
      {webglLost && <WebGLRecoveryOverlay onReload={() => window.location.reload()} />}
    </div>
  );
}
