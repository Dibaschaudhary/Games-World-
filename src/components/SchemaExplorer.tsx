import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { SCHEMA_GROUPS, SCHEMA_TIPS, TABLE_DOCS, type SchemaGroup } from '../data/schemaDocs';

interface SchemaExplorerProps {
  onJumpToCode: (modelName: string) => void;
}

export function SchemaExplorer({ onJumpToCode }: SchemaExplorerProps) {
  const [group, setGroup] = useState<SchemaGroup>('All');
  const [query, setQuery] = useState('');
  const [openTable, setOpenTable] = useState<string>('Game');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TABLE_DOCS.filter((t) => {
      const groupOk = group === 'All' || t.group === group;
      if (!groupOk) return false;
      if (!q) return true;
      return (
        t.model.toLowerCase().includes(q) ||
        t.tableName.toLowerCase().includes(q) ||
        t.purpose.toLowerCase().includes(q) ||
        t.columns.some((c) => c.name.toLowerCase().includes(q) || c.note.toLowerCase().includes(q))
      );
    });
  }, [group, query]);

  return (
    <section aria-labelledby="step-2-heading" className="space-y-8">
      <div className="space-y-2 max-w-2xl">
        <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Step 2 of 10</p>
        <h2 id="step-2-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Shared PostgreSQL Database
        </h2>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          All three portals share one Prisma schema with 25 models and 14 enums. Tap any table to see its columns, connections, and a plain-English explanation.
        </p>
      </div>

      {/* Compact key design decisions strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {SCHEMA_TIPS.map((tip) => (
          <div
            key={tip.title}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1.5"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{tip.title}</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{tip.body}</p>
          </div>
        ))}
      </div>

      {/* Filter bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Database table groups"
          className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-lg overflow-x-auto code-scroll"
        >
          {SCHEMA_GROUPS.map((item) => {
            const active = group === item;
            const count =
              item === 'All' ? TABLE_DOCS.length : TABLE_DOCS.filter((t) => t.group === item).length;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setGroup(item)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item} <span className="text-slate-400 dark:text-slate-500">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative md:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tables or fields..."
            aria-label="Search database tables"
            className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Expandable table list */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
        {filtered.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No tables match “{query}”.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setGroup('All');
              }}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Reset filters
            </button>
          </div>
        ) : (
          filtered.map((table) => {
            const isOpen = openTable === table.model;
            return (
              <div key={table.model}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenTable(isOpen ? '' : table.model)}
                  className="w-full px-4 sm:px-5 py-4 flex items-start sm:items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                        {table.model}
                      </span>
                      <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {table.tableName}
                      </span>
                      <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {table.group}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {table.purpose}
                    </p>
                  </div>
                  <span className="mt-1 sm:mt-0 text-slate-400 shrink-0">
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </button>

                {isOpen ? (
                  <div className="px-4 sm:px-5 pb-5 pt-1 space-y-4">
                    <div className="overflow-x-auto code-scroll">
                      <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[480px]">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                            <th className="py-2 pr-4 font-medium">Column</th>
                            <th className="py-2 pr-4 font-medium">Type</th>
                            <th className="py-2 font-medium">What it stores</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                          {table.columns.map((col) => (
                            <tr key={col.name}>
                              <td className="py-2.5 pr-4 font-mono text-xs text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                {col.name}
                              </td>
                              <td className="py-2.5 pr-4 font-mono text-xs text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                                {col.type}
                              </td>
                              <td className="py-2.5 text-xs text-slate-600 dark:text-slate-300">
                                {col.note}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Connects to:{' '}
                        <span className="text-slate-700 dark:text-slate-300">
                          {table.relations.join(' · ')}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => onJumpToCode(table.model)}
                        className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
                      >
                        View in schema.prisma
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>

      {/* Simple relationship flow diagram */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          How the main tables connect
        </h3>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 overflow-x-auto code-scroll">
          <div className="min-w-[600px] grid grid-cols-5 gap-3 items-center text-center text-xs">
            <div className="space-y-2">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="font-mono font-semibold text-slate-900 dark:text-white">User</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">Player, Dev, Admin</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="font-mono font-semibold text-slate-900 dark:text-white">AuthToken</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">Hashed sessions</p>
              </div>
            </div>

            <div className="text-slate-400 font-mono text-xs">→ creates →</div>

            <div className="space-y-2">
              <div className="p-3 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-900">
                <p className="font-mono font-semibold text-indigo-900 dark:text-indigo-200">Game</p>
                <p className="text-indigo-700/80 dark:text-indigo-300/80 mt-0.5">Slug, status, URL</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="font-mono font-semibold text-slate-900 dark:text-white">DeveloperProfile</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">70% share & payouts</p>
              </div>
            </div>

            <div className="text-slate-400 font-mono text-xs">→ tracks →</div>

            <div className="space-y-2">
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="font-mono font-semibold text-slate-900 dark:text-white">GameVersion / Files</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">ZIP builds & rollback</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="font-mono font-semibold text-slate-900 dark:text-white">Play / Rating / Save</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">Stats & SDK scores</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="font-mono font-semibold text-slate-900 dark:text-white">RevenueEvent / Payout</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">Ads split in cents</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
