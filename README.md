# API Probe

Node.js API 场景拨测系统。一个场景可串联登录、查询、创建、验证、编辑和清理等多个 HTTP 请求，支持变量提取、响应断言、周期调度、连续失败告警、恢复通知和清理失败告警。

## 本地开发

```bash
npm install
npm run dev:service
npm run dev:admin
```

无数据库时可使用开发账号 `probe-admin / probe-admin`，并使用场景编辑器、本地草稿和单步骤发送。完整调度功能需 PostgreSQL、Redis 和 `PROBE_MASTER_KEY`，推荐使用 `deploy/probe/docker-compose.yml`。

## 使用流程

1. 创建平台和本地、测试、正式环境，敏感变量放入“敏感变量 JSON”。
2. 在场景编辑器添加请求、变量提取、断言和清理步骤，发布场景版本。
3. 创建调度并绑定场景版本、目标环境和一个或多个 Webhook。
4. 在仪表盘和运行记录中检查每一步请求结果与清理状态。

正式环境的完整周期任务可以执行写操作和清理操作；编辑器的单步骤发送在正式环境只允许 GET/HEAD。
# Git 场景模板

场景模板放在 `scenarios/`，提交到 Git 后执行：

```bash
npm run db:migrate
npm run scenarios:sync
```

PEQ 场景要求平台编码为 `moondrop-service`，环境中配置 `email`、`password`、`peqProductUuid`，基础地址填写对应平台域名。模板只调用对外 API；每次创建 PRIVATE 配置，并在 cleanup 阶段删除。
