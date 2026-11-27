import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { CryptoService } from '../common/crypto.service';
import { RedactionService } from '../common/redaction.service';
import { RunContextModel } from './run-context.model';
import { RunPersistenceService } from './run-persistence.service';
import { RunModel } from './run.model';
import { StepRunModel } from './step-run.model';
import { StaleRunService } from './stale-run.service';
import { RunController } from './run.controller';
import { RunQueryService } from './run-query.service';
import { NotificationModel } from '../notification/notification.model';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([RunModel, StepRunModel, RunContextModel, NotificationModel])],
  controllers: [RunController],
  providers: [RunPersistenceService, RunQueryService, StaleRunService, CryptoService, RedactionService],
  exports: [RunPersistenceService, StaleRunService],
})
export class RunModule {}
