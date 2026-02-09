'use client';

import { useState, useEffect } from 'react';
import { format, addDays } from 'date-fns';
import { GoogleSearchRequest, Location } from '@/types';

interface GoogleSearchFormProps {
  onSubmit: (request: GoogleSearchRequest) => void;
  loading: boolean;
}

export default function GoogleSearchForm({ onSubmit, loading }: GoogleSearchFormProps) {
  const [tripType, setTripType] = useState<'round-trip' | 'one-way'>('round-trip');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [departureDate, setDepartureDate] = useState(format(addDays(new Date(), 7), 'yyyy-MM-dd'));
  const [returnDate, setReturnDate] = useState(format(addDays(new Date(), 14), 'yyyy-MM-dd'));
  const [passengers, setPassengers] = useState(1);
  const [maxStops, setMaxStops] = useState<number | undefined>(undefined);

  // Autocomplete states
  const [originSuggestions, setOriginSuggestions] = useState<Location[]>([]);
  const [destinationSuggestions, setDestinationSuggestions] = useState<Location[]>([]);
  const [showOriginSuggestions, setShowOriginSuggestions] = useState(false);
  const [showDestinationSuggestions, setShowDestinationSuggestions] = useState(false);

  // Debounced location search
  useEffect(() => {
    if (origin.length >= 2) {
      const timer = setTimeout(() => {
        searchLocations(origin, setOriginSuggestions);
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setOriginSuggestions([]);
    }
  }, [origin]);

  useEffect(() => {
    if (destination.length >= 2) {
      const timer = setTimeout(() => {
        searchLocations(destination, setDestinationSuggestions);
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setDestinationSuggestions([]);
    }
  }, [destination]);

  const searchLocations = async (query: string, setSuggestions: (locations: Location[]) => void) => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/search/locations?q=${encodeURIComponent(query)}&limit=5`);
      const data = await response.json();
      setSuggestions(data.locations || []);
    } catch (error) {
      console.error('Location search error:', error);
      setSuggestions([]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin || !destination || !departureDate) return;

    onSubmit({
      origin: origin.toUpperCase(),
      destination: destination.toUpperCase(),
      departureDate,
      returnDate: tripType === 'round-trip' ? returnDate : undefined,
      tripType,
      passengers,
      maxStops,
    });
  };

  const selectLocation = (location: Location, type: 'origin' | 'destination') => {
    const code = location.code;
    if (type === 'origin') {
      setOrigin(code);
      setShowOriginSuggestions(false);
    } else {
      setDestination(code);
      setShowDestinationSuggestions(false);
    }
  };

  return (
    <div className="card-dark p-6 mb-8">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Trip Type Toggle */}
        <div className="flex gap-2 mb-6">
          <button
            type="button"
            onClick={() => setTripType('round-trip')}
            className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${
              tripType === 'round-trip'
                ? 'bg-blue-500 text-white'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            Round trip
          </button>
          <button
            type="button"
            onClick={() => setTripType('one-way')}
            className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${
              tripType === 'one-way'
                ? 'bg-blue-500 text-white'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            One-way
          </button>
        </div>

        {/* Origin and Destination */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Origin */}
          <div className="relative">
            <label className="block text-sm font-medium text-gray-300 mb-2">From</label>
            <input
              type="text"
              value={origin}
              onChange={(e) => {
                setOrigin(e.target.value);
                setShowOriginSuggestions(true);
              }}
              onFocus={() => setShowOriginSuggestions(true)}
              placeholder="City or airport"
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-all"
              required
            />
            {showOriginSuggestions && originSuggestions.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-xl max-h-60 overflow-y-auto">
                {originSuggestions.map((location, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => selectLocation(location, 'origin')}
                    className="w-full px-4 py-3 text-left hover:bg-white/5 transition-colors border-b border-white/5 last:border-0"
                  >
                    <div className="font-medium text-white">{location.name}</div>
                    <div className="text-xs text-gray-400">{location.code} • {location.type}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Destination */}
          <div className="relative">
            <label className="block text-sm font-medium text-gray-300 mb-2">To</label>
            <input
              type="text"
              value={destination}
              onChange={(e) => {
                setDestination(e.target.value);
                setShowDestinationSuggestions(true);
              }}
              onFocus={() => setShowDestinationSuggestions(true)}
              placeholder="City or airport"
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-all"
              required
            />
            {showDestinationSuggestions && destinationSuggestions.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-xl max-h-60 overflow-y-auto">
                {destinationSuggestions.map((location, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => selectLocation(location, 'destination')}
                    className="w-full px-4 py-3 text-left hover:bg-white/5 transition-colors border-b border-white/5 last:border-0"
                  >
                    <div className="font-medium text-white">{location.name}</div>
                    <div className="text-xs text-gray-400">{location.code} • {location.type}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Departure</label>
            <input
              type="date"
              value={departureDate}
              onChange={(e) => setDepartureDate(e.target.value)}
              min={format(new Date(), 'yyyy-MM-dd')}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500 transition-all"
              required
            />
          </div>
          {tripType === 'round-trip' && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Return</label>
              <input
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                min={departureDate}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500 transition-all"
                required
              />
            </div>
          )}
        </div>

        {/* Passengers and Stops */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Passengers</label>
            <input
              type="number"
              value={passengers}
              onChange={(e) => setPassengers(parseInt(e.target.value) || 1)}
              min={1}
              max={9}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500 transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Max Stops (optional)</label>
            <select
              value={maxStops ?? ''}
              onChange={(e) => setMaxStops(e.target.value ? parseInt(e.target.value) : undefined)}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-blue-500 transition-all"
            >
              <option value="">No limit</option>
              <option value="0">Nonstop</option>
              <option value="1">1 stop</option>
              <option value="2">2 stops</option>
              <option value="3">3 stops</option>
            </select>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || !origin || !destination || !departureDate}
          className="w-full py-4 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-all shadow-lg hover:shadow-xl"
        >
          {loading ? 'Searching...' : 'Search flights'}
        </button>
      </form>
    </div>
  );
}

