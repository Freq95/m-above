/**
 * Airport to City mapping
 * Maps airport codes to their city codes for destination matching
 * This allows searches like "MIL" to match flights to "MXP" (Milan Malpensa)
 */

export const AIRPORT_TO_CITY: Record<string, string> = {
  // Milan airports
  'MXP': 'MIL', // Milan Malpensa
  'LIN': 'MIL', // Milan Linate
  'BGY': 'MIL', // Milan Bergamo
  
  // Paris airports
  'CDG': 'PAR', // Paris Charles de Gaulle
  'ORY': 'PAR', // Paris Orly
  'BVA': 'PAR', // Paris Beauvais
  
  // London airports
  'LHR': 'LON', // London Heathrow
  'LGW': 'LON', // London Gatwick
  'STN': 'LON', // London Stansted
  'LTN': 'LON', // London Luton
  'LCY': 'LON', // London City
  'SEN': 'LON', // London Southend
  
  // New York airports
  'JFK': 'NYC', // New York JFK
  'LGA': 'NYC', // New York LaGuardia
  'EWR': 'NYC', // New York Newark
  
  // Los Angeles airports
  'LAX': 'LAX', // Los Angeles (same)
  'BUR': 'LAX', // Burbank
  'SNA': 'LAX', // Orange County
  
  // Rome airports
  'FCO': 'ROM', // Rome Fiumicino
  'CIA': 'ROM', // Rome Ciampino
  
  // Berlin airports
  'BER': 'BER', // Berlin Brandenburg
  'SXF': 'BER', // Berlin Schönefeld (old)
  'TXL': 'BER', // Berlin Tegel (closed)
  
  // Madrid airports
  'MAD': 'MAD', // Madrid (same)
  'TOJ': 'MAD', // Madrid Torrejon
  
  // Barcelona airports
  'BCN': 'BCN', // Barcelona (same)
  'GRO': 'BCN', // Girona (serves Barcelona)
  
  // Dubai airports
  'DXB': 'DXB', // Dubai International
  'DWC': 'DXB', // Dubai World Central
  
  // Istanbul airports
  'IST': 'IST', // Istanbul Airport
  'SAW': 'IST', // Istanbul Sabiha Gökçen
  
  // Moscow airports
  'SVO': 'MOW', // Moscow Sheremetyevo
  'DME': 'MOW', // Moscow Domodedovo
  'VKO': 'MOW', // Moscow Vnukovo
  
  // Tokyo airports
  'NRT': 'TYO', // Tokyo Narita
  'HND': 'TYO', // Tokyo Haneda
  
  // Bangkok airports
  'BKK': 'BKK', // Bangkok Suvarnabhumi
  'DMK': 'BKK', // Bangkok Don Mueang
  
  // Singapore airports
  'SIN': 'SIN', // Singapore Changi
  'XSP': 'SIN', // Singapore Seletar
  
  // Sydney airports
  'SYD': 'SYD', // Sydney (same)
  'YSSY': 'SYD', // Sydney (IATA alternative)
  
  // Toronto airports
  'YYZ': 'YTO', // Toronto Pearson
  'YTZ': 'YTO', // Toronto City
  
  // Chicago airports
  'ORD': 'CHI', // Chicago O'Hare
  'MDW': 'CHI', // Chicago Midway
  
  // Washington airports
  'DCA': 'WAS', // Washington Reagan
  'IAD': 'WAS', // Washington Dulles
  'BWI': 'WAS', // Baltimore (serves Washington)
  
  // San Francisco airports
  'SFO': 'SFO', // San Francisco (same)
  'OAK': 'SFO', // Oakland
  'SJC': 'SFO', // San Jose
  
  // Houston airports
  'IAH': 'HOU', // Houston Intercontinental
  'HOU': 'HOU', // Houston Hobby
  
  // Miami airports
  'MIA': 'MIA', // Miami (same)
  'FLL': 'MIA', // Fort Lauderdale (serves Miami area)
  
  // Amsterdam airports
  'AMS': 'AMS', // Amsterdam (same)
  'EIN': 'AMS', // Eindhoven (serves Amsterdam area)
  
  // Frankfurt airports
  'FRA': 'FRA', // Frankfurt (same)
  'HHN': 'FRA', // Frankfurt Hahn
  
  // Munich airports
  'MUC': 'MUC', // Munich (same)
  'FMM': 'MUC', // Memmingen (serves Munich area)
  
  // Vienna airports
  'VIE': 'VIE', // Vienna (same)
  'SZG': 'VIE', // Salzburg (serves Vienna area)
  
  // Stockholm airports
  'ARN': 'STO', // Stockholm Arlanda
  'BMA': 'STO', // Stockholm Bromma
  'NYO': 'STO', // Stockholm Skavsta
  
  // Copenhagen airports
  'CPH': 'CPH', // Copenhagen (same)
  'MMX': 'CPH', // Malmö (serves Copenhagen area)
  
  // Oslo airports
  'OSL': 'OSL', // Oslo Gardermoen
  'TRF': 'OSL', // Oslo Torp
  'RYG': 'OSL', // Oslo Rygge
  
  // Dublin airports
  'DUB': 'DUB', // Dublin (same)
  'SNN': 'DUB', // Shannon (serves Dublin area)
  
  // Brussels airports
  'BRU': 'BRU', // Brussels (same)
  'CRL': 'BRU', // Brussels Charleroi
  
  // Lisbon airports
  'LIS': 'LIS', // Lisbon (same)
  'OPO': 'LIS', // Porto (serves Portugal, but different city)
  
  // Athens airports
  'ATH': 'ATH', // Athens (same)
  'SKG': 'ATH', // Thessaloniki (different city, but serves Greece)
  
  // Prague airports
  'PRG': 'PRG', // Prague (same)
  'BRQ': 'PRG', // Brno (different city)
  
  // Budapest airports
  'BUD': 'BUD', // Budapest (same)
  'DEB': 'BUD', // Debrecen (different city)
  
  // Warsaw airports
  'WAW': 'WAW', // Warsaw (same)
  'WMI': 'WAW', // Warsaw Modlin
  
  // Bucharest airports
  'OTP': 'BUH', // Bucharest Otopeni
  'BBU': 'BUH', // Bucharest Băneasa
  
  // Timisoara (user's origin)
  'TSR': 'TSR', // Timisoara (same)
  
  // Add more as needed...
};

