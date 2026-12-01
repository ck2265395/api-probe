import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('probe_schedule')
export class ScheduleModel {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ length: 120, default: '' }) name!: string;
  @Column({ name: 'scenario_version_id', type: 'uuid' }) scenarioVersionId!: string;
  @Column({ name: 'environment_id', type: 'uuid' }) environmentId!: string;
  @Column({ name: 'cron_expression', type: 'varchar', length: 100, nullable: true }) cronExpression!: string | null;
  @Column({ name: 'interval_ms', default: 600000 }) intervalMs!: number;
  @Column({ name: 'next_run_at', type: 'timestamptz' }) nextRunAt!: Date;
  @Column({ length: 50, default: 'Asia/Shanghai' }) timezone!: string;
  @Column({ default: true }) enabled!: boolean;
  @Column({ name: 'failure_threshold', default: 3 }) failureThreshold!: number;
  @Column({ name: 'webhook_channel_ids', type: 'jsonb', default: () => "'[]'::jsonb" }) webhookChannelIds!: string[];
  @Column({ name: 'cancel_requested', default: false }) cancelRequested!: boolean;
}
