import { request } from '../request';

export interface EditorStepResult {
  status: 'SUCCESS' | 'FAILED';
  durationMs: number;
  assertions: Array<{ passed: boolean; message: string; actual?: unknown; expected?: unknown }>;
}

export interface SendEditorStepReq {
  environmentType: 'DEVELOPMENT' | 'TESTING' | 'PRODUCTION';
  baseUrl: string;
  context: Record<string, unknown>;
  step: Record<string, unknown>;
}

export function postEditorStep(input: SendEditorStepReq) {
  return request<EditorStepResult>('/api/v1/admin/editor/send', { method: 'POST', data: input });
}
