import { Body, Controller, Get, Header, HttpCode, Post, Put, UseGuards } from '@nestjs/common';
import { minutes, Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.service.js';
import { emailHtml } from '../email/email-html.js';
import { EmailService } from '../email/email.service.js';
import { SaveSettingsDto } from './dto/settings.dto.js';
import { SettingsService } from './settings.service.js';

/** For the store. Open to everyone. */
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  get() {
    return this.settings.getPublic();
  }
}

/** For the dashboard. AdminGuard protects it because the path starts with "admin". */
@Controller('admin/settings')
export class AdminSettingsController {
  constructor(
    private readonly settings: SettingsService,
    private readonly email: EmailService,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  async get() {
    const [settings, emailProblem] = await Promise.all([this.settings.get(), this.email.lastProblem()]);
    return { settings, emailAddress: this.email.address, emailProblem };
  }

  @Put()
  async save(@Body() dto: SaveSettingsDto, @CurrentUser() admin: AuthUser) {
    return { settings: await this.settings.save(dto, admin.id) };
  }

  /** Goes to the store's own address, where the order emails arrive too. */
  @Post('test-email')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @Throttle({ address: { ttl: minutes(10), limit: 10 } })
  async test() {
    await this.email.sendTest({
      // Without an address, sending says what is missing.
      to: this.email.address ?? '',
      subject: 'Test from your Chains Sports store',
      html: emailHtml({
        title: 'Your order emails work',
        text: 'New orders will arrive at this address.',
      }),
    });
  }
}
