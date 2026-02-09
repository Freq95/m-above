import { Module } from '@nestjs/common';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';
import { SearchRunner } from './search.runner';
import { DashboardSearchService } from './dashboard-search.service';
import { GoogleSearchService } from './google-search.service';
import { ProvidersModule } from '../providers/providers.module';
import { NormalizerModule } from '../normalizer/normalizer.module';
import { FiltersModule } from '../filters/filters.module';
import { RankingModule } from '../ranking/ranking.module';
import { CacheModule } from '../cache/cache.module';

@Module({
  imports: [
    ProvidersModule,
    NormalizerModule,
    FiltersModule,
    RankingModule,
    CacheModule,
  ],
  controllers: [SearchController],
  providers: [SearchService, SearchRunner, DashboardSearchService, GoogleSearchService],
  exports: [SearchService, DashboardSearchService, GoogleSearchService],
})
export class SearchModule {}

