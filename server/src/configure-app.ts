import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

const SECOND = 1000;

export function configureApp(app: NestExpressApplication): void {
  app.setGlobalPrefix('api');

  app.set('trust proxy', 'loopback');

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
      },
    }),
  );
  app.use(compression());
  app.useBodyParser('json', { limit: '100kb' });
  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const server = app.getHttpServer();

  server.headersTimeout = 15 * SECOND;
  server.requestTimeout = 30 * SECOND;
  server.keepAliveTimeout = 65 * SECOND;

  app.enableShutdownHooks();
}
