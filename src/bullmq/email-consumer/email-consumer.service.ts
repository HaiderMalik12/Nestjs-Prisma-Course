import { EmailService } from '@common/email/email.service';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

@Processor('emailQueue')
export class EmailConsumerService extends WorkerHost {
  constructor(private emailService: EmailService) {
    super();
  }
  async process(job: Job<any>): Promise<void> {
    if (job.name === 'welcomeEmail') {
      console.log(`Sending email to ${job.data.email}`);
      this.emailService.sendEmail(
        job.data.email,
        'Welcome to Our Service',
        'Thank you for registering with us!',
      );
    }
  }
}
