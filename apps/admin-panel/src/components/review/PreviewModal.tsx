import { useEffect } from 'react';
import { ExternalLink, ShieldAlert, X } from 'lucide-react';
import type { ReviewGameItem } from '../../types';

interface PreviewModalProps {
  game: ReviewGameItem;
  onClose: () => void;
}

export function PreviewModal({ game, onClose }: PreviewModalProps) {
  const previewUrl = game.activeVersion?.entryUrl || game.gameUrl || '';
  const isSafeUrl = previewUrl.startsWith('https://') || previewUrl.startsWith('http://');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${game.title}`}
    >
      <div className="flex flex-col w-full max-w-5xl max-h-[92vh] rounded-2xl border border-zinc-700 bg-zinc-900 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-zinc-800 bg-zinc-950">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-white truncate">
              Sandboxed preview: {game.title} (v{game.version})
            </h2>
            <p className="text-[11px] text-zinc-400 truncate">
              {game.width} × {game.height} · {game.orientation.toLowerCase()} ·{' '}
              {game.developer.developerProfile?.studioName || game.developer.username}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isSafeUrl && (
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Open raw</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800"
              aria-label="Close preview"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-black flex items-center justify-center min-h-[360px] sm:min-h-[520px]">
          {isSafeUrl ? (
            <iframe
              src={previewUrl}
              title={`Preview of ${game.title}`}
              className="w-full h-[65vh] border-0"
              sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="text-center p-8 text-zinc-400 space-y-2">
              <ShieldAlert className="h-8 w-8 mx-auto text-amber-400" />
              <p className="text-sm font-medium text-zinc-200">No playable build URL available</p>
              <p className="text-xs">This submission does not have a valid hosted entry URL yet.</p>
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-zinc-800 bg-zinc-950 text-[11px] text-zinc-400 flex flex-wrap items-center justify-between gap-2">
          <span>
            Sandbox omits <code className="font-mono text-zinc-200">allow-top-navigation</code> and{' '}
            <code className="font-mono text-zinc-200">allow-popups</code> during moderation.
          </span>
          {game.usesSdk && <span className="text-indigo-400 font-medium">Uses GamesWorld SDK</span>}
        </div>
      </div>
    </div>
  );
}
