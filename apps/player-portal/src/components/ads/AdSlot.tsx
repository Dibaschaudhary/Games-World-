import { useQuery } from '@tanstack/react-query';
import { gamesApi } from '../../api/games';
import type { AdSlotData } from '../../types';

interface AdSlotProps {
  placement: AdSlotData['placement'];
  className?: string;
}

export function AdSlot({ placement, className = '' }: AdSlotProps) {
  const { data } = useQuery({
    queryKey: ['ad-slots', placement],
    queryFn: () => gamesApi.getAdSlots(placement),
    staleTime: 5 * 60_000,
  });

  const slot = data?.slots?.[0];
  if (!slot) return null;

  const isSidebar = placement === 'GAME_SIDEBAR';

  return (
    <aside
      aria-label="Advertisement"
      data-ad-slot={slot.name}
      data-ad-provider={slot.provider}
      className={`rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-900/60 flex flex-col items-center justify-center text-center p-4 ${
        isSidebar ? 'min-h-[250px]' : 'min-h-[90px]'
      } ${className}`}
    >
      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
        Advertisement · {slot.provider}
      </span>
      <span className="text-xs text-slate-400 dark:text-slate-500 mt-1">
        {slot.width ?? 'auto'} × {slot.height ?? 'auto'} slot ready for AdSense / AdinPlay
      </span>
    </aside>
  );
}
