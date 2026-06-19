import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class SmtpService {
  private transporter: nodemailer.Transporter;

  constructor() {
    // For development, use Mailhog or similar SMTP server
    // For production, use real email service
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'localhost',
      port: parseInt(process.env.SMTP_PORT || '1025'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER
        ? {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD,
          }
        : undefined,
    });
  }

  /**
   * Send OTP via email (in Nepal context, this would be SMS via JSSMTP)
   */
  async sendOtp(phone: string, otp: string): Promise<void> {
    try {
      // For now, sending to email for testing
      // In production, replace with SMS gateway (Sparrow, Aakash, etc.)
      const emailSubject = `Sajilo Kishta - Your OTP is: ${otp}`;
      const emailText = `Your OTP is: ${otp}. It expires in 5 minutes. Do not share this code with anyone.`;

      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || 'noreply@sajiloKishta.local',
        to: `${phone}@localhost`, // Mock: phone number as recipient
        subject: emailSubject,
        text: emailText,
        html: `
          <h2>Sajilo Kishta - OTP Verification</h2>
          <p>Your OTP is: <strong>${otp}</strong></p>
          <p>It expires in 5 minutes.</p>
          <p>Do not share this code with anyone.</p>
        `,
      });

      console.log(`OTP sent to ${phone}`);
    } catch (error) {
      console.error(`Failed to send OTP to ${phone}:`, error);
      throw new Error('Failed to send OTP');
    }
  }

  /**
   * Send welcome email
   */
  async sendWelcomeEmail(email: string, fullName: string): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || 'noreply@sajiloKishta.local',
        to: email,
        subject: 'Welcome to Sajilo Kishta',
        html: `
          <h2>स्वागत छ Sajilo Kishta मा!</h2>
          <p>Hello ${fullName},</p>
          <p>Your account has been created successfully.</p>
          <p>Start your BNPL journey today!</p>
        `,
      });

      console.log(`Welcome email sent to ${email}`);
    } catch (error) {
      console.error(`Failed to send welcome email to ${email}:`, error);
    }
  }
}
