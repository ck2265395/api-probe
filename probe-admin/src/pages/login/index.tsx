import { LoginForm, ProFormText } from '@ant-design/pro-components';
import { Alert, message } from 'antd';
import { request } from '@/services/request';

export default function LoginPage() {
  return (
    <div className="probe-login">
      <LoginForm
        className="probe-login-form"
        title="API Probe"
        subTitle="API 场景拨测与调度控制台"
        initialValues={{ username: 'probe-admin', password: 'probe-admin' }}
        onFinish={async (values) => {
        try {
          const result = await request<{ token: string }>('/api/v1/admin/login', {
            method: 'POST',
            data: values,
          });
          localStorage.setItem('token', result.token);
          window.location.assign('/');
          return true;
        } catch (error) {
          message.error(error instanceof Error ? error.message : '登录失败');
          return false;
        }
        }}
      >
        <Alert type="info" showIcon message="开发环境账号：probe-admin / probe-admin" />
        <ProFormText name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]} />
        <ProFormText.Password name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]} />
      </LoginForm>
    </div>
  );
}
