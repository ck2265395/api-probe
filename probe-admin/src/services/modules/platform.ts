import { request } from '../request';

export interface EnvironmentView {
  id: string;
  platformId: string;
  name: string;
  type: 'DEVELOPMENT' | 'TESTING' | 'PRODUCTION';
  baseUrl: string;
  variables: Record<string, string>;
  configuredSecrets: string[];
  secrets?: Record<string, string>;
  tlsVerify: boolean;
  timeoutMs: number;
  enabled: boolean;
}
export interface PlatformView { id: string; name: string; code: string; description?: string; enabled: boolean; environments?: EnvironmentView[]; }

export const getPlatforms = () => request<PlatformView[]>('/api/v1/admin/platforms');
export const postPlatform = (data: { name: string; code: string; description?: string }) => request<PlatformView>('/api/v1/admin/platforms', { method: 'POST', data });
export const postEnvironment = (platformId: string, data: Record<string, unknown>) => request<EnvironmentView>(`/api/v1/admin/platforms/${platformId}/environments`, { method: 'POST', data });
export const getEnvironment = (platformId: string, environmentId: string) => request<EnvironmentView>(`/api/v1/admin/platforms/${platformId}/environments/${environmentId}`);
export const putEnvironment = (platformId: string, environmentId: string, data: Record<string, unknown>) => request<EnvironmentView>(`/api/v1/admin/platforms/${platformId}/environments/${environmentId}`, { method: 'PUT', data });
export const deleteEnvironment = (platformId: string, environmentId: string) => request<void>(`/api/v1/admin/platforms/${platformId}/environments/${environmentId}`, { method: 'DELETE' });
export const deletePlatform = (platformId: string) => request<void>(`/api/v1/admin/platforms/${platformId}`, { method: 'DELETE' });
