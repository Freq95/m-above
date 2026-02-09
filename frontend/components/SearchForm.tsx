'use client';

import { useState } from 'react';
import { SearchRequest, OriginPool } from '@/types';
import { format, addDays } from 'date-fns';

interface SearchFormProps {
  onSubmit: (request: SearchRequest) => void;
  loading: boolean;
}

export default function SearchForm({ onSubmit, loading }: SearchFormProps) {
  const [originPools, setOriginPools] = useState<OriginPool[]>([
    { country: 'France', airports: ['PAR'] },
  ]);
  const [destination, setDestination] = useState('ANY');
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(addDays(new Date(), 30), 'yyyy-MM-dd'));
  const [maxLayoverHours, setMaxLayoverHours] = useState(48);
  const [minLayoverHours, setMinLayoverHours] = useState(1.5);
  const [maxStops, setMaxStops] = useState(2);
  const [allowSelfTransfer, setAllowSelfTransfer] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      originPools,
      destination,
      dateRange: {
        startDate,
        endDate,
      },
      constraints: {
        maxLayoverHours,
        minLayoverHours,
        maxStops,
        allowSelfTransfer,
      },
    });
  };

  const addOriginPool = () => {
    setOriginPools([...originPools, { country: '', airports: [] }]);
  };

  const updateOriginPool = (index: number, field: keyof OriginPool, value: any) => {
    const updated = [...originPools];
    if (field === 'airports') {
      updated[index].airports = value.split(',').map((a: string) => a.trim().toUpperCase());
    } else {
      updated[index][field] = value;
    }
    setOriginPools(updated);
  };

  return (
    <form onSubmit={handleSubmit} className="card-dark p-8">
      <div className="space-y-6">
        {/* Origin Pools */}
        <div>
          <label className="block text-sm font-medium mb-3 text-gray-300">Origin Pools</label>
          {originPools.map((pool, index) => (
            <div key={index} className="flex gap-2 mb-2">
              <input
                type="text"
                placeholder="Country"
                value={pool.country}
                onChange={(e) => updateOriginPool(index, 'country', e.target.value)}
                className="input-dark flex-1 px-4 py-3"
                required
              />
              <input
                type="text"
                placeholder="Airports (comma-separated, e.g., OTP,CLJ,TSR)"
                value={pool.airports.join(',')}
                onChange={(e) => updateOriginPool(index, 'airports', e.target.value)}
                className="input-dark flex-1 px-4 py-3"
                required
              />
            </div>
          ))}
          <button
            type="button"
            onClick={addOriginPool}
            className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
          >
            + Add Origin Pool
          </button>
        </div>

        {/* Destination */}
        <div>
          <label className="block text-sm font-medium mb-3 text-gray-300">Destination</label>
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Airport code, city, country, or 'ANY'"
            className="input-dark w-full px-4 py-3"
            required
          />
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-3 text-gray-300">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-dark w-full px-4 py-3"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-3 text-gray-300">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-dark w-full px-4 py-3"
              required
            />
          </div>
        </div>

        {/* Constraints */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Max Layover (hours)</label>
            <input
              type="number"
              value={maxLayoverHours}
              onChange={(e) => setMaxLayoverHours(Number(e.target.value))}
              className="w-full px-3 py-2 border rounded"
              min="1"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Min Layover (hours)</label>
            <input
              type="number"
              step="0.5"
              value={minLayoverHours}
              onChange={(e) => setMinLayoverHours(Number(e.target.value))}
              className="w-full px-3 py-2 border rounded"
              min="0.5"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Max Stops</label>
            <input
              type="number"
              value={maxStops}
              onChange={(e) => setMaxStops(Number(e.target.value))}
              className="w-full px-3 py-2 border rounded"
              min="0"
              max="3"
            />
          </div>
          <div className="flex items-center">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={allowSelfTransfer}
                onChange={(e) => setAllowSelfTransfer(e.target.checked)}
                className="rounded"
              />
              <span className="text-sm">Allow Self-Transfer</span>
            </label>
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="button-primary w-full py-4 text-base disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600"
        >
          {loading ? 'Searching...' : 'Search Flights'}
        </button>
      </div>
    </form>
  );
}

