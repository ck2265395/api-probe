import { EditorTestService } from '../../src/executor/editor-test.service';
import { ApiException } from '../../src/common/api-exception';

describe('EditorTestService', () => {
  const executor = { execute: jest.fn(async () => ({ status: 'SUCCESS', assertions: [], durationMs: 12, extracted: {}, sensitiveValues: [], request: {} })) };
  const service = new EditorTestService(executor as never);

  beforeEach(() => jest.clearAllMocks());

  it('rejects a mutating single-step request against production', async () => {
    expect(() => service.send({
      environmentType: 'PRODUCTION', baseUrl: 'https://api.example.com', context: {},
      step: { id: 'create', name: '创建', kind: 'NORMAL', method: 'POST', path: '/configs', extractions: [], assertions: [] },
    })).toThrow(ApiException);
    expect(executor.execute).not.toHaveBeenCalled();
  });

  it('executes a read-only step with the selected base URL', async () => {
    const result = await service.send({
      environmentType: 'PRODUCTION', baseUrl: 'https://api.example.com', context: { token: 'token' },
      step: { id: 'list', name: '列表', kind: 'NORMAL', method: 'GET', path: '/configs', extractions: [], assertions: [] },
    });

    expect(result).toMatchObject({ status: 'SUCCESS', durationMs: 12 });
    expect(executor.execute).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET' }), { baseUrl: 'https://api.example.com', token: 'token' });
  });
});