/**
 * Get city code for an airport code
 * Returns the city code if airport belongs to a city, otherwise returns the airport code
 */
export function getCityForAirport(airportCode: string): string {
  if (!airportCode) return airportCode;
  const code = airportCode.toUpperCase();
  return AIRPORT_TO_CITY[code] || code;
}

/**
 * Check if two codes represent the same city/airport
 * Handles cases like MXP = MIL, CDG = PAR, etc.
 */
export function isSameCity(code1: string, code2: string): boolean {
  if (!code1 || !code2) return false;
  const c1 = code1.toUpperCase();
  const c2 = code2.toUpperCase();
  
  // Direct match
  if (c1 === c2) return true;
  
  // Check if both map to same city
  const city1 = getCityForAirport(c1);
  const city2 = getCityForAirport(c2);
  
  return city1 === city2;
}

/**
 * Normalize destination code to city code
 * If user searches for "MIL", we should also search for "MXP", "LIN", "BGY"
 * If user searches for "MXP", we should recognize it as "MIL"
 */
export function normalizeDestinationToCity(destination: string): string {
  return getCityForAirport(destination);
}

/**
 * Get all airport codes for a city code
 * Returns array of airport codes that belong to this city
 */
export function getAirportsForCity(cityCode: string): string[] {
  if (!cityCode) return [];
  const code = cityCode.toUpperCase();
  const airports: string[] = [code]; // Include the city code itself
  
  // Find all airports that map to this city
  for (const [airport, city] of Object.entries(AIRPORT_TO_CITY)) {
    if (city === code) {
      airports.push(airport);
    }
  }
  
  return [...new Set(airports)]; // Remove duplicates
}

