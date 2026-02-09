import { Injectable } from '@nestjs/common';
import { GoogleSearchRequest, SearchRequest, Itinerary, SearchResult } from '../../types';
import { ProvidersService } from '../providers/providers.service';
import { NormalizerService } from '../normalizer/normalizer.service';
import { FiltersService } from '../filters/filters.service';
import { RankingService } from '../ranking/ranking.service';
import { isSameCity } from '../../utils/airport-city-mapping';

/**
 * Google-style simple search service
 * Direct, straightforward search - no complex logic, just search what user asks for
 */
@Injectable()
export class GoogleSearchService {
  constructor(
    private readonly providersService: ProvidersService,
    private readonly normalizerService: NormalizerService,
    private readonly filtersService: FiltersService,
    private readonly rankingService: RankingService,
  ) {}

  /**
   * Simple Google-style search
   * Respects user input exactly - no multi-origin, no flexible dates, no complex logic
   */
  async search(request: GoogleSearchRequest): Promise<SearchResult> {
    const startTime = Date.now();
    const searchId = `google_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    console.log('Google search request:', {
      origin: request.origin,
      destination: request.destination,
      departureDate: request.departureDate,
      returnDate: request.returnDate,
      tripType: request.tripType,
    });

    try {
      let allItineraries: Itinerary[] = [];

      // For round trips, try to use Amadeus's built-in round-trip search first
      if (request.tripType === 'round-trip' && request.returnDate) {
        // Use Amadeus round-trip search (single API call)
        const roundTripRequest: SearchRequest = {
          originPools: [{ country: 'single', airports: [request.origin] }],
          destination: request.destination,
          dateRange: {
            startDate: request.departureDate,
            endDate: request.returnDate, // Amadeus will handle round-trip
          },
          constraints: {
            maxStops: request.maxStops ?? 3,
            allowSelfTransfer: true,
            maxLayoverHours: 24,
            minLayoverHours: 0.5,
          },
        };

        console.log('Searching round trip with Amadeus...');
        const roundTripResults = await this.providersService.searchAll(roundTripRequest);
        
        // Collect round-trip itineraries from Amadeus
        for (const providerResult of roundTripResults) {
          console.log(`Provider ${providerResult.provider} returned ${providerResult.itineraries.length} itineraries`);
          allItineraries.push(...providerResult.itineraries);
        }

        // If no results from round-trip search, fall back to separate searches
        if (allItineraries.length === 0) {
          console.log('No round-trip results, trying separate outbound/return searches...');
          
          // Search outbound
          const outboundRequest: SearchRequest = {
            originPools: [{ country: 'single', airports: [request.origin] }],
            destination: request.destination,
            dateRange: {
              startDate: request.departureDate,
              endDate: request.departureDate,
            },
            constraints: {
              maxStops: request.maxStops ?? 3,
              allowSelfTransfer: true,
              maxLayoverHours: 24,
              minLayoverHours: 0.5,
            },
          };

          const outboundResults = await this.providersService.searchAll(outboundRequest);
          const outboundItineraries: Itinerary[] = [];
          for (const providerResult of outboundResults) {
            outboundItineraries.push(...providerResult.itineraries);
          }
          console.log(`Found ${outboundItineraries.length} outbound flights`);

          // Search return
          const returnRequest: SearchRequest = {
            originPools: [{ country: 'single', airports: [request.destination] }],
            destination: request.origin,
            dateRange: {
              startDate: request.returnDate,
              endDate: request.returnDate,
            },
            constraints: {
              maxStops: request.maxStops ?? 3,
              allowSelfTransfer: true,
              maxLayoverHours: 24,
              minLayoverHours: 0.5,
            },
          };

          const returnResults = await this.providersService.searchAll(returnRequest);
          const returnItineraries: Itinerary[] = [];
          for (const providerResult of returnResults) {
            returnItineraries.push(...providerResult.itineraries);
          }
          console.log(`Found ${returnItineraries.length} return flights`);

          // Combine outbound and return flights
          for (const outbound of outboundItineraries) {
            for (const returnFlight of returnItineraries) {
              // Validate: return flight should depart after outbound arrives
              const outboundArrival = new Date(outbound.segments[outbound.segments.length - 1]?.arrival);
              const returnDeparture = new Date(returnFlight.segments[0]?.departure);

              if (returnDeparture >= outboundArrival) {
                // Combine into round trip
                const roundTrip: Itinerary = {
                  id: `${outbound.id || 'outbound'}_${returnFlight.id || 'return'}`,
                  origin: outbound.origin,
                  destination: outbound.origin, // Round trip returns to origin
                  price: outbound.price + returnFlight.price,
                  currency: outbound.currency,
                  totalDuration: outbound.totalDuration + returnFlight.totalDuration,
                  stops: outbound.stops + returnFlight.stops,
                  segments: [...outbound.segments, ...returnFlight.segments],
                  layovers: [...outbound.layovers, ...returnFlight.layovers],
                  isProtected: outbound.isProtected && returnFlight.isProtected,
                  isSelfTransfer: outbound.isSelfTransfer || returnFlight.isSelfTransfer,
                  bookingUrl: '',
                  provider: outbound.provider,
                  metadata: {
                    ...outbound.metadata,
                    tripType: 'round-trip',
                    outboundId: outbound.id,
                    returnId: returnFlight.id,
                    actualDestination: outbound.destination,
                  },
                };

                allItineraries.push(roundTrip);
              }
            }
          }
          console.log(`Combined into ${allItineraries.length} round-trip itineraries`);
        }
      } else {
        // One-way search
        const searchRequest: SearchRequest = {
          originPools: [{ country: 'single', airports: [request.origin] }],
          destination: request.destination,
          dateRange: {
            startDate: request.departureDate,
            endDate: request.departureDate,
          },
          constraints: {
            maxStops: request.maxStops ?? 3,
            allowSelfTransfer: true,
            maxLayoverHours: 24,
            minLayoverHours: 0.5,
          },
        };

        console.log('Searching one-way...');
        const outboundResults = await this.providersService.searchAll(searchRequest);
        
        // Collect outbound itineraries
        for (const providerResult of outboundResults) {
          console.log(`Provider ${providerResult.provider} returned ${providerResult.itineraries.length} itineraries`);
          allItineraries.push(...providerResult.itineraries);
        }
      }

      // Mark trip type in metadata
      allItineraries = allItineraries.map(it => ({
        ...it,
        metadata: {
          ...it.metadata,
          tripType: request.tripType,
        },
      }));

      console.log(`Total itineraries before normalization: ${allItineraries.length}`);

      // Normalize all itineraries
      const normalized = this.normalizerService.normalize(allItineraries);
      console.log(`After normalization: ${normalized.length} itineraries`);

      // Filter: Remove invalid itineraries
      // Use VERY lenient filters for Google-style search - only filter truly broken data
      const filtered = this.filtersService.filter(normalized, {
        maxStops: request.maxStops ?? 10, // Very lenient
        maxLayoverHours: 168, // Allow up to 7 days (for round trips, the trip duration is in layovers)
        minLayoverHours: 0.05, // Very short minimum (3 minutes) - only filter impossible connections
        allowSelfTransfer: true,
      });
      console.log(`After filtering: ${filtered.length} itineraries`);
      
      // Log airlines after filtering
      const airlinesAfterFilter = new Set<string>();
      filtered.forEach(it => it.segments.forEach(seg => airlinesAfterFilter.add(seg.airline)));
      console.log(`✈️ Airlines after filtering: ${Array.from(airlinesAfterFilter).sort().join(', ')} (${airlinesAfterFilter.size} total)`);

      // Validate destination matches (with city/airport mapping)
      const destinationValidated = filtered.filter(it => {
        if (!request.destination) return true;
        // For round trips, check the actual destination (where outbound arrives)
        // For one-way, check the final destination
        const actualDest = it.metadata?.actualDestination || it.destination;
        const finalSegmentDest = it.segments[it.segments.length - 1]?.to;
        const destinationToCheck = actualDest || finalSegmentDest;
        return isSameCity(destinationToCheck, request.destination);
      });
      console.log(`After destination validation: ${destinationValidated.length} itineraries`);

      // Sort by price (Google Flights default)
      const sorted = destinationValidated.sort((a, b) => a.price - b.price);

      // Log unique airlines in final results
      const finalAirlines = new Set<string>();
      sorted.forEach(it => {
        it.segments.forEach(seg => finalAirlines.add(seg.airline));
      });
      console.log(`✈️ Airlines in final results: ${Array.from(finalAirlines).sort().join(', ')} (${finalAirlines.size} total)`);

      // Take top results (Google Flights shows many results)
      const topResults = sorted.slice(0, 100);
      console.log(`Final results: ${topResults.length} itineraries`);

      // Create result buckets (Google Flights style: sorted by price)
      return {
        cheapest: topResults.slice(0, 10),
        bestValue: topResults.slice(0, 10), // Same as cheapest for simplicity
        fastest: sorted.sort((a, b) => a.totalDuration - b.totalDuration).slice(0, 10),
        all: topResults,
        metadata: {
          searchId,
          totalResults: topResults.length,
          searchDuration: Date.now() - startTime,
          cached: false,
        },
      };
    } catch (error) {
      console.error('Google search error:', error);
      return {
        cheapest: [],
        bestValue: [],
        fastest: [],
        all: [],
        metadata: {
          searchId,
          totalResults: 0,
          searchDuration: Date.now() - startTime,
          cached: false,
        },
      };
    }
  }
}

