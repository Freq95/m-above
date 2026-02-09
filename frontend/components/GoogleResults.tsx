'use client';

import { SearchResult, Itinerary } from '@/types';
import { format, parseISO, differenceInDays } from 'date-fns';
import { useState, useMemo } from 'react';
import AirlineLogo, { getAirlinesFromItinerary } from './AirlineLogo';

interface GoogleResultsProps {
  results: SearchResult;
}

type SortOption = 'price' | 'duration' | 'departure';

interface Filters {
  maxStops: number | null; // null = no limit
  minPrice: number | null;
  maxPrice: number | null;
  maxDuration: number | null; // minutes
  airlines: string[]; // empty = all airlines
  departureTime: 'any' | 'morning' | 'afternoon' | 'evening' | 'night';
}

export default function GoogleResults({ results }: GoogleResultsProps) {
  const [sortBy, setSortBy] = useState<SortOption>('price');
  const [expandedItinerary, setExpandedItinerary] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    maxStops: null,
    minPrice: null,
    maxPrice: null,
    maxDuration: null,
    airlines: [],
    departureTime: 'any',
  });

  // Guard: if results is null or all is undefined/empty
  if (!results || !results.all || results.all.length === 0) {
    return (
      <div className="card-dark p-8 text-center">
        <div className="text-gray-400">No flights found. Try adjusting your search criteria.</div>
        {process.env.NODE_ENV === 'development' && results && (
          <div className="mt-4 text-xs text-gray-500">
            Debug: results.all = {results.all ? `${results.all.length} items` : 'undefined'}
          </div>
        )}
      </div>
    );
  }

  const formatDuration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
  };

  const formatDateTime = (dateTime: string): { date: string; time: string } => {
    const date = parseISO(dateTime);
    return {
      date: format(date, 'MMM dd'),
      time: format(date, 'HH:mm'),
    };
  };

  const getTripDays = (itinerary: Itinerary): number => {
    if (itinerary.segments.length === 0) return 0;
    const startDate = parseISO(itinerary.segments[0].departure);
    const endDate = parseISO(itinerary.segments[itinerary.segments.length - 1].arrival);
    return differenceInDays(endDate, startDate);
  };

  // Get all unique airlines for filter
  const allAirlines = useMemo(() => {
    const airlines = new Set<string>();
    results.all.forEach(it => {
      getAirlinesFromItinerary(it.segments).forEach(code => airlines.add(code));
    });
    return Array.from(airlines).sort();
  }, [results.all]);

  // Get price range for filter
  const priceRange = useMemo(() => {
    if (results.all.length === 0) return { min: 0, max: 0 };
    const prices = results.all.map(it => it.price);
    return {
      min: Math.floor(Math.min(...prices)),
      max: Math.ceil(Math.max(...prices)),
    };
  }, [results.all]);

  // Apply filters
  const filteredItineraries = useMemo(() => {
    return results.all.filter(itinerary => {
      // Filter by stops
      if (filters.maxStops !== null && itinerary.stops > filters.maxStops) {
        return false;
      }

      // Filter by price
      if (filters.minPrice !== null && itinerary.price < filters.minPrice) {
        return false;
      }
      if (filters.maxPrice !== null && itinerary.price > filters.maxPrice) {
        return false;
      }

      // Filter by duration
      if (filters.maxDuration !== null && itinerary.totalDuration > filters.maxDuration) {
        return false;
      }

      // Filter by airlines
      if (filters.airlines.length > 0) {
        const itineraryAirlines = getAirlinesFromItinerary(itinerary.segments);
        const hasMatchingAirline = itineraryAirlines.some(code => filters.airlines.includes(code));
        if (!hasMatchingAirline) {
          return false;
        }
      }

      // Filter by departure time
      if (filters.departureTime !== 'any' && itinerary.segments.length > 0) {
        const departureHour = new Date(itinerary.segments[0].departure).getHours();
        switch (filters.departureTime) {
          case 'morning':
            if (departureHour < 6 || departureHour >= 12) return false;
            break;
          case 'afternoon':
            if (departureHour < 12 || departureHour >= 18) return false;
            break;
          case 'evening':
            if (departureHour < 18 || departureHour >= 22) return false;
            break;
          case 'night':
            if (departureHour < 22 && departureHour >= 6) return false;
            break;
        }
      }

      return true;
    });
  }, [results.all, filters]);

  // Sort filtered itineraries
  const sortedItineraries = useMemo(() => {
    return [...filteredItineraries].sort((a, b) => {
      switch (sortBy) {
        case 'price':
          return a.price - b.price;
        case 'duration':
          return a.totalDuration - b.totalDuration;
        case 'departure':
          return new Date(a.segments[0]?.departure).getTime() - new Date(b.segments[0]?.departure).getTime();
        default:
          return 0;
      }
    });
  }, [filteredItineraries, sortBy]);

  const renderItinerary = (itinerary: Itinerary, index: number) => {
    const firstSegment = itinerary.segments[0];
    const lastSegment = itinerary.segments[itinerary.segments.length - 1];
    const depInfo = firstSegment ? formatDateTime(firstSegment.departure) : null;
    const arrInfo = lastSegment ? formatDateTime(lastSegment.arrival) : null;
    const isRoundTrip = itinerary.metadata?.tripType === 'round-trip';
    const actualDestination = itinerary.metadata?.actualDestination || itinerary.destination;
    const isExpanded = expandedItinerary === itinerary.id;

    return (
      <div
        key={itinerary.id || index}
        className="bg-white/5 border border-white/10 rounded-xl p-4 mb-3 hover:bg-white/10 transition-all cursor-pointer"
        onClick={() => setExpandedItinerary(isExpanded ? null : (itinerary.id || String(index)))}
      >
        {/* Main Row - Google Flights Style */}
        <div className="flex items-center justify-between">
          {/* Left: Airlines and Route */}
          <div className="flex-1 flex items-center gap-6">
            {/* Airlines */}
            <div className="flex items-center gap-2 min-w-[120px]">
              {getAirlinesFromItinerary(itinerary.segments).slice(0, 2).map((code, idx) => (
                <AirlineLogo key={idx} airlineCode={code} size="sm" showName={false} />
              ))}
              {getAirlinesFromItinerary(itinerary.segments).length > 2 && (
                <span className="text-xs text-gray-400">+{getAirlinesFromItinerary(itinerary.segments).length - 2}</span>
              )}
            </div>

            {/* Route and Times */}
            <div className="flex-1">
              <div className="flex items-center gap-4">
                {/* Departure */}
                <div className="text-center">
                  <div className="text-lg font-medium text-white">{depInfo?.time}</div>
                  <div className="text-xs text-gray-400">{itinerary.origin}</div>
                  <div className="text-xs text-gray-500">{depInfo?.date}</div>
                </div>

                {/* Duration and Stops */}
                <div className="flex-1 text-center">
                  <div className="text-sm text-gray-400">{formatDuration(itinerary.totalDuration)}</div>
                  <div className="flex items-center justify-center gap-1 mt-1">
                    <div className="flex-1 h-px bg-gray-600"></div>
                    {itinerary.stops === 0 ? (
                      <span className="text-xs text-green-400 px-2">Nonstop</span>
                    ) : (
                      <span className="text-xs text-gray-400 px-2">{itinerary.stops} stop{itinerary.stops !== 1 ? 's' : ''}</span>
                    )}
                    <div className="flex-1 h-px bg-gray-600"></div>
                  </div>
                </div>

                {/* Arrival */}
                <div className="text-center">
                  <div className="text-lg font-medium text-white">{arrInfo?.time}</div>
                  <div className="text-xs text-gray-400">
                    {isRoundTrip ? itinerary.origin : actualDestination}
                  </div>
                  <div className="text-xs text-gray-500">{arrInfo?.date}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Price */}
          <div className="text-right ml-6 min-w-[100px]">
            <div className="text-2xl font-medium text-white">
              {itinerary.currency} {itinerary.price.toFixed(0)}
            </div>
            {isRoundTrip && (
              <div className="text-xs text-gray-400">Round trip</div>
            )}
          </div>
        </div>

        {/* Expanded Details */}
        {isExpanded && (
          <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
            {/* All Airlines */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-gray-400">Operated by:</span>
              {getAirlinesFromItinerary(itinerary.segments).map((code, idx) => (
                <AirlineLogo key={idx} airlineCode={code} size="sm" showName={true} />
              ))}
            </div>

            {/* Segments */}
            {itinerary.segments.map((segment, segIndex) => {
              const segDep = formatDateTime(segment.departure);
              const segArr = formatDateTime(segment.arrival);
              const isReturn = isRoundTrip && segIndex >= itinerary.segments.findIndex(s => s.from === actualDestination);

              return (
                <div key={segIndex} className="bg-white/5 p-3 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <AirlineLogo airlineCode={segment.airline} size="sm" showName={true} />
                      <span className="text-sm text-gray-400">{segment.flightNumber}</span>
                      {isReturn && (
                        <span className="text-xs px-2 py-0.5 bg-blue-500/20 text-blue-300 rounded">Return</span>
                      )}
                    </div>
                    <span className="text-xs text-gray-400">{formatDuration(segment.duration)}</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <div>
                      <span className="text-white font-medium">{segDep.time}</span>
                      <span className="text-gray-400 ml-2">{segment.from}</span>
                    </div>
                    <div className="flex-1 text-center text-gray-500">→</div>
                    <div>
                      <span className="text-white font-medium">{segArr.time}</span>
                      <span className="text-gray-400 ml-2">{segment.to}</span>
                    </div>
                    <div className="text-xs text-gray-500">{segDep.date} - {segArr.date}</div>
                  </div>
                </div>
              );
            })}

            {/* Warnings */}
            {itinerary.warnings && itinerary.warnings.length > 0 && (
              <div className="p-2 bg-orange-500/10 border border-orange-500/30 rounded text-xs text-orange-300">
                ⚠️ {itinerary.warnings.join(', ')}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.maxStops !== null) count++;
    if (filters.minPrice !== null || filters.maxPrice !== null) count++;
    if (filters.maxDuration !== null) count++;
    if (filters.airlines.length > 0) count++;
    if (filters.departureTime !== 'any') count++;
    return count;
  }, [filters]);

  const clearFilters = () => {
    setFilters({
      maxStops: null,
      minPrice: null,
      maxPrice: null,
      maxDuration: null,
      airlines: [],
      departureTime: 'any',
    });
  };


  return (
    <div className="space-y-6">
      {/* Results Header with Filters Toggle */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div className="text-gray-400">
            {filteredItineraries.length} of {results.metadata.totalResults} {results.metadata.totalResults === 1 ? 'flight' : 'flights'}
            {activeFiltersCount > 0 && (
              <span className="ml-2 text-blue-400">({activeFiltersCount} filter{activeFiltersCount !== 1 ? 's' : ''} active)</span>
            )}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              showFilters
                ? 'bg-blue-500 text-white'
                : 'bg-white/5 text-gray-300 hover:bg-white/10 border border-white/10'
            }`}
          >
            Filters {activeFiltersCount > 0 && `(${activeFiltersCount})`}
          </button>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-400">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500"
          >
            <option value="price">Price</option>
            <option value="duration">Duration</option>
            <option value="departure">Departure time</option>
          </select>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="card-dark p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-white">Filter Results</h3>
            {activeFiltersCount > 0 && (
              <button
                onClick={clearFilters}
                className="text-sm text-blue-400 hover:text-blue-300"
              >
                Clear all
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Stops Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-3">Number of Stops</label>
              <div className="space-y-2">
                {[0, 1, 2, 3].map(stops => (
                  <label key={stops} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="stops"
                      checked={filters.maxStops === stops}
                      onChange={() => setFilters({ ...filters, maxStops: stops })}
                      className="w-4 h-4 text-blue-500 bg-white/5 border-white/20 focus:ring-blue-500 focus:ring-2"
                    />
                    <span className="text-gray-300">
                      {stops === 0 ? 'Nonstop' : `${stops} stop${stops !== 1 ? 's' : ''}`}
                    </span>
                  </label>
                ))}
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="stops"
                    checked={filters.maxStops === null}
                    onChange={() => setFilters({ ...filters, maxStops: null })}
                    className="w-4 h-4 text-blue-500 bg-white/5 border-white/20 focus:ring-blue-500 focus:ring-2"
                  />
                  <span className="text-gray-300">Any</span>
                </label>
              </div>
            </div>

            {/* Price Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-3">
                Price Range ({results.all[0]?.currency || 'USD'})
              </label>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={filters.minPrice || ''}
                    onChange={(e) => setFilters({ ...filters, minPrice: e.target.value ? parseFloat(e.target.value) : null })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500"
                    min={priceRange.min}
                    max={priceRange.max}
                  />
                  <span className="text-gray-400">to</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={filters.maxPrice || ''}
                    onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value ? parseFloat(e.target.value) : null })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500"
                    min={priceRange.min}
                    max={priceRange.max}
                  />
                </div>
                <div className="text-xs text-gray-500">
                  Range: {priceRange.min} - {priceRange.max}
                </div>
              </div>
            </div>

            {/* Duration Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-3">Max Duration</label>
              <select
                value={filters.maxDuration || ''}
                onChange={(e) => setFilters({ ...filters, maxDuration: e.target.value ? parseInt(e.target.value) : null })}
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="">No limit</option>
                <option value="180">3 hours</option>
                <option value="360">6 hours</option>
                <option value="720">12 hours</option>
                <option value="1440">24 hours</option>
              </select>
            </div>

            {/* Departure Time Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-3">Departure Time</label>
              <select
                value={filters.departureTime}
                onChange={(e) => setFilters({ ...filters, departureTime: e.target.value as Filters['departureTime'] })}
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="any">Any time</option>
                <option value="morning">Morning (6:00 - 12:00)</option>
                <option value="afternoon">Afternoon (12:00 - 18:00)</option>
                <option value="evening">Evening (18:00 - 22:00)</option>
                <option value="night">Night (22:00 - 6:00)</option>
              </select>
            </div>

            {/* Airlines Filter */}
            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-sm font-medium text-gray-300 mb-3">Airlines</label>
              <div className="max-h-40 overflow-y-auto bg-white/5 rounded-lg p-3 border border-white/10">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {allAirlines.map(airlineCode => (
                    <label key={airlineCode} className="flex items-center gap-2 cursor-pointer hover:bg-white/5 p-2 rounded">
                      <input
                        type="checkbox"
                        checked={filters.airlines.includes(airlineCode)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFilters({ ...filters, airlines: [...filters.airlines, airlineCode] });
                          } else {
                            setFilters({ ...filters, airlines: filters.airlines.filter(a => a !== airlineCode) });
                          }
                        }}
                        className="w-4 h-4 text-blue-500 bg-white/5 border-white/20 rounded focus:ring-blue-500 focus:ring-2"
                      />
                      <AirlineLogo airlineCode={airlineCode} size="sm" showName={true} />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Results List */}
      {sortedItineraries.length === 0 ? (
        <div className="card-dark p-8 text-center">
          <div className="text-gray-400 mb-2">No flights match your filters.</div>
          <button
            onClick={clearFilters}
            className="text-blue-400 hover:text-blue-300 text-sm"
          >
            Clear filters to see all results
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {sortedItineraries.map((itinerary, index) => renderItinerary(itinerary, index))}
        </div>
      )}
    </div>
  );
}

