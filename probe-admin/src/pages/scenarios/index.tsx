import { PageContainer } from '@ant-design/pro-components';
import ScenarioEditor from '@/components/scenario/ScenarioEditor';

export default function ScenariosPage() {
  return (
    <PageContainer
      title="配置文件 CRUD 拨测"
      subTitle="可视化 API 场景编辑器"
    >
      <ScenarioEditor />
    </PageContainer>
  );
}
