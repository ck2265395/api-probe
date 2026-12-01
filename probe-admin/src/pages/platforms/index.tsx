import { PageContainer, ProTable } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Button, Checkbox, Form, Input, InputNumber, message, Modal, Popconfirm, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
import { deleteEnvironment, deletePlatform, EnvironmentView, getEnvironment, getPlatforms, PlatformView, postEnvironment, postPlatform, putEnvironment } from '../../services/modules/platform';

interface EnvironmentEditor {
  platformId: string;
  environment?: EnvironmentView;
  environments?: EnvironmentView[];
}

interface VariableEntry { key?: string; value?: string; }

const toEntries = (value: Record<string, string> = {}): VariableEntry[] => Object.entries(value).map(([key, entryValue]) => ({ key, value: entryValue }));
const toRecord = (entries: VariableEntry[] = []) => Object.fromEntries(entries.filter((entry) => entry.key).map((entry) => [entry.key!, entry.value || '']));

export default function PlatformsPage() {
  const [open, setOpen] = useState(false);
  const [environmentEditor, setEnvironmentEditor] = useState<EnvironmentEditor>();
  const [form] = Form.useForm();
  const [environmentForm] = Form.useForm();
  const query = useRequest(getPlatforms);
  const save = async () => { await postPlatform(await form.validateFields()); void message.success('平台已创建'); setOpen(false); form.resetFields(); query.refresh(); };
  const openEnvironment = async (platformId: string, environment?: EnvironmentView, environments: EnvironmentView[] = []) => {
    environmentForm.resetFields();
    setEnvironmentEditor({ platformId, environment, environments });
    if (!environment) {
      environmentForm.setFieldsValue({ type: 'TESTING', timeoutMs: 10000, tlsVerify: true, enabled: true, variables: [], secrets: [] });
      return;
    }
    try {
      const detail = await getEnvironment(platformId, environment.id);
      environmentForm.setFieldsValue({
        name: detail.name,
        type: detail.type,
        baseUrl: detail.baseUrl,
        timeoutMs: detail.timeoutMs,
        variables: toEntries(detail.variables),
        secrets: toEntries(detail.secrets),
        tlsVerify: detail.tlsVerify,
        enabled: detail.enabled,
      });
    } catch (error) {
      void message.error(error instanceof Error ? error.message : '加载环境失败');
      closeEnvironment();
    }
  };
  const closeEnvironment = () => { setEnvironmentEditor(undefined); environmentForm.resetFields(); };
  const saveEnvironment = async () => {
    const values = await environmentForm.validateFields();
    const { variables: variableEntries, secrets: secretEntries, ...rest } = values;
    let variables = toRecord(variableEntries);
    let secrets = toRecord(secretEntries);
    if (!environmentEditor?.environment && values.copyVariableKeys && values.templateEnvironmentId) {
      const template = environmentEditor.environments?.find((item) => item.id === values.templateEnvironmentId);
      if (template) {
        variables = Object.fromEntries(Object.keys(template.variables || {}).map((key) => [key, '']));
        secrets = Object.fromEntries((template.configuredSecrets || []).map((key) => [key, '']));
      }
    }
    const input = { ...rest, variables, secrets, tlsVerify: values.tlsVerify ?? true };
    if (environmentEditor?.environment) await putEnvironment(environmentEditor.platformId, environmentEditor.environment.id, input);
    else await postEnvironment(environmentEditor!.platformId, input);
    void message.success(environmentEditor?.environment ? '环境已保存' : '环境已创建'); closeEnvironment(); query.refresh();
  };
  const removeEnvironment = async (platformId: string, environmentId: string) => { try { await deleteEnvironment(platformId, environmentId); void message.success('环境已删除'); query.refresh(); } catch (error) { void message.error(error instanceof Error ? error.message : '环境删除失败'); } };
  const removePlatform = async (platformId: string) => { try { await deletePlatform(platformId); void message.success('平台已删除'); query.refresh(); } catch (error) { void message.error(error instanceof Error ? error.message : '平台删除失败'); } };
  return <PageContainer title="平台与环境" extra={<Button type="primary" onClick={() => setOpen(true)}>新增平台</Button>}>
    <ProTable<PlatformView> rowKey="id" search={false} loading={query.loading} dataSource={query.data || []} pagination={false} columns={[
      { title: '平台名称', dataIndex: 'name' }, { title: '标识', dataIndex: 'code' }, { title: '环境数', render: (_, row) => row.environments?.length || 0 }, { title: '说明', dataIndex: 'description' },
      { title: '操作', render: (_, row) => <Space><Button size="small" onClick={() => { void openEnvironment(row.id, undefined, row.environments); }}>新增环境</Button><Popconfirm title="确认删除这个平台？" description="平台下必须没有环境。" onConfirm={() => void removePlatform(row.id)}><Button size="small" danger>删除平台</Button></Popconfirm></Space> },
    ]} expandable={{
      rowExpandable: (row) => Boolean(row.environments?.length),
      expandedRowRender: (row) => <Table<EnvironmentView>
        rowKey="id"
        pagination={false}
        dataSource={row.environments || []}
        columns={[
          { title: '环境', dataIndex: 'name' },
          { title: '类型', dataIndex: 'type' },
          { title: '基础地址', dataIndex: 'baseUrl' },
          { title: '普通变量', render: (_, environment) => <Typography.Text code>{JSON.stringify(environment.variables || {})}</Typography.Text> },
          { title: '敏感变量', render: (_, environment) => environment.configuredSecrets?.length ? environment.configuredSecrets.map((key) => <Tag key={key}>{key}=******</Tag>) : '-' },
          { title: '操作', render: (_, environment) => <Space><Button size="small" onClick={() => { void openEnvironment(row.id, environment, row.environments); }}>编辑</Button><Popconfirm title="确认删除这个环境？" description="如果环境被调度任务引用，需要先处理调度任务。" onConfirm={() => void removeEnvironment(row.id, environment.id)}><Button size="small" danger>删除</Button></Popconfirm></Space> },
        ]}
      />,
    }} />
    <Modal title="新增平台" open={open} onCancel={() => setOpen(false)} onOk={save}><Form form={form} layout="vertical"><Form.Item name="name" label="名称" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="code" label="标识" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="description" label="说明"><Input.TextArea /></Form.Item></Form></Modal>
    <Modal title={environmentEditor?.environment ? '编辑环境' : '新增环境'} open={Boolean(environmentEditor)} onCancel={closeEnvironment} onOk={saveEnvironment}><Form form={environmentForm} layout="vertical">
      {!environmentEditor?.environment && (environmentEditor?.environments?.length || 0) > 0 && <Space direction="vertical" style={{ width: '100%', marginBottom: 16 }}><Form.Item name="templateEnvironmentId" label="变量模板"><Select allowClear placeholder="选择已有环境作为变量模板" options={environmentEditor.environments?.map((item) => ({ value: item.id, label: item.name }))} /></Form.Item><Form.Item name="copyVariableKeys" valuePropName="checked" noStyle><Checkbox>复制变量名（不复制变量值）</Checkbox></Form.Item></Space>}
      <Form.Item name="name" label="环境名称" rules={[{ required: true }]}><Input /></Form.Item>
      <Form.Item name="type" label="环境类型" rules={[{ required: true }]}><Select options={[{ value: 'DEVELOPMENT', label: '本地' }, { value: 'TESTING', label: '测试' }, { value: 'PRODUCTION', label: '正式' }]} /></Form.Item>
      <Form.Item name="baseUrl" label="基础地址" rules={[{ required: true, type: 'url' }]}><Input /></Form.Item>
      <Form.Item name="timeoutMs" label="超时毫秒"><InputNumber min={1000} max={120000} style={{ width: '100%' }} /></Form.Item>
      <Form.Item label="普通变量">
        <Form.List name="variables">{(fields, { add, remove }) => <Space direction="vertical" style={{ width: '100%' }}>
          {fields.map((field) => <Space key={field.key} style={{ display: 'flex' }} align="baseline">
            <Form.Item name={[field.name, 'key']} rules={[{ required: true, message: '请输入变量名' }]}><Input placeholder="变量名，如 email" /></Form.Item>
            <Form.Item name={[field.name, 'value']}><Input placeholder="变量值" /></Form.Item>
            <Button danger type="text" onClick={() => remove(field.name)}>删除</Button>
          </Space>)}
          <Button type="dashed" onClick={() => add()} block>添加普通变量</Button>
        </Space>}</Form.List>
      </Form.Item>
      <Form.Item label="敏感变量" extra="编辑时会加载并显示当前明文；删除一行后保存将删除该变量。">
        <Form.List name="secrets">{(fields, { add, remove }) => <Space direction="vertical" style={{ width: '100%' }}>
          {fields.map((field) => <Space key={field.key} style={{ display: 'flex' }} align="baseline">
            <Form.Item name={[field.name, 'key']} rules={[{ required: true, message: '请输入变量名' }]}><Input placeholder="变量名，如 password" /></Form.Item>
            <Form.Item name={[field.name, 'value']}><Input placeholder="敏感变量值" /></Form.Item>
            <Button danger type="text" onClick={() => remove(field.name)}>删除</Button>
          </Space>)}
          <Button type="dashed" onClick={() => add()} block>添加敏感变量</Button>
        </Space>}</Form.List>
      </Form.Item>
      <Form.Item name="tlsVerify" label="验证 TLS" valuePropName="checked"><Switch /></Form.Item>
      <Form.Item name="enabled" label="启用环境" valuePropName="checked"><Switch /></Form.Item>
    </Form></Modal>
  </PageContainer>;
}
