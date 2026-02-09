import { Injectable } from '@nestjs/common';
import { DashboardSearchRequest, SearchRequest, Itinerary, SearchResult } from '../../types';
import { ProvidersService } from '../providers/providers.service';
import { NormalizerService } from '../normalizer/normalizer.service';
import { FiltersService } from '../filters/filters.service';
import { RankingService } from '../ranking/ranking.service';
import { isSameCity, getCityForAirport, getAirportsForCity } from '../../utils/airport-city-mapping';

@Injectable()
export class DashboardSearchService {
  constructor(
    private readonly providersService: ProvidersService,
    private readonly normalizerService: NormalizerService,
    private readonly filtersService: FiltersService,
    private readonly rankingService: RankingService,
  ) {}

  /**
   * Dashboard search: Find cheapest routes for trips of various durations
   * User must be in destination on targetDate
   * Searches exhaustively for all possible departure/return combinations
   */
  async search(request: DashboardSearchRequest): Promise<SearchResult> {
    const searchId = `dashboard_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const debugInfo: any = {
      searchId,
      steps: [],
      errors: [],
      searchesPerformed: 0,
      totalItineraries: 0,
    };
    const overallStartTime = Date.now();

    debugInfo.steps.push('Dashboard search started');
    debugInfo.steps.push(`Target date: ${request.targetDate}`);
    debugInfo.steps.push(`Trip durations: ${request.minTripDays || 3} to ${request.maxTripDays || 14} days`);

    const targetDate = new Date(request.targetDate);
    const minDays = request.minTripDays || 3;
    const maxDays = request.maxTripDays || 14;
    const allItineraries: Itinerary[] = [];
    
    // Search strategy: prioritize by stops (0 stops first, then 1, then 2, etc.)
    // Start from 0 stops and go up to user's maxStops (default 3)
    const maxStopsToSearch = request.constraints?.maxStops || 3;

    // Helper functions for date manipulation
    const addDays = (date: Date, days: number): Date => {
      const result = new Date(date);
      result.setDate(result.getDate() + days);
      return result;
    };

    const formatDate = (date: Date): string => {
      return date.toISOString().split('T')[0];
    };

    const isBefore = (date1: Date, date2: Date): boolean => {
      return date1.getTime() < date2.getTime();
    };

    // Search strategy: Search by stops first (0, then 1, then 2)
    // This ensures we get direct flights first, then 1-stop, then 2-stop
    // Early stopping: if we find enough good results at lower stop counts, we can skip higher ones
    const MIN_RESULTS_FOR_EARLY_STOP = 50; // If we have 50+ results, we can stop searching higher stop counts
    let foundEnoughResults = false;
    
    for (let maxStops = 0; maxStops <= maxStopsToSearch && !foundEnoughResults; maxStops++) {
      debugInfo.steps.push(`\n=== Searching for ${maxStops === 0 ? 'direct' : `${maxStops}-stop`} flights ===`);
      
      // For each trip duration (3-14 days)
      for (let tripDays = minDays; tripDays <= maxDays && !foundEnoughResults; tripDays++) {
        debugInfo.steps.push(`  Searching ${tripDays}-day trips with max ${maxStops} stops`);

        // Calculate possible departure windows
        // Outbound must arrive before targetDate
        // Return must depart after targetDate
        // Total trip = returnDate - outboundDepartureDate = tripDays

        // Try multiple departure dates
        // For a tripDays trip ending on targetDate:
        // - Outbound can depart from (targetDate - tripDays - buffer) to (targetDate - 1)
        // - Outbound must arrive before targetDate
        // - Return can depart from (targetDate + 1) to (targetDate + buffer)
        // - Return arrival = outboundDeparture + tripDays

        const maxDaysBeforeTarget = tripDays + 7; // Allow up to 7 days before target for outbound
        const maxDaysAfterTarget = 3; // Allow up to 3 days after target for return

        // Generate departure date candidates
        const departureCandidates: Date[] = [];
        for (let i = 1; i <= maxDaysBeforeTarget; i++) {
          const candidateDate = addDays(targetDate, -i);
          if (isBefore(candidateDate, targetDate)) {
            departureCandidates.push(candidateDate);
          }
        }

        debugInfo.steps.push(`    Generated ${departureCandidates.length} departure date candidates`);

        // Search for each departure date
        for (const outboundDeparture of departureCandidates) {
        const outboundDepartureStr = formatDate(outboundDeparture);
        
        // Outbound: arrive before targetDate
        const outboundEndDate = addDays(targetDate, -1); // Latest arrival is day before target
        const outboundEndDateStr = formatDate(outboundEndDate);

        // Return: depart after targetDate
        const returnStartDate = addDays(targetDate, 1); // Earliest return departure is day after target
        const returnEndDate = addDays(outboundDeparture, tripDays); // Return arrival = departure + tripDays
        const returnStartDateStr = formatDate(returnStartDate);
        const returnEndDateStr = formatDate(returnEndDate);

          // Skip if return window is invalid
          if (isBefore(returnEndDate, returnStartDate)) {
            continue;
          }

          debugInfo.steps.push(`      Searching outbound: ${outboundDepartureStr} → ${outboundEndDateStr}`);
          debugInfo.steps.push(`      Searching return: ${returnStartDateStr} → ${returnEndDateStr}`);

          try {
            // Search outbound flights with current maxStops constraint
          const outboundRequest: SearchRequest = {
            originPools: [{ country: 'single', airports: [request.origin] }],
            destination: request.destination,
            dateRange: {
              startDate: outboundDepartureStr,
              endDate: outboundEndDateStr,
            },
            constraints: {
              ...request.constraints,
              maxStops, // Override with current search strategy
            },
          };

            const outboundResults = await this.providersService.searchAll(outboundRequest);
            debugInfo.searchesPerformed++;
            
            // CRITICAL: Filter outbound results by stops (Amadeus API doesn't support maxStops parameter)
            // We must filter results AFTER getting them from the API
            for (const response of outboundResults) {
              response.itineraries = response.itineraries.filter(it => (it.stops || 0) <= maxStops);
            }
            
            // Debug: Log outbound results
            const outboundCount = outboundResults.reduce((sum, r) => sum + r.itineraries.length, 0);
            if (outboundCount > 0) {
              debugInfo.steps.push(`      Outbound: Found ${outboundCount} flights from ${request.origin} to ${request.destination} (max ${maxStops} stops)`);
              // Log first result destination for debugging
              const firstOutbound = outboundResults[0]?.itineraries[0];
              if (firstOutbound) {
                const firstDest = firstOutbound.segments[firstOutbound.segments.length - 1]?.to;
                const firstStops = firstOutbound.stops || 0;
                debugInfo.steps.push(`      First outbound: arrives at ${firstDest} (expected: ${request.destination}), stops: ${firstStops}`);
              }
            } else {
              debugInfo.steps.push(`      Outbound: No flights found with ${maxStops} stops or fewer`);
            }

            // Search return flights with current maxStops constraint
            // For return: search from destination city (any airport) back to origin
            // Use the requested destination for return search (will be validated later)
            const returnOrigin = request.destination; // Use requested destination for return search
            const returnRequest: SearchRequest = {
              originPools: [{ country: 'single', airports: [returnOrigin] }], // Use actual destination airport
              destination: request.origin,
              dateRange: {
                startDate: returnStartDateStr,
                endDate: returnEndDateStr,
              },
              constraints: {
                ...request.constraints,
                maxStops, // Override with current search strategy
              },
            };

            const returnResults = await this.providersService.searchAll(returnRequest);
            debugInfo.searchesPerformed++;
            
            // CRITICAL: Filter return results by stops (Amadeus API doesn't support maxStops parameter)
            for (const response of returnResults) {
              response.itineraries = response.itineraries.filter(it => (it.stops || 0) <= maxStops);
            }
            
            // Debug: Log return results
            const returnCount = returnResults.reduce((sum, r) => sum + r.itineraries.length, 0);
            if (returnCount > 0) {
              debugInfo.steps.push(`      Return: Found ${returnCount} flights from ${request.destination} to ${request.origin} (max ${maxStops} stops)`);
            } else {
              debugInfo.steps.push(`      Return: No flights found with ${maxStops} stops or fewer`);
            }

            // Combine outbound + return into round-trip itineraries
            for (const outboundResponse of outboundResults) {
              for (const outboundItinerary of outboundResponse.itineraries) {
                // CRITICAL: Filter outbound by stops BEFORE combining
                // If user wants maxStops=0, only accept outbound flights with 0 stops
                if (maxStopsToSearch !== undefined && (outboundItinerary.stops || 0) > maxStopsToSearch) {
                  continue; // Skip this outbound - has too many stops
                }
                
                // Verify outbound arrives before target date
                const outboundArrival = outboundItinerary.segments[outboundItinerary.segments.length - 1]?.arrival;
                if (!outboundArrival) continue;
                const outboundArrivalDate = new Date(outboundArrival);
                if (outboundArrivalDate >= targetDate) continue; // Must arrive before target date

                // Find matching return flights
                for (const returnResponse of returnResults) {
                  for (const returnItinerary of returnResponse.itineraries) {
                    // CRITICAL: Filter return by stops BEFORE combining
                    // If user wants maxStops=0, only accept return flights with 0 stops
                    if (maxStopsToSearch !== undefined && (returnItinerary.stops || 0) > maxStopsToSearch) {
                      continue; // Skip this return - has too many stops
                    }
                    
                    // Verify return departs after target date
                    const returnDeparture = returnItinerary.segments[0]?.departure;
                    if (!returnDeparture) continue;
                    const returnDepartureDate = new Date(returnDeparture);
                    if (returnDepartureDate <= targetDate) continue; // Must depart after target date

                    // Calculate actual trip days
                    const actualTripDays = Math.ceil((returnDepartureDate.getTime() - outboundArrivalDate.getTime()) / (1000 * 60 * 60 * 24));

                    // Combine layovers properly
                    const allLayovers: number[] = [];
                    if (outboundItinerary.layovers && Array.isArray(outboundItinerary.layovers)) {
                      allLayovers.push(...outboundItinerary.layovers);
                    }
                    // Gap between outbound arrival and return departure is NOT a layover (it's time at destination)
                    if (returnItinerary.layovers && Array.isArray(returnItinerary.layovers)) {
                      allLayovers.push(...returnItinerary.layovers);
                    }

                    // Calculate total stops (sum of outbound and return stops)
                    // For maxStops=0: both must be 0, so total = 0+0 = 0
                    // For maxStops=1: both can be 0 or 1, so total = 0+0, 0+1, 1+0, or 1+1
                    const totalStops = (outboundItinerary.stops || 0) + (returnItinerary.stops || 0);
                    
                    // CRITICAL: Verify total stops doesn't exceed user's constraint
                    // This is a double-check (we already filtered individual legs above)
                    if (maxStopsToSearch !== undefined && totalStops > maxStopsToSearch) {
                      continue; // Skip this combination - total stops exceeds limit
                    }

                    // Get the actual destination (where outbound arrives)
                    // Use the last segment's destination - this is where the outbound flight actually lands
                    const actualDestination = outboundItinerary.segments[outboundItinerary.segments.length - 1]?.to || request.destination;
                    
                    // Verify the destination matches what user requested (checking city/airport relationship)
                    // MXP (Milan Malpensa) should match MIL (Milan city), CDG should match PAR, etc.
                    if (!isSameCity(actualDestination, request.destination)) {
                      debugInfo.steps.push(`      ⚠️ Destination mismatch: outbound arrives at ${actualDestination}, user requested ${request.destination} (not same city)`);
                    } else if (actualDestination !== request.destination) {
                      // Same city, different airport - this is OK, just log for info
                      debugInfo.steps.push(`      ✓ Destination match: ${actualDestination} is in ${getCityForAirport(request.destination)} (user requested ${request.destination})`);
                    }

                    // Create round-trip itinerary
                    // For round trips: origin -> destination -> origin (returns home)
                    const roundTrip: Itinerary = {
                      origin: outboundItinerary.origin,
                      destination: outboundItinerary.origin, // Round trip: always returns to origin
                      price: outboundItinerary.price + returnItinerary.price,
                      currency: outboundItinerary.currency || returnItinerary.currency || 'EUR',
                      totalDuration: outboundItinerary.totalDuration + returnItinerary.totalDuration,
                      stops: totalStops,
                      segments: [...outboundItinerary.segments, ...returnItinerary.segments],
                      layovers: allLayovers,
                      isProtected: outboundItinerary.isProtected && returnItinerary.isProtected,
                      isSelfTransfer: outboundItinerary.isSelfTransfer || returnItinerary.isSelfTransfer,
                      bookingUrl: '', // Would need to combine booking URLs
                      provider: outboundItinerary.provider || returnItinerary.provider,
                      metadata: {
                        tripDays: actualTripDays,
                        outboundDeparture: outboundDepartureStr,
                        outboundArrival: outboundArrival,
                        returnDeparture: returnDeparture,
                        returnArrival: returnItinerary.segments[returnItinerary.segments.length - 1]?.arrival,
                        targetDate: request.targetDate,
                        actualDestination: actualDestination, // Store where outbound actually arrives (user's destination)
                        requestedDestination: request.destination, // Store what user requested (no assumptions)
                      },
                    };

                    allItineraries.push(roundTrip);
                  }
                }
              }
            }

            // Check if we have enough results to stop early
            // Only stop early if we're searching for direct flights (maxStops=0) AND found enough results
            // Don't stop early if user specifically wants 0 stops - they want ALL direct flights
            if (allItineraries.length >= MIN_RESULTS_FOR_EARLY_STOP && maxStops === 0 && maxStopsToSearch > 0) {
              // If we found enough direct flights and user allows higher stops, we can stop
              foundEnoughResults = true;
              debugInfo.steps.push(`      Found ${allItineraries.length} itineraries - enough direct flights, stopping early`);
              break;
            }
            
            debugInfo.steps.push(`      Found ${allItineraries.length} total itineraries so far`);
          } catch (error: any) {
            debugInfo.errors.push({
              maxStops,
              tripDays,
              outboundDeparture: outboundDepartureStr,
              error: error.message,
            });
            console.error(`Dashboard search error for ${maxStops}-stop, ${tripDays}-day trip, departure ${outboundDepartureStr}:`, error);
          }
        }
      }
    }

    debugInfo.totalItineraries = allItineraries.length;
    debugInfo.steps.push(`\nTotal itineraries found: ${allItineraries.length}`);
    debugInfo.steps.push(`Total searches performed: ${debugInfo.searchesPerformed}`);

    // Normalize
    debugInfo.steps.push('Normalizing itineraries');
    const normalized = this.normalizerService.normalize(allItineraries);
    debugInfo.steps.push(`Normalized: ${normalized.length} itineraries`);

    // Filter - use user-provided constraints or sensible defaults
    debugInfo.steps.push('Filtering itineraries');
    const constraints = {
      maxLayoverHours: request.constraints?.maxLayoverHours || 24, // Default 24 hours
      minLayoverHours: request.constraints?.minLayoverHours || 0.5, // Default 0.5 hours
      maxStops: request.constraints?.maxStops || 3, // Default 3 stops
      allowSelfTransfer: request.constraints?.allowSelfTransfer ?? true, // Default to true for dashboard
      baggage: request.constraints?.baggage || 'cabin',
    };
    const filtered = this.filtersService.filter(normalized, constraints);
    debugInfo.steps.push(`Filtered: ${filtered.length} itineraries (removed ${normalized.length - filtered.length} based on constraints)`);

    // Add warnings
    const withWarnings = filtered.map(it => 
      this.filtersService.addWarnings(it, constraints)
    );

    // Rank
    debugInfo.steps.push('Ranking itineraries');
    const ranked = this.rankingService.rank(withWarnings);
    debugInfo.steps.push(`Ranked: ${ranked.length} itineraries`);

    // Deduplicate: Remove identical itineraries (same origin, destination, price, dates)
    debugInfo.steps.push('Deduplicating itineraries');
    const uniqueItineraries = this.deduplicateItineraries(ranked);
    debugInfo.steps.push(`After deduplication: ${uniqueItineraries.length} unique itineraries`);

    // Take top 15 cheapest (after deduplication)
    const top15 = uniqueItineraries.slice(0, 15);
    debugInfo.steps.push(`Selected top 15 cheapest: ${top15.length} itineraries`);

    // Bucket (for consistency with regular search)
    const buckets = this.rankingService.bucket(top15);

    const totalSearchDuration = Date.now() - overallStartTime;
    debugInfo.steps.push(`Dashboard search completed in ${totalSearchDuration}ms`);

    return {
      cheapest: buckets.cheapest,
      bestValue: buckets.bestValue,
      fastest: buckets.fastest,
      all: top15,
      metadata: {
        searchId,
        totalResults: top15.length,
        searchDuration: totalSearchDuration,
        cached: false,
        debug: debugInfo,
      },
    };
  }

  /**
   * Remove duplicate itineraries
   * Two itineraries are considered duplicates if they have:
   * - Same origin and destination
   * - Same price (within 1 currency unit)
   * - Same first departure date
   * - Same last arrival date
   */
  private deduplicateItineraries(itineraries: Itinerary[]): Itinerary[] {
    const seen = new Set<string>();
    const unique: Itinerary[] = [];

    for (const itinerary of itineraries) {
      // Create a unique key based on route, price, and key dates
      const firstDeparture = itinerary.segments[0]?.departure?.split('T')[0] || '';
      const lastArrival = itinerary.segments[itinerary.segments.length - 1]?.arrival?.split('T')[0] || '';
      const priceKey = Math.round(itinerary.price);
      const key = `${itinerary.origin}-${itinerary.destination}-${priceKey}-${firstDeparture}-${lastArrival}-${itinerary.stops}`;

      if (!seen.has(key)) {
        seen.add(key);
        unique.push(itinerary);
      }
    }

    return unique;
  }
}

