import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { PHOTO_NAME, PhotosService } from './photos.service.js';

const MAX_BYTES = 10 * 1024 * 1024;

/** The photos themselves. Open to everyone, since shoppers see them. */
@Controller('photos')
export class PhotosController {
  constructor(private readonly photos: PhotosService) {}

  @Get(':name')
  async show(@Param('name') name: string, @Res() response: Response) {
    if (!PHOTO_NAME.test(name) || !(await this.photos.exist([name]))) throw new NotFoundException();
    // A name is never used for another photo, so browsers can keep it for good.
    response.sendFile(name, { root: this.photos.folder, maxAge: '1y', immutable: true });
  }
}

/** AdminGuard protects it because the path starts with "admin". */
@Controller('admin/photos')
export class AdminPhotosController {
  constructor(private readonly photos: PhotosService) {}

  @Post()
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: MAX_BYTES, files: 1, fields: 0 } }))
  async upload(@UploadedFile() file?: { buffer: Buffer }) {
    if (!file) throw new BadRequestException('Choose a photo');
    return { name: await this.photos.save(file.buffer) };
  }
}
