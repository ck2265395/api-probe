# Environment File Loading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让 probe-service 在注册数据库模块前，自动加载仓库根目录中与运行环境对应的配置文件。

**Architecture:** 新增无依赖的环境文件加载器，使用 Node.js 22 的 `util.parseEnv` 解析文件。入口文件在导入 `AppModule` 前调用加载器，确保 `app.module.ts` 顶层的 `DATABASE_URL` 判断能够读取配置。

**Tech Stack:** Node.js 22、TypeScript、Jest、NestJS 11

**Spec:** `docs/superpowers/specs/2026-11-20-environment-file-loading-design.md`

## Global Constraints

- 不读取、打印或提交真实 `.env*` 内容。
- 不新增依赖，不调整 Docker 配置。
- 系统环境变量优先于文件配置。
- 缺少配置文件时保持轻量启动能力。

## Review Focus

- 未设置 `NODE_ENV` 时选择 `.env.local`。
- `production` 与 `prod` 都映射 `.env.prod`。
- 环境文件覆盖公共 `.env`，但不覆盖启动进程预设值。
- 不存在的文件被安全跳过。
- 加载动作必须发生在 `AppModule` 求值之前。

---

### Task 1: 环境文件加载器

**Files:**
- Create: `probe-service/src/config/load-env.ts`
- Test: `probe-service/test/config/load-env.spec.ts`

**Interfaces:**
- Produces: `loadEnvironmentFiles(options?: { rootDir?: string; nodeEnv?: string; target?: NodeJS.ProcessEnv }): void`

- [ ] **Step 1: Write the failing tests** covering local/test/prod mapping, precedence and missing files.
- [ ] **Step 2: Run tests and confirm failure because the loader does not exist.**
- [ ] **Step 3: Implement the loader with `readFileSync`, `existsSync` and `parseEnv`.**
- [ ] **Step 4: Run the focused test and confirm all cases pass.**

### Task 2: 启动入口集成

**Files:**
- Modify: `probe-service/src/main.ts`
- Modify: `.env.example`
- Modify: `probe-service/README.md`

**Interfaces:**
- Consumes: `loadEnvironmentFiles()` from Task 1.

- [ ] **Step 1: Call the loader before dynamically importing `AppModule`.**
- [ ] **Step 2: Document `NODE_ENV` mappings and add non-secret URL placeholders.**
- [ ] **Step 3: Run backend typecheck, unit tests, E2E tests and build.**
- [ ] **Step 4: Commit the implementation and documentation.**
