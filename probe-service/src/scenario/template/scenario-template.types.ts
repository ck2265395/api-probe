import { ScenarioDefinition } from '../scenario.types';

export interface CompiledScenarioTemplate {
  schemaVersion: number;
  key: string;
  platformCode: string;
  description: string | null;
  requiredVariables: string[];
  definition: ScenarioDefinition;
  sourceHash: string;
  sourceKey: string;
}

export interface ScenarioTemplateDocument {
  schemaVersion: number;
  key: string;
  platform: string;
  name: string;
  description?: string;
  requiredVariables?: string[];
  stepDelayMs?: number;
  steps: ScenarioTemplateStep[];
}

export interface ScenarioTemplateStep {
  id?: string;
  name: string;
  group?: string;
  summary?: string;
  request: {
    method: string;
    path: string;
    query?: Record<string, unknown>;
    headers?: Record<string, string>;
    body?: unknown;
    timeoutMs?: number;
  };
  extract?: Record<string, { jsonPath?: string; header?: string; cookie?: string; body?: boolean; sensitive?: boolean }>;
  assert?: Array<{ status?: number; jsonPath?: string; header?: string; durationLessThan?: number; equals?: unknown; contains?: unknown; exists?: boolean }>;
  lifecycle?: { create: string };
  cleanupFor?: string;
  retryableCleanup?: boolean;
  enabled?: boolean;
}
