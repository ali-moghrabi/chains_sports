import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module.js';
import { User, UserSchema } from '../auth/schemas/user.schema.js';
import { CurrencyModule } from '../currency/currency.module.js';
import { ProductsModule } from '../products/products.module.js';
import { EmailModule } from '../email/email.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { OrderEmails } from './order-emails.js';
import { OrderVault } from './order-vault.js';
import { AdminOrdersController, OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import { Order, OrderSchema } from './schemas/order.schema.js';

@Module({
  imports: [
    AuthModule,
    CurrencyModule,
    EmailModule,
    ProductsModule,
    SettingsModule,
    MongooseModule.forFeature([
      { name: Order.name, schema: OrderSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [OrdersController, AdminOrdersController],
  providers: [OrdersService, OrderVault, OrderEmails],
})
export class OrdersModule {}
