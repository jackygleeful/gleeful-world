import React, { useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Disc3,
  Download,
  ExternalLink,
  Film,
  Globe,
  Headphones,
  Play,
  Sparkles,
  Tv,
  User,
  Video,
  X,
} from 'lucide-react';
import { GAME_MOTTO, OFFICIAL_JACKY_URL } from '../data/worldData';
import { audioEngine } from '../systems/audioSystem';
import { CreativeExhibitTab } from '../types/game';

interface CreativeCentreModalProps {
  initialTab: CreativeExhibitTab;
  visitedExhibits: string[];
  onRecordVisit: (exhibitId: string) => void;
  onCaptureScreenshot: () => string;
  onSetPhotoFraming: (active: boolean) => void;
  onClose: () => void;
}

const RECORDS_SHOWCASE = [
  { idx: 0, title: 'Sunlit Boulevard', mood: 'Warm Daytime City Cruise', duration: 'Original Instrumental' },
  { idx: 1, title: 'Coastal Horizon', mood: 'Breezy Oceanfront Melodies', duration: 'Original Instrumental' },
  { idx: 2, title: 'Golden Hour Cruise', mood: 'Cinematic Sunset & Twilight', duration: 'Original Instrumental' },
  { idx: 3, title: 'Velocity Pulse', mood: 'Upbeat Open-Road Groove', duration: 'Original Instrumental' },
  { idx: 4, title: 'Emerald Valley Drift', mood: 'Peaceful Countryside Journey', duration: 'Original Instrumental' },
  { idx: 5, title: 'Midnight Skyline', mood: 'Velvet Night City Lights', duration: 'Original Instrumental' },
];

const STUDIOS_SECTIONS = [
  {
    id: 'movies',
    title: 'Movies & Short Films',
    icon: Film,
    summary: 'Cinematic visual stories crafted to spark emotion, wonder, and imagination across every genre.',
    detail: 'From heartfelt journeys to visually vibrant concept reels, Gleeful Studios brings screen storytelling to life.',
  },
  {
    id: 'storytelling',
    title: 'Original Storytelling',
    icon: Sparkles,
    summary: 'Memorable worlds, original characters, and uplifting narratives built for curious minds.',
    detail: 'Every universe starts with a single spark—Gleeful World itself was born from the love of free-living stories.',
  },
  {
    id: 'cartoons',
    title: 'Cartoons & Animation',
    icon: Tv,
    summary: 'Playful animated adventures brimming with expressive characters, color, and humor.',
    detail: 'Stylized worlds designed to make audiences smile at any age.',
  },
  {
    id: 'vlogs',
    title: 'Creator Vlogs & Behind the Scenes',
    icon: Video,
    summary: 'Real creative journeys, studio sessions, music production notes, and everyday inspiration.',
    detail: 'Step behind the microphone and camera to see how ideas evolve into finished projects.',
  },
  {
    id: 'edutainment',
    title: 'Educational Entertainment',
    icon: Globe,
    summary: 'Blending curiosity, learning, and fun so discovering new ideas always feels like an adventure.',
    detail: 'Interactive concepts that inspire creativity, music appreciation, and exploration.',
  },
];

