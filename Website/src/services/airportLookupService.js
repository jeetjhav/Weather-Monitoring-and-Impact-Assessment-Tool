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
        
        if (fields[2]== 'heliport' || fields[2] == 'seaplane_base' || fields[2] == 'closed'){
          continue;
        }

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


/**
 * Helper to calculate the haversine distance between two objects. Used to find nearby airports.
 * @param {*} lat1 latitude of point 1
 * @param {*} lon1 longitude of point 1
 * @param {*} lat2 latitude of point 2
 * @param {*} lon2 longitude of point 2
 * @returns the distance in km between the two points
 */
function distanceKmBetween(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}



/**
 * Search for flights nearby a given flights latitude or longitude,
 * Searches the CSV for nearby airports. 
 * Used to implement the alternative routes button
 * @param {*} flightLat the flights latitude
 * @param {*} flightLon the flights longitude
 * @param {*} searchRadius the search radius in km to look find nearby airports
 * @returns A list of airport objects and their distances from the flight
 */
export async function getAirportsByDist(flightLat,flightLon, searchRadius) {
  //load up the csv
  const database = await loadAirportDatabase();
  let results =[]; //empty list that will contain the valid airport information
  //iterate through the map airport  
  for ( const airport of database.values()){
    //calculate the flight distance to the airport
    const dist = distanceKmBetween(flightLat,flightLon, airport.lat, airport.lon) ;
    //check if the airport is within the search radius
    if (dist < searchRadius){
      results.push([airport, dist]);
    }
}
  //sort the list of airports by closest to farthest
  results.sort((a,b) =>
    a[1] - b[1] //if the distance is bigger, move to the end
  );
  return results || null;
}
/**
 * A helper function that looks up the nearest airport for a grounded flight. Determines the location of a grounded flight
 * @param {*} flightLat The flights latitude
 * @param {*} flightLon The flights longitude
 * @param {*} maxDistance A threshold such of how far away the airport can be from the grounded flights location
 * @returns A single airport object that will be set as the destination. 
 */
export async function findGroundedAirportLocation(flightLat,flightLon, maxDistance) {
  //Abritraily large distance that will be minimized
  let minDist =99999;
  //load up the csv
  const database = await loadAirportDatabase();
  let results = null; //empty list that will contain the valid airport information
  //iterate through the database
  for ( const airport of database.values()){
    //calculate the flight distance to the airport
    const dist = distanceKmBetween(flightLat,flightLon, airport.lat, airport.lon) ;
    //find the smallest distance that is within the threshold
    if (dist < minDist && dist < maxDistance){
      minDist = dist;
      results = airport;
    }
  }
  return results || null;

}