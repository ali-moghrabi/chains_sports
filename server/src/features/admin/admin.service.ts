import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { generateSecret, generateURI, verify } from 'otplib';
import type { Env } from '../../config/env.js';
import type { LoginSession } from '../auth/auth.service.js';
import { AdminMfa, type AdminMfaDocument } from './schemas/admin-mfa.schema.js';
import { AdminSession } from './schemas/admin-session.schema.js';
import { SecretBox } from './secret-box.js';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
/** An unlocked dashboard locks after this long without use, and always after SESSION_MS. */
const IDLE_MS = HOUR;
const SESSION_MS = 8 * HOUR;
const MAX_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 15 * MINUTE;
/** Seconds a phone's clock may be off. */
const CLOCK_TOLERANCE = 30;
const ISSUER = 'Chains Sports Admin';

/** setup: no authenticator app yet. code: a code is needed. open: may use the dashboard. */
export type AdminAccess = 'setup' | 'code' | 'open';

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');
const wrongCode = () => new BadRequestException('That code is not right. Wait for a new one and try again.');

@Injectable()
export class AdminService implements OnModuleInit {
  private readonly logger = new Logger(AdminService.name);
  private readonly box: SecretBox;

  constructor(
    @InjectModel(AdminMfa.name) private readonly mfa: Model<AdminMfa>,
    @InjectModel(AdminSession.name) private readonly sessions: Model<AdminSession>,
    config: ConfigService<Env, true>,
  ) {
    this.box = new SecretBox(config.get('JWT_SECRET', { infer: true }));
  }

  async onModuleInit() {
    await Promise.all([this.mfa.init(), this.sessions.init()]);
  }

  async access(login: LoginSession, token: string | undefined): Promise<AdminAccess> {
    if (await this.isUnlocked(login, token)) return 'open';
    return (await this.mfa.exists({ user: login.user.id, enabledAt: { $ne: null } })) ? 'code' : 'setup';
  }

  async isUnlocked(login: LoginSession, token: string | undefined): Promise<boolean> {
    if (!token) return false;
    const now = Date.now();
    const session = await this.sessions.findOneAndUpdate(
      {
        tokenHash: sha256(token),
        user: login.user.id,
        loginSession: login.id,
        expiresAt: { $gt: new Date(now) },
        lastUsedAt: { $gt: new Date(now - IDLE_MS) },
      },
      { lastUsedAt: new Date(now) },
    );
    return !!session;
  }

  /** Returns the key for the authenticator app. Nothing is open until a code confirms it. */
  async startSetup({ user }: LoginSession, setupCode: string): Promise<{ secret: string; uri: string }> {
    const mfa = await this.takeAttempt(user.id);
    this.checkSetupCode(mfa, setupCode);
    const secret = generateSecret();
    // Matching the setup code again keeps a setup that finished meanwhile from being replaced.
    const saved = await this.mfa.updateOne(
      { _id: mfa._id, setupHash: mfa.setupHash },
      { secret: this.box.seal(secret, user.id), attempts: 0 },
    );
    if (!saved.matchedCount) throw this.badSetupCode();
    return { secret, uri: generateURI({ issuer: ISSUER, label: user.email, secret }) };
  }

  async finishSetup(login: LoginSession, setupCode: string, code: string): Promise<string> {
    const mfa = await this.takeAttempt(login.user.id);
    this.checkSetupCode(mfa, setupCode);
    const step = await this.matchCode(mfa, login.user.id, code);
    const enabled = await this.mfa.updateOne(
      { _id: mfa._id, setupHash: mfa.setupHash, secret: mfa.secret },
      { $set: { enabledAt: new Date(), lastStep: step, attempts: 0 }, $unset: { setupHash: 1, setupExpiresAt: 1 } },
    );
    if (!enabled.matchedCount) throw this.badSetupCode();
    this.logger.log(`Admin ${login.user.id} connected an authenticator app`);
    return this.openSession(login);
  }

