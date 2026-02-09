import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { CacheModule } from '@nestjs/cache-manager';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SearchModule } from './modules/search/search.module';
import { ProvidersModule } from './modules/providers/providers.module';
import { NormalizerModule } from './modules/normalizer/normalizer.module';
import { RankingModule } from './modules/ranking/ranking.module';
import { FiltersModule } from './modules/filters/filters.module';
import { CacheModule as CustomCacheModule } from './modules/cache/cache.module';
import { ConfigModule as AppConfigModule } from './modules/config/config.module';
import { LLMModule } from './modules/llm/llm.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      ignoreEnvFile: false,
    }),
    // MongoDB - optional, app works without it
    // Only connect if MONGODB_URI is explicitly set and not empty
    ...(process.env.MONGODB_URI && process.env.MONGODB_URI.trim() !== ''
      ? [
          MongooseModule.forRootAsync({
            useFactory: () => ({
              uri: process.env.MONGODB_URI,
              retryWrites: true,
              retryReads: true,
              serverSelectionTimeoutMS: 3000,
              connectTimeoutMS: 3000,
              // Don't fail app startup if MongoDB is unavailable
              bufferCommands: false,
              bufferMaxEntries: 0,
            }),
          }),
        ]
      : []),
    // Cache - uses in-memory if Redis not configured
    CacheModule.register({
      isGlobal: true,
      ttl: 3600, // 1 hour default
      max: 100, // max items in cache
    }),
    AppConfigModule,
    CustomCacheModule,
    SearchModule,
    ProvidersModule,
    NormalizerModule,
    RankingModule,
    FiltersModule,
    LLMModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
