import { compileScenarioTemplateContent, ScenarioTemplateError } from '../../src/scenario/template/scenario-template.compiler';

const template = `
schemaVersion: 1
key: peq-config-e2e
platform: moondrop-service
name: PEQ 配置公开接口拨测
description: 公开 API 登录、创建、验证和清理
requiredVariables: [email, password, peqProductUuid]
steps:
  - id: login
    name: 登录
    request:
      method: POST
      path: /api/v2/account/login
      body:
        email: "{{email}}"
        password: "{{password}}"
    extract:
      token:
        jsonPath: $.data.token
        sensitive: true
    assert:
      - status: 201
      - jsonPath: $.code
        equals: 0
  - id: create
    name: 新建 PEQ
    group: 用户/配置文件
    summary: 创建拨测数据
    lifecycle:
      create: peqConfigUuid
    request:
      method: POST
      path: /api/v2/peq-configs
      headers:
        token: "{{token}}"
      body:
        title: "__PROBE__{{runId}}"
        file: probe
        type: PRIVATE
        productUuid: "{{peqProductUuid}}"
    extract:
      peqConfigUuid:
        jsonPath: $.data.uuid
    assert:
      - status: 201
  - id: cleanup
    name: 删除 PEQ
    cleanupFor: create
    retryableCleanup: true
    request:
      method: DELETE
      path: /api/v2/peq-configs/{{peqConfigUuid}}
      headers:
        token: "{{token}}"
    assert:
      - jsonPath: $.code
        equals: 0
`;

describe('compileScenarioTemplateContent', () => {
  it('compiles shorthand into the existing scenario definition', () => {
    const result = compileScenarioTemplateContent(template, 'moondrop-service/peq-config-e2e.yaml');

    expect(result.key).toBe('peq-config-e2e');
    expect(result.platformCode).toBe('moondrop-service');
    expect(result.requiredVariables).toEqual(['email', 'password', 'peqProductUuid']);
    expect(result.definition.variables).toEqual({ email: '', password: '', peqProductUuid: '' });
    expect(result.definition.steps[0].extractions).toEqual([
      { name: 'token', source: 'JSON_PATH', expression: '$.data.token', sensitive: true },
    ]);
    expect(result.definition.steps[1].lifecycle).toEqual({ action: 'CREATE', resourceIdVariable: 'peqConfigUuid' });
    expect(result.definition.steps[1]).toMatchObject({ group: '用户/配置文件', summary: '创建拨测数据' });
    expect(result.definition.steps[2]).toMatchObject({
      kind: 'CLEANUP', cleanupForStepId: 'create', retryableCleanup: true,
    });
  });

  it('uses a canonical hash that ignores YAML formatting and comments', () => {
    const first = compileScenarioTemplateContent(template, 'peq.yaml');
    const second = compileScenarioTemplateContent(`# comment\n${template.replace('schemaVersion: 1', 'schemaVersion:    1')}`, 'peq.yaml');
    expect(second.sourceHash).toBe(first.sourceHash);
  });

  it('rejects unsafe JSONPath before persistence', () => {
    const unsafe = template.replace('$.data.token', '$..[?(@.constructor)]');
    expect(() => compileScenarioTemplateContent(unsafe, 'peq.yaml'))
      .toThrow(ScenarioTemplateError);
  });

  it('rejects duplicate step ids', () => {
    const duplicate = template.replace('id: cleanup', 'id: login');
    expect(() => compileScenarioTemplateContent(duplicate, 'peq.yaml')).toThrow('步骤 id 重复：login');
  });

  it('changes the canonical hash when platform changes', () => {
    const first = compileScenarioTemplateContent(template, 'peq.yaml');
    const second = compileScenarioTemplateContent(template.replace('platform: moondrop-service', 'platform: another-service'), 'peq.yaml');
    expect(second.sourceHash).not.toBe(first.sourceHash);
  });
});
