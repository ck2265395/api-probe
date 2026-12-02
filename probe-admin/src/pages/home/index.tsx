import { PageContainer, ProCard, StatisticCard } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Alert, Button, Col, Empty, Row, Table, Tag, Typography, theme } from 'antd';
import { DashboardAttention, DashboardRunView, getDashboard } from '../../services/modules/dashboard';

const STATUS_TEXT: Record<string, string> = { SUCCESS: '成功', FAILED: '失败', CLEANUP_FAILED: '清理失败', RUNNING: '执行中', PENDING: '等待中', CANCELLED: '已取消', TIMED_OUT: '超时' };
const STATUS_COLOR: Record<string, string> = { SUCCESS: 'success', FAILED: 'error', CLEANUP_FAILED: 'volcano', RUNNING: 'processing', PENDING: 'default', CANCELLED: 'default', TIMED_OUT: 'warning' };

const formatTime = (value?: string | null) => (value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '-');
const statusTag = (status?: string | null) => (status ? <Tag color={STATUS_COLOR[status] || 'default'}>{STATUS_TEXT[status] || status}</Tag> : <span style={{ opacity: 0.45 }}>未运行</span>);

export default function HomePage() {
  const query = useRequest(getDashboard);
  const data = query.data;
  const { token } = theme.useToken();
  const failedTotal = (data?.failed || 0) + (data?.cleanupFailed || 0);

  return <PageContainer
    title="拨测仪表盘"
    subTitle="调度健康与最近运行概览"
    extra={[<Button key="refresh" onClick={() => query.refresh()} loading={query.loading}>刷新</Button>, <Button key="edit" type="primary" href="/scenarios">编辑拨测场景</Button>]}
  >
    {query.error && <Alert type="warning" showIcon message="数据库模块尚未启用" description="配置 DATABASE_URL 和 REDIS_URL 后重启后端，即可查看真实运行指标。" style={{ marginBottom: 16 }} />}

    <Row gutter={[16, 16]}>
      <Col xs={24} sm={12} xl={6}>
        <StatisticCard statistic={{ title: '启用调度', value: data?.enabledSchedules || 0, suffix: `/ ${data?.scheduleTotal || 0}` }} />
      </Col>
      <Col xs={24} sm={12} xl={6}>
        <StatisticCard statistic={{ title: '24 小时运行', value: data?.runTotal || 0 }} />
      </Col>
      <Col xs={24} sm={12} xl={6}>
        <StatisticCard statistic={{ title: '24 小时成功率', value: data?.successRate || 0, suffix: '%' }} />
      </Col>
      <Col xs={24} sm={12} xl={6}>
        <StatisticCard statistic={{
          title: '告警中调度',
          value: data?.alertingSchedules || 0,
          valueStyle: data?.alertingSchedules ? { color: token.colorError } : undefined,
        }} />
      </Col>
    </Row>

    <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
      <Col xs={24} xl={14}>
        <ProCard title="调度健康概览" subTitle="连续失败或有告警的调度" headerBordered>
          {data?.attention?.length ? <Table<DashboardAttention> rowKey="scheduleId" pagination={false} dataSource={data.attention} columns={[
            {
              title: '调度',
              dataIndex: 'scheduleName',
              render: (_, row) => <div>
                <div>{row.scheduleName}</div>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {row.scenarioName ? `${row.scenarioName}${row.scenarioVersion ? ` / v${row.scenarioVersion}` : ''}` : '-'}{row.environmentName ? ` · ${row.environmentName}` : ''}
                </Typography.Text>
              </div>,
            },
            { title: '连续失败', dataIndex: 'consecutiveFailures', width: 100, render: (value: number) => <Tag color="error">{value} 次</Tag> },
            {
              title: '告警',
              width: 110,
              render: (_, row) => row.cleanupAlerted ? <Tag color="volcano">清理告警</Tag> : row.alerted ? <Tag color="error">故障告警</Tag> : <Tag>未告警</Tag>,
            },
            { title: '最近更新', dataIndex: 'updatedAt', width: 180, render: (value: string) => <span style={{ opacity: 0.65 }}>{formatTime(value)}</span> },
          ]} /> : <Empty description="暂无异常调度" />}
        </ProCard>
      </Col>
      <Col xs={24} xl={10}>
        <ProCard title="最近失败" subTitle={`24 小时失败 ${failedTotal} 次`} headerBordered>
          {data?.recentFailures?.length ? <Table<DashboardRunView> rowKey="id" size="small" pagination={false} dataSource={data.recentFailures} columns={[
            { title: '场景 / 环境', dataIndex: 'scenarioName', render: (_, row) => <div>
              <div>{row.scenarioName || '未知场景'}</div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>{row.environmentName || '-'}</Typography.Text>
            </div> },
            { title: '状态', dataIndex: 'status', width: 100, render: (value: string) => statusTag(value) },
            { title: '开始时间', dataIndex: 'startedAt', width: 180, render: (value: string) => <span style={{ opacity: 0.65 }}>{formatTime(value)}</span> },
          ]} /> : <Empty description="近期没有失败" />}
        </ProCard>
      </Col>
    </Row>

    <ProCard title="最近运行" style={{ marginTop: 16 }} headerBordered>
      {data?.recent?.length ? <Table rowKey="id" pagination={false} dataSource={data.recent} columns={[
        { title: '拨测场景', dataIndex: 'scenarioName' },
        { title: '目标环境', dataIndex: 'environmentName' },
        { title: '触发方式', dataIndex: 'triggerType' },
        { title: '状态', dataIndex: 'status', render: (value: string) => statusTag(value) },
        { title: '开始时间', dataIndex: 'startedAt', render: (value: string) => <span style={{ opacity: 0.65 }}>{formatTime(value)}</span> },
      ]} /> : <Empty description="暂无运行记录" />}
    </ProCard>
  </PageContainer>;
}
