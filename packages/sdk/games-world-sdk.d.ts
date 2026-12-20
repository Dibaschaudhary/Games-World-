export interface GamesWorldUser {
  id: string;
  username: string;
  displayName?: string | null;
}

export interface GamesWorldInitOptions {
  /** Enable console debug logs inside the game iframe. */
  debug?: boolean;
  /** Optional explicit Games World portal origin (defaults to document.referrer origin). */
  parentOrigin?: string;
  /** Optional API origin (e.g. https://api.gamesworld.example) for direct cloud saves and leaderboards. */
  apiBaseUrl?: string;
  /** Per-game SDK token generated in Games World Studio (passed as X-Game-Token). */
  gameToken?: string;
  /** Default leaderboard name (defaults to "default"). */
  boardName?: string;
}

export interface GamesWorldInitResult {
  ok: boolean;
  inIframe: boolean;
  user: GamesWorldUser | null;
}

export interface GamesWorldAdOptions {
  type?: 'interstitial' | 'rewarded';
  placement?: string;
}

export interface GamesWorldAdResult {
  ok: boolean;
  shown: boolean;
  completed: boolean;
  rewarded: boolean;
  placement: string;
}

export interface GamesWorldSaveResult {
  ok: boolean;
  source: 'cloud' | 'local';
  saveKey: string;
  updatedAt?: string;
}

export interface GamesWorldLeaderboardEntry {
  id: string;
  playerName: string;
  score: number;
  metadata?: Record<string, unknown>;
  submittedAt: string;
}

export interface GamesWorldLeaderboardOptions {
  boardName?: string;
  boardKey?: string;
  limit?: number;
}

export interface GamesWorldSubmitScoreOptions {
  boardName?: string;
  boardKey?: string;
  playerName?: string;
  metadata?: Record<string, unknown>;
}

export interface GamesWorldLeaderboardResponse {
  boardName: string;
  source: 'cloud' | 'local';
  entries: GamesWorldLeaderboardEntry[];
}

export interface GamesWorldSDK {
  readonly version: string;
  init(options?: GamesWorldInitOptions): Promise<GamesWorldInitResult>;
  gameStart(metadata?: Record<string, unknown>): Promise<{ ok: boolean }>;
  gameEnd(score?: number): Promise<{ ok: boolean; score?: number }>;
  showAd(options?: GamesWorldAdOptions | 'interstitial' | 'rewarded'): Promise<GamesWorldAdResult>;
  saveData(key: string, data: Record<string, unknown>): Promise<GamesWorldSaveResult>;
  saveData(data: Record<string, unknown>): Promise<GamesWorldSaveResult>;
  loadData<T = Record<string, unknown>>(key?: string): Promise<T | null>;
  submitScore(
    score: number,
    options?: GamesWorldSubmitScoreOptions,
  ): Promise<{ ok: boolean; source: 'cloud' | 'local'; entry: GamesWorldLeaderboardEntry }>;
  getLeaderboard(options?: GamesWorldLeaderboardOptions): Promise<GamesWorldLeaderboardResponse>;
  getUser(): Promise<GamesWorldUser | null>;
  onPause(callback: () => void): () => void;
  onResume(callback: () => void): () => void;
}

declare global {
  interface Window {
    GamesWorld: GamesWorldSDK;
  }
  const GamesWorld: GamesWorldSDK;
}
