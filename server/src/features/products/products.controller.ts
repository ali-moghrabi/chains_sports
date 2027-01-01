import { Body, Controller, Get, Header, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { CurrentUser } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.service.js';
import { DeleteProductsDto, ListProductsDto, ListStoreProductsDto, SaveProductDto } from './dto/product.dto.js';
import { ProductsService } from './products.service.js';
import { StoreProductsService } from './store-products.service.js';

/** For the store. Open to everyone, and only gives what shoppers may see. */
@Controller('products')
export class ProductsController {
  constructor(private readonly products: StoreProductsService) {}

  @Get()
  list(@Query() query: ListStoreProductsDto) {
    return this.products.list(query);
  }

  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.products.get(slug);
  }
}

/** For the dashboard. AdminGuard protects it because the path starts with "admin". */
@Controller('admin/products')
export class AdminProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  list(@Query() query: ListProductsDto) {
    return this.products.list(query);
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  async get(@Param('id', ParseObjectIdPipe) id: string) {
    return { product: await this.products.get(id) };
  }

  @Post()
  async create(@Body() dto: SaveProductDto, @CurrentUser() admin: AuthUser) {
    return { product: await this.products.create(dto, admin.id) };
  }

  /** One or many. A POST, because some networks drop the body of a DELETE. */
  @Post('delete')
  @HttpCode(200)
  async remove(@Body() dto: DeleteProductsDto, @CurrentUser() admin: AuthUser) {
    return { deleted: await this.products.remove(dto.ids, admin.id) };
  }

  @Put(':id')
  async update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: SaveProductDto, @CurrentUser() admin: AuthUser) {
    return { product: await this.products.update(id, dto, admin.id) };
  }
}
