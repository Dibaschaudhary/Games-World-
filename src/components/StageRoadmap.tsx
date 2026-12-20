import { CheckCircle2, Circle, ArrowRight } from 'lucide-react';
import { BUILD_STAGES } from '../data/stages';

export function StageRoadmap() {
  return (
    <section aria-labelledby="roadmap-heading" className="space-y-6">
      <div className="space-y-2 max-w-2xl">
        <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Build progress</p>
        <h2 id="roadmap-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          10-Stage Delivery Plan
        </h2>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          All 10 stages of Games World are complete — explore the finished monorepo folders, database tables, schema file, and launch docs in /docs/.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
        {BUILD_STAGES.map((stage) => (
          <div
            key={stage.number}
            className={`px-4 sm:px-5 py-4 flex items-start gap-3.5 ${
              stage.status === 'next' ? 'bg-indigo-50/50 dark:bg-indigo-950/25' : ''
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {stage.status === 'completed' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              ) : stage.status === 'next' ? (
                <ArrowRight className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              ) : (
                <Circle className="w-5 h-5 text-slate-300 dark:text-slate-700" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {String(stage.number).padStart(2, '0')}
                </span>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {stage.title}
                </h3>
                <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                <span
                  className={`text-xs font-medium ${
                    stage.status === 'completed'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : stage.status === 'next'
                        ? 'text-indigo-700 dark:text-indigo-400'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {stage.status === 'completed'
                    ? 'Done'
                    : stage.status === 'next'
                      ? 'Up next — reply “next” in chat'
                      : 'Queued'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {stage.shortDesc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
