import { PageContainer, ProTable } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Button, Form, Input, message, Modal, Tag } from 'antd';
import { useState } from 'react';
import { getWebhookChannels, postWebhookChannel, WebhookChannelView } from '../../services/modules/notification';

export default function WebhooksPage() {
  const [open, setOpen] = useState(false); const [form] = Form.useForm(); const query = useRequest(getWebhookChannels);
  const save = async () => { await postWebhookChannel(await form.validateFields()); void message.success('Webhook 已创建'); setOpen(false); form.resetFields(); query.refresh(); };
  return <PageContainer title="Webhook 通知" extra={<Button type="primary" onClick={() => setOpen(true)}>新增 Webhook</Button>}>
    <ProTable<WebhookChannelView> rowKey="id" search={false} loading={query.loading} dataSource={query.data || []} columns={[
      { title: '名称', dataIndex: 'name' }, { title: '地址', dataIndex: 'url', ellipsis: true }, { title: '密钥', render: (_, row) => <Tag color={row.secretConfigured ? 'success' : 'default'}>{row.secretConfigured ? '已配置' : '未配置'}</Tag> },
    ]} />
    <Modal title="新增 Webhook" open={open} onCancel={() => setOpen(false)} onOk={save}><Form form={form} layout="vertical"><Form.Item name="name" label="名称" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="url" label="URL" rules={[{ required: true, type: 'url' }]}><Input /></Form.Item><Form.Item name="secret" label="签名密钥"><Input.Password /></Form.Item></Form></Modal>
  </PageContainer>;
}
