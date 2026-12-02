import { PageContainer, ProTable } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Button, message, Popconfirm, Select, Space, Tag } from 'antd';
import { useMemo, useState } from 'react';
import { deleteRun, deleteRuns, getRuns, RunView } from '../../services/modules/run';
import { getSchedules } from '../../services/modules/schedule';

const statusColor: Record<string, string> = { SUCCESS: 'success', FAILED: 'error', CLEANUP_FAILED: 'volcano', RUNNING: 'processing', PENDING: 'default' };

export default function RunsPage() {
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [scheduleId, setScheduleId] = useState<string | undefined>(() => new URLSearchParams(window.location.search).get('scheduleId') || undefined);
  const schedules = useRequest(getSchedules);
  const scheduleOptions = useMemo(() => (schedules.data || []).map((schedule) => ({
    value: schedule.id,
    label: schedule.name || `${schedule.scenarioName || '未命名场景'} / v${schedule.scenarioVersion ?? '?'}`,
  })), [schedules.data]);
  const remove = async (id: string, action?: { reload: () => void }) => { await deleteRun(id); void message.success('运行记录已删除'); action?.reload(); };
  const removeMany = async () => { await deleteRuns(selectedRowKeys as string[]); setSelectedRowKeys([]); void message.success('运行记录已批量删除'); window.location.reload(); };
  const changeSchedule = (value?: string) => {
    setScheduleId(value);
    const url = new URL(window.location.href);
    if (value) url.searchParams.set('scheduleId', value);
    else url.searchParams.delete('scheduleId');
    window.history.replaceState(null, '', `${url.pathname}${url.search}`);
  };
  return <PageContainer title="运行记录" extra={selectedRowKeys.length ? <Popconfirm title={`确认删除选中的 ${selectedRowKeys.length} 条记录？`} onConfirm={() => void removeMany()}><Button danger>批量删除（{selectedRowKeys.length}）</Button></Popconfirm> : undefined}>
    <ProTable<RunView> rowKey="id" params={{ scheduleId }} rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }} toolBarRender={() => [<Select key="schedule" allowClear showSearch optionFilterProp="label" loading={schedules.loading} placeholder="按调度名称筛选" value={scheduleId} options={scheduleOptions} style={{ width: 280 }} onChange={changeSchedule} />]} request={async (params) => { const data = await getRuns(params); return { data: data.list, total: data.total, success: true }; }} columns={[
      { title: '执行任务', dataIndex: 'scheduleName', search: false, ellipsis: true, render: (_, row) => row.scheduleName || (row.scenarioName ? `${row.scenarioName} / v${row.scenarioVersion ?? '?'}` : '手动执行') },
      { title: '运行 ID', dataIndex: 'id', search: false, ellipsis: true },
      { title: '状态', dataIndex: 'status', valueType: 'select', valueEnum: { SUCCESS: '成功', FAILED: '失败', CLEANUP_FAILED: '清理失败', RUNNING: '执行中', PENDING: '等待中' }, render: (_, row) => <Tag color={statusColor[row.status]}>{row.status}</Tag> },
      { title: '触发方式', dataIndex: 'triggerType', search: false }, { title: '开始时间', dataIndex: 'startedAt', valueType: 'dateTime', search: false },
      { title: '操作', search: false, render: (_, row, __, action) => <Space><a href={`/runs/${row.id}`}>查看详情</a><Popconfirm title="确认删除这条运行记录？" description="关联的步骤、上下文和通知也会删除。" onConfirm={() => void remove(row.id, action as never)}><a>删除</a></Popconfirm></Space> },
    ]} />
  </PageContainer>;
}
