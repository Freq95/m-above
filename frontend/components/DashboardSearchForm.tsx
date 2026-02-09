'use client';

import { useState, useEffect, useRef } from 'react';
import { format, addDays } from 'date-fns';

interface Location {
  type: string;
  code: string;
  name: string;
  cityName?: string;
  countryName?: string;
  fullName: string;
}

interface DashboardSearchFormProps {
  onSubmit: (request: {
    origin: string;
    destination: string;
    targetDate: string;
    minTripDays?: number;
    maxTripDays?: number;
    constraints?: {
      maxLayoverHours?: number;
      minLayoverHours?: number;
      maxStops?: number;
      allowSelfTransfer?: boolean;
    };
  }) => void;
  loading: boolean;
}

export default function DashboardSearchForm({ onSubmit, loading }: DashboardSearchFormProps) {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [targetDate, setTargetDate] = useState(format(addDays(new Date(), 30), 'yyyy-MM-dd'));
  const [minTripDays, setMinTripDays] = useState(3);
  const [maxTripDays, setMaxTripDays] = useState(14);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [maxLayoverHours, setMaxLayoverHours] = useState(24);
  const [minLayoverHours, setMinLayoverHours] = useState(0.5);
  const [maxStops, setMaxStops] = useState(3);
  const [allowSelfTransfer, setAllowSelfTransfer] = useState(true);

  // Autocomplete states
  const [originSuggestions, setOriginSuggestions] = useState<Location[]>([]);
  const [destinationSuggestions, setDestinationSuggestions] = useState<Location[]>([]);
  const [showOriginSuggestions, setShowOriginSuggestions] = useState(false);
  const [showDestinationSuggestions, setShowDestinationSuggestions] = useState(false);
  const originInputRef = useRef<HTMLInputElement>(null);
  const destinationInputRef = useRef<HTMLInputElement>(null);

  // Debounced search for locations
  useEffect(() => {
    if (origin.length < 2) {
      setOriginSuggestions([]);
      return;
    }

    const timeoutId = setTimeout(async () => {
      try {
        const response = await fetch(`http://localhost:3001/search/locations?q=${encodeURIComponent(origin)}&limit=10`);
        const data = await response.json();
        setOriginSuggestions(data.locations || []);
      } catch (error) {
        console.error('Error fetching origin locations:', error);
        setOriginSuggestions([]);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [origin]);

  useEffect(() => {
    if (destination.length < 2) {
      setDestinationSuggestions([]);
      return;
    }

    const timeoutId = setTimeout(async () => {
      try {
        const response = await fetch(`http://localhost:3001/search/locations?q=${encodeURIComponent(destination)}&limit=10`);
        const data = await response.json();
        setDestinationSuggestions(data.locations || []);
      } catch (error) {
        console.error('Error fetching destination locations:', error);
        setDestinationSuggestions([]);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [destination]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      origin: origin.trim(),
      destination: destination.trim(),
      targetDate,
      minTripDays,
      maxTripDays,
      constraints: {
        maxLayoverHours,
        minLayoverHours,
        maxStops,
        allowSelfTransfer,
      },
    });
  };

  const selectLocation = (location: Location, type: 'origin' | 'destination') => {
    if (type === 'origin') {
      setOrigin(location.code);
      setShowOriginSuggestions(false);
    } else {
      setDestination(location.code);
      setShowDestinationSuggestions(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card-dark p-8">
      <div className="space-y-6">
        <div className="text-center mb-6">
          <h2 className="text-3xl font-light text-white mb-2">Dashboard Search</h2>
          <p className="text-sm text-gray-400">
            Find the cheapest routes for trips of various durations
          </p>
        </div>

        {/* Origin with Autocomplete */}
        <div className="relative">
          <label className="block text-sm font-medium mb-3 text-gray-300">Origin</label>
          <input
            ref={originInputRef}
            type="text"
            value={origin}
            onChange={(e) => {
              setOrigin(e.target.value);
              setShowOriginSuggestions(true);
            }}
            onFocus={() => setShowOriginSuggestions(true)}
            onBlur={() => setTimeout(() => setShowOriginSuggestions(false), 200)}
            placeholder="Enter airport, city, or country (e.g., PAR, Paris, France)"
            className="input-dark w-full px-4 py-3"
            required
          />
          {showOriginSuggestions && originSuggestions.length > 0 && (
            <div className="absolute z-10 w-full mt-2 bg-[#1a1a1a] border border-white/10 rounded-2xl shadow-2xl max-h-60 overflow-auto">
              {originSuggestions.map((location, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => selectLocation(location, 'origin')}
                  className="w-full text-left px-4 py-3 hover:bg-white/5 focus:bg-white/5 focus:outline-none transition-colors first:rounded-t-2xl last:rounded-b-2xl"
                >
                  <div className="font-medium text-white">{location.name}</div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {location.code} • {location.fullName}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Destination with Autocomplete */}
        <div className="relative">
          <label className="block text-sm font-medium mb-3 text-gray-300">Destination</label>
          <input
            ref={destinationInputRef}
            type="text"
            value={destination}
            onChange={(e) => {
              setDestination(e.target.value);
              setShowDestinationSuggestions(true);
            }}
            onFocus={() => setShowDestinationSuggestions(true)}
            onBlur={() => setTimeout(() => setShowDestinationSuggestions(false), 200)}
            placeholder="Enter airport, city, or country (e.g., JFK, New York, USA)"
            className="input-dark w-full px-4 py-3"
            required
          />
          {showDestinationSuggestions && destinationSuggestions.length > 0 && (
            <div className="absolute z-10 w-full mt-2 bg-[#1a1a1a] border border-white/10 rounded-2xl shadow-2xl max-h-60 overflow-auto">
              {destinationSuggestions.map((location, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => selectLocation(location, 'destination')}
                  className="w-full text-left px-4 py-3 hover:bg-white/5 focus:bg-white/5 focus:outline-none transition-colors first:rounded-t-2xl last:rounded-b-2xl"
                >
                  <div className="font-medium text-white">{location.name}</div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {location.code} • {location.fullName}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Target Date */}
        <div>
          <label className="block text-sm font-medium mb-3 text-gray-300">
            Target Date (when you must be in destination)
          </label>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="input-dark w-full px-4 py-3"
            required
          />
          <p className="text-xs text-gray-400 mt-2">
            No flights will be scheduled on this date
          </p>
        </div>

        {/* Trip Duration Range */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-3 text-gray-300">Min Trip Days</label>
            <input
              type="number"
              value={minTripDays}
              onChange={(e) => setMinTripDays(Number(e.target.value))}
              min="3"
              max="30"
              className="input-dark w-full px-4 py-3"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-3 text-gray-300">Max Trip Days</label>
            <input
              type="number"
              value={maxTripDays}
              onChange={(e) => setMaxTripDays(Number(e.target.value))}
              min="3"
              max="30"
              className="input-dark w-full px-4 py-3"
              required
            />
          </div>
        </div>

        {/* Advanced Options */}
        <div className="border-t border-white/10 pt-6">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center justify-between w-full text-left"
          >
            <span className="text-sm font-medium text-gray-300">Advanced Options</span>
            <span className="text-gray-400">{showAdvanced ? '−' : '+'}</span>
          </button>
          
          {showAdvanced && (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-3 text-gray-300">Max Layover (hours)</label>
                  <input
                    type="number"
                    value={maxLayoverHours}
                    onChange={(e) => setMaxLayoverHours(parseFloat(e.target.value))}
                    min="1"
                    max="168"
                    step="0.5"
                    className="input-dark w-full px-4 py-3"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-3 text-gray-300">Min Layover (hours)</label>
                  <input
                    type="number"
                    value={minLayoverHours}
                    onChange={(e) => setMinLayoverHours(parseFloat(e.target.value))}
                    min="0.1"
                    max="24"
                    step="0.1"
                    className="input-dark w-full px-4 py-3"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-3 text-gray-300">Max Stops</label>
                  <input
                    type="number"
                    value={maxStops}
                    onChange={(e) => setMaxStops(parseInt(e.target.value))}
                    min="0"
                    max="5"
                    className="input-dark w-full px-4 py-3"
                  />
                </div>
                <div className="flex items-center">
                  <label className="flex items-center gap-3 text-sm font-medium text-gray-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowSelfTransfer}
                      onChange={(e) => setAllowSelfTransfer(e.target.checked)}
                      className="w-5 h-5 rounded border-white/20 bg-[#1a1a1a] text-blue-600 focus:ring-blue-500/50"
                    />
                    Allow Self-Transfer
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="button-primary w-full py-4 text-base disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600"
        >
          {loading ? 'Searching...' : 'Search Dashboard'}
        </button>
      </div>
    </form>
  );
}

