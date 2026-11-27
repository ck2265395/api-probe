import { PageContainer } from '@ant-design/pro-components';
import GitScenarioCatalog from '@/components/scenario/GitScenarioCatalog';

export default function ScenariosPage() {
  return (
    <PageContainer
      title="API 场景拨测"
      subTitle="查看 Git 中维护的只读拨测场景"
    >
      <GitScenarioCatalog />
    </PageContainer>
  );
}
