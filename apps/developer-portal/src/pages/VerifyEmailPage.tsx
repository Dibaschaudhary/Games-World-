import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { devApi } from '../api/dev';
import { useAuth } from '../hooks/useAuth';
import { StudioLogo } from '../components/common/StudioLogo';

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const { refresh } = useAuth();
  const token = params.get('token') ?? '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(
    token ? 'loading' : 'error',
  );
  const [message, setMessage] = useState(
    token ? '' : 'Missing verification token. Open the full link from your email.',
  );

  useEffect(() => {
    if (!token) return;
    let active = true;
    devApi
      .verifyEmail(token)
      .then((res) => {
        if (!active) return;
        setStatus('success');
        setMessage(res.message || 'Your email address is now verified.');
        void refresh();
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setMessage(
          err instanceof Error
            ? err.message
            : 'This verification link is invalid or has expired.',
        );
      });
    return () => {
      active = false;
    };
  }, [token, refresh]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col">
      <header className="h-16 px-4 sm:px-6 flex items-center border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
        <StudioLogo />
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center">
          {status === 'loading' && (
            <>
              <Loader2 className="h-10 w-10 mx-auto text-indigo-600 animate-spin" />
              <h1 className="mt-4 text-xl font-bold">Verifying your email...</h1>
              <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
                Hold on while we confirm your link.
              </p>
            </>
          )}
          {status === 'success' && (
            <>
              <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-600 dark:text-emerald-400" />
              <h1 className="mt-4 text-xl font-bold">Email verified</h1>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{message}</p>
              <Link
                to="/"
                className="mt-6 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Go to Studio Dashboard
              </Link>
            </>
          )}
          {status === 'error' && (
            <>
              <XCircle className="h-10 w-10 mx-auto text-rose-600 dark:text-rose-400" />
              <h1 className="mt-4 text-xl font-bold">Verification failed</h1>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{message}</p>
              <Link
                to="/"
                className="mt-6 inline-flex items-center justify-center rounded-lg border border-zinc-300 dark:border-zinc-700 px-5 py-2.5 text-sm font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                Return to Studio
              </Link>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
