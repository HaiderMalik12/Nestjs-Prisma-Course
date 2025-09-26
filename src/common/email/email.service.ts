import { MailerService } from '@nestjs-modules/mailer';
import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
// import * as nodemailer from 'nodemailer'

@Injectable()
export class EmailService {
  private resend: Resend;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    if (!apiKey) throw new BadRequestException('RESEND_API_KEY MISSING');
    this.resend = new Resend(apiKey);
  }

  async sendInvite(email: string, teamName: string, inviteLink: string) {
    const info = await this.resend.emails.send({
      from: this.configService.get('MAIL_FROM')!,
      to: email,
      subject: `You have been invited to join ${teamName}`,
      html: `
            <p> Hello! </p>
            <p> You have been invited to join the team : <b> ${teamName} </b>. </p>
            <p> Click below to accept: </p>
            <a href="${inviteLink}"> Accept Invitation </a>
            `,
    });
    return info;
    // console.log('Preview URL', nodemailer.getTestMessageUrl(info));
  }

  sendEmail(email: string, subject: string, body: string) {
    this.resend.emails.send({
      from: this.configService.get('MAIL_FROM')!,
      to: email,
      subject: subject,
      html: body,
    });
  }
}
