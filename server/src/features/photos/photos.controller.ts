import { BadRequestException, Controller, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PhotosService } from './photos.service.js';

const MAX_BYTES = 10 * 1024 * 1024;

/** AdminGuard protects it because the path starts with "admin". */
@Controller('admin/photos')
export class AdminPhotosController {
  constructor(private readonly photos: PhotosService) {}

  @Post()
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: MAX_BYTES, files: 1, fields: 0 } }))
  async upload(@UploadedFile() file?: { buffer: Buffer }) {
    if (!file) throw new BadRequestException('Choose a photo');
    return { url: await this.photos.save(file.buffer) };
  }
}
