import { Body, Controller, Get, Header, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AUTH_COOKIE_OPTIONS } from '../auth/auth.cookie.js';
import type { LoginSession } from '../auth/auth.service.js';
import { ADMIN_COOKIE, readAdminCookie } from './admin.cookie.js';
import { BeforeMfa, CurrentLogin } from './admin.guard.js';
import { AdminService } from './admin.service.js';
import { CodeDto, FinishSetupDto, StartSetupDto } from './dto/mfa.dto.js';

/** Opening and locking the dashboard. Admin features get their own controllers, without @BeforeMfa(). */
@Controller('admin')
@BeforeMfa()
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  /** What this admin still has to do before the dashboard opens. */
  @Get('access')
  @Header('Cache-Control', 'no-store')
  async access(@CurrentLogin() login: LoginSession, @Req() request: Request) {
    return { access: await this.admin.access(login, readAdminCookie(request)), user: login.user };
  }

  @Post('mfa/setup')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @UseGuards(ThrottlerGuard)
  startSetup(@CurrentLogin() login: LoginSession, @Body() dto: StartSetupDto) {
    return this.admin.startSetup(login, dto.setupCode);
  }

  @Post('mfa/setup/finish')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  async finishSetup(
    @CurrentLogin() login: LoginSession,
    @Body() dto: FinishSetupDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    response.cookie(ADMIN_COOKIE, await this.admin.finishSetup(login, dto.setupCode, dto.code), AUTH_COOKIE_OPTIONS);
  }

  @Post('unlock')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  async unlock(
    @CurrentLogin() login: LoginSession,
    @Body() dto: CodeDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    response.cookie(ADMIN_COOKIE, await this.admin.unlock(login, dto.code), AUTH_COOKIE_OPTIONS);
  }

  @Post('lock')
  @HttpCode(204)
  async lock(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.admin.lock(readAdminCookie(request));
    response.clearCookie(ADMIN_COOKIE, AUTH_COOKIE_OPTIONS);
  }
}
