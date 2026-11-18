import { PageContainer, ProTable } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Button, Form, Input, InputNumber, message, Modal, Select, Space, Switch } from 'antd';
import { useState } from 'react';
import { getPlatforms, PlatformView, postEnvironment, postPlatform } from '../../services/modules/platform';

export default function PlatformsPage() {
  const [open, setOpen] = useState(false);
  const [environmentPlatformId, setEnvironmentPlatformId] = useState<string>();
  const [form] = Form.useForm();
  const [environmentForm] = Form.useForm();
  const query = useRequest(getPlatforms);
  const save = async () => { await postPlatform(await form.validateFields()); void message.success('平台已创建'); setOpen(false); form.resetFields(); query.refresh(); };
  const saveEnvironment = async () => {
    const values = await environmentForm.validateFields();
    let variables = {}; let secrets = {};
    try { variables = values.variablesJson ? JSON.parse(values.variablesJson) : {}; secrets = values.secretsJson ? JSON.parse(values.secretsJson) : {}; }
    catch { void message.error('变量和密钥必须是合法 JSON'); return; }
    const { variablesJson, secretsJson, ...rest } = values;
    await postEnvironment(environmentPlatformId!, { ...rest, variables, secrets, tlsVerify: values.tlsVerify ?? true });
    void message.success('环境已创建'); setEnvironmentPlatformId(undefined); environmentForm.resetFields(); query.refresh();
  };
  return <PageContainer title="平台与环境" extra={<Button type="primary" onClick={() => setOpen(true)}>新增平台</Button>}>
    <ProTable<PlatformView> rowKey="id" search={false} loading={query.loading} dataSource={query.data || []} pagination={false} columns={[
      { title: '平台名称', dataIndex: 'name' }, { title: '标识', dataIndex: 'code' }, { title: '环境数', render: (_, row) => row.environments?.length || 0 }, { title: '说明', dataIndex: 'description' },
      { title: '操作', render: (_, row) => <Space><Button size="small" onClick={() => setEnvironmentPlatformId(row.id)}>新增环境</Button></Space> },
    ]} />
    <Modal title="新增平台" open={open} onCancel={() => setOpen(false)} onOk={save}><Form form={form} layout="vertical"><Form.Item name="name" label="名称" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="code" label="标识" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="description" label="说明"><Input.TextArea /></Form.Item></Form></Modal>
    <Modal title="新增环境" open={Boolean(environmentPlatformId)} onCancel={() => setEnvironmentPlatformId(undefined)} onOk={saveEnvironment}><Form form={environmentForm} layout="vertical" initialValues={{ type: 'TESTING', timeoutMs: 10000, tlsVerify: true }}>
      <Form.Item name="name" label="环境名称" rules={[{ required: true }]}><Input /></Form.Item>
      <Form.Item name="type" label="环境类型" rules={[{ required: true }]}><Select options={[{ value: 'DEVELOPMENT', label: '本地' }, { value: 'TESTING', label: '测试' }, { value: 'PRODUCTION', label: '正式' }]} /></Form.Item>
      <Form.Item name="baseUrl" label="基础地址" rules={[{ required: true, type: 'url' }]}><Input /></Form.Item>
      <Form.Item name="timeoutMs" label="超时毫秒"><InputNumber min={1000} max={120000} style={{ width: '100%' }} /></Form.Item>
      <Form.Item name="variablesJson" label="普通变量 JSON"><Input.TextArea rows={3} placeholder={'{"region":"cn"}'} /></Form.Item>
      <Form.Item name="secretsJson" label="敏感变量 JSON"><Input.TextArea rows={3} placeholder={'{"username":"...","password":"..."}'} /></Form.Item>
      <Form.Item name="tlsVerify" label="验证 TLS" valuePropName="checked"><Switch /></Form.Item>
    </Form></Modal>
  </PageContainer>;
}
