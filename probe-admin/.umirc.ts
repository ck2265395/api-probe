import { defineConfig } from '@umijs/max';

export default defineConfig({
  npmClient: 'npm',
  proxy: {
    '/api': {
      target: 'http://127.0.0.1:12000',
      changeOrigin: true,
    },
  },
  routes: [
    { path: '/login', component: '@/pages/login' },
    {
      path: '/', component: '@/components/BasicLayout', routes: [
        { path: '/', component: '@/pages/home' },
        { path: '/platforms', component: '@/pages/platforms' },
        { path: '/scenarios', component: '@/pages/scenarios' },
        { path: '/schedules', component: '@/pages/schedules' },
        { path: '/runs', component: '@/pages/runs' },
        { path: '/runs/:id', component: '@/pages/runs/detail' },
        { path: '/webhooks', component: '@/pages/webhooks' },
      ],
    },
  ],
});
