import { appLogger } from '@common/logger/logger';
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    let message =
      exception instanceof HttpException ? exception.getResponse() : 'Internal Server Error';

    const requestId = (request as any).requestId || 'N/A';

    appLogger.error(
      `[ERR ${requestId}] ${request.method} ${request.url} | Status : ${status} | Message ${JSON.stringify(message)}`,
    );

    const errorResponse =
      typeof message === 'string' ? { message } : ({ message } as Record<string, any>);

    response.status(status).json({
      requestId,
      success: false,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      ...errorResponse,
    });
  }
}
