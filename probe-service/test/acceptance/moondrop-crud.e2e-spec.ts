import { createServer, Server } from 'http';
import { AddressInfo } from 'net';
import { HttpStepExecutor } from '../../src/executor/http-step-executor';
import { RunPersistencePort, ScenarioExecutor, StepExecutionResult } from '../../src/executor/scenario-executor';
import { EnvironmentType } from '../../src/platform/environment.model';
import { compileScenario } from '../../src/scenario/compiler/scenario-compiler';
import { ScenarioDefinition } from '../../src/scenario/scenario.types';

describe('MOONDROP configuration CRUD acceptance flow', () => {
  let server: Server; let baseUrl: string; const configs = new Map<string, { name: string; description?: string }>();

  beforeAll(async () => {
    server = createServer((req, res) => {
      let raw = ''; req.on('data', (chunk) => { raw += chunk; }); req.on('end', () => {
        const body = raw ? JSON.parse(raw) : {};
        res.setHeader('content-type', 'application/json');
        if (req.method === 'POST' && req.url === '/login') return res.end(JSON.stringify({ code: 0, data: { token: 'acceptance-token' } }));
        if (req.method === 'GET' && req.url === '/configs') return res.end(JSON.stringify({ code: 0, data: [...configs.entries()] }));
        if (req.method === 'POST' && req.url === '/configs') { configs.set('config-1', body); return res.end(JSON.stringify({ code: 0, data: { uuid: 'config-1' } })); }
        if (req.method === 'GET' && req.url === '/configs/config-1') return res.end(JSON.stringify({ code: 0, data: configs.get('config-1') }));
        if (req.method === 'PATCH' && req.url === '/configs/config-1') { configs.set('config-1', { ...configs.get('config-1')!, ...body }); return res.end(JSON.stringify({ code: 0 })); }
        if (req.method === 'DELETE' && req.url === '/configs/config-1') { configs.delete('config-1'); return res.end(JSON.stringify({ code: 0 })); }
        res.statusCode = 404; res.end(JSON.stringify({ code: 404 }));
      });
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(async () => { await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); });

  it('logs in, creates, verifies, edits, and cleans up its configuration', async () => {
    const definition: ScenarioDefinition = { name: '配置 CRUD', variables: {}, steps: [
      { id: 'login', name: '登录', kind: 'NORMAL', method: 'POST', path: '/login', body: {}, extractions: [{ name: 'token', source: 'JSON_PATH', expression: '$.data.token', sensitive: true }], assertions: [{ type: 'STATUS', operator: 'EQUALS', expected: 200 }] },
      { id: 'list', name: '列表', kind: 'NORMAL', method: 'GET', path: '/configs', headers: { token: '{{token}}' }, extractions: [], assertions: [{ type: 'STATUS', operator: 'EQUALS', expected: 200 }] },
      { id: 'create', name: '创建', kind: 'NORMAL', method: 'POST', path: '/configs', headers: { token: '{{token}}' }, body: { name: '__PROBE__{{runId}}' }, lifecycle: { action: 'CREATE', resourceIdVariable: 'configId' }, extractions: [{ name: 'configId', source: 'JSON_PATH', expression: '$.data.uuid' }], assertions: [{ type: 'STATUS', operator: 'EQUALS', expected: 200 }] },
      { id: 'verify', name: '验证', kind: 'NORMAL', method: 'GET', path: '/configs/{{configId}}', headers: { token: '{{token}}' }, extractions: [], assertions: [{ type: 'JSON_PATH', operator: 'EQUALS', expression: '$.data.name', expected: '__PROBE__run-1' }] },
      { id: 'edit', name: '编辑', kind: 'NORMAL', method: 'PATCH', path: '/configs/{{configId}}', headers: { token: '{{token}}' }, body: { description: 'updated' }, extractions: [], assertions: [{ type: 'STATUS', operator: 'EQUALS', expected: 200 }] },
      { id: 'cleanup', name: '删除', kind: 'CLEANUP', method: 'DELETE', path: '/configs/{{configId}}', headers: { token: '{{token}}' }, cleanupForStepId: 'create', retryableCleanup: true, extractions: [], assertions: [{ type: 'STATUS', operator: 'EQUALS', expected: 200 }] },
    ] };
    const saved: StepExecutionResult[] = [];
    const persistence: RunPersistencePort = { saveStep: async (_id, result) => { saved.push(result); }, saveRecoveryContext: async () => undefined };
    const result = await new ScenarioExecutor(new HttpStepExecutor(), persistence).execute('run-1', compileScenario(definition, EnvironmentType.DEVELOPMENT, ['baseUrl', 'runId']), { baseUrl, runId: 'run-1' });
    expect(result.status).toBe('SUCCESS'); expect(saved).toHaveLength(6); expect(configs.size).toBe(0);
  });
});
