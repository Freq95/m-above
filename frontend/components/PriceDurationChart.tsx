'use client';

import { Itinerary } from '@/types';

interface PriceDurationChartProps {
  itineraries: Itinerary[];
  currency?: string;
}

export default function PriceDurationChart({ itineraries, currency = 'EUR' }: PriceDurationChartProps) {
  if (itineraries.length === 0) return null;

  const prices = itineraries.map(it => it.price);
  const durations = itineraries.map(it => it.totalDuration / 60); // Convert to hours
  const maxPrice = Math.max(...prices);
  const minPrice = Math.min(...prices);
  const maxDuration = Math.max(...durations);
  const minDuration = Math.min(...durations);
  
  const priceRange = maxPrice - minPrice || 1;
  const durationRange = maxDuration - minDuration || 1;
  
  const xScale = (duration: number) => 60 + ((duration - minDuration) / durationRange) * 900;
  const yScale = (price: number) => 360 - ((price - minPrice) / priceRange) * 340;

  return (
    <div className="card-dark p-8">
      <h3 className="text-xl font-light mb-6 text-white">Price vs Duration (All {itineraries.length} Results)</h3>
      <div className="relative" style={{ height: '400px', width: '100%' }}>
        <svg width="100%" height="100%" viewBox="0 0 1000 400" className="border border-white/10 rounded-2xl">
          {/* Grid lines */}
          {Array.from({ length: 6 }).map((_, i) => {
            const price = minPrice + (priceRange / 5) * i;
            const y = yScale(price);
            return (
              <g key={`grid-y-${i}`}>
                <line x1="60" y1={y} x2="960" y2={y} stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="4,4" />
                <text x="55" y={y + 4} fill="#9ca3af" fontSize="10" textAnchor="end">
                  {price.toFixed(0)}
                </text>
              </g>
            );
          })}
          {Array.from({ length: 6 }).map((_, i) => {
            const duration = minDuration + (durationRange / 5) * i;
            const x = xScale(duration);
            return (
              <g key={`grid-x-${i}`}>
                <line x1={x} y1="20" x2={x} y2="360" stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="4,4" />
                <text x={x} y="375" fill="#9ca3af" fontSize="10" textAnchor="middle">
                  {duration.toFixed(1)}h
                </text>
              </g>
            );
          })}
          
          {/* Axes */}
          <line x1="60" y1="20" x2="60" y2="360" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
          <line x1="60" y1="360" x2="960" y2="360" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
          
          {/* Y-axis label (Price) */}
          <text x="20" y="200" transform="rotate(-90 20 200)" fill="#d1d5db" fontSize="12" fontWeight="500">
            Price ({currency})
          </text>
          
          {/* X-axis label (Duration) */}
          <text x="500" y="390" fill="#d1d5db" fontSize="12" fontWeight="500" textAnchor="middle">
            Duration (hours)
          </text>
          
          {/* Data points */}
          {itineraries.map((it, idx) => {
            const duration = it.totalDuration / 60; // hours
            const x = xScale(duration);
            const y = yScale(it.price);
            const color = it.stops === 0 ? '#10b981' : it.stops === 1 ? '#f59e0b' : '#ef4444';
            return (
              <circle
                key={idx}
                cx={x}
                cy={y}
                r="4"
                fill={color}
                opacity="0.6"
                className="hover:opacity-100 cursor-pointer"
              >
                <title>{`${currency} ${it.price.toFixed(2)} - ${duration.toFixed(1)}h - ${it.stops} stops`}</title>
              </circle>
            );
          })}
        </svg>
        <div className="mt-6 flex items-center justify-center gap-6 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span className="text-gray-300">Direct (0 stops)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <span className="text-gray-300">1 stop</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <span className="text-gray-300">2+ stops</span>
          </div>
        </div>
      </div>
    </div>
  );
}

