import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { WebhookEventType } from './notification.types';

@Entity('probe_notification')
@Unique(['notificationId', 'channelId'])
export class NotificationModel {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'notification_id', type: 'uuid', nullable: true }) notificationId!: string | null;
  @Column({ name: 'channel_id', type: 'uuid', nullable: true }) channelId!: string | null;
  @Column({ name: 'schedule_id', type: 'uuid' }) scheduleId!: string;
  @Column({ name: 'run_id', type: 'uuid' }) runId!: string;
  @Column({ name: 'event_type', length: 30 }) eventType!: WebhookEventType;
  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" }) payload!: Record<string, unknown>;
  @Column({ length: 20, default: 'PENDING' }) status!: string;
  @Column({ default: 0 }) attempts!: number;
  @Column({ name: 'response_status', type: 'integer', nullable: true }) responseStatus!: number | null;
  @Column({ name: 'response_body', type: 'text', nullable: true }) responseBody!: string | null;
  @Column({ name: 'next_attempt_at', type: 'timestamptz', nullable: true }) nextAttemptAt!: Date | null;
  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' }) createdAt!: Date;
}
