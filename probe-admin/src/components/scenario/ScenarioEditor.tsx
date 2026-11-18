import { DeleteOutlined, PlusOutlined, SendOutlined } from '@ant-design/icons';
import { Button, Input, Select, Space, Tag, Typography } from 'antd';
import { useMemo, useState } from 'react';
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
}

const initialSteps: Step[] = [
  { id: 'login', name: '管理员登录', method: 'POST', path: '/api/v1/admin/login', assertions: ['状态码 等于 201'] },
  { id: 'list', name: '查询配置文件列表', method: 'GET', path: '/api/v1/admin/config', assertions: ['状态码 等于 200'] },
  { id: 'create', name: '新建测试配置', method: 'POST', path: '/api/v1/admin/config', assertions: ['状态码 等于 200'] },
  { id: 'delete', name: '删除测试配置', method: 'DELETE', path: '/api/v1/admin/config/{{configId}}', cleanup: true, assertions: ['状态码 等于 200'] },
];

const methodColor: Record<Method, string> = {
  GET: 'blue', POST: 'green', PUT: 'gold', PATCH: 'orange', DELETE: 'red',
};

export default function ScenarioEditor() {
  const [steps, setSteps] = useState(initialSteps);
  const [selectedId, setSelectedId] = useState(initialSteps[0].id);
  const [tab, setTab] = useState<EditorTab>('请求体');
  const selected = useMemo(() => steps.find((step) => step.id === selectedId) || steps[0], [selectedId, steps]);

  const updateSelected = (patch: Partial<Step>) => {
    setSteps((items) => items.map((step) => step.id === selected.id ? { ...step, ...patch } : step));
  };

  const addStep = () => {
    const step: Step = { id: `step-${Date.now()}`, name: '新请求', method: 'GET', path: '/', assertions: [] };
    setSteps((items) => [...items.filter((item) => !item.cleanup), step, ...items.filter((item) => item.cleanup)]);
    setSelectedId(step.id);
  };

  return (
    <div className={styles.editor}>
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
      </aside>

      <main className={styles.requestPanel}>
        <div className={styles.requestTitle}>
          <Input value={selected.name} onChange={(event) => updateSelected({ name: event.target.value })} />
          {selected.cleanup && <Tag color="orange">清理步骤</Tag>}
        </div>
        <Space.Compact block className={styles.urlBar}>
          <Select value={selected.method} options={Object.keys(methodColor).map((value) => ({ value, label: value }))} onChange={(method) => updateSelected({ method })} />
          <Input aria-label="请求路径" value={selected.path} onChange={(event) => updateSelected({ path: event.target.value })} />
          <Button type="primary" icon={<SendOutlined />}>发送</Button>
        </Space.Compact>
        <div className={styles.tabs}>
          {(['请求体', '请求头', '变量提取', '断言'] as EditorTab[]).map((item) => (
            <button role="tab" aria-selected={tab === item} className={tab === item ? styles.activeTab : ''} onClick={() => setTab(item)} key={item}>{item}</button>
          ))}
        </div>
        <div className={styles.tabContent}>
          {tab === '请求体' && <Input.TextArea rows={12} defaultValue={'{\n  "name": "__PROBE__{{runId}}"\n}'} />}
          {tab === '请求头' && <Input.TextArea rows={12} defaultValue={'token: {{token}}\nContent-Type: application/json'} />}
          {tab === '变量提取' && <div className={styles.empty}>从响应 JSON、Header 或 Cookie 中提取变量</div>}
          {tab === '断言' && (
            <div>
              {selected.assertions.map((assertion, index) => <div className={styles.assertion} key={`${assertion}-${index}`}><span>{assertion}</span><DeleteOutlined /></div>)}
              <Button type="dashed" icon={<PlusOutlined />} onClick={() => updateSelected({ assertions: [...selected.assertions, '状态码 等于 200'] })}>添加断言</Button>
            </div>
          )}
        </div>
        <section className={styles.responsePanel}>
          <div><Typography.Text strong>响应</Typography.Text><Tag>尚未运行</Tag></div>
          <Typography.Text type="secondary">点击“发送”测试当前步骤，或保存后运行完整场景。</Typography.Text>
        </section>
      </main>

      <aside className={styles.contextPanel}>
        <div className={styles.panelHeader}><Typography.Text strong>运行上下文</Typography.Text></div>
        <label>目标环境</label>
        <Select style={{ width: 'calc(100% - 32px)', margin: '0 16px' }} defaultValue="正式环境" options={[{ value: '本地环境' }, { value: '测试环境' }, { value: '正式环境' }]} />
        <label>基础地址</label>
        <Input defaultValue="https://api.example.com" />
        <label>场景变量</label>
        <div className={styles.variable}><code>runId</code><span>运行时生成</span></div>
        <div className={styles.variable}><code>token</code><span>步骤 1 提取</span></div>
        <div className={styles.variable}><code>configId</code><span>创建步骤提取</span></div>
      </aside>
    </div>
  );
}
