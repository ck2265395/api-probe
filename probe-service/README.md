# probe-service

NestJS 拨测服务，负责场景版本、HTTP 执行、调度、运行记录和 Webhook 告警。

```bash
npm run dev:service
```

本地无 PostgreSQL 配置时仅启用认证和编辑器单步骤发送；配置 PostgreSQL、Redis、`PROBE_MASTER_KEY` 后启用完整功能。数据库可使用完整的 `DATABASE_URL`，也可使用 `PG_HOST`、`PG_PORT`、`PG_DATABASE`、`PG_USERNAME`、`PG_PASSWORD`；Redis 可使用 `REDIS_URL`，也可使用 `REDIS_HOST`、`REDIS_PORT`、`REDIS_PASSWORD`。

调度队列基于 BullMQ，要求 Redis 5.0 或更高版本。

服务启动时先读取仓库根目录 `.env`，再按 `NODE_ENV` 读取环境文件：默认或 `local` 使用 `.env.local`，`test` 使用 `.env.test`，`prod`/`production` 使用 `.env.prod`。环境专用文件覆盖 `.env`，启动进程已经注入的变量优先级最高。

首次启动前初始化数据库：

```bash
npm run db:init
```

该命令使用 `postgres` 维护库检查目标数据库，不存在时创建，然后执行尚未运行的 TypeORM migrations。执行账号必须有 `CREATEDB` 权限。普通服务启动不会自动修改数据库结构。

后续数据库结构管理命令：

```bash
npm run db:show
npm run db:migrate
npm run db:revert
```
