import { Injectable } from '@nestjs/common';
import { BaseProvider } from './base.provider';
import { SearchRequest, Itinerary, FlightSegment, CandidateDestination } from '../../types';

/**
 * Mock Provider for Development/Testing
 * 
 * Returns sample flight data without requiring API keys.
 * Useful for testing the UI and search pipeline.
 */
@Injectable()
export class MockProvider extends BaseProvider {
  readonly name = 'mock';

  isAvailable(): boolean {
    // Always available - no API keys needed
    return true;
  }

  async search(request: SearchRequest): Promise<{ provider: string; itineraries: Itinerary[]; rawData?: any }> {
    // Generate mock itineraries based on request
    const origins = request.originPools.flatMap(pool => pool.airports);
    const destination = request.destination === 'ANY' ? 'JFK' : request.destination;
    
    const mockItineraries: Itinerary[] = [];

    // Generate more mock itineraries for better testing
    for (const origin of origins.slice(0, 2)) { // Limit to 2 origins for mock
      // Generate 3-5 mock itineraries per origin with varying prices and stops
      for (let i = 0; i < 4; i++) {
        const itinerary = this.generateMockItinerary(origin, destination, i);
        // Adjust price based on index to simulate different options
        itinerary.price = itinerary.price * (1 + i * 0.2);
        mockItineraries.push(itinerary);
      }
    }

    console.log(`Mock provider: Generated ${mockItineraries.length} mock itineraries for ${origins[0]} → ${destination}`);

    return {
      provider: this.name,
      itineraries: mockItineraries,
      rawData: { mock: true, count: mockItineraries.length },
    };
  }

  async exploreDestinations(
    origins: string[],
    dateRange: any,
    maxResults: number,
  ): Promise<CandidateDestination[]> {
    // Return mock popular destinations
    const popularDestinations = [
      { destination: 'JFK', minPrice: 450, currency: 'USD' },
      { destination: 'LHR', minPrice: 380, currency: 'USD' },
      { destination: 'CDG', minPrice: 420, currency: 'USD' },
      { destination: 'FRA', minPrice: 400, currency: 'USD' },
      { destination: 'DXB', minPrice: 550, currency: 'USD' },
      { destination: 'SIN', minPrice: 680, currency: 'USD' },
      { destination: 'BKK', minPrice: 720, currency: 'USD' },
      { destination: 'NRT', minPrice: 890, currency: 'USD' },
    ];

    return popularDestinations.slice(0, maxResults).map(dest => ({
      destination: dest.destination,
      minPrice: dest.minPrice,
      currency: dest.currency,
    }));
  }

  private generateMockItinerary(origin: string, destination: string, variant: number): Itinerary {
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() + 30); // 30 days from now
    
    // Use different airlines based on variant to simulate multiple carriers
    const airlines = ['AF', 'U2', 'FR', 'LH', 'BA', 'LX', 'IB', 'KL'];
    const airline = airlines[variant % airlines.length];

    const hasStop = variant === 1;
    const stopAirport = hasStop ? this.getRandomStopAirport(origin, destination) : null;

    const segments: FlightSegment[] = [];
    let currentTime = new Date(baseDate);
    currentTime.setHours(10 + variant * 2, 0, 0, 0); // Different departure times

    if (hasStop && stopAirport) {
      // First segment
      const arrival1 = new Date(currentTime);
      arrival1.setHours(arrival1.getHours() + 3);
      segments.push({
        from: origin,
        to: stopAirport,
        departure: currentTime.toISOString(),
        arrival: arrival1.toISOString(),
        airline: airline,
        flightNumber: `${airline}${Math.floor(Math.random() * 9000) + 1000}`,
        duration: 180, // 3 hours
      });

      // Layover
      const layoverStart = new Date(arrival1);
      layoverStart.setHours(layoverStart.getHours() + 2); // 2 hour layover

      // Second segment
      const arrival2 = new Date(layoverStart);
      arrival2.setHours(arrival2.getHours() + 8);
      segments.push({
        from: stopAirport,
        to: destination,
        departure: layoverStart.toISOString(),
        arrival: arrival2.toISOString(),
        airline: airline,
        flightNumber: `${airline}${Math.floor(Math.random() * 9000) + 1000}`,
        duration: 480, // 8 hours
      });
    } else {
      // Direct flight
      const arrival = new Date(currentTime);
      arrival.setHours(arrival.getHours() + 10);
      segments.push({
        from: origin,
        to: destination,
        departure: currentTime.toISOString(),
        arrival: arrival.toISOString(),
        airline: airline,
        flightNumber: `${airline}${Math.floor(Math.random() * 9000) + 1000}`,
        duration: 600, // 10 hours
      });
    }

    const totalDuration = segments.reduce((sum, seg) => sum + seg.duration, 0);
    const layovers: number[] = [];
    if (segments.length > 1) {
      for (let i = 0; i < segments.length - 1; i++) {
        const arrival = new Date(segments[i].arrival);
        const departure = new Date(segments[i + 1].departure);
        layovers.push((departure.getTime() - arrival.getTime()) / (1000 * 60 * 60));
      }
    }

    // Simulate different price ranges - low-cost carriers (U2, FR, W6) are cheaper
    const isLowCost = airline === 'U2' || airline === 'FR' || airline === 'W6';
    const basePrice = isLowCost 
      ? 85 + variant * 15 + Math.random() * 20  // Low-cost: 85-120 EUR (easyJet, Ryanair, Wizz Air)
      : 200 + variant * 50 + Math.random() * 100; // Full-service: 200-450 EUR
    const price = hasStop ? basePrice * 0.9 : basePrice; // Stops are slightly cheaper

    return {
      origin,
      destination,
      price: Math.round(price * 100) / 100,
      currency: 'EUR',
      totalDuration,
      stops: segments.length - 1,
      segments,
      layovers,
      isProtected: !hasStop || Math.random() > 0.3, // 70% protected
      isSelfTransfer: hasStop && Math.random() < 0.3, // 30% self-transfer if has stop
      bookingUrl: `https://example.com/book/${origin}-${destination}`,
      provider: this.name,
    };
  }

  private getRandomAirline(): string {
    const airlines = ['AA', 'UA', 'DL', 'LH', 'BA', 'AF', 'KL', 'LX', 'OS'];
    return airlines[Math.floor(Math.random() * airlines.length)];
  }

  private getRandomStopAirport(origin: string, destination: string): string {
    const commonHubs = ['FRA', 'LHR', 'CDG', 'AMS', 'IST', 'DXB', 'DOH'];
    // Return a hub that's not the origin or destination
    const available = commonHubs.filter(hub => hub !== origin && hub !== destination);
    return available[Math.floor(Math.random() * available.length)] || 'FRA';
  }
}

