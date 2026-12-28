import { BadRequestException, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { access, mkdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import type { Env } from '../../config/env.js';

/** The only names this service gives and accepts, so a name can never point outside the folder. */
export const PHOTO_NAME = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.webp$/;

const MAX_SIDE = 1600;

/**
 * Keeps photos in a folder on this computer. This is the only file that knows where they
 * are, so moving them to an online service later means changing only save, exist and remove.
 */
@Injectable()
export class PhotosService implements OnModuleInit {
  private readonly logger = new Logger(PhotosService.name);
  readonly folder: string;

  constructor(config: ConfigService<Env, true>) {
    this.folder = resolve(config.get('UPLOADS_DIR', { infer: true }));
  }

  async onModuleInit() {
    await mkdir(this.folder, { recursive: true });
  }

  /** Draws the photo again as a small WebP. That also drops hidden data, such as where it was taken. */
  async save(file: Buffer): Promise<string> {
    let photo: Buffer;
    try {
      const image = sharp(file, { limitInputPixels: 60_000_000 });
      const { format } = await image.metadata();
      if (!['jpeg', 'png', 'webp', 'heif'].includes(format ?? '')) throw new Error(`Format ${format} is not accepted`);
      photo = await image
        .rotate()
        .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 84 })
        .toBuffer();
    } catch (error) {
      this.logger.warn(`A photo could not be read: ${error instanceof Error ? error.message : error}`);
      throw new BadRequestException('That file can’t be used. Choose a JPG, PNG or WebP photo.');
    }
    const name = `${randomUUID()}.webp`;
    await writeFile(join(this.folder, name), photo);
    return name;
  }

  async exist(names: string[]): Promise<boolean> {
    const checks = await Promise.allSettled(names.map((name) => access(join(this.folder, name))));
    return checks.every((check) => check.status === 'fulfilled');
  }

  /** A photo that can't be deleted only wastes space, so it is logged and never stops the admin. */
  async remove(names: string[]): Promise<void> {
    for (const name of names.filter((name) => PHOTO_NAME.test(name))) {
      try {
        await rm(join(this.folder, name), { force: true });
      } catch (error) {
        this.logger.error(`Photo ${name} was not deleted`, error instanceof Error ? error.stack : String(error));
      }
    }
  }
}
