import { PageContainer, ProTable } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Button, Form, Input, InputNumber, message, Modal, Select, Space, Tag } from 'antd';
import { useState } from 'react';
import { getSchedules, postSchedule, postScheduleAction, ScheduleView } from '../../services/modules/schedule';
import { getWebhookChannels } from '../../services/modules/notification';

export default function SchedulesPage() {
  const query = useRequest(getSchedules);
  const channels = useRequest(getWebhookChannels);
  const [open, setOpen] = useState(false); const [form] = Form.useForm();
  const action = async (id: string, type: 'run' | 'pause' | 'resume') => { await postScheduleAction(id, type); query.refresh(); };
  const save = async () => { const values = await form.validateFields(); await postSchedule({ ...values, intervalMs: values.intervalMinutes * 60000 }); void message.success('调度已创建'); setOpen(false); form.resetFields(); query.refresh(); };
  return <PageContainer title="调度任务" extra={<Button type="primary" onClick={() => setOpen(true)}>新增调度</Button>}><ProTable<ScheduleView> rowKey="id" search={false} loading={query.loading} dataSource={query.data || []} columns={[
    { title: '场景版本', dataIndex: 'scenarioVersionId', ellipsis: true }, { title: '环境', dataIndex: 'environmentId', ellipsis: true },
    { title: '周期', render: (_, row) => `${Math.round(row.intervalMs / 60000)} 分钟` }, { title: '下次运行', dataIndex: 'nextRunAt', valueType: 'dateTime' },
    { title: '状态', render: (_, row) => <Tag color={row.enabled ? 'success' : 'default'}>{row.enabled ? '运行中' : '已暂停'}</Tag> },
    { title: '操作', render: (_, row) => <Space><Button size="small" onClick={() => action(row.id, 'run')}>立即运行</Button><Button size="small" onClick={() => action(row.id, row.enabled ? 'pause' : 'resume')}>{row.enabled ? '暂停' : '恢复'}</Button></Space> },
  ]} />
    <Modal title="新增调度" open={open} onCancel={() => setOpen(false)} onOk={save}><Form form={form} layout="vertical" initialValues={{ intervalMinutes: 10, failureThreshold: 3 }}>
      <Form.Item name="scenarioVersionId" label="场景版本 ID" rules={[{ required: true }]}><Input /></Form.Item>
      <Form.Item name="environmentId" label="环境 ID" rules={[{ required: true }]}><Input /></Form.Item>
      <Form.Item name="intervalMinutes" label="执行周期（分钟）" rules={[{ required: true }]}><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
      <Form.Item name="failureThreshold" label="连续失败告警阈值"><InputNumber min={1} max={20} style={{ width: '100%' }} /></Form.Item>
      <Form.Item name="webhookChannelIds" label="告警 Webhook"><Select mode="multiple" options={(channels.data || []).map((item) => ({ value: item.id, label: item.name }))} /></Form.Item>
    </Form></Modal>
  </PageContainer>;
}
