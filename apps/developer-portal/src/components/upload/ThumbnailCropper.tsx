import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, RotateCcw } from 'lucide-react';

interface ThumbnailCropperProps {
  onCropped: (file: File | null) => void;
  existingPreviewUrl?: string | null;
}

const OUTPUT_SIZE = 512;

export function ThumbnailCropper({ onCropped, existingPreviewUrl }: ThumbnailCropperProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [sourceName, setSourceName] = useState('thumbnail');
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sourceImg) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    const minDim = Math.min(sourceImg.naturalWidth, sourceImg.naturalHeight);
    const cropSize = minDim / zoom;
    const maxShiftX = Math.max(0, (sourceImg.naturalWidth - cropSize) / 2);
    const maxShiftY = Math.max(0, (sourceImg.naturalHeight - cropSize) / 2);

    const sx = (sourceImg.naturalWidth - cropSize) / 2 + offsetX * maxShiftX;
    const sy = (sourceImg.naturalHeight - cropSize) / 2 + offsetY * maxShiftY;

    ctx.drawImage(sourceImg, sx, sy, cropSize, cropSize, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    let cancelled = false;
    canvas.toBlob(
      (blob) => {
        if (cancelled || !blob) return;
        const safeBase = sourceName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'thumbnail';
        onCropped(new File([blob], `${safeBase}-512x512.png`, { type: 'image/png' }));
      },
      'image/png',
      0.95,
    );

    return () => {
      cancelled = true;
    };
  }, [sourceImg, zoom, offsetX, offsetY, sourceName, onCropped]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Select a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be 10 MB or smaller.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      if (img.naturalWidth < 256 || img.naturalHeight < 256) {
        setError('Image must be at least 256 × 256 pixels for a sharp 512 × 512 thumbnail.');
        return;
      }
      setSourceName(file.name);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setSourceImg(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setError('Could not read image file.');
    };
    img.src = objectUrl;
  };

  const reset = () => {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-5 items-start">
        <div className="relative h-48 w-48 shrink-0 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center">
          {sourceImg ? (
            <canvas
              ref={canvasRef}
              width={OUTPUT_SIZE}
              height={OUTPUT_SIZE}
              className="h-full w-full object-cover"
              aria-label="512 by 512 cropped thumbnail preview"
            />
          ) : existingPreviewUrl ? (
            <img
              src={existingPreviewUrl}
              alt="Current thumbnail"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="text-center p-4 text-zinc-500 dark:text-zinc-400">
              <ImagePlus className="h-8 w-8 mx-auto mb-2 opacity-60" />
              <p className="text-xs font-medium">512 × 512 PNG</p>
            </div>
          )}
        </div>

        <div className="flex-1 w-full space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors"
            >
              <ImagePlus className="h-4 w-4" />
              {sourceImg ? 'Choose different image' : 'Select thumbnail image'}
            </button>
            {sourceImg && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset crop
              </button>
            )}
          </div>

          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Center-cropped automatically to an exact 512 × 512 PNG before upload. Use PNG, JPEG, or WebP.
          </p>

          {sourceImg && (
            <div className="space-y-3 pt-1">
              <label className="block">
                <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-300 mb-1">
                  <span>Zoom</span>
                  <span className="tabular-nums">{zoom.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-300 mb-1">
                    <span>Horizontal pan</span>
                    <span className="tabular-nums">{Math.round(offsetX * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={offsetX}
                    onChange={(e) => setOffsetX(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </label>

                <label className="block">
                  <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-300 mb-1">
                    <span>Vertical pan</span>
                    <span className="tabular-nums">{Math.round(offsetY * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={offsetY}
                    onChange={(e) => setOffsetY(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </label>
              </div>
            </div>
          )}

          {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
        </div>
      </div>
    </div>
  );
}
