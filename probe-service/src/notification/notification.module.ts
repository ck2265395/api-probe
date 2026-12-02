import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import axios from 'axios';
import { AuthModule } from '../auth/auth.module';
import { CryptoService } from '../common/crypto.service';
import { HealthStateService } from './health-state.service';
import { NotificationModel } from './notification.model';
import { ScheduleHealthModel } from './schedule-health.model';
import { WebhookDeliveryService } from './webhook-delivery.service';
import { WebhookSignatureService } from './webhook-signature.service';
import { NotificationDispatchService } from './notification-dispatch.service';
import { ScheduleModel } from '../schedule/schedule.model';
import { ScenarioModel } from '../scenario/scenario.model';
import { ScenarioVersionModel } from '../scenario/scenario-version.model';
import { WebhookChannelController } from './webhook-channel.controller';
import { WebhookChannelModel } from './webhook-channel.model';
import { WebhookChannelService } from './webhook-channel.service';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([WebhookChannelModel, NotificationModel, ScheduleHealthModel, ScheduleModel, ScenarioModel, ScenarioVersionModel])],
  controllers: [WebhookChannelController],
  providers: [
    WebhookChannelService,
    HealthStateService,
    WebhookDeliveryService,
    WebhookSignatureService,
    NotificationDispatchService,
    CryptoService,
    { provide: 'WEBHOOK_HTTP_CLIENT', useValue: axios },
  ],
  exports: [WebhookChannelService, HealthStateService, WebhookDeliveryService],
})
export class NotificationModule {}
