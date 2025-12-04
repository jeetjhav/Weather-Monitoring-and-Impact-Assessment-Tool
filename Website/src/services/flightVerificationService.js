const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';
const CACHE_DURATION = 8 * 60 * 60 * 1000;

const flightCache = new Map();
/**
 *  Fetch flight data by callsign, with caching
 * @param {*} callsign the flights callsign 
 * @returns a data object containing flight information or null if not found
 */
export async function getFlightByCallsign(callsign) {
  if (!callsign) return null;
  
  const cleanCallsign = callsign.trim().toUpperCase();
  const cacheKey = `flight_${cleanCallsign}`;
  
  const cached = localStorage.getItem(cacheKey);
  const timestamp = localStorage.getItem(`${cacheKey}_ts`);
  
  if (cached && timestamp) {
    const age = Date.now() - parseInt(timestamp);
    if (age < CACHE_DURATION) {
      return JSON.parse(cached);
    }
  }
  
  if (flightCache.has(cleanCallsign)) {
    const { data, ts } = flightCache.get(cleanCallsign);
    if (Date.now() - ts < CACHE_DURATION) {
      return data;
    }
  }
  
  try {
    const response = await fetch(`${API_BASE}/api/flightaware/${cleanCallsign}`);
    
    if (!response.ok) return null;
    
    const result = await response.json();
    const flight = result.flights?.[0] || null;
    
    if (flight) {
      localStorage.setItem(cacheKey, JSON.stringify(flight));
      localStorage.setItem(`${cacheKey}_ts`, Date.now().toString());
      flightCache.set(cleanCallsign, { data: flight, ts: Date.now() });
      
      console.log(`Route for ${cleanCallsign}:`, flight.origin?.code_icao, '→', flight.destination?.code_icao);
    }
    
    return flight;
  } catch (error) {
    console.error(`Error fetching ${cleanCallsign}:`, error);
    return null;
  }
}
/**
 * Gets the airport info from flight data
 * @param {*} flight the flight data object
 * @returns a JSON object containing departure and arrival airport info
 */
export function getAirportInfo(flight) {
  if (!flight) return null;
  
  return {
    departure: {
      airport: flight.origin?.name || 'Unknown',
      iata: flight.origin?.code_iata || '',
      icao: flight.origin?.code_icao || '',
    },
    arrival: {
      airport: flight.destination?.name || 'Unknown',
      iata: flight.destination?.code_iata || '',
      icao: flight.destination?.code_icao || '',
    }
  };
}
