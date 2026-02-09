import { SearchRequest, Itinerary } from '../../types';

/**
 * Base provider interface
 */
export abstract class BaseProvider {
  abstract readonly name: string;

  /**
   * Perform a full search
   */
  abstract search(request: SearchRequest): Promise<{ provider: string; itineraries: Itinerary[]; rawData?: any }>;

  /**
   * Fast exploration search for candidate destinations
   */
  abstract exploreDestinations(
    origins: string[],
    dateRange: any,
    maxResults: number,
  ): Promise<any[]>;

  /**
   * Check if provider is configured and available
   */
  abstract isAvailable(): boolean;
}

