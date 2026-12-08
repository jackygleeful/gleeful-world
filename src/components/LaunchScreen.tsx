import React, { useEffect, useState } from 'react';
import { GAME_MOTTO } from '../data/worldData';

interface LaunchScreenProps {
  ready: boolean;
}

const APP_ICON_SRC = '/src/assets/images/gleeful_world_icon_1796497137537.jpg';

export const LaunchScreen: React.FC<LaunchScreenProps> = ({ ready }) => {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  const [progress, setProgress] = useState(28);
  const [iconError, setIconError] = useState(false);

  useEffect(() => {
    const step1 = window.setTimeout(() => setProgress((p) => Math.max(p, 64)), 140);
    const step2 = window.setTimeout(() => setProgress((p) => Math.max(p, 88)), 340);
    return () => {
      clearTimeout(step1);
      clearTimeout(step2);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    setProgress(100);
    const startFade = window.setTimeout(() => setFading(true), 240);
    const hide = window.setTimeout(() => setVisible(false), 680);
    return () => {
      clearTimeout(startFade);
      clearTimeout(hide);
    };
  }, [ready]);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 bg-[#0b101b] text-white transition-opacity duration-400 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="w-full max-w-md flex flex-col items-center text-center">
        {/* Gleeful World Branded App Emblem */}
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl overflow-hidden border-2 border-purple-400/50 shadow-2xl bg-[#170b3b] flex items-center justify-center">
          {!iconError ? (
            <img
              src={APP_ICON_SRC}
              alt="Gleeful World App Icon"
              onError={() => setIconError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="font-display font-extrabold text-3xl text-amber-300">GW</span>
          )}
        </div>

        <div className="mt-5 text-[11px] uppercase tracking-[0.26em] text-sky-400 font-semibold">
          Gleeful Studios Presents
        </div>

        <h1 className="mt-1.5 font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
          Gleeful World
        </h1>

        <p className="mt-2.5 text-sm text-slate-200 font-medium leading-relaxed">{GAME_MOTTO}</p>

        {/* Smooth Launch Progress Bar */}
        <div className="mt-7 w-full max-w-xs">
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-400 via-purple-400 to-amber-300 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
            <span>{ready ? 'Open World Ready' : 'Building Six Sunlit Regions...'}</span>
            <span className="font-mono-num text-slate-300">{progress}%</span>
          </div>
        </div>

        <div className="mt-8 text-[11px] text-slate-500">
          Created by Jacky Gleeful · 100% Free Open-World Sandbox
        </div>
      </div>
    </div>
  );
};
