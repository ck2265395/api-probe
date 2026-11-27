import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CryptoService } from '../common/crypto.service';
import { EnvironmentModel } from './environment.model';
import { PlatformController } from './platform.controller';
import { PlatformModel } from './platform.model';
import { PlatformService } from './platform.service';
import { ScheduleModel } from '../schedule/schedule.model';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([PlatformModel, EnvironmentModel, ScheduleModel])],
  controllers: [PlatformController],
  providers: [PlatformService, CryptoService],
  exports: [PlatformService],
})
export class PlatformModule {}
