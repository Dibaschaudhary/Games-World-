import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Gamepad2,
  LogOut,
  MailWarning,
  Menu,
  Moon,
  Sun,
  UploadCloud,
  UserCircle2,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { devApi } from '../../api/dev';
import { StudioLogo } from '../common/StudioLogo';
import { NotificationBell } from './NotificationBell';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: BarChart3, end: true },
  { to: '/games', label: 'My Games', icon: Gamepad2 },
  { to: '/upload', label: 'Upload Game', icon: UploadCloud },
  { to: '/earnings', label: 'Earnings', icon: Wallet },
  { to: '/profile', label: 'Studio Profile', icon: UserCircle2 },
  { to: '/docs', label: 'SDK Docs', icon: BookOpen },
];

export function StudioLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [resendMessage, setResendMessage] = useState('');

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  const handleResend = async () => {
    setResendState('sending');
    setResendMessage('');
    try {
      await devApi.resendVerification();
      setResendState('sent');
      setResendMessage('Verification email sent. Check your inbox.');
    } catch (err) {
      setResendState('error');
      setResendMessage(err instanceof Error ? err.message : 'Could not resend verification email.');
    }
  };

  const renderLinks = (onSelect?: () => void) => (
    <nav className="flex flex-col gap-1 px-3 py-4" aria-label="Studio navigation">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onSelect}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
              isActive
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 sticky top-0 h-screen">
        <div className="flex h-16 items-center px-5 border-b border-zinc-200 dark:border-zinc-800">
          <StudioLogo />
        </div>
        <div className="flex-1 overflow-y-auto">{renderLinks()}</div>
        <div className="border-t border-zinc-200 dark:border-zinc-800 p-4">
          <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
            {user?.displayName || user?.username}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">{user?.email}</p>
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/60"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 h-full">
            <div className="flex h-16 items-center justify-between px-4 border-b border-zinc-200 dark:border-zinc-800">
              <StudioLogo />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderLinks(() => setDrawerOpen(false))}
            </div>
            <div className="border-t border-zinc-200 dark:border-zinc-800 p-4">
              <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                {user?.displayName || user?.username}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                {user?.email}
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <StudioLogo />
            </div>
            <span className="hidden lg:inline text-sm font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
              Developer Studio
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <NotificationBell />
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {user && !user.emailVerified && (
          <div className="border-b border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-4 sm:px-6 py-2.5">
            <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-center gap-2">
                <MailWarning className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Verify your email address before submitting games for review.
                  {resendMessage && <span className="ml-1 font-medium">{resendMessage}</span>}
                </span>
              </div>
              <button
                type="button"
                onClick={handleResend}
                disabled={resendState === 'sending' || resendState === 'sent'}
                className="font-semibold text-amber-900 dark:text-amber-100 underline underline-offset-2 hover:opacity-80 disabled:opacity-50 whitespace-nowrap"
              >
                {resendState === 'sending'
                  ? 'Sending...'
                  : resendState === 'sent'
                    ? 'Email sent'
                    : 'Resend email'}
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
