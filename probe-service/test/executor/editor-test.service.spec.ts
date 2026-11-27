import { EditorTestService } from '../../src/executor/editor-test.service';
import { ApiException } from '../../src/common/api-exception';

describe('EditorTestService', () => {
  const executor = { execute: jest.fn(async () => ({ status: 'SUCCESS', assertions: [], durationMs: 12, extracted: {}, sensitiveValues: ['token-value'], request: { body: { password: 'secret' } } })) };
  const environments = { findOneBy: jest.fn() };
  const crypto = { decrypt: jest.fn((value: string) => value.replace('encrypted:', '')) };
  const service = new EditorTestService(executor as never, environments as never, crypto as never);

  beforeEach(() => jest.clearAllMocks());

  it('rejects a mutating single-step request against production', async () => {
    await expect(service.send({
      environmentType: 'PRODUCTION', baseUrl: 'https://api.example.com', context: {},
      step: { id: 'create', name: '创建', kind: 'NORMAL', method: 'POST', path: '/configs', extractions: [], assertions: [] },
    })).rejects.toBeInstanceOf(ApiException);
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

  it('loads ordinary and sensitive variables from the selected environment', async () => {
    environments.findOneBy.mockResolvedValue({
      id: 'env-1', type: 'TESTING', baseUrl: 'https://stored.example.com',
      variables: { email: 'probe@example.com' }, encryptedSecrets: { password: 'encrypted:secret' },
    });

    const result = await service.send({
      environmentId: 'env-1', environmentType: 'TESTING', baseUrl: 'https://override.example.com', context: {},
      step: { id: 'login', name: '登录', kind: 'NORMAL', method: 'POST', path: '/login', extractions: [], assertions: [] },
    });

    expect(executor.execute).toHaveBeenCalledWith(expect.objectContaining({ id: 'login' }), {
      baseUrl: 'https://override.example.com', email: 'probe@example.com', password: 'secret',
    });
    expect(result.request).toEqual({ body: { password: 'secret' } });
    expect(result.sensitiveValues).toEqual(['token-value']);
  });
});
