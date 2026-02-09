import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { BaseProvider } from './base.provider';
import { SearchRequest, Itinerary, FlightSegment, CandidateDestination } from '../../types';
import { AppConfigService } from '../config/config.service';
import { getAirportsForCity, normalizeDestinationToCity } from '../../utils/airport-city-mapping';

@Injectable()
export class AmadeusProvider extends BaseProvider {
  readonly name = 'amadeus';
  private accessToken: string | null = null;
  private tokenExpiry: Date | null = null;

  constructor(private configService: AppConfigService) {
    super();
  }

  isAvailable(): boolean {
    const config = this.configService.amadeusConfig;
    return !!(config.clientId && config.clientSecret);
  }

  /**
   * Get OAuth access token
   */
  private async getAccessToken(): Promise<string> {
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return this.accessToken;
    }

    const config = this.configService.amadeusConfig;
    if (!config.clientId || !config.clientSecret) {
      throw new Error('Amadeus credentials not configured');
    }

    try {
      // Amadeus OAuth2 token endpoint
      // https://developers.amadeus.com/self-service/apis-docs/guides/developer-guides/quick-start/#creating-the-request
      const response = await axios.post(
        `${config.baseUrl}/v1/security/oauth2/token`,
        `grant_type=client_credentials&client_id=${config.clientId}&client_secret=${config.clientSecret}`,
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      this.accessToken = response.data.access_token || '';
      const expiresIn = response.data.expires_in || 1800; // default 30 min
      this.tokenExpiry = new Date(Date.now() + (expiresIn - 60) * 1000); // refresh 1 min early

      if (!this.accessToken) {
        throw new Error('Amadeus access token missing in response');
      }

      console.log('✅ Amadeus OAuth token obtained successfully');
      console.log(`Token expires in: ${expiresIn} seconds`);
      return this.accessToken;
    } catch (error) {
      console.error('Failed to get Amadeus access token:', error);
      throw error;
    }
  }

