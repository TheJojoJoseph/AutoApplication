import nodemailer from 'nodemailer';
import { logger } from '../utils/logger.js';
import { emailRateLimiter } from '../utils/rateLimiter.js';
import { retry } from '../utils/retry.js';

export interface EmailOptions {
  to: string;
  subject: string;
  body: string;
  dryRun?: boolean;
}

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: process.env.SENDER_EMAIL,
        clientId: process.env.GMAIL_CLIENT_ID,
        clientSecret: process.env.GMAIL_CLIENT_SECRET,
        refreshToken: process.env.GMAIL_REFRESH_TOKEN,
      },
    });
  }
  return transporter;
}

export async function sendEmail(options: EmailOptions): Promise<void> {
  const { to, subject, body, dryRun = false } = options;

  if (dryRun) {
    logger.info('=== DRY RUN: Email Preview ===');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body:\n${body}`);
    console.log('==============================\n');
    return;
  }

  await emailRateLimiter.waitIfNeeded();

  await retry(async () => {
    const transport = getTransporter();
    
    const info = await transport.sendMail({
      from: process.env.SENDER_EMAIL,
      to,
      subject,
      text: body,
      html: body.replace(/\n/g, '<br>'),
    });

    logger.success(`Email sent to ${to}: ${info.messageId}`);
  });

  await emailRateLimiter.addRandomDelay();
}