  async unlock(login: LoginSession, code: string): Promise<string> {
    const mfa = await this.takeAttempt(login.user.id);
    if (!mfa.enabledAt) throw new BadRequestException('Set up your authenticator app first');
    const step = await this.matchCode(mfa, login.user.id, code);
    // Only one request can move lastStep forward, so two sent together can't share a code.
    const used = await this.mfa.updateOne({ _id: mfa._id, lastStep: { $lt: step } }, { lastStep: step, attempts: 0 });
    if (!used.matchedCount) throw wrongCode();
    return this.openSession(login);
  }

  async lock(token: string | undefined): Promise<void> {
    if (token) await this.sessions.deleteOne({ tokenHash: sha256(token) });
  }

  private async openSession({ id, user }: LoginSession): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    const now = Date.now();
    await this.sessions.create({
      tokenHash: sha256(token),
      user: user.id,
      loginSession: id,
      lastUsedAt: new Date(now),
      expiresAt: new Date(now + SESSION_MS),
    });
    this.logger.log(`Admin ${user.id} opened the dashboard`);
    return token;
  }

  /**
   * Counts the attempt before checking anything, in one database step, so guesses
   * sent at the same moment, or after a server restart, still count.
   */
  private async takeAttempt(userId: string): Promise<AdminMfaDocument> {
    const now = new Date();
    const expired = { $lte: [{ $ifNull: ['$attemptsResetAt', now] }, now] };
    const mfa = await this.mfa.findOneAndUpdate(
      {
        user: userId,
        $or: [{ attempts: { $lt: MAX_ATTEMPTS } }, { attemptsResetAt: { $lte: now } }],
      },
      [
        {
          $set: {
            attempts: { $cond: [expired, 1, { $add: ['$attempts', 1] }] },
            attemptsResetAt: { $cond: [expired, new Date(now.getTime() + ATTEMPT_WINDOW_MS), '$attemptsResetAt'] },
          },
        },
      ],
      { returnDocument: 'after', updatePipeline: true },
    );
    if (mfa) return mfa;
    if (!(await this.mfa.exists({ user: userId }))) throw this.badSetupCode();
    this.logger.warn(`Admin ${userId} is blocked after too many wrong codes`);
    throw new HttpException('Too many wrong codes. Please wait 15 minutes and try again.', HttpStatus.TOO_MANY_REQUESTS);
  }

  private checkSetupCode(mfa: AdminMfaDocument, setupCode: string): void {
    const valid =
      !mfa.enabledAt &&
      mfa.setupHash &&
      mfa.setupExpiresAt &&
      mfa.setupExpiresAt > new Date() &&
      timingSafeEqual(Buffer.from(mfa.setupHash), Buffer.from(sha256(setupCode)));
    if (!valid) {
      this.logger.warn(`Wrong or expired setup code for admin ${mfa.user}`);
      throw this.badSetupCode();
    }
  }

  private badSetupCode() {
    return new BadRequestException('That setup code is wrong or has expired');
  }

  /** The 30-second step the code belongs to. Throws when the code is wrong or was used. */
  private async matchCode(mfa: AdminMfaDocument, userId: string, code: string): Promise<number> {
    if (!mfa.secret) throw new BadRequestException('Start the setup again');
    let secret: string;
    try {
      secret = this.box.open(mfa.secret, userId);
    } catch {
      this.logger.error(`Can't read the authenticator key of admin ${userId}. Was JWT_SECRET changed?`);
      throw new BadRequestException('Your authenticator app must be set up again. Run the reset-admin script.');
    }
    const result = await verify({ secret, token: code, epochTolerance: CLOCK_TOLERANCE, afterTimeStep: mfa.lastStep });
    if (!result.valid || !('timeStep' in result)) {
      this.logger.warn(`Wrong authenticator code for admin ${userId}`);
      throw wrongCode();
    }
    return result.timeStep;
  }
}
