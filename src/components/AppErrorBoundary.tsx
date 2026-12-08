import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { GAME_MOTTO } from '../data/worldData';

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering issue occurred.',
    };
  }

  componentDidCatch(_error: Error) {
    // Error captured cleanly by boundary UI without leaking stack traces to players
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-screen bg-[#0b101b] text-white flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl bg-slate-950/95 border border-white/12 p-6 text-center shadow-2xl">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center text-rose-300">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="mt-4 font-display font-bold text-2xl">Gleeful World Needs a Fresh Reload</h1>
            <p className="mt-2 text-xs text-slate-300 leading-relaxed">
              Your local world save is safely stored. Reload to jump straight back into your adventure.
            </p>
            {this.state.errorMessage && (
              <div className="mt-3 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-[11px] text-slate-400 break-words">
                {this.state.errorMessage}
              </div>
            )}
            <button
              onClick={() => window.location.reload()}
              className="mt-5 w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Gleeful World
            </button>
            <p className="mt-4 text-[11px] text-slate-500">{GAME_MOTTO}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const WebGLRecoveryOverlay: React.FC<{ onReload: () => void }> = ({ onReload }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-950/88 text-white">
    <div className="w-full max-w-sm rounded-2xl bg-slate-950 border border-amber-400/35 p-6 text-center shadow-2xl">
      <h2 className="font-display font-bold text-xl text-amber-200">3D Graphics Paused</h2>
      <p className="mt-2 text-xs text-slate-300 leading-relaxed">
        Your device temporarily reset the 3D graphics context. Waiting to restore automatically, or tap below to reload
        instantly with your saved world intact.
      </p>
      <button
        onClick={onReload}
        className="mt-4 w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Restore World Now
      </button>
    </div>
  </div>
);
