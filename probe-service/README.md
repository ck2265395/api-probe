# probe-service

NestJS 拨测服务，负责场景版本、HTTP 执行、调度、运行记录和 Webhook 告警。

```bash
npm run dev:service
```

本地无 `DATABASE_URL` 时仅启用认证和编辑器单步骤发送；配置 PostgreSQL、Redis、`PROBE_MASTER_KEY` 后启用完整功能。

服务启动时先读取仓库根目录 `.env`，再按 `NODE_ENV` 读取环境文件：默认或 `local` 使用 `.env.local`，`test` 使用 `.env.test`，`prod`/`production` 使用 `.env.prod`。环境专用文件覆盖 `.env`，启动进程已经注入的变量优先级最高。
