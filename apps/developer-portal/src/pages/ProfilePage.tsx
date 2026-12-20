import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, Save } from 'lucide-react';
import { devApi } from '../api/dev';

export function ProfilePage() {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ['dev-profile'],
    queryFn: devApi.getProfile,
  });

  const [studioName, setStudioName] = useState('');
  const [bio, setBio] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [twitterUrl, setTwitterUrl] = useState('');
  const [discordUrl, setDiscordUrl] = useState('');

  // Payout fields
  const [payoutMethod, setPayoutMethod] = useState<'paypal' | 'wise' | 'bank_transfer'>('paypal');
  const [updatePayout, setUpdatePayout] = useState(false);
  const [accountHolder, setAccountHolder] = useState('');
  const [accountIdentifier, setAccountIdentifier] = useState('');
  const [bankName, setBankName] = useState('');
  const [swiftCode, setSwiftCode] = useState('');

  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const p = data?.profile;
    if (!p) return;
    setStudioName(p.studioName ?? '');
    setBio(p.bio ?? '');
    setWebsiteUrl(p.websiteUrl ?? '');
    setSupportEmail(p.supportEmail ?? '');
    setTwitterUrl(p.twitterUrl ?? '');
    setDiscordUrl(p.discordUrl ?? '');
    if (
      p.payoutMethod === 'paypal' ||
      p.payoutMethod === 'wise' ||
      p.payoutMethod === 'bank_transfer'
    ) {
      setPayoutMethod(p.payoutMethod);
    }
    if (!data?.payoutSummary) {
      setUpdatePayout(true);
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {
        studioName: studioName.trim(),
        bio: bio.trim(),
        websiteUrl: websiteUrl.trim(),
        supportEmail: supportEmail.trim(),
        twitterUrl: twitterUrl.trim(),
        discordUrl: discordUrl.trim(),
        payoutMethod,
      };
      if (updatePayout && accountHolder.trim() && accountIdentifier.trim()) {
        payload.payoutDetails = {
          accountHolder: accountHolder.trim(),
          accountIdentifier: accountIdentifier.trim(),
          ...(payoutMethod === 'bank_transfer' && bankName.trim()
            ? { bankName: bankName.trim() }
            : {}),
          ...(payoutMethod === 'bank_transfer' && swiftCode.trim()
            ? { swiftCode: swiftCode.trim() }
            : {}),
        };
      }
      return devApi.updateProfile(payload);
    },
    onSuccess: () => {
      setFormError('');
      setMessage('Studio profile saved.');
      setAccountHolder('');
      setAccountIdentifier('');
      setBankName('');
      setSwiftCode('');
      setUpdatePayout(false);
      void queryClient.invalidateQueries({ queryKey: ['dev-profile'] });
    },
    onError: (err) => {
      setMessage('');
      setFormError(err instanceof Error ? err.message : 'Failed to save studio profile.');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setMessage('');
    setFormError('');
    saveMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="h-96 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse" />
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Studio Profile
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Public studio details and encrypted payout destination.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300"
        >
          {error instanceof Error ? error.message : 'Could not load profile.'}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Studio information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Studio name
              </span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={studioName}
                onChange={(e) => setStudioName(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Support email
              </span>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                placeholder="support@studio.com"
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Bio
            </span>
            <textarea
              rows={3}
              maxLength={1000}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell players about your studio and favorite genres."
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Website URL
              </span>
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://studio.com"
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Twitter / X URL
              </span>
              <input
                type="url"
                value={twitterUrl}
                onChange={(e) => setTwitterUrl(e.target.value)}
                placeholder="https://x.com/studio"
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Discord invite URL
              </span>
              <input
                type="url"
                value={discordUrl}
                onChange={(e) => setDiscordUrl(e.target.value)}
                placeholder="https://discord.gg/..."
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
              />
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Lock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Payout details
              </h2>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Encrypted with AES-256-GCM before storage. Only a masked summary is ever sent back to your browser.
              </p>
            </div>
          </div>

          {data?.payoutSummary && !updatePayout && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs">
                <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {data.payoutSummary.accountHolder}
                </p>
                <p className="mt-0.5 text-zinc-500 dark:text-zinc-400 font-mono">
                  {payoutMethod.replace('_', ' ')} · {data.payoutSummary.maskedIdentifier}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUpdatePayout(true)}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Replace details
              </button>
            </div>
          )}

          <label className="block max-w-xs">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Payout method
            </span>
            <select
              value={payoutMethod}
              onChange={(e) =>
                setPayoutMethod(e.target.value as 'paypal' | 'wise' | 'bank_transfer')
              }
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
            >
              <option value="paypal">PayPal</option>
              <option value="wise">Wise</option>
              <option value="bank_transfer">Bank transfer</option>
            </select>
          </label>

          {updatePayout && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <label className="block">
                <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Account holder name
                </span>
                <input
                  type="text"
                  value={accountHolder}
                  onChange={(e) => setAccountHolder(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {payoutMethod === 'bank_transfer'
                    ? 'IBAN / Account number'
                    : 'PayPal / Wise email'}
                </span>
                <input
                  type="text"
                  value={accountIdentifier}
                  onChange={(e) => setAccountIdentifier(e.target.value)}
                  placeholder={payoutMethod === 'bank_transfer' ? 'GB29 NWBK...' : 'payouts@studio.com'}
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                />
              </label>

              {payoutMethod === 'bank_transfer' && (
                <>
                  <label className="block">
                    <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Bank name
                    </span>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      SWIFT / BIC code
                    </span>
                    <input
                      type="text"
                      value={swiftCode}
                      onChange={(e) => setSwiftCode(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm font-mono"
                    />
                  </label>
                </>
              )}
            </div>
          )}
        </section>

        {formError && (
          <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
            {formError}
          </p>
        )}
        {message && (
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{message}</p>
        )}

        <button
          type="submit"
          disabled={saveMutation.isPending}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saveMutation.isPending ? 'Saving...' : 'Save profile'}
        </button>
      </form>
    </div>
  );
}
