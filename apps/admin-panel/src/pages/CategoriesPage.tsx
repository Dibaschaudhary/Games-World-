import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Save, Star } from 'lucide-react';
import { adminApi } from '../api/admin';

interface FeaturedEntry {
  gameId: string;
  title: string;
  thumbnailUrl: string;
  isFeatured: boolean;
  featuredOrder: number;
}

export function CategoriesPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [featuredDraft, setFeaturedDraft] = useState<FeaturedEntry[]>([]);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data: catData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: adminApi.getCategories,
  });

  const { data: liveGamesData } = useQuery({
    queryKey: ['admin-review-queue', 'APPROVED'],
    queryFn: () => adminApi.getReviewQueue('APPROVED'),
  });

  useEffect(() => {
    if (!liveGamesData?.games) return;
    setFeaturedDraft(
      liveGamesData.games
        .map((g) => ({
          gameId: g.id,
          title: g.title,
          thumbnailUrl: g.thumbnailUrl,
          isFeatured: g.isFeatured,
          featuredOrder: g.featuredOrder,
        }))
        .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.featuredOrder - b.featuredOrder),
    );
  }, [liveGamesData]);

  const createCatMutation = useMutation({
    mutationFn: () =>
      adminApi.createCategory({
        name: name.trim(),
        description: description.trim() || undefined,
        sortOrder,
        isActive: true,
      }),
    onSuccess: () => {
      setName('');
      setDescription('');
      setSortOrder(0);
      setMessage('Category created.');
      setErrorMsg('');
      void queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : 'Failed to create category.'),
  });

  const toggleCatMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.updateCategory(id, { isActive }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
  });

  const saveFeaturedMutation = useMutation({
    mutationFn: () =>
      adminApi.saveFeaturedOrder(
        featuredDraft.map((item) => ({
          gameId: item.gameId,
          isFeatured: item.isFeatured,
          featuredOrder: item.featuredOrder,
        })),
      ),
    onSuccess: () => {
      setMessage('Featured homepage order saved.');
      setErrorMsg('');
      void queryClient.invalidateQueries({ queryKey: ['admin-review-queue', 'APPROVED'] });
    },
    onError: (err) =>
      setErrorMsg(err instanceof Error ? err.message : 'Could not save featured order.'),
  });

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    createCatMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Categories &amp; Featured Games
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Manage player portal categories and control which live games appear in the featured carousel.
        </p>
      </div>

      {message && (
        <p className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
          {message}
        </p>
      )}
      {errorMsg && (
        <p
          role="alert"
          className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300"
        >
          {errorMsg}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Categories */}
        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-5">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Categories
          </h2>

          <form onSubmit={handleCreate} className="space-y-3 border-b border-zinc-200 dark:border-zinc-800 pb-4">
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="New category name"
                className="col-span-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs"
              />
              <input
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                placeholder="Order"
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description (optional)"
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={createCatMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add category
            </button>
          </form>

          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
            {(catData?.categories ?? []).map((cat) => (
              <li key={cat.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {cat.name}{' '}
                    <span className="font-mono font-normal text-zinc-400">#{cat.sortOrder}</span>
                  </p>
                  <p className="text-zinc-500 truncate">{cat.slug}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    toggleCatMutation.mutate({ id: cat.id, isActive: !cat.isActive })
                  }
                  className={`rounded-md border px-2.5 py-1 font-semibold whitespace-nowrap ${
                    cat.isActive
                      ? 'border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
                  }`}
                >
                  {cat.isActive ? 'Active' : 'Hidden'}
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* Featured Ordering */}
        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Star className="h-4 w-4 text-amber-500" />
              Featured games order
            </h2>
            <button
              type="button"
              disabled={saveFeaturedMutation.isPending || featuredDraft.length === 0}
              onClick={() => saveFeaturedMutation.mutate()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-white dark:text-zinc-900 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              Save order
            </button>
          </div>

          {featuredDraft.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">
              Approve games in the Review Queue before featuring them here.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
              {featuredDraft.map((item, idx) => (
                <li key={item.gameId} className="py-2.5 flex items-center gap-3">
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    className="h-10 w-10 rounded-lg object-cover shrink-0 bg-zinc-200 dark:bg-zinc-800"
                  />
                  <span className="flex-1 min-w-0 font-medium truncate">{item.title}</span>
                  <input
                    type="number"
                    min={0}
                    value={item.featuredOrder}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setFeaturedDraft((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, featuredOrder: val } : row)),
                      );
                    }}
                    className="w-16 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1 text-center tabular-nums"
                    aria-label={`Featured order for ${item.title}`}
                  />
                  <label className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={item.isFeatured}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setFeaturedDraft((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, isFeatured: checked } : row)),
                        );
                      }}
                      className="rounded accent-indigo-600"
                    />
                    Featured
                  </label>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
