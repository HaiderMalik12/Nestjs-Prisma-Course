import { Body, Controller, Param, Post, Req, Res } from '@nestjs/common';
import { PaypalService } from './paypal.service';
import { CreateOrderDTO } from './dto/create-order.dto';
import express from 'express';

@Controller('paypal')
export class PaypalController {
  constructor(private paypalService: PaypalService) {}

  @Post('create-order')
  createOrder(
    @Body()
    createOrderDTO: CreateOrderDTO,
  ) {
    return this.paypalService.createOrder(createOrderDTO.amount, createOrderDTO.currency);
  }

  @Post('capture/:orderId')
  captureOrder(
    @Param('orderId')
    orderId: string,
  ) {
    return this.paypalService.captureOrder(orderId);
  }

  @Post('webhooks')
  async handlePaypalWebhooks(@Req() req: express.Request, @Res() res: express.Response) {
    const rawBody = req.body;
    const signature = req.headers['paypal-transmission-sig'];
    const certUrl = req.headers['paypal-cert-url'];
    const authAlgo = req.headers['paypal-auth-algo'];
    const transmissionId = req.headers['paypal-transmission-id'];
    const transmissionTime = req.headers['paypal-transmission-time'];

    await this.paypalService.verifyAndHandleEvent({
      rawBody,
      headers: {
        signature,
        certUrl,
        authAlgo,
        transmissionId,
        transmissionTime,
      },
    });
  }
}
