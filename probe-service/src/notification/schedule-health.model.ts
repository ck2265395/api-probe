import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('probe_schedule_health')
export class ScheduleHealthModel {
  @PrimaryColumn({ name: 'schedule_id', type: 'uuid' }) scheduleId!: string;
  @Column({ name: 'consecutive_failures', default: 0 }) consecutiveFailures!: number;
  @Column({ default: false }) alerted!: boolean;
  @Column({ name: 'cleanup_alerted', default: false }) cleanupAlerted!: boolean;
  @Column({ name: 'last_run_id', type: 'uuid', nullable: true }) lastRunId!: string | null;
  @Column({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}
