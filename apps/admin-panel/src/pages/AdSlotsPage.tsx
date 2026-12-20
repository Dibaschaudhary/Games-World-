import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { adminApi } from '../api/admin';
import type { AdSlotPlacement } from '../types';

const PLACEMENTS: AdSlotPlacement[] = [
  'HOME_BANNER',
  'SIDEBAR',
  'GAME_PAGE_TOP',
  'GAME_PAGE_BOTTOM',
  'PRE_ROLL',
  'INTERSTITIAL',
  'REWARDED',
];

export function AdSlotsPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [placement, setPlacement] = useState<AdSlotPlacement>('HOME_BANNER');
  const [provider, setProvider] = useState('AdSense');
  const [adUnitCode, setAdUnitCode] = useState('');
  const [cpmCents, setCpmCents] = useState(250);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-ad-slots'],
    queryFn: adminApi.getAdSlots,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminApi.createAdSlot({
        name: name.trim(),
        placement,
        provider: provider.trim(),
        adUnitCode,
        isEnabled: true,
        cpmCents,
      }),
    onSuccess: () => {
      setName('');
      setAdUnitCode('');
      setMessage('Ad slot created.');
      setErrorMsg('');
      void queryClient.invalidateQueries({ queryKey: ['admin-ad-slots'] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : 'Could not create ad slot.'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isEnabled }: { id: string; isEnabled: boolean }) =>
      adminApi.updateAdSlot(id, { isEnabled }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-ad-slots'] });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Ad Slots
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Configure banner, sidebar, and pre-roll placements for Google AdSense or AdinPlay.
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

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Add new ad slot
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Slot name"
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs"
          />
          <select
            value={placement}
            onChange={(e) => setPlacement(e.target.value as AdSlotPlacement)}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs"
          >
            {PLACEMENTS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            placeholder="Provider (e.g. AdSense)"
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs"
          />
          <input
            type="number"
            min={0}
            value={cpmCents}
            onChange={(e) => setCpmCents(Number(e.target.value))}
            placeholder="Est. CPM (cents)"
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs tabular-nums"
          />
        </div>
        <textarea
          rows={2}
          required
          value={adUnitCode}
          onChange={(e) => setAdUnitCode(e.target.value)}
          placeholder="Provider ad unit identifier or snippet"
          className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs font-mono"
        />
        <button
          type="submit"
          disabled={createMutation.isPending}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Create slot
        </button>
      </form>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Placement</th>
                <th className="px-4 py-3 font-medium">Provider</th>
                <th className="px-4 py-3 text-right font-medium">CPM</th>
                <th className="px-4 py-3 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                    Loading ad slots...
                  </td>
                </tr>
              ) : (data?.slots ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                    No ad slots configured yet.
                  </td>
                </tr>
              ) : (
                (data?.slots ?? []).map((slot) => (
                  <tr key={slot.id}>
                    <td className="px-4 py-3 font-semibold text-zinc-900 dark:text-zinc-100">
                      {slot.name}
                    </td>
                    <td className="px-4 py-3 font-mono text-zinc-600 dark:text-zinc-300">
                      {slot.placement}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">{slot.provider}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-zinc-600 dark:text-zinc-300">
                      ${(slot.cpmCents / 100).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          toggleMutation.mutate({ id: slot.id, isEnabled: !slot.isEnabled })
                        }
                        className={`rounded-md border px-2.5 py-1 font-semibold ${
                          slot.isEnabled
                            ? 'border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                            : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
                        }`}
                      >
                        {slot.isEnabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
