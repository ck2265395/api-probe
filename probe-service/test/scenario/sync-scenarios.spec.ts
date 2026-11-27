import { defaultScenarioDirectory, syncScenarios } from '../../src/scenario/template/sync-scenarios';

describe('syncScenarios', () => {
  it('finds the repository scenarios directory from the script location', () => {
    expect(defaultScenarioDirectory().replace(/\\/g, '/')).toMatch(/\/api-probe\/scenarios$/);
  });
  it('loads the configured AppModule before creating the Nest context', async () => {
    const order: string[] = [];
    class ConfiguredAppModule {}
    const close = jest.fn(async () => undefined);
    const syncDirectory = jest.fn(async () => ({ created: 1, updated: 0, unchanged: 0, results: [] }));

    await syncScenarios('C:/templates', {
      loadAppModule: async () => { order.push('load-env-and-module'); return ConfiguredAppModule; },
      createApplicationContext: async (module) => {
        order.push(module === ConfiguredAppModule ? 'create-context' : 'wrong-module');
        return { get: () => ({ syncDirectory }), close };
      },
      log: () => undefined,
    });

    expect(order).toEqual(['load-env-and-module', 'create-context']);
    expect(syncDirectory).toHaveBeenCalledWith('C:/templates');
    expect(close).toHaveBeenCalled();
  });
});
