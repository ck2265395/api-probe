import { PageContainer, ProTable } from '@ant-design/pro-components';
import { Tag } from 'antd';
import { getRuns, RunView } from '../../services/modules/run';

const statusColor: Record<string, string> = { SUCCESS: 'success', FAILED: 'error', CLEANUP_FAILED: 'volcano', RUNNING: 'processing', PENDING: 'default' };

export default function RunsPage() {
  return <PageContainer title="运行记录"><ProTable<RunView> rowKey="id" request={async (params) => {
    const data = await getRuns(params); return { data: data.list, total: data.total, success: true };
  }} columns={[
    { title: '运行 ID', dataIndex: 'id', search: false, ellipsis: true },
    { title: '状态', dataIndex: 'status', valueType: 'select', valueEnum: { SUCCESS: '成功', FAILED: '失败', CLEANUP_FAILED: '清理失败', RUNNING: '执行中', PENDING: '等待中' }, render: (_, row) => <Tag color={statusColor[row.status]}>{row.status}</Tag> },
    { title: '触发方式', dataIndex: 'triggerType', search: false }, { title: '开始时间', dataIndex: 'startedAt', valueType: 'dateTime', search: false },
    { title: '操作', search: false, render: (_, row) => <a href={`/runs/${row.id}`}>查看详情</a> },
  ]} /></PageContainer>;
}
