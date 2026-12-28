import { ConflictException, Injectable, Logger, type OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { hash, verify } from '@node-rs/argon2';
import type { Model } from 'mongoose';
import { randomBytes } from 'node:crypto';
import type { LoginDto } from './dto/login.dto.js';
import type { SignupDto } from './dto/signup.dto.js';
import { Session } from './schemas/session.schema.js';
import { User, type UserDocument, type UserRole } from './schemas/user.schema.js';

const DAY = 24 * 60 * 60 * 1000;
const SESSION_MS = DAY;
const REMEMBERED_SESSION_MS = 30 * DAY;
const DUPLICATE_KEY = 11000;

export type AuthUser = { id: string; name: string; email: string; role: UserRole };
/** The signed-in user together with the session (one browser) they are using. */
export type LoginSession = { id: string; user: AuthUser };
type TokenPayload = { sub: string; sid: string };
type SignedIn = { user: AuthUser; token: string; expiresAt: Date };

/** What the website may know about a user. Never add the password hash here. */
const toAuthUser = (user: UserDocument): AuthUser => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);
  /** Checked when an email is unknown, so both failures take the same time. */
  private readonly decoyHash = hash(randomBytes(16));

  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(Session.name) private readonly sessions: Model<Session>,
    private readonly jwt: JwtService,
  ) {}

  /** Waits for the indexes: without the unique one, two accounts could share an email. */
  async onModuleInit() {
    await Promise.all([this.users.init(), this.sessions.init()]);
  }

  async signup({ name, email, password }: SignupDto): Promise<SignedIn> {
    const passwordHash = await hash(password);
    const user = await this.users.create({ name, email, passwordHash }).catch((error: { code?: unknown }) => {
      if (error.code === DUPLICATE_KEY) throw new ConflictException('An account with this email already exists');
      throw error;
    });
    this.logger.log(`Signed up user ${user.id}`);
    return this.startSession(user, SESSION_MS);
  }

  async login({ email, password, remember }: LoginDto): Promise<SignedIn> {
    const user = await this.users.findOne({ email }).select('+passwordHash');
    const matches = await verify(user?.passwordHash ?? (await this.decoyHash), password);
    if (!user || !matches) {
      this.logger.warn(`Failed login for ${user ? `user ${user.id}` : 'an unknown email'}`);
      throw new UnauthorizedException('Email or password is incorrect');
    }
    this.logger.log(`Logged in user ${user.id}`);
    return this.startSession(user, remember ? REMEMBERED_SESSION_MS : SESSION_MS);
  }

  async logout(token: string | undefined): Promise<void> {
    const payload = await this.readToken(token);
    if (payload) await this.sessions.deleteOne({ _id: payload.sid, user: payload.sub });
  }

  /** The signed-in user for a cookie value, or null for a guest. */
  async getUser(token: string | undefined): Promise<AuthUser | null> {
    return (await this.getSession(token))?.user ?? null;
  }

  /** Reads the user from the database each time, so a changed role counts at once. */
  async getSession(token: string | undefined): Promise<LoginSession | null> {
    const payload = await this.readToken(token);
    if (!payload) return null;
    const active = await this.sessions.exists({
      _id: payload.sid,
      user: payload.sub,
      expiresAt: { $gt: new Date() },
    });
    const user = active && (await this.users.findById(payload.sub));
    return user ? { id: payload.sid, user: toAuthUser(user) } : null;
  }

  private async startSession(user: UserDocument, lifetime: number): Promise<SignedIn> {
    const expiresAt = new Date(Date.now() + lifetime);
    const session = await this.sessions.create({ user: user._id, expiresAt });
    const payload: TokenPayload = { sub: user.id, sid: session.id };
    const token = await this.jwt.signAsync(payload, { expiresIn: lifetime / 1000 });
    return { user: toAuthUser(user), token, expiresAt };
  }

  private async readToken(token: string | undefined): Promise<TokenPayload | null> {
    if (!token) return null;
    // A forged, damaged or expired token simply means "guest".
    return this.jwt.verifyAsync<TokenPayload>(token).catch(() => null);
  }
}
