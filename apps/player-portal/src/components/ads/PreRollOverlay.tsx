import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';

interface PreRollOverlayProps {
  gameTitle: string;
  onComplete: () => void;
  durationSec?: number;
}

export function PreRollOverlay({ gameTitle, onComplete, durationSec = 4 }: PreRollOverlayProps) {
  const [remaining, setRemaining] = useState(durationSec);

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = window.setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [remaining]);

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/95 text-white p-6 text-center space-y-4">
      <p className="text-xs text-slate-400">Sponsored break · Pre-roll slot</p>
      <p className="text-lg font-semibold max-w-md">
        {gameTitle} loads right after this short pause.
      </p>
      <div className="w-full max-w-xs h-1.5 rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-indigo-500 transition-all duration-700"
          style={{ width: `${((durationSec - remaining) / durationSec) * 100}%` }}
        />
      </div>
      <button
        type="button"
        onClick={onComplete}
        disabled={remaining > 0}
        className={`min-h-[42px] px-5 py-2 inline-flex items-center gap-2 rounded-lg text-sm font-medium transition-colors ${
          remaining > 0
            ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
        }`}
      >
        <Play className="w-4 h-4" />
        <span>{remaining > 0 ? `Play in ${remaining}s` : 'Play Game'}</span>
      </button>
    </div>
  );
}
