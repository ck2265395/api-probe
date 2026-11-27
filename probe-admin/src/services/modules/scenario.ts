import { request } from '../request';

export interface EditorStepResult {
  status: 'SUCCESS' | 'FAILED';
  durationMs: number;
  assertions: Array<{ passed: boolean; message: string; actual?: unknown; expected?: unknown }>;
  response: { status: number; headers: Record<string, string | string[] | undefined>; body: unknown };
}

export interface SendEditorStepReq {
  environmentId?: string;
  environmentType: 'DEVELOPMENT' | 'TESTING' | 'PRODUCTION';
  baseUrl: string;
  context: Record<string, unknown>;
  step: Record<string, unknown>;
}

export function postEditorStep(input: SendEditorStepReq) {
  return request<EditorStepResult>('/api/v1/admin/editor/send', { method: 'POST', data: input });
}

export interface ScenarioView { id: string; name: string; platformId: string; currentVersion: number; enabled: boolean; source?: 'MANUAL' | 'GIT'; sourceKey?: string | null; sourceHash?: string | null; description?: string | null; requiredVariables?: string[]; versionId?: string; version?: { id: string; version: number; definition: Record<string, unknown> }; }
export const getScenarios = () => request<ScenarioView[]>('/api/v1/admin/scenarios');
export const getScenario = (id: string) => request<ScenarioView>(`/api/v1/admin/scenarios/${id}`);
export const postScenario = (platformId: string, data: Record<string, unknown>) => request<ScenarioView>(`/api/v1/admin/scenarios/platform/${platformId}`, { method: 'POST', data });
export const putScenario = (id: string, data: Record<string, unknown>) => request<{ id: string; version: number; versionId: string }>(`/api/v1/admin/scenarios/${id}`, { method: 'PUT', data });
