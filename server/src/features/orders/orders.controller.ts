import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  NotFoundException,
  Param,
  type PipeTransform,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { minutes, Throttle } from '@nestjs/throttler';
import { AuthGuard, CurrentUser } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.service.js';
import { AnswerDto, ListMyOrdersDto, ListOrdersDto, PlaceOrderDto, QuoteDto, StoreCancelDto } from './dto/order.dto.js';
import { AccountThrottlerGuard } from './orders.throttle.js';
import { OrdersService } from './orders.service.js';

class OrderNumberPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!/^CS-[A-Z0-9]{8}$/.test(value)) throw new NotFoundException('We can’t find that order');
    return value;
  }
}

/** A customer's own orders. Every query below also asks for the customer, so nobody reaches another one's order. */
@Controller('orders')
@UseGuards(AuthGuard, AccountThrottlerGuard)
@Throttle({ address: { ttl: minutes(1), limit: 120 } })
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @Throttle({ address: { ttl: minutes(10), limit: 15 } })
  async place(@Body() dto: PlaceOrderDto, @CurrentUser() user: AuthUser) {
    return { order: await this.orders.place(dto, user) };
  }

  @Get()
  @Header('Cache-Control', 'no-store')
  list(@Query() { page }: ListMyOrdersDto, @CurrentUser() user: AuthUser) {
    return this.orders.listMine(user, page);
  }

  /** How many orders wait for this customer's yes, for the dot in the navbar. */
  @Get('waiting')
  @Header('Cache-Control', 'no-store')
  async waiting(@CurrentUser() user: AuthUser) {
    return { waiting: await this.orders.countWaiting(user) };
  }

  /** The contact details of the last order, to fill in the next one. */
  @Get('last-contact')
  @Header('Cache-Control', 'no-store')
  async lastContact(@CurrentUser() user: AuthUser) {
    return { contact: await this.orders.lastContact(user) };
  }

  @Get(':number')
  @Header('Cache-Control', 'no-store')
  async get(@Param('number', OrderNumberPipe) number: string, @CurrentUser() user: AuthUser) {
    return { order: await this.orders.getMine(number, user) };
  }

  @Post(':number/confirm')
  @HttpCode(200)
  async confirm(
    @Param('number', OrderNumberPipe) number: string,
    @Body() { version }: AnswerDto,
    @CurrentUser() user: AuthUser,
  ) {
    return { order: await this.orders.confirm(number, version, user) };
  }

  @Post(':number/cancel')
  @HttpCode(200)
  async cancel(
    @Param('number', OrderNumberPipe) number: string,
    @Body() { version }: AnswerDto,
    @CurrentUser() user: AuthUser,
  ) {
    return { order: await this.orders.cancelMine(number, version, user) };
  }
}

/** For the dashboard. AdminGuard protects it because the path starts with "admin". */
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  list(@Query() query: ListOrdersDto) {
    return this.orders.list(query);
  }

  @Get(':number')
  @Header('Cache-Control', 'no-store')
  async get(@Param('number', OrderNumberPipe) number: string) {
    return { order: await this.orders.get(number) };
  }

  /** Accepts the order with a delivery price. The customer still has to agree. */
  @Post(':number/quote')
  @HttpCode(200)
  async quote(@Param('number', OrderNumberPipe) number: string, @Body() dto: QuoteDto, @CurrentUser() admin: AuthUser) {
    return { order: await this.orders.quote(number, dto, admin) };
  }

  @Post(':number/deliver')
  @HttpCode(200)
  async deliver(
    @Param('number', OrderNumberPipe) number: string,
    @Body() { version }: AnswerDto,
    @CurrentUser() admin: AuthUser,
  ) {
    return { order: await this.orders.deliver(number, version, admin) };
  }

  @Post(':number/cancel')
  @HttpCode(200)
  async cancel(
    @Param('number', OrderNumberPipe) number: string,
    @Body() dto: StoreCancelDto,
    @CurrentUser() admin: AuthUser,
  ) {
    return { order: await this.orders.cancelByStore(number, dto, admin) };
  }
}
