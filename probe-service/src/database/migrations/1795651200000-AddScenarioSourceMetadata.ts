import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddScenarioSourceMetadata1795651200000 implements MigrationInterface {
  name = 'AddScenarioSourceMetadata1795651200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("ALTER TABLE probe_scenario ADD COLUMN source varchar(20) NOT NULL DEFAULT 'MANUAL'");
    await queryRunner.query('ALTER TABLE probe_scenario ADD COLUMN source_key varchar(300)');
    await queryRunner.query('ALTER TABLE probe_scenario ADD COLUMN source_hash varchar(64)');
    await queryRunner.query('ALTER TABLE probe_scenario ADD COLUMN description text');
    await queryRunner.query("ALTER TABLE probe_scenario ADD COLUMN required_variables jsonb NOT NULL DEFAULT '[]'::jsonb");
    await queryRunner.query("CREATE UNIQUE INDEX probe_scenario_git_source_key_uq ON probe_scenario (source_key) WHERE source = 'GIT' AND source_key IS NOT NULL");
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX IF EXISTS probe_scenario_git_source_key_uq');
    await queryRunner.query('ALTER TABLE probe_scenario DROP COLUMN IF EXISTS required_variables');
    await queryRunner.query('ALTER TABLE probe_scenario DROP COLUMN IF EXISTS description');
    await queryRunner.query('ALTER TABLE probe_scenario DROP COLUMN IF EXISTS source_hash');
    await queryRunner.query('ALTER TABLE probe_scenario DROP COLUMN IF EXISTS source_key');
    await queryRunner.query('ALTER TABLE probe_scenario DROP COLUMN IF EXISTS source');
  }
}
