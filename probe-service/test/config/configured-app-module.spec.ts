import { loadConfiguredAppModule } from '../../src/config/configured-app-module';

describe('loadConfiguredAppModule', () => {
  it('loads environment files before importing AppModule', async () => {
    const order: string[] = [];
    class AppModule {}

    const result = await loadConfiguredAppModule(
      () => { order.push('environment'); },
      async () => { order.push('app-module'); return { AppModule }; },
    );

    expect(order).toEqual(['environment', 'app-module']);
    expect(result).toBe(AppModule);
  });
});
