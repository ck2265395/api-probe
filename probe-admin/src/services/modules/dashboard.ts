import { request } from '../request';
import { RunView } from './run';

export interface DashboardAttention {
  scheduleId: string;
  scheduleName: string;
  scenarioName?: string;
  scenarioVersion?: number;
  environmentName?: string;
  consecutiveFailures: number;
  alerted: boolean;
  cleanupAlerted: boolean;
  updatedAt: string;
}

export interface DashboardRunView extends RunView {
  environmentName?: string;
}

export interface DashboardSummary {
  scheduleTotal: number;
  enabledSchedules: number;
  runTotal: number;
  success: number;
  failed: number;
  cleanupFailed: number;
  successRate: number;
  alertingSchedules: number;
  recent: DashboardRunView[];
  recentFailures: DashboardRunView[];
  attention: DashboardAttention[];
}

export const getDashboard = () => request<DashboardSummary>('/api/v1/admin/dashboard');
