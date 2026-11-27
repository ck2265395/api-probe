import { PageContainer, ProCard, StatisticCard } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Alert, Button, Empty, Table, Tag } from 'antd';
import { getDashboard } from '../../services/modules/dashboard';

export default function HomePage() {
  const query = useRequest(getDashboard);
  const data = query.data;
  return <PageContainer title="拨测仪表盘" extra={<Button type="primary" href="/scenarios">编辑拨测场景</Button>}>
    {query.error && <Alert type="warning" showIcon message="数据库模块尚未启用" description="配置 DATABASE_URL 和 REDIS_URL 后重启后端，即可查看真实运行指标。" style={{ marginBottom: 16 }} />}
    <ProCard gutter={16} wrap>
      <StatisticCard statistic={{ title: '启用调度', value: data?.enabledSchedules || 0, suffix: `/ ${data?.scheduleTotal || 0}` }} />
      <StatisticCard statistic={{ title: '24 小时运行', value: data?.runTotal || 0 }} />
      <StatisticCard statistic={{ title: '成功率', value: data?.successRate || 0, suffix: '%' }} />
      <StatisticCard statistic={{ title: '清理失败', value: data?.cleanupFailed || 0, valueStyle: { color: data?.cleanupFailed ? '#cf1322' : undefined } }} />
    </ProCard>
    <ProCard title="最近运行" style={{ marginTop: 16 }}>
      {data?.recent?.length ? <Table rowKey="id" pagination={false} dataSource={data.recent} columns={[
        { title: '拨测场景', dataIndex: 'scenarioName' }, { title: '目标环境', dataIndex: 'environmentName' }, { title: '触发方式', dataIndex: 'triggerType' }, { title: '状态', render: (_, row) => <Tag>{row.status}</Tag> }, { title: '开始时间', dataIndex: 'startedAt' },
      ]} /> : <Empty description="暂无运行记录" />}
    </ProCard>
  </PageContainer>;
}
