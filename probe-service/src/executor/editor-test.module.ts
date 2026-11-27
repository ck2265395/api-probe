import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { CryptoService } from '../common/crypto.service';
import { EnvironmentModel } from '../platform/environment.model';
import { EditorTestController } from './editor-test.controller';
import { EditorTestService } from './editor-test.service';
import { HttpStepExecutor } from './http-step-executor';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([EnvironmentModel])],
  controllers: [EditorTestController],
  providers: [
    EditorTestService,
    CryptoService,
    { provide: HttpStepExecutor, useFactory: () => new HttpStepExecutor() },
  ],
})
export class EditorTestModule {}
