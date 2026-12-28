import { Body, Controller, Get, Header, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AUTH_COOKIE, AUTH_COOKIE_OPTIONS, readAuthCookie } from './auth.cookie.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { SignupDto } from './dto/signup.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('signup')
  @UseGuards(ThrottlerGuard)
  async signup(@Body() dto: SignupDto, @Res({ passthrough: true }) response: Response) {
    const { user, token } = await this.auth.signup(dto);
    response.cookie(AUTH_COOKIE, token, AUTH_COOKIE_OPTIONS);
    return { user };
  }

  @Post('login')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) response: Response) {
    const { user, token, expiresAt } = await this.auth.login(dto);
    // Without an expiry the browser drops the cookie when it closes.
    response.cookie(AUTH_COOKIE, token, { ...AUTH_COOKIE_OPTIONS, ...(dto.remember && { expires: expiresAt }) });
    return { user };
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.auth.logout(readAuthCookie(request));
    response.clearCookie(AUTH_COOKIE, AUTH_COOKIE_OPTIONS);
  }

  /** Who is signed in. Guests get `{ user: null }`, not an error. */
  @Get('me')
  @Header('Cache-Control', 'no-store')
  async me(@Req() request: Request) {
    return { user: await this.auth.getUser(readAuthCookie(request)) };
  }
}
