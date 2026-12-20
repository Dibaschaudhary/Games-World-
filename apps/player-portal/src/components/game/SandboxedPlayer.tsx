import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Play, RotateCw } from 'lucide-react';
import { gamesApi } from '../../api/games';
import { useAuth } from '../../hooks/useAuth';
import { PreRollOverlay } from '../ads/PreRollOverlay';
import type { GameDetailData } from '../../types';

interface SandboxedPlayerProps {
  game: GameDetailData;
}

function getSessionId(): string {
  try {
    let existing = window.sessionStorage.getItem('gw_play_session');
    if (!existing) {
      existing = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem('gw_play_session', existing);
    }
    return existing;
  } catch {
    return `sess_${Date.now()}`;
  }
}

export function SandboxedPlayer({ game }: SandboxedPlayerProps) {
  const { user } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [stage, setStage] = useState<'ready' | 'preroll' | 'playing'>('ready');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const playIdRef = useRef<string | null>(null);
  const startedAtRef = useRef<number>(0);

  const gameUrl = game.activeVersion?.entryUrl || game.gameUrl || '';

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Track play duration on unmount or tab close
  useEffect(() => {
    return () => {
      if (playIdRef.current && startedAtRef.current > 0) {
        const seconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
        void gamesApi.endPlay(playIdRef.current, seconds).catch(() => {});
      }
    };
  }, []);

  // postMessage bridge strictly checked against the game CDN origin
  useEffect(() => {
    if (stage !== 'playing') return;
    let allowedOrigin = '';
    try {
      allowedOrigin = new URL(gameUrl).origin;
    } catch {
      allowedOrigin = import.meta.env.VITE_GAMES_CDN_ORIGIN || '';
    }

    const onMessage = (event: MessageEvent) => {
      if (!allowedOrigin || event.origin !== allowedOrigin) return;
      const msg = event.data;
      if (!msg || typeof msg !== 'object' || msg.source !== 'games-world-sdk') return;

      const reply = (payload: Record<string, unknown>) => {
        iframeRef.current?.contentWindow?.postMessage(
          { source: 'games-world-portal', requestId: msg.requestId, ...payload },
          allowedOrigin,
        );
      };

      if (msg.type === 'INIT') {
        reply({ ok: true, user: user ? { id: user.id, username: user.username } : null });
      } else if (msg.type === 'GET_USER') {
        reply({ ok: true, user: user ? { id: user.id, username: user.username } : null });
      } else if (msg.type === 'GAME_START') {
        reply({ ok: true });
      } else if (msg.type === 'GAME_END') {
        if (playIdRef.current && startedAtRef.current > 0) {
          const seconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
          void gamesApi.endPlay(playIdRef.current, seconds).catch(() => {});
        }
        reply({ ok: true });
      } else if (msg.type === 'SHOW_AD') {
        reply({ ok: true, shown: true, placement: msg.placement || 'midroll' });
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [gameUrl, stage, user]);

  const startPlaying = async () => {
    setStage('playing');
    startedAtRef.current = Date.now();
    const isMobile = /android|iphone|ipad|ipod/i.test(navigator.userAgent);
    try {
      const res = await gamesApi.startPlay({
        gameId: game.id,
        sessionId: getSessionId(),
        deviceType: isMobile ? 'mobile' : 'desktop',
      });
      playIdRef.current = res.playId;
    } catch {
      // Allow playing even if play telemetry request fails
    }
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await containerRef.current.requestFullscreen();
    } catch {
      // Fullscreen unsupported on some mobile browsers
    }
  };

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        className="relative w-full aspect-video bg-slate-950 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800"
      >
        {stage === 'ready' ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <img
              src={game.coverImageUrl || game.thumbnailUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-35 blur-sm"
            />
            <div className="relative z-10 flex flex-col items-center gap-4">
              <img
                src={game.thumbnailUrl}
                alt={game.title}
                referrerPolicy="no-referrer"
                className="w-24 h-24 rounded-2xl object-cover shadow-xl border border-white/20"
              />
              <h2 className="text-xl sm:text-2xl font-bold text-white">{game.title}</h2>
              <button
                type="button"
                onClick={() => setStage('preroll')}
                className="min-h-[48px] px-7 py-3 inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-lg transition-colors"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Play Now</span>
              </button>
            </div>
          </div>
        ) : null}

        {stage === 'preroll' ? (
          <PreRollOverlay gameTitle={game.title} onComplete={() => void startPlaying()} />
        ) : null}

        {stage === 'playing' && gameUrl ? (
          <iframe
            ref={iframeRef}
            title={game.title}
            src={gameUrl}
            // Strict sandbox: intentionally omits allow-top-navigation so uploaded games cannot hijack the browser tab.
            sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-forms"
            allow="autoplay; fullscreen; gamepad; clipboard-write"
            allowFullScreen
            className="w-full h-full border-0 bg-black"
          />
        ) : null}
      </div>

      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          {game.orientation === 'LANDSCAPE' ? (
            <span className="inline-flex items-center gap-1.5 sm:hidden text-amber-700 dark:text-amber-400">
              <RotateCw className="w-3.5 h-3.5" />
              <span>Rotate phone sideways for best view</span>
            </span>
          ) : null}
          <span className="hidden sm:inline">
            Version {game.activeVersion?.versionNumber || game.version}
          </span>
        </div>

        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          className="min-h-[40px] px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
        </button>
      </div>
    </div>
  );
}
