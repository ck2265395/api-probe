# probe-service

NestJS 拨测服务，负责场景版本、HTTP 执行、调度、运行记录和 Webhook 告警。

```bash
npm run dev:service
```

本地无 `DATABASE_URL` 时仅启用认证和编辑器单步骤发送；配置 PostgreSQL、Redis、`PROBE_MASTER_KEY` 后启用完整功能。
