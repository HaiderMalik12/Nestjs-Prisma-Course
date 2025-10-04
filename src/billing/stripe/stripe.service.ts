import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SubscriptionPlan, SubscriptionStatus } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import Stripe from 'stripe';

interface CreateCheckoutSessionInput {
  teamId: string;
  priceId: string;
  successURL: string;
  cancelURL: string;
  teamName: string;
}

@Injectable()
export class StripeService {
  private stripe: Stripe;
  private readonly logger = new Logger(StripeService.name);

  constructor(
    private config: ConfigService,
    private prisma: PrismaService,
  ) {
    this.stripe = new Stripe(this.config.get<string>('STRIPE_SECRET_KEY')!, {
      apiVersion: '2025-09-30.clover',
    } as Stripe.StripeConfig);
  }
  async ensureCustomerForTeam(teamId: string, teamName: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { teamId },
    });
    if (subscription?.stripeCustomerId) {
      return this.stripe.customers.retrieve(
        subscription.stripeCustomerId,
      ) as Promise<Stripe.Customer>;
    }

    const customer = await this.stripe.customers.create({
      name: teamName,
      metadata: { teamId },
    });

    if (subscription) {
      await this.prisma.subscription.update({
        where: { id: subscription.id },
        data: { stripeCustomerId: customer.id },
      });
    } else {
      await this.prisma.subscription.create({
        data: {
          teamId,
          stripeCustomerId: customer.id,
          plan: SubscriptionPlan.FREE,
          status: SubscriptionStatus.PENDING,
        },
      });
    }
    this.logger.log(`Created Stripe customer ${customer.id} for team ${teamId}`);
    return customer;
  }
  async createCheckoutSession({
    teamId,
    priceId,
    teamName,
    successURL,
    cancelURL,
  }: CreateCheckoutSessionInput) {
    try {
      // ensure that customer exist on stripe
      // ensure that team has an account on stripe
      //otherwise
      const customer = await this.ensureCustomerForTeam(teamId, teamName);
      const session = await this.stripe.checkout.sessions.create({
        mode: 'subscription',
        payment_method_types: ['card'],
        customer: customer?.id,
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: successURL,
        cancel_url: cancelURL,
        subscription_data: {
          metadata: {
            teamId,
          },
        },
      });
      this.logger.log(`Created Checkout Session ${session.id} for team ${teamName} ${teamId}`);
      return session;
    } catch (error) {
      console.error(`Error while creating checkout session`, error);
      throw new InternalServerErrorException(error);
    }
  }

  async handleCheckoutCompleted(session: Stripe.Checkout.Session) {
    const stripeSubscriptionId =
      typeof session.subscription === 'string' ? session.subscription : null;
    const stripeCustomerId = typeof session.customer === 'string' ? session.customer : null;

    if (!stripeSubscriptionId) {
      this.logger.log('No stripe subscription id in session');
      return;
    }

    const sub = await this.stripe.subscriptions.retrieve(stripeSubscriptionId);

    let teamId = sub.metadata.teamId ?? session.metadata?.teamId;
    if (!teamId) {
      if (!stripeCustomerId) {
        this.logger.error('No team id could be resolved for subscription');
        return;
      }
    }
    if (stripeCustomerId) {
      const existingSub = await this.prisma.subscription.findFirst({
        where: { stripeCustomerId: stripeCustomerId },
      });

      if (existingSub) {
        teamId = existingSub.teamId;
      } else {
        this.logger.error('Could not find the subscription row based on stripeCustomerId');
        return;
      }
    }

    // Upsert subscription in Prisma
    await this.prisma.subscription.upsert({
      where: { teamId },
      update: {
        stripeCustomerId: stripeCustomerId ?? '',
        stripeSubscriptionId,
        plan: (sub.items.data[0].price.nickname ?? 'PRO') as any,
        status: this.mapStripeStatus(sub.status),
        cancelAtPeriodEnd: sub.cancel_at_period_end,
      },
      create: {
        teamId,
        stripeCustomerId: stripeCustomerId ?? '',
        stripeSubscriptionId,
        plan: (sub.items.data[0].price.nickname ?? 'PRO') as any,
        status: this.mapStripeStatus(sub.status),
      },
    });
  }

  private mapStripeStatus(stripeStatus: string): SubscriptionStatus {
    switch (stripeStatus) {
      case 'active':
        return SubscriptionStatus.ACTIVE;
      case 'canceled':
        return SubscriptionStatus.CANCELLED;
      case 'incomplete':
        return SubscriptionStatus.INCOMPLETE;
      case 'incomplete_expired':
        return SubscriptionStatus.INCOMPLETE_EXPIRED;
      case 'past_due':
        return SubscriptionStatus.PAST_DUE;
      case 'trialing':
        return SubscriptionStatus.TRAILING;
      case 'unpaid':
        return SubscriptionStatus.UNPAID;

      default:
        throw new Error('unhandled stripe status');
    }
  }

  async handleSubscriptionUpdated(subscription: Stripe.Subscription) {
    const teamId = subscription.metadata?.teamId;
    if (!teamId) return null;
    await this.prisma.subscription.updateMany({
      where: { teamId },
      data: {
        status: this.mapStripeStatus(subscription.status),
        cancelAtPeriodEnd: subscription.cancel_at_period_end ?? false,
      },
    });
  }
}
