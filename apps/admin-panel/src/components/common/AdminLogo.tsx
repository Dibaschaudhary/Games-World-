export function AdminLogo({ compact = false }: { compact?: boolean }) {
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
        <rect width="64" height="64" rx="16" fill="#0f172a" />
        <path
          d="M32 13L47 19.5V31.5C47 41.2 40.6 48.9 32 52C23.4 48.9 17 41.2 17 31.5V19.5L32 13Z"
          fill="#4f46e5"
        />
        <path
          d="M25.5 32.5L30 37L39 27.5"
          stroke="#ffffff"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <span className="flex items-baseline gap-1.5 whitespace-nowrap">
          <span className="font-bold tracking-tight text-zinc-900 dark:text-zinc-50 text-base">
            Games World
          </span>
          <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Admin
          </span>
        </span>
      )}
    </span>
  );
}
