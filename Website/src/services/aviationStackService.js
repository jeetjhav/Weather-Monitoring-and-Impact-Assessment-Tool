// AviationStack service
const API_KEY = '8a6c3b4309971f9b50079eb39fa3ec86';
const BASE_URL = 'http://api.aviationstack.com/v1';
const CACHE_DURATION = 8 * 60 * 60 * 1000; // 8 hours

// in-memory cache
const flightCache = new Map();

// fetch specific flight by callsign
export async function getFlightByCallsign(callsign) {
  if (!callsign) return null;
  
  const cleanCallsign = callsign.trim().toUpperCase();
  const cacheKey = `flight_${cleanCallsign}`;
  
  // check localStorage cache
  const cached = localStorage.getItem(cacheKey);
  const timestamp = localStorage.getItem(`${cacheKey}_ts`);
  
  if (cached && timestamp) {
    const age = Date.now() - parseInt(timestamp);
    if (age < CACHE_DURATION) {
      return JSON.parse(cached);
    }
  }
  
  // check memory cache
  if (flightCache.has(cleanCallsign)) {
    const { data, ts } = flightCache.get(cleanCallsign);
    if (Date.now() - ts < CACHE_DURATION) {
      return data;
    }
  }
  
  // fetch from API
  try {
    const response = await fetch(`${BASE_URL}/flights?access_key=${API_KEY}&flight_icao=${cleanCallsign}`);
    if (!response.ok) return null;
    
    const result = await response.json();
    const flight = result.data?.[0] || null;
    
    if (flight) {
      // cache
      localStorage.setItem(cacheKey, JSON.stringify(flight));
      localStorage.setItem(`${cacheKey}_ts`, Date.now().toString());
      flightCache.set(cleanCallsign, { data: flight, ts: Date.now() });
      
      console.log(`Airport data for ${cleanCallsign}:`, flight.departure?.airport, '→', flight.arrival?.airport);
    }
    
    return flight;
  } catch (error) {
    console.error(`Error fetching ${cleanCallsign}:`, error);
    return null;
  }
}

// extract airport info
export function getAirportInfo(flight) {
  if (!flight) return null;
  
  return {
    departure: {
      airport: flight.departure?.airport || 'Unknown',
      iata: flight.departure?.iata || '',
      icao: flight.departure?.icao || '',
    },
    arrival: {
      airport: flight.arrival?.airport || 'Unknown',
      iata: flight.arrival?.iata || '',
      icao: flight.arrival?.icao || '',
    }
  };
}
