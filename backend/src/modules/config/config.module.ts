import { Module, Global } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';
import { AppConfigService } from './config.service';

@Global()
@Module({
  providers: [NestConfigService, AppConfigService],
  exports: [AppConfigService],
})
export class ConfigModule {}

