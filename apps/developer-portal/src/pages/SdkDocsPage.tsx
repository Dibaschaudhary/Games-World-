import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CodeBlockProps {
  title: string;
  code: string;
}

function CodeBlock({ title, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-zinc-900">
        <span className="text-xs font-medium text-zinc-300">{title}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-xs leading-relaxed font-mono text-zinc-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const SNIPPETS = {
  include: `<script src="https://cdn.gamesworld.example/sdk/games-world-sdk.js"></script>
<script>
  GamesWorld.init({
    debug: false,
    // Optional: required only when calling direct REST endpoints
    gameToken: 'gw_sdk_your_token_here',
  });
</script>`,
  lifecycle: `// Call when the player enters active gameplay
GamesWorld.gameStart();

// Pause and mute game audio during platform ads or tab switches
GamesWorld.onPause(() => {
  gameEngine.pause();
  audio.mute();
});

GamesWorld.onResume(() => {
  audio.unmute();
  gameEngine.resume();
});

// Call when a round or run finishes
GamesWorld.gameEnd(finalScore);`,
  ads: `// Trigger an interstitial or rewarded ad break between levels
async function onNextLevel() {
  const result = await GamesWorld.showAd({ type: 'interstitial' });
  if (result.completed) {
    startNextLevel();
  }
}

async function onWatchForExtraLife() {
  const result = await GamesWorld.showAd({ type: 'rewarded' });
  if (result.rewarded) {
    grantExtraLife();
  }
}`,
  saves: `// Save JSON progress to the signed-in player's cloud slot (max 64 KB)
await GamesWorld.saveData('progress', {
  level: 4,
  coins: 280,
  unlockedSkins: ['cobalt', 'solar'],
});

// Load saved progress when the game boots
const saved = await GamesWorld.loadData('progress');
if (saved) {
  applySaveState(saved);
}`,
  leaderboard: `// Submit a score to the game leaderboard
await GamesWorld.submitScore(finalScore, {
  boardKey: 'default',
  metadata: { level: currentLevel },
});

// Fetch the top 10 players
const board = await GamesWorld.getLeaderboard({
  boardKey: 'default',
  limit: 10,
});
renderLeaderboard(board.entries);

// Read the current player (null for guests)
const player = await GamesWorld.getUser();
if (player) {
  console.log('Playing as', player.displayName || player.username);
}`,
};

export function SdkDocsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Games World SDK Documentation
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Connect your HTML5 game to ads, cloud saves, leaderboards, and player lifecycle events using{' '}
          <code className="font-mono text-xs">games-world-sdk.js</code> and the global{' '}
          <code className="font-mono text-xs">GamesWorld</code> object.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          1. Include and initialize
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Add the script tag inside your game&apos;s <code className="font-mono text-xs">index.html</code>{' '}
          before your main bundle. Games run inside a sandboxed iframe and communicate securely with the Games World portal via{' '}
          <code className="font-mono text-xs">postMessage</code>.
        </p>
        <CodeBlock title="index.html" code={SNIPPETS.include} />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          2. Gameplay lifecycle &amp; pause hooks
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Notify the portal when gameplay starts and stops, and register pause/resume callbacks so audio stops cleanly during ad breaks.
        </p>
        <CodeBlock title="lifecycle.js" code={SNIPPETS.lifecycle} />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          3. Requesting ads
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Call <code className="font-mono text-xs">GamesWorld.showAd()</code> at natural breaks (between rounds or for optional rewards). The portal automatically handles cooldowns and falls back gracefully if an ad is blocked or unavailable.
        </p>
        <CodeBlock title="ads.js" code={SNIPPETS.ads} />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          4. Cloud saves
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Persist player progress across devices with <code className="font-mono text-xs">saveData</code> and{' '}
          <code className="font-mono text-xs">loadData</code>. For guests, the SDK transparently falls back to in-frame storage when available.
        </p>
        <CodeBlock title="storage.js" code={SNIPPETS.saves} />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          5. Leaderboards &amp; player info
        </h2>
        <CodeBlock title="leaderboard.js" code={SNIPPETS.leaderboard} />
      </section>

      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
          Quick API reference
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
              <tr>
                <th className="py-2 pr-4 font-medium">Method</th>
                <th className="py-2 font-medium">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-zinc-700 dark:text-zinc-300">
              {[
                ['GamesWorld.init(options)', 'Initializes the postMessage bridge and optional game token.'],
                ['GamesWorld.gameStart()', 'Signals the start of active gameplay for session tracking.'],
                ['GamesWorld.gameEnd(score)', 'Marks the end of a round and optionally records the score.'],
                ['GamesWorld.showAd({ type })', 'Requests an interstitial or rewarded ad break.'],
                ['GamesWorld.saveData(key, value)', 'Saves JSON progress for the current player.'],
                ['GamesWorld.loadData(key)', 'Loads previously saved JSON progress.'],
                ['GamesWorld.submitScore(score, opts)', 'Posts a high score to the leaderboard API.'],
                ['GamesWorld.getLeaderboard(opts)', 'Returns ranked entries for a leaderboard key.'],
                ['GamesWorld.getUser()', 'Returns the active signed-in player profile or null.'],
                ['GamesWorld.onPause(cb) / onResume(cb)', 'Registers handlers invoked around ads or portal pauses.'],
              ].map(([method, desc]) => (
                <tr key={method}>
                  <td className="py-2.5 pr-4 font-mono whitespace-nowrap text-zinc-900 dark:text-zinc-100">
                    {method}
                  </td>
                  <td className="py-2.5">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
