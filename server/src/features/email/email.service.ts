import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { createTransport, type Transporter } from 'nodemailer';
import { setTimeout as wait } from 'node:timers/promises';
import type { Env } from '../../config/env.js';
import { EmailStatus } from './email.schema.js';

export type Email = {
  /** One address, so nobody sees who else gets it. */
  to: string;
  subject: string;
  html: string;
  /** The same in plain words. */
  text?: string;
};

const NAME = 'Chains Sports';

const ID = 'store';
/** Pauses before the second and third try. */
const PAUSES = [5_000, 60_000];

/** A failed email. 424 and not 5xx, because the website shows the message of those only. */
class EmailError extends HttpException {
  constructor(
    message: string,
    readonly again: boolean,
  ) {
    super(message, HttpStatus.FAILED_DEPENDENCY);
  }
}

/** The only place that knows how our emails are sent: from the store's own Gmail account. */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly user: string;
  /** null: Gmail isn't filled in completely in .env. */
  private readonly gmail: Transporter | null;

  constructor(
    config: ConfigService<Env, true>,
    @InjectModel(EmailStatus.name) private readonly status: Model<EmailStatus>,
  ) {
    this.user = config.get('GMAIL_USER', { infer: true });
    const pass = config.get('GMAIL_APP_PASSWORD', { infer: true });
    this.gmail =
      this.user && pass
        ? createTransport({
            host: 'smtp.gmail.com',
            port: 465,
            secure: true,
            auth: { user: this.user, pass },
            connectionTimeout: 10_000,
            greetingTimeout: 10_000,
            socketTimeout: 20_000,
          })
        : null;
    if (!this.gmail && (this.user || pass)) {
      this.logger.warn('Gmail needs both GMAIL_USER and GMAIL_APP_PASSWORD in .env, so no emails are sent');
    }
  }

  /** The store's main address. Emails come from it, and the ones for the shop go to it. null: emails aren't set up. */
  get address(): string | null {
    return this.gmail && this.user;
  }

  /** Tries once and throws what went wrong, in words for the admin. */
  async send({ to, subject, html, text }: Email): Promise<void> {
    if (!this.gmail) {
      throw new EmailError('Emails aren’t set up yet. Add GMAIL_USER and GMAIL_APP_PASSWORD to the server’s .env.', false);
    }
    try {
      await this.gmail.sendMail({ from: { name: NAME, address: this.user }, to, subject, html, text });
    } catch (error) {
      const { code, command, responseCode = 0, response = '' } = error as {
        code?: string;
        command?: string;
        responseCode?: number;
        response?: string;
      };
      this.logger.warn(`Gmail didn't send an email (${code} ${command}): ${String(error)}`);
      if (code === 'EAUTH' && responseCode !== 454) {
        throw new EmailError('Gmail refused the login. Check GMAIL_USER, and make a new app password for GMAIL_APP_PASSWORD.', false);
      }
      if (response.includes('5.4.5')) {
        throw new EmailError('Gmail’s limit is reached. It sends about 500 emails a day and works again within 24 hours.', false);
      }
      if (responseCode >= 500) throw new EmailError(`Gmail didn’t accept the email. ${response}`, false);
      if (responseCode >= 400) throw new EmailError('Gmail has a problem right now. Try again later.', true);
      // Only before anything was sent. After that the email may have arrived, and a second try would double it.
      if (code === 'EDNS' || /^Connection timeout|^Greeting never|ECONNREFUSED|E(NET|HOST)UNREACH/.test(String((error as Error).message))) {
        throw new EmailError('The server can’t reach Gmail. If it runs on Render’s free plan, Gmail is blocked there: see the README.', true);
      }
      throw new EmailError('The connection to Gmail broke off, so the email may not have arrived.', false);
    }
  }

  /**
   * Sends without making anyone wait, and tries again when that can help. It never throws: an order
   * counts whether or not its email arrives. A last failure shows on the settings page.
   */
  async sendLater(email: Email): Promise<void> {
    let problem: string | null = null;
    for (const pause of [...PAUSES, null]) {
      try {
        await this.send(email);
        problem = null;
        break;
      } catch (error) {
        problem = error instanceof EmailError ? error.message : 'Something went wrong while sending.';
        if (!(error instanceof EmailError)) this.logger.error(error);
        if (pause === null || !(error instanceof EmailError && error.again)) break;
        await wait(pause, undefined, { ref: false });
      }
    }
    if (problem) this.logger.error(`Not sent: "${email.subject}". ${problem}`);
    await this.remember(problem);
  }

  /** Tries once while the admin waits. When it works, an older failure is settled. */
  async sendTest(email: Email): Promise<void> {
    await this.send(email);
    await this.remember(null);
  }

  private async remember(problem: string | null): Promise<void> {
    await this.status
      .updateOne({ _id: ID }, { $set: { problem, at: new Date() } }, { upsert: true })
      .catch((error: unknown) => this.logger.error(error));
  }

  /** Why the last order email failed. null: it went out, or there was none yet. */
  async lastProblem(): Promise<{ text: string; at: Date } | null> {
    const last = await this.status.findById(ID).lean();
    return last?.problem ? { text: last.problem, at: last.at } : null;
  }
}
