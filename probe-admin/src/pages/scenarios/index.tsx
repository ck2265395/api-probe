import { PageContainer } from '@ant-design/pro-components';
import { Button, Space } from 'antd';
import ScenarioEditor from '@/components/scenario/ScenarioEditor';

export default function ScenariosPage() {
  return (
    <PageContainer
      title="配置文件 CRUD 拨测"
      subTitle="可视化 API 场景编辑器"
      extra={<Space><Button>保存草稿</Button><Button type="primary">保存并试运行</Button></Space>}
    >
      <ScenarioEditor />
    </PageContainer>
  );
}
