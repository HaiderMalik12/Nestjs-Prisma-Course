import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { AdminModule } from './admin/admin.module';
import { TeamsModule } from './teams/teams.module';
import { CommonModule } from './common/common.module';
import { ProjectModule } from './project/project.module';
import { TaskModule } from './task/task.module';
import { RequestMiddleware } from '@common/middlewares/request-id.middleware';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
// import { MailerModule } from '@nestjs-modules/mailer';
// import { createTestAccount } from 'nodemailer';
import { HealthModule } from './health/health.module';
import { BullmqModule } from './bullmq/bullmq.module';
import { BillingModule } from './billing/billing.module';
import { PaypalModule } from './paypal/paypal.module';

@Module({
  imports: [
    // MailerModule.forRootAsync({
    //   inject: [ConfigService],
    //   useFactory: async (configService: ConfigService) => {
    //     if (configService.get<string>('NODE_ENV') === 'development') {
    //       const testAccount = await createTestAccount();
    //       return {
    //         transport: {
    //           host: configService.get('MAIL_HOST'),
    //           port: configService.get('MAIL_PORT'),
    //           secure: false,
    //           auth: {
    //             user: testAccount.user,
    //             pass: testAccount.pass,
    //           },
    //         },
    //         defaults: {
    //           from: '"No Reply" <noreply@myapp.com>',
    //         },
    //       };
    //     }
    //     return {
    //       transport: {
    //         host: configService.get('MAIL_HOST'),
    //         port: configService.get('MAIL_PORT'),
    //         secure: false,
    //         auth: {
    //           user: configService.get('MAIL_USER'),
    //           pass: configService.get('MAIL_PASS'),
    //         },
    //       },
    //       defaults: {
    //         from: '"NO REPLY" <noreply@app.com>',
    //       },
    //     };
    //   },
    // }),
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000, // 1 minute
          limit: 50,
        },
      ],
    }),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [`.env.${process.env.NODE_ENV || 'development'}`, '.env'],
    }),
    PrismaModule,
    AuthModule,
    AdminModule,
    TeamsModule,
    CommonModule,
    ProjectModule,
    TaskModule,
    HealthModule,
    BullmqModule,
    BillingModule,
    PaypalModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestMiddleware).forRoutes('*'); // apply to all routes
  }
}
