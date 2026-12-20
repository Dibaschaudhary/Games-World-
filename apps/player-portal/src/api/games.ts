import { apiRequest } from './client';
import type {
  AdSlotData,
  AutocompleteResponse,
  CategorySummary,
  CommentItem,
  GameCardData,
  GameDetailData,
  HomeCatalogResponse,
  PaginatedGamesResponse,
  TagSummary,
} from '../types';

export const gamesApi = {
  getHome: () => apiRequest<HomeCatalogResponse>('/api/games/home'),
  getCategories: () => apiRequest<{ categories: CategorySummary[] }>('/api/games/categories'),
  getTags: () => apiRequest<{ tags: TagSummary[] }>('/api/games/tags'),
  autocomplete: (q: string) =>
    apiRequest<AutocompleteResponse>(`/api/games/autocomplete?q=${encodeURIComponent(q)}`),
  listGames: (params: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') sp.set(k, String(v));
    }
    return apiRequest<PaginatedGamesResponse>(`/api/games?${sp.toString()}`);
  },
  getBySlug: (slug: string) =>
    apiRequest<{ game: GameDetailData; related: GameCardData[] }>(`/api/games/${encodeURIComponent(slug)}`),
  getComments: (gameId: string) =>
    apiRequest<{ comments: CommentItem[] }>(`/api/player/games/${gameId}/comments`),
  postComment: (gameId: string, content: string, parentId?: string) =>
    apiRequest<{ comment: CommentItem }>(`/api/player/games/${gameId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content, parentId }),
    }),
  rateGame: (gameId: string, vote: 'LIKE' | 'DISLIKE', stars?: number) =>
    apiRequest<{ likesCount: number; dislikesCount: number; avgRating: number; userVote: 'LIKE' | 'DISLIKE' }>(
      `/api/player/games/${gameId}/rating`,
      { method: 'POST', body: JSON.stringify({ vote, stars }) },
    ),
  addFavorite: (gameId: string) =>
    apiRequest<{ favorited: boolean }>(`/api/player/favorites/${gameId}`, { method: 'POST' }),
  removeFavorite: (gameId: string) =>
    apiRequest<{ favorited: boolean }>(`/api/player/favorites/${gameId}`, { method: 'DELETE' }),
  getFavorites: () => apiRequest<{ items: GameCardData[] }>('/api/player/favorites'),
  getHistory: () => apiRequest<{ items: GameCardData[] }>('/api/player/history'),
  submitReport: (payload: {
    targetType: 'GAME' | 'COMMENT' | 'USER';
    targetId: string;
    reason: string;
    details?: string;
  }) =>
    apiRequest('/api/player/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  startPlay: (payload: { gameId: string; sessionId: string; deviceType: 'desktop' | 'mobile' | 'tablet' }) =>
    apiRequest<{ playId: string; startedAt: string }>('/api/plays/start', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  endPlay: (playId: string, durationSec: number) =>
    apiRequest(`/api/plays/${playId}/end`, {
      method: 'POST',
      body: JSON.stringify({ durationSec }),
    }),
  getAdSlots: (placement?: AdSlotData['placement']) =>
    apiRequest<{ slots: AdSlotData[] }>(
      `/api/ads/slots${placement ? `?placement=${encodeURIComponent(placement)}` : ''}`,
    ),
};
