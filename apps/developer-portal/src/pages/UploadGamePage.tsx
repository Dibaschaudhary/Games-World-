import { useCallback, useState, type ChangeEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileArchive,
  KeyRound,
  UploadCloud,
  X,
} from 'lucide-react';
import { devApi } from '../api/dev';
import { ThumbnailCropper } from '../components/upload/ThumbnailCropper';

const STEPS = ['Build & Images', 'Metadata', 'Review & Upload'] as const;

export function UploadGamePage() {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);

  // Step 1: files
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [screenshots, setScreenshots] = useState<File[]>([]);

  // Step 2: metadata
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [controlsText, setControlsText] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [changelog, setChangelog] = useState('Initial upload.');
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(720);
  const [orientation, setOrientation] = useState<'LANDSCAPE' | 'PORTRAIT' | 'ANY'>('LANDSCAPE');
  const [mobileSupported, setMobileSupported] = useState(true);
  const [multiplayer, setMultiplayer] = useState(false);

  // Step 3: submission option & outcome
  const [submitForReview, setSubmitForReview] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState<{
    gameId: string;
    title: string;
    sdkToken: string;
    submitted: boolean;
    submitWarning?: string;
  } | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  const { data: categoriesData } = useQuery({
    queryKey: ['dev-categories'],
    queryFn: devApi.getCategories,
  });
  const { data: tagsData } = useQuery({
    queryKey: ['dev-tags'],
    queryFn: devApi.getTags,
  });

  const handleCropped = useCallback((file: File | null) => {
    setThumbnailFile(file);
  }, []);

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!zipFile) throw new Error('Select an HTML5 ZIP build file.');
      if (!thumbnailFile) throw new Error('Crop and select a 512 × 512 thumbnail image.');

      const formData = new FormData();
      formData.append('zip', zipFile);
      formData.append('thumbnail', thumbnailFile);
      if (coverFile) formData.append('cover', coverFile);
      screenshots.forEach((shot) => formData.append('screenshots', shot));

      formData.append('title', title.trim());
      formData.append('categoryId', categoryId);
      if (shortDescription.trim()) formData.append('shortDescription', shortDescription.trim());
      formData.append('description', description.trim());
      if (controlsText.trim()) formData.append('controlsText', controlsText.trim());
      formData.append('version', version.trim());
      if (changelog.trim()) formData.append('changelog', changelog.trim());
      formData.append('width', String(width));
      formData.append('height', String(height));
      formData.append('orientation', orientation);
      formData.append('mobileSupported', String(mobileSupported));
      formData.append('multiplayer', String(multiplayer));
      if (selectedTags.length > 0) {
        formData.append('tagSlugs', JSON.stringify(selectedTags));
      }

      const res = await devApi.createGame(formData);
      let submitted = false;
      let submitWarning: string | undefined;

      if (submitForReview) {
        try {
          await devApi.submitGame(res.game.id);
          submitted = true;
        } catch (err) {
          submitWarning =
            err instanceof Error
              ? err.message
              : 'Game saved as Draft, but could not submit for review yet.';
        }
      }

      return {
        gameId: res.game.id,
        title: res.game.title,
        sdkToken: res.sdkToken,
        submitted,
        submitWarning,
      };
    },
    onSuccess: (result) => {
      setCreatedResult(result);
      void queryClient.invalidateQueries({ queryKey: ['dev-games'] });
      void queryClient.invalidateQueries({ queryKey: ['dev-dashboard'] });
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Upload failed. Please check your files.');
    },
  });

  const handleScreenshots = (e: ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files ?? []);
    const merged = [...screenshots, ...incoming].slice(0, 5);
    setScreenshots(merged);
    e.target.value = '';
  };

  const toggleTag = (slug: string) => {
    setSelectedTags((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : prev.length < 10 ? [...prev, slug] : prev,
    );
  };

  const nextStep = () => {
    setError('');
    if (step === 0) {
      if (!zipFile) return setError('Select a ZIP file containing your HTML5 build (with index.html).');
      if (!thumbnailFile) return setError('Choose and crop a 512 × 512 thumbnail image.');
    }
    if (step === 1) {
      if (title.trim().length < 2) return setError('Enter a game title (at least 2 characters).');
      if (!categoryId) return setError('Select a category for your game.');
      if (description.trim().length < 10) {
        return setError('Write a description of at least 10 characters.');
      }
      if (!/^\d+\.\d+\.\d+$/.test(version.trim())) {
        return setError('Version must follow semantic format like 1.0.0.');
      }
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const copyToken = async () => {
    if (!createdResult?.sdkToken) return;
    try {
      await navigator.clipboard.writeText(createdResult.sdkToken);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  if (createdResult) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-7 w-7 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
              {createdResult.title} uploaded
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
              {createdResult.submitted
                ? 'Your game has been submitted to the review queue.'
                : 'Your game is saved as a Draft and ready to preview or submit.'}
            </p>
            {createdResult.submitWarning && (
              <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-300">
                {createdResult.submitWarning}
              </p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-3">
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 text-xs font-semibold">
            <KeyRound className="h-4 w-4" />
            <span>Save your GamesWorld SDK token now</span>
          </div>
          <p className="text-xs text-amber-800 dark:text-amber-300">
            For security, this token is shown only once. Pass it when initializing{' '}
            <code className="font-mono">games-world-sdk.js</code> if your game uses cloud saves or leaderboards.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-900 dark:text-zinc-100 select-all">
              {createdResult.sdkToken}
            </code>
            <button
              type="button"
              onClick={copyToken}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-3 py-2 text-xs font-semibold text-white dark:text-zinc-900 shrink-0"
            >
              {copiedToken ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedToken ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to={`/games/${createdResult.gameId}`}
            className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Manage game
          </Link>
          <Link
            to="/games"
            className="inline-flex items-center justify-center rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            Back to My Games
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Upload Game
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Package your HTML5 build as a ZIP with <code className="font-mono text-xs">index.html</code> at the root.
        </p>
      </div>

      {/* Stepper */}
      <ol className="grid grid-cols-3 gap-2" aria-label="Upload progress">
        {STEPS.map((label, idx) => {
          const active = idx === step;
          const done = idx < step;
          return (
            <li
              key={label}
              className={`rounded-lg border px-3 py-2.5 text-xs font-semibold flex items-center gap-2 ${
                active
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                  : done
                    ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <span className="tabular-nums">{done ? '✓' : idx + 1}</span>
              <span className="truncate">{label}</span>
            </li>
          );
        })}
      </ol>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 space-y-6">
        {step === 0 && (
          <>
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                HTML5 Build (ZIP) *
              </h2>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Must contain <code className="font-mono">index.html</code>. Dangerous executables and scripts outside web assets are blocked automatically.
              </p>
              <label className="mt-3 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950/60 px-4 py-8 cursor-pointer hover:border-indigo-500 transition-colors">
                <FileArchive className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
                <span className="mt-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {zipFile ? zipFile.name : 'Choose ZIP build file'}
                </span>
                <span className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {zipFile
                    ? `${(zipFile.size / (1024 * 1024)).toFixed(2)} MB selected`
                    : 'ZIP archive only'}
                </span>
                <input
                  type="file"
                  accept=".zip,application/zip"
                  className="hidden"
                  onChange={(e) => setZipFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>

            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                Game Thumbnail (512 × 512) *
              </h2>
              <ThumbnailCropper onCropped={handleCropped} />
            </div>

            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Cover image (optional)
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-zinc-600 dark:text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-100 dark:file:bg-zinc-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-zinc-800 dark:file:text-zinc-100 hover:file:bg-zinc-200"
                />
                {coverFile && (
                  <span className="mt-1 block text-[11px] text-zinc-500 truncate">{coverFile.name}</span>
                )}
              </label>

              <div>
                <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Screenshots (optional, up to 5)
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  disabled={screenshots.length >= 5}
                  onChange={handleScreenshots}
                  className="block w-full text-xs text-zinc-600 dark:text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-100 dark:file:bg-zinc-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-zinc-800 dark:file:text-zinc-100 disabled:opacity-50"
                />
                {screenshots.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {screenshots.map((shot, idx) => (
                      <li
                        key={`${shot.name}-${idx}`}
                        className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-950 rounded px-2 py-1"
                      >
                        <span className="truncate">{shot.name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setScreenshots((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="ml-2 text-zinc-400 hover:text-rose-500"
                          aria-label={`Remove ${shot.name}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Game title *
                </span>
                <input
                  type="text"
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Skyline Runner"
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Category *
                </span>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select category...</option>
                  {(categoriesData?.categories ?? []).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Short description
              </span>
              <input
                type="text"
                maxLength={200}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Fast-paced rooftop arcade sprint built for desktop and mobile."
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Full description *
              </span>
              <textarea
                rows={4}
                maxLength={5000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe gameplay, goals, levels, and what makes your game stand out."
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Controls instructions
              </span>
              <textarea
                rows={2}
                maxLength={1000}
                value={controlsText}
                onChange={(e) => setControlsText(e.target.value)}
                placeholder="Arrow keys or WASD to move, Space to jump, Touch buttons on mobile."
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <div>
              <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Tags (up to 10)
              </span>
              <div className="flex flex-wrap gap-2">
                {(tagsData?.tags ?? []).map((tag) => {
                  const selected = selectedTags.includes(tag.slug);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.slug)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                        selected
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

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Version *
                </span>
                <input
                  type="text"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </label>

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
                  className="rounded border-zinc-300 accent-indigo-600"
                />
                Mobile &amp; touch supported
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={multiplayer}
                  onChange={(e) => setMultiplayer(e.target.checked)}
                  className="rounded border-zinc-300 accent-indigo-600"
                />
                Multiplayer
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Initial changelog
              </span>
              <input
                type="text"
                maxLength={1000}
                value={changelog}
                onChange={(e) => setChangelog(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
              />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Confirm upload details
            </h2>

            <dl className="divide-y divide-zinc-200 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs">
              <SummaryRow label="Title" value={title} />
              <SummaryRow
                label="Category"
                value={
                  categoriesData?.categories.find((c) => c.id === categoryId)?.name ?? categoryId
                }
              />
              <SummaryRow label="Version" value={`v${version}`} />
              <SummaryRow
                label="ZIP build"
                value={
                  zipFile
                    ? `${zipFile.name} (${(zipFile.size / (1024 * 1024)).toFixed(2)} MB)`
                    : '—'
                }
              />
              <SummaryRow
                label="Thumbnail"
                value={thumbnailFile ? `${thumbnailFile.name} (512 × 512 PNG)` : '—'}
              />
              <SummaryRow
                label="Extras"
                value={`${coverFile ? 'Cover image' : 'No cover'} · ${screenshots.length} screenshot(s)`}
              />
              <SummaryRow
                label="Viewport"
                value={`${width} × ${height} (${orientation.toLowerCase()})`}
              />
              <SummaryRow
                label="Flags"
                value={[
                  mobileSupported ? 'Mobile' : 'Desktop only',
                  multiplayer ? 'Multiplayer' : 'Single-player',
                ].join(' · ')}
              />
            </dl>

            <label className="flex items-start gap-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={submitForReview}
                onChange={(e) => setSubmitForReview(e.target.checked)}
                className="mt-0.5 rounded border-zinc-300 accent-indigo-600"
              />
              <span>
                <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                  Submit for review immediately
                </strong>
                <span className="block mt-0.5 text-zinc-500 dark:text-zinc-400">
                  Requires a verified email address. Leave unchecked to save as a Draft first.
                </span>
              </span>
            </label>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3 py-2.5 text-xs text-rose-700 dark:text-rose-300"
          >
            {error}
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => {
              setError('');
              setStep((s) => Math.max(0, s - 1));
            }}
            disabled={step === 0 || uploadMutation.isPending}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={nextStep}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Continue
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setError('');
                uploadMutation.mutate();
              }}
              disabled={uploadMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <UploadCloud className="h-4 w-4" />
              {uploadMutation.isPending
                ? 'Validating & uploading...'
                : submitForReview
                  ? 'Upload & submit'
                  : 'Upload as Draft'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-3 gap-3 px-4 py-2.5">
      <dt className="font-medium text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="col-span-2 font-medium text-zinc-900 dark:text-zinc-100 break-words">
        {value}
      </dd>
    </div>
  );
}
