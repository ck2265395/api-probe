import { AdminService } from '../../src/auth/admin.service';

describe('AdminService', () => {
  const originalEnv = process.env;

  afterEach(() => {
    process.env = originalEnv;
  });

  it.each(['prod', 'production'])('does not create default credentials in %s', async (nodeEnv) => {
    process.env = { ...originalEnv, NODE_ENV: nodeEnv };
    delete process.env.PROBE_ADMIN_USERNAME;
    delete process.env.PROBE_ADMIN_PASSWORD;
    const service = new AdminService();

    await service.onModuleInit();

    await expect(service.verify('probe-admin', 'probe-admin')).resolves.toBeNull();
  });
});
