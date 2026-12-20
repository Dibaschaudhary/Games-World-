export type SchemaGroup =
  | 'All'
  | 'Accounts'
  | 'Games & Files'
  | 'Activity & SDK'
  | 'Ads & Money'
  | 'Moderation';

export interface ColumnDoc {
  name: string;
  type: string;
  note: string;
}

export interface TableDoc {
  model: string;
  tableName: string;
  group: Exclude<SchemaGroup, 'All'>;
  purpose: string;
  columns: ColumnDoc[];
  relations: string[];
}

export const SCHEMA_GROUPS: SchemaGroup[] = [
  'All',
  'Accounts',
  'Games & Files',
  'Activity & SDK',
  'Ads & Money',
  'Moderation',
];

export const TABLE_DOCS: TableDoc[] = [
  {
    model: 'User',
    tableName: 'users',
    group: 'Accounts',
    purpose: 'One account table shared by players, developers, and admins. Role decides which portal they can open.',
    columns: [
      { name: 'id', type: 'String (PK)', note: 'Unique CUID identifier' },
      { name: 'email / username', type: 'String (Unique)', note: 'Login email and public handle' },
      { name: 'passwordHash', type: 'String?', note: 'Hashed password (empty for Google-only signups)' },
      { name: 'role', type: 'UserRole', note: 'PLAYER, DEVELOPER, or ADMIN' },
      { name: 'authProvider / googleId', type: 'Enum / String?', note: 'Supports email + Google login' },
      { name: 'emailVerified', type: 'Boolean', note: 'Checked before developers can publish' },
      { name: 'isBanned / banReason', type: 'Boolean / String?', note: 'Admin moderation lock' },
    ],
    relations: ['developerProfile (1:1)', 'games (1:N)', 'plays, ratings, comments, favorites'],
  },
  {
    model: 'AuthToken',
    tableName: 'auth_tokens',
    group: 'Accounts',
    purpose: 'Stores hashed tokens for email verification, password resets, and logged-in refresh sessions.',
    columns: [
      { name: 'userId', type: 'String (FK)', note: 'Owner of the token' },
      { name: 'type', type: 'AuthTokenType', note: 'EMAIL_VERIFY, PASSWORD_RESET, REFRESH_SESSION' },
      { name: 'tokenHash', type: 'String (Unique)', note: 'Only the hash is stored for safety' },
      { name: 'expiresAt / revokedAt', type: 'DateTime', note: 'Allows instant logout or rotation' },
    ],
    relations: ['user (N:1)'],
  },
  {
    model: 'DeveloperProfile',
    tableName: 'developer_profiles',
    group: 'Accounts',
    purpose: 'Extra business details for creators: studio name, 70% revenue share, and payout totals.',
    columns: [
      { name: 'userId', type: 'String (Unique FK)', note: 'Links to one User account' },
      { name: 'studioName / studioSlug', type: 'String', note: 'Public brand shown on game pages' },
      { name: 'revenueSharePercent', type: 'Int (default 70)', note: 'Developer cut (e.g. 70% dev / 30% you)' },
      { name: 'payoutMethod / Details', type: 'String / Encrypted Text', note: 'AES-256-GCM encrypted payout details' },
      { name: 'totalEarningsCents', type: 'BigInt', note: 'Lifetime earnings stored safely in cents' },
      { name: 'totalPaidCents', type: 'BigInt', note: 'Amount already paid out' },
    ],
    relations: ['user (1:1)', 'revenueEvents (1:N)', 'payouts (1:N)', 'dailyEarnings (1:N)'],
  },
  {
    model: 'Category',
    tableName: 'categories',
    group: 'Games & Files',
    purpose: 'Main game genres shown in the homepage rows and navigation menu (Action, Puzzle, Racing).',
    columns: [
      { name: 'name / slug', type: 'String (Unique)', note: 'Display name and clean SEO URL slug' },
      { name: 'sortOrder', type: 'Int', note: 'Controls order on the homepage' },
      { name: 'isActive', type: 'Boolean', note: 'Hide a category without deleting games' },
    ],
    relations: ['games (1:N)'],
  },
  {
    model: 'Tag',
    tableName: 'tags',
    group: 'Games & Files',
    purpose: 'Flexible labels like "2D", "Drifting", "Co-op", or "Retro" for filtering and SEO pages.',
    columns: [
      { name: 'name / slug', type: 'String (Unique)', note: 'Human label and clean URL slug' },
    ],
    relations: ['games (via GameTag)'],
  },
  {
    model: 'Game',
    tableName: 'games',
    group: 'Games & Files',
    purpose: 'The core game record containing metadata, review status, dimensions, mobile support, and cached stats.',
    columns: [
      { name: 'title / slug', type: 'String / Unique', note: 'Shown in cards and clean /games/slug URL' },
      { name: 'categoryId / developerId', type: 'String (FK)', note: 'Category and creator user link' },
      { name: 'thumbnailUrl / coverImageUrl', type: 'String', note: '512x512 icon plus wide banner' },
      { name: 'status', type: 'GameStatus', note: 'DRAFT, PENDING, APPROVED, REJECTED, UNPUBLISHED' },
      { name: 'gameUrl / activeVersionId', type: 'String? / FK?', note: 'Points to the live version on games.mysite.com' },
      { name: 'width / height / orientation', type: 'Int / Enum', note: 'Frame sizing for landscape, portrait, or any' },
      { name: 'mobileSupported / multiplayer', type: 'Boolean', note: 'Used by Player Portal filters' },
      { name: 'sdkTokenHash', type: 'String? (Unique)', note: 'SHA-256 hash of per-game SDK token' },
      { name: 'playsCount / avgRating', type: 'Int / Float', note: 'Cached totals so homepage loads fast' },
    ],
    relations: ['developer, reviewer, category', 'versions, files, screenshots, tags', 'plays, ratings, comments, favorites, saves, leaderboard, dailyStats'],
  },
  {
    model: 'GameTag',
    tableName: 'game_tags',
    group: 'Games & Files',
    purpose: 'Join table connecting games and tags so one game can have many tags.',
    columns: [
      { name: 'gameId + tagId', type: 'Composite PK', note: 'Prevents attaching the same tag twice' },
    ],
    relations: ['game (N:1)', 'tag (N:1)'],
  },
  {
    model: 'GameScreenshot',
    tableName: 'game_screenshots',
    group: 'Games & Files',
    purpose: 'Gallery images uploaded by developers to show off gameplay before clicking Play.',
    columns: [
      { name: 'gameId', type: 'String (FK)', note: 'Parent game' },
      { name: 'imageUrl / storageKey', type: 'String', note: 'Public link and R2/S3 delete key' },
      { name: 'sortOrder', type: 'Int', note: 'Display order in carousel' },
    ],
    relations: ['game (N:1)'],
  },
  {
    model: 'GameVersion',
    tableName: 'game_versions',
    group: 'Games & Files',
    purpose: 'Keeps every uploaded ZIP release so developers can update safely or roll back with one click.',
    columns: [
      { name: 'versionNumber', type: 'String', note: 'e.g. 1.0.0, 1.1.0 (unique per game)' },
      { name: 'storagePrefix / entryUrl', type: 'String', note: 'Folder & index.html URL on the game CDN' },
      { name: 'zipSizeBytes / fileCount', type: 'Int', note: 'Enforces upload quotas and auditing' },
      { name: 'checksum', type: 'String?', note: 'SHA-256 checksum of uploaded ZIP archive' },
    ],
    relations: ['game (N:1)', 'uploadedBy (User)', 'files (1:N)'],
  },
  {
    model: 'GameFile',
    tableName: 'game_files',
    group: 'Games & Files',
    purpose: 'Inventory of every individual asset (index.html, JS, images, audio) stored in R2 or S3.',
    columns: [
      { name: 'kind', type: 'GameFileKind', note: 'ZIP_ARCHIVE, INDEX_HTML, THUMBNAIL, GAME_ASSET...' },
      { name: 'path / storageKey', type: 'String', note: 'Path inside the build and unique object key' },
      { name: 'mimeType / sizeBytes / sha256', type: 'String / Int', note: 'Security check and safe Content-Type headers' },
    ],
    relations: ['game (N:1)', 'version (N:1 optional)'],
  },
  {
    model: 'Play',
    tableName: 'plays',
    group: 'Activity & SDK',
    purpose: 'Logs every game session so you can show Most Played, Continue Playing, and country charts.',
    columns: [
      { name: 'gameId / userId?', type: 'String (FK)', note: 'Supports both logged-in and guest players' },
      { name: 'sessionId', type: 'String', note: 'Groups heartbeats from the same play session' },
      { name: 'durationSec', type: 'Int', note: 'Total seconds played for average play time' },
      { name: 'country / deviceType', type: 'String?', note: '2-letter country code & mobile/desktop' },
    ],
    relations: ['game (N:1)', 'user (N:1 optional)'],
  },
  {
    model: 'Rating',
    tableName: 'ratings',
    group: 'Activity & SDK',
    purpose: 'Records each user’s like/dislike vote (and optional 1–5 star score) once per game.',
    columns: [
      { name: 'gameId + userId', type: 'Unique', note: 'One vote per player per game' },
      { name: 'vote', type: 'VoteType', note: 'LIKE or DISLIKE' },
      { name: 'stars', type: 'Int?', note: 'Optional 1–5 star rating' },
    ],
    relations: ['game (N:1)', 'user (N:1)'],
  },
  {
    model: 'Comment',
    tableName: 'comments',
    group: 'Activity & SDK',
    purpose: 'Player comments and replies underneath each game, with a moderation status flag.',
    columns: [
      { name: 'content', type: 'Text', note: 'Sanitized player message' },
      { name: 'parentId', type: 'String?', note: 'Allows threaded replies' },
      { name: 'status', type: 'CommentStatus', note: 'VISIBLE, HIDDEN, or DELETED' },
    ],
    relations: ['game, user', 'parent / replies (self-relation)'],
  },
  {
    model: 'Favorite',
    tableName: 'favorites',
    group: 'Activity & SDK',
    purpose: 'Saved games list so players can quickly jump back to games they love.',
    columns: [
      { name: 'gameId + userId', type: 'Unique', note: 'Prevents duplicate hearts' },
      { name: 'createdAt', type: 'DateTime', note: 'Sorts newest favorites first' },
    ],
    relations: ['game (N:1)', 'user (N:1)'],
  },
  {
    model: 'GameSave',
    tableName: 'game_saves',
    group: 'Activity & SDK',
    purpose: 'Cloud save storage used by games-world-sdk.js GamesWorld.saveData() and loadData().',
    columns: [
      { name: 'gameId + userId + saveKey', type: 'Unique', note: 'Supports named save slots per game' },
      { name: 'data', type: 'Json', note: 'Player level, coins, unlocked skins, etc.' },
    ],
    relations: ['game (N:1)', 'user (N:1)'],
  },
  {
    model: 'LeaderboardEntry',
    tableName: 'leaderboard_entries',
    group: 'Activity & SDK',
    purpose: 'High scores sent from games via the SDK, indexed for fast top-10 queries.',
    columns: [
      { name: 'boardName', type: 'String', note: 'Supports daily, weekly, or per-mode boards' },
      { name: 'playerName / score', type: 'String / Int', note: 'Indexed descending for instant rankings' },
      { name: 'metadata', type: 'Json?', note: 'Optional level, time, or character data' },
    ],
    relations: ['game (N:1)', 'user (N:1 optional)'],
  },
  {
    model: 'AdSlot',
    tableName: 'ad_slots',
    group: 'Ads & Money',
    purpose: 'Lets the admin turn AdSense or AdinPlay placements on/off without editing code.',
    columns: [
      { name: 'placement', type: 'AdSlotPlacement', note: 'Banner, Sidebar, Pre-roll, Rewarded' },
      { name: 'provider / adUnitCode', type: 'String / Text', note: 'Ad network name and slot code' },
      { name: 'isEnabled / cpmCents', type: 'Boolean / Int', note: 'Toggle live ads and estimated eCPM' },
    ],
    relations: ['revenueEvents (1:N)'],
  },
  {
    model: 'RevenueEvent',
    tableName: 'revenue_events',
    group: 'Ads & Money',
    purpose: 'Ledger row recorded every time an ad earns money, locking in the 70/30 split permanently.',
    columns: [
      { name: 'grossAmountCents', type: 'Int', note: 'Total earned before splitting' },
      { name: 'developerShareCents', type: 'Int', note: 'Developer cut (e.g. 70%)' },
      { name: 'platformShareCents', type: 'Int', note: 'Your platform cut (e.g. 30%)' },
      { name: 'sharePercentApplied', type: 'Int', note: 'Snapshot so future rate changes never rewrite history' },
    ],
    relations: ['game, developerProfile, adSlot?'],
  },
  {
    model: 'Payout',
    tableName: 'payouts',
    group: 'Ads & Money',
    purpose: 'Tracks developer withdrawal requests from Pending to Approved to Paid.',
    columns: [
      { name: 'amountCents / currency', type: 'Int / String', note: 'Requested withdrawal amount (USD)' },
      { name: 'status', type: 'PayoutStatus', note: 'PENDING, APPROVED, PAID, or REJECTED' },
      { name: 'method / destinationSummary', type: 'String', note: 'PayPal/bank summary shown to admin' },
      { name: 'transactionRef', type: 'String?', note: 'Receipt or transfer ID once paid' },
    ],
    relations: ['developerProfile (N:1)'],
  },
  {
    model: 'DailyGameStats',
    tableName: 'daily_game_stats',
    group: 'Ads & Money',
    purpose: 'Nightly roll-up of plays, unique players, duration, impressions, and revenue per game per day.',
    columns: [
      { name: 'gameId + date', type: 'Unique', note: 'One summary row per game per UTC day' },
      { name: 'plays / uniquePlayers', type: 'Int', note: 'Aggregated from Play sessions' },
      { name: 'totalDurationSec / impressions', type: 'Int', note: 'Powers fast analytics charts' },
      { name: 'revenueCents', type: 'BigInt', note: 'Daily gross revenue in integer cents' },
    ],
    relations: ['game (N:1)'],
  },
  {
    model: 'DailyDeveloperEarnings',
    tableName: 'daily_developer_earnings',
    group: 'Ads & Money',
    purpose: 'Nightly roll-up of gross, developer share, and platform share earnings per studio per day.',
    columns: [
      { name: 'developerProfileId + date', type: 'Unique', note: 'One earnings summary per studio per UTC day' },
      { name: 'grossCents', type: 'BigInt', note: 'Total ad revenue before split' },
      { name: 'developerShareCents', type: 'BigInt', note: 'Studio share after applying split %' },
      { name: 'platformShareCents', type: 'BigInt', note: 'Games World platform share' },
    ],
    relations: ['developerProfile (N:1)'],
  },
  {
    model: 'Report',
    tableName: 'reports',
    group: 'Moderation',
    purpose: 'Lets players flag broken games, stolen assets, spam comments, or abusive users.',
    columns: [
      { name: 'targetType / targetId', type: 'Enum / String', note: 'Points to a GAME, COMMENT, or USER' },
      { name: 'reason / details', type: 'String / Text?', note: 'Why it was flagged' },
      { name: 'status / resolutionNote', type: 'Enum / Text?', note: 'OPEN, REVIEWING, RESOLVED, DISMISSED' },
    ],
    relations: ['reporter (User?)', 'resolvedBy (User?)'],
  },
  {
    model: 'Notification',
    tableName: 'notifications',
    group: 'Moderation',
    purpose: 'In-app alerts when a game is approved, rejected (with reason), commented on, or paid out.',
    columns: [
      { name: 'type', type: 'NotificationType', note: 'Event category for icon & filtering' },
      { name: 'title / message / linkUrl', type: 'String', note: 'Clickable alert inside the portal' },
      { name: 'isRead / readAt', type: 'Boolean / DateTime?', note: 'Tracks unread badge count' },
    ],
    relations: ['user (N:1)'],
  },
  {
    model: 'PlatformSetting',
    tableName: 'platform_settings',
    group: 'Moderation',
    purpose: 'Simple key-value table for global rules like default revenue share, max ZIP MB, or maintenance mode.',
    columns: [
      { name: 'key', type: 'String (PK)', note: 'e.g. default_revenue_share_percent' },
      { name: 'value', type: 'Json', note: 'Flexible config value' },
    ],
    relations: ['Standalone config table'],
  },
  {
    model: 'AuditLog',
    tableName: 'audit_logs',
    group: 'Moderation',
    purpose: 'Security journal showing which admin approved a game, banned a user, or marked a payout paid.',
    columns: [
      { name: 'actorId', type: 'String? (FK)', note: 'Who performed the action' },
      { name: 'action / entityType / entityId', type: 'String', note: 'What changed and on which record' },
      { name: 'details / ipAddress', type: 'Json? / String?', note: 'Before/after context for safety reviews' },
    ],
    relations: ['actor (User?)'],
  },
];

export const SCHEMA_TIPS = [
  {
    title: 'Money stored in cents',
    body: 'Using integer cents (e.g. 1499 instead of 14.99) prevents tiny rounding errors when splitting 70% developer / 30% platform revenue.',
  },
  {
    title: 'One-click version rollback',
    body: 'GameVersion stores every uploaded ZIP separately. Changing Game.activeVersionId lets a developer undo a buggy update instantly.',
  },
  {
    title: 'Safe against stolen sessions',
    body: 'AuthToken only saves a hash of each refresh token, and users never get plain passwords stored anywhere.',
  },
  {
    title: 'Ready for the SDK later',
    body: 'GameSave, LeaderboardEntry, and Game.sdkTokenHash are already wired in so Stage 7 (games-world-sdk.js) plugs right in without rewriting the database.',
  },
];
