import { PageContainer, ProCard } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Alert, Button, Collapse, Descriptions, Empty, Popconfirm, Space, Tag, Timeline, Typography, message } from 'antd';
import { deleteRun, getRun, StepRunView } from '../../services/modules/run';

export default function RunDetailPage() {
  const id = typeof window === 'undefined' ? '' : window.location.pathname.split('/').pop() || '';
  const query = useRequest(() => getRun(id), { refreshDeps: [id] }); const run = query.data;
  const remove = async () => { await deleteRun(id); void message.success('运行记录已删除'); window.location.href = '/runs'; };
  const groupedSteps = (run?.steps || []).reduce<Record<string, StepRunView[]>>((groups, step) => {
    const result = step.result || {};
    const group = typeof result.stepGroup === 'string' && result.stepGroup.trim() ? result.stepGroup : '未分组';
    (groups[group] ||= []).push(step);
    return groups;
  }, {});
  return <PageContainer title="运行详情" onBack={() => { window.location.href = '/runs'; }} loading={query.loading}>
    {run?.status === 'CLEANUP_FAILED' && <Alert type="error" showIcon message="清理失败：可能存在测试残留数据，请立即检查" style={{ marginBottom: 16 }} />}
    {run && <Descriptions bordered column={3} extra={<Popconfirm title="确认删除这条运行记录？" onConfirm={() => void remove()}><Button danger>删除记录</Button></Popconfirm>} items={[
      { key: 'id', label: '运行 ID', children: run.id }, { key: 'status', label: '状态', children: <Tag>{run.status}</Tag> }, { key: 'trigger', label: '触发方式', children: run.triggerType },
      { key: 'start', label: '开始时间', children: run.startedAt || '-' }, { key: 'finish', label: '结束时间', children: run.finishedAt || '-' },
    ]} />}
    <ProCard title="步骤时间线" style={{ marginTop: 16 }}>
      {run?.steps?.length ? <Collapse items={Object.entries(groupedSteps).map(([group, steps]) => ({
        key: group,
        label: <Space size={4}>{group.split('/').map((part, index) => <span key={`${group}-${index}`}><Typography.Text strong>{part}</Typography.Text>{index < group.split('/').length - 1 && <Typography.Text type="secondary"> / </Typography.Text>}</span>)}</Space>,
        children: <Timeline items={steps.map((step) => {
        const result = step.result || {};
        const stepName = typeof result.stepName === 'string' ? result.stepName : step.stepId;
        const stepGroup = typeof result.stepGroup === 'string' ? result.stepGroup : '';
        const stepSummary = typeof result.stepSummary === 'string' ? result.stepSummary : '';
        const request = (result.request || {}) as Record<string, unknown>;
        const response = (result.response || {}) as Record<string, unknown>;
        const assertions = Array.isArray(result.assertions) ? result.assertions : [];
        const method = typeof request.method === 'string' ? request.method : '';
        const url = typeof request.url === 'string' ? request.url : '';
        const duration = typeof result.durationMs === 'number' ? `${result.durationMs} ms` : '';
        const panel = (title: string, value: unknown) => ({
          key: title,
          label: title,
          children: <pre style={{ whiteSpace: 'pre-wrap', margin: 0, maxHeight: 360, overflow: 'auto' }}>{JSON.stringify(value ?? {}, null, 2)}</pre>,
        });
        return {
          color: step.status === 'SUCCESS' ? 'green' : 'red',
          children: <Collapse
            defaultActiveKey={step.status === 'FAILED' ? ['step'] : []}
            items={[{
              key: 'step',
              label: <Space wrap>
                <Typography.Text strong>{stepGroup ? `${stepGroup} / ` : ''}{stepName}</Typography.Text>
                {method && <Tag color="blue">{method}</Tag>}
                {url && <Typography.Text type="secondary" ellipsis style={{ maxWidth: 520 }}>{url}</Typography.Text>}
                <Tag color={step.status === 'SUCCESS' ? 'success' : 'error'}>{step.status}</Tag>
                {duration && <Typography.Text type="secondary">{duration}</Typography.Text>}
                {stepSummary && <Typography.Text type="secondary">{stepSummary}</Typography.Text>}
              </Space>,
              children: <Collapse
                size="small"
                items={[
                  panel('请求', { method: request.method, url: request.url, params: request.params, data: request.data, timeout: request.timeout }),
                  panel('请求头', request.headers),
                  panel('响应', { status: response.status, headers: response.headers, body: response.body }),
                  { key: '断言', label: `断言（${assertions.length}）`, children: assertions.length
                    ? <Space direction="vertical" style={{ width: '100%' }}>{assertions.map((assertion, index) => {
                      const item = assertion as Record<string, unknown>;
                      const passed = item.passed === true;
                      const format = (value: unknown) => typeof value === 'string' ? value : JSON.stringify(value);
                      return <div key={index} style={{ width: '100%' }}>
                        <Typography.Text type={passed ? 'success' : 'danger'}>{passed ? '✓' : '✕'} {String(item.message || '断言')}</Typography.Text>
                        <Descriptions size="small" column={2} style={{ marginTop: 4 }}>
                          <Descriptions.Item label="实际值">{format(item.actual) ?? 'undefined'}</Descriptions.Item>
                          <Descriptions.Item label="期望值">{format(item.expected) ?? 'undefined'}</Descriptions.Item>
                        </Descriptions>
                      </div>;
                    })}</Space>
                    : <Typography.Text type="secondary">无断言</Typography.Text> },
                ]}
              />,
            }]}
          />,
        };
      })} />,
      }))} /> : <Empty description="暂无步骤结果" />}
    </ProCard>
  </PageContainer>;
}
