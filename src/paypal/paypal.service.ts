import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class PaypalService {
  constructor(private config: ConfigService) {}

  async getAccessToken() {
    const response = await axios.post(
      `${this.config.get('PAYPAL_API_BASE')}/v1/oauth2/token`,
      'grant_type=client_credentials',
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        auth: {
          username: this.config.get('PAYPAL_CLIENT_ID')!,
          password: this.config.get('PAYPAL_SECRET')!,
        },
      },
    );
    return response.data.access_token;
  }
  async createOrder(amount: number, currency = 'USD') {
    try {
      const token = await this.getAccessToken();

      const response = await axios.post(
        `${this.config.get('PAYPAL_API_BASE')}/v2/checkout/orders`,
        {
          intent: 'CAPTURE',
          purchase_units: [{ amount: { currency_code: currency, value: amount } }],
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      return response.data;
    } catch (error) {
      console.error(`Error while creating order`, error.message);
      throw new InternalServerErrorException(error);
    }
  }

  async captureOrder(orderId: string) {
    try {
      const token = await this.getAccessToken();

      const response = await axios.post(
        `${this.config.get('PAYPAL_API_BASE')}/v2/checkout/orders/${orderId}/capture`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      return response.data;
    } catch (error) {
      console.error(`Error while capture order`, error.message);
      throw new InternalServerErrorException(error);
    }
  }

  async verifyAndHandleEvent({ rawBody, headers }) {
    try {
      const token = await this.getAccessToken();

      const verifyResponse = await axios.post(
        `${this.config.get('PAYPAL_API_BASE')}/v1/notifications/verify-webhook-signature`,
        {
          auth_algo: headers.authAlgo,
          cert_url: headers.certUrl,
          transmission_id: headers.transmissionId,
          transmission_sig: headers.signature,
          transmission_time: headers.transmissionTime,
          webhook_id: this.config.get('PAYPAL_WEBHOOK_ID'),
          webhook_event: JSON.parse(rawBody.toString()),
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (verifyResponse.data.verification_status !== 'SUCCESS') {
        throw new BadRequestException('Invalid Webhook Signature');
      }

      //handle the event
      const event = JSON.parse(rawBody.toString());
      console.log('verified Paypal Event', event.event_type);

      switch (event.event_type) {
        case 'CHECKOUT.ORDER.APPROVED':
          console.log('Checkout order approved...');
          break;
        case 'PAYMENT.CAPTURE.COMPLETED':
          console.log('Checkout order completed...');
          break;
        default:
          console.log('Unhandled event type', event.event_type);
      }
    } catch (error) {
      console.error(`Error while verify signature`, error.message);
      throw new InternalServerErrorException(error);
    }
  }
}
