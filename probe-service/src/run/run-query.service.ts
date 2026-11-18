import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { RunModel, RunStatus } from './run.model';

@Injectable()
export class RunQueryService {
  constructor(@InjectRepository(RunModel) private readonly runs: Repository<RunModel>) {}

  async list(page = 1, pageSize = 20, status?: RunStatus, scheduleId?: string) {
    const where: FindOptionsWhere<RunModel> = {};
    if (status) where.status = status;
    if (scheduleId) where.scheduleId = scheduleId;
    const [list, total] = await this.runs.findAndCount({
      where,
      relations: { steps: true },
      order: { startedAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: Math.min(pageSize, 100),
    });
    return { total, list };
  }

  detail(id: string) {
    return this.runs.findOneOrFail({ where: { id }, relations: { steps: true }, order: { steps: { createdAt: 'ASC' } } });
  }
}
