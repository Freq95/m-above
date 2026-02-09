import { Injectable } from '@nestjs/common';
import { SearchRequest, SearchResult, CandidateDestination, DEFAULT_CONSTRAINTS } from '../../types';
import { ProvidersService } from '../providers/providers.service';
import { NormalizerService } from '../normalizer/normalizer.service';
import { FiltersService } from '../filters/filters.service';
import { RankingService } from '../ranking/ranking.service';
import { CacheService } from '../cache/cache.service';
import { AppConfigService } from '../config/config.service';

@Injectable()
export class SearchRunner {
  constructor(
    private readonly providersService: ProvidersService,
    private readonly normalizerService: NormalizerService,
    private readonly filtersService: FiltersService,
    private readonly rankingService: RankingService,
    private readonly cacheService: CacheService,
    private readonly configService: AppConfigService,
  ) {}

  /**
   * Run the 2-phase search process
   */
  async run(request: SearchRequest, debug?: any): Promise<SearchResult> {
    const searchId = this.generateSearchId();
    const phase1Start = Date.now();

    if (debug) {
      debug.steps.push(`Search ID: ${searchId}`);
      debug.steps.push(`Destination: ${request.destination}`);
      debug.steps.push(`Origin pools: ${JSON.stringify(request.originPools)}`);
    }

    // Phase 1: Exploration (if destination is "ANY")
    let candidateDestinations: CandidateDestination[] = [];
    let phase1Duration = 0;

    if (request.destination === 'ANY' || !request.destination) {
      if (debug) debug.steps.push('Phase 1: Starting exploration');
      candidateDestinations = await this.phase1Exploration(request, debug);
      phase1Duration = Date.now() - phase1Start;
      if (debug) {
        debug.phase1 = {
          duration: phase1Duration,
          candidatesFound: candidateDestinations.length,
          candidates: candidateDestinations,
        };
        debug.steps.push(`Phase 1: Found ${candidateDestinations.length} candidates`);
      }
    } else {
      if (debug) debug.steps.push('Phase 1: Skipped (specific destination provided)');
    }

    // Phase 2: Deep search
    const phase2Start = Date.now();
    if (debug) debug.steps.push('Phase 2: Starting deep search');
    const itineraries = await this.phase2DeepSearch(request, candidateDestinations, debug);
    const phase2Duration = Date.now() - phase2Start;
    if (debug) {
      debug.phase2 = {
        duration: phase2Duration,
        itinerariesFound: itineraries.length,
      };
      debug.steps.push(`Phase 2: Found ${itineraries.length} raw itineraries`);
    }

    // Normalize
    if (debug) debug.steps.push('Normalizing itineraries');
    const normalized = this.normalizerService.normalize(itineraries);
    if (debug) {
      debug.steps.push(`After normalization: ${normalized.length} itineraries`);
      debug.normalizedCount = normalized.length;
    }

    // Filter
    if (debug) debug.steps.push('Applying filters');
    const constraints = { ...DEFAULT_CONSTRAINTS, ...request.constraints };
    if (debug) debug.steps.push(`Filters: ${JSON.stringify(constraints)}`);
    const filtered = this.filtersService.filter(normalized, constraints);
    if (debug) {
      debug.steps.push(`After filtering: ${filtered.length} itineraries`);
      debug.filteredCount = filtered.length;
    }

    // Add warnings
    const withWarnings = filtered.map(it => 
      this.filtersService.addWarnings(it, constraints)
    );

    // Rank
    if (debug) debug.steps.push('Ranking itineraries');
    const ranked = this.rankingService.rank(withWarnings);
    if (debug) debug.steps.push(`After ranking: ${ranked.length} itineraries`);

    // Bucket
    const buckets = this.rankingService.bucket(ranked);
    if (debug) {
      debug.steps.push(`Buckets: cheapest=${buckets.cheapest.length}, bestValue=${buckets.bestValue.length}, fastest=${buckets.fastest.length}`);
    }

    return {
      cheapest: buckets.cheapest,
      bestValue: buckets.bestValue,
      fastest: buckets.fastest,
      all: ranked,
      metadata: {
        searchId,
        totalResults: ranked.length,
        searchDuration: phase1Duration + phase2Duration,
        phase1Duration,
        phase2Duration,
        cached: false,
      },
    };
  }

