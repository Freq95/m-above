import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';
import {
  DEFAULT_CONSTRAINTS,
  DEFAULT_RANKING_WEIGHTS,
  RankingWeights,
  SearchConstraints,
} from '../../types';

@Injectable()
export class AppConfigService {
  constructor(private nestConfigService: NestConfigService) {}

  get port(): number {
    return this.nestConfigService.get<number>('PORT', 3001);
  }

  get mongodbUri(): string {
    return this.nestConfigService.get<string>('MONGODB_URI', 'mongodb://localhost:27017/m-above');
  }

  get redisHost(): string {
    return this.nestConfigService.get<string>('REDIS_HOST', 'localhost');
  }

  get redisPort(): number {
    return this.nestConfigService.get<number>('REDIS_PORT', 6379);
  }

  get redisPassword(): string | undefined {
    return this.nestConfigService.get<string>('REDIS_PASSWORD');
  }

  get amadeusConfig() {
    return {
      clientId: this.nestConfigService.get<string>('AMADEUS_CLIENT_ID'),
      clientSecret: this.nestConfigService.get<string>('AMADEUS_CLIENT_SECRET'),
      baseUrl: this.nestConfigService.get<string>('AMADEUS_BASE_URL', 'https://test.api.amadeus.com'),
    };
  }

  get rateLimitConfig() {
    return {
      requestsPerMinute: this.nestConfigService.get<number>('RATE_LIMIT_REQUESTS_PER_MINUTE', 60),
      burst: this.nestConfigService.get<number>('RATE_LIMIT_BURST', 10),
    };
  }

  get defaultConstraints(): Required<SearchConstraints> {
    return {
      maxLayoverHours: this.nestConfigService.get<number>('DEFAULT_MAX_LAYOVER_HOURS', DEFAULT_CONSTRAINTS.maxLayoverHours ?? 48),
      minLayoverHours: this.nestConfigService.get<number>('DEFAULT_MIN_LAYOVER_HOURS', DEFAULT_CONSTRAINTS.minLayoverHours ?? 1.5),
      maxStops: this.nestConfigService.get<number>('DEFAULT_MAX_STOPS', DEFAULT_CONSTRAINTS.maxStops ?? 2),
      allowSelfTransfer: this.nestConfigService.get<boolean>('DEFAULT_ALLOW_SELF_TRANSFER', DEFAULT_CONSTRAINTS.allowSelfTransfer ?? false),
      baggage: (this.nestConfigService.get<'none' | 'cabin' | 'checked'>('DEFAULT_BAGGAGE', DEFAULT_CONSTRAINTS.baggage ?? 'cabin') || 'cabin') as 'none' | 'cabin' | 'checked',
    };
  }

  get defaultRankingWeights(): RankingWeights {
    return DEFAULT_RANKING_WEIGHTS;
  }

  get explorationCandidates(): number {
    return this.nestConfigService.get<number>('DEFAULT_EXPLORATION_CANDIDATES', 30);
  }
}

