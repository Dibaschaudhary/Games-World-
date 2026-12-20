export function GamesWorldLogo({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="16" fill="#4F46E5" />
        <path
          d="M18 26C18 21.5817 21.5817 18 26 18H38C42.4183 18 46 21.5817 46 26V36C46 41.5228 41.5228 46 36 46H34L30 41H34C37.3137 41 40 38.3137 40 35V27C40 24.7909 38.2091 23 36 23H28C25.7909 23 24 24.7909 24 27V35C24 36.1046 24.8954 37 26 37H29V42H26C21.5817 42 18 38.4183 18 34V26Z"
          fill="#FFFFFF"
        />
        <circle cx="28" cy="30" r="2.2" fill="#FFFFFF" />
        <circle cx="36" cy="30" r="2.2" fill="#A5B4FC" />
      </svg>
      <span className="font-bold text-lg tracking-tight text-slate-900 dark:text-white">
        Games World
      </span>
    </span>
  );
}
