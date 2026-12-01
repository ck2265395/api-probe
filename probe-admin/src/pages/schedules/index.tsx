import { PageContainer, ProTable } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Button, Form, Input, InputNumber, message, Modal, Select, Space, Tag } from 'antd';
import { useMemo, useState } from 'react';
import { deleteSchedule, getSchedules, postSchedule, postScheduleAction, putSchedule, ScheduleView } from '../../services/modules/schedule';
import { getWebhookChannels } from '../../services/modules/notification';
import { getPlatforms } from '../../services/modules/platform';
import { getScenario, getScenarios } from '../../services/modules/scenario';

export default function SchedulesPage() {
  const query = useRequest(getSchedules);
  const channels = useRequest(getWebhookChannels);
  const platforms = useRequest(getPlatforms);
  const scenarios = useRequest(async () => Promise.all((await getScenarios()).map((item) => getScenario(item.id))));
  const [open, setOpen] = useState(false); const [editing, setEditing] = useState<ScheduleView>(); const [form] = Form.useForm();
  const [runningId, setRunningId] = useState<string>();
  const scenarioOptions = useMemo(() => (scenarios.data || []).filter((item) => item.enabled && item.version).map((item) => ({
    value: item.version!.id,
    label: `${item.name} / v${item.version!.version}${item.source === 'GIT' ? ' / Git' : ''}`,
  })), [scenarios.data]);
  const environmentOptions = useMemo(() => (platforms.data || []).filter((platform) => platform.enabled).flatMap((platform) =>
    (platform.environments || []).filter((environment) => environment.enabled).map((environment) => ({
      value: environment.id,
      label: `${platform.name} / ${environment.name} / ${environment.type}`,
    })),
  ), [platforms.data]);
  const scenarioNames = useMemo(() => Object.fromEntries(scenarioOptions.map((item) => [item.value, item.label])), [scenarioOptions]);
  const environmentNames = useMemo(() => Object.fromEntries(environmentOptions.map((item) => [item.value, item.label])), [environmentOptions]);
  const action = async (id: string, type: 'run' | 'pause' | 'resume') => {
    if (type === 'run') setRunningId(id);
    try {
      const result = await postScheduleAction(id, type);
      if (type === 'run') void message.success(result?.status === 'QUEUED' ? '已加入执行队列，可在运行记录查看进度' : `未执行：${result?.reason || '未知原因'}`);
      else void message.success(type === 'pause' ? '调度已暂停' : '调度已恢复');
      query.refresh();
    } catch (error) { void message.error(error instanceof Error ? error.message : '操作失败'); }
    finally { if (type === 'run') setRunningId(undefined); }
  };
  const save = async () => { const values = await form.validateFields(); const data = { ...values, intervalMs: values.intervalMinutes * 60000 }; if (editing) { await putSchedule(editing.id, data); void message.success('调度已更新'); } else { await postSchedule(data); void message.success('调度已创建'); } setOpen(false); setEditing(undefined); form.resetFields(); query.refresh(); };
  const edit = (row: ScheduleView) => { setEditing(row); form.setFieldsValue({ ...row, intervalMinutes: Math.round(row.intervalMs / 60000) }); setOpen(true); };
  const remove = (row: ScheduleView) => { Modal.confirm({ title: '删除调度任务', content: `确定删除“${row.name || '未命名调度'}”吗？历史运行记录会保留，但不再关联此调度。`, okText: '删除', okType: 'danger', cancelText: '取消', onOk: async () => { await deleteSchedule(row.id); void message.success('调度已删除'); query.refresh(); } }); };
  return <PageContainer title="调度任务" extra={<Button type="primary" onClick={() => setOpen(true)}>新增调度</Button>}><ProTable<ScheduleView> rowKey="id" search={false} loading={query.loading} dataSource={query.data || []} scroll={{ x: 1200 }} columns={[
    { title: '调度名称', dataIndex: 'name', ellipsis: true, render: (value, row) => value || `${row.scenarioName || '未命名场景'} / ${environmentNames[row.environmentId] || row.environmentId}` },
    { title: '场景版本', dataIndex: 'scenarioVersionId', ellipsis: true, render: (_, row) => row.scenarioName ? `${row.scenarioName} / v${row.scenarioVersion ?? '?'}` : scenarioNames[row.scenarioVersionId] || row.scenarioVersionId },
    { title: '环境', dataIndex: 'environmentId', ellipsis: true, render: (_, row) => environmentNames[row.environmentId] || row.environmentId },
    { title: '周期', render: (_, row) => `${Math.round(row.intervalMs / 60000)} 分钟` }, { title: '下次运行', dataIndex: 'nextRunAt', valueType: 'dateTime' },
    { title: '状态', render: (_, row) => <Tag color={row.enabled ? 'success' : 'default'}>{row.enabled ? '运行中' : '已暂停'}</Tag> },
    { title: '操作', width: 380, fixed: 'right', render: (_, row) => <Space wrap={false}><Button size="small" onClick={() => edit(row)}>编辑</Button><Button size="small" loading={runningId === row.id} onClick={() => void action(row.id, 'run')}>立即运行</Button><Button size="small" onClick={() => void action(row.id, row.enabled ? 'pause' : 'resume')}>{row.enabled ? '暂停' : '恢复'}</Button><Button size="small" danger onClick={() => remove(row)}>删除</Button></Space> },
  ]} />
    <Modal title={editing ? '编辑调度' : '新增调度'} open={open} onCancel={() => { setOpen(false); setEditing(undefined); form.resetFields(); }} onOk={save}><Form form={form} layout="vertical" initialValues={{ intervalMinutes: 10, failureThreshold: 3 }}>
      <Form.Item name="name" label="调度名称" rules={[{ required: true, message: '请输入调度名称' }, { max: 120, message: '名称不能超过 120 个字符' }]}><Input placeholder="例如：测试环境 V2 只读冒烟" /></Form.Item>
      <Form.Item name="scenarioVersionId" label="拨测场景" rules={[{ required: true, message: '请选择拨测场景' }]}>
        <Select showSearch optionFilterProp="label" loading={scenarios.loading} placeholder="请选择场景和版本" options={scenarioOptions} />
      </Form.Item>
      <Form.Item name="environmentId" label="目标环境" rules={[{ required: true, message: '请选择目标环境' }]}>
        <Select showSearch optionFilterProp="label" loading={platforms.loading} placeholder="请选择平台环境" options={environmentOptions} />
      </Form.Item>
      <Form.Item name="intervalMinutes" label="执行周期（分钟）" rules={[{ required: true }]}><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
      <Form.Item name="failureThreshold" label="连续失败告警阈值"><InputNumber min={1} max={20} style={{ width: '100%' }} /></Form.Item>
      <Form.Item name="webhookChannelIds" label="告警 Webhook"><Select mode="multiple" options={(channels.data || []).map((item) => ({ value: item.id, label: item.name }))} /></Form.Item>
    </Form></Modal>
  </PageContainer>;
}
