import { CryptoService } from '../../src/common/crypto.service';
import { EnvironmentType } from '../../src/platform/environment.model';
import { PlatformService } from '../../src/platform/platform.service';

describe('PlatformService', () => {
  it('encrypts environment secrets and never returns their plaintext', async () => {
    const saved: Record<string, unknown>[] = [];
    const environmentRepository = {
      create: (value: Record<string, unknown>) => value,
      save: async (value: Record<string, unknown>) => {
        saved.push(value);
        return { id: 'env-1', ...value };
      },
    };
    const service = new PlatformService(
      {} as never,
      environmentRepository as never,
      new CryptoService(Buffer.alloc(32, 3).toString('base64')),
    );

    const result = await service.createEnvironment('platform-1', {
      name: '正式环境',
      type: EnvironmentType.PRODUCTION,
      baseUrl: 'https://api.example.com',
      variables: { region: 'cn' },
      secrets: { username: 'probe-user', password: 'plain-password' },
    });

    expect(result).toEqual({
      id: 'env-1',
      platformId: 'platform-1',
      name: '正式环境',
      type: EnvironmentType.PRODUCTION,
      baseUrl: 'https://api.example.com',
      variables: { region: 'cn' },
      configuredSecrets: ['password', 'username'],
      tlsVerify: true,
      timeoutMs: 10000,
      enabled: true,
    });
    expect(JSON.stringify(saved[0])).not.toContain('plain-password');
    expect(JSON.stringify(saved[0])).not.toContain('probe-user');
  });

  it('returns environment variables without encrypted secret payloads', async () => {
    const platformRepository = {
      find: async () => [{
        id: 'platform-1', name: 'Moondrop', code: 'moondrop', enabled: true,
        environments: [{
          id: 'env-1', platformId: 'platform-1', name: '测试环境', type: EnvironmentType.TESTING,
          baseUrl: 'https://test.example.com', variables: { region: 'cn' },
          encryptedSecrets: { password: 'v1.encrypted' }, tlsVerify: true, timeoutMs: 10000, enabled: true,
        }],
      }],
    };
    const service = new PlatformService(platformRepository as never, {} as never, {} as never);

    const result = await service.listPlatforms();

    expect(result[0].environments[0]).toMatchObject({ variables: { region: 'cn' }, configuredSecrets: ['password'] });
    expect(JSON.stringify(result)).not.toContain('v1.encrypted');
    expect(JSON.stringify(result)).not.toContain('encryptedSecrets');
  });

  it('returns decrypted secrets only from the environment detail', async () => {
    const existing = {
      id: 'env-1', platformId: 'platform-1', name: '测试环境', type: EnvironmentType.TESTING,
      baseUrl: 'https://test.example.com', variables: { email: 'probe@example.com' },
      encryptedSecrets: { password: 'encrypted:secret' }, tlsVerify: true, timeoutMs: 10000, enabled: true,
    };
    const environmentRepository = { findOneBy: async () => existing };
    const crypto = { decrypt: (value: string) => value.replace('encrypted:', '') };
    const service = new PlatformService({} as never, environmentRepository as never, crypto as never);

    const result = await service.getEnvironment('platform-1', 'env-1');

    expect(result).toMatchObject({ variables: { email: 'probe@example.com' }, secrets: { password: 'secret' } });
    expect(JSON.stringify(result)).not.toContain('encrypted:secret');
  });

  it('replaces variables and secrets with the submitted editor state', async () => {
    const existing = {
      id: 'env-1', platformId: 'platform-1', name: '测试环境', type: EnvironmentType.TESTING,
      baseUrl: 'https://old.example.com', variables: { region: 'cn' },
      encryptedSecrets: { username: 'existing-ciphertext' }, tlsVerify: true, timeoutMs: 10000, enabled: true,
    };
    const environmentRepository = {
      findOneBy: async () => existing,
      save: async (value: typeof existing) => value,
    };
    const crypto = { encrypt: (value: string) => `encrypted:${value}` };
    const service = new PlatformService({} as never, environmentRepository as never, crypto as never);

    const result = await service.updateEnvironment('platform-1', 'env-1', {
      baseUrl: 'https://new.example.com/', variables: { region: 'us' }, secrets: { password: 'new-password' },
    });

    expect(existing.encryptedSecrets).toEqual({ password: 'encrypted:new-password' });
    expect(result).toMatchObject({ baseUrl: 'https://new.example.com', variables: { region: 'us' }, configuredSecrets: ['password'] });
    expect(JSON.stringify(result)).not.toContain('new-password');
  });
});
