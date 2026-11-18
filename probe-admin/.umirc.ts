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
    { path: '/scenarios', component: '@/pages/scenarios' },
    { path: '/', component: '@/pages/home' },
  ],
});
