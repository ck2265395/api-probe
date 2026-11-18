import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { EditorTestController } from './editor-test.controller';
import { EditorTestService } from './editor-test.service';
import { HttpStepExecutor } from './http-step-executor';

@Module({
  imports: [AuthModule],
  controllers: [EditorTestController],
  providers: [
    EditorTestService,
    { provide: HttpStepExecutor, useFactory: () => new HttpStepExecutor() },
  ],
})
export class EditorTestModule {}
