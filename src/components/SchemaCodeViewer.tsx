import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import rawPrismaSchema from '../../database/prisma/schema.prisma?raw';

interface SchemaCodeViewerProps {
  highlightModel: string | null;
  onClearHighlight: () => void;
}

const JUMP_SECTIONS = [
  { label: 'Enums', marker: '// ENUMS' },
  { label: 'Users & Auth', marker: 'model User {' },
  { label: 'Games & Files', marker: 'model Game {' },
  { label: 'Plays & SDK', marker: 'model Play {' },
  { label: 'Ads & Money', marker: 'model AdSlot {' },
  { label: 'Moderation', marker: 'model Report {' },
];

export function SchemaCodeViewer({ highlightModel, onClearHighlight }: SchemaCodeViewerProps) {
  const [copied, setCopied] = useState(false);
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const lineRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const lines = useMemo(() => rawPrismaSchema.split('\n'), []);

  const scrollToMarker = (marker: string) => {
    const idx = lines.findIndex((line) => line.includes(marker));
    if (idx === -1) return;
    const lineNum = idx + 1;
    setActiveLine(lineNum);
    const el = lineRefs.current.get(lineNum);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  useEffect(() => {
    if (!highlightModel) return;
    scrollToMarker(`model ${highlightModel} {`);
    const timer = window.setTimeout(() => {
      onClearHighlight();
    }, 2400);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightModel]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawPrismaSchema);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted environments
    }
  };

  const handleDownload = () => {
    const blob = new Blob([rawPrismaSchema], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'schema.prisma';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-labelledby="schema-file-heading" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            database/prisma/schema.prisma
          </p>
          <h2 id="schema-file-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Complete Prisma Schema File
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            This is the exact file saved in the project with zero placeholders ({lines.length} lines, 25 models, 14 enums). Copy or download it straight to your phone.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[40px] px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[40px] px-4 py-2 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Schema'}</span>
          </button>
        </div>
      </div>

      {/* Quick section jump buttons */}
      <div className="flex items-center gap-2 overflow-x-auto code-scroll pb-1">
        {JUMP_SECTIONS.map((sec) => (
          <button
            key={sec.label}
            type="button"
            onClick={() => scrollToMarker(sec.marker)}
            className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors whitespace-nowrap shrink-0"
          >
            {sec.label}
          </button>
        ))}
      </div>

      <div className="bg-slate-950 text-slate-100 border border-slate-800 rounded-xl overflow-hidden">
        <div className="max-h-[620px] overflow-auto code-scroll py-4 text-[12px] sm:text-[13px] leading-6 font-mono">
          {lines.map((line, index) => {
            const lineNum = index + 1;
            const isHighlighted = activeLine === lineNum;
            const isComment = line.trim().startsWith('//');
            const isHeaderDecl = line.startsWith('model ') || line.startsWith('enum ') || line.startsWith('datasource ') || line.startsWith('generator ');

            return (
              <div
                key={lineNum}
                ref={(el) => {
                  if (el) lineRefs.current.set(lineNum, el);
                  else lineRefs.current.delete(lineNum);
                }}
                className={`flex min-w-max px-4 ${
                  isHighlighted ? 'bg-indigo-500/20' : 'hover:bg-slate-900/80'
                }`}
              >
                <span className="w-10 pr-4 text-right select-none text-slate-600 tabular-nums shrink-0">
                  {lineNum}
                </span>
                <span
                  className={
                    isComment
                      ? 'text-slate-500'
                      : isHeaderDecl
                        ? 'text-indigo-300 font-semibold'
                        : 'text-slate-200'
                  }
                >
                  {line || ' '}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
