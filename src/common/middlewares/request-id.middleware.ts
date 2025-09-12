import { NestMiddleware } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';

export class RequestMiddleware implements NestMiddleware {
  use(req: any, res: any, next: (error?: any) => void) {
    (req as any).requestId = uuidv4(); //aydyai-usyd97329-8wegjhgsadjghhdja
    next();
  }
}
