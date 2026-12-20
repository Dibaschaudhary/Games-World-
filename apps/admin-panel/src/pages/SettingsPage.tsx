import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { adminApi } from '../api/admin';

export function SettingsPage() {
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: adminApi.getSettings,
  });

  useEffect(() => {
    if (!data?.settings) return;
    const next: Record<string, string> = {};
    for (const s of data.settings) {
      next[s.key] = JSON.stringify(s.value);
    }
    setDrafts(next);
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: ({ key, raw, description }: { key: string; raw: string; description?: string | null }) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new Error(`Value for "${key}" must be valid JSON (e.g. 70, true, or "text").`);
      }
      return adminApi.updateSetting(key, parsed, description ?? undefined);
    },
    onSuccess: (_res, vars) => {
      setMessage(`Saved setting "${vars.key}".`);
      setErrorMsg('');
      void queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : 'Failed to save setting.'),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Platform Settings
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Tune revenue split defaults, minimum payout thresholds, and upload rules as JSON values.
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

      {isLoading ? (
        <div className="h-48 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 animate-pulse" />
      ) : (
        <div className="space-y-3">
          {(data?.settings ?? []).map((setting) => (
            <div
              key={setting.key}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-2"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <code className="text-xs font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                  {setting.key}
                </code>
                {setting.description && (
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {setting.description}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={drafts[setting.key] ?? ''}
                  onChange={(e) =>
                    setDrafts((prev) => ({ ...prev, [setting.key]: e.target.value }))
                  }
                  className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs font-mono"
                />
                <button
                  type="button"
                  disabled={saveMutation.isPending}
                  onClick={() =>
                    saveMutation.mutate({
                      key: setting.key,
                      raw: drafts[setting.key] ?? '',
                      description: setting.description,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
