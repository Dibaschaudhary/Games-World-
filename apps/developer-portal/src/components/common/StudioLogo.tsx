export function StudioLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill="#4f46e5" />
        <path
          d="M22 25h20c5.523 0 10 4.477 10 10v2c0 4.97-4.03 9-9 9-2.83 0-5.49-1.33-7.2-3.58l-1.15-1.52A3.2 3.2 0 0 0 32.1 39.6h-.2a3.2 3.2 0 0 0-2.55 1.3l-1.15 1.52A8.99 8.99 0 0 1 21 46c-4.97 0-9-4.03-9-9v-2c0-5.523 4.477-10 10-10Z"
          fill="#ffffff"
        />
        <rect x="20" y="33" width="8" height="2.8" rx="1.4" fill="#4f46e5" />
        <rect x="22.6" y="30.4" width="2.8" height="8" rx="1.4" fill="#4f46e5" />
        <circle cx="40.5" cy="32.5" r="2.1" fill="#4f46e5" />
        <circle cx="44.5" cy="36.2" r="2.1" fill="#06b6d4" />
      </svg>
      {!compact && (
        <span className="flex items-baseline gap-1.5 whitespace-nowrap">
          <span className="font-bold tracking-tight text-zinc-900 dark:text-zinc-50 text-base">
            Games World
          </span>
          <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Studio
          </span>
        </span>
      )}
    </span>
  );
}
