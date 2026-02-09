'use client';

import { SearchResult, Itinerary } from '@/types';
import { format, formatDistance, differenceInDays, isSameDay, parseISO } from 'date-fns';
import AirlineLogo, { getAirlinesFromItinerary } from './AirlineLogo';

interface SearchResultsProps {
  results: SearchResult;
}

export default function SearchResults({ results }: SearchResultsProps) {
  const formatDuration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const formatLayover = (hours: number): string => {
    if (hours < 1) return `${Math.round(hours * 60)}m`;
    return `${hours.toFixed(1)}h`;
  };

  const formatDateTime = (dateTime: string): { date: string; time: string; day: string } => {
    const date = parseISO(dateTime);
    return {
      date: format(date, 'MMM dd, yyyy'),
      time: format(date, 'HH:mm'),
      day: format(date, 'EEEE'), // Full day name (Monday, Tuesday, etc.)
    };
  };

  const getTripDays = (itinerary: Itinerary): { startDate: Date; endDate: Date; days: number } => {
    if (itinerary.segments.length === 0) {
      return { startDate: new Date(), endDate: new Date(), days: 0 };
    }
    const startDate = parseISO(itinerary.segments[0].departure);
    const endDate = parseISO(itinerary.segments[itinerary.segments.length - 1].arrival);
    const days = differenceInDays(endDate, startDate) + 1; // +1 to include start day
    return { startDate, endDate, days };
  };

  const renderItinerary = (itinerary: Itinerary, index: number) => {
    const tripDays = getTripDays(itinerary);
    const firstDeparture = itinerary.segments[0]?.departure;
    const lastArrival = itinerary.segments[itinerary.segments.length - 1]?.arrival;
    const departureInfo = firstDeparture ? formatDateTime(firstDeparture) : null;
    const arrivalInfo = lastArrival ? formatDateTime(lastArrival) : null;

    return (
      <div key={index} className="card-dark p-6 mb-4">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <div className="text-xl font-light text-white">
                {itinerary.origin} → {itinerary.destination}
              </div>
              {tripDays.days > 0 && (
                <span className="px-3 py-1 bg-blue-500/20 text-blue-300 text-xs font-medium rounded-full border border-blue-500/30">
                  {tripDays.days} day{tripDays.days !== 1 ? 's' : ''} trip
                </span>
              )}
            </div>
            
            {/* Departure Date & Time */}
            {departureInfo && (
              <div className="text-sm text-gray-300 mb-2">
                <span className="font-medium">Departure:</span>{' '}
                <span className="text-white">{departureInfo.day}, {departureInfo.date}</span>{' '}
                <span className="text-blue-400 font-semibold">at {departureInfo.time}</span>
              </div>
            )}
            
            {/* Arrival Date & Time */}
            {arrivalInfo && (
              <div className="text-sm text-gray-300 mb-2">
                <span className="font-medium">Arrival:</span>{' '}
                <span className="text-white">{arrivalInfo.day}, {arrivalInfo.date}</span>{' '}
                <span className="text-green-400 font-semibold">at {arrivalInfo.time}</span>
              </div>
            )}
            
            <div className="text-sm text-gray-400 mt-2">
              {formatDuration(itinerary.totalDuration)} • {itinerary.stops} stop{itinerary.stops !== 1 ? 's' : ''}
            </div>
            
            {/* Airlines */}
            {itinerary.segments.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {getAirlinesFromItinerary(itinerary.segments).map((airlineCode, idx) => (
                  <AirlineLogo 
                    key={idx} 
                    airlineCode={airlineCode} 
                    size="sm" 
                    showName={true}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="text-right ml-6">
            <div className="text-3xl font-light text-white">
              {itinerary.currency} {itinerary.price.toFixed(2)}
            </div>
            {itinerary.score !== undefined && (
              <div className="text-xs text-gray-400 mt-1">Score: {itinerary.score.toFixed(2)}</div>
            )}
          </div>
        </div>

        {/* Segments */}
        <div className="space-y-3 mb-4 border-t border-white/10 pt-4">
          {itinerary.segments.map((segment, segIndex) => {
            const depInfo = formatDateTime(segment.departure);
            const arrInfo = formatDateTime(segment.arrival);
            const isOvernight = !isSameDay(parseISO(segment.departure), parseISO(segment.arrival));
            
            return (
              <div key={segIndex} className="bg-white/5 p-4 rounded-xl border border-white/10">
                {/* Flight Segment Header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 bg-blue-500/20 text-blue-300 text-xs font-medium rounded-full border border-blue-500/30">
                      Flight {segIndex + 1}
                    </span>
                    {isOvernight && (
                      <span className="px-3 py-1 bg-orange-500/20 text-orange-300 text-xs font-medium rounded-full border border-orange-500/30">
                        Overnight
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-400">
                    {formatDuration(segment.duration)}
                  </div>
                </div>
                
                {/* Route */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex-1">
                    <div className="font-light text-lg text-white">{segment.from} → {segment.to}</div>
                    <div className="flex items-center gap-2 mt-1">
                      <AirlineLogo 
                        airlineCode={segment.airline} 
                        size="sm" 
                        showName={true}
                      />
                      <span className="text-sm text-gray-400">
                        {segment.flightNumber}
                      </span>
                    </div>
                  </div>
                </div>
                
                {/* Departure Details */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="border-r border-white/10 pr-4">
                    <div className="text-gray-400 text-xs mb-1">Departure</div>
                    <div className="font-semibold text-blue-400">{depInfo.time}</div>
                    <div className="text-gray-300">{depInfo.day}</div>
                    <div className="text-gray-400 text-xs">{depInfo.date}</div>
                    <div className="text-gray-300 mt-1">{segment.from}</div>
                  </div>
                  
                  <div>
                    <div className="text-gray-400 text-xs mb-1">Arrival</div>
                    <div className="font-semibold text-green-400">{arrInfo.time}</div>
                    <div className="text-gray-300">{arrInfo.day}</div>
                    <div className="text-gray-400 text-xs">{arrInfo.date}</div>
                    <div className="text-gray-300 mt-1">{segment.to}</div>
                  </div>
                </div>
                
                {/* Layover */}
                {segIndex < itinerary.segments.length - 1 && (
                  <div className="mt-3 pt-3 border-t border-white/10 border-dashed">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-gray-400">⏱️ Layover at {segment.to}:</span>
                      <span className="font-semibold text-orange-400">{formatLayover(itinerary.layovers[segIndex])}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Reasons & Warnings */}
        {itinerary.reasons && itinerary.reasons.length > 0 && (
          <div className="mb-3 p-3 bg-green-500/10 border border-green-500/30 rounded-xl">
            <div className="text-xs font-medium text-green-300 mb-1">Why this ranked:</div>
            <div className="text-xs text-green-400">{itinerary.reasons.join(', ')}</div>
          </div>
        )}
        {itinerary.warnings && itinerary.warnings.length > 0 && (
          <div className="mb-3 p-3 bg-orange-500/10 border border-orange-500/30 rounded-xl">
            <div className="text-xs font-medium text-orange-300 mb-1">Warnings:</div>
            <div className="text-xs text-orange-400">{itinerary.warnings.join(', ')}</div>
          </div>
        )}

        {/* Connection Type */}
        <div className="flex items-center gap-4 text-xs mb-3">
          {itinerary.isProtected && (
            <span className="bg-green-500/20 text-green-300 px-3 py-1 rounded-full border border-green-500/30">Protected Connection</span>
          )}
          {itinerary.isSelfTransfer && (
            <span className="bg-orange-500/20 text-orange-300 px-3 py-1 rounded-full border border-orange-500/30">Self-Transfer</span>
          )}
          <span className="text-gray-400">Provider: {itinerary.provider}</span>
        </div>

        {/* Booking Link */}
        {itinerary.bookingUrl && (
          <a
            href={itinerary.bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="button-primary block w-full text-center py-3 mt-2"
          >
            Book Now
          </a>
        )}
      </div>
    );
  };

  return (
    <div className="mt-8">
      <div className="mb-6 text-sm text-gray-400">
        Found {results.metadata.totalResults} results in {results.metadata.searchDuration}ms
        {results.metadata.cached && ' (cached)'}
      </div>

      {/* Debug Section */}
      {results.metadata.debug && (
        <details className="mb-6 card-dark p-6">
          <summary className="cursor-pointer font-medium text-gray-300 hover:text-white transition-colors">
            🔍 Debug Information
          </summary>
          <div className="mt-4 space-y-4">
            {/* Steps */}
            {results.metadata.debug.steps && results.metadata.debug.steps.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Steps:</h3>
                <ol className="list-decimal list-inside space-y-1 text-sm">
                  {results.metadata.debug.steps.map((step: string, idx: number) => (
                    <li key={idx} className="text-gray-700">{step}</li>
                  ))}
                </ol>
              </div>
            )}

            {/* Phase 1 */}
            {results.metadata.debug.phase1 && (
              <div>
                <h3 className="font-medium mb-3 text-white">Phase 1 (Exploration):</h3>
                <div className="text-sm text-gray-400">
                  <p>Duration: {results.metadata.debug.phase1.duration}ms</p>
                  <p>Candidates Found: {results.metadata.debug.phase1.candidatesFound}</p>
                </div>
              </div>
            )}

            {/* Phase 2 */}
            {results.metadata.debug.phase2 && (
              <div>
                <h3 className="font-medium mb-3 text-white">Phase 2 (Deep Search):</h3>
                <div className="text-sm text-gray-400">
                  <p>Duration: {results.metadata.debug.phase2.duration}ms</p>
                  <p>Raw Itineraries: {results.metadata.debug.phase2.itinerariesFound}</p>
                  {results.metadata.debug.normalizedCount !== undefined && (
                    <p>After Normalization: {results.metadata.debug.normalizedCount}</p>
                  )}
                  {results.metadata.debug.filteredCount !== undefined && (
                    <p>After Filtering: {results.metadata.debug.filteredCount}</p>
                  )}
                </div>
              </div>
            )}

            {/* Provider Results */}
            {results.metadata.debug.providerResults && results.metadata.debug.providerResults.length > 0 && (
              <div>
                <h3 className="font-medium mb-3 text-white">Provider Results:</h3>
                <ul className="list-disc list-inside space-y-1 text-sm text-gray-400">
                  {results.metadata.debug.providerResults.map((pr: any, idx: number) => (
                    <li key={idx}>
                      {pr.provider}: {pr.itinerariesCount} itineraries
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Errors */}
            {results.metadata.debug.errors && results.metadata.debug.errors.length > 0 && (
              <div>
                <h3 className="font-medium mb-3 text-red-400">Errors:</h3>
                <ul className="list-disc list-inside space-y-1 text-sm text-red-300">
                  {results.metadata.debug.errors.map((err: any, idx: number) => (
                    <li key={idx}>
                      {err.provider || err.step || 'Unknown'}: {err.error}
                      {err.origin && err.destination && (
                        <span className="text-gray-400"> ({err.origin} → {err.destination})</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Raw Debug JSON */}
            <details className="mt-4">
              <summary className="cursor-pointer text-sm text-gray-400 hover:text-gray-200 transition-colors">
                View Raw Debug JSON
              </summary>
              <pre className="mt-2 p-4 bg-white/5 rounded-xl text-xs overflow-auto max-h-96 border border-white/10 text-gray-300">
                {JSON.stringify(results.metadata.debug, null, 2)}
              </pre>
            </details>
          </div>
        </details>
      )}

      {/* Cheapest */}
      {results.cheapest.length > 0 && (
        <div className="mb-8">
          <h2 className="text-3xl font-light mb-6 text-white">Cheapest</h2>
          {results.cheapest.map((itinerary, index) => renderItinerary(itinerary, index))}
        </div>
      )}

      {/* Best Value */}
      {results.bestValue.length > 0 && (
        <div className="mb-8">
          <h2 className="text-3xl font-light mb-6 text-white">Best Value</h2>
          {results.bestValue.map((itinerary, index) => renderItinerary(itinerary, index))}
        </div>
      )}

      {/* Fastest */}
      {results.fastest.length > 0 && (
        <div className="mb-8">
          <h2 className="text-3xl font-light mb-6 text-white">Fastest</h2>
          {results.fastest.map((itinerary, index) => renderItinerary(itinerary, index))}
        </div>
      )}

      {/* All Results */}
      {results.all.length > 0 && (
        <div>
          <h2 className="text-3xl font-light mb-6 text-white">All Results</h2>
          {results.all.slice(0, 20).map((itinerary, index) => renderItinerary(itinerary, index))}
        </div>
      )}
    </div>
  );
}

