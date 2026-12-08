import React, { useState } from 'react';
import { CheckCircle2, Download, Share } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false, className = '' }) => {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSHint, setShowIOSHint] = useState(false);

  if (isInstalled) {
    if (compact) return null;
    return (
      <div
        className={`flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/12 border border-emerald-400/30 text-emerald-300 text-xs font-medium ${className}`}
      >
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>Installed as Standalone App</span>
      </div>
    );
  }

  if (canInstall) {
    return (
      <button
        onClick={() => {
          void promptInstall();
        }}
        className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition-colors cursor-pointer ${className}`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{compact ? 'Install App' : 'Install Gleeful World App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <div className={className}>
        <button
          onClick={() => setShowIOSHint((v) => !v)}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
        >
          <Share className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>Install on Home Screen</span>
        </button>
        {showIOSHint && (
          <p className="mt-2 text-[11px] text-slate-300 bg-slate-900/95 border border-white/10 rounded-lg p-2.5">
            Tap the browser Share icon, then choose <strong className="text-white">Add to Home Screen</strong> to play
            Gleeful World full-screen offline.
          </p>
        )}
      </div>
    );
  }

  return null;
};