export const CreativeCentreModal: React.FC<CreativeCentreModalProps> = ({
  initialTab,
  visitedExhibits,
  onRecordVisit,
  onCaptureScreenshot,
  onSetPhotoFraming,
  onClose,
}) => {
  const [tab, setTab] = useState<CreativeExhibitTab>(initialTab);
  const [selectedStudioId, setSelectedStudioId] = useState(STUDIOS_SECTIONS[0].id);
  const [playingTrackIdx, setPlayingTrackIdx] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);

  const switchTab = (next: CreativeExhibitTab) => {
    setTab(next);
    onSetPhotoFraming(next === 'photo');
    onRecordVisit(`exhibit_${next}`);
    audioEngine.playSfx('click');
  };

  const handleClose = () => {
    onSetPhotoFraming(false);
    onClose();
  };

  const handlePreviewTrack = (idx: number) => {
    setPlayingTrackIdx(idx);
    audioEngine.previewRecordTrack(idx);
    onRecordVisit('exhibit_records');
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(OFFICIAL_JACKY_URL).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSnapPhoto = () => {
    audioEngine.playSfx('spark');
    onRecordVisit('photo_spot');
    const url = onCaptureScreenshot();
    if (url) setPhotoPreviewUrl(url);
  };

  const handleDownloadPhoto = () => {
    if (!photoPreviewUrl) return;
    const a = document.createElement('a');
    a.href = photoPreviewUrl;
    a.download = 'jacky-gleeful-world-photo.png';
    a.click();
  };

  const selectedStudio = STUDIOS_SECTIONS.find((s) => s.id === selectedStudioId) || STUDIOS_SECTIONS[0];

  // Photo Spot overlay keeps the 3D scene clearly visible in the center!
  if (tab === 'photo') {
    return (
      <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
        <div className="pointer-events-auto flex items-center justify-between bg-[#120b24]/94 border border-purple-400/30 rounded-xl px-4 py-3 text-white shadow-2xl max-w-2xl mx-auto w-full">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-purple-300 font-semibold">
              Jacky Gleeful World · Photo Landmark
            </div>
            <div className="font-display font-bold text-base">
              Snap Your In-Game Memory
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => switchTab('jacky')}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium cursor-pointer"
            >
              Centre Exhibits
            </button>
            <button
              onClick={handleClose}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
              aria-label="Close photo spot"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clean framing corner brackets */}
        <div className="flex-1 flex items-center justify-center">
          {photoPreviewUrl && (
            <div className="pointer-events-auto bg-[#120b24]/96 border border-purple-400/40 rounded-2xl p-3 shadow-2xl max-w-lg w-full">
              <img
                src={photoPreviewUrl}
                alt="Jacky Gleeful World Snapshot"
                className="w-full rounded-xl border border-white/10"
              />
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-xs text-purple-200 font-medium">
                  JACKY GLEEFUL WORLD · {GAME_MOTTO}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPhotoPreviewUrl(null)}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white cursor-pointer"
                  >
                    Retake
                  </button>
                  <button
                    onClick={handleDownloadPhoto}
                    className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Save PNG
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex items-center justify-center gap-3 pb-2">
          <button
            onClick={handleSnapPhoto}
            className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm shadow-xl flex items-center gap-2 border border-purple-300/40 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            Snap Screenshot
          </button>
          <a
            href={OFFICIAL_JACKY_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onRecordVisit('exhibit_website')}
            className="px-4 py-3 rounded-xl bg-[#120b24]/94 hover:bg-purple-950 border border-purple-400/35 text-purple-100 text-xs font-semibold flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Official Website
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70">
      <div className="w-full max-w-4xl max-h-[90vh] bg-[#120b24] border border-purple-400/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-white">
        {/* Header */}
        <div className="px-6 py-4 border-b border-purple-300/15 bg-gradient-to-r from-[#241145] via-[#1b0e36] to-[#120b24] flex items-center justify-between gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.22em] text-purple-300 font-semibold">
              Jacky Gleeful Creative World · Experience Centre
            </div>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-white mt-0.5">
              JACKY GLEEFUL WORLD
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer"
            aria-label="Close Experience Centre"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 py-2.5 border-b border-white/10 bg-[#0e081c] flex flex-wrap gap-1.5">
          {[
            { id: 'jacky' as const, label: 'Discover Jacky Gleeful', icon: User },
            { id: 'records' as const, label: 'Gleeful Records', icon: Disc3 },
            { id: 'studios' as const, label: 'Gleeful Studios', icon: Film },
            { id: 'website' as const, label: 'Official Website', icon: Globe },
            { id: 'photo' as const, label: 'Photo Spot', icon: Camera },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => switchTab(item.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-purple-600 text-white'
                    : 'bg-white/[0.06] text-purple-100/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto sleek-scroll p-6 space-y-5">
          {tab === 'jacky' && (
            <>
              <div className="p-5 rounded-xl bg-gradient-to-br from-purple-900/60 to-indigo-950/70 border border-purple-400/25 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                <div className="w-16 h-16 rounded-2xl bg-purple-600/30 border border-purple-300/40 flex items-center justify-center shrink-0">
                  <Sparkles className="w-8 h-8 text-amber-300" />
                </div>
                <div className="flex-1">
                  <div className="text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold">
                    Creator Spotlight
                  </div>
                  <h3 className="font-display font-bold text-2xl text-white mt-0.5">JACKY GLEEFUL</h3>
                  <div className="text-sm text-purple-200 font-medium mt-0.5">
                    Artist | Music Producer | Content Creator
                  </div>
                  <p className="text-sm text-slate-200/90 mt-3 leading-relaxed">
                    Welcome to Jacky Gleeful Creative World—the creative heart of Gleeful World. Explore original
                    music from Gleeful Records, discover storytelling and entertainment from Gleeful Studios, and
                    experience a world built around imagination and complete freedom.
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-white/[0.05] border border-white/10">
                  <div className="text-xs font-bold uppercase tracking-wider text-purple-300">GLEEFUL RECORDS</div>
                  <div className="text-sm font-semibold text-white mt-1">
                    Original Sounds. Unique Melodies. Music That Connects.
                  </div>
                  <button
                    onClick={() => switchTab('records')}
                    className="mt-3 px-3.5 py-2 rounded-lg bg-purple-600/80 hover:bg-purple-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    Enter Gleeful Records Pavilion →
                  </button>
                </div>
                <div className="p-4 rounded-xl bg-white/[0.05] border border-white/10">
                  <div className="text-xs font-bold uppercase tracking-wider text-sky-300">GLEEFUL STUDIOS</div>
                  <div className="text-sm font-semibold text-white mt-1">
                    Stories. Entertainment. Imagination. Creativity Without Limits.
                  </div>
                  <button
                    onClick={() => switchTab('studios')}
                    className="mt-3 px-3.5 py-2 rounded-lg bg-sky-600/80 hover:bg-sky-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    Enter Gleeful Studios Pavilion →
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-purple-950/60 border border-purple-400/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs uppercase tracking-wider text-purple-300 font-semibold">
                    Official Creator Website
                  </div>
                  <div className="text-sm text-white font-mono mt-0.5">{OFFICIAL_JACKY_URL}</div>
                </div>
                <a
                  href={OFFICIAL_JACKY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onRecordVisit('exhibit_website')}
                  className="px-4 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  VISIT JACKY GLEEFUL OFFICIAL WEBSITE
                </a>
              </div>
            </>
          )}

          {tab === 'records' && (
            <>
              <div className="p-5 rounded-xl bg-gradient-to-r from-purple-900/60 to-fuchsia-950/50 border border-purple-400/25">
                <div className="flex items-center gap-2 text-purple-300 text-xs font-bold uppercase tracking-wider">
                  <Headphones className="w-4 h-4" />
                  GLEEFUL RECORDS · Music Discovery Area
                </div>
                <h3 className="font-display font-bold text-xl text-white mt-1">
                  Original Sounds. Unique Melodies. Music That Connects.
                </h3>
                <p className="text-xs sm:text-sm text-purple-100/80 mt-2">
                  Preview original Gleeful World instrumental tracks right here at the listening deck, or hop in any
                  vehicle to hear the full Automatic Driving Music soundtrack rotate smoothly as you cruise.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {RECORDS_SHOWCASE.map((tr) => {
                  const isPlaying = playingTrackIdx === tr.idx;
                  return (
                    <div
                      key={tr.title}
                      className={`p-4 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                        isPlaying
                          ? 'bg-purple-600/25 border-purple-400/60'
                          : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.07]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-purple-600/30 border border-purple-300/30 flex items-center justify-center shrink-0">
                          <Disc3 className={`w-5 h-5 text-purple-200 ${isPlaying ? 'animate-spin' : ''}`} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">{tr.title}</div>
                          <div className="text-xs text-purple-200/75 truncate">{tr.mood}</div>
                        </div>
                      </div>
                      <button
                        onClick={() => handlePreviewTrack(tr.idx)}
                        className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        Preview
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-white/[0.04] border border-white/10">
                <div className="text-xs text-slate-300">
                  Discover official Gleeful Records releases, artist notes, and updates online:
                </div>
                <a
                  href={OFFICIAL_JACKY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onRecordVisit('exhibit_website')}
                  className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Official Gleeful Records Presence
                </a>
              </div>
            </>
          )}

          {tab === 'studios' && (
            <>
              <div className="p-5 rounded-xl bg-gradient-to-r from-indigo-950/75 to-sky-950/60 border border-sky-400/25">
                <div className="text-sky-300 text-xs font-bold uppercase tracking-wider">
                  GLEEFUL STUDIOS · Creative Entertainment Showcase
                </div>
                <h3 className="font-display font-bold text-xl text-white mt-1">
                  Stories. Entertainment. Imagination. Creativity Without Limits.
                </h3>
                <p className="text-xs sm:text-sm text-slate-200/85 mt-2">
                  Explore the creative pillars behind Gleeful Studios—spanning movies, storytelling, cartoons, vlogs,
                  educational entertainment, and interactive open-world adventures.
                </p>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  {STUDIOS_SECTIONS.map((sec) => {
                    const Icon = sec.icon;
                    const active = sec.id === selectedStudioId;
                    return (
                      <button
                        key={sec.id}
                        onClick={() => {
                          setSelectedStudioId(sec.id);
                          onRecordVisit('exhibit_studios');
                          audioEngine.playSfx('click');
                        }}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-500/20 border-sky-400/50 text-white'
                            : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/[0.08]'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-sky-300 shrink-0" />
                        {sec.title}
                      </button>
                    );
                  })}
                </div>
                <div className="sm:col-span-2 p-5 rounded-xl bg-white/[0.05] border border-white/10 flex flex-col justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-sky-300 font-semibold">
                      Featured Exhibit
                    </div>
                    <h4 className="font-display font-bold text-lg text-white mt-1">{selectedStudio.title}</h4>
                    <p className="text-sm text-slate-200 mt-2 leading-relaxed">{selectedStudio.summary}</p>
                    <p className="text-xs text-slate-400 mt-3 leading-relaxed">{selectedStudio.detail}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="text-xs text-purple-200/80">Presented by Gleeful Studios</span>
                    <a
                      href={OFFICIAL_JACKY_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onRecordVisit('exhibit_website')}
                      className="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Explore Projects Online
                    </a>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'website' && (
            <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-900/55 via-[#1a0f36] to-indigo-950/75 border border-purple-400/35 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-purple-600/30 border border-purple-300/40 flex items-center justify-center">
                <Globe className="w-7 h-7 text-amber-300" />
              </div>
              <div>
                <div className="text-xs uppercase tracking-[0.2em] text-purple-300 font-semibold">
                  Official Information Terminal
                </div>
                <h3 className="font-display font-bold text-2xl text-white mt-1">
                  VISIT JACKY GLEEFUL OFFICIAL WEBSITE
                </h3>
                <p className="text-sm text-slate-200/85 max-w-lg mx-auto mt-2">
                  Open Jacky Gleeful’s official site in your browser to explore music releases, Gleeful Records,
                  Gleeful Studios creative projects, and official updates.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-black/35 border border-white/15 font-mono text-xs sm:text-sm text-sky-300">
                {OFFICIAL_JACKY_URL}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <a
                  href={OFFICIAL_JACKY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onRecordVisit('exhibit_website')}
                  className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-lg"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open Official Website
                </a>
                <button
                  onClick={handleCopyLink}
                  className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  {copiedLink ? 'Link Copied' : 'Copy URL'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Motto & Exhibit Visit Counter */}
        <div className="px-6 py-3 border-t border-white/10 bg-[#0d071a] flex flex-wrap items-center justify-between gap-2 text-xs text-purple-200/75">
          <span>
            <strong className="text-white">GLEEFUL WORLD</strong> · {GAME_MOTTO}
          </span>
          <span className="font-mono-num text-purple-300">
            Exhibits Discovered: {Math.min(visitedExhibits.length, 4)} / 4
          </span>
        </div>
      </div>
    </div>
  );
};
