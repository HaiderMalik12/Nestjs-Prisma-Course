import { Module } from '@nestjs/common';
import { EmailService } from './email/email.service';
import { NotificationsGateway } from './notification/notifications.gateway';

@Module({
  providers: [EmailService, NotificationsGateway],
  exports: [EmailService, NotificationsGateway],
})
export class CommonModule {}
