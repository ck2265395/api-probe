import { CloudSyncOutlined, GithubOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Collapse, Descriptions, Drawer, Empty, List, Modal, Space, Spin, Tag, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { getScenario, getScenarios, ScenarioView } from '../../services/modules/scenario';

interface ScenarioStepView {
  id: string;
  name: string;
  group?: string;
  summary?: string;
  kind: 'NORMAL' | 'CLEANUP';
  method: string;
  path: string;
  enabled?: boolean;
  query?: Record<string, unknown>;
  headers?: Record<string, unknown>;
  body?: unknown;
  extractions?: unknown[];
  assertions?: unknown[];
}

export default function GitScenarioCatalog() {
  const [items, setItems] = useState<ScenarioView[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ScenarioView>();
  const [selectedStep, setSelectedStep] = useState<ScenarioStepView>();
  const [detailLoading, setDetailLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try { setItems((await getScenarios()).filter((item) => item.source === 'GIT')); }
    catch (error) { void message.error(error instanceof Error ? error.message : '加载 Git 场景失败'); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  const open = async (item: ScenarioView) => {
    setDetailLoading(true);
    try { setSelected(await getScenario(item.id)); }
    catch (error) { void message.error(error instanceof Error ? error.message : '加载场景详情失败'); }
    finally { setDetailLoading(false); }
  };

  const steps = (selected?.version?.definition?.steps || []) as ScenarioStepView[];
  const apiVersions = [...new Set(steps.flatMap((step) => {
    const match = step.path.match(/\/api\/(v\d+)\b/i);
    return match ? [match[1].toLowerCase()] : [];
  }))];
  const groupedSteps = steps.reduce<Record<string, ScenarioStepView[]>>((groups, step) => {
    const group = step.group?.trim() || '未分组';
    (groups[group] ||= []).push(step);
    return groups;
  }, {});
  return (
    <Card title={<Space><GithubOutlined />Git 场景模板</Space>} extra={<Button icon={<CloudSyncOutlined />} onClick={() => void load()}>刷新</Button>} style={{ marginBottom: 16 }}>
      <Alert type="info" showIcon message="Git 场景为只读" description="修改 YAML 后在项目根目录执行 npm run scenarios:sync；页面只负责查看、选择环境和运行。" style={{ marginBottom: 16 }} />
      <Spin spinning={loading || detailLoading}>
        {items.length ? (
          <List dataSource={items} renderItem={(item) => (
            <List.Item actions={[<Button key="detail" type="link" onClick={() => void open(item)}>查看编排</Button>]}>
              <List.Item.Meta title={<Space>{item.name}<Tag color="blue">Git</Tag>{/旧接口/.test(item.name) && <Tag>API v1</Tag>}{/公开接口/.test(item.name) && <Tag>API v2</Tag>}</Space>} description={item.description || item.sourceKey} />
            </List.Item>
          )} />
        ) : <Empty description="暂无 Git 场景，请先执行 npm run scenarios:sync" />}
      </Spin>
      <Drawer width={720} open={Boolean(selected)} title={selected?.name} onClose={() => setSelected(undefined)}>
        {selected && <>
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="来源">{selected.sourceKey}</Descriptions.Item>
            <Descriptions.Item label="接口版本">{apiVersions.length ? apiVersions.join(' / ') : '未识别'}</Descriptions.Item>
            <Descriptions.Item label="步骤间隔">{selected.version?.definition?.stepDelayMs ?? 50} ms</Descriptions.Item>
            <Descriptions.Item label="环境变量">{selected.requiredVariables?.map((name) => <Tag key={name}>{name}</Tag>)}</Descriptions.Item>
          </Descriptions>
          <Typography.Title level={5} style={{ marginTop: 24 }}>执行步骤</Typography.Title>
          <Collapse items={Object.entries(groupedSteps).map(([group, groupSteps]) => ({
            key: group,
            label: <Typography.Text strong>{group}</Typography.Text>,
            children: <List dataSource={groupSteps} renderItem={(step, index) => (
              <List.Item onClick={() => setSelectedStep(step)} style={{ ...(step.enabled === false ? { opacity: 0.45 } : {}), cursor: 'pointer' }}>
                <Space direction="vertical" size={2} style={{ width: '100%' }}>
                  <Space wrap><Typography.Text type="secondary">{index + 1}</Typography.Text><Tag color={step.kind === 'CLEANUP' ? 'orange' : 'default'}>{step.kind === 'CLEANUP' ? '清理' : '请求'}</Tag><Tag color="blue">{step.method}</Tag><Typography.Text strong>{step.name}</Typography.Text><Typography.Text code>{step.path}</Typography.Text>{step.enabled === false && <Tag>已关闭</Tag>}</Space>
                  {step.summary && <Typography.Text type="secondary">{step.summary}</Typography.Text>}
                </Space>
              </List.Item>
            )} />,
          }))} />
        </>}
      </Drawer>
      <Modal width={760} open={Boolean(selectedStep)} title={selectedStep?.name} footer={null} onCancel={() => setSelectedStep(undefined)}>
        {selectedStep && <>
          <Descriptions bordered size="small" column={1}>
            <Descriptions.Item label="目录">{selectedStep.group || '未分组'}</Descriptions.Item>
            <Descriptions.Item label="请求">{selectedStep.method} {selectedStep.path}</Descriptions.Item>
          </Descriptions>
          {(['query', 'headers', 'body', 'extractions', 'assertions'] as const).map((field) => (
            <div key={field} style={{ marginTop: 16 }}>
              <Typography.Text strong>{({ query: 'Query 参数', headers: '请求头', body: '请求体', extractions: '变量提取', assertions: '断言' } as Record<string, string>)[field]}</Typography.Text>
              <pre style={{ background: '#f5f5f5', padding: 12, marginTop: 6, maxHeight: 220, overflow: 'auto' }}>{JSON.stringify(selectedStep[field] ?? {}, null, 2)}</pre>
            </div>
          ))}
        </>}
      </Modal>
    </Card>
  );
}
