export abstract class RunQueueService {
  abstract add(runId: string, scheduleId?: string): Promise<void>;
  abstract removeBySchedule(scheduleId: string): Promise<void>;
}
