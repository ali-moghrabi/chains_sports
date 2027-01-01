import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { AuthUser } from '../auth/auth.service.js';

/** Counts requests per account instead of per address. Goes after AuthGuard, which finds the account. */
@Injectable()
export class AccountThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(request: { user: AuthUser }): Promise<string> {
    return request.user.id;
  }
}
