import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, Ban, Search, ShieldCheck } from 'lucide-react';
import { adminApi } from '../api/admin';
import type { ManagedUser } from '../types';

export function UsersPage() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [banTarget, setBanTarget] = useState<ManagedUser | null>(null);
  const [banReason, setBanReason] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', query],
    queryFn: () => adminApi.getUsers(query),
  });

  const banMutation = useMutation({
    mutationFn: ({ id, isBanned, reason }: { id: string; isBanned: boolean; reason?: string }) =>
      adminApi.setUserBan(id, isBanned, reason),
    onSuccess: (_res, vars) => {
      setFeedback(vars.isBanned ? 'User banned and logged.' : 'User ban lifted.');
      setErrorMsg('');
      setBanTarget(null);
      setBanReason('');
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : 'Action failed.'),
  });

  const verifyDevMutation = useMutation({
    mutationFn: ({
      profileId,
      isVerified,
      share,
    }: {
      profileId: string;
      isVerified: boolean;
      share?: number;
    }) => adminApi.updateDeveloper(profileId, isVerified, share),
    onSuccess: () => {
      setFeedback('Developer studio settings updated.');
      setErrorMsg('');
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : 'Update failed.'),
  });

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setQuery(searchInput.trim());
  };

  const users = data?.users ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Users &amp; Studios
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Search players and developers, ban/unban accounts, verify studios, and adjust revenue shares.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search email or username"
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-9 pr-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Search
          </button>
        </form>
      </div>

      {feedback && (
        <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300"
        >
          {errorMsg}
        </div>
      )}

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-500 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Studio / Share</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                    No matching users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100">{u.username}</p>
                      <p className="text-zinc-500 dark:text-zinc-400">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-zinc-700 dark:text-zinc-300">
                      {u.role}
                    </td>
                    <td className="px-4 py-3">
                      {u.developerProfile ? (
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 font-medium text-zinc-800 dark:text-zinc-200">
                            <span>{u.developerProfile.studioName}</span>
                            {u.developerProfile.isVerified && (
                              <BadgeCheck className="h-3.5 w-3.5 text-indigo-500" />
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-500 tabular-nums">
                            {u.developerProfile.revenueSharePercent}% share
                          </p>
                        </div>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {u.isBanned ? (
                        <span className="text-rose-600 dark:text-rose-400 font-semibold">
                          Banned
                        </span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      {u.developerProfile && (
                        <button
                          type="button"
                          onClick={() =>
                            verifyDevMutation.mutate({
                              profileId: u.developerProfile!.id,
                              isVerified: !u.developerProfile!.isVerified,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {u.developerProfile.isVerified ? 'Unverify' : 'Verify'}
                        </button>
                      )}
                      {u.role !== 'ADMIN' &&
                        (u.isBanned ? (
                          <button
                            type="button"
                            onClick={() => banMutation.mutate({ id: u.id, isBanned: false })}
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-300 dark:border-emerald-800 px-2.5 py-1 font-semibold text-emerald-700 dark:text-emerald-300"
                          >
                            Unban
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setBanReason('');
                              setBanTarget(u);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-300 dark:border-rose-800 px-2.5 py-1 font-semibold text-rose-700 dark:text-rose-300"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Ban
                          </button>
                        ))}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {banTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4">
            <h2 className="text-base font-bold">Ban {banTarget.username}?</h2>
            <input
              type="text"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              placeholder="Reason (e.g., Repeated spam or malicious upload)"
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBanTarget(null)}
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3.5 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={banMutation.isPending}
                onClick={() =>
                  banMutation.mutate({
                    id: banTarget.id,
                    isBanned: true,
                    reason: banReason.trim() || 'Policy violation',
                  })
                }
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Confirm ban
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
