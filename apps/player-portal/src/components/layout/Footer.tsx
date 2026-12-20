import { Link } from 'react-router-dom';
import { GamesWorldLogo } from '../common/GamesWorldLogo';
import { PWAInstallButton } from '../common/PWAInstallButton';

export function Footer() {
  const devPortalUrl = import.meta.env.VITE_DEV_PORTAL_URL || 'http://localhost:3002';

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 mt-14 py-10 bg-white dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <GamesWorldLogo size={24} />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Free instant HTML5 browser games on desktop and mobile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
          <Link to="/legal/terms" className="hover:text-slate-900 dark:hover:text-white">
            Terms
          </Link>
          <Link to="/legal/privacy" className="hover:text-slate-900 dark:hover:text-white">
            Privacy
          </Link>
          <Link to="/legal/dmca" className="hover:text-slate-900 dark:hover:text-white">
            DMCA
          </Link>
          <Link to="/legal/developer-agreement" className="hover:text-slate-900 dark:hover:text-white">
            Developers
          </Link>
          <a
            href={devPortalUrl}
            target="_blank"
            rel="noreferrer"
            className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
          >
            Submit a Game
          </a>
          <PWAInstallButton />
        </div>
      </div>
    </footer>
  );
}
