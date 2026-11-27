import { readFileSync } from 'fs';
import { resolve } from 'path';
import { compileScenarioTemplateContent } from '../../src/scenario/template/scenario-template.compiler';

describe('PEQ Git scenario', () => {
  it('compiles and only calls public API paths', () => {
    const file = resolve(__dirname, '../../../scenarios/moondrop-service/peq-config-e2e.yaml');
    const result = compileScenarioTemplateContent(readFileSync(file, 'utf8'), 'moondrop-service/peq-config-e2e.yaml');

    expect(result.requiredVariables).toEqual(['email', 'password', 'peqProductUuid']);
    expect(result.definition.steps).toHaveLength(8);
    expect(result.definition.steps.every((step) => step.path.startsWith('/api/') && !step.path.includes('/admin/'))).toBe(true);
    expect(result.definition.steps.at(-1)).toMatchObject({
      id: 'delete-peq', kind: 'CLEANUP', cleanupForStepId: 'create-peq', retryableCleanup: true,
    });
  });
});
