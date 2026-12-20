# `@gamesworld/sdk` (`games-world-sdk.js`)

Zero-dependency browser SDK exposing the global **`GamesWorld`** object for HTML5 games hosted on **Games World**.

## Files
- `games-world-sdk.js` — Drop-in browser script (IIFE + CommonJS export)
- `games-world-sdk.d.ts` — Full TypeScript definitions
- `demo-game/index.html` — Playable **Pulse Catcher** demo exercising every SDK method

## Quick Start

Add `games-world-sdk.js` before your game bundle in `index.html`:

```html
<script src="https://cdn.gamesworld.example/sdk/games-world-sdk.js"></script>
<script>
  GamesWorld.init({
    debug: false,
    // Optional: include apiBaseUrl + gameToken for direct cloud saves and leaderboards
    // apiBaseUrl: 'https://api.gamesworld.example',
    // gameToken: 'gw_sdk_your_token_here',
  });
</script>
```

## API Reference

| Method | Purpose |
| --- | --- |
| `GamesWorld.init(options)` | Initializes the `postMessage` bridge (verifying `event.origin`) and resolves the current user. |
| `GamesWorld.gameStart(meta)` | Notifies the Games World portal that active gameplay started. |
| `GamesWorld.gameEnd(score)` | Notifies the portal that the round ended and optionally passes the score. |
| `GamesWorld.showAd({ type })` | Requests `'interstitial'` or `'rewarded'` ads while firing `onPause`/`onResume`. |
| `GamesWorld.saveData(key, data)` | Saves player progress to `/api/sdk/saves` (with `localStorage` fallback). |
| `GamesWorld.loadData(key)` | Loads saved player progress (cloud first, then `localStorage`). |
| `GamesWorld.submitScore(score, opts)` | Posts a high score to `/api/sdk/leaderboard` (with `localStorage` fallback). |
| `GamesWorld.getLeaderboard(opts)` | Reads top scores for a leaderboard key. |
| `GamesWorld.getUser()` | Returns the active signed-in player object or `null` for guests. |
| `GamesWorld.onPause(cb)` | Registers a handler called before ads or portal pauses. Returns an unsubscribe function. |
| `GamesWorld.onResume(cb)` | Registers a handler called when gameplay should resume. Returns an unsubscribe function. |

## Try the Demo Locally

```bash
cd packages/sdk
npm run demo
```

Open `http://localhost:3010` — note that to serve `../games-world-sdk.js`, serve from `packages/sdk`:

```bash
cd packages/sdk
npx --yes serve . -l 3010
```

Then visit `http://localhost:3010/demo-game/`.
