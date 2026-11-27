import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { ScenarioVersionModel } from './scenario-version.model';

@Entity('probe_scenario')
export class ScenarioModel {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'platform_id', type: 'uuid' }) platformId!: string;
  @Column({ length: 150 }) name!: string;
  @Column({ default: true }) enabled!: boolean;
  @Column({ name: 'current_version', default: 1 }) currentVersion!: number;
  @Column({ length: 20, default: 'MANUAL' }) source!: 'MANUAL' | 'GIT';
  @Column({ name: 'source_key', type: 'varchar', length: 300, nullable: true }) sourceKey!: string | null;
  @Column({ name: 'source_hash', type: 'varchar', length: 64, nullable: true }) sourceHash!: string | null;
  @Column({ type: 'text', nullable: true }) description!: string | null;
  @Column({ name: 'required_variables', type: 'jsonb', default: () => "'[]'::jsonb" }) requiredVariables!: string[];
  @OneToMany(() => ScenarioVersionModel, (version) => version.scenario) versions!: ScenarioVersionModel[];
}
