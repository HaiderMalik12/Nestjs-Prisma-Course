import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ForbiddenException, ValidationPipe } from '@nestjs/common';
import { AllExceptionFilter } from '@common/filters/all-exceptions-filter';
import { appLogger } from '@common/logger/logger';
import { LoggingInterceptor } from '@common/interceptors/logging.interceptor';
import helmet from 'helmet';
import * as express from 'express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: appLogger,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
    }),
  );
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalFilters(new AllExceptionFilter());
  app.use(helmet({ contentSecurityPolicy: false }));

  // Ensure webhook route gets raw body
  app.use('/billing/webhook', express.raw({ type: 'application/json' }));
  app.use('/paypal/webhooks', express.raw({ type: 'application/json' }));

  app.use(express.json({ limit: '50kb' }));
  app.use(express.urlencoded({ extended: true, limit: '50kb' }));

  // set the cors
  const allowedOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true); // server-to-server or same origin
      if (allowedOrigins.length === 0 || allowedOrigins.includes(origin))
        return callback(null, true); // dev: allow to all
      return callback(new ForbiddenException(`Not allowed by CORS ${origin}`), false);
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Request-Id'],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
  });

  // Swagger setup

  const config = new DocumentBuilder()
    .setTitle('Project Management API ')
    .setDescription('API for creating project, tasks')
    .setVersion('1.0')
    .addBearerAuth() // add jwt bearer token with support
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('/api/docs', app, document);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
