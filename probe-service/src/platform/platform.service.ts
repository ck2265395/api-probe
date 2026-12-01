import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiException } from '../common/api-exception';
import { CryptoService } from '../common/crypto.service';
import { CreateEnvironmentReq, CreatePlatformReq, UpdateEnvironmentReq } from './platform.dto';
import { EnvironmentModel } from './environment.model';
import { PlatformModel } from './platform.model';
import { ScheduleModel } from '../schedule/schedule.model';

@Injectable()
export class PlatformService {
  constructor(
    @InjectRepository(PlatformModel) private readonly platforms: Repository<PlatformModel>,
    @InjectRepository(EnvironmentModel) private readonly environments: Repository<EnvironmentModel>,
    @InjectRepository(ScheduleModel) private readonly schedules: Repository<ScheduleModel>,
    private readonly crypto: CryptoService,
  ) {}

  createPlatform(input: CreatePlatformReq): Promise<PlatformModel> {
    return this.platforms.save(this.platforms.create(input));
  }

  async listPlatforms() {
    const platforms = await this.platforms.find({ relations: { environments: true }, order: { name: 'ASC' } });
    return platforms.map((platform) => ({
      id: platform.id,
      name: platform.name,
      code: platform.code,
      description: platform.description,
      enabled: platform.enabled,
      environments: (platform.environments || []).map((environment) => this.environmentView(environment)),
    }));
  }

  async createEnvironment(platformId: string, input: CreateEnvironmentReq) {
    const encryptedSecrets = Object.fromEntries(
      Object.entries(input.secrets).map(([key, value]) => [key, this.crypto.encrypt(value)]),
    );
    const saved = await this.environments.save(this.environments.create({
      platformId,
      name: input.name,
      type: input.type,
      baseUrl: input.baseUrl.replace(/\/$/, ''),
      variables: input.variables,
      encryptedSecrets,
      tlsVerify: input.tlsVerify ?? true,
      timeoutMs: input.timeoutMs ?? 10000,
      enabled: input.enabled ?? true,
    }));
    return this.environmentView(saved);
  }

  async getEnvironment(platformId: string, environmentId: string) {
    const environment = await this.environments.findOneBy({ id: environmentId, platformId });
    if (!environment) throw new ApiException(4004, '环境不存在');
    return {
      ...this.environmentView(environment),
      secrets: Object.fromEntries(
        Object.entries(environment.encryptedSecrets || {}).map(([key, value]) => [
          key,
          this.decryptSecret(value),
        ]),
      ),
    };
  }

  async updateEnvironment(platformId: string, environmentId: string, input: UpdateEnvironmentReq) {
    const environment = await this.environments.findOneBy({ id: environmentId, platformId });
    if (!environment) throw new ApiException(4004, '环境不存在');
    if (input.name !== undefined) environment.name = input.name;
    if (input.type !== undefined) environment.type = input.type;
    if (input.baseUrl !== undefined) environment.baseUrl = input.baseUrl.replace(/\/$/, '');
    if (input.variables !== undefined) environment.variables = input.variables;
    if (input.tlsVerify !== undefined) environment.tlsVerify = input.tlsVerify;
    if (input.timeoutMs !== undefined) environment.timeoutMs = input.timeoutMs;
    if (input.enabled !== undefined) environment.enabled = input.enabled;
    if (input.secrets !== undefined) {
      environment.encryptedSecrets = Object.fromEntries(
        Object.entries(input.secrets).map(([key, value]) => [key, this.crypto.encrypt(value)]),
      );
    }
    return this.environmentView(await this.environments.save(environment));
  }

  async deleteEnvironment(platformId: string, environmentId: string): Promise<void> {
    const environment = await this.environments.findOneBy({ id: environmentId, platformId });
    if (!environment) throw new ApiException(4004, '环境不存在');
    if (await this.schedules.countBy({ environmentId })) throw new ApiException(4009, '环境已被调度任务引用，请先删除或修改调度任务');
    await this.environments.delete({ id: environmentId, platformId });
  }

  async deletePlatform(platformId: string): Promise<void> {
    const platform = await this.platforms.findOneBy({ id: platformId });
    if (!platform) throw new ApiException(4004, '平台不存在');
    if (await this.environments.countBy({ platformId })) throw new ApiException(4009, '平台下仍有环境，请先删除环境');
    await this.platforms.delete({ id: platformId });
  }

  private environmentView(environment: EnvironmentModel) {
    return {
      id: environment.id,
      platformId: environment.platformId,
      name: environment.name,
      type: environment.type,
      baseUrl: environment.baseUrl,
      variables: environment.variables,
      configuredSecrets: Object.keys(environment.encryptedSecrets || {}).sort(),
      tlsVerify: environment.tlsVerify,
      timeoutMs: environment.timeoutMs,
      enabled: environment.enabled,
    };
  }

  private decryptSecret(value: string): string {
    if (!value) return '';
    try {
      return this.crypto.decrypt(value);
    } catch {
      return '';
    }
  }
}
