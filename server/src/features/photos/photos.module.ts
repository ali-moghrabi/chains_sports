import { Module } from '@nestjs/common';
import { AdminPhotosController } from './photos.controller.js';
import { PhotosService } from './photos.service.js';

@Module({
  controllers: [AdminPhotosController],
  providers: [PhotosService],
  exports: [PhotosService],
})
export class PhotosModule {}
