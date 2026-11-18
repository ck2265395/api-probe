import { PageContainer } from '@ant-design/pro-components';
import { Alert, Button, Card, Space, Typography } from 'antd';

export default function HomePage() {
  return (
    <PageContainer title="API 拨测系统">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Alert type="success" showIcon message="登录成功" description="拨测管理后台已正常运行。" />
        <Card title="当前进度">
          <Space direction="vertical">
            <Typography.Text>场景编辑器已可操作，保存和试运行接口正在接入。</Typography.Text>
            <Button type="primary" href="/scenarios">进入场景编辑器</Button>
          </Space>
        </Card>
      </Space>
    </PageContainer>
  );
}
