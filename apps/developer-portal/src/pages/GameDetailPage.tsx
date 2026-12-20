import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  History,
  KeyRound,
  RotateCcw,
  Save,
  Send,
  UploadCloud,
} from 'lucide-react';
import { devApi } from '../api/dev';
import { StatusLabel } from '../components/common/StatusLabel';

export function GameDetailPage() {
  const { gameId = '' } = useParams();
  const queryClient = useQueryClient();

  const { data: gameData, isLoading, error } = useQuery({
    queryKey: ['dev-game', gameId],
    queryFn: () => devApi.getGame(gameId),
    enabled: Boolean(gameId),
  });
  const { data: categoriesData } = useQuery({
    queryKey: ['dev-categories'],
    queryFn: devApi.getCategories,
  });
  const { data: tagsData } = useQuery({
    queryKey: ['dev-tags'],
    queryFn: devApi.getTags,
  });

  const game = gameData?.game;

  // Metadata form state
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [controlsText, setControlsText] = useState('');
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(720);
  const [orientation, setOrientation] = useState<'LANDSCAPE' | 'PORTRAIT' | 'ANY'>('LANDSCAPE');
  const [mobileSupported, setMobileSupported] = useState(false);
  const [multiplayer, setMultiplayer] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [saveMessage, setSaveMessage] = useState('');
  const [actionError, setActionError] = useState('');

  // New version form
  const [newVersion, setNewVersion] = useState('');
  const [changelog, setChangelog] = useState('');
  const [versionZip, setVersionZip] = useState<File | null>(null);
  const [versionMessage, setVersionMessage] = useState('');

  // SDK token rotation
  const [rotatedToken, setRotatedToken] = useState('');
  const [copiedToken, setCopiedToken] = useState(false);

  useEffect(() => {
    if (!game) return;
    setTitle(game.title);
    setCategoryId(game.category?.id ?? '');
    setShortDescription(game.shortDescription ?? '');
    setDescription(game.description);
    setControlsText(game.controlsText ?? '');
    setWidth(game.width);
    setHeight(game.height);
    setOrientation(game.orientation);
    setMobileSupported(game.mobileSupported);
    setMultiplayer(game.multiplayer);
    setSelectedTags((game.tags ?? []).map((t) => t.tag.slug));

    const parts = game.version.split('.').map(Number);
    if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
      setNewVersion(`${parts[0]}.${parts[1]}.${parts[2] + 1}`);
    } else {
      setNewVersion('1.1.0');
    }
  }, [game]);

  const invalidateGame = () => {
    void queryClient.invalidateQueries({ queryKey: ['dev-game', gameId] });
    void queryClient.invalidateQueries({ queryKey: ['dev-games'] });
  };

  const updateMetaMutation = useMutation({
    mutationFn: () =>
      devApi.updateGame(gameId, {
        title: title.trim(),
        categoryId,
        shortDescription: shortDescription.trim(),
        description: description.trim(),
        controlsText: controlsText.trim(),
        width,
        height,
        orientation,
        mobileSupported,
        multiplayer,
        tagSlugs: selectedTags,
      }),
    onSuccess: () => {
      setSaveMessage('Metadata saved.');
      setActionError('');
      invalidateGame();
    },
    onError: (err) => {
      setSaveMessage('');
      setActionError(err instanceof Error ? err.message : 'Failed to save metadata.');
    },
  });

  const submitMutation = useMutation({
    mutationFn: () => devApi.submitGame(gameId),
    onSuccess: () => {
      setSaveMessage('Game submitted for review.');
      setActionError('');
      invalidateGame();
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : 'Could not submit game.');
    },
  });

  const uploadVersionMutation = useMutation({
    mutationFn: async () => {
      if (!versionZip) throw new Error('Select a ZIP build file.');
      if (!/^\d+\.\d+\.\d+$/.test(newVersion.trim())) {
        throw new Error('Version must follow semantic format like 1.1.0.');
      }
      const fd = new FormData();
      fd.append('zip', versionZip);
      fd.append('versionNumber', newVersion.trim());
      if (changelog.trim()) fd.append('changelog', changelog.trim());
      return devApi.uploadVersion(gameId, fd);
    },
    onSuccess: () => {
      setVersionMessage(`Version ${newVersion.trim()} uploaded and set active.`);
      setActionError('');
      setVersionZip(null);
      setChangelog('');
      invalidateGame();
    },
    onError: (err) => {
      setVersionMessage('');
      setActionError(err instanceof Error ? err.message : 'Failed to upload new version.');
    },
  });

  const rollbackMutation = useMutation({
    mutationFn: (versionId: string) => devApi.rollbackVersion(gameId, versionId),
    onSuccess: () => {
      setVersionMessage('Active version rolled back successfully.');
      setActionError('');
      invalidateGame();
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : 'Rollback failed.');
    },
  });

  const rotateTokenMutation = useMutation({
    mutationFn: () => devApi.rotateSdkToken(gameId),
    onSuccess: (res) => {
      setRotatedToken(res.sdkToken);
      setCopiedToken(false);
      setActionError('');
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : 'Could not rotate SDK token.');
    },
  });

  const handleMetaSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSaveMessage('');
    updateMetaMutation.mutate();
  };

  const handleVersionSubmit = (e: FormEvent) => {
    e.preventDefault();
    setVersionMessage('');
    uploadVersionMutation.mutate();
  };

  const copyToken = async () => {
    if (!rotatedToken) return;
    try {
      await navigator.clipboard.writeText(rotatedToken);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-48 rounded-lg bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
        <div className="h-64 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 animate-pulse" />
      </div>
    );
  }

  if (error || !game) {
    return (
      <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 p-6 text-sm text-rose-700 dark:text-rose-300 space-y-3">
        <p>{error instanceof Error ? error.message : 'Game not found.'}</p>
        <Link to="/games" className="inline-flex items-center gap-1 font-semibold underline">
          <ArrowLeft className="h-4 w-4" />
          Back to My Games
        </Link>
      </div>
    );
  }

  const canSubmit =
    game.status === 'DRAFT' || game.status === 'REJECTED' || game.status === 'UNPUBLISHED';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <img
            src={game.thumbnailUrl}
            alt={game.title}
            className="h-14 w-14 rounded-xl object-cover shrink-0 bg-zinc-200 dark:bg-zinc-800"
          />
          <div className="min-w-0">
            <Link
              to="/games"
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              My Games
            </Link>
            <div className="flex flex-wrap items-center gap-3 mt-0.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 truncate">
                {game.title}
              </h1>
              <StatusLabel status={game.status} />
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
              Active build v{game.version} · {game.playsCount.toLocaleString()} plays ·{' '}
              {game.avgRating.toFixed(1)} rating
            </p>
          </div>
        </div>

        {canSubmit && (
          <button
            type="button"
            onClick={() => submitMutation.mutate()}
            disabled={submitMutation.isPending}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap"
          >
            <Send className="h-4 w-4" />
            {submitMutation.isPending ? 'Submitting...' : 'Submit for review'}
          </button>
        )}
      </div>

      {game.status === 'REJECTED' && game.rejectionReason && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-3"
        >
          <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="text-sm text-rose-900 dark:text-rose-200">
            <p className="font-semibold">Rejected by review team</p>
            <p className="mt-1 text-xs leading-relaxed text-rose-800 dark:text-rose-300">
              {game.rejectionReason}
            </p>
            <p className="mt-2 text-xs text-rose-700 dark:text-rose-300">
              Upload a fixed build or update your metadata, then click Submit for review again.
            </p>
          </div>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-300"
        >
          {actionError}
        </div>
      )}

      {/* Metadata Editor */}
      <form
        onSubmit={handleMetaSubmit}
        className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Game metadata
          </h2>
          {saveMessage && (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {saveMessage}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Title
            </span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Category
            </span>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
            >
              {(categoriesData?.categories ?? []).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block">
          <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Short description
          </span>
          <input
            type="text"
            maxLength={200}
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
          />
        </label>

        <label className="block">
          <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Full description
          </span>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
          />
        </label>

        <label className="block">
          <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Controls instructions
          </span>
          <textarea
            rows={2}
            value={controlsText}
            onChange={(e) => setControlsText(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
          />
        </label>

        <div>
          <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
            Tags
          </span>
          <div className="flex flex-wrap gap-2">
            {(tagsData?.tags ?? []).map((tag) => {
              const active = selectedTags.includes(tag.slug);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() =>
                    setSelectedTags((prev) =>
                      prev.includes(tag.slug)
                        ? prev.filter((s) => s !== tag.slug)
                        : prev.length < 10
                          ? [...prev, tag.slug]
                          : prev,
                    )
                  }
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  {tag.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Width (px)
            </span>
            <input
              type="number"
              min={240}
              max={3840}
              value={width}
              onChange={(e) => setWidth(Number(e.target.value))}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm tabular-nums"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Height (px)
            </span>
            <input
              type="number"
              min={240}
              max={2160}
              value={height}
              onChange={(e) => setHeight(Number(e.target.value))}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm tabular-nums"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Orientation
            </span>
            <select
              value={orientation}
              onChange={(e) =>
                setOrientation(e.target.value as 'LANDSCAPE' | 'PORTRAIT' | 'ANY')
              }
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
            >
              <option value="LANDSCAPE">Landscape</option>
              <option value="PORTRAIT">Portrait</option>
              <option value="ANY">Any</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-6 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={mobileSupported}
              onChange={(e) => setMobileSupported(e.target.checked)}
              className="rounded accent-indigo-600"
            />
            Mobile supported
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={multiplayer}
              onChange={(e) => setMultiplayer(e.target.checked)}
              className="rounded accent-indigo-600"
            />
            Multiplayer
          </label>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={updateMetaMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-xs font-semibold text-white dark:text-zinc-900 hover:opacity-90 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {updateMetaMutation.isPending ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>

      {/* Version Upload & History */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6">
        <form
          onSubmit={handleVersionSubmit}
          className="lg:col-span-2 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <UploadCloud className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            Upload new version
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Uploading activates the new build immediately. Older builds stay available for rollback.
          </p>

          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Semantic version
            </span>
            <input
              type="text"
              required
              pattern="^\d+\.\d+\.\d+$"
              value={newVersion}
              onChange={(e) => setNewVersion(e.target.value)}
              placeholder="1.1.0"
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm font-mono tabular-nums"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Changelog
            </span>
            <input
              type="text"
              maxLength={1000}
              value={changelog}
              onChange={(e) => setChangelog(e.target.value)}
              placeholder="Fixed audio mute toggle on iOS Safari."
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              HTML5 build ZIP
            </span>
            <input
              type="file"
              accept=".zip,application/zip"
              required
              onChange={(e) => setVersionZip(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-zinc-600 dark:text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-100 dark:file:bg-zinc-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-zinc-800 dark:file:text-zinc-100"
            />
          </label>

          {versionMessage && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {versionMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={uploadVersionMutation.isPending || !versionZip}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <UploadCloud className="h-4 w-4" />
            {uploadVersionMutation.isPending ? 'Uploading build...' : 'Publish build version'}
          </button>
        </form>

        <section className="lg:col-span-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2 mb-4">
            <History className="h-4 w-4 text-zinc-500" />
            Version history
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                <tr>
                  <th className="py-2 pr-3 font-medium">Version</th>
                  <th className="py-2 pr-3 font-medium">Size</th>
                  <th className="py-2 pr-3 font-medium">Notes</th>
                  <th className="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {(game.versions ?? []).map((v) => {
                  const isActive = v.id === game.activeVersionId;
                  return (
                    <tr key={v.id}>
                      <td className="py-3 pr-3 font-mono font-semibold tabular-nums whitespace-nowrap">
                        v{v.versionNumber}
                        {isActive && (
                          <span className="ml-2 font-sans text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-zinc-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
                        {(v.zipSizeBytes / (1024 * 1024)).toFixed(2)} MB
                      </td>
                      <td className="py-3 pr-3 text-zinc-600 dark:text-zinc-300 max-w-xs truncate">
                        {v.changelog || '—'}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {isActive ? (
                          <span className="text-[11px] text-zinc-400">Current</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => rollbackMutation.mutate(v.id)}
                            disabled={rollbackMutation.isPending}
                            className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Roll back
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {(game.versions ?? []).length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-zinc-500">
                      No versions uploaded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* SDK Token Rotation */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-amber-500" />
              GamesWorld SDK token
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Rotating generates a new secret for <code className="font-mono">games-world-sdk.js</code>{' '}
              API calls and immediately invalidates the old token.
            </p>
          </div>
          <button
            type="button"
            onClick={() => rotateTokenMutation.mutate()}
            disabled={rotateTokenMutation.isPending}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3.5 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60 whitespace-nowrap"
          >
            <KeyRound className="h-3.5 w-3.5" />
            {rotateTokenMutation.isPending ? 'Rotating...' : 'Rotate SDK token'}
          </button>
        </div>

        {rotatedToken && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-3 flex items-center gap-2">
            <code className="flex-1 overflow-x-auto font-mono text-xs text-zinc-900 dark:text-zinc-100 select-all">
              {rotatedToken}
            </code>
            <button
              type="button"
              onClick={copyToken}
              className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-white dark:text-zinc-900 shrink-0"
            >
              {copiedToken ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedToken ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
