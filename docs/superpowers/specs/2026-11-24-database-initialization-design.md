# Database Initialization Design

## Intent

Make a fresh API Probe checkout runnable against local PostgreSQL and Redis without manually copying schema SQL. Keep database upgrades explicit and repeatable for local, test, and production environments.

## Goals

- Give every `.env*` file the same complete set of configuration keys.
- Support `PG_*` and `REDIS_*` component variables while keeping `DATABASE_URL` and `REDIS_URL` compatibility.
- Create the `api-probe` database when it does not exist and run tracked TypeORM migrations.
- Expose short root commands for initialization, migration status, migration execution, and rollback.
- Keep ordinary application startup free of automatic DDL changes.

## Non-goals

- Provision or install PostgreSQL or Redis.
- Commit real passwords or master keys.
- Automatically migrate production during service startup.

## Constraints

- Use existing Node.js, TypeORM 0.3, and `pg` dependencies; add no package.
- Local PostgreSQL defaults are `127.0.0.1:5432`, database `api-probe`, username `postgres`.
- Local Redis defaults are `127.0.0.1:6379`.
- Real `.env*` files remain ignored; `.env.example` contains safe placeholders only.
- Existing process environment values remain higher priority than file values.

## Approaches

### Selected: explicit TypeORM migrations and `db:init`

Use a shared database configuration builder, a TypeORM `DataSource`, and a first migration representing the existing schema. `db:init` connects to PostgreSQL's maintenance database, creates the target database if missing, and then runs pending migrations. This is predictable in production and gives future schema changes an upgrade history.

### Rejected: run migrations on every application startup

This is convenient locally but allows routine production restarts to modify schema and makes migration failures affect service availability.

## Design

- `src/config/database-config.ts` derives PostgreSQL connection options from `DATABASE_URL` or `PG_HOST`, `PG_PORT`, `PG_DATABASE`, `PG_USERNAME`, and `PG_PASSWORD`.
- `src/database/data-source.ts` loads repository environment files and exports the CLI data source with migrations under `src/database/migrations`.
- `src/database/init-database.ts` safely validates the database identifier, connects to the `postgres` maintenance database, creates the target database when absent, and calls `runMigrations()`.
- `AppModule` consumes the same database option builder so runtime and migration commands cannot drift.
- The initial migration owns all schema DDL currently represented by `probe-service/sql/postgre.sql`; the legacy SQL remains as a reference unless a later cleanup explicitly removes it.
- Root scripts delegate to workspace scripts: `db:init`, `db:migrate`, `db:show`, and `db:revert`.

## Error Handling

- Missing PostgreSQL configuration produces a direct actionable error from database commands.
- Invalid database names are rejected before interpolation into `CREATE DATABASE`.
- PostgreSQL connection and migration errors are surfaced and cause a non-zero exit.

## Verification

- Unit tests cover URL precedence, component-variable fallback, database-name validation, and environment selection.
- TypeScript typecheck, backend unit tests, backend E2E tests, and production build must pass.
- Where a local PostgreSQL server is reachable, `db:init` and `db:show` provide the integration verification.
