import { Module } from '@nestjs/common';
import { AmadeusProvider } from './amadeus.provider';
import { MockProvider } from './mock.provider';
import { ProvidersService } from './providers.service';

@Module({
  providers: [AmadeusProvider, MockProvider, ProvidersService],
  exports: [ProvidersService],
})
export class ProvidersModule {}

