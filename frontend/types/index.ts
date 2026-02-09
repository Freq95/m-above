// Shared types between frontend and backend
export interface OriginPool {
  country: string;
  airports: string[];
}

export interface DateRange {
  startDate: string;
  endDate: string;
  flexibility?: number;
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
  destination: string;
  dateRange: DateRange;
  constraints?: SearchConstraints;
}

export interface FlightSegment {
  from: string;
  to: string;
  departure: string;
  arrival: string;
  airline: string;
  flightNumber: string;
  duration: number;
}

export interface Itinerary {
  id?: string;
  origin: string;
  destination: string;
  price: number;
  currency: string;
  totalDuration: number;
  stops: number;
  segments: FlightSegment[];
  layovers: number[];
  isProtected: boolean;
  isSelfTransfer: boolean;
  bookingUrl: string;
  provider?: string;
  score?: number;
  reasons?: string[];
  warnings?: string[];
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
    searchDuration: number;
    phase1Duration?: number;
    phase2Duration?: number;
    cached: boolean;
  };
}

export interface Location {
  code: string;
  name: string;
  type: 'airport' | 'city' | 'country';
  cityName?: string;
  countryName?: string;
}

export interface GoogleSearchRequest {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  tripType: 'round-trip' | 'one-way';
  passengers?: number;
  class?: 'economy' | 'business' | 'first';
  maxStops?: number;
}