  /**
   * Phase 1: Fast exploration to find candidate destinations
   */
  private async phase1Exploration(request: SearchRequest, debug?: any): Promise<CandidateDestination[]> {
    const origins = request.originPools.flatMap(pool => pool.airports);
    
    if (debug) debug.steps.push(`Phase 1: Origins extracted: ${origins.join(', ')}`);
    
    // Check cache
    const cacheKey = this.cacheService.generateExplorationKey(origins, request.dateRange);
    if (debug) debug.steps.push(`Phase 1: Cache key: ${cacheKey}`);
    
    const cached = await this.cacheService.get<CandidateDestination[]>(cacheKey);
    if (cached) {
      if (debug) debug.steps.push('Phase 1: Cache hit');
      return cached;
    }
    if (debug) debug.steps.push('Phase 1: Cache miss');

    // Run exploration search
    const maxCandidates = this.configService.explorationCandidates;
    if (debug) debug.steps.push(`Phase 1: Requesting ${maxCandidates} candidates from providers`);
    
    const candidates = await this.providersService.exploreDestinations(
      origins,
      request.dateRange,
      maxCandidates,
      debug,
    );

    if (debug) debug.steps.push(`Phase 1: Providers returned ${candidates.length} candidates`);

    // Cache results
    await this.cacheService.set(cacheKey, candidates, 3600); // 1 hour

    return candidates;
  }

  /**
   * Phase 2: Deep search for all origin-destination combinations
   */
  private async phase2DeepSearch(
    request: SearchRequest,
    candidateDestinations: CandidateDestination[],
    debug?: any,
  ): Promise<any[]> {
    const allItineraries: any[] = [];

    // Determine destinations to search
    const destinations = request.destination === 'ANY' || !request.destination
      ? candidateDestinations.map(c => c.destination)
      : [request.destination];

    // Get all origin airports
    const origins = request.originPools.flatMap(pool => pool.airports);

    if (debug) {
      debug.steps.push(`Phase 2: Searching ${origins.length} origins × ${destinations.length} destinations = ${origins.length * destinations.length} combinations`);
      debug.steps.push(`Phase 2: Origins: ${origins.join(', ')}`);
      debug.steps.push(`Phase 2: Destinations: ${destinations.join(', ')}`);
    }

    // Search all combinations
    const searchPromises: Promise<any>[] = [];
    let searchCount = 0;

    for (const destination of destinations) {
      for (const origin of origins) {
        searchCount++;
        // Create search request for this origin-destination pair
        const searchRequest: SearchRequest = {
          ...request,
          originPools: [{ country: 'single', airports: [origin] }],
          destination,
        };

        // Run search (with rate limiting consideration)
        searchPromises.push(
          this.providersService.searchAll(searchRequest, debug).catch(err => {
            const errorMsg = `Search failed for ${origin} -> ${destination}: ${err.message}`;
            console.error(errorMsg);
            if (debug) debug.errors.push({ origin, destination, error: err.message });
            return [];
          })
        );
      }
    }

    if (debug) debug.steps.push(`Phase 2: Executing ${searchCount} provider searches`);

    // Execute searches (consider batching for rate limiting)
    const results = await Promise.all(searchPromises);

    if (debug) debug.steps.push(`Phase 2: Received ${results.length} provider responses`);

    // Flatten results - searchAll returns ProviderResponse[]
    for (const providerResponses of results) {
      if (Array.isArray(providerResponses)) {
        for (const providerResponse of providerResponses) {
          if (debug && providerResponse) {
            debug.providerResults.push({
              provider: providerResponse.provider,
              itinerariesCount: providerResponse.itineraries?.length || 0,
            });
          }
          if (providerResponse?.itineraries) {
            allItineraries.push(...providerResponse.itineraries);
          }
        }
      }
    }

    if (debug) debug.steps.push(`Phase 2: Total raw itineraries collected: ${allItineraries.length}`);

    return allItineraries;
  }

  /**
   * Generate unique search ID
   */
  private generateSearchId(): string {
    return `search_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
}

