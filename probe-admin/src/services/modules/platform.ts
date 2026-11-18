import { request } from '../request';

export interface EnvironmentView { id: string; name: string; type: string; baseUrl: string; configuredSecrets?: string[]; }
export interface PlatformView { id: string; name: string; code: string; description?: string; enabled: boolean; environments?: EnvironmentView[]; }

export const getPlatforms = () => request<PlatformView[]>('/api/v1/admin/platforms');
export const postPlatform = (data: { name: string; code: string; description?: string }) => request<PlatformView>('/api/v1/admin/platforms', { method: 'POST', data });
export const postEnvironment = (platformId: string, data: Record<string, unknown>) => request<EnvironmentView>(`/api/v1/admin/platforms/${platformId}/environments`, { method: 'POST', data });
