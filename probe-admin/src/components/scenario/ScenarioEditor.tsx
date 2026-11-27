import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, PlusOutlined, SaveOutlined, SendOutlined } from '@ant-design/icons';
import { Button, Input, InputNumber, message, Select, Space, Tag, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { getPlatforms, PlatformView } from '../../services/modules/platform';
import { EditorStepResult, postEditorStep, postScenario, putScenario, SendEditorStepReq } from '../../services/modules/scenario';
import styles from './ScenarioEditor.module.less';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type EditorTab = '请求体' | '请求头' | '变量提取' | '断言';

interface Step {
  id: string;
  name: string;
  method: Method;
  path: string;
  cleanup?: boolean;
  assertions: string[];
  extractions: string[];
  bodyText: string;
  headersText: string;
}

interface ScenarioEditorProps {
  sendStep?: (input: SendEditorStepReq) => Promise<EditorStepResult>;
  loadPlatforms?: () => Promise<PlatformView[]>;
}

const initialSteps: Step[] = [
  { id: 'login', name: '管理员登录', method: 'POST', path: '/api/v1/admin/login', assertions: ['状态码 等于 201'], extractions: ['token ← $.data.token'], bodyText: '{\n  "username": "{{username}}",\n  "password": "{{password}}"\n}', headersText: 'Content-Type: application/json' },
  { id: 'list', name: '查询配置文件列表', method: 'GET', path: '/api/v1/admin/config', assertions: ['状态码 等于 200'], extractions: [], bodyText: '', headersText: 'token: {{token}}' },
  { id: 'create', name: '新建测试配置', method: 'POST', path: '/api/v1/admin/config', assertions: ['状态码 等于 200'], extractions: ['configId ← $.data.uuid'], bodyText: '{\n  "name": "__PROBE__{{runId}}"\n}', headersText: 'token: {{token}}\nContent-Type: application/json' },
  { id: 'delete', name: '删除测试配置', method: 'DELETE', path: '/api/v1/admin/config/{{configId}}', cleanup: true, assertions: ['状态码 等于 200'], extractions: [], bodyText: '', headersText: 'token: {{token}}' },
];

const methodColor: Record<Method, string> = {
  GET: 'blue', POST: 'green', PUT: 'gold', PATCH: 'orange', DELETE: 'red',
};

const DRAFT_KEY = 'api-probe:scenario-draft';

interface EditorContextDraft {
  baseUrl: string;
  environmentType: SendEditorStepReq['environmentType'];
  platformId: string;
  environmentId: string;
}

function loadDraftContext(): EditorContextDraft {
  const fallback: EditorContextDraft = { baseUrl: 'https://api.example.com', environmentType: 'TESTING', platformId: '', environmentId: '' };
  if (typeof window === 'undefined') return fallback;
  try {
    const context = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null')?.editorContext;
    if (!context || typeof context !== 'object') return fallback;
    return {
      baseUrl: typeof context.baseUrl === 'string' ? context.baseUrl : fallback.baseUrl,
      environmentType: ['DEVELOPMENT', 'TESTING', 'PRODUCTION'].includes(context.environmentType) ? context.environmentType : fallback.environmentType,
      platformId: typeof context.platformId === 'string' ? context.platformId : fallback.platformId,
      environmentId: typeof context.environmentId === 'string' ? context.environmentId : fallback.environmentId,
    };
  } catch {
    return fallback;
  }
}

function toStatusAssertion(assertion: string) {
  const expected = Number(assertion.match(/\d{3}/)?.[0] ?? 200);
  return { type: 'STATUS', operator: 'EQUALS', expected };
}

function loadDraftSteps(): Step[] {
  if (typeof window === 'undefined') return initialSteps;
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if (Array.isArray(draft?.editorSteps)) return draft.editorSteps as Step[];
    if (!Array.isArray(draft?.steps)) return initialSteps;
    return draft.steps.map((step: Record<string, unknown>) => ({
      id: String(step.id),
      name: String(step.name),
      method: step.method as Method,
      path: String(step.path),
      cleanup: step.kind === 'CLEANUP',
      assertions: Array.isArray(step.assertions)
        ? step.assertions.map((assertion: { expected?: unknown }) => `状态码 等于 ${String(assertion.expected ?? 200)}`)
        : [],
      extractions: Array.isArray(step.extractions) ? step.extractions.map((item: { name?: unknown; expression?: unknown }) => `${String(item.name)} ← ${String(item.expression || 'BODY')}`) : [],
      bodyText: step.body ? JSON.stringify(step.body, null, 2) : '',
      headersText: step.headers ? Object.entries(step.headers as Record<string, string>).map(([key, value]) => `${key}: ${value}`).join('\n') : '',
    }));
  } catch {
    return initialSteps;
  }
}

