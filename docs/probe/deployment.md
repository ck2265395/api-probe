# 单机部署

生成 AES-256 主密钥并启动：

```bash
export PROBE_MASTER_KEY=$(openssl rand -base64 32)
export PROBE_ADMIN_PASSWORD='replace-with-a-strong-password'
docker compose -f deploy/probe/docker-compose.yml up -d --build
```

访问 `http://localhost:8080`，使用 `PROBE_ADMIN_USERNAME`（默认 `probe-admin`）和 `PROBE_ADMIN_PASSWORD` 登录。账号当前在进程启动时初始化，修改密码后需重启服务。

数据库脚本仅在 PostgreSQL 数据卷首次创建时执行。升级版本时按发布说明手工执行新增 DDL。Redis 保存调度队列、运行租约和会话。

必要变量：`DATABASE_URL`、`REDIS_URL`、`PROBE_MASTER_KEY`。主密钥必须持久保存，丢失后已保存的环境密钥和 Webhook 密钥无法解密。
