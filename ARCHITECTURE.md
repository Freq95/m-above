# Architecture Overview

## System Architecture

```
┌─────────────────┐
│   Next.js UI    │
│   (Frontend)    │
└────────┬────────┘
         │ HTTP/REST
         │
┌────────▼─────────────────────────────────────┐
│         NestJS API (Backend)                 │
│  ┌──────────────────────────────────────┐   │
│  │  Search Module                       │   │
│  │  - SearchService                     │   │
│  │  - SearchRunner (Phase1/Phase2)      │   │
│  └──────────┬───────────────────────────┘   │
│             │                                │
│  ┌──────────▼───────────────────────────┐   │
│  │  Providers Module                    │   │
│  │  - AmadeusProvider                   │   │
│  │  - KiwiProvider                      │   │
│  └──────────┬───────────────────────────┘   │
│             │                                │
│  ┌──────────▼───────────────────────────┐   │
│  │  Normalizer Module                   │   │
│  │  - Unify provider responses          │   │
│  └──────────┬───────────────────────────┘   │
│             │                                │
│  ┌──────────▼───────────────────────────┐   │
│  │  Filters Module                      │   │
│  │  - Apply constraints                 │   │
│  └──────────┬───────────────────────────┘   │
│             │                                │
│  ┌──────────▼───────────────────────────┐   │
│  │  Ranking Module                      │   │
│  │  - Score calculation                 │   │
│  │  - Bucketing (cheapest/best/fastest)│   │
│  └─────────────────────────────────────┘   │
│                                             │
│  ┌──────────────────────────────────────┐   │
│  │  Cache Module (Redis)                │   │
│  └──────────────────────────────────────┘   │
│                                             │
│  ┌──────────────────────────────────────┐   │
│  │  LLM Module (Stub)                    │   │
│  └──────────────────────────────────────┘   │
└─────────────────────────────────────────────┘
         │                    │
         │                    │
    ┌────▼────┐          ┌────▼────┐
    │ MongoDB │          │  Redis  │
    └─────────┘          └─────────┘
```

## Search Flow

### Phase 1: Exploration (if destination is "ANY")

1. Extract all origin airports from origin pools
2. Check cache for exploration results
3. Query providers for cheap destination candidates
4. Return top N candidates (default: 30)
5. Cache results for 1 hour

### Phase 2: Deep Search

1. For each origin-destination combination:
   - Query all providers in parallel
   - Collect raw itinerary data
2. Normalize all itineraries to unified format
3. Apply filters (layovers, stops, self-transfer, etc.)
4. Add warnings to itineraries
5. Rank by score (price-first with penalties)
6. Bucket into cheapest/best value/fastest
7. Return structured results

## Data Models

### Itinerary

```typescript
{
  origin: string;              // Airport code
  destination: string;          // Airport code
  price: number;               // Total price
  currency: string;             // Currency code (USD, EUR, etc.)
  totalDuration: number;       // Minutes
  stops: number;               // Number of stops
  segments: FlightSegment[];   // Individual flight segments
  layovers: number[];          // Layover durations in hours
  isProtected: boolean;        // Protected connection
  isSelfTransfer: boolean;     // Self-transfer required
  bookingUrl: string;          // Provider booking link
  provider: string;            // Provider name
  score?: number;              // Ranking score
  reasons?: string[];          // Why it ranked here
  warnings?: string[];         // Warnings (e.g., self-transfer)
}
```

### FlightSegment

```typescript
{
  from: string;               // Departure airport
  to: string;                 // Arrival airport
  departure: string;           // ISO datetime
  arrival: string;             // ISO datetime
  airline: string;             // Airline code
  flightNumber: string;        // Flight number
  duration: number;            // Minutes
}
```

## Module Responsibilities

### Search Module
- Orchestrates the 2-phase search process
- Manages search lifecycle
- Handles caching at search level

### Providers Module
- Abstracts provider-specific API calls
- Handles authentication (OAuth, API keys)
- Rate limiting per provider
- Error handling and retries

### Normalizer Module
- Converts provider-specific formats to unified Itinerary model
- Validates itinerary consistency
- Detects self-transfers
- Calculates layovers

### Filters Module
- Applies user constraints
- Removes invalid itineraries
- Adds warnings based on constraints

### Ranking Module
- Calculates scores based on weights
- Sorts results
- Creates buckets (cheapest/best value/fastest)
- Generates ranking reasons

### Cache Module
- Redis integration
- Cache key generation
- TTL management
- Cache invalidation

### Config Module
- Centralized configuration
- Environment variable management
- Default values

### LLM Module (Stub)
- Natural language query processing
- Result explanation
- Recommendations
- Search refinement

## API Endpoints

### Search
- `POST /search` - Main search endpoint
- `GET /search/health` - Health check

### LLM (Future)
- `POST /llm/query` - Process natural language query
- `POST /llm/explain` - Explain search results
- `POST /llm/recommendations` - Get recommendations

## Caching Strategy

1. **Search Results**: 30 minutes TTL
2. **Exploration Results**: 1 hour TTL
3. **Provider Responses**: Not cached (handled by providers)

## Error Handling

- Provider failures are caught and logged
- Failed provider searches return empty results
- Search continues with available providers
- User-friendly error messages in API responses

## Future Enhancements

- GraphQL API for flexible queries
- WebSocket for real-time search updates
- Background job processing for long searches
- User accounts and search history
- Price alerts and notifications
- Multi-city trip support

