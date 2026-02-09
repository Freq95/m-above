import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { SearchRequest, SearchResult } from '../../types';
import { SearchRunner } from './search.runner';
import { CacheService } from '../cache/cache.service';
import { ProvidersService } from '../providers/providers.service';

@Injectable()
export class SearchService {
  constructor(
    private readonly searchRunner: SearchRunner,
    private readonly cacheService: CacheService,
    @Inject(forwardRef(() => ProvidersService))
    public readonly providersService: ProvidersService,
  ) {}

  /**
   * Main search entry point
   */
  async search(request: SearchRequest): Promise<SearchResult> {
    const startTime = Date.now();
    const debug: any = {
      steps: [],
      errors: [],
      providerResults: [],
      phase1: null,
      phase2: null,
    };

    try {
      debug.steps.push('Starting search');
      
      // Check cache
      const cacheKey = this.cacheService.generateSearchKey(request);
      debug.steps.push(`Cache key: ${cacheKey}`);
      
      const cached = await this.cacheService.get<SearchResult>(cacheKey);
      if (cached) {
        debug.steps.push('Cache hit - returning cached results');
        return {
          ...cached,
          metadata: {
            ...cached.metadata,
            cached: true,
            debug,
          },
        };
      }
      debug.steps.push('Cache miss - running new search');

      // Run search
      const result = await this.searchRunner.run(request, debug);

      // Cache result
      await this.cacheService.set(cacheKey, result, 1800); // 30 minutes
      debug.steps.push('Results cached');

      return {
        ...result,
        metadata: {
          ...result.metadata,
          searchDuration: Date.now() - startTime,
          cached: false,
          debug,
        },
      };
    } catch (error) {
      debug.errors.push({
        step: 'search',
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      
      return {
        cheapest: [],
        bestValue: [],
        fastest: [],
        all: [],
        metadata: {
          searchId: `error_${Date.now()}`,
          totalResults: 0,
          searchDuration: Date.now() - startTime,
          cached: false,
          debug,
        },
      };
    }
  }
}

