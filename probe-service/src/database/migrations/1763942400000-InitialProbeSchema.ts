import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialProbeSchema1763942400000 implements MigrationInterface {
  name = 'InitialProbeSchema1763942400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS pgcrypto');
    await queryRunner.query("CREATE TYPE probe_environment_type AS ENUM ('DEVELOPMENT', 'TESTING', 'PRODUCTION')");
    await queryRunner.query(`
      CREATE TABLE probe_platform (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(100) NOT NULL,
        code varchar(100) NOT NULL UNIQUE,
        description text,
        enabled boolean NOT NULL DEFAULT true
      )
    `);
    await queryRunner.query(`
      CREATE TABLE probe_environment (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        platform_id uuid NOT NULL REFERENCES probe_platform(id) ON DELETE CASCADE,
        name varchar(100) NOT NULL,
        type probe_environment_type NOT NULL,
        base_url varchar(2048) NOT NULL,
        variables jsonb NOT NULL DEFAULT '{}'::jsonb,
        encrypted_secrets jsonb NOT NULL DEFAULT '{}'::jsonb,
        tls_verify boolean NOT NULL DEFAULT true,
        timeout_ms integer NOT NULL DEFAULT 10000,
        enabled boolean NOT NULL DEFAULT true
      )
    `);
    await queryRunner.query(`
      CREATE TABLE probe_webhook_channel (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(100) NOT NULL,
        url varchar(2048) NOT NULL,
        method varchar(10) NOT NULL DEFAULT 'POST',
        headers jsonb NOT NULL DEFAULT '{}'::jsonb,
        encrypted_secret text,
        enabled boolean NOT NULL DEFAULT true
      )
    `);
    await queryRunner.query(`
      CREATE TABLE probe_scenario (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        platform_id uuid NOT NULL REFERENCES probe_platform(id) ON DELETE CASCADE,
        name varchar(150) NOT NULL,
        enabled boolean NOT NULL DEFAULT true,
        current_version integer NOT NULL DEFAULT 1
      )
    `);
    await queryRunner.query(`
      CREATE TABLE probe_scenario_version (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        scenario_id uuid NOT NULL REFERENCES probe_scenario(id) ON DELETE CASCADE,
        version integer NOT NULL,
        definition jsonb NOT NULL,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (scenario_id, version)
      )
    `);
    await queryRunner.query(`
      CREATE TABLE probe_run (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        schedule_id uuid,
        scenario_version_id uuid NOT NULL REFERENCES probe_scenario_version(id),
        status varchar(30) NOT NULL DEFAULT 'PENDING',
        trigger_type varchar(20) NOT NULL,
        started_at timestamptz,
        finished_at timestamptz,
        lock_token varchar(100)
      )
    `);
    await queryRunner.query(`
      CREATE TABLE probe_step_run (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        run_id uuid NOT NULL REFERENCES probe_run(id) ON DELETE CASCADE,
        step_id varchar(100) NOT NULL,
        status varchar(30) NOT NULL,
        result jsonb NOT NULL,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await queryRunner.query(`
      CREATE TABLE probe_run_context (
        run_id uuid PRIMARY KEY REFERENCES probe_run(id) ON DELETE CASCADE,
        encrypted_context text NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await queryRunner.query(`
      CREATE TABLE probe_schedule (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        scenario_version_id uuid NOT NULL REFERENCES probe_scenario_version(id),
        environment_id uuid NOT NULL REFERENCES probe_environment(id),
        cron_expression varchar(100),
        interval_ms integer NOT NULL DEFAULT 600000,
        next_run_at timestamptz NOT NULL,
        timezone varchar(50) NOT NULL DEFAULT 'Asia/Shanghai',
        enabled boolean NOT NULL DEFAULT true,
        failure_threshold integer NOT NULL DEFAULT 3,
        webhook_channel_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
        cancel_requested boolean NOT NULL DEFAULT false
      )
    `);
    await queryRunner.query('ALTER TABLE probe_run ADD CONSTRAINT probe_run_schedule_fk FOREIGN KEY (schedule_id) REFERENCES probe_schedule(id)');
    await queryRunner.query(`
      CREATE TABLE probe_schedule_health (
        schedule_id uuid PRIMARY KEY REFERENCES probe_schedule(id) ON DELETE CASCADE,
        consecutive_failures integer NOT NULL DEFAULT 0,
        alerted boolean NOT NULL DEFAULT false,
        cleanup_alerted boolean NOT NULL DEFAULT false,
        last_run_id uuid REFERENCES probe_run(id),
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await queryRunner.query(`
      CREATE TABLE probe_notification (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        notification_id uuid,
        channel_id uuid REFERENCES probe_webhook_channel(id),
        schedule_id uuid NOT NULL REFERENCES probe_schedule(id) ON DELETE CASCADE,
        run_id uuid NOT NULL REFERENCES probe_run(id) ON DELETE CASCADE,
        event_type varchar(30) NOT NULL,
        payload jsonb NOT NULL DEFAULT '{}'::jsonb,
        status varchar(20) NOT NULL DEFAULT 'PENDING',
        attempts integer NOT NULL DEFAULT 0,
        response_status integer,
        response_body text,
        next_attempt_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (notification_id, channel_id)
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS probe_notification');
    await queryRunner.query('DROP TABLE IF EXISTS probe_schedule_health');
    await queryRunner.query('ALTER TABLE probe_run DROP CONSTRAINT IF EXISTS probe_run_schedule_fk');
    await queryRunner.query('DROP TABLE IF EXISTS probe_schedule');
    await queryRunner.query('DROP TABLE IF EXISTS probe_run_context');
    await queryRunner.query('DROP TABLE IF EXISTS probe_step_run');
    await queryRunner.query('DROP TABLE IF EXISTS probe_run');
    await queryRunner.query('DROP TABLE IF EXISTS probe_scenario_version');
    await queryRunner.query('DROP TABLE IF EXISTS probe_scenario');
    await queryRunner.query('DROP TABLE IF EXISTS probe_webhook_channel');
    await queryRunner.query('DROP TABLE IF EXISTS probe_environment');
    await queryRunner.query('DROP TABLE IF EXISTS probe_platform');
    await queryRunner.query('DROP TYPE IF EXISTS probe_environment_type');
  }
}
