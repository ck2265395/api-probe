# Database Initialization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add complete environment configuration and a repeatable command that creates the API Probe PostgreSQL database and runs TypeORM migrations.

**Architecture:** A shared configuration builder feeds both NestJS and a TypeORM CLI data source. A dedicated initializer creates the database through PostgreSQL's maintenance database before running tracked migrations; service startup never executes DDL automatically.

**Tech Stack:** Node.js 22, TypeScript 5.9, NestJS 11, TypeORM 0.3, PostgreSQL via `pg`, Jest

**Spec:** `docs/superpowers/specs/2026-11-24-database-initialization-design.md`

## Global Constraints

- Add no dependency.
- Do not commit real credentials or master keys.
- Keep `.env*` ignored and use safe placeholders in `.env.example`.
- PostgreSQL defaults: `127.0.0.1:5432`, database `api-probe`, username `postgres`.
- Redis defaults: `127.0.0.1:6379`.
- Ordinary application startup must not run migrations.

## Review Focus

- A password containing URL-special characters must work through `PG_*` configuration without manual escaping; test the resulting options object.
- An externally supplied `DATABASE_URL` must override all `PG_*` values; test precedence.
- A malicious or invalid database identifier must never reach interpolated SQL; test rejection.
- Re-running initialization must not recreate an existing database or rerun completed migrations; isolate and test the existence branch where practical.
- A missing environment-specific file must preserve common `.env` values; keep the existing loader test.

---

### Task 1: Shared database and Redis configuration

**Files:**
- Create: `probe-service/src/config/database-config.ts`
- Modify: `probe-service/src/app.module.ts`
- Test: `probe-service/test/config/database-config.spec.ts`

**Interfaces:**
- Produces: `resolveDatabaseConfig(env?: NodeJS.ProcessEnv): PostgresConnectionOptions | null`
- Produces: `resolveRedisUrl(env?: NodeJS.ProcessEnv): string`

- [ ] Write failing tests for URL precedence, component fallback, special-character passwords, missing config, and Redis fallback.
- [ ] Run the focused test and confirm it fails because the module does not exist.
- [ ] Implement the configuration builder and switch `AppModule` to it.
- [ ] Run focused tests and typecheck.
- [ ] Commit with `feat:centralize-database-configuration`.

### Task 2: TypeORM data source and initial migration

**Files:**
- Create: `probe-service/src/database/entities.ts`
- Create: `probe-service/src/database/data-source.ts`
- Create: `probe-service/src/database/migrations/1763942400000-InitialProbeSchema.ts`
- Modify: `probe-service/src/app.module.ts`
- Test: `probe-service/test/database/data-source.spec.ts`

**Interfaces:**
- Produces: `probeEntities` shared by NestJS and TypeORM CLI.
- Produces: default TypeORM `DataSource` with `migrationsRun: false`.

- [ ] Write a failing test asserting the data source uses the shared entity set and registers the initial migration without auto-running it.
- [ ] Run the focused test and confirm the missing data source failure.
- [ ] Implement the shared entity list, data source, and migration matching `sql/postgre.sql`.
- [ ] Run focused tests and typecheck.
- [ ] Commit with `feat:add-initial-database-migration`.

### Task 3: Idempotent database initializer and commands

**Files:**
- Create: `probe-service/src/database/init-database.ts`
- Modify: `probe-service/package.json`
- Modify: `package.json`
- Test: `probe-service/test/database/init-database.spec.ts`

**Interfaces:**
- Produces: `validateDatabaseName(name: string): string`
- Produces: `initializeDatabase(): Promise<void>`
- Produces: root commands `db:init`, `db:migrate`, `db:show`, `db:revert`.

- [ ] Write failing tests for valid names, invalid identifiers, and existing/missing database branches.
- [ ] Run the focused test and confirm failure for the missing initializer.
- [ ] Implement maintenance connection, idempotent database creation, migration execution, and CLI exit handling.
- [ ] Add workspace and root scripts using existing `ts-node` and TypeORM CLI.
- [ ] Run focused tests and typecheck.
- [ ] Commit with `feat:add-database-initialization-command`.

### Task 4: Environment files and operator documentation

**Files:**
- Modify locally (ignored): `.env`, `.env.local`, `.env.test`, `.env.prod`
- Modify: `.env.example`
- Modify: `probe-service/README.md`

**Interfaces:**
- Consumes: root database commands from Task 3.
- Produces: complete environment-key templates and setup instructions.

- [ ] Update all local environment files with the full key set and the user-supplied local PostgreSQL credentials, without staging them.
- [ ] Update `.env.example` with safe placeholders and every supported key.
- [ ] Document `db:init`, migration commands, environment selection, and startup order.
- [ ] Verify ignored credentials do not appear in `git diff` or staged files.
- [ ] Commit tracked templates and documentation with `docs:add-database-setup-guide`.

### Task 5: End-to-end verification

**Files:**
- Verify only.

**Interfaces:**
- Consumes: all previous tasks.

- [ ] Run backend unit tests.
- [ ] Run backend typecheck.
- [ ] Run backend E2E tests.
- [ ] Run backend production build.
- [ ] Run `db:init` against the configured local PostgreSQL instance.
- [ ] Run `db:show` and verify the initial migration is applied.
- [ ] Start the service and verify `/api/v1/admin/dashboard` is registered rather than returning 404.
- [ ] Inspect `git diff --check` and confirm no secrets are tracked.
