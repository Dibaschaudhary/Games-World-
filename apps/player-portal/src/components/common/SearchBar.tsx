import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { gamesApi } from '../../api/games';

export function SearchBar({ initialQuery = '' }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [debounced, setDebounced] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 200);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const { data } = useQuery({
    queryKey: ['autocomplete', debounced],
    queryFn: () => gamesApi.autocomplete(debounced),
    enabled: debounced.length >= 2 && open,
    staleTime: 30_000,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setOpen(false);
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  const hasResults =
    Boolean(data) &&
    (data!.games.length > 0 || data!.categories.length > 0 || data!.tags.length > 0);

  return (
    <div ref={wrapperRef} className="relative w-full max-w-md">
      <form onSubmit={handleSubmit} role="search">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Search games, genres, tags..."
          aria-label="Search Games World"
          className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </form>

      {open && debounced.length >= 2 && hasResults ? (
        <div className="absolute left-0 right-0 mt-1.5 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
          {data!.games.length > 0 ? (
            <div className="p-1.5">
              <p className="px-2.5 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Games
              </p>
              {data!.games.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate(`/game/${g.slug}`);
                  }}
                  className="w-full px-2.5 py-2 flex items-center gap-2.5 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <img
                    src={g.thumbnailUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded object-cover bg-slate-200 dark:bg-slate-800 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {g.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {g.category.name}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : null}

          {data!.categories.length > 0 || data!.tags.length > 0 ? (
            <div className="p-2.5 flex flex-wrap gap-3 text-xs">
              {data!.categories.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate(`/category/${c.slug}`);
                  }}
                  className="text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  {c.name}
                </button>
              ))}
              {data!.tags.map((t) => (
                <button
                  key={t.slug}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate(`/tag/${t.slug}`);
                  }}
                  className="text-slate-600 dark:text-slate-300 hover:underline"
                >
                  #{t.name}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
