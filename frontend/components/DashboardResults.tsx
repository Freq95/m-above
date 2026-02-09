'use client';

import { SearchResult, Itinerary } from '@/types';
import { format, parseISO, differenceInDays, isSameDay } from 'date-fns';
import { useState, useMemo } from 'react';
import PriceDurationChart from './PriceDurationChart';
import AirlineLogo, { getAirlinesFromItinerary } from './AirlineLogo';

interface DashboardResultsProps {
  results: SearchResult;
}

export default function DashboardResults({ results }: DashboardResultsProps) {
  const [filterDuration, setFilterDuration] = useState<number | null>(null);
  const [filterMaxPrice, setFilterMaxPrice] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<'price' | 'duration' | 'tripDays'>('price');

  const formatDuration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const formatDateTime = (dateTime: string): { date: string; time: string; day: string } => {
    const date = parseISO(dateTime);
    return {
      date: format(date, 'MMM dd, yyyy'),
      time: format(date, 'HH:mm'),
      day: format(date, 'EEEE'),
    };
  };

  const getTripDays = (itinerary: Itinerary): number => {
    if (!itinerary.metadata?.tripDays) {
      if (itinerary.segments.length === 0) return 0;
      const startDate = parseISO(itinerary.segments[0].departure);
      const endDate = parseISO(itinerary.segments[itinerary.segments.length - 1].arrival);
      return differenceInDays(endDate, startDate) + 1;
    }
    return itinerary.metadata.tripDays;
  };

  const getLayoverCities = (itinerary: Itinerary): string[] => {
    const cities: string[] = [];
    // For round trips, get intermediate airports (layover cities)
    for (let i = 0; i < itinerary.segments.length - 1; i++) {
      const segment = itinerary.segments[i];
      const nextSegment = itinerary.segments[i + 1];
      // If this segment's destination is the same as next segment's origin, it's a layover
      if (segment.to && segment.to === nextSegment.from) {
        cities.push(segment.to);
      }
    }
    return cities;
  };

  const getOutboundDestination = (itinerary: Itinerary): string => {
    // Find the destination city (where outbound ends)
    // For round trips, this is the city we visit
    if (itinerary.segments.length === 0) return itinerary.destination;
    
    // Find the segment that goes from origin
    const outboundSegments = itinerary.segments.filter(s => s.from === itinerary.origin);
    if (outboundSegments.length > 0) {
      return outboundSegments[outboundSegments.length - 1].to;
    }
    
    // Fallback: find first segment that's not from origin (might be return)
    const firstNonOrigin = itinerary.segments.find(s => s.from !== itinerary.origin);
    if (firstNonOrigin) {
      // The destination is the last segment before the return
      const returnStartIndex = itinerary.segments.findIndex(s => s.from !== itinerary.origin && s.to === itinerary.origin);
      if (returnStartIndex > 0) {
        return itinerary.segments[returnStartIndex - 1].to;
      }
    }
    
    return itinerary.destination;
  };

  // Filter and sort results
  const filteredResults = useMemo(() => {
    let filtered = [...results.all];

    if (filterDuration) {
      filtered = filtered.filter(it => getTripDays(it) === filterDuration);
    }

    if (filterMaxPrice) {
      filtered = filtered.filter(it => it.price <= filterMaxPrice);
    }

    // Sort
    filtered.sort((a, b) => {
      if (sortBy === 'price') return a.price - b.price;
      if (sortBy === 'duration') return a.totalDuration - b.totalDuration;
      if (sortBy === 'tripDays') return getTripDays(a) - getTripDays(b);
      return 0;
    });

    return filtered;
  }, [results.all, filterDuration, filterMaxPrice, sortBy]);

  // Calculate stats
  const stats = useMemo(() => {
    if (results.all.length === 0) return null;

    const prices = results.all.map(it => it.price);
    const durations = results.all.map(it => getTripDays(it));
    
    return {
      totalResults: results.all.length,
      avgPrice: prices.reduce((a, b) => a + b, 0) / prices.length,
      minPrice: Math.min(...prices),
      maxPrice: Math.max(...prices),
      avgDuration: durations.reduce((a, b) => a + b, 0) / durations.length,
      minDuration: Math.min(...durations),
      maxDuration: Math.max(...durations),
    };
  }, [results.all]);

  // Group by trip duration for chart
  const priceByDuration = useMemo(() => {
    const grouped: Record<number, number[]> = {};
    results.all.forEach(it => {
      const days = getTripDays(it);
      if (!grouped[days]) grouped[days] = [];
      grouped[days].push(it.price);
    });

    return Object.entries(grouped).map(([days, prices]) => ({
      days: parseInt(days),
      avgPrice: prices.reduce((a, b) => a + b, 0) / prices.length,
      minPrice: Math.min(...prices),
      maxPrice: Math.max(...prices),
      count: prices.length,
    })).sort((a, b) => a.days - b.days);
  }, [results.all]);

  const maxPrice = priceByDuration.length > 0 
    ? Math.max(...priceByDuration.map(d => d.maxPrice))
    : 0;

  const renderItinerary = (itinerary: Itinerary, index: number) => {
    const tripDays = getTripDays(itinerary);
    const firstDeparture = itinerary.segments[0]?.departure;
    const lastArrival = itinerary.segments[itinerary.segments.length - 1]?.arrival;
    const departureInfo = firstDeparture ? formatDateTime(firstDeparture) : null;
    const arrivalInfo = lastArrival ? formatDateTime(lastArrival) : null;
    
    // For round trips, show "A → B" instead of "A → B → A"
    const isRoundTrip = itinerary.destination === itinerary.origin;
    let displayDestination = itinerary.destination;
    let outboundLayoverCities: string[] = [];
    
    if (isRoundTrip && itinerary.segments.length > 0) {
      // Use the actual destination from metadata (where outbound arrives)
      // This is what the user searched for - no assumptions, use what was requested
      if (itinerary.metadata?.actualDestination) {
        displayDestination = itinerary.metadata.actualDestination;
      } else if (itinerary.metadata?.requestedDestination) {
        // Fallback to what user requested if actualDestination not available
        displayDestination = itinerary.metadata.requestedDestination;
      } else {
        // Last resort: find where outbound ends by looking at segments
        // Find the last segment of the outbound leg (before return starts)
        let outboundEndIndex = -1;
        for (let i = 0; i < itinerary.segments.length; i++) {
          const segment = itinerary.segments[i];
          // If next segment starts from origin, we've reached the return leg
          if (i < itinerary.segments.length - 1) {
            const nextSegment = itinerary.segments[i + 1];
            if (nextSegment.from === itinerary.origin) {
              outboundEndIndex = i;
              break;
            }
          }
        }
        
        if (outboundEndIndex >= 0) {
          displayDestination = itinerary.segments[outboundEndIndex].to;
        } else {
          // Fallback: use the segment that's not the origin
          for (let i = 0; i < itinerary.segments.length; i++) {
            const segment = itinerary.segments[i];
            if (segment.to !== itinerary.origin) {
              displayDestination = segment.to;
              break;
            }
          }
        }
      }
      
      // Get only outbound layover cities (before reaching destination)
      // These are intermediate stops on the way to the destination
      const origin = itinerary.origin;
      for (let i = 0; i < itinerary.segments.length; i++) {
        const segment = itinerary.segments[i];
        // Stop when we reach the destination (end of outbound leg)
        if (segment.to === displayDestination) break;
        // If next segment starts from origin, we've reached the return leg
        if (i < itinerary.segments.length - 1 && itinerary.segments[i + 1].from === itinerary.origin) {
          break;
        }
        // Add intermediate stops (layovers) that aren't the origin or destination
        if (segment.to !== origin && segment.to !== displayDestination) {
          outboundLayoverCities.push(segment.to);
        }
      }
    } else {
      // For one-way trips, use the destination directly
      displayDestination = itinerary.destination;
      outboundLayoverCities = getLayoverCities(itinerary);
    }

    return (
      <div key={index} className="card-dark p-6 mb-4 border-l-4 border-blue-500/50 hover:border-blue-500 transition-all">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3 flex-wrap">
              <div className="text-xl font-light text-white">
                {itinerary.origin} → {displayDestination}
                {isRoundTrip && ' (Round Trip)'}
              </div>
              <span className="px-3 py-1 bg-blue-500/20 text-blue-300 text-xs font-medium rounded-full border border-blue-500/30">
                {tripDays} day{tripDays !== 1 ? 's' : ''} trip
              </span>
              <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                itinerary.stops === 0 
                  ? 'bg-green-500/20 text-green-300 border border-green-500/30' 
                  : itinerary.stops === 1 
                  ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                  : 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
              }`}>
                {itinerary.stops === 0 ? 'Direct' : `${itinerary.stops} stop${itinerary.stops !== 1 ? 's' : ''}`}
              </span>
            </div>
            
            {/* Airlines - Show all airlines for this itinerary */}
            {itinerary.segments.length > 0 && (
              <div className="mb-4 p-4 bg-white/5 rounded-xl border border-white/10">
                <div className="font-medium text-gray-300 mb-3 flex items-center gap-2">
                  <span>Operated by:</span>
                </div>
                <div className="flex flex-wrap gap-3">
                  {getAirlinesFromItinerary(itinerary.segments).map((airlineCode, idx) => (
                    <AirlineLogo 
                      key={idx} 
                      airlineCode={airlineCode} 
                      size="md" 
                      showName={true}
                    />
                  ))}
                </div>
              </div>
            )}
            
            {/* Route details */}
            <div className="mb-4 p-4 bg-white/5 rounded-xl border border-white/10 text-sm">
              <div className="font-medium text-gray-300 mb-2">Route Details:</div>
              <div className="text-gray-400">
                <span className="font-semibold text-gray-300">Origin:</span> {itinerary.origin}
                {outboundLayoverCities.length > 0 && (
                  <>
                    {' → '}
                    <span className="font-semibold text-gray-300">Layover{outboundLayoverCities.length !== 1 ? 's' : ''}:</span> {outboundLayoverCities.join(', ')}
                  </>
                )}
                {' → '}
                <span className="font-semibold text-gray-300">Destination:</span> {displayDestination}
                {isRoundTrip && (
                  <span className="text-gray-500 ml-2">(returns to {itinerary.origin})</span>
                )}
              </div>
              <div className="text-gray-400 text-xs mt-2">
                <span className="font-semibold text-gray-300">Stops:</span> {itinerary.stops} {itinerary.stops === 1 ? 'stop' : 'stops'}
              </div>
            </div>
            
            {departureInfo && (
              <div className="text-sm text-gray-300 mb-2">
                <span className="font-medium">Departure:</span>{' '}
                <span className="text-white">{departureInfo.day}, {departureInfo.date}</span>{' '}
                <span className="text-blue-400 font-semibold">at {departureInfo.time}</span>
              </div>
            )}
            
            {arrivalInfo && (
              <div className="text-sm text-gray-300 mb-2">
                <span className="font-medium">Return:</span>{' '}
                <span className="text-white">{arrivalInfo.day}, {arrivalInfo.date}</span>{' '}
                <span className="text-green-400 font-semibold">at {arrivalInfo.time}</span>
              </div>
            )}
            
            <div className="text-sm text-gray-400 mt-2">
              {formatDuration(itinerary.totalDuration)} • {itinerary.stops} stop{itinerary.stops !== 1 ? 's' : ''}
            </div>
          </div>
          <div className="text-right ml-6">
            <div className="text-3xl font-light text-white">
              {itinerary.currency} {itinerary.price.toFixed(2)}
            </div>
            <div className="text-xs text-gray-400 mt-1">
              {itinerary.currency} {(itinerary.price / tripDays).toFixed(2)}/day
            </div>
          </div>
        </div>

        {/* Flight Segments with Airlines */}
        {itinerary.segments.length > 0 && (
          <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
            <div className="text-sm font-medium text-gray-300 mb-3">Flight Details:</div>
            {itinerary.segments.map((segment, segIndex) => {
              const depInfo = formatDateTime(segment.departure);
              const arrInfo = formatDateTime(segment.arrival);
              const isOvernight = !isSameDay(parseISO(segment.departure), parseISO(segment.arrival));
              
              return (
                <div key={segIndex} className="bg-white/5 p-4 rounded-xl border border-white/10">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <AirlineLogo 
                        airlineCode={segment.airline} 
                        size="md" 
                        showName={true}
                      />
                      <span className="text-sm text-gray-400">
                        {segment.flightNumber}
                      </span>
                    </div>
                    <div className="text-xs text-gray-400">
                      {formatDuration(segment.duration)}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex-1">
                      <div className="font-light text-white text-lg">{segment.from} → {segment.to}</div>
                      <div className="text-gray-400 mt-1">
                        <span className="text-blue-400">{depInfo.time}</span> {depInfo.date} → <span className="text-green-400">{arrInfo.time}</span> {arrInfo.date}
                      </div>
                      {isOvernight && (
                        <span className="inline-block mt-1 px-2 py-0.5 bg-orange-500/20 text-orange-300 text-xs rounded border border-orange-500/30">
                          Overnight
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {itinerary.warnings && itinerary.warnings.length > 0 && (
          <div className="mt-4 p-3 bg-orange-500/10 border border-orange-500/30 rounded-xl">
            <div className="text-xs font-medium text-orange-300">⚠️ {itinerary.warnings.join(', ')}</div>
          </div>
        )}
      </div>
    );
  };

  const searchDuration = results.metadata.searchDuration || 0;
  const searchDurationSeconds = (searchDuration / 1000).toFixed(1);
  const searchDurationMinutes = Math.floor(searchDuration / 60000);
  const searchDurationSecondsRemainder = ((searchDuration % 60000) / 1000).toFixed(0);

  return (
    <div className="mt-8 space-y-6">
      {/* Search Duration */}
      <div className="card-dark p-6 bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-blue-500/20">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-gray-400 font-medium mb-1">Search Completed</div>
            <div className="text-3xl font-light text-white">
              {searchDurationMinutes > 0 
                ? `${searchDurationMinutes}m ${searchDurationSecondsRemainder}s`
                : `${searchDurationSeconds}s`
              }
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-400 mb-1">Searches Performed</div>
            <div className="text-2xl font-light text-white">
              {results.metadata.debug?.searchesPerformed || 0}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card-dark p-6">
            <div className="text-sm text-gray-400 mb-2">Total Results</div>
            <div className="text-3xl font-light text-white">{stats.totalResults}</div>
          </div>
          <div className="card-dark p-6">
            <div className="text-sm text-gray-400 mb-2">Avg Price</div>
            <div className="text-3xl font-light text-white">{results.all[0]?.currency || 'EUR'} {stats.avgPrice.toFixed(2)}</div>
          </div>
          <div className="card-dark p-6">
            <div className="text-sm text-gray-400 mb-2">Price Range</div>
            <div className="text-2xl font-light text-white">
              {results.all[0]?.currency || 'EUR'} {stats.minPrice.toFixed(2)} - {stats.maxPrice.toFixed(2)}
            </div>
          </div>
          <div className="card-dark p-6">
            <div className="text-sm text-gray-400 mb-2">Trip Duration</div>
            <div className="text-3xl font-light text-white">{stats.minDuration} - {stats.maxDuration} days</div>
          </div>
        </div>
      )}

      {/* Price vs Duration Scatter Plot */}
      {results.all.length > 0 && (
        <PriceDurationChart 
          itineraries={results.all} 
          currency={results.all[0]?.currency || 'EUR'} 
        />
      )}

      {/* Price by Duration Chart */}
      {priceByDuration.length > 0 && (
        <div className="card-dark p-8">
          <h3 className="text-xl font-light mb-6 text-white">Price by Trip Duration</h3>
          <div className="space-y-3">
            {priceByDuration.map((data) => (
              <div key={data.days} className="flex items-center gap-4">
                <div className="w-16 text-sm font-medium">{data.days}d</div>
                <div className="flex-1 relative">
                  <div className="h-10 bg-white/5 rounded-xl relative overflow-hidden border border-white/10">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl"
                      style={{ width: `${(data.avgPrice / maxPrice) * 100}%` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center text-xs font-medium text-white">
                      {results.all[0]?.currency || 'EUR'} {data.avgPrice.toFixed(0)}
                    </div>
                  </div>
                </div>
                <div className="w-20 text-xs text-gray-400 text-right">
                  {data.count} result{data.count !== 1 ? 's' : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card-dark p-6">
        <h3 className="text-xl font-light mb-6 text-white">Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-3 text-gray-300">Trip Duration</label>
            <select
              value={filterDuration || ''}
              onChange={(e) => setFilterDuration(e.target.value ? parseInt(e.target.value) : null)}
              className="input-dark w-full px-4 py-3"
            >
              <option value="">All durations</option>
              {Array.from({ length: 12 }, (_, i) => i + 3).map(days => (
                <option key={days} value={days}>{days} days</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-3 text-gray-300">Max Price</label>
            <input
              type="number"
              value={filterMaxPrice || ''}
              onChange={(e) => setFilterMaxPrice(e.target.value ? parseFloat(e.target.value) : null)}
              placeholder="No limit"
              className="input-dark w-full px-4 py-3"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-3 text-gray-300">Sort By</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="input-dark w-full px-4 py-3"
            >
              <option value="price">Price (Lowest First)</option>
              <option value="duration">Duration (Shortest First)</option>
              <option value="tripDays">Trip Days (Shortest First)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results */}
      <div>
        <h2 className="text-3xl font-light mb-6 text-white">
          Top {filteredResults.length} Results
          {results.metadata.debug?.totalItineraries && (
            <span className="text-base font-normal text-gray-400 ml-3">
              (from {results.metadata.debug.totalItineraries.toLocaleString()} total found)
            </span>
          )}
        </h2>
        {filteredResults.length === 0 ? (
          <div className="text-center py-12 card-dark">
            <div className="text-gray-300 mb-2 text-lg">No results match your filters</div>
            {results.metadata.debug?.totalItineraries > 0 && (
              <div className="text-sm text-gray-400 mt-2">
                {results.metadata.debug.totalItineraries.toLocaleString()} itineraries were found but filtered out.
                <br />
                Try adjusting your filters (max stops, layover hours, etc.) or check the debug section for details.
              </div>
            )}
          </div>
        ) : (
          filteredResults.map((itinerary, index) => renderItinerary(itinerary, index))
        )}
      </div>

      {/* Debug Section */}
      {results.metadata.debug && (
        <details className="p-4 bg-gray-50 border border-gray-200 rounded">
          <summary className="cursor-pointer font-semibold text-gray-700 hover:text-gray-900">
            🔍 Debug Information
          </summary>
          <div className="mt-4 text-sm">
            <p>Searches performed: {results.metadata.debug.searchesPerformed || 0}</p>
            <p>Total itineraries found: {results.metadata.debug.totalItineraries || 0}</p>
            <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-auto max-h-96">
              {JSON.stringify(results.metadata.debug, null, 2)}
            </pre>
          </div>
        </details>
      )}
    </div>
  );
}

