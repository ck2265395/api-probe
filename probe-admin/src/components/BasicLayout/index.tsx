import { ApiOutlined, DashboardOutlined, HistoryOutlined, LinkOutlined, ScheduleOutlined, SettingOutlined } from '@ant-design/icons';
import { Button, Layout, Menu, Typography } from 'antd';
import { ReactNode } from 'react';
import { Outlet } from 'react-router-dom';

const items = [
  { key: '/', icon: <DashboardOutlined />, label: <a href="/">仪表盘</a> },
  { key: '/platforms', icon: <SettingOutlined />, label: <a href="/platforms">平台环境</a> },
  { key: '/scenarios', icon: <ApiOutlined />, label: <a href="/scenarios">场景编辑</a> },
  { key: '/schedules', icon: <ScheduleOutlined />, label: <a href="/schedules">调度任务</a> },
  { key: '/runs', icon: <HistoryOutlined />, label: <a href="/runs">运行记录</a> },
  { key: '/webhooks', icon: <LinkOutlined />, label: <a href="/webhooks">Webhook</a> },
];

export default function BasicLayout({ children }: { children?: ReactNode }) {
  const pathname = typeof window === 'undefined' ? '/' : window.location.pathname;
  return (
    <Layout className="probe-shell" style={{ minHeight: '100vh' }}>
      <Layout.Sider className="probe-sider" theme="light" width={248}>
        <div className="probe-brand"><span className="probe-brand-mark">✦</span><div><Typography.Title level={4}>API Probe</Typography.Title><span>可靠性观测台</span></div></div>
        <Menu className="probe-menu" mode="inline" selectedKeys={[pathname]} items={items} />
        <div className="probe-sider-footer"><span className="probe-status-dot" /> 本地探针在线<Button type="link" danger onClick={() => { localStorage.removeItem('token'); window.location.assign('/login'); }}>退出登录</Button></div>
      </Layout.Sider>
      <Layout className="probe-main"><Layout.Content className="probe-content">{children ?? <Outlet />}</Layout.Content></Layout>
    </Layout>
  );
}

