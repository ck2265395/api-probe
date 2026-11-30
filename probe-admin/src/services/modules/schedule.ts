import { request } from '../request';

export interface ScheduleView { id: string; scenarioVersionId: string; scenarioName?: string; scenarioVersion?: number; environmentId: string; intervalMs: number; nextRunAt: string; timezone: string; enabled: boolean; failureThreshold: number; webhookChannelIds: string[]; }
export const getSchedules = () => request<ScheduleView[]>('/api/v1/admin/schedules');
export const postSchedule = (data: Partial<ScheduleView>) => request<ScheduleView>('/api/v1/admin/schedules', { method: 'POST', data });
export const putSchedule = (id: string, data: Partial<ScheduleView>) => request<ScheduleView>(`/api/v1/admin/schedules/${id}`, { method: 'PUT', data });
export const postScheduleAction = (id: string, action: 'run' | 'pause' | 'resume' | 'cancel') => request<{ status?: string; reason?: string; runId?: string }>(`/api/v1/admin/schedules/${id}/${action}`, { method: 'POST' });
