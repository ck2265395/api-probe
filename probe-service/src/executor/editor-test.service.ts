import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiException } from '../common/api-exception';
import { CryptoService } from '../common/crypto.service';
import { EnvironmentModel, EnvironmentType } from '../platform/environment.model';
import { ScenarioStepDefinition } from '../scenario/scenario.types';
import { HttpStepExecutor } from './http-step-executor';

export interface SendEditorStepInput {
  environmentId?: string;
  environmentType: EnvironmentType | 'DEVELOPMENT' | 'TESTING' | 'PRODUCTION';
  baseUrl: string;
  context: Record<string, unknown>;
  step: ScenarioStepDefinition;
}

@Injectable()
export class EditorTestService {
  constructor(
    private readonly executor: HttpStepExecutor,
    @InjectRepository(EnvironmentModel) private readonly environments: Repository<EnvironmentModel>,
    private readonly crypto: CryptoService,
  ) {}

  async send(input: SendEditorStepInput) {
    const environment = input.environmentId ? await this.environments.findOneBy({ id: input.environmentId }) : null;
    if (input.environmentId && !environment) throw new ApiException(4004, '环境不存在');
    const environmentType = environment?.type || input.environmentType;
    if (environmentType === 'PRODUCTION' && input.step.method !== 'GET' && input.step.method !== 'HEAD') {
      throw new ApiException(4001, '正式环境禁止单步发送写请求');
    }
    const secrets = environment ? Object.fromEntries(
      Object.entries(environment.encryptedSecrets).map(([key, value]) => [key, this.crypto.decrypt(value)]),
    ) : {};
    const result = await this.executor.execute(input.step, {
      ...input.context,
      ...(environment?.variables || {}),
      ...secrets,
      baseUrl: input.baseUrl || environment?.baseUrl,
    });
    return result;
  }
}
