import { CommonModule } from '@common/common.module';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { EmailConsumerService } from './email-consumer/email-consumer.service';
import { EmailProducerService } from './email-producer/email-producer.service';

@Module({
  imports: [
    CommonModule,
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT) || 6379,
      },
    }),
    BullModule.registerQueue({
      name: 'emailQueue',
    }),
  ],
  exports: [BullModule, EmailConsumerService, EmailProducerService],
  providers: [EmailConsumerService, EmailProducerService],
})
export class BullmqModule {}
