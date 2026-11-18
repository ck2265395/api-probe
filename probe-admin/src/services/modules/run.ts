import { request } from '../request';

export interface StepRunView { id: string; stepId: string; status: string; result: Record<string, unknown>; createdAt: string; }
export interface RunView { id: string; scheduleId?: string; scenarioVersionId: string; status: string; triggerType: string; startedAt?: string; finishedAt?: string; steps?: StepRunView[]; }
export const getRuns = (params?: Record<string, unknown>) => request<{ total: number; list: RunView[] }>('/api/v1/admin/runs', { params });
export const getRun = (id: string) => request<RunView>(`/api/v1/admin/runs/${id}`);
