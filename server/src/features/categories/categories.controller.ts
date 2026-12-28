import { Body, Controller, Delete, Get, Header, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { CurrentUser } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.service.js';
import { CategoriesService } from './categories.service.js';
import { OrderCategoriesDto, SaveCategoryDto } from './dto/category.dto.js';

/** For the store. Open to everyone. */
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  async list() {
    return { categories: await this.categories.storeTree() };
  }
}

/** For the dashboard. AdminGuard protects it because the path starts with "admin". */
@Controller('admin/categories')
export class AdminCategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  async list() {
    return { categories: await this.categories.list() };
  }

  @Post()
  async create(@Body() dto: SaveCategoryDto, @CurrentUser() admin: AuthUser) {
    return { category: await this.categories.create(dto, admin.id) };
  }

  // Above ":id", which would otherwise take "order" for an id.
  @Put('order')
  @HttpCode(204)
  async order(@Body() dto: OrderCategoriesDto, @CurrentUser() admin: AuthUser) {
    await this.categories.order(dto, admin.id);
  }

  @Put(':id')
  async update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: SaveCategoryDto, @CurrentUser() admin: AuthUser) {
    return { category: await this.categories.update(id, dto, admin.id) };
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() admin: AuthUser) {
    await this.categories.remove(id, admin.id);
  }
}
