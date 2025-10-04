import { Body, Controller, InternalServerErrorException, Post, Req, Res } from '@nestjs/common';
import { StripeService } from './stripe/stripe.service';
import { ConfigService } from '@nestjs/config';
import { CreateCheckoutDTO } from './dto/create-checkout-dto';
import type { Request, Response } from 'express';
import Stripe from 'stripe';

@Controller('billing')
export class BillingController {
  constructor(
    private stripeService: StripeService,
    private config: ConfigService,
  ) {}

  @Post('checkout')
  async createCheckout(
    @Body()
    createCheckoutDTO: CreateCheckoutDTO,
  ) {
    const { teamId, priceId, teamName } = createCheckoutDTO;

    const successURL = `${this.config.get('FRONTEND_APP_URL')}/billing/success?teamId=${teamId}`;
    const cancelURL = `${this.config.get('FRONTEND_APP_URL')}/billing/cancel?teamId=${teamId}`;

    const session = await this.stripeService.createCheckoutSession({
      teamId,
      teamName,
      priceId,
      successURL,
      cancelURL,
    });
    return { url: session.url, id: session.id };
  }

  @Post('webhook')
  async webhook(
    @Req()
    req: Request,
    @Res()
    res: Response,
  ) {
    const sig = req.headers['stripe-signature'] as string;
    const webhookSecret = this.config.get('STRIPE_WEBHOOK_SECRET');
    let event: Stripe.Event | null = null;
    try {
      event = this.stripeService['stripe'].webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err) {
      console.error('Webhook signature failed..', err.message);
    }

    try {
      switch (event?.type) {
        case 'checkout.session.completed':
          await this.stripeService.handleCheckoutCompleted(
            event.data.object as Stripe.Checkout.Session,
          );
          break;
        case 'customer.subscription.updated':
          await this.stripeService.handleSubscriptionUpdated(
            event.data.object as Stripe.Subscription,
          );
          break;

        case 'customer.subscription.deleted':
          await this.stripeService.handleSubscriptionUpdated(
            event.data.object as Stripe.Subscription,
          );
          break;
      }
    } catch (error) {
      console.error(`Error handling webhook event`, error);
      throw new InternalServerErrorException(error);
    }
  }
}
