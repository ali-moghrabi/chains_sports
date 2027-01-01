import { BadRequestException, HttpException, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { del, put } from '@vercel/blob';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import type { Env } from '../../config/env.js';

/** The only addresses this service gives and accepts: a product photo in a public Vercel Blob store. */
export const PHOTO_URL =
  /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/products\/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.webp$/;

/** Leaves out photos from before Vercel Blob, which were files on the server. */
export const onlyStored = (photos: string[]) => photos.filter((photo) => PHOTO_URL.test(photo));

const MAX_SIDE = 1600;
const YEAR = 365 * 24 * 60 * 60;
const DELETE_AT_ONCE = 500;
const FAILED_DEPENDENCY = 424;

/**
 * Keeps the photos in Vercel Blob. Browsers load them straight from there, so showing a
 * photo costs this server nothing. This is the only file that knows where photos are kept.
 */
@Injectable()
export class PhotosService implements OnModuleInit {
  private readonly logger = new Logger(PhotosService.name);
  private readonly token: string;

  constructor(config: ConfigService<Env, true>) {
    this.token = config.get('BLOB_READ_WRITE_TOKEN', { infer: true });
  }

  onModuleInit() {
    if (!this.token) this.logger.warn('BLOB_READ_WRITE_TOKEN is empty in .env, so photos can’t be uploaded yet');
  }

  /** Stores the photo as a small WebP and returns its address. */
  async save(file: Buffer): Promise<string> {
    if (!this.token) {
      throw new HttpException(
        'Photo storage isn’t connected yet. Add BLOB_READ_WRITE_TOKEN to the server’s .env file.',
        FAILED_DEPENDENCY,
      );
    }
    const photo = await this.shrink(file);
    try {
      const { url } = await put(`products/${randomUUID()}.webp`, photo, {
        access: 'public',
        contentType: 'image/webp',
        // An address is never used for another photo, so it can stay in every cache.
        cacheControlMaxAge: YEAR,
        token: this.token,
        abortSignal: AbortSignal.timeout(30_000),
      });
      if (!PHOTO_URL.test(url)) throw new Error(`Unexpected photo address ${url}`);
      return url;
    } catch (error) {
      this.logger.error('Vercel Blob did not store a photo', error instanceof Error ? error.stack : String(error));
      throw new HttpException(
        'The photo storage didn’t accept the photo. Try again. If it keeps failing, check the server’s log.',
        FAILED_DEPENDENCY,
      );
    }
  }

  /** A photo that can't be deleted only takes up space, so it is logged and never stops the admin. */
  async remove(urls: string[]): Promise<void> {
    const ours = urls.filter((url) => PHOTO_URL.test(url));
    if (!ours.length || !this.token) return;
    try {
      for (let i = 0; i < ours.length; i += DELETE_AT_ONCE) {
        await del(ours.slice(i, i + DELETE_AT_ONCE), { token: this.token, abortSignal: AbortSignal.timeout(15_000) });
      }
    } catch (error) {
      this.logger.error(
        `These photos may still be in Vercel Blob: ${ours.join(', ')}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  /** Draws the photo again, which also drops hidden data, such as where it was taken. */
  private async shrink(file: Buffer): Promise<Buffer> {
    try {
      const image = sharp(file, { limitInputPixels: 60_000_000 });
      const { format } = await image.metadata();
      if (!['jpeg', 'png', 'webp', 'heif'].includes(format ?? '')) throw new Error(`Format ${format} is not accepted`);
      return await image
        .rotate()
        .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 84 })
        .toBuffer();
    } catch (error) {
      this.logger.warn(`A photo could not be read: ${error instanceof Error ? error.message : error}`);
      throw new BadRequestException('That file can’t be used. Choose a JPG, PNG or WebP photo.');
    }
  }
}