  async search(request: SearchRequest): Promise<{ provider: string; itineraries: Itinerary[]; rawData?: any }> {
    if (!this.isAvailable()) {
      return { provider: this.name, itineraries: [], rawData: null };
    }

    try {
      const token = await this.getAccessToken();
      
      // Extract all origin airports
      const origins = request.originPools.flatMap(pool => pool.airports);
      
      // Amadeus Flight Offers Search API
      // https://developers.amadeus.com/self-service/category/air/api-doc/flight-offers-search
      const searchParams: any = {
        originLocationCode: origins[0], // Use first origin for now
        departureDate: request.dateRange.startDate,
        adults: 1,
        max: 250,
      };

      // Add destination if not "ANY"
      if (request.destination && request.destination !== 'ANY') {
        searchParams.destinationLocationCode = request.destination;
      }

      // Add return date if provided
      if (request.dateRange.endDate) {
        searchParams.returnDate = request.dateRange.endDate;
      }

      // Make API call
      const response = await axios.get(`${this.configService.amadeusConfig.baseUrl}/v2/shopping/flight-offers`, {
        params: searchParams,
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('Amadeus Flight Offers Search response:', {
        status: response.status,
        offersCount: response.data?.data?.length || 0,
        meta: response.data?.meta,
      });

      const rawData = response.data;
      const itineraries = this.normalizeAmadeusResponse(rawData, request);
      
      // Log unique airlines found
      const uniqueAirlines = new Set<string>();
      itineraries.forEach(it => {
        it.segments.forEach(seg => uniqueAirlines.add(seg.airline));
      });
      console.log(`Amadeus normalized ${itineraries.length} itineraries`);
      console.log(`✈️ Unique airlines found: ${Array.from(uniqueAirlines).sort().join(', ')} (${uniqueAirlines.size} total)`);

      return {
        provider: this.name,
        itineraries,
        rawData,
      };
    } catch (error: any) {
      console.error('Amadeus search error:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        url: error.config?.url,
        params: error.config?.params,
      });
      return { provider: this.name, itineraries: [], rawData: null };
    }
  }

  async exploreDestinations(
    origins: string[],
    dateRange: any,
    maxResults: number,
  ): Promise<any[]> {
    if (!this.isAvailable()) {
      return [];
    }

    try {
      const token = await this.getAccessToken();
      
      // Amadeus Flight Inspiration Search API
      // https://developers.amadeus.com/self-service/category/air/api-doc/flight-inspiration-search
      // According to docs example, only origin is required, maxPrice is optional
      // departureDate might cause 500 errors in test environment
      const params: any = {
        origin: origins[0], // Use first origin - required
      };

      // Don't include departureDate - test environment seems to have issues with it
      // The API will return destinations for any available date
      
      // Optional: Add maxPrice to filter results (as shown in docs example)
      // params.maxPrice = 500;
      
      console.log('🔍 Amadeus Flight Inspiration Search params:', params);

      const response = await axios.get(`${this.configService.amadeusConfig.baseUrl}/v1/shopping/flight-destinations`, {
        params,
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('✅ Amadeus Flight Inspiration Search - SUCCESS');
      console.log('Response status:', response.status);
      console.log('Response data count:', response.data?.data?.length || 0);
      console.log('Full response:', JSON.stringify(response.data, null, 2));
      
      if (response.data?.data?.length === 0) {
        console.log('⚠️ No destinations found. This is normal for:');
        console.log('   - Small airports (try PAR, NYC, LON instead)');
        console.log('   - Test environment has limited data');
        console.log('   - Specific date ranges may have no results');
      }

      // Transform Amadeus response to CandidateDestination format
      // Response structure: { data: [{ type, origin, destination, departureDate, returnDate, price: { total, currency } }] }
      const candidates: any[] = [];
      if (response.data?.data && Array.isArray(response.data.data)) {
        console.log(`Processing ${response.data.data.length} destinations from Amadeus`);
        for (const item of response.data.data.slice(0, maxResults)) {
          candidates.push({
            destination: item.destination,
            minPrice: parseFloat(item.price?.total || '0'),
            currency: item.price?.currency || 'EUR', // Amadeus test usually returns EUR
            sampleItinerary: {
              origin: item.origin,
              destination: item.destination,
              departureDate: item.departureDate,
              returnDate: item.returnDate,
            },
          });
        }
        console.log(`✅ Converted ${candidates.length} destinations to candidates`);
      } else {
        console.log('⚠️ Unexpected response structure:', JSON.stringify(response.data, null, 2));
      }

      return candidates;
    } catch (error: any) {
      console.error('❌ Amadeus exploration error:', {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        url: error.config?.url,
        params: error.config?.params,
      });
      
      // Log full error details
      if (error.response?.data?.errors) {
        console.error('Amadeus API errors:', JSON.stringify(error.response.data.errors, null, 2));
      }
      
      return [];
    }
  }

  /**
   * Normalize Amadeus API response to Itinerary format
   */
  private normalizeAmadeusResponse(rawData: any, request: SearchRequest): Itinerary[] {
    const itineraries: Itinerary[] = [];

    if (!rawData?.data || !Array.isArray(rawData.data)) {
      console.log('⚠️ Amadeus response has no data array:', rawData);
      return itineraries;
    }

    console.log(`📦 Processing ${rawData.data.length} offers from Amadeus`);
    
    // Log unique airlines in raw response
    const rawAirlines = new Set<string>();
    const airlineCounts: Record<string, number> = {};
    rawData.data.forEach((offer: any) => {
      if (offer.itineraries) {
        offer.itineraries.forEach((it: any) => {
          if (it.segments) {
            it.segments.forEach((seg: any) => {
              if (seg.carrierCode) {
                rawAirlines.add(seg.carrierCode);
                airlineCounts[seg.carrierCode] = (airlineCounts[seg.carrierCode] || 0) + 1;
              }
            });
          }
        });
      }
    });
    console.log(`✈️ Airlines in raw Amadeus response: ${Array.from(rawAirlines).sort().join(', ')} (${rawAirlines.size} total)`);
    console.log(`📊 Airline counts:`, airlineCounts);
    
    // Check for common low-cost carriers
    const lowCostCarriers = ['U2', 'FR', 'W6', 'VY', 'PC', 'FZ', 'G9', 'EZY'];
    const missingLowCost = lowCostCarriers.filter(code => !rawAirlines.has(code));
    if (missingLowCost.length > 0) {
      console.log(`⚠️ Low-cost carriers NOT in Amadeus response: ${missingLowCost.join(', ')}`);
      console.log(`   (This is normal for Amadeus test environment - it has limited airline data)`);
      console.log(`   (easyJet=U2, Ryanair=FR, Wizz Air=W6, etc. may not be available in test data)`);
    }
    
    // Log first offer structure for debugging
    if (rawData.data.length > 0) {
      console.log('🔍 First offer structure:', JSON.stringify(rawData.data[0], null, 2).substring(0, 1000));
    }

    // Sample a few offers to see airline distribution
    const airlineSample: Record<string, number> = {};
    const sampleSize = Math.min(10, rawData.data.length);
    for (let i = 0; i < sampleSize; i++) {
      const offer = rawData.data[i];
      if (offer.itineraries?.[0]?.segments?.[0]?.carrierCode) {
        const airline = offer.itineraries[0].segments[0].carrierCode;
        airlineSample[airline] = (airlineSample[airline] || 0) + 1;
      }
    }
    console.log(`📊 Airline distribution in first ${sampleSize} offers:`, airlineSample);

    for (let offerIndex = 0; offerIndex < rawData.data.length; offerIndex++) {
      const offer = rawData.data[offerIndex];
      try {
        const segments: FlightSegment[] = [];
        let totalDuration = 0;
        const layovers: number[] = [];

        // Amadeus can return multiple itineraries in an offer (for round trips)
        // Each itinerary represents one leg (outbound or return)
        // We need to combine all itineraries into one flight path
        if (offer.itineraries && Array.isArray(offer.itineraries)) {
          // Process all itineraries (outbound + return for round trips)
          for (let itIndex = 0; itIndex < offer.itineraries.length; itIndex++) {
            const itinerary = offer.itineraries[itIndex];
            const segmentsData = itinerary.segments || [];

            if (segmentsData.length === 0) {
              console.log(`⚠️ Offer ${offerIndex}, itinerary ${itIndex} has no segments`);
              continue;
            }

            for (let i = 0; i < segmentsData.length; i++) {
              const seg = segmentsData[i];
              
              // Validate segment structure
              if (!seg.departure || !seg.arrival || !seg.departure.iataCode || !seg.arrival.iataCode) {
                console.log(`⚠️ Offer ${offerIndex}, itinerary ${itIndex}, segment ${i} has invalid structure:`, seg);
                continue;
              }

              const segment: FlightSegment = {
                from: seg.departure.iataCode,
                to: seg.arrival.iataCode,
                departure: seg.departure.at,
                arrival: seg.arrival.at,
                airline: seg.carrierCode || 'UNKNOWN',
                flightNumber: `${seg.carrierCode || 'XX'}${seg.number || ''}`,
                duration: this.calculateDuration(seg.departure.at, seg.arrival.at),
              };
              segments.push(segment);
              totalDuration += segment.duration;

              // Calculate layover between segments
              if (i < segmentsData.length - 1) {
                const nextSeg = segmentsData[i + 1];
                if (nextSeg.departure && nextSeg.departure.at) {
                  const layoverHours = this.calculateLayoverHours(seg.arrival.at, nextSeg.departure.at);
                  layovers.push(layoverHours);
                }
              }
            }

            // If there are multiple itineraries (round trip), calculate layover between them
            if (itIndex < offer.itineraries.length - 1) {
              const nextItinerary = offer.itineraries[itIndex + 1];
              if (nextItinerary.segments && nextItinerary.segments.length > 0) {
                const lastSegment = segmentsData[segmentsData.length - 1];
                const firstNextSegment = nextItinerary.segments[0];
                if (lastSegment.arrival && firstNextSegment.departure) {
                  const layoverHours = this.calculateLayoverHours(
                    lastSegment.arrival.at,
                    firstNextSegment.departure.at
                  );
                  layovers.push(layoverHours);
                }
              }
            }
          }
        } else {
          console.log(`⚠️ Offer ${offerIndex} has no itineraries array:`, Object.keys(offer));
          continue;
        }

        if (segments.length === 0) {
          console.log(`⚠️ Offer ${offerIndex} resulted in 0 segments after processing`);
          continue;
        }

        // Get final destination from last segment
        const finalDestination = segments[segments.length - 1]?.to || '';
        
        // If user searched by city code (e.g., MIL) but flight arrives at airport (e.g., MXP)
        // Keep the airport code in the itinerary, but validate it matches the requested city
        const requestedDest = request.destination?.toUpperCase() || '';
        
        // For round trips, the final destination might be the origin (return trip)
        // So we need to check the actual destination (where outbound arrives)
        let actualDestination = finalDestination;
        if (offer.itineraries && offer.itineraries.length > 0) {
          // For round trips, the first itinerary's last segment is the actual destination
          const firstItinerary = offer.itineraries[0];
          if (firstItinerary.segments && firstItinerary.segments.length > 0) {
            actualDestination = firstItinerary.segments[firstItinerary.segments.length - 1]?.arrival?.iataCode || finalDestination;
          }
        }
        
        const normalizedRequested = normalizeDestinationToCity(requestedDest);
        const normalizedActual = normalizeDestinationToCity(actualDestination);
        
        // If they match (same city), the itinerary is valid
        // Otherwise, filter it out if destination doesn't match
        const isValidDestination = !requestedDest || requestedDest === 'ANY' || 
          normalizedRequested === normalizedActual || 
          actualDestination.toUpperCase() === requestedDest.toUpperCase();

        if (!isValidDestination) {
          // Skip this itinerary - destination doesn't match
          console.log(`⚠️ Offer ${offerIndex} destination mismatch: ${actualDestination} vs ${requestedDest}`);
          continue;
        }

        const itinerary: Itinerary = {
          id: `amadeus_${offerIndex}_${Date.now()}`,
          origin: segments[0]?.from || '',
          destination: actualDestination || finalDestination, // Use actual destination
          price: parseFloat(offer.price?.total || '0'),
          currency: offer.price?.currency || 'USD',
          totalDuration,
          stops: Math.max(0, segments.length - 1),
          segments,
          layovers,
          isProtected: this.detectProtectedConnection(segments),
          isSelfTransfer: this.detectSelfTransfer(segments),
          bookingUrl: '', // Amadeus doesn't provide direct booking URLs
          provider: this.name,
          metadata: {
            actualDestination: actualDestination,
            requestedDestination: requestedDest,
            isRoundTrip: offer.itineraries && offer.itineraries.length > 1,
          },
        };

        itineraries.push(itinerary);
      } catch (error) {
        console.error(`❌ Error normalizing Amadeus offer ${offerIndex}:`, error);
        if (error instanceof Error) {
          console.error('Error stack:', error.stack);
        }
      }
    }

    console.log(`✅ Successfully normalized ${itineraries.length} itineraries from ${rawData.data.length} offers`);

    return itineraries;
  }

  private calculateDuration(departure: string, arrival: string): number {
    const dep = new Date(departure);
    const arr = new Date(arrival);
    return Math.round((arr.getTime() - dep.getTime()) / (1000 * 60));
  }

  private calculateLayoverHours(arrival: string, nextDeparture: string): number {
    const arr = new Date(arrival);
    const dep = new Date(nextDeparture);
    return (dep.getTime() - arr.getTime()) / (1000 * 60 * 60);
  }

  private detectProtectedConnection(segments: FlightSegment[]): boolean {
    // Amadeus typically marks protected connections in the response
    // For now, assume all connections are protected if same ticket
    return segments.length > 1;
  }

  private detectSelfTransfer(segments: FlightSegment[]): boolean {
    // Self-transfer detection logic
    // Check if segments are on different tickets/carriers
    if (segments.length <= 1) return false;
    
    // Simplified: if different carriers and long layover, likely self-transfer
    const carriers = new Set(segments.map(s => s.airline));
    return carriers.size > 1;
  }

  /**
   * Search locations (airports, cities) using Amadeus Locations API
   * Used for autocomplete/search suggestions
   * https://developers.amadeus.com/self-service/category/air/api-doc/airport-and-city-search
   */
  async searchLocations(query: string, maxResults: number = 10): Promise<any[]> {
    if (!this.isAvailable()) {
      return [];
    }

    try {
      const token = await this.getAccessToken();
      
      // Amadeus Airport and City Search API
      // https://developers.amadeus.com/self-service/category/air/api-doc/airport-and-city-search/api-reference
      const params: any = {
        keyword: query,
        subType: 'AIRPORT,CITY', // Search both airports and cities
        'page[limit]': maxResults,
      };

      const response = await axios.get(`${this.configService.amadeusConfig.baseUrl}/v1/reference-data/locations`, {
        params,
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('Amadeus Locations Search response:', {
        status: response.status,
        resultsCount: response.data?.data?.length || 0,
      });

      // Transform Amadeus response
      const locations: any[] = [];
      if (response.data?.data && Array.isArray(response.data.data)) {
        for (const item of response.data.data) {
          locations.push({
            type: item.subType, // 'AIRPORT' or 'CITY'
            code: item.iataCode || item.id,
            name: item.name,
            cityName: item.address?.cityName,
            countryCode: item.address?.countryCode,
            countryName: item.address?.countryName,
            fullName: `${item.name}${item.address?.cityName ? `, ${item.address.cityName}` : ''}${item.address?.countryName ? `, ${item.address.countryName}` : ''}`,
            raw: item,
          });
        }
      }

      return locations;
    } catch (error: any) {
      console.error('Amadeus locations search error:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
      });
      return [];
    }
  }
}

