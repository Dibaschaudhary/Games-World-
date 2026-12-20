export type GameStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'UNPUBLISHED';

export interface DevUser {
  id: string;
  email: string;
  username: string;
  displayName?: string | null;
  role: 'PLAYER' | 'DEVELOPER' | 'ADMIN';
  emailVerified: boolean;
}

export interface StudioProfile {
  id: string;
  userId: string;
  studioName: string;
  studioSlug: string;
  bio?: string | null;
  websiteUrl?: string | null;
  supportEmail?: string | null;
  twitterUrl?: string | null;
  discordUrl?: string | null;
  revenueSharePercent: number;
  payoutMethod?: string | null;
  isVerified: boolean;
  totalEarningsCents: string;
  totalPaidCents: string;
}

export interface GameVersionItem {
  id: string;
  versionNumber: string;
  entryUrl: string;
  zipSizeBytes: number;
  fileCount: number;
  changelog?: string | null;
  checksum?: string | null;
  createdAt: string;
}

export interface DevGameItem {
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
  activeVersionId?: string | null;
  gameUrl?: string | null;
  width: number;
  height: number;
  orientation: 'LANDSCAPE' | 'PORTRAIT' | 'ANY';
  mobileSupported: boolean;
  multiplayer: boolean;
  usesSdk: boolean;
  playsCount: number;
  likesCount: number;
  dislikesCount: number;
  avgRating: number;
  avgDurationSec: number;
  createdAt: string;
  updatedAt: string;
  category?: { id: string; name: string; slug: string };
  activeVersion?: GameVersionItem | null;
  versions?: GameVersionItem[];
  tags?: Array<{ tag: { id: string; name: string; slug: string } }>;
  _count?: { versions: number; comments: number; plays: number };
}

export interface DashboardPayload {
  summary: {
    gamesCount: number;
    liveGamesCount: number;
    totalPlays: number;
    avgDurationSec: number;
    avgRating: number;
    revenueSharePercent: number;
    totalEarningsCents: string;
    totalPaidCents: string;
    pendingPayoutsCents: string;
    availableBalanceCents: string;
  };
  dailyStats: Array<{
    date: string;
    plays: number;
    uniquePlayers: number;
    totalDurationSec: number;
    revenueCents: string;
  }>;
  dailyEarnings: Array<{
    date: string;
    grossCents: string;
    developerShareCents: string;
    platformShareCents: string;
  }>;
  countries: Array<{ country: string; plays: number }>;
}

export interface EarningsPayload {
  revenueSharePercent: number;
  minPayoutCents: number;
  balances: {
    totalEarningsCents: string;
    totalPaidCents: string;
    pendingPayoutsCents: string;
    availableBalanceCents: string;
  };
  events: Array<{
    id: string;
    eventType: string;
    grossAmountCents: number;
    developerShareCents: number;
    sharePercentApplied: number;
    occurredAt: string;
    game: { title: string; slug: string };
  }>;
  payouts: Array<{
    id: string;
    amountCents: number;
    status: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';
    method: string;
    destinationSummary: string;
    rejectionReason?: string | null;
    transactionRef?: string | null;
    requestedAt: string;
    processedAt?: string | null;
  }>;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  linkUrl?: string | null;
  isRead: boolean;
  createdAt: string;
}

export function formatMoney(cents: string | number): string {
  const num = Number(cents) || 0;
  return `$${(num / 100).toFixed(2)}`;
}
