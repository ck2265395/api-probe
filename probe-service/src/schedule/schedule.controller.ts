import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ScheduleModel } from './schedule.model';
import { SessionGuard } from '../auth/session.guard';
import { success } from '../common/response';
import { ScheduleService } from './schedule.service';

@Controller('api/v1/admin/schedules')
@UseGuards(SessionGuard)
export class ScheduleController {
  constructor(private readonly service: ScheduleService) {}
  @Get() async list() { return success(await this.service.list()); }
  @Post() async create(@Body() input: Partial<ScheduleModel>) { return success(await this.service.create(input)); }
  @Put(':id') async update(@Param('id') id: string, @Body() input: Partial<ScheduleModel>) { return success(await this.service.update(id, input)); }
  @Delete(':id') async remove(@Param('id') id: string) { await this.service.remove(id); return success(null); }
  @Post(':id/run') async run(@Param('id') id: string) { return success(await this.service.trigger(id, 'MANUAL')); }
  @Post(':id/reset-health') async resetHealth(@Param('id') id: string) { return success(await this.service.resetHealth(id)); }
  @Post(':id/pause') async pause(@Param('id') id: string) { await this.service.pause(id); return success(null); }
  @Post(':id/cancel') async cancel(@Param('id') id: string) { await this.service.safeCancel(id); return success(null); }
  @Post(':id/resume') async resume(@Param('id') id: string) { await this.service.resume(id); return success(null); }
}
