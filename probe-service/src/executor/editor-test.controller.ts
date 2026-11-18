import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard';
import { success } from '../common/response';
import { EditorTestService, SendEditorStepInput } from './editor-test.service';

@Controller('api/v1/admin/editor')
@UseGuards(SessionGuard)
export class EditorTestController {
  constructor(private readonly service: EditorTestService) {}

  @Post('send')
  async send(@Body() input: SendEditorStepInput) {
    return success(await this.service.send(input));
  }
}
