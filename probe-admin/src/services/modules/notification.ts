import { request } from '../request';

export interface WebhookChannelView { id: string; name: string; url: string; method: string; headers: Record<string, string>; enabled: boolean; secretConfigured: boolean; }
export const getWebhookChannels = () => request<WebhookChannelView[]>('/api/v1/admin/webhook-channels');
export const postWebhookChannel = (data: { name: string; url: string; headers?: Record<string, string>; secret?: string }) => request<WebhookChannelView>('/api/v1/admin/webhook-channels', { method: 'POST', data });
export const putWebhookChannel = (id: string, data: { name: string; url: string; headers?: Record<string, string>; secret?: string }) => request<WebhookChannelView>(`/api/v1/admin/webhook-channels/${id}`, { method: 'PUT', data });
