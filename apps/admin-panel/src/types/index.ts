export type GameStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'UNPUBLISHED';
export type ReportStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED';
export type CommentStatus = 'VISIBLE' | 'HIDDEN' | 'REMOVED';
export type PayoutStatus = 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';
export type AdSlotPlacement =
  | 'HOME_BANNER'
  | 'SIDEBAR'
  | 'GAME_PAGE_TOP'
  | 'GAME_PAGE_BOTTOM'
  | 'PRE_ROLL'
  | 'INTERSTITIAL'
  | 'REWARDED';

export interface AdminUser {
  id: string;
  email: string;
  username: string;
  displayName?: string | null;
  role: 'PLAYER' | 'DEVELOPER' | 'ADMIN';
  emailVerified: boolean;
}

export interface AnalyticsPayload {
  overview: {
    usersCount: number;
    developersCount: number;
    liveGamesCount: number;
    pendingGamesCount: number;
    openReportsCount: number;
    pendingPayoutsCount: number;
    totalPlays: number;
    grossRevenueCents: number;
    developerRevenueCents: number;
    platformRevenueCents: number;
  };
  daily: Array<{
    date: string;
    plays: number;
    revenueCents: string;
  }>;
}

export interface ReviewGameItem {
  id: string;
  title: string;
  slug: string;
  shortDescription?: string | null;
  description: string;
  controlsText?: string | null;
  thumbnailUrl: string;
  coverImageUrl?: string | null;
  status: GameStatus;
  rejectionReason?: string | null;
  version: string;
  gameUrl?: string | null;
  width: number;
  height: number;
  orientation: 'LANDSCAPE' | 'PORTRAIT' | 'ANY';
  mobileSupported: boolean;
  multiplayer: boolean;
  usesSdk: boolean;
  isFeatured: boolean;
  featuredOrder: number;
  playsCount: number;
  avgRating: number;
  createdAt: string;
  updatedAt: string;
  category?: { name: string; slug: string };
  developer: {
    id: string;
    username: string;
    email: string;
    developerProfile?: { studioName: string; isVerified: boolean } | null;
  };
  activeVersion?: {
    id: string;
    versionNumber: string;
    entryUrl: string;
    zipSizeBytes: number;
    fileCount: number;
    changelog?: string | null;
  } | null;
  screenshots?: Array<{ id: string; imageUrl: string }>;
}

export interface ManagedUser {
  id: string;
  email: string;
  username: string;
  displayName?: string | null;
  role: 'PLAYER' | 'DEVELOPER' | 'ADMIN';
  emailVerified: boolean;
  isBanned: boolean;
  banReason?: string | null;
  createdAt: string;
  developerProfile?: {
    id: string;
    studioName: string;
    isVerified: boolean;
    revenueSharePercent: number;
  } | null;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  iconName?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface ReportItem {
  id: string;
  targetType: 'GAME' | 'COMMENT' | 'USER';
  targetId: string;
  reason: string;
  details?: string | null;
  status: ReportStatus;
  resolutionNote?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
  reporter?: { id: string; username: string; email: string } | null;
  resolvedBy?: { id: string; username: string } | null;
}

export interface CommentModItem {
  id: string;
  content: string;
  status: CommentStatus;
  createdAt: string;
  user: { id: string; username: string; email: string };
  game: { id: string; title: string; slug: string };
}

export interface AdSlotItem {
  id: string;
  name: string;
  placement: AdSlotPlacement;
  provider: string;
  adUnitCode: string;
  width?: number | null;
  height?: number | null;
  isEnabled: boolean;
  cpmCents: number;
}

export interface AdminPayoutItem {
  id: string;
  amountCents: number;
  currency: string;
  status: PayoutStatus;
  method: string;
  destinationSummary: string;
  transactionRef?: string | null;
  rejectionReason?: string | null;
  requestedAt: string;
  processedAt?: string | null;
  developerProfile: {
    id: string;
    studioName: string;
    user: { id: string; email: string; username: string };
  };
}

export interface PlatformSettingItem {
  key: string;
  value: unknown;
  description?: string | null;
  updatedAt?: string;
}

export interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: unknown;
  ipAddress?: string | null;
  createdAt: string;
  actor: { id: string; username: string; email: string };
}

export function formatMoney(cents: string | number): string {
  const num = Number(cents) || 0;
  return `$${(num / 100).toFixed(2)}`;
}
