import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { FolderTreeExplorer } from './components/FolderTreeExplorer';
import { SchemaExplorer } from './components/SchemaExplorer';
import { SchemaCodeViewer } from './components/SchemaCodeViewer';
import { StageRoadmap } from './components/StageRoadmap';

type ActiveTab = 'folders' | 'tables' | 'schema' | 'roadmap';

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'folders', label: 'Folders' },
  { id: 'tables', label: 'Tables' },
  { id: 'schema', label: 'Schema File' },
  { id: 'roadmap', label: 'Roadmap' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('folders');
  const [highlightModel, setHighlightModel] = useState<string | null>(null);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('gamesworld-theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem('gamesworld-theme', isDark ? 'dark' : 'light');
    } catch {
      // Storage unavailable
    }
  }, [isDark]);

  const handleJumpToCode = (modelName: string) => {
    setHighlightModel(modelName);
    setActiveTab('schema');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar Contract: single row, 3 zones */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('folders');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            Games World
          </a>

          <nav aria-label="Blueprint sections" className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-indigo-600 dark:text-indigo-400 border-indigo-600 dark:border-indigo-400'
                      : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-h-[40px] px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </header>

      <main id="top" className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {/* Intro / Hero Summary */}
        <section className="space-y-4">
          <div className="space-y-2 max-w-3xl">
            <h1
              className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              HTML5 Game Platform Blueprint: All 10 Stages Complete
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              The entire <strong className="font-semibold text-slate-900 dark:text-white">Games World</strong> monorepo is complete — database schema, Express API, all three portals, JavaScript Game SDK, Docker Compose, Nginx configs, deployment guides, and final launch pack are saved in your workspace.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-2">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Apps & Services</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">4</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">3 portals · 1 shared API</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Database Tables</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">25</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">PostgreSQL + Prisma</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Schema Enums</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">14</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Roles · statuses · ads</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Stage Progress</p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">10 / 10</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Ready for launch</p>
            </div>
          </div>

          {/* Mobile segmented switcher (only visible below md) */}
          <div
            role="tablist"
            aria-label="Blueprint view switcher"
            className="md:hidden grid grid-cols-4 gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-lg"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[40px] px-2 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Step View */}
        {activeTab === 'folders' ? <FolderTreeExplorer /> : null}
        {activeTab === 'tables' ? <SchemaExplorer onJumpToCode={handleJumpToCode} /> : null}
        {activeTab === 'schema' ? (
          <SchemaCodeViewer
            highlightModel={highlightModel}
            onClearHighlight={() => setHighlightModel(null)}
          />
        ) : null}
        {activeTab === 'roadmap' ? <StageRoadmap /> : null}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-6 mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Games World · All 10 Stages Complete</span>
          <span>Saved: /database/ · /server/ · /apps/* · /packages/sdk/ · /infra/ · /docs/</span>
        </div>
      </footer>
    </div>
  );
}