export default function ScenarioEditor({ sendStep = postEditorStep, loadPlatforms = getPlatforms }: ScenarioEditorProps) {
  const initialContext = useMemo(loadDraftContext, []);
  const [steps, setSteps] = useState(loadDraftSteps);
  const [selectedId, setSelectedId] = useState(() => loadDraftSteps()[0].id);
  const [tab, setTab] = useState<EditorTab>('请求体');
  const [baseUrl, setBaseUrl] = useState(initialContext.baseUrl);
  const [environmentType, setEnvironmentType] = useState<SendEditorStepReq['environmentType']>(initialContext.environmentType);
  const [sending, setSending] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [result, setResult] = useState<EditorStepResult | null>(null);
  const [platformId, setPlatformId] = useState(initialContext.platformId);
  const [environmentId, setEnvironmentId] = useState(initialContext.environmentId);
  const [platforms, setPlatforms] = useState<PlatformView[]>([]);
  const [environmentsLoading, setEnvironmentsLoading] = useState(false);
  const [scenarioId, setScenarioId] = useState(() => typeof window === 'undefined' ? '' : localStorage.getItem('api-probe:scenario-id') || '');
  const [scenarioVersionId, setScenarioVersionId] = useState(() => typeof window === 'undefined' ? '' : localStorage.getItem('api-probe:scenario-version-id') || '');
  const selected = useMemo(() => steps.find((step) => step.id === selectedId) || steps[0], [selectedId, steps]);
  const environmentOptions = useMemo(() => platforms.flatMap((platform) => (platform.environments || []).map((environment) => ({
    value: environment.id,
    label: `${platform.name} / ${environment.name}`,
    platformId: platform.id,
    environment,
  }))), [platforms]);

  const loadEnvironmentOptions = async (open: boolean) => {
    if (!open || platforms.length || environmentsLoading) return;
    setEnvironmentsLoading(true);
    try { setPlatforms(await loadPlatforms()); }
    catch (error) { void message.error(error instanceof Error ? error.message : '加载平台环境失败'); }
    finally { setEnvironmentsLoading(false); }
  };

  const selectEnvironment = (value?: string) => {
    if (!value) { setEnvironmentId(''); return; }
    const option = environmentOptions.find((item) => item.value === value);
    if (!option) return;
    setEnvironmentId(value);
    setPlatformId(option.platformId);
    setEnvironmentType(option.environment.type);
    setBaseUrl(option.environment.baseUrl);
  };

  const updateSelected = (patch: Partial<Step>) => {
    setSteps((items) => items.map((step) => step.id === selected.id ? { ...step, ...patch } : step));
  };

  const addStep = () => {
    const step: Step = { id: `step-${Date.now()}`, name: '新请求', method: 'GET', path: '/', assertions: [], extractions: [], bodyText: '', headersText: '' };
    setSteps((items) => [...items.filter((item) => !item.cleanup), step, ...items.filter((item) => item.cleanup)]);
    setSelectedId(step.id);
  };

  const addCleanupStep = () => {
    const step: Step = { id: `cleanup-${Date.now()}`, name: '清理请求', method: 'DELETE', path: '/', cleanup: true, assertions: [], extractions: [], bodyText: '', headersText: '' };
    setSteps((items) => [...items, step]); setSelectedId(step.id);
  };

  const moveSelected = (direction: -1 | 1) => {
    const partition = steps.filter((item) => Boolean(item.cleanup) === Boolean(selected.cleanup));
    const current = partition.findIndex((item) => item.id === selected.id); const target = current + direction;
    if (target < 0 || target >= partition.length) return;
    [partition[current], partition[target]] = [partition[target], partition[current]];
    const normals = selected.cleanup ? steps.filter((item) => !item.cleanup) : partition;
    const cleanups = selected.cleanup ? partition : steps.filter((item) => item.cleanup);
    setSteps([...normals, ...cleanups]);
  };

  const removeSelected = () => {
    if (steps.length === 1) return;
    const remaining = steps.filter((item) => item.id !== selected.id); setSteps(remaining); setSelectedId(remaining[0].id);
  };

  const updateAssertionStatus = (index: number, expected: number | null) => {
    if (expected === null) return;
    updateSelected({ assertions: selected.assertions.map((item, itemIndex) => itemIndex === index ? `状态码 等于 ${expected}` : item) });
  };

  const removeAssertion = (index: number) => {
    updateSelected({ assertions: selected.assertions.filter((_, itemIndex) => itemIndex !== index) });
  };

  const buildDefinition = () => {
    return {
      name: '配置文件 CRUD 拨测',
      variables: {},
      steps: steps.map((step) => ({
        id: step.id,
        name: step.name,
        kind: step.cleanup ? 'CLEANUP' : 'NORMAL',
        method: step.method,
        path: step.path,
        headers: Object.fromEntries(step.headersText.split('\n').filter(Boolean).map((line) => { const index = line.indexOf(':'); return [line.slice(0, index).trim(), line.slice(index + 1).trim()]; })),
        body: step.bodyText ? (() => { try { return JSON.parse(step.bodyText); } catch { return step.bodyText; } })() : undefined,
        extractions: step.extractions.map((item) => {
          const [name, expression] = item.split('←').map((part) => part.trim());
          return { name, source: 'JSON_PATH', expression, ...(name === 'token' ? { sensitive: true } : {}) };
        }),
        assertions: step.assertions.map(toStatusAssertion),
        ...(step.id === 'create' ? { lifecycle: { action: 'CREATE', resourceIdVariable: 'configId' } } : {}),
        ...(step.cleanup ? { cleanupForStepId: 'create', retryableCleanup: true } : {}),
      })),
    };
  };

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({
      ...buildDefinition(),
      editorSteps: steps,
      editorContext: { baseUrl, environmentType, platformId, environmentId },
    }));
  }, [steps, baseUrl, environmentType, platformId, environmentId]);

  const saveDraft = () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({
      ...buildDefinition(),
      editorSteps: steps,
      editorContext: { baseUrl, environmentType, platformId, environmentId },
    }));
    void message.success('草稿已保存到当前浏览器');
  };

  const publish = async () => {
    if (!scenarioId && !platformId) { void message.warning('请先填写平台 ID'); return; }
    setPublishing(true);
    try {
      const data = { definition: buildDefinition(), environmentType, environmentVariableNames: ['baseUrl', 'runId'] };
      if (scenarioId) {
        const saved = await putScenario(scenarioId, data); setScenarioVersionId(saved.versionId); localStorage.setItem('api-probe:scenario-version-id', saved.versionId);
      }
      else {
        const created = await postScenario(platformId, data);
        setScenarioId(created.id); localStorage.setItem('api-probe:scenario-id', created.id);
        if (created.versionId) { setScenarioVersionId(created.versionId); localStorage.setItem('api-probe:scenario-version-id', created.versionId); }
      }
      void message.success('场景版本已发布');
    } catch (error) { void message.error(error instanceof Error ? error.message : '发布失败'); }
    finally { setPublishing(false); }
  };

  const sendSelected = async () => {
    setSending(true);
    setResult(null);
    try {
      const response = await sendStep({
        environmentId: environmentId || undefined,
        environmentType,
        baseUrl,
        context: {},
        step: {
          id: selected.id,
          name: selected.name,
          kind: selected.cleanup ? 'CLEANUP' : 'NORMAL',
          method: selected.method,
          path: selected.path,
          headers: Object.fromEntries(selected.headersText.split('\n').filter(Boolean).map((line) => { const index = line.indexOf(':'); return [line.slice(0, index).trim(), line.slice(index + 1).trim()]; })),
          body: selected.bodyText ? (() => { try { return JSON.parse(selected.bodyText); } catch { return selected.bodyText; } })() : undefined,
          extractions: [],
          assertions: selected.assertions.map(toStatusAssertion),
        },
      });
      setResult(response);
    } catch (error) {
      void message.error(error instanceof Error ? error.message : '发送失败');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={styles.editor} style={{ gridTemplateRows: 'auto 1fr' }}>
      <div className={styles.toolbar}>
        <Typography.Text type="secondary">本地草稿</Typography.Text>
        <Button icon={<SaveOutlined />} onClick={saveDraft}>保存草稿</Button>
        <Button type="primary" loading={publishing} onClick={publish}>{scenarioId ? '保存新版本' : '发布场景'}</Button>
      </div>
      <aside className={styles.stepsPanel}>
        <div className={styles.panelHeader}>
          <Typography.Text strong>执行步骤</Typography.Text>
          <Button type="text" size="small" icon={<PlusOutlined />} aria-label="添加请求" onClick={addStep} />
        </div>
        <div className={styles.stepList}>
          {steps.map((step, index) => (
            <button key={step.id} className={`${styles.step} ${selected.id === step.id ? styles.selected : ''} ${step.cleanup ? styles.cleanup : ''}`} onClick={() => setSelectedId(step.id)}>
              <span className={styles.stepIndex}>{index + 1}</span>
              <span className={styles.stepInfo}>
                <span>{step.name}</span>
                <small>{step.path}</small>
              </span>
              <Tag color={methodColor[step.method]}>{step.method}</Tag>
            </button>
          ))}
        </div>
        <Button block type="dashed" icon={<PlusOutlined />} onClick={addStep}>添加请求</Button>
        <Button block type="dashed" icon={<PlusOutlined />} onClick={addCleanupStep}>添加清理步骤</Button>
      </aside>

      <main className={styles.requestPanel}>
        <div className={styles.requestTitle}>
          <Input value={selected.name} onChange={(event) => updateSelected({ name: event.target.value })} />
          {selected.cleanup && <Tag color="orange">清理步骤</Tag>}
          <Button size="small" icon={<ArrowUpOutlined />} onClick={() => moveSelected(-1)} />
          <Button size="small" icon={<ArrowDownOutlined />} onClick={() => moveSelected(1)} />
          <Button size="small" danger icon={<DeleteOutlined />} onClick={removeSelected} />
        </div>
        <Space.Compact block className={styles.urlBar}>
          <Select value={selected.method} options={Object.keys(methodColor).map((value) => ({ value, label: value }))} onChange={(method) => updateSelected({ method })} />
          <Input aria-label="请求路径" value={selected.path} onChange={(event) => updateSelected({ path: event.target.value })} />
          <Button type="primary" loading={sending} icon={<SendOutlined />} onClick={sendSelected}>发送</Button>
        </Space.Compact>
        <div className={styles.tabs}>
          {(['请求体', '请求头', '变量提取', '断言'] as EditorTab[]).map((item) => (
            <button role="tab" aria-selected={tab === item} className={tab === item ? styles.activeTab : ''} onClick={() => setTab(item)} key={item}>{item}</button>
          ))}
        </div>
        <div className={styles.tabContent}>
          {tab === '请求体' && <Input.TextArea aria-label="请求体内容" rows={12} value={selected.bodyText} onChange={(event) => updateSelected({ bodyText: event.target.value })} placeholder="JSON 请求体" />}
          {tab === '请求头' && <Input.TextArea rows={12} value={selected.headersText} onChange={(event) => updateSelected({ headersText: event.target.value })} placeholder="每行一个 Header: value" />}
          {tab === '变量提取' && <div>{selected.extractions.map((item) => <div className={styles.assertion} key={item}>{item}</div>)}<Button type="dashed" onClick={() => updateSelected({ extractions: [...selected.extractions, `variable${selected.extractions.length + 1} ← $.data.value`] })}>添加变量提取</Button></div>}
          {tab === '断言' && (
            <div>
              {selected.assertions.map((assertion, index) => (
                <div className={styles.assertion} key={`${selected.id}-${index}`}>
                  <Space>
                    <span>状态码 等于</span>
                    <InputNumber<number>
                      aria-label={`期望状态码 ${index + 1}`}
                      min={100}
                      max={599}
                      value={toStatusAssertion(assertion).expected}
                      onChange={(value) => updateAssertionStatus(index, value)}
                    />
                  </Space>
                  <Button type="text" danger aria-label={`删除断言 ${index + 1}`} icon={<DeleteOutlined />} onClick={() => removeAssertion(index)} />
                </div>
              ))}
              <Button type="dashed" icon={<PlusOutlined />} onClick={() => updateSelected({ assertions: [...selected.assertions, '状态码 等于 200'] })}>添加断言</Button>
            </div>
          )}
        </div>
        <section className={styles.responsePanel}>
          <div><Typography.Text strong>响应</Typography.Text><Tag color={result?.status === 'SUCCESS' ? 'success' : result ? 'error' : undefined}>{result?.status || '尚未运行'}</Tag></div>
          {result
            ? <div className={styles.responseDetails}>
                <Space className={styles.responseMeta}>
                  <Typography.Text>{result.durationMs} ms</Typography.Text>
                  <Typography.Text>HTTP {result.response.status}</Typography.Text>
                </Space>
                {result.assertions.map((assertion, index) => (
                  <Typography.Text key={`${assertion.message}-${index}`} type={assertion.passed ? 'success' : 'danger'}>
                    {assertion.message}（实际：{String(assertion.actual)}，期望：{String(assertion.expected)}）
                  </Typography.Text>
                ))}
                <pre>{JSON.stringify(result.response.body, null, 2)}</pre>
              </div>
            : <Typography.Text type="secondary">点击“发送”测试当前步骤，或保存后运行完整场景。</Typography.Text>}
        </section>
      </main>

      <aside className={styles.contextPanel}>
        <div className={styles.panelHeader}><Typography.Text strong>运行上下文</Typography.Text></div>
        <label>目标环境</label>
        <Select
          aria-label="目标环境"
          style={{ width: 'calc(100% - 32px)', margin: '0 16px' }}
          value={environmentId || undefined}
          placeholder="请选择平台环境"
          loading={environmentsLoading}
          options={environmentOptions}
          onOpenChange={(open) => { void loadEnvironmentOptions(open); }}
          onChange={selectEnvironment}
          allowClear
        />
        <label>基础地址</label>
        <Input aria-label="基础地址" value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} />
        <label>场景变量</label>
        <div className={styles.variable}><code>runId</code><span>运行时生成</span></div>
        <div className={styles.variable}><code>token</code><span>步骤 1 提取</span></div>
        <div className={styles.variable}><code>configId</code><span>创建步骤提取</span></div>
        <label>平台 ID</label>
        <Input value={platformId} onChange={(event) => setPlatformId(event.target.value)} placeholder="首次发布时必填" />
        {scenarioId && <div className={styles.variable}><code>scenarioId</code><span>{scenarioId}</span></div>}
        {scenarioVersionId && <div className={styles.variable}><code>versionId</code><span>{scenarioVersionId}</span></div>}
      </aside>
    </div>
  );
}
