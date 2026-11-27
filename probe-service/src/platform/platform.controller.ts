import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard';
import { success } from '../common/response';
import { CreateEnvironmentReq, CreatePlatformReq, UpdateEnvironmentReq } from './platform.dto';
import { PlatformService } from './platform.service';

@Controller('api/v1/admin/platforms')
@UseGuards(SessionGuard)
export class PlatformController {
  constructor(private readonly service: PlatformService) {}
  @Get() async list() { return success(await this.service.listPlatforms()); }
  @Post() async create(@Body() input: CreatePlatformReq) { return success(await this.service.createPlatform(input)); }
  @Delete(':platformId') async deletePlatform(@Param('platformId') id: string) { await this.service.deletePlatform(id); return success(null); }
  @Post(':platformId/environments')
  async createEnvironment(@Param('platformId') id: string, @Body() input: CreateEnvironmentReq) {
    return success(await this.service.createEnvironment(id, input));
  }
  @Get(':platformId/environments/:environmentId')
  async getEnvironment(@Param('platformId') platformId: string, @Param('environmentId') environmentId: string) {
    return success(await this.service.getEnvironment(platformId, environmentId));
  }
  @Put(':platformId/environments/:environmentId')
  async updateEnvironment(
    @Param('platformId') platformId: string,
    @Param('environmentId') environmentId: string,
    @Body() input: UpdateEnvironmentReq,
  ) {
    return success(await this.service.updateEnvironment(platformId, environmentId, input));
  }
  @Delete(':platformId/environments/:environmentId')
  async deleteEnvironment(@Param('platformId') platformId: string, @Param('environmentId') environmentId: string) { await this.service.deleteEnvironment(platformId, environmentId); return success(null); }
}
