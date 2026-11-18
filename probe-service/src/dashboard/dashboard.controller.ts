import { Controller, Get, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard';
import { success } from '../common/response';
import { DashboardService } from './dashboard.service';

@Controller('api/v1/admin/dashboard')
@UseGuards(SessionGuard)
export class DashboardController {
  constructor(private readonly service: DashboardService) {}
  @Get() async summary() { return success(await this.service.summary()); }
}
