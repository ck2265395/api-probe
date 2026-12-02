export type WebhookEventType = 'FAILURE' | 'RECOVERY' | 'CLEANUP_FAILURE' | 'CLEANUP_RECOVERY' | 'MANUAL_FAILURE' | 'MANUAL_CLEANUP_FAILURE';

export interface WebhookEventV1 {
  version: '1';
  id: string;
  event: WebhookEventType;
  scheduleId: string;
  runId: string;
  occurredAt: string;
}

export interface HealthRunResult {
  id: string;
  scheduleId: string | null;
  triggerType: string;
  status: string;
  failureThreshold: number;
}
