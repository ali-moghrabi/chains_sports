import { Module } from '@nestjs/common';
import { AdminPhotosController, PhotosController } from './photos.controller.js';
import { PhotosService } from './photos.service.js';

@Module({
  controllers: [PhotosController, AdminPhotosController],
  providers: [PhotosService],
  exports: [PhotosService],
})
export class PhotosModule {}
