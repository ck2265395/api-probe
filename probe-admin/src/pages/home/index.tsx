import { PageContainer } from '@ant-design/pro-components';
import { Alert, Card, Space, Typography } from 'antd';

export default function HomePage() {
  return (
    <PageContainer title="API 拨测系统">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Alert type="success" showIcon message="登录成功" description="拨测管理后台已正常运行。" />
        <Card title="当前进度">
          <Typography.Text>场景编辑器、调度管理和运行记录页面正在开发中。</Typography.Text>
        </Card>
      </Space>
    </PageContainer>
  );
}
