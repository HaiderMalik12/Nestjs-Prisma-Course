import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';

@Injectable()
export class EmailProducerService {
  constructor(
    @InjectQueue('emailQueue')
    private readonly emailQueue: Queue,
  ) {}

  async sendWelcomeEmail(userEmail: string): Promise<void> {
    await this.emailQueue.add(
      'welcomeEmail',
      {
        email: userEmail,
      },
      { delay: 10000 },
    ); // Delay of 5 seconds
    console.log(`Welcome email job added for ${userEmail}`);
  }
}
