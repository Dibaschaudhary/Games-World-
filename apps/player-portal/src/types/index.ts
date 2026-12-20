export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  iconName?: string | null;
  _count?: { games: number };
}

export interface TagSummary {
  id?: string;
  name: string;
  slug: string;
  _count?: { games: number };
}

export interface GameCardData {
  id: string;
  title: string;
  slug: string;
  shortDescription?: string | null;
  thumbnailUrl: string;
  coverImageUrl?: string | null;
  width?: number;
  height?: number;
  orientation?: 'LANDSCAPE' | 'PORTRAIT' | 'ANY';
  mobileSupported?: boolean;
  multiplayer?: boolean;
  isFeatured?: boolean;
  playsCount: number;
  likesCount?: number;
  dislikesCount?: number;
  favoritesCount?: number;
  avgRating: number;
  publishedAt?: string | null;
  category: { id?: string; name: string; slug: string };
  tags?: Array<{ tag: { name: string; slug: string } }>;
  lastPlayedAt?: string;
  lastDurationSec?: number;
}

export interface GameDetailData extends GameCardData {
  description: string;
  controlsText?: string | null;
  gameUrl?: string | null;
  version: string;
  usesSdk: boolean;
  screenshots: Array<{ id: string; imageUrl: string; caption?: string | null }>;
  developer: {
    id: string;
    username: string;
    developerProfile?: {
      studioName: string;
      studioSlug: string;
      isVerified: boolean;
    } | null;
  };
  activeVersion?: { id: string; versionNumber: string; entryUrl: string } | null;
  isFavorited: boolean;
  userVote: 'LIKE' | 'DISLIKE' | null;
  userStars: number | null;
}

export interface HomeCatalogResponse {
  featured: GameCardData[];
  trending: GameCardData[];
  newest: GameCardData[];
  mostPlayed: GameCardData[];
  categories: Array<CategorySummary & { games: GameCardData[] }>;
}

export interface PaginatedGamesResponse {
  items: GameCardData[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface AutocompleteResponse {
  games: Array<{ id: string; title: string; slug: string; thumbnailUrl: string; category: { name: string } }>;
  categories: Array<{ name: string; slug: string }>;
  tags: Array<{ name: string; slug: string }>;
}

export interface CommentItem {
  id: string;
  gameId: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    username: string;
    displayName?: string | null;
    avatarUrl?: string | null;
  };
  replies: Array<{
    id: string;
    content: string;
    createdAt: string;
    user: {
      id: string;
      username: string;
      displayName?: string | null;
      avatarUrl?: string | null;
    };
  }>;
}

export interface AdSlotData {
  id: string;
  name: string;
  placement:
    | 'HOMEPAGE_BANNER'
    | 'GAME_TOP_BANNER'
    | 'GAME_SIDEBAR'
    | 'GAME_BOTTOM_BANNER'
    | 'PRE_ROLL'
    | 'REWARDED_INTERSTITIAL';
  provider: string;
  adUnitCode: string;
  width?: number | null;
  height?: number | null;
  isEnabled: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  role: 'PLAYER' | 'DEVELOPER' | 'ADMIN';
  emailVerified: boolean;
}
