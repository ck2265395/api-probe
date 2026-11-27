# Git Scenario Templates Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Load versioned, declarative Git scenario templates into API Probe and ship a PEQ public-API E2E scenario whose environment only needs base URL, account credentials and product UUID.

**Architecture:** A focused template compiler parses YAML into the existing `ScenarioDefinition`; a transactional synchronizer resolves `platform.code` and persists Git source metadata and immutable versions. A CLI command performs explicit synchronization. The first template exercises only existing public `moondrop-service` endpoints and always deletes created PEQ data.

**Tech Stack:** NestJS 11, TypeScript 5.9, TypeORM 0.3, PostgreSQL, Jest, YAML.

**Spec:** `docs/superpowers/specs/2026-11-26-git-scenario-templates-design.md`

## Global Constraints

- Modify only `api-probe`; never modify `moondrop-service`.
- Do not execute JavaScript from templates.
- Git scenarios are read-only in the UI/runtime model and are updated only by explicit sync.
- Production validation requires every create lifecycle step to have retryable cleanup using its extracted resource ID.
- Environment-specific values remain in API Probe environments, not Git.

## Review Focus

- Invalid or unsafe YAML/JSONPath fails before any database write.
- Reformatting YAML without semantic changes does not create a new version.
- Concurrent or repeated sync cannot create duplicate Git scenarios or versions.
- A missing platform code reports the source file and leaves existing records unchanged.
- PEQ cleanup still runs when any verification step fails.

---

### Task 1: Template parser and compiler

**Files:**
- Create: `probe-service/src/scenario/template/scenario-template.types.ts`
- Create: `probe-service/src/scenario/template/scenario-template.compiler.ts`
- Test: `probe-service/test/scenario/scenario-template.compiler.spec.ts`
- Modify: `probe-service/package.json`

**Interfaces:**
- Produces: `compileScenarioTemplate(source: unknown, sourceKey: string): CompiledScenarioTemplate`.

- [ ] Write failing tests for stable step IDs, required variables, extraction/assertion mapping, cleanup metadata, unsafe JSONPath, and deterministic hash.
- [ ] Add the YAML parser dependency and implement the minimal compiler.
- [ ] Run the compiler tests and typecheck.

### Task 2: Git source persistence and transactional sync

**Files:**
- Modify: `probe-service/src/scenario/scenario.model.ts`
- Modify: `probe-service/src/scenario/scenario.module.ts`
- Create: `probe-service/src/scenario/template/scenario-template-sync.service.ts`
- Create: `probe-service/src/database/migrations/1795651200000-AddScenarioSourceMetadata.ts`
- Modify: `probe-service/src/database/data-source.ts`
- Test: `probe-service/test/scenario/scenario-template-sync.service.spec.ts`

**Interfaces:**
- Consumes: `compileScenarioTemplate` from Task 1.
- Produces: `syncFile(path: string): Promise<SyncScenarioResult>` and `syncDirectory(path: string): Promise<SyncSummary>`.

- [ ] Write failing service tests for create, unchanged, new version, missing platform, rollback and duplicate source key.
- [ ] Add nullable source metadata, description and required variables plus a partial unique Git source-key index.
- [ ] Implement transactional platform resolution, canonical hash comparison and version persistence.
- [ ] Run sync tests, migration tests and typecheck.

### Task 3: Explicit sync command

**Files:**
- Create: `probe-service/src/scenario/template/sync-scenarios.ts`
- Modify: `probe-service/package.json`
- Modify: `package.json`
- Test: `probe-service/test/scenario/sync-scenarios.spec.ts`

**Interfaces:**
- Consumes: `ScenarioTemplateSyncService.syncDirectory`.
- Produces: workspace command `npm run scenarios:sync`.

- [ ] Write failing CLI tests for default directory, custom directory, summary output and non-zero validation failure.
- [ ] Implement a Nest application-context CLI with no HTTP listener.
- [ ] Add workspace scripts and run CLI tests/typecheck.

### Task 4: PEQ public API scenario

**Files:**
- Create: `scenarios/moondrop-service/peq-config-e2e.yaml`
- Create: `scenarios/schema/scenario.schema.json`
- Test: `probe-service/test/scenario/peq-template.spec.ts`
- Modify: `README.md`

**Interfaces:**
- Requires environment variables: `email`, `password`, `peqProductUuid`.
- Extracts: login `token`, create response `peqConfigUuid`.

- [ ] Write a failing fixture test that compiles the checked-in PEQ template and proves every request path is a public API path (never `/admin/`).
- [ ] Add login, PRIVATE create, detail, like/cancel, favorite/cancel and always-cleanup delete steps with business `code: 0` and actual HTTP 201 login assertions.
- [ ] Add schema/documentation showing how to configure base URL and the three environment variables.
- [ ] Run fixture/compiler tests and typecheck.

### Task 5: Final verification

**Files:** No production files.

- [ ] Run all probe-service tests.
- [ ] Run workspace typecheck and build.
- [ ] Run `git diff --check` and verify `moondrop-service` has no changes from this implementation.
