import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CategoriesModule } from '../categories/categories.module.js';
import { Category, CategorySchema } from '../categories/schemas/category.schema.js';
import { PhotosModule } from '../photos/photos.module.js';
import { AdminProductsController, ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';
import { Product, ProductSchema } from './schemas/product.schema.js';
import { StockService } from './stock.service.js';
import { StoreProductsService } from './store-products.service.js';

@Module({
  imports: [
    CategoriesModule,
    PhotosModule,
    MongooseModule.forFeature([
      { name: Product.name, schema: ProductSchema },
      { name: Category.name, schema: CategorySchema },
    ]),
  ],
  controllers: [ProductsController, AdminProductsController],
  providers: [ProductsService, StoreProductsService, StockService],
  exports: [StoreProductsService, StockService],
})
export class ProductsModule {}
