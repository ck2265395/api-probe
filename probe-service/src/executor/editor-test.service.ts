import { Injectable } from '@nestjs/common';
import { ApiException } from '../common/api-exception';
import { EnvironmentType } from '../platform/environment.model';
import { ScenarioStepDefinition } from '../scenario/scenario.types';
import { HttpStepExecutor } from './http-step-executor';

export interface SendEditorStepInput {
  environmentType: EnvironmentType | 'DEVELOPMENT' | 'TESTING' | 'PRODUCTION';
  baseUrl: string;
  context: Record<string, unknown>;
  step: ScenarioStepDefinition;
}

@Injectable()
export class EditorTestService {
  constructor(private readonly executor: HttpStepExecutor) {}

  send(input: SendEditorStepInput) {
    if (input.environmentType === 'PRODUCTION' && input.step.method !== 'GET' && input.step.method !== 'HEAD') {
      throw new ApiException(4001, '正式环境禁止单步发送写请求');
    }
    return this.executor.execute(input.step, { ...input.context, baseUrl: input.baseUrl });
  }
}
