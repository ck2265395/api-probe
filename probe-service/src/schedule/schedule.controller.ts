import { Controller, Param, Post, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard';
import { success } from '../common/response';
import { ScheduleService } from './schedule.service';

@Controller('api/v1/admin/schedules')
@UseGuards(SessionGuard)
export class ScheduleController {
  constructor(private readonly service: ScheduleService) {}
  @Post(':id/run') async run(@Param('id') id: string) { return success(await this.service.trigger(id, 'MANUAL')); }
  @Post(':id/pause') async pause(@Param('id') id: string) { await this.service.pause(id); return success(null); }
  @Post(':id/cancel') async cancel(@Param('id') id: string) { await this.service.safeCancel(id); return success(null); }
}
