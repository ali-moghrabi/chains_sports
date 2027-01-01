import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { type Env, validateEnv } from './config/env.js';
import { AdminModule } from './features/admin/admin.module.js';
import { AuthModule } from './features/auth/auth.module.js';
import { CategoriesModule } from './features/categories/categories.module.js';
import { CurrencyModule } from './features/currency/currency.module.js';
import { OrdersModule } from './features/orders/orders.module.js';
import { PhotosModule } from './features/photos/photos.module.js';
import { ProductsModule } from './features/products/products.module.js';
import { SettingsModule } from './features/settings/settings.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        uri: config.get('MONGODB_URI', { infer: true }),
        serverSelectionTimeoutMS: 5000,
      }),
    }),
    AuthModule,
    AdminModule,
    CategoriesModule,
    CurrencyModule,
    SettingsModule,
    PhotosModule,
    ProductsModule,
    OrdersModule,
  ],
})
export class AppModule {}
