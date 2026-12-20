import { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Copy, FileCode, Folder, FolderOpen, Search } from 'lucide-react';
import { DOMAIN_ISOLATION, MONOREPO_TREE, PLAIN_TREE_TEXT, type TreeNode } from '../data/folderTree';

function collectAllFolderIds(nodes: TreeNode[]): string[] {
  const ids: string[] = [];
  for (const node of nodes) {
    if (node.type === 'folder' && node.children?.length) {
      ids.push(node.id, ...collectAllFolderIds(node.children));
    }
  }
  return ids;
}

function filterTree(nodes: TreeNode[], query: string): TreeNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return nodes;
  const result: TreeNode[] = [];
  for (const node of nodes) {
    const matchesSelf =
      node.name.toLowerCase().includes(q) ||
      node.purpose.toLowerCase().includes(q) ||
      (node.tag?.toLowerCase().includes(q) ?? false);
    const matchingChildren = node.children ? filterTree(node.children, q) : [];
    if (matchesSelf || matchingChildren.length > 0) {
      result.push({
        ...node,
        children: matchingChildren.length > 0 ? matchingChildren : node.children,
      });
    }
  }
  return result;
}

const ALL_FOLDER_IDS = collectAllFolderIds(MONOREPO_TREE);

export function FolderTreeExplorer() {
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(['root', 'apps', 'player-portal', 'developer-portal', 'admin-panel', 'server', 'database', 'packages']),
  );
  const [selectedId, setSelectedId] = useState<string>('player-portal');
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredTree = useMemo(() => filterTree(MONOREPO_TREE, search), [search]);

  const flatMap = useMemo(() => {
    const map = new Map<string, TreeNode>();
    const walk = (nodes: TreeNode[]) => {
      for (const n of nodes) {
        map.set(n.id, n);
        if (n.children) walk(n.children);
      }
    };
    walk(MONOREPO_TREE);
    return map;
  }, []);

  const selectedNode = flatMap.get(selectedId) ?? MONOREPO_TREE[0];

  const toggleFolder = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(PLAIN_TREE_TEXT);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted environments
    }
  };

  const renderNode = (node: TreeNode, depth: number) => {
    const hasChildren = Boolean(node.children?.length);
    const isOpen = search.trim().length > 0 || expanded.has(node.id);
    const isSelected = selectedId === node.id;

    return (
      <div key={node.id}>
        <button
          type="button"
          onClick={() => {
            setSelectedId(node.id);
            if (hasChildren) toggleFolder(node.id);
          }}
          style={{ paddingLeft: `${depth * 18 + 12}px` }}
          className={`w-full min-h-[42px] pr-3 py-2 flex items-center gap-2 text-left text-sm rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            isSelected
              ? 'bg-indigo-50 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200 font-medium'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
          }`}
        >
          <span className="w-4 h-4 shrink-0 flex items-center justify-center text-slate-400">
            {hasChildren ? (
              isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />
            ) : null}
          </span>
          {node.type === 'folder' ? (
            isOpen ? (
              <FolderOpen className="w-4 h-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            ) : (
              <Folder className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" />
            )
          ) : (
            <FileCode className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" />
          )}
          <span className="font-mono text-[13px] truncate">{node.name}</span>
          {node.tag ? (
            <span className="ml-auto pl-2 text-xs text-slate-400 dark:text-slate-500 capitalize shrink-0 hidden sm:inline">
              {node.tag}
            </span>
          ) : null}
        </button>
        {hasChildren && isOpen ? (
          <div className="mt-0.5">{node.children!.map((child) => renderNode(child, depth + 1))}</div>
        ) : null}
      </div>
    );
  };

  return (
    <section aria-labelledby="step-1-heading" className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Step 1 of 10</p>
          <h2 id="step-1-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Monorepo Folder Structure
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Everything lives in one Git repository so you can browse, edit, and back up the whole platform easily from your phone. Tap any folder below to read what it does.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              setExpanded((prev) => (prev.size > 2 ? new Set(['root']) : new Set(ALL_FOLDER_IDS)))
            }
            className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {expanded.size > 2 ? 'Collapse All' : 'Expand All'}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[40px] px-4 py-2 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Tree'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter folders or files (e.g. upload, sdk, admin)"
              aria-label="Filter folder tree"
              className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="divide-y divide-transparent space-y-0.5 max-h-[540px] overflow-y-auto code-scroll pr-1">
            {filteredTree.length > 0 ? (
              filteredTree.map((node) => renderNode(node, 0))
            ) : (
              <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No folders matched “{search}”. Try clearing the filter.
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="capitalize">{selectedNode.type}</span>
              {selectedNode.tag ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{selectedNode.tag} area</span>
                </>
              ) : null}
            </div>
            <h3 className="font-mono text-base font-semibold text-slate-900 dark:text-white break-all">
              {selectedNode.name}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {selectedNode.purpose}
            </p>
            {selectedNode.children?.length ? (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                  Contains {selectedNode.children.length} direct{' '}
                  {selectedNode.children.length === 1 ? 'item' : 'items'}
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
                  {selectedNode.children.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(c.id);
                        setExpanded((prev) => new Set(prev).add(selectedNode.id));
                      }}
                      className="hover:text-indigo-600 dark:hover:text-indigo-400 underline decoration-slate-300 dark:decoration-slate-700 underline-offset-4"
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Why we use 4 separate domains
            </h3>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {DOMAIN_ISOLATION.map((row) => (
                <div key={row.domain} className="p-4 space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <span className="font-mono text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      {row.domain}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{row.app}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {row.role}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
