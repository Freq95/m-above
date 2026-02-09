/**
 * Core type definitions for the flight search platform
 */

export interface OriginPool {
  country: string;
  airports: string[];
}

export interface DateRange {
  startDate: string; // ISO date string
  endDate: string; // ISO date string
  flexibility?: number; // ± days
}

export interface SearchConstraints {
  maxLayoverHours?: number;
  minLayoverHours?: number;
  maxStops?: number;
  allowSelfTransfer?: boolean;
  baggage?: 'none' | 'cabin' | 'checked';
}

export interface SearchRequest {
  originPools: OriginPool[];
  destination: string; // airport code, city, country, or "ANY"
  dateRange: DateRange;
  constraints?: SearchConstraints;
}

export interface DashboardSearchRequest {
  origin: string; // airport code, city, or country
  destination: string; // airport code, city, or country
  targetDate: string; // ISO date - when user must be in destination
  minTripDays?: number; // default 3
  maxTripDays?: number; // default 14
  constraints?: SearchConstraints;
}

// Google-style simple search request
export interface GoogleSearchRequest {
  origin: string; // airport code or city
  destination: string; // airport code or city
  departureDate: string; // ISO date string
  returnDate?: string; // ISO date string (optional for one-way)
  tripType: 'round-trip' | 'one-way';
  passengers?: number; // default 1
  class?: 'economy' | 'business' | 'first';
  maxStops?: number; // default: no limit
}

export interface FlightSegment {
  from: string; // airport code
  to: string; // airport code
  departure: string; // ISO datetime
  arrival: string; // ISO datetime
  airline: string; // airline code
  flightNumber: string;
  duration: number; // minutes
}

export interface Itinerary {
  id?: string;
  origin: string;
  destination: string;
  price: number;
  currency: string;
  totalDuration: number; // minutes
  stops: number;
  segments: FlightSegment[];
  layovers: number[]; // layover durations in hours
  isProtected: boolean;
  isSelfTransfer: boolean;
  bookingUrl: string;
  provider?: string; // 'amadeus' | 'mock' | etc.
  score?: number; // ranking score
  reasons?: string[]; // why it ranked here
  warnings?: string[]; // e.g., "self-transfer risk"
  metadata?: Record<string, any>;
}

export interface SearchResult {
  cheapest: Itinerary[];
  bestValue: Itinerary[];
  fastest: Itinerary[];
  all: Itinerary[];
  metadata: {
    searchId: string;
    totalResults: number;
    searchDuration: number; // milliseconds
    phase1Duration?: number;
    phase2Duration?: number;
    cached: boolean;
    debug?: any; // Debug information for troubleshooting
  };
}

export interface CandidateDestination {
  destination: string;
  minPrice: number;
  currency: string;
  sampleItinerary?: Partial<Itinerary>;
}

export interface ProviderResponse {
  provider: string;
  itineraries: Itinerary[];
  rawData?: any;
}

export interface RankingWeights {
  priceWeight: number;
  durationWeight: number;
  stopsWeight: number;
  overnightWeight: number;
  layoverWeight: number;
  stopsPenalty?: number;
  overnightPenalty?: number;
  layoverPenalty?: number;
}

// Default constraints for search
export const DEFAULT_CONSTRAINTS: SearchConstraints = {
  maxLayoverHours: 48,
  minLayoverHours: 1.5,
  maxStops: 2,
  allowSelfTransfer: false,
  baggage: 'cabin',
};

// Default ranking weights
export const DEFAULT_RANKING_WEIGHTS: RankingWeights = {
  priceWeight: 1.0,
  durationWeight: 0.3,
  stopsWeight: 0.2,
  overnightWeight: 0.15,
  layoverWeight: 0.1,
  stopsPenalty: 50,
  overnightPenalty: 30,
  layoverPenalty: 10,
};

export interface Location {
  code: string;
  name: string;
  type: 'airport' | 'city' | 'country';
  cityName?: string;
  countryName?: string;
}
