import { request } from '../request';

export interface StepRunView { id: string; stepId: string; status: string; result: Record<string, unknown>; createdAt: string; }
export interface RunView { id: string; scheduleId?: string; scheduleName?: string; scenarioVersionId: string; scenarioName?: string; scenarioVersion?: number; status: string; triggerType: string; startedAt?: string; finishedAt?: string; steps?: StepRunView[]; }
export const getRuns = (params?: Record<string, unknown>) => request<{ total: number; list: RunView[] }>('/api/v1/admin/runs', { params });
export const getRun = (id: string) => request<RunView>(`/api/v1/admin/runs/${id}`);
export const deleteRun = (id: string) => request<void>(`/api/v1/admin/runs/${id}`, { method: 'DELETE' });
export const deleteRuns = (ids: string[]) => request<void>('/api/v1/admin/runs', { method: 'DELETE', data: { ids } });
export const cleanupRuns = (days: number) => request<{ deleted: number; days: number }>('/api/v1/admin/runs/cleanup', { method: 'DELETE', params: { days } });
