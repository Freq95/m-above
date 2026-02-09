import { Injectable } from '@nestjs/common';
import { AmadeusProvider } from './amadeus.provider';
import { MockProvider } from './mock.provider';
import { SearchRequest, ProviderResponse } from '../../types';

@Injectable()
export class ProvidersService {
  constructor(
    private readonly amadeusProvider: AmadeusProvider,
    private readonly mockProvider: MockProvider,
  ) {}

  /**
   * Get all available providers
   */
  getProviders(): string[] {
    return ['amadeus', 'mock'];
  }

  /**
   * Search across all providers
   */
  async searchAll(request: SearchRequest, debug?: any): Promise<ProviderResponse[]> {
    const results: ProviderResponse[] = [];

    if (debug) {
      debug.steps.push('Providers: Checking availability');
      const amadeusAvailable = this.amadeusProvider.isAvailable();
      const mockAvailable = this.mockProvider.isAvailable();
      debug.steps.push(`Amadeus available: ${amadeusAvailable}${!amadeusAvailable ? ' (API credentials not configured)' : ''}`);
      debug.steps.push(`Mock available: ${mockAvailable} (Always available for testing)`);
      
      if (!amadeusAvailable) {
        debug.steps.push('⚠️ WARNING: Amadeus API not configured. Using Mock provider for testing.');
        debug.steps.push('   To get real data: Add AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET to backend/.env');
        debug.steps.push('   See API_SETUP.md for instructions');
        debug.steps.push('   Get credentials at: https://developers.amadeus.com/');
      }
    }

    // Run providers in parallel
    const promises: Promise<ProviderResponse>[] = [];
    
    // Add Amadeus if available
    if (this.amadeusProvider.isAvailable()) {
      promises.push(
        this.amadeusProvider.search(request).catch((err) => {
          const errorMsg = `Amadeus search failed: ${err.message}`;
          console.error(errorMsg);
          if (debug) debug.errors.push({ provider: 'amadeus', error: err.message });
          return { provider: 'amadeus', itineraries: [], rawData: null };
        })
      );
    }
    
    // Only use mock provider if explicitly enabled (for testing without API keys)
    // Production should use real providers only
    if (promises.length === 0 && process.env.ENABLE_MOCK_PROVIDER === 'true') {
      if (debug) {
        debug.steps.push('⚠️ No real providers available. Using Mock provider (ENABLE_MOCK_PROVIDER=true).');
        debug.steps.push('   For production: Configure AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET');
      }
      promises.push(
        this.mockProvider.search(request).catch((err) => {
          const errorMsg = `Mock search failed: ${err.message}`;
          console.error(errorMsg);
          if (debug) debug.errors.push({ provider: 'mock', error: err.message });
          return { provider: 'mock', itineraries: [], rawData: null };
        })
      );
    } else if (promises.length === 0) {
      if (debug) {
        debug.steps.push('❌ ERROR: No providers available!');
        debug.steps.push('   Configure AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET in backend/.env');
        debug.steps.push('   Or set ENABLE_MOCK_PROVIDER=true for testing without API keys');
      }
    }

    if (debug) debug.steps.push('Providers: Executing searches in parallel');
    const providerResults = await Promise.all(promises);
    
    if (debug) {
      providerResults.forEach(result => {
        debug.steps.push(`Provider ${result.provider}: returned ${result.itineraries.length} itineraries`);
      });
    }
    
    results.push(...providerResults);

    return results;
  }

  /**
   * Fast exploration search (cheap queries)
   */
  async exploreDestinations(
    origins: string[],
    dateRange: any,
    maxResults: number = 30,
    debug?: any,
  ): Promise<any[]> {
    const amadeusAvailable = this.amadeusProvider.isAvailable();
    const mockAvailable = this.mockProvider.isAvailable();
    
    if (debug) {
      debug.steps.push(`Exploration: Checking providers`);
      debug.steps.push(`  Amadeus available: ${amadeusAvailable}`);
      debug.steps.push(`  Mock available: ${mockAvailable}`);
    }
    
    // Use Amadeus if available
    if (amadeusAvailable) {
      if (debug) debug.steps.push(`Exploration: Using Amadeus Flight Inspiration Search API`);
      const results = await this.amadeusProvider.exploreDestinations(origins, dateRange, maxResults);
      if (debug) debug.steps.push(`Exploration: Amadeus returned ${results.length} candidates`);
      return results;
    }
    
    // Only use mock if explicitly enabled
    if (process.env.ENABLE_MOCK_PROVIDER === 'true' && mockAvailable) {
      if (debug) {
        debug.steps.push(`Exploration: Using Mock provider (ENABLE_MOCK_PROVIDER=true)`);
        debug.steps.push(`Exploration: Requesting ${maxResults} candidates`);
      }
      const results = await this.mockProvider.exploreDestinations(origins, dateRange, maxResults);
      if (debug) debug.steps.push(`Exploration: Mock returned ${results.length} candidates`);
      return results;
    }
    
    if (debug) debug.steps.push('⚠️ No exploration providers available. Configure Amadeus API credentials.');
    return [];
  }

  /**
   * Search locations for autocomplete
   */
  async searchLocations(query: string, maxResults: number = 10): Promise<any[]> {
    // Try Amadeus first if available
    if (this.amadeusProvider.isAvailable()) {
      return await this.amadeusProvider.searchLocations(query, maxResults);
    }
    
    // Fallback: return empty (no mock needed for locations)
    return [];
  }
}

