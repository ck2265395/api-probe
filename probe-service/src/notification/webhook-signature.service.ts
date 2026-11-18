import { Injectable } from '@nestjs/common';
import { createHmac } from 'crypto';

@Injectable()
export class WebhookSignatureService {
  sign(body: string, secret: string) {
    return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
  }
}
