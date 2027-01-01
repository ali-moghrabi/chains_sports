import { Body, Controller, Get, Header, Put } from '@nestjs/common';
import { CurrentUser } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.service.js';
import { CurrencyService } from './currency.service.js';
import { SaveCurrencyDto } from './dto/currency.dto.js';

/** For the store. Open to everyone. */
@Controller('currency')
export class CurrencyController {
  constructor(private readonly currency: CurrencyService) {}

  @Get()
  async get() {
    return { lbpRate: (await this.currency.get()).lbpRate };
  }
}

/** For the dashboard. AdminGuard protects it because the path starts with "admin". */
@Controller('admin/currency')
export class AdminCurrencyController {
  constructor(private readonly currency: CurrencyService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  get() {
    return this.currency.get();
  }

  @Put()
  save(@Body() dto: SaveCurrencyDto, @CurrentUser() admin: AuthUser) {
    return this.currency.save(dto.lbpRate, admin.id);
  }
}
