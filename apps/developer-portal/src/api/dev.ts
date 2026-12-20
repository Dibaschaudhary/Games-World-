import { apiRequest } from './client';
import type {
  DashboardPayload,
  DevGameItem,
  EarningsPayload,
  NotificationItem,
  StudioProfile,
} from '../types';

export const devApi = {
  getCategories: () =>
    apiRequest<{ categories: Array<{ id: string; name: string; slug: string }> }>('/api/games/categories'),
  getTags: () =>
    apiRequest<{ tags: Array<{ id: string; name: string; slug: string }> }>('/api/games/tags'),
  getProfile: () =>
    apiRequest<{
      profile: StudioProfile;
      payoutSummary: { accountHolder: string; maskedIdentifier: string } | null;
    }>('/api/developer/profile'),
  updateProfile: (payload: Record<string, unknown>) =>
    apiRequest('/api/developer/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  getGames: () => apiRequest<{ games: DevGameItem[] }>('/api/developer/games'),
  getGame: (gameId: string) => apiRequest<{ game: DevGameItem }>(`/api/developer/games/${gameId}`),
  createGame: (formData: FormData) =>
    apiRequest<{ game: DevGameItem; sdkToken: string }>('/api/developer/games', {
      method: 'POST',
      body: formData,
    }),
  updateGame: (gameId: string, payload: Record<string, unknown>) =>
    apiRequest<{ game: DevGameItem }>(`/api/developer/games/${gameId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  submitGame: (gameId: string) =>
    apiRequest<{ game: DevGameItem }>(`/api/developer/games/${gameId}/submit`, { method: 'POST' }),
  uploadVersion: (gameId: string, formData: FormData) =>
    apiRequest(`/api/developer/games/${gameId}/versions`, { method: 'POST', body: formData }),
  rollbackVersion: (gameId: string, versionId: string) =>
    apiRequest(`/api/developer/games/${gameId}/rollback`, {
      method: 'POST',
      body: JSON.stringify({ versionId }),
    }),
  rotateSdkToken: (gameId: string) =>
    apiRequest<{ sdkToken: string }>(`/api/developer/games/${gameId}/sdk-token/rotate`, { method: 'POST' }),
  getDashboard: (days = 30) => apiRequest<DashboardPayload>(`/api/developer/dashboard?days=${days}`),
  getEarnings: () => apiRequest<EarningsPayload>('/api/developer/earnings'),
  requestPayout: (amountCents: number) =>
    apiRequest('/api/developer/payouts', {
      method: 'POST',
      body: JSON.stringify({ amountCents }),
    }),
  getNotifications: () =>
    apiRequest<{ items: NotificationItem[]; unreadCount: number }>('/api/notifications'),
  markRead: (id: string) => apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => apiRequest('/api/notifications/read-all', { method: 'POST' }),
  verifyEmail: (token: string) =>
    apiRequest<{ ok: boolean; message: string }>('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
  resendVerification: () => apiRequest('/api/auth/resend-verification', { method: 'POST' }),
};
