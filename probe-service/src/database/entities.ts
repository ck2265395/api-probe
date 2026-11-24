import { NotificationModel } from '../notification/notification.model';
import { ScheduleHealthModel } from '../notification/schedule-health.model';
import { WebhookChannelModel } from '../notification/webhook-channel.model';
import { EnvironmentModel } from '../platform/environment.model';
import { PlatformModel } from '../platform/platform.model';
import { RunContextModel } from '../run/run-context.model';
import { RunModel } from '../run/run.model';
import { StepRunModel } from '../run/step-run.model';
import { ScenarioModel } from '../scenario/scenario.model';
import { ScenarioVersionModel } from '../scenario/scenario-version.model';
import { ScheduleModel } from '../schedule/schedule.model';

export const probeEntities = [
  PlatformModel,
  EnvironmentModel,
  WebhookChannelModel,
  NotificationModel,
  ScheduleHealthModel,
  ScenarioModel,
  ScenarioVersionModel,
  RunModel,
  StepRunModel,
  RunContextModel,
  ScheduleModel,
];
