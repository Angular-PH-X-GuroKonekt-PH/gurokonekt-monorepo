import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';
import { AuthModule } from './auth/auth.module';
import { StorageModule } from './storage/storage.module';
import { SupabaseModule } from './supabase/supabase.module';
import { UserModule } from './user/user.module';
import { NotificationModule } from './notification/notification.module';
import { BookingModule } from './booking/booking.module';
import { SearchModule } from './search/search.module';
import { NotificationGatewayModule } from './gateway/notification-gateway.module';
import { MetricsModule } from './metrics/metrics.module';
import { AdminModule } from './admin/admin.module';
import { ReviewModule } from './review/review.module';
import { PasskeyModule } from './passkey/passkey.module';
import { SignInMethodsModule } from './sign-in-methods/sign-in-methods.module';
import { AuthRequirementsModule } from './auth-requirements/auth-requirements.module';
import { PublicModule } from './public/public.module';
import { AccountCleanupModule } from './account-cleanup/account-cleanup.module';
import { BadgesModule } from './badges/badges.module';

@Module({
  imports: [
    AuthModule,
    StorageModule,
    SupabaseModule,
    UserModule,
    NotificationModule,
    BookingModule,
    SearchModule,
    MetricsModule,
    AdminModule,
    ReviewModule,
    PasskeyModule,
    SignInMethodsModule,
    AuthRequirementsModule,
    PublicModule,
    AccountCleanupModule,
    BadgesModule,
    NotificationGatewayModule,
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService],
})
export class AppModule {}
