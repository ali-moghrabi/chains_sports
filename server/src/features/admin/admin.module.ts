import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module.js';
import { AdminController } from './admin.controller.js';
import { AdminGuard } from './admin.guard.js';
import { AdminService } from './admin.service.js';
import { AdminMfa, AdminMfaSchema } from './schemas/admin-mfa.schema.js';
import { AdminSession, AdminSessionSchema } from './schemas/admin-session.schema.js';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: AdminMfa.name, schema: AdminMfaSchema },
      { name: AdminSession.name, schema: AdminSessionSchema },
    ]),
  ],
  controllers: [AdminController],
  // APP_GUARD makes AdminGuard run on every route of the whole API.
  providers: [AdminService, { provide: APP_GUARD, useClass: AdminGuard }],
})
export class AdminModule {}
