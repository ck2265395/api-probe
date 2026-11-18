import { PageContainer, ProCard } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Alert, Descriptions, Empty, Tag, Timeline, Typography } from 'antd';
import { getRun } from '../../services/modules/run';

export default function RunDetailPage() {
  const id = typeof window === 'undefined' ? '' : window.location.pathname.split('/').pop() || '';
  const query = useRequest(() => getRun(id), { refreshDeps: [id] }); const run = query.data;
  return <PageContainer title="运行详情" loading={query.loading}>
    {run?.status === 'CLEANUP_FAILED' && <Alert type="error" showIcon message="清理失败：可能存在测试残留数据，请立即检查" style={{ marginBottom: 16 }} />}
    {run && <Descriptions bordered column={3} items={[
      { key: 'id', label: '运行 ID', children: run.id }, { key: 'status', label: '状态', children: <Tag>{run.status}</Tag> }, { key: 'trigger', label: '触发方式', children: run.triggerType },
      { key: 'start', label: '开始时间', children: run.startedAt || '-' }, { key: 'finish', label: '结束时间', children: run.finishedAt || '-' },
    ]} />}
    <ProCard title="步骤时间线" style={{ marginTop: 16 }}>
      {run?.steps?.length ? <Timeline items={run.steps.map((step) => ({ color: step.status === 'SUCCESS' ? 'green' : 'red', children: <div><Typography.Text strong>{step.stepId}</Typography.Text> <Tag>{step.status}</Tag><pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(step.result, null, 2)}</pre></div> }))} /> : <Empty description="暂无步骤结果" />}
    </ProCard>
  </PageContainer>;
}
