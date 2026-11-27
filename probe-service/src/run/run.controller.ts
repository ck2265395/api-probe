import { Body, Controller, Delete, Get, Param, Query, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard';
import { success } from '../common/response';
import { RunStatus } from './run.model';
import { RunQueryService } from './run-query.service';

@Controller('api/v1/admin/runs')
@UseGuards(SessionGuard)
export class RunController {
  constructor(private readonly service: RunQueryService) {}
  @Get() async list(@Query('page') page?: string, @Query('pageSize') pageSize?: string, @Query('status') status?: RunStatus, @Query('scheduleId') scheduleId?: string) {
    return success(await this.service.list(Number(page || 1), Number(pageSize || 20), status, scheduleId));
  }
  @Get(':id') async detail(@Param('id') id: string) { return success(await this.service.detail(id)); }
  @Delete(':id') async remove(@Param('id') id: string) { await this.service.remove(id); return success(null); }
  @Delete() async removeMany(@Body('ids') ids: string[]) { await this.service.removeMany(ids || []); return success(null); }
}
