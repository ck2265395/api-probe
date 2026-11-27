import { createHash } from 'crypto';
import * as YAML from 'yaml';
import { EnvironmentType } from '../../platform/environment.model';
import { compileScenario, ScenarioCompileError } from '../compiler/scenario-compiler';
import { AssertionDefinition, ExtractionDefinition, HttpMethod, ScenarioDefinition, ScenarioStepDefinition } from '../scenario.types';
import { CompiledScenarioTemplate, ScenarioTemplateDocument, ScenarioTemplateStep } from './scenario-template.types';

export class ScenarioTemplateError extends Error {
  constructor(readonly sourceKey: string, message: string) {
    super(`${sourceKey}: ${message}`);
    this.name = 'ScenarioTemplateError';
  }
}

const HTTP_METHODS = new Set<HttpMethod>(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD']);

function stable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, child]) => [key, stable(child)]));
  }
  return value;
}

function stepId(step: ScenarioTemplateStep, index: number): string {
  if (step.id?.trim()) return step.id.trim();
  const slug = step.name.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '');
  return `step-${index + 1}${slug ? `-${slug}` : ''}`;
}

function extraction(name: string, input: NonNullable<ScenarioTemplateStep['extract']>[string], sourceKey: string): ExtractionDefinition {
  if (input.jsonPath) return { name, source: 'JSON_PATH', expression: input.jsonPath, sensitive: input.sensitive };
  if (input.header) return { name, source: 'HEADER', expression: input.header, sensitive: input.sensitive };
  if (input.cookie) return { name, source: 'COOKIE', expression: input.cookie, sensitive: input.sensitive };
  if (input.body) return { name, source: 'BODY', sensitive: input.sensitive };
  throw new ScenarioTemplateError(sourceKey, `变量 ${name} 缺少提取来源`);
}

function assertion(input: NonNullable<ScenarioTemplateStep['assert']>[number], sourceKey: string): AssertionDefinition {
  let type: AssertionDefinition['type'];
  let expression: string | undefined;
  let expected: unknown;
  if (input.status !== undefined) { type = 'STATUS'; expected = input.status; }
  else if (input.jsonPath) { type = 'JSON_PATH'; expression = input.jsonPath; expected = input.equals ?? input.contains; }
  else if (input.header) { type = 'HEADER'; expression = input.header; expected = input.equals ?? input.contains; }
  else if (input.durationLessThan !== undefined) { type = 'DURATION'; expected = input.durationLessThan; }
  else throw new ScenarioTemplateError(sourceKey, '断言缺少 status、jsonPath、header 或 durationLessThan');

  const operator: AssertionDefinition['operator'] = input.contains !== undefined
    ? 'CONTAINS'
    : input.exists === true ? 'EXISTS' : input.exists === false ? 'NOT_EXISTS' : type === 'DURATION' ? 'LESS_THAN' : 'EQUALS';
  return { type, operator, expression, expected };
}

function compileStep(input: ScenarioTemplateStep, index: number, sourceKey: string): ScenarioStepDefinition {
  const method = input.request?.method?.toUpperCase() as HttpMethod;
  if (!HTTP_METHODS.has(method)) throw new ScenarioTemplateError(sourceKey, `步骤 ${index + 1} 的 HTTP method 无效`);
  const id = stepId(input, index);
  return {
    id,
    name: input.name,
    group: input.group?.trim() || undefined,
    summary: input.summary?.trim() || undefined,
    kind: input.cleanupFor ? 'CLEANUP' : 'NORMAL',
    method,
    path: input.request.path,
    query: input.request.query,
    headers: input.request.headers,
    body: input.request.body,
    timeoutMs: input.request.timeoutMs,
    extractions: Object.entries(input.extract || {}).map(([name, value]) => extraction(name, value, sourceKey)),
    assertions: (input.assert || []).map((value) => assertion(value, sourceKey)),
    lifecycle: input.lifecycle ? { action: 'CREATE', resourceIdVariable: input.lifecycle.create } : undefined,
    cleanupForStepId: input.cleanupFor,
    retryableCleanup: input.retryableCleanup,
    enabled: input.enabled,
  };
}

export function compileScenarioTemplateContent(content: string, sourceKey: string): CompiledScenarioTemplate {
  let document: ScenarioTemplateDocument;
  try { document = YAML.parse(content) as ScenarioTemplateDocument; }
  catch (error) { throw new ScenarioTemplateError(sourceKey, `YAML 格式错误：${(error as Error).message}`); }
  if (!document || document.schemaVersion !== 1) throw new ScenarioTemplateError(sourceKey, 'schemaVersion 必须为 1');
  if (!document.key?.trim() || !document.platform?.trim() || !document.name?.trim() || !Array.isArray(document.steps)) {
    throw new ScenarioTemplateError(sourceKey, 'key、platform、name 和 steps 为必填项');
  }
  const requiredVariables = [...new Set(document.requiredVariables || [])].sort();
  const definition: ScenarioDefinition = {
    name: document.name,
    variables: Object.fromEntries(requiredVariables.map((name) => [name, ''])),
    stepDelayMs: document.stepDelayMs ?? 50,
    steps: document.steps.map((step, index) => compileStep(step, index, sourceKey)),
  };
  const ids = new Set<string>();
  for (const step of definition.steps) {
    if (ids.has(step.id)) throw new ScenarioTemplateError(sourceKey, `步骤 id 重复：${step.id}`);
    ids.add(step.id);
  }
  try { compileScenario(definition, EnvironmentType.PRODUCTION, requiredVariables); }
  catch (error) {
    if (error instanceof ScenarioCompileError) throw new ScenarioTemplateError(sourceKey, `${error.field}: ${error.message}`);
    throw error;
  }
  const hashInput = stable({ schemaVersion: document.schemaVersion, key: document.key.trim(), platformCode: document.platform.trim(), definition, description: document.description || null, requiredVariables });
  return {
    schemaVersion: document.schemaVersion,
    key: document.key.trim(),
    platformCode: document.platform.trim(),
    description: document.description?.trim() || null,
    requiredVariables,
    definition,
    sourceHash: createHash('sha256').update(JSON.stringify(hashInput)).digest('hex'),
    sourceKey,
  };
}
