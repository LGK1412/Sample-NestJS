import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { UserModule } from './routes/user/user.module';
import { AuthModule } from './routes/auth/auth.module';

import databaseConfig from './configs/database.config';
import jwtConfig from 'src/configs/jwt.config';
import { JwtStrategy } from './core/strategies/jwt.strategy';
import { RefreshTokenStrategy } from './core/strategies/refresh-auth.strategy';
import { RedisModule } from '@nestjs-modules/ioredis';
import { CloudinaryModule } from './core/cloudinary/cloudinary.module';
import { UploadModule } from './routes/upload/upload.module';
import redisConfig from './configs/redis.config';
import { seconds, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import Redis from 'ioredis';
import { APP_GUARD } from '@nestjs/core';
import { AdminModule } from './routes/admin/admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, jwtConfig, redisConfig],
    }),

    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.secret'),
      }),
      global: true,
    }),

    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('mongo.uri'),
      }),
    }),

    RedisModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const redisUrl = configService.get<string>('REDIS_URL')!;
        const parsedUrl = new URL(redisUrl);

        const isLocal = parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1';

        return {
          type: 'single',
          options: {
            host: parsedUrl.hostname,
            port: Number(parsedUrl.port),
            password: parsedUrl.password ? parsedUrl.password : undefined,
            // Nếu là local thì KHÔNG bật TLS, nếu là Upstash thì BẮT BUỘC bật TLS
            tls: isLocal ? undefined : {},
            connectTimeout: 5000, //
          },
        };
      },
    }),

    // 2. Cấu hình ThrottlerModule dùng CHUNG Upstash Redis
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const redisUrl = configService.get<string>('REDIS_URL')!;
        const parsedUrl = new URL(redisUrl);

        const isLocal = parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1';

        return {
          throttlers: [
            { name: 'short', ttl: seconds(1), limit: 3 },
            { name: 'medium', ttl: seconds(60), limit: 100 },
          ],
          storage: new ThrottlerStorageRedisService(
            new Redis({
              host: parsedUrl.hostname,
              port: Number(parsedUrl.port),
              password: parsedUrl.password ? parsedUrl.password : undefined,
              tls: isLocal ? undefined : {}, // Tắt TLS nếu là local
              connectTimeout: 5000,
            }),
          ),
        };
      },
    }),

    UserModule,
    AuthModule,
    CloudinaryModule,
    UploadModule,
    AdminModule,
  ],
  controllers: [],
  providers: [
    JwtStrategy,
    RefreshTokenStrategy,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule { }
