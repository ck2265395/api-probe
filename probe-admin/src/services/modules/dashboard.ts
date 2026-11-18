import { request } from '../request';
import { RunView } from './run';

export interface DashboardSummary { scheduleTotal: number; enabledSchedules: number; runTotal: number; success: number; failed: number; cleanupFailed: number; successRate: number; recent: RunView[]; }
export const getDashboard = () => request<DashboardSummary>('/api/v1/admin/dashboard');
