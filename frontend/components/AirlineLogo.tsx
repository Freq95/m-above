'use client';

import React, { useState } from 'react';

// Airline code to name mapping (common airlines)
const AIRLINE_NAMES: Record<string, string> = {
  'AF': 'Air France',
  'EK': 'Emirates',
  'LH': 'Lufthansa',
  'BA': 'British Airways',
  'AA': 'American Airlines',
  'DL': 'Delta',
  'UA': 'United Airlines',
  'TK': 'Turkish Airlines',
  'QR': 'Qatar Airways',
  'EY': 'Etihad Airways',
  'KL': 'KLM',
  'IB': 'Iberia',
  'LX': 'Swiss',
  'OS': 'Austrian Airlines',
  'SN': 'Brussels Airlines',
  'TP': 'TAP Air Portugal',
  'LO': 'LOT Polish Airlines',
  'RO': 'TAROM',
  'W6': 'Wizz Air',
  'FR': 'Ryanair',
  'U2': 'easyJet',
  'VY': 'Vueling',
  'PC': 'Pegasus Airlines',
  'FZ': 'Flydubai',
  'SV': 'Saudia',
  'MS': 'EgyptAir',
  'RJ': 'Royal Jordanian',
  'GF': 'Gulf Air',
  'KU': 'Kuwait Airways',
  'ME': 'Middle East Airlines',
  'J9': 'Jazeera Airways',
  'F3': 'Flyadeal',
  'XY': 'flynas',
  'G9': 'Air Arabia',
  'OV': 'SalamAir',
  'WY': 'Oman Air',
  'QF': 'Qantas',
  'SQ': 'Singapore Airlines',
  'CX': 'Cathay Pacific',
  'JL': 'Japan Airlines',
  'NH': 'All Nippon Airways',
  'KE': 'Korean Air',
  'OZ': 'Asiana Airlines',
  'TG': 'Thai Airways',
  'VN': 'Vietnam Airlines',
  'CI': 'China Airlines',
  'BR': 'EVA Air',
  'CA': 'Air China',
  'MU': 'China Eastern',
  'CZ': 'China Southern',
  'HU': 'Hainan Airlines',
  '9W': 'Jet Airways',
  'AI': 'Air India',
  '6E': 'IndiGo',
  'SG': 'SpiceJet',
  'UK': 'Vistara',
  'AC': 'Air Canada',
  'WS': 'WestJet',
  'LA': 'LATAM',
  'AV': 'Avianca',
  'CM': 'Copa Airlines',
  'AM': 'Aeromexico',
  'AR': 'Aerolineas Argentinas',
  'JJ': 'LATAM Brasil',
  'G3': 'Gol',
  'AD': 'Azul',
  'AS': 'Alaska Airlines',
  'B6': 'JetBlue',
  'NK': 'Spirit Airlines',
  'F9': 'Frontier Airlines',
  'HA': 'Hawaiian Airlines',
  'VX': 'Virgin America',
  'VS': 'Virgin Atlantic',
  'NZ': 'Air New Zealand',
  'VA': 'Virgin Australia',
  'QF': 'Qantas',
  'JQ': 'Jetstar',
  'QF': 'QantasLink',
};

interface AirlineLogoProps {
  airlineCode: string;
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
  className?: string;
}

export default function AirlineLogo({ 
  airlineCode, 
  size = 'md', 
  showName = true,
  className = '' 
}: AirlineLogoProps) {
  const code = airlineCode?.toUpperCase() || '';
  const airlineName = AIRLINE_NAMES[code] || code;
  
  // Try multiple logo sources for better reliability
  const logoUrls = [
    `https://logos.skyscnr.com/images/airlines/favicon/${code}.png`, // Skyscanner (most reliable)
    `https://content.airhex.com/content/logos/airlines_${code}_50_50_r.png`, // Airhex fallback
    `https://www.gstatic.com/flights/airline_logos/70px/${code}.png`, // Google fallback
  ];
  
  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  const [currentLogoIndex, setCurrentLogoIndex] = useState(0);
  const [logoError, setLogoError] = useState(false);

  const handleLogoError = () => {
    if (currentLogoIndex < logoUrls.length - 1) {
      setCurrentLogoIndex(currentLogoIndex + 1);
    } else {
      setLogoError(true);
    }
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {!logoError ? (
        <img
          src={logoUrls[currentLogoIndex]}
          alt={airlineName}
          className={`${sizeClasses[size]} rounded object-contain bg-white/10 p-0.5`}
          onError={handleLogoError}
        />
      ) : (
        <div className={`${sizeClasses[size]} rounded bg-white/10 flex items-center justify-center`}>
          <span className="text-xs font-bold text-gray-400">{code}</span>
        </div>
      )}
      {showName && (
        <span className="text-sm text-gray-300 font-medium">{airlineName}</span>
      )}
    </div>
  );
}

// Helper function to get unique airlines from segments
export function getAirlinesFromItinerary(segments: any[]): string[] {
  const airlines = new Set<string>();
  segments.forEach(segment => {
    if (segment.airline) {
      airlines.add(segment.airline.toUpperCase());
    }
  });
  return Array.from(airlines);
}

