import { request } from '../request';

export interface ScheduleView { id: string; name: string; scenarioVersionId: string; scenarioName?: string; scenarioVersion?: number; environmentId: string; intervalMs: number; nextRunAt: string; timezone: string; enabled: boolean; failureThreshold: number; webhookChannelIds: string[]; consecutiveFailures: number; alerted: boolean; cleanupAlerted: boolean; lastRunStatus: string | null; lastRunAt: string | null; recentlyFailed: boolean; }
export const getSchedules = () => request<ScheduleView[]>('/api/v1/admin/schedules');
export const postSchedule = (data: Partial<ScheduleView>) => request<ScheduleView>('/api/v1/admin/schedules', { method: 'POST', data });
export const putSchedule = (id: string, data: Partial<ScheduleView>) => request<ScheduleView>(`/api/v1/admin/schedules/${id}`, { method: 'PUT', data });
export const deleteSchedule = (id: string) => request<void>(`/api/v1/admin/schedules/${id}`, { method: 'DELETE' });
export const postScheduleAction = (id: string, action: 'run' | 'pause' | 'resume' | 'cancel') => request<{ status?: string; reason?: string; runId?: string }>(`/api/v1/admin/schedules/${id}/${action}`, { method: 'POST' });
export const resetScheduleHealth = (id: string) => request<{ reset: boolean }>(`/api/v1/admin/schedules/${id}/reset-health`, { method: 'POST' });
