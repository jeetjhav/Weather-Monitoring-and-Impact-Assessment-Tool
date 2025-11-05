let airportDatabase = null;
let loadingPromise = null;

async function loadAirportDatabase() {
  if (airportDatabase) {
    return airportDatabase;
  }

  if (loadingPromise) {
    return loadingPromise;
  }
  
  loadingPromise = (async () => {
    try {
      const response = await fetch('/airportData.csv');
      if (!response.ok) {
        throw new Error(`Failed to fetch airport data: ${response.status}`);
      }
      
      const csvText = await response.text();
      const lines = csvText.split('\n');
      const database = new Map();
      
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const fields = parseCSVLine(line);
        if (fields.length < 6) continue;
        
        const ident = fields[1];
        const name = fields[3];
        const lat = parseFloat(fields[4]);
        const lon = parseFloat(fields[5]);
        
        if (!isNaN(lat) && !isNaN(lon) && ident) {
          database.set(ident, {
            code: ident,
            name: name,
            lat: lat,
            lon: lon
          });
        }
      }
      
      console.log(`Loaded ${database.size} airports`);
      airportDatabase = database;
      return database;
    } catch (error) {
      console.error('Error loading airport database:', error);
      airportDatabase = new Map();
      return airportDatabase;
    }
  })();

  return loadingPromise;
}

function parseCSVLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  
  fields.push(current);
  return fields;
}

export async function getAirportByICAO(icaoCode) {
  if (!icaoCode) return null;
  
  const database = await loadAirportDatabase();
  const cleanCode = icaoCode.trim().toUpperCase();
  const result = database.get(cleanCode);
  
  return result || null;
}

/**
 * Look up multiple airports by ICAO codes
 * @param {string[]} icaoCodes - Array of ICAO codes
 * @returns {Promise<Object[]>} Array of airport data objects (nulls filtered out)
 */
export async function getAirportsByICAO(icaoCodes) {
  if (!icaoCodes || !Array.isArray(icaoCodes)) return [];
  
  const results = await Promise.all(
    icaoCodes.map(code => getAirportByICAO(code))
  );
  
  return results.filter(airport => airport !== null);
}

/**
 * Preload the airport database (call this on app startup for better performance)
 */
export function preloadAirportDatabase() {
  loadAirportDatabase().catch(err => {
    console.error('Failed to preload airport database:', err);
  });
}

