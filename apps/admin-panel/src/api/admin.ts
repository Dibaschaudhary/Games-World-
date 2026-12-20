import { apiRequest } from './client';
import type {
  AdminPayoutItem,
  AdSlotItem,
  AdSlotPlacement,
  AnalyticsPayload,
  AuditLogItem,
  CategoryItem,
  CommentModItem,
  CommentStatus,
  GameStatus,
  ManagedUser,
  PayoutStatus,
  PlatformSettingItem,
  ReportItem,
  ReportStatus,
  ReviewGameItem,
} from '../types';

export const adminApi = {
  getAnalytics: () => apiRequest<AnalyticsPayload>('/api/admin/analytics'),
  getReviewQueue: (status: GameStatus = 'PENDING') =>
    apiRequest<{ games: ReviewGameItem[] }>(`/api/admin/review-queue?status=${status}`),
  reviewGame: (gameId: string, decision: 'APPROVE' | 'REJECT' | 'UNPUBLISH', reason?: string) =>
    apiRequest(`/api/admin/games/${gameId}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, ...(reason ? { reason } : {}) }),
    }),
  getUsers: (q = '') =>
    apiRequest<{ users: ManagedUser[] }>(
      `/api/admin/users${q ? `?q=${encodeURIComponent(q)}` : ''}`,
    ),
  setUserBan: (userId: string, isBanned: boolean, reason?: string) =>
    apiRequest(`/api/admin/users/${userId}/ban`, {
      method: 'PATCH',
      body: JSON.stringify({ isBanned, ...(reason ? { reason } : {}) }),
    }),
  updateDeveloper: (profileId: string, isVerified: boolean, revenueSharePercent?: number) =>
    apiRequest(`/api/admin/developers/${profileId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        isVerified,
        ...(revenueSharePercent !== undefined ? { revenueSharePercent } : {}),
      }),
    }),
  getCategories: () => apiRequest<{ categories: CategoryItem[] }>('/api/admin/categories'),
  createCategory: (payload: {
    name: string;
    slug?: string;
    description?: string;
    iconName?: string;
    sortOrder: number;
    isActive: boolean;
  }) =>
    apiRequest<{ category: CategoryItem }>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCategory: (id: string, payload: Partial<CategoryItem>) =>
    apiRequest<{ category: CategoryItem }>(`/api/admin/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  saveFeaturedOrder: (
    items: Array<{ gameId: string; isFeatured: boolean; featuredOrder: number }>,
  ) =>
    apiRequest('/api/admin/featured', {
      method: 'PUT',
      body: JSON.stringify({ items }),
    }),
  getReports: () => apiRequest<{ reports: ReportItem[] }>('/api/admin/reports'),
  updateReport: (id: string, status: ReportStatus, resolutionNote?: string) =>
    apiRequest(`/api/admin/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, ...(resolutionNote ? { resolutionNote } : {}) }),
    }),
  getComments: () => apiRequest<{ comments: CommentModItem[] }>('/api/admin/comments'),
  moderateComment: (id: string, status: CommentStatus) =>
    apiRequest(`/api/admin/comments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  getAdSlots: () => apiRequest<{ slots: AdSlotItem[] }>('/api/admin/ad-slots'),
  createAdSlot: (payload: {
    name: string;
    placement: AdSlotPlacement;
    provider: string;
    adUnitCode: string;
    width?: number | null;
    height?: number | null;
    isEnabled: boolean;
    cpmCents: number;
  }) =>
    apiRequest<{ slot: AdSlotItem }>('/api/admin/ad-slots', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAdSlot: (id: string, payload: Partial<AdSlotItem>) =>
    apiRequest<{ slot: AdSlotItem }>(`/api/admin/ad-slots/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getPayouts: () => apiRequest<{ payouts: AdminPayoutItem[] }>('/api/admin/payouts'),
  processPayout: (
    id: string,
    status: Extract<PayoutStatus, 'APPROVED' | 'PAID' | 'REJECTED'>,
    extra?: { transactionRef?: string; rejectionReason?: string },
  ) =>
    apiRequest(`/api/admin/payouts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, ...extra }),
    }),
  getSettings: () => apiRequest<{ settings: PlatformSettingItem[] }>('/api/admin/settings'),
  updateSetting: (key: string, value: unknown, description?: string) =>
    apiRequest<{ setting: PlatformSettingItem }>(`/api/admin/settings/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: JSON.stringify({ value, ...(description ? { description } : {}) }),
    }),
  getAuditLogs: () => apiRequest<{ logs: AuditLogItem[] }>('/api/admin/audit-logs'),
  triggerRollup: (date?: string) =>
    apiRequest('/api/admin/rollup', {
      method: 'POST',
      body: JSON.stringify(date ? { date } : {}),
    }),
};
