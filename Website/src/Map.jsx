// Website/src/Map.jsx
import "./Map.css";
import { useEffect, useRef, useState } from "react";
import L, { point } from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-easyprint";
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";
import "leaflet.geodesic";
import {
  getFlightByCallsign,
  getAirportInfo,
} from "./services/flightVerificationService";
import { getAirportByICAO } from "./services/airportLookupService";
import { getAirportsByDist } from "./services/airportLookupService";
import { findGroundedAirportLocation } from "./services/airportLookupService";
import * as Zones from "./components/constants.js";

L.Marker.prototype.options.icon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

// ============================================= Global Variables =============================================

// Temperature (°C)
let TEMP_SAFE_MIN = 5;
let TEMP_SAFE_MAX = 36;
let TEMP_MEDIUM_MAX = 41;
let TEMP_HIGH_COLD = -20;
let TEMP_HIGH_HOT = 48;

// Wind speeds (m/s)
let WIND_LOW = 8;
let WIND_MEDIUM = 13;
let WIND_HIGH = 18; // Anything above is highest

// Wind gust (m/s)
let GUST_LOW = 5;
let GUST_MEDIUM = 8;
let GUST_HIGH = 13; // Anything above is highest

// Precipitation
const PRECIP_LOW = ["Rain", "drizzle"];
const PRECIP_MEDIUM = ["Heavy rain"];
const PRECIP_MEDIUM_HIGH = [
  "Sleet",
  "Snow",
  "Freezing Rain",
  "Thunderstorm",
  "Tornado",
  "Squall",
];
const PRECIP_HIGH = ["Hail"];
//other precipitation: clouds, fog

// Score weights
let RISK_WEIGHT_LOW = 1;
let RISK_WEIGHT_MEDIUM = 3;
let RISK_WEIGHT_MEDIUM_HIGH = 5;
let RISK_WEIGHT_HIGH = 8;

// Total score thresholds
let RISK_THRESHOLD_MEDIUM = 4;
let RISK_THRESHOLD_MEDIUM_HIGH = 8;
let RISK_THRESHOLD_HIGH = 12;

// Zone size (°)
let ZONE_SIZE_US = 5;
let ZONE_SIZE_EUROPE = 10;
let ZONE_SIZE_ALASKA = 5;
let ZONE_SIZE_HAWAII = 5;
let ZONE_SIZE_SOUTH_AMERICA = 5;
let ZONE_SIZE_NORTH_AFRICA = 5;
let ZONE_SIZE_TRANS_ATLANTIC = 5;

//boolean that determines if an airport should be shown for filtering
const SHOW_DEMO_AIRPORTS = true;
// Demo airports (hardcoded into the map) Most are NetJets Frequently Based Operations
const DEMO_AIRPORTS = [
  { code: "KCMH", name: "Columbus (NetJets HQ)", lat: 39.998, lon: -82.891 },
  {
    code: "KTEB",
    name: "Teterboro (NYC Biz Aviation)",
    lat: 40.85,
    lon: -74.06,
  },
  { code: "KAPA", name: "Centennial (Denver)", lat: 39.57, lon: -104.849 },
  { code: "KDAL", name: "Dallas Love Field", lat: 32.847, lon: -96.851 },
  { code: "KLAS", name: "Las Vegas", lat: 36.084, lon: -115.153 },
  { code: "EGGW", name: "London Luton", lat: 51.874, lon: -0.368 },
  {
    code: "KHPN",
    name: "Westchester County Airport",
    lat: 41.0683,
    lon: -73.7087,
  },
  { code: "KPBI", name: "Palm Beach Airport", lat: 26.6857, lon: -80.0928 },
  { code: "KBOS", name: "Boston Logon Airport", lat: 42.3656, lon: -71.0096 },
  { code: "KJAC", name: "Jackson Hole Airport", lat: 43.6088, lon: -110.7376 },
  { code: "KMDW", name: "Chicago Midway Airport", lat: 41.7868, lon: -87.7522 },
  { code: "KSDL", name: "Scottsdale Airport", lat: 33.6204, lon: -111.9153 },
  { code: "KEGE", name: "Eagle County Airport", lat: 39.6423, lon: -106.917 },
  {
    code: "LFPG",
    name: "Paris Charles de Gaulle Airport",
    lat: 49.0079,
    lon: 2.5508,
  },
  {
    code: "LPPT",
    name: "Lisbon Humberto Delgado Airport",
    lat: 38.7742,
    lon: -9.1342,
  },
  { code: "LIMC", name: "Milan Malpensa Airport", lat: 45.6301, lon: 8.7231 },
];

/**
 * creates a small circle icon for airports that adjust with the zoom
 * @param {*} hex the risk color of the flight in hex
 * @returns a leaflet div icon
 */
const makeairportIcon = (hex) =>
  L.divIcon({
    className: "airport-dot",
    html: `<div style="
    width:12px;height:12px;border-radius:50%;
    background:${hex};border:2px solid #000;box-shadow:0 0 2px rgba(0,0,0,.4);
  "></div>`,
    iconSize: [12, 12],
    iconAnchor: [6, 6],
  });

// API endpoints
const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
const PROXY_URL = `${API}/api/flights`;
const OPENWEATHER_API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;

// Base map URLs
const TILE_URLS = {
  satellite:
    "https://api.maptiler.com/maps/satellite/{z}/{x}/{y}.jpg?key=3VvJutzcnzqzLuFD42EP",
  osm: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
};

// Weather layers URLs
const WEATHER_LAYERS = {
  precipitation: `https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=${OPENWEATHER_API_KEY}`,
  clouds: `https://tile.openweathermap.org/map/clouds_new/{z}/{x}/{y}.png?appid=${OPENWEATHER_API_KEY}`,
  wind: `https://tile.openweathermap.org/map/wind_new/{z}/{x}/{y}.png?appid=${OPENWEATHER_API_KEY}`,
  temp: `https://tile.openweathermap.org/map/temp_new/{z}/{x}/{y}.png?appid=${OPENWEATHER_API_KEY}`,
  pressure: `https://tile.openweathermap.org/map/pressure_new/{z}/{x}/{y}.png?appid=${OPENWEATHER_API_KEY}`,
};

/**
 * Converts ms to knots for flights
 * @param {*} ms the speed in meters per second
 * @returns the speed in knots
 */
const msToKnots = (ms) => Math.round(ms * 1.94384);

/**
 * Converts meters to feet
 * @param {*} m meters to be converted
 * @returns the feet conversion
 */
const metersToFeet = (m) => Math.round(m * 3.28084);
/**
 * Formats ETA in hours and minutes
 * @param {*} min the ETA in minutes
 * @returns a string representing the ETA in hours and minutes
 */
const formatEtaHM = (min) => {
  if (min == null || !Number.isFinite(min)) return "En-route";
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h <= 0) return `${r} min`;
  if (r <= 0) return `${h}h`;
  return `${h}h ${r}m`;
};
/**
 * Helper that determines the NetJets region based on the callsign prefix
 * @param {*} cs the flights callsign
 * @returns the flights region (that appears in flight Popups)
 */
const getNetJetsRegion = (cs) => {
  if (!cs) return "NetJets (Unknown Region)";
  if (cs.startsWith("EJA")) return "NetJets US";
  if (cs.startsWith("NJE")) return "NetJets Europe";
  if (cs.startsWith("NJU")) return "NetJets UK";
  if (cs.startsWith("NEJ")) return "NetJets China";
  return "NetJets (Unknown Region)";
};

/**
 * helper that checks if a plane matches the filter criteria
 * @param {*} riskPoints the risk score of the flight
 * @returns the associated risk color
 */
const getRiskZoneForPoints = (riskPoints) => {
  if (riskPoints > 11) return "red";
  if (riskPoints >= 8 && riskPoints <= 11) return "orange";
  if (riskPoints >= 4 && riskPoints <= 7) return "yellow";
  return "green";
};

//
/**
 * A helper function that determines which temperature is the worst one from a list of temperatures
 * @param {*} listofTemp a list of temperatures
 * @returns The worst temperature based of the risk score parameters.
 */
const determineWorstTemperature = (listofTemp) => {
  let listofscores = [];
  //detemine the highest temperature
  const highTemp = Math.max(...listofTemp);
  //determine the lowest temperature
  const lowTemp = Math.min(...listofTemp);

  //how far is it from the safe values
  const highDeviation = Math.max(0, highTemp - TEMP_SAFE_MAX);
  const lowDeviation = Math.max(0, TEMP_SAFE_MIN - lowTemp);

  //the farther away from 0, the riskest temp
  return highDeviation > lowDeviation ? highTemp : lowTemp;
};

/**
 * Determines the risk score for flights and zones based on weather paramenters given by sponsor
 * @param {*} temperature the temperature in Kelvin
 * @param {*} windSpeed the wind speed in m/s
 * @param {*} windGusts the wind gusts in m/s
 * @param {*} precipitationType the type of precipitation
 * @returns a risk score value
 */
const setRiskCounter = (
  temperature,
  windSpeed,
  windGusts,
  precipitationType
) => {
  const tempCelsius = temperature - 273.15;
  let count = 0;

  // Temperature risk
  if (tempCelsius === undefined || tempCelsius === null) {
    count += RISK_WEIGHT_LOW;
  }
  if (tempCelsius >= TEMP_SAFE_MIN && tempCelsius <= TEMP_SAFE_MAX) {
    count += RISK_WEIGHT_LOW;
  } else if (tempCelsius > TEMP_SAFE_MAX && tempCelsius <= TEMP_MEDIUM_MAX) {
    count += RISK_WEIGHT_MEDIUM;
  } else if (
    (tempCelsius >= TEMP_MEDIUM_MAX && tempCelsius <= TEMP_HIGH_HOT) ||
    (tempCelsius >= TEMP_HIGH_COLD && tempCelsius < TEMP_SAFE_MIN)
  ) {
    count += RISK_WEIGHT_MEDIUM_HIGH;
  } else if (tempCelsius < TEMP_HIGH_COLD || tempCelsius > TEMP_HIGH_HOT) {
    count += RISK_WEIGHT_HIGH;
  }

  // Wind speed risk
  if (windSpeed < WIND_LOW || windSpeed === undefined || windSpeed === null) {
    count += RISK_WEIGHT_LOW;
  } else if (windSpeed < WIND_MEDIUM) {
    count += RISK_WEIGHT_MEDIUM;
  } else if (windSpeed < WIND_HIGH) {
    count += RISK_WEIGHT_MEDIUM_HIGH;
  } else {
    count += RISK_WEIGHT_HIGH;
  }

  // Wind gust risk
  if (windGusts < GUST_LOW || windGusts === undefined || windGusts === null) {
    count += RISK_WEIGHT_LOW;
  } else if (windGusts <= GUST_MEDIUM) {
    count += RISK_WEIGHT_MEDIUM;
  } else if (windGusts <= GUST_HIGH) {
    count += RISK_WEIGHT_MEDIUM_HIGH;
  } else {
    count += RISK_WEIGHT_HIGH;
  }

  // Precipitation risk
  if (PRECIP_LOW.includes(precipitationType)) {
    count += RISK_WEIGHT_LOW;
  } else if (PRECIP_MEDIUM.includes(precipitationType)) {
    count += RISK_WEIGHT_MEDIUM;
  } else if (PRECIP_MEDIUM_HIGH.includes(precipitationType)) {
    count += RISK_WEIGHT_MEDIUM_HIGH;
  } else if (PRECIP_HIGH.includes(precipitationType)) {
    count += RISK_WEIGHT_HIGH;
  }

  return count;
};

/**
 * Determines the risk color based on the risk score (adjustable in settings)
 * @param {*} riskCount the risk score
 * @returns a risk color hex
 */
const setRiskColor = (riskCount) => {
  if (riskCount > RISK_THRESHOLD_HIGH) return "#ff0000"; // red
  else if (riskCount > RISK_THRESHOLD_MEDIUM_HIGH) return "#ff8c00"; // orange
  else if (riskCount > RISK_THRESHOLD_MEDIUM) return "#ffff00"; // yellow
  else return "#00ff00"; // green
};
/**
 * Generate a color to see the risk determination of a wind speed. Used in popups for flights, airports and zones
 * @param {*} windSpeed the windspeed of a flight
 * @returns the color the dot next to the wind speed will be filled in
 */
const setWindSpeedRiskColor = (windSpeed) => {
  if (windSpeed > WIND_HIGH) return "#ff0000";
  else if (windSpeed > WIND_MEDIUM) return "#ff8c00";
  else if (windSpeed > WIND_LOW) return "#ffff00";
  else return "#00ff00";
};
/**
 * Generate a color to see the risk determination of a wind gust. Used in popups for flights, airports and zones
 * @param {*} windGust the given windgust
 * @returns the color the dot next to the wind speed will be filled in based off its risk severity
 */
const setWindGustRiskColor = (windGust) => {
  if (windGust > GUST_HIGH) return "#ff0000";
  else if (windGust > GUST_MEDIUM) return "#ff8c00";
  else if (windGust > GUST_LOW) return "#ffff00";
  else return "#00ff00";
};
/**
 * Generate a color to see the risk determination of a temperature. Used in popups for flights, airports and zones
 * @param {*} temp the given temperature (in Celsius)
 * @returns the color the dot next to the wind speed will be filled in based off its risk severity
 */
const setTempRiskColor = (temp) => {
  if (temp < TEMP_HIGH_COLD || temp > TEMP_HIGH_HOT) return "#ff0000";
  else if (
    (temp >= TEMP_MEDIUM_MAX && temp <= TEMP_HIGH_HOT) ||
    (temp >= TEMP_HIGH_COLD && temp < TEMP_SAFE_MIN)
  )
    return "#ff8c00";
  else if (temp > TEMP_SAFE_MAX && temp <= TEMP_MEDIUM_MAX) return "#ffff00";
  else if (temp >= TEMP_SAFE_MIN && temp <= TEMP_SAFE_MAX) return "#00ff00";
  else return "#00ff00";
};

// Which zone region a point falls in (origin + size)
/**
 * Determines which region of the risk zones a given point is located in. Uses the region size and region to
 * snap to the risk zones center later. Defaults to the US zone size if not defined.
 * There is some overlap in regions. The order of checks determines priority.
 * @param {*} lat the lattitude of the point
 * @param {*} lon the longitude of the point
 * @returns an object containting the minLat, minLon and zone size of the region
 */
function regionForPoint(lat, lon) {
  // Europe (10° grid)
  if (lat >= 35 && lat <= 57 && lon >= -11 && lon <= 50) {
    return { minLat: 35, minLon: -11, size: ZONE_SIZE_EUROPE };
  }
  // US mainland (5° grid)
  else if (lat >= 26 && lat <= 49 && lon >= -124 && lon <= -67) {
    return { minLat: 26, minLon: -124, size: ZONE_SIZE_US };
  }
  // Alaska (5° grid)
  else if (lat >= 51 && lat <= 71 && lon >= -188 && lon <= -129) {
    return { minLat: 51, minLon: -188, size: ZONE_SIZE_ALASKA };
  }
  // Hawaii (5° grid)
  else if (lat >= 17 && lat <= 29 && lon >= -179 && lon <= -153) {
    return { minLat: 17, minLon: -179, size: ZONE_SIZE_HAWAII };
  }
  //South America
  else if (lat >= -56 && lat <= 12 && lon >= -81 && lon <= -34) {
    return { minLat: -56, minLon: -81, size: ZONE_SIZE_SOUTH_AMERICA };
  }
  //North Africa
  //Overlaps with Europe, Europe has precedence
  else if (lat >= 9 && lat <= 36 && lon >= -15 && lon <= 57) {
    return { minLat: 9, minLon: -15, size: ZONE_SIZE_NORTH_AFRICA };
  }
  //transatlantic Ocean
  else if (lat >= 0 && lat <= 70 && lon >= -80 && lon <= -10) {
    return { minLat: 0, minLon: -80, size: ZONE_SIZE_TRANS_ATLANTIC };
  }
  // Fallback: Whater the Us degree is anchored at 0
  return { minLat: 0, minLon: 0, size: ZONE_SIZE_US };
}

/**
 * Snap to the zone’s grid center using that region’s origin
 * @param {*} lat the lattitude of the point
 * @param {*} lon the lobngitude of the point
 * @param {*} param2 the object returned by regionForPoint {minimum lat of region, minimum longitude of the region, and zone size of the points region}
 * @returns a new lat and lon point of the grids center
 */
function snapToZoneGridCenter(lat, lon, { minLat, minLon, size }) {
  const latIdx = Math.round((lat - minLat) / size);
  const lonIdx = Math.round((lon - minLon) / size);
  return { lat: minLat + latIdx * size, lon: minLon + lonIdx * size };
}

/**
 * The haversine distance between two given points (km)
 * @param {*} lat1 latitude of point 1
 * @param {*} lon1 longitude of point 1
 * @param {*} lat2 latitude of point 2
 * @param {*} lon2 longitude of point 2
 * @returns the haversine distance in km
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

//
/**
 * Initial bearing (deg) from A to B
 * @param {*} lat1 the latitude of point 1
 * @param {*} lon1 the longitude of point 1
 * @param {*} lat2 the latitude of point 2
 * @param {*} lon2 the longitude of point 2
 * @returns the bearing in degrees
 */
function bearingBetween(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δλ = toRad(lon2 - lon1);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const θ = Math.atan2(y, x);
  return (toDeg(θ) + 360) % 360;
}

/**
 *  Project a point D km ahead along a bearing from (lat, lon).
 * @param {*} latDeg the latitude of the starting point
 * @param {*} lonDeg the longitude of the starting point
 * @param {*} bearingDeg the bearing in degrees (the direction it should move forward)
 * @param {*} distanceKm the total distance to travel forward in km
 * @returns a new lat and lon point that is projected in the desired direction
 */
function projectPoint(latDeg, lonDeg, bearingDeg, distanceKm) {
  const R = 6371; // km
  const brng = (bearingDeg * Math.PI) / 180;
  const lat1 = (latDeg * Math.PI) / 180;
  const lon1 = (lonDeg * Math.PI) / 180;
  const dR = distanceKm / R;

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(dR) +
      Math.cos(lat1) * Math.sin(dR) * Math.cos(brng)
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(brng) * Math.sin(dR) * Math.cos(lat1),
      Math.cos(dR) - Math.sin(lat1) * Math.sin(lat2)
    );

  return {
    lat: (lat2 * 180) / Math.PI,
    lon: (((lon2 * 180) / Math.PI + 540) % 360) - 180,
  };
}

/**
 * Estimate when aircraft will reach orange/red zone along route
 * @param {*} lat the latitude of point
 * @param {*} lon the longitude of the point
 * @param {*} Destlat the latitude of the destination
 * @param {*} Destlon the longitude of the destination
 * @param {*} groundspeedMps the groundspeed of the aircraft in m/s
 * @returns  an object containing the timestamp of when the aircraft will reach the high risk zone,  distance to the high risk zone in km, risk band, and  risk color. If no high risk zone is found within the lookahead distance, returns null.
 */
async function estimateRiskETA(lat, lon, Destlat, Destlon, groundspeedMps) {
  const totalKm = distanceKmBetween(lat, lon, Destlat, Destlon);
  const brg = bearingBetween(lat, lon, Destlat, Destlon);
  const kmPerSec = Math.max(groundspeedMps || 0, 1) / 1000;
  const STEP_KM = 50;
  const MAX_LOOKAHEAD_KM = 2000;

  const here = await getRiskAtPoint(lat, lon);
  if (here.points >= 8) {
    return { ts: Date.now(), atKm: 0, band: here.band, color: here.color };
  }

  let traveled = 0;
  const limit = Math.min(totalKm, MAX_LOOKAHEAD_KM);

  while (traveled < limit) {
    traveled += STEP_KM;
    const p = projectPoint(lat, lon, brg, traveled);
    const risk = await getRiskAtPoint(p.lat, p.lon);
    if (risk.points >= 8) {
      const seconds = traveled / kmPerSec;
      return {
        ts: Date.now() + Math.round(seconds * 1000),
        atKm: Math.round(traveled),
        band: risk.band,
        color: risk.color,
      };
    }
  }
  return null;
}

// Cache weather lookups per snapped cell (2 min TTL)
const aheadRiskCache = new Map();
const CACHE_TTL_MS = 120_000;
/**
 * Gets the associated risk values and weather parameters for a given point nearest zone grid center
 * @param {*} lat the latitude of the point
 * @param {*} lon the longitude of the point
 * @param {*} fifteenMinInterval interval of time of 15 moinutes to see accurate data on the wind direction at that time. defaults at 0
 * @returns a  JSON object containing the risk color, band, points, timestamp, grid lat/lon, temperature (K), wind speed (m/s), wind gust (m/s), precipitation type, and wind direction (degrees)
 */
async function getRiskAtPoint(lat, lon, fifteenMinInterval = 0) {
  const cfg = regionForPoint(lat, lon); // { minLat, minLon, size }
  const { lat: gLat, lon: gLon } = snapToZoneGridCenter(lat, lon, cfg);

  // Store the snapped location of a grid center.
  const key = `${gLat.toFixed(2)},${gLon.toFixed(2)},${cfg.size}`;
  const hit = aheadRiskCache.get(key);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) return hit;

  // Open weather call
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${gLat}&lon=${gLon}&appid=${OPENWEATHER_API_KEY}`;
  const mateoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${gLat}&longitude=${gLon}&hourly=wind_direction_180m`;
  try {
    const r = await fetch(url);
    const mateo_r = await fetch(mateoUrl);

    if (!r.ok) throw new Error(`owm ${r.status}`);
    if (!mateo_r.ok) throw new Error(`owm ${mateo_r.status}`);

    const j = await r.json();
    const mateo_j = await mateo_r.json();

    const tempK = j?.main?.temp;
    const wind = j?.wind?.speed;
    const gust = j?.wind?.gust;
    const precip = j?.weather?.[0]?.main;
    const windDirection =
      mateo_j.hourly.wind_direction_180m[fifteenMinInterval];

    const points = setRiskCounter(tempK, wind, gust, precip);
    const color = setRiskColor(points);
    const band =
      points > 11
        ? "High"
        : points >= 8
        ? "High/Medium"
        : points >= 4
        ? "Medium"
        : "Low/No";

    const val = {
      color,
      band,
      points,
      ts: Date.now(),
      gLat,
      gLon,
      tempK,
      wind,
      gust,
      precip,
      windDirection,
    };
    aheadRiskCache.set(key, val);
    return val;
  } catch {
    const val = { color: "#00ff00", band: "Low/No", points: 0, ts: Date.now() };
    aheadRiskCache.set(key, val);
    return val;
  }
}

/**
 * Determines midpoints based on a flights prospective route. The function returns the position of midpoints.
 * Longer flights have more midpoints. Roughtly 1 midpoint for thirty minutes taken to get to destination. Used to make
 * routePointMatrix determine a flights prospective route risk
 * @param {*} origin the flights current point in [lat, lon]
 * @param {*} destination the destination of the current points in [lat, lon]
 * @param {*} speed the speed the flight is traveling in m/s
 * @returns a list of lat lon points along the flights route including origin and destination. Format: [[lat, lon], [lat, lon], ...]
 */
function routePointRead(origin, destination, speed) {
  const [originLat, originLon] = origin;
  const [destLat, destLon] = destination;
  //determine the angle between the two points
  const angle = bearingBetween(originLat, originLon, destLat, destLon);
  const speedKmHr = speed * 3.6; //convert m/s to km/hr
  let listofRoutePoints = [];
  //add the flights origin and destination to the list
  listofRoutePoints.push([originLat, originLon]);
  //compute the haversine distance
  const distance = distanceKmBetween(originLat, originLon, destLat, destLon);
  if (distance) {
    let flightHours = distance / (speedKmHr / 2); //point for each hour traveled
    const midpointAmnt = Math.max(1, Math.floor(flightHours));
    //const midpointAmnt = 3;
    //let midpointDistance = distance/midpointAmnt;
    const step = distance / midpointAmnt;
    //determine location of each point and store in list
    for (let i = 1; i < midpointAmnt + 1; i++) {
      //break into section and add the sections up incrementally
      const d = step * i;
      //find the lat, lon of the new distance in the angle
      const p = projectPoint(originLat, originLon, angle, d);
      listofRoutePoints.push([p.lat, p.lon]);

      //console.log("point added in routePoint ahead:", [p.lat, p.lon]);
    }
  }
  //list of lat and lon of mid points [[lat,lon], [lat,lon]]
  return listofRoutePoints;
}

/**
 * Guesses a flights destination. Use to determine points to read for risk calculations. Searches the nearest demo airport that is
 * in the direction of the flight by a threshold of angle.
 * @param {*} heading the direction the flight is heading (degrees)
 * @param {*} latitude the latitude of the flight
 * @param {*} longitude the longitude of the flight
 * @param {*} groundedStatus Whether the flight is grounded (bool). If so it will search up the nearest airport by the airport lookup service
 * @returns a destination in the format: "[[airport.lat, airport.lon], airport.name, airport.code]"
 */
const setDestination = async (heading, latitude, longitude, groundedStatus) => {
  let setDest = [[39.998, -82.891], "columbus"]; // default
  let dist = 1e9;
  //if a flight is grounded, set the destination to its current loacation
  if (groundedStatus === true) {
    //check if there is a nearby airport according to the csv:
    const closestAirport = await findGroundedAirportLocation(
      latitude,
      longitude,
      10
    );
    if (closestAirport)
      return [[latitude, longitude], closestAirport.name, closestAirport.code];
    else
      return (setDest = [
        [latitude, longitude],
        "Grounded Area",
        "No valid code",
      ]); //The flight is not at a recognized airport, but it is clearly landed.
  }
  DEMO_AIRPORTS.forEach((airport) => {
    const d = (latitude - airport.lat) ** 2 + (longitude - airport.lon) ** 2;
    //calculate the angle from the flight to the destination
    const angleToDest = bearingBetween(
      latitude,
      longitude,
      airport.lat,
      airport.lon
    );
    //if the flight is facing towards the airport, return true
    let facingAirport = true;
    if (
      Math.abs(angleToDest - heading) > 150 &&
      Math.abs(angleToDest - heading) < 210
    ) {
      facingAirport = false;
    } else {
      facingAirport = true;
    }
    if (d < dist && facingAirport) {
      dist = d;
      setDest = [[airport.lat, airport.lon], airport.name, airport.code];
    }
  });
  return setDest;
};

/**
 * Plane icon (SVG), rotated by heading.
 * @param {*} heading the direction the aircraft should be pointed
 * @param {*} color the risk color the aircraft should be filled in
 * @returns an aircraft icon that appears on the map.
 */
const createAircraftIcon = (heading, color = "#43A047") =>
  L.divIcon({
    className: "aircraft-marker",
    html: `
      <div style="transform: rotate(${heading || 0}deg);
      width: 25px;
      height: 25px;
      filter: drop-shadow(0 0 8px rgba(0,0,0,0.9));">
        <svg width="25" height="25" viewBox="0 0 25 25" fill="${color}" xmlns="http://www.w3.org/2000/svg">
          <path d="M9.02999 21.69L11.36 19.73C11.71 19.43 12.29 19.43 12.64 19.73L14.97 21.69C15.51 21.96 16.17 21.69 16.37 21.11L16.81 19.78C16.92 19.46 16.81 18.99 16.57 18.75L14.3 16.47C14.13 16.31 14 15.99 14 15.76V12.91C14 12.49 14.31 12.29 14.7 12.45L19.61 14.57C20.38 14.9 21.01 14.49 21.01 13.65V12.36C21.01 11.69 20.51 10.92 19.89 10.66L14.3 8.25C14.14 8.18 14 7.97 14 7.79V4.79C14 3.85 13.31 2.74 12.47 2.31c-.3-.15-.65-.15-.95 0-.84.43-1.53 1.55-1.53 2.49V7.8c0 .18-.14.39-.3.46L4.11 10.67C3.49 10.92 2.99 11.69 2.99 12.36v1.29c0 .84.63 1.25 1.4.92l4.91-2.12c.38-.17.7.04.7.47v2.85c0 .23-.13.55-.29.71l-2.27 2.28c-.24.24-.35.71-.24 1.02l.44 1.33c.18.58.84.85 1.35.58Z"/>
        </svg>
      </div>
    `,
    iconSize: [25, 25],
    iconAnchor: [10, 10],
  });
/**
 * Ununesd code. Creates a. wind arrow icon that could appear on the map.
 * @param {*} windSpeed the wind speed at a given location
 * @param {*} windDirection the wind direction at a given location
 * @returns an arrow icon that is pointed in the direction of the wind
 */
const createWindIcon = (windSpeed = 0, windDirection = 0) =>
  //<svg viewBox="-2.4 -2.4 28.80 28.80" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round" stroke="#000000" stroke-width="0.24000000000000005"></g><g id="SVGRepo_iconCarrier"> <path d="M12 4V20M12 4L8 8M12 4L16 8" stroke="#000000" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"></path> </g></svg>
  L.divIcon({
    className: "wind-icon",
    html: `<div style="transform: rotate(${windDirection || 0}deg);
        width: 25px;
        height: 25px;
        <svg viewBox="-2.4 -2.4 28.80 28.80" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round" stroke="#000000" stroke-width="0.24000000000000005"></g><g id="SVGRepo_iconCarrier"> <path d="M12 4V20M12 4L8 8M12 4L16 8" stroke="#000000" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"></path> </g><
        /svg>
        </div>
        `,
    iconSize: [25, 25],
    iconAnchor: [10, 10],
  });
/**
 * Creates an html svg that is an arrow pointed in the way of the wind Direction for flight popups
 * @param {*} windSpeed The speed of the wind
 * @param {*} windGust the wind gust
 * @param {*} windDirection the direction in degrees the wind is moving in.
 * @returns an html object that shows an arrow pointed in the way of the wind Direction for flight popups
 */
const createWindArrowHTML = (windSpeed, windGust, windDirection) => {
  //type used to dictate the color the symbol should be
  const type =
    windSpeed > WIND_HIGH || windGust > GUST_HIGH
      ? "strong"
      : windSpeed > WIND_MEDIUM || windGust > GUST_MEDIUM
      ? "moderate_high"
      : windSpeed > WIND_LOW || windGust > GUST_LOW
      ? "moderate"
      : "light";
  return `
          <div style="display:inline-block; transform:rotate(${
            windDirection || 0
          }deg); width:18px; height:18px; vertical-align:middle; margin-left:4px;filter:drop-shadow(0 0 1px black);">
            <svg class="wind-arrow-popup ${type}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:100%; height:100%;">
              <path d="M12 4V20M12 4L8 8M12 4L16 8"/>
            </svg>
          </div>
        `;
};
/**
 * Loads the precipitation graphic on Popups. These svgs were sourced from https://github.com/basmilius/weather-icons. The icons were free to use for the public.
 * Some adjustments were made to make the svg apparent on the white background.
 * @param {*} precipitation the precipitation it wants to show up on the html
 */
const createPrecipitationGraphicHTML = (precipitation) => {
  if (!precipitation) {
    return ""; // or return empty string
  }
  const type = precipitation.toLowerCase();

  if (type == "clear" || type == "none") {
    return createSunnyPopup();
  } else if (type.includes("cloud")) return createCloudyPopup();
  else if (type.includes("freezing rain")) return createFreezingRainPopup();
  else if (type.includes("heavy rain")) return createHeavyRainPopup();
  else if (type.includes("rain")) return createRainyPopup();
  else if (type.includes("drizzle")) return createDrizzlePopup();
  else if (type.includes("tornado")) return createTornadoPopup();
  else if (type.includes("fog") || type.includes("mist"))
    return createFogPopup();
  else if (type.includes("sleet")) return createSleetPopup();
  else if (type.includes("snow")) return createSnowPopup();
  else if (type.includes("thunderstorm")) return createThunderstormPopup();
  else if (type.includes("Squall")) return createSquallPopup();
};
/**
 * Gives access to the animated sun svg.
 * @returns the sun svg
 */
const createSunnyPopup = () => {
  return ` 
  <div style = "display:inline-block;width:50px; height:50px; vertical-align:middle; margin-left:4px;">
    <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">
        <defs>
            <linearGradient id="sunny-a" x1="149.99" y1="119.24" x2="234.01" y2="264.76" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="#fbbf24"/>
                <stop offset="0.45" stop-color="#fbbf24"/>
                <stop offset="1" stop-color="#f59e0b"/>
            </linearGradient>
            <symbol id="sunny-b" viewBox="0 0 384 384">
    =
                <circle cx="192" cy="192" r="84" stroke="#f8af18" stroke-miterlimit="10" stroke-width="6" fill="url(#sunny-a)"/>

      
                <path d="M192,61.66V12m0,360V322.34M284.17,99.83l35.11-35.11M64.72,319.28l35.11-35.11m0-184.34L64.72,64.72M319.28,319.28l-35.11-35.11M61.66,192H12m360,0H322.34" fill="none" stroke="#fbbf24" stroke-linecap="round" stroke-miterlimit="10" stroke-width="24">
                    <animateTransform
                        attributeName="transform"
                        additive="sum"
                        type="rotate"
                        values="0 192 192; 45 192 192"
                        dur="6s"
                        repeatCount="indefinite"/>
                </path>
            </symbol>
        </defs>
        <use width="384" height="384" transform="translate(64 64)" xlink:href="#sunny-b"/>
    </svg>
  </div>`;
};
/**
 * Gives access to the animated rain svg.
 * @returns the rain svg for popups
 */
const createRainyPopup = () => {
  return ` 
  <div style = "display:inline-block;width:50px; height:50px; vertical-align:middle; margin-left:4px;">
    <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">
        <defs>
            <linearGradient id="rainy-a" x1="99.45" y1="30.68" x2="232.64" y2="261.37" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="#f3f7fe"/>
                <stop offset="0.45" stop-color="#f3f7fe"/>
                <stop offset="1" stop-color="#deeafb"/>
            </linearGradient>
            <linearGradient id="rainy-b" x1="1381.32" y1="-1144.67" x2="1399.47" y2="-1097.39" gradientTransform="translate(-1189.41 1353.24) rotate(-9)" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="#0b65ed"/>
                <stop offset="0.45" stop-color="#0a5ad4"/>
                <stop offset="1" stop-color="#0950bc"/>
            </linearGradient>
            <linearGradient id="rainy-c" x1="1436.71" y1="-1137" x2="1454.86" y2="-1089.72" gradientTransform="translate(-1189.32 1354.33) rotate(-9)" xlink:href="#rainy-b"/>
            <linearGradient id="rainy-d" x1="1492.12" y1="-1129.34" x2="1510.27" y2="-1082.06" gradientTransform="translate(-1189.24 1355.43) rotate(-9)" xlink:href="#rainy-b"/>
            <symbol id="rainy-e" viewBox="0 0 350 222">
                <path d="M291,107c-.85,0-1.68.09-2.53.13A83.9,83.9,0,0,0,135.6,42.92,55.91,55.91,0,0,0,51,91a56.56,56.56,0,0,0,.8,9.08A60,60,0,0,0,63,219c1.35,0,2.67-.11,4-.2v.2H291a56,56,0,0,0,0-112Z" stroke="04368bff" stroke-miterlimit="10" stroke-width="6" fill="url(#rainy-a)"/>
            </symbol>
            <symbol id="rainy-f" viewBox="0 0 129 57" overflow="visible">
                <!-- raindrop-1 -->
                <path d="M8.5,56.5a8,8,0,0,1-8-8V8.5a8,8,0,0,1,16,0v40A8,8,0,0,1,8.5,56.5Z" stroke="#0a5ad4" stroke-miterlimit="10" fill="url(#rainy-b)" opacity="0">
                    <animateTransform
                        id="rainy-x1"
                        attributeName="transform"
                        additive="sum"
                        type="translate"
                        values="0 -60; 0 60"
                        begin="0s; rainy-x1.end+.33s"
                        dur=".67s"/>

                    <animate
                        id="rainy-y1"
                        attributeName="opacity"
                        values="0; 1; 0"
                        begin="0s; rainy-y1.end+.33s"
                        dur=".67s"
                        keyTimes="0; .25; 1"/>
                </path>

                <!-- raindrop-2 -->
                <path d="M64.5,56.5a8,8,0,0,1-8-8V8.5a8,8,0,0,1,16,0v40A8,8,0,0,1,64.5,56.5Z" stroke="#0a5ad4" stroke-miterlimit="10" fill="url(#rainy-c)" opacity="0">
                    <animateTransform
                        id="rainy-x2"
                        attributeName="transform"
                        additive="sum"
                        type="translate"
                        values="0 -60; 0 60"
                        begin=".33s; rainy-x2.end+.33s"
                        dur=".67s"/>

                    <animate
                        id="rainy-y2"
                        attributeName="opacity"
                        values="0; 1; 0"
                        begin=".33s; rainy-y2.end+.33s"
                        dur=".67s"
                        keyTimes="0; .25; 1"/>
                </path>

                <!-- raindrop-3 -->
                <path d="M120.5,56.5a8,8,0,0,1-8-8V8.5a8,8,0,0,1,16,0v40A8,8,0,0,1,120.5,56.5Z" stroke="#0a5ad4" stroke-miterlimit="10" fill="url(#rainy-d)" opacity="0">
                    <animateTransform
                        id="rainy-x3"
                        attributeName="transform"
                        additive="sum"
                        type="translate"
                        values="0 -60; 0 60"
                        begin="-.33s; rainy-x3.end+.33s"
                        dur=".67s"/>

                    <animate
                        id="rainy-y3"
                        attributeName="opacity"
                        values="0; 1; 0"
                        begin="-.33s; rainy-y3.end+.33s"
                        dur=".67s"
                        keyTimes="0; .25; 1"/>
                </path>
            </symbol>
        </defs>
        <use width="350" height="222" transform="translate(81 145)" xlink:href="#rainy-e"/>
        <use width="129" height="57" transform="translate(191.5 343.5)" xlink:href="#rainy-f"/>
    </svg>
  </div>`;
};
/**
 * Gives access to the animated cloud svg.
 * @returns The cloud svg for popups
 */
const createCloudyPopup = () => {
  return ` 
  <div style = "display:inline-block;width:50px; height:50px; vertical-align:middle; margin-left:4px;">
    <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">
      <defs>
          <linearGradient id="cloudy-a" x1="99.45" y1="30.68" x2="232.64" y2="261.37" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#f3f7fe"/>
              <stop offset="0.45" stop-color="#f3f7fe"/>
              <stop offset="1" stop-color="#deeafb"/>
          </linearGradient>
          <symbol id="cloudy-b" viewBox="0 0 350 222">
              <!-- cloud -->
              <path d="M291,107c-.85,0-1.68.09-2.53.13A83.9,83.9,0,0,0,135.6,42.92,55.91,55.91,0,0,0,51,91a56.56,56.56,0,0,0,.8,9.08A60,60,0,0,0,63,219c1.35,0,2.67-.11,4-.2v.2H291a56,56,0,0,0,0-112Z" stroke="#04368bff" stroke-miterlimit="10" stroke-width="6" fill="url(#cloudy-a)"/>
          </symbol>
      </defs>
      <use width="350" height="222" transform="translate(81 145)" xlink:href="#cloudy-b">
          <animateTransform
              attributeName="transform"
              additive="sum"
              type="translate"
              values="-18 0; 18 0; -18 0"
              dur="6s"
              repeatCount="indefinite"/>
      </use>
    </svg>
  </div>`;
};
/**
 * Gives access to the animated drizzle svg.
 * @returns  the drizzle svg
 */
const createDrizzlePopup = () => {
  return ` 
    <div style = "display:inline-block;width:50px; height:50px; vertical-align:middle; margin-left:4px;">
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">
          <defs>
              <linearGradient id="drizzle-a" x1="99.45" y1="30.68" x2="232.64" y2="261.37" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stop-color="#f3f7fe"/>
                  <stop offset="0.45" stop-color="#f3f7fe"/>
                  <stop offset="1" stop-color="#deeafb"/>
              </linearGradient>
              <linearGradient id="drizzle-b" x1="1314.78" y1="-739.91" x2="1324.24" y2="-715.27" gradientTransform="translate(-989.44 1287.05) rotate(-9)" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stop-color="#0b65ed"/>
                  <stop offset="0.45" stop-color="#0a5ad4"/>
                  <stop offset="1" stop-color="#0950bc"/>
              </linearGradient>
              <linearGradient id="drizzle-c" x1="1370.09" y1="-731.15" x2="1379.55" y2="-706.51" xlink:href="#drizzle-b"/>
              <linearGradient id="drizzle-d" x1="1425.4" y1="-722.39" x2="1434.86" y2="-697.75" xlink:href="#drizzle-b"/>
              <symbol id="drizzle-e" viewBox="0 0 350 222">
                  <path d="M291,107c-.85,0-1.68.09-2.53.13A83.9,83.9,0,0,0,135.6,42.92,55.91,55.91,0,0,0,51,91a56.56,56.56,0,0,0,.8,9.08A60,60,0,0,0,63,219c1.35,0,2.67-.11,4-.2v.2H291a56,56,0,0,0,0-112Z" stroke="#e6effc" stroke-miterlimit="10" stroke-width="6" fill="url(#drizzle-a)"/>
              </symbol>
          </defs>

          <!-- cloud -->
          <use width="350" height="222" transform="translate(81 145)" xlink:href="#drizzle-e"/>

          <!-- raindrop-1 -->
          <path d="M200,376a8,8,0,0,1-8-8V356a8,8,0,0,1,16,0v12A8,8,0,0,1,200,376Z" stroke="#0a5ad4" stroke-miterlimit="10" fill="url(#drizzle-b)" opacity="0">
              <animateTransform
                  id="drizzle-x1"
                  attributeName="transform"
                  additive="sum"
                  type="translate"
                  values="0 -32; 0 -32; 0 120;"
                  begin="0s; drizzle-x1.end+1s"
                  dur="1s"
                  keyTimes="0; .25; 1"/>

              <animate
                  id="drizzle-y1"
                  attributeName="opacity"
                  values="0; 1; 0"
                  begin="0s; drizzle-y1.end+1s"
                  dur="1s"
                  keyTimes="0; .25; 1"/>
          </path>

          <!-- raindrop-2 -->
          <path d="M256,376a8,8,0,0,1-8-8V356a8,8,0,0,1,16,0v12A8,8,0,0,1,256,376Z" stroke="#0a5ad4" stroke-miterlimit="10" fill="url(#drizzle-c)" opacity="0">
              <animateTransform
                  id="drizzle-x2"
                  attributeName="transform"
                  additive="sum"
                  type="translate"
                  values="0 -32; 0 -32; 0 120;"
                  begin="1.34s; drizzle-x2.end+1s"
                  dur="1s"
                  keyTimes="0; .25; 1"/>

              <animate
                  id="drizzle-y2"
                  attributeName="opacity"
                  values="0; 1; 0"
                  begin="1.34s; drizzle-y2.end+1s"
                  dur="1s"
                  keyTimes="0; .25; 1"/>
          </path>

          <!-- raindrop-3 -->
          <path d="M312,376a8,8,0,0,1-8-8V356a8,8,0,0,1,16,0v12A8,8,0,0,1,312,376Z" stroke="#0a5ad4" stroke-miterlimit="10" fill="url(#drizzle-d)" opacity="0">
              <animateTransform
                  id="drizzle-x3"
                  attributeName="transform"
                  additive="sum"
                  type="translate"
                  values="0 -32; 0 -32; 0 120;"
                  begin=".67s; drizzle-x3.end+1s"
                  dur="1s"
                  keyTimes="0; .25; 1"/>

              <animate
                  id="drizzle-y3"
                  attributeName="opacity"
                  values="0; 1; 0"
                  begin=".67s; drizzle-y3.end+1s"
                  dur="1s"
                  keyTimes="0; .25; 1"/>
          </path>
      </svg>
    </div>;`;
};
/**
 * Gives access to the animated extreme rain svg
 * @returns the extreme rain svg
 */
const createHeavyRainPopup = () => {
  return `
    <div style = "display:inline-block;width:50px; height:50px; vertical-align:middle; margin-left:4px;">
        <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">
        <defs>
            <linearGradient id="heavy-rain-a" x1="52.74" y1="9.62" x2="133.36" y2="149.27" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="#9ca3af"/>
                <stop offset="0.45" stop-color="#9ca3af"/>
                <stop offset="1" stop-color="#6b7280"/>
            </linearGradient>
            <linearGradient id="heavy-rain-b" x1="99.45" y1="30.68" x2="232.64" y2="261.37" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="#6b7280"/>
                <stop offset="0.45" stop-color="#6b7280"/>
                <stop offset="1" stop-color="#4b5563"/>
            </linearGradient>
            <linearGradient id="heavy-rain-c" x1="1381.32" y1="-1144.67" x2="1399.47" y2="-1097.39" gradientTransform="translate(-1189.41 1353.24) rotate(-9)" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="#0b65ed"/>
                <stop offset="0.45" stop-color="#0a5ad4"/>
                <stop offset="1" stop-color="#0950bc"/>
            </linearGradient>
            <linearGradient id="heavy-rain-d" x1="1436.71" y1="-1137" x2="1454.86" y2="-1089.72" gradientTransform="translate(-1189.32 1354.33) rotate(-9)" xlink:href="#heavy-rain-c"/>
            <linearGradient id="heavy-rain-e" x1="1492.12" y1="-1129.34" x2="1510.27" y2="-1082.06" gradientTransform="translate(-1189.24 1355.43) rotate(-9)" xlink:href="#heavy-rain-c"/>
            <symbol id="heavy-rain-g" viewBox="0 0 200.26 126.12">
                <path d="M.5,93.18a32.44,32.44,0,0,0,32.44,32.44H162.69v-.12c.77,0,1.53.12,2.31.12a34.75,34.75,0,0,0,6.49-68.89A32.38,32.38,0,0,0,123,23.62,48.58,48.58,0,0,0,34.4,60.81c-.49,0-1-.07-1.46-.07A32.44,32.44,0,0,0,.5,93.18Z" stroke="#848b98" stroke-miterlimit="10" fill="url(#heavy-rain-a)"/>
            </symbol>
            <symbol id="heavy-rain-h" viewBox="0 0 350 222">
                <path d="M291,107c-.85,0-1.68.09-2.53.13A83.9,83.9,0,0,0,135.6,42.92,55.91,55.91,0,0,0,51,91a56.56,56.56,0,0,0,.8,9.08A60,60,0,0,0,63,219c1.35,0,2.67-.11,4-.2v.2H291a56,56,0,0,0,0-112Z" stroke="#5b6472" stroke-miterlimit="10" stroke-width="6" fill="url(#heavy-rain-b)"/>
            </symbol>
            <symbol id="heavy-rain-f" viewBox="0 0 398 222" overflow="visible">
                <!-- dark-cloud -->
                <use width="200.26" height="126.12" transform="translate(198 27)" xlink:href="#heavy-rain-g">
                    <animateTransform
                        attributeName="transform"
                        additive="sum"
                        type="translate"
                        values="-9 0; 9 0; -9 0"
                        dur="6s"
                        repeatCount="indefinite"/>
                </use>

                <!-- black-cloud -->
                <use width="350" height="222" xlink:href="#heavy-rain-h">
                    <animateTransform
                        attributeName="transform"
                        additive="sum"
                        type="translate"
                        values="-18 0; 18 0; -18 0"
                        dur="6s"
                        repeatCount="indefinite"/>
                </use>
            </symbol>
            <symbol id="heavy-rain-i" viewBox="0 0 129 57" overflow="visible">
                <!-- raindrop-1 -->
                <path d="M8.5,56.5a8,8,0,0,1-8-8V8.5a8,8,0,0,1,16,0v40A8,8,0,0,1,8.5,56.5Z" stroke="#0a5ad4" stroke-miterlimit="10" fill="url(#heavy-rain-c)" opacity="0">
                    <animateTransform
                        id="heavy-rain-x1"
                        attributeName="transform"
                        additive="sum"
                        type="translate"
                        values="0 -60; 0 60"
                        begin="0s; heavy-rain-x1.end+.33s"
                        dur=".67s"/>

                    <animate
                        id="heavy-rain-y1"
                        attributeName="opacity"
                        values="0; 1; 0"
                        begin="0s; heavy-rain-y1.end+.33s"
                        dur=".67s"
                        keyTimes="0; .25; 1"/>
                </path>

                <!-- raindrop-2 -->
                <path d="M64.5,56.5a8,8,0,0,1-8-8V8.5a8,8,0,0,1,16,0v40A8,8,0,0,1,64.5,56.5Z" stroke="#0a5ad4" stroke-miterlimit="10" fill="url(#heavy-rain-d)" opacity="0">
                    <animateTransform
                        id="heavy-rain-x2"
                        attributeName="transform"
                        additive="sum"
                        type="translate"
                        values="0 -60; 0 60"
                        begin=".33s; heavy-rain-x2.end+.33s"
                        dur=".67s"/>

                    <animate
                        id="heavy-rain-y2"
                        attributeName="opacity"
                        values="0; 1; 0"
                        begin=".33s; heavy-rain-y2.end+.33s"
                        dur=".67s"
                        keyTimes="0; .25; 1"/>
                </path>

                <!-- raindrop-3 -->
                <path d="M120.5,56.5a8,8,0,0,1-8-8V8.5a8,8,0,0,1,16,0v40A8,8,0,0,1,120.5,56.5Z" stroke="#0a5ad4" stroke-miterlimit="10" fill="url(#heavy-rain-e)" opacity="0">
                    <animateTransform
                        id="heavy-rain-x3"
                        attributeName="transform"
                        additive="sum"
                        type="translate"
                        values="0 -60; 0 60"
                        begin="-.33s; heavy-rain-x3.end+.33s"
                        dur=".67s"/>

                    <animate
                        id="heavy-rain-y3"
                        attributeName="opacity"
                        values="0; 1; 0"
                        begin="-.33s; heavy-rain-y3.end+.33s"
                        dur=".67s"
                        keyTimes="0; .25; 1"/>
                </path>
            </symbol>
        </defs>
        <use width="398" height="222" transform="translate(68.84 145)" xlink:href="#heavy-rain-f"/>
        <use width="129" height="57" transform="translate(191.5 343.5)" xlink:href="#heavy-rain-i"/>
    </svg>
    </div>`;
};
/**
 * The animated fog svg for mist or fog
 * @returns the fog svg
 */
const createFogPopup = () => {
  return ` 
  <div style = "display:inline-block;width:50px; height:50px; vertical-align:middle; margin-left:4px;">
  <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">
      <defs>
          <linearGradient id="fog-a" x1="99.45" y1="30.68" x2="232.64" y2="261.37" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#f3f7fe"/>
              <stop offset="0.45" stop-color="#f3f7fe"/>
              <stop offset="1" stop-color="#deeafb"/>
          </linearGradient>
          <linearGradient id="fog-b" x1="96" y1="-2.35" x2="168" y2="122.35" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#d4d7dd"/>
              <stop offset="0.45" stop-color="#d4d7dd"/>
              <stop offset="1" stop-color="#bec1c6"/>
          </linearGradient>
          <linearGradient id="fog-c" y1="-50.35" x2="168" y2="74.35" xlink:href="#fog-b"/>
          <symbol id="fog-d" viewBox="0 0 350 222">
              <path d="M291,107c-.85,0-1.68.09-2.53.13A83.9,83.9,0,0,0,135.6,42.92,55.91,55.91,0,0,0,51,91a56.56,56.56,0,0,0,.8,9.08A60,60,0,0,0,63,219c1.35,0,2.67-.11,4-.2v.2H291a56,56,0,0,0,0-112Z" stroke="#e6effc" stroke-miterlimit="10" stroke-width="6" fill="url(#fog-a)"/>
          </symbol>
          <symbol id="fog-e" viewBox="0 0 264 72" overflow="visible">
              <line x1="12" y1="60" x2="252" y2="60" fill="none" stroke-linecap="round" stroke-miterlimit="10" stroke-width="24" stroke="url(#fog-b)">
                  <animateTransform
                      attributeName="transform"
                      additive="sum"
                      type="translate"
                      values="-24 0; 24 0; -24 0"
                      dur="6s"
                      repeatCount="indefinite"/>
              </line>
              <line x1="12" y1="12" x2="252" y2="12" fill="none" stroke-linecap="round" stroke-miterlimit="10" stroke-width="24" stroke="url(#fog-c)">
                  <animateTransform
                      attributeName="transform"
                      additive="sum"
                      type="translate"
                      values="24 0; -24 0; 24 0"
                      dur="6s"
                      repeatCount="indefinite"/>
              </line>
          </symbol>
      </defs>
      <use width="350" height="222" transform="translate(81 145)" xlink:href="#fog-d"/>
      <use width="264" height="72" transform="translate(124 402)" xlink:href="#fog-e"/>
  </svg>
  </div>`;
};
/**
 * The animated sleet svg for popups
 * @returns the sleet svg
 */
const createSleetPopup = () => {
  return ` 
  <div style = "display:inline-block;width:50px; height:50px; vertical-align:middle; margin-left:4px;">
    <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">
      <defs>
          <linearGradient id="sleet-a" x1="99.45" y1="30.68" x2="232.64" y2="261.37" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#f3f7fe"/>
              <stop offset="0.45" stop-color="#f3f7fe"/>
              <stop offset="1" stop-color="#deeafb"/>
          </linearGradient>
          <linearGradient id="sleet-b" x1="1399.27" y1="-1137.35" x2="1408.73" y2="-1112.71" gradientTransform="translate(-1188.61 1355.32) rotate(-9)" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#0b65ed"/>
              <stop offset="0.45" stop-color="#0a5ad4"/>
              <stop offset="1" stop-color="#0950bc"/>
          </linearGradient>
          <linearGradient id="sleet-c" x1="1454.58" y1="-1128.59" x2="1464.04" y2="-1103.95" xlink:href="#sleet-b"/>
          <linearGradient id="sleet-d" x1="1509.89" y1="-1119.83" x2="1519.35" y2="-1095.19" xlink:href="#sleet-b"/>
          <linearGradient id="sleet-e" x1="11.38" y1="5.93" x2="32.82" y2="43.07" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#86c3db"/>
              <stop offset="0.45" stop-color="#86c3db"/>
              <stop offset="1" stop-color="#5eafcf"/>
          </linearGradient>
          <linearGradient id="sleet-f" x1="67.38" y1="5.93" x2="88.82" y2="43.07" xlink:href="#sleet-e"/>
          <linearGradient id="sleet-g" x1="123.38" y1="5.93" x2="144.82" y2="43.07" xlink:href="#sleet-e"/>
          <symbol id="sleet-h" viewBox="0 0 350 222">
              <path d="M291,107c-.85,0-1.68.09-2.53.13A83.9,83.9,0,0,0,135.6,42.92,55.91,55.91,0,0,0,51,91a56.56,56.56,0,0,0,.8,9.08A60,60,0,0,0,63,219c1.35,0,2.67-.11,4-.2v.2H291a56,56,0,0,0,0-112Z" stroke="#e6effc" stroke-miterlimit="10" stroke-width="6" fill="url(#sleet-a)"/>
          </symbol>
          <symbol id="sleet-j" viewBox="0 0 156.2 49" overflow="visible">
              <!-- snowflake-1 -->
              <g>
                  <path d="M41.67,31l-5.78-3.3a13.74,13.74,0,0,0,0-6.47L41.67,18a4,4,0,0,0,1.49-5.46A4.08,4.08,0,0,0,37.62,11l-5.79,3.3a13.61,13.61,0,0,0-2.64-2,13.84,13.84,0,0,0-3-1.28V4.5a4.05,4.05,0,0,0-8.1,0v6.6a14.25,14.25,0,0,0-5.69,3.23L6.58,11A4.08,4.08,0,0,0,1,12.5,4,4,0,0,0,2.53,18l5.78,3.3a13.74,13.74,0,0,0,0,6.47L2.53,31A4,4,0,0,0,1,36.5a4.08,4.08,0,0,0,3.52,2,4,4,0,0,0,2-.54l5.79-3.3a13.61,13.61,0,0,0,2.64,2,13.8,13.8,0,0,0,3,1.27V44.5a4.05,4.05,0,0,0,8.1,0V37.89a14.22,14.22,0,0,0,5.68-3.23L37.62,38a4,4,0,0,0,2,.54,4.08,4.08,0,0,0,3.52-2A4,4,0,0,0,41.67,31ZM19.06,29.7a6,6,0,0,1-2.22-8.2,6.1,6.1,0,0,1,5.27-3,6.16,6.16,0,0,1,3,.8,6,6,0,0,1,2.22,8.2A6.12,6.12,0,0,1,19.06,29.7Z" stroke="#86c3db" stroke-miterlimit="10" fill="url(#sleet-e)" opacity="0">
                      <animateTransform
                          attributeName="transform"
                          additive="sum"
                          type="rotate"
                          values="0 24 24; 360 24 24"
                          dur="6s"
                          repeatCount="indefinite"/>

                      <animate
                          id="sleet-t1"
                          attributeName="opacity"
                          values="0; 1; 1; 0"
                          begin="0s; sleet-t1.end+1s"
                          dur="2s"
                          keyTimes="0; .17; .83; 1"/>
                  </path>

                  <animateTransform
                      id="sleet-s1"
                      attributeName="transform"
                      additive="sum"
                      type="translate"
                      values="0 -36; 0 92;"
                      begin="0s; sleet-s1.end+1s"
                      dur="2s"/>
              </g>

              <!-- snowflake-2 -->
              <g>
                  <path d="M97.67,31l-5.78-3.3a13.74,13.74,0,0,0,0-6.47L97.67,18a4,4,0,0,0,1.49-5.46A4.08,4.08,0,0,0,93.62,11l-5.79,3.3a13.61,13.61,0,0,0-2.64-2,13.84,13.84,0,0,0-3-1.28V4.5a4.05,4.05,0,0,0-8.1,0v6.6a14.25,14.25,0,0,0-5.69,3.23L62.58,11A4.08,4.08,0,0,0,57,12.5,4,4,0,0,0,58.53,18l5.78,3.3a13.74,13.74,0,0,0,0,6.47L58.53,31A4,4,0,0,0,57,36.5a4.08,4.08,0,0,0,3.52,2,4,4,0,0,0,2-.54l5.79-3.3a13.61,13.61,0,0,0,2.64,2,13.8,13.8,0,0,0,3,1.27V44.5a4.05,4.05,0,0,0,8.1,0V37.89a14.22,14.22,0,0,0,5.68-3.23L93.62,38a4,4,0,0,0,2,.54,4.08,4.08,0,0,0,3.52-2A4,4,0,0,0,97.67,31ZM75.06,29.7a6,6,0,0,1-2.22-8.2,6.1,6.1,0,0,1,5.27-3,6.16,6.16,0,0,1,3,.8,6,6,0,0,1,2.22,8.2A6.12,6.12,0,0,1,75.06,29.7Z" stroke="#86c3db" stroke-miterlimit="10" fill="url(#sleet-f)" opacity="0">
                      <animateTransform
                          attributeName="transform"
                          additive="sum"
                          type="rotate"
                          values="0 80 24; 360 80 24"
                          dur="6s"
                          repeatCount="indefinite"/>

                      <animate
                          id="sleet-t2"
                          attributeName="opacity"
                          values="0; 1; 1; 0"
                          begin="-.83s; sleet-t2.end+1s"
                          dur="2s"
                          keyTimes="0; .17; .83; 1"/>
                  </path>

                  <animateTransform
                      id="sleet-s2"
                      attributeName="transform"
                      additive="sum"
                      type="translate"
                      values="0 -36; 0 92;"
                      begin="-.83s; sleet-s2.end+1s"
                      dur="2s"/>
              </g>

              <!-- snowflake-3 -->
              <g>
                  <path d="M153.67,31l-5.78-3.3a13.74,13.74,0,0,0,0-6.47L153.67,18a4,4,0,0,0,1.49-5.46A4.08,4.08,0,0,0,149.62,11l-5.79,3.3a13.61,13.61,0,0,0-2.64-2,13.84,13.84,0,0,0-3-1.28V4.5a4.05,4.05,0,0,0-8.1,0v6.6a14.25,14.25,0,0,0-5.69,3.23L118.58,11A4.08,4.08,0,0,0,113,12.5,4,4,0,0,0,114.53,18l5.78,3.3a13.74,13.74,0,0,0,0,6.47L114.53,31A4,4,0,0,0,113,36.5a4.08,4.08,0,0,0,3.52,2,4,4,0,0,0,2-.54l5.79-3.3a13.61,13.61,0,0,0,2.64,2,13.8,13.8,0,0,0,3,1.27V44.5a4.05,4.05,0,0,0,8.1,0V37.89a14.22,14.22,0,0,0,5.68-3.23l5.79,3.3a4,4,0,0,0,2,.54,4.08,4.08,0,0,0,3.52-2A4,4,0,0,0,153.67,31ZM131.06,29.7a6,6,0,0,1-2.22-8.2,6.1,6.1,0,0,1,5.27-3,6.16,6.16,0,0,1,3,.8,6,6,0,0,1,2.22,8.2A6.12,6.12,0,0,1,131.06,29.7Z" stroke="#86c3db" stroke-miterlimit="10" fill="url(#sleet-g)" opacity="0">
                      <animateTransform
                          attributeName="transform"
                          additive="sum"
                          type="rotate"
                          values="0 136 24; 360 136 24"
                          dur="6s"
                          repeatCount="indefinite"/>

                      <animate
                          id="sleet-t3"
                          attributeName="opacity"
                          values="0; 1; 1; 0"
                          begin=".83s; sleet-t3.end+1s"
                          dur="2s"
                          keyTimes="0; .17; .83; 1"/>
                  </path>

                  <animateTransform
                      id="sleet-s3"
                      attributeName="transform"
                      additive="sum"
                      type="translate"
                      values="0 -36; 0 92;"
                      begin=".83s; sleet-s3.end+1s"
                      dur="2s"/>
              </g>
          </symbol>
          <symbol id="sleet-i" viewBox="0 0 156.2 49" overflow="visible">
              <use width="156.2" height="49" xlink:href="#sleet-j"/>

              <!-- raindrop-1 -->
              <path d="M22.1,38.5a8,8,0,0,1-8-8v-12a8,8,0,0,1,16,0v12A8,8,0,0,1,22.1,38.5Z" stroke="#0a5ad4" stroke-miterlimit="10" fill="url(#sleet-b)" opacity="0">
                  <animateTransform
                      id="sleet-x1"
                      attributeName="transform"
                      additive="sum"
                      type="translate"
                      values="0 -32; 0 -32; 0 120;"
                      begin="0s; sleet-x1.end+1s"
                      dur="1s"
                      keyTimes="0; .25; 1"/>

                  <animate
                      id="sleet-y1"
                      attributeName="opacity"
                      values="0; 1; 0"
                      begin="0s; sleet-y1.end+1s"
                      dur="1s"
                      keyTimes="0; .25; 1"/>
              </path>

              <!-- raindrop-2 -->
              <path d="M78.1,38.5a8,8,0,0,1-8-8v-12a8,8,0,0,1,16,0v12A8,8,0,0,1,78.1,38.5Z" stroke="#0a5ad4" stroke-miterlimit="10" fill="url(#sleet-c)" opacity="0">
                  <animateTransform
                      id="sleet-x2"
                      attributeName="transform"
                      additive="sum"
                      type="translate"
                      values="0 -32; 0 -32; 0 120;"
                      begin="1.34s; sleet-x2.end+1s"
                      dur="1s"
                      keyTimes="0; .25; 1"/>

                  <animate
                      id="sleet-y2"
                      attributeName="opacity"
                      values="0; 1; 0"
                      begin="1.34s; sleet-y2.end+1s"
                      dur="1s"
                      keyTimes="0; .25; 1"/>
              </path>

              <!-- raindrop-3 -->
              <path d="M134.1,38.5a8,8,0,0,1-8-8v-12a8,8,0,0,1,16,0v12A8,8,0,0,1,134.1,38.5Z" stroke="#0a5ad4" stroke-miterlimit="10" fill="url(#sleet-d)" opacity="0">
                  <animateTransform
                      id="sleet-x3"
                      attributeName="transform"
                      additive="sum"
                      type="translate"
                      values="0 -32; 0 -32; 0 120;"
                      begin=".67s; sleet-x3.end+1s"
                      dur="1s"
                      keyTimes="0; .25; 1"/>

                  <animate
                      id="sleet-y3"
                      attributeName="opacity"
                      values="0; 1; 0"
                      begin=".67s; sleet-y3.end+1s"
                      dur="1s"
                      keyTimes="0; .25; 1"/>
              </path>
          </symbol>
      </defs>
      <use width="350" height="222" transform="translate(81 145)" xlink:href="#sleet-h"/>
      <use width="156.2" height="49" transform="translate(177.9 337.5)" xlink:href="#sleet-i"/>
  </svg>
  </div>`;
};
/**
 * The animated snow svg for popups.
 * @returns the snow svg for popups
 */
const createSnowPopup = () => {
  return ` 
  <div style = "display:inline-block;width:50px; height:50px; vertical-align:middle; margin-left:4px;">
    <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">
    <defs>
        <linearGradient id="snow-a" x1="99.45" y1="30.68" x2="232.64" y2="261.37" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="#f3f7fe"/>
            <stop offset="0.45" stop-color="#f3f7fe"/>
            <stop offset="1" stop-color="#deeafb"/>
        </linearGradient>
        <linearGradient id="snow-b" x1="11.38" y1="5.93" x2="32.82" y2="43.07" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="#86c3db"/>
            <stop offset="0.45" stop-color="#86c3db"/>
            <stop offset="1" stop-color="#5eafcf"/>
        </linearGradient>
        <linearGradient id="snow-c" x1="67.38" y1="5.93" x2="88.82" y2="43.07" xlink:href="#snow-b"/>
        <linearGradient id="snow-d" x1="123.38" y1="5.93" x2="144.82" y2="43.07" xlink:href="#snow-b"/>
        <symbol id="snow-e" viewBox="0 0 350 222">
            <path d="M291,107c-.85,0-1.68.09-2.53.13A83.9,83.9,0,0,0,135.6,42.92,55.91,55.91,0,0,0,51,91a56.56,56.56,0,0,0,.8,9.08A60,60,0,0,0,63,219c1.35,0,2.67-.11,4-.2v.2H291a56,56,0,0,0,0-112Z" stroke="#0a5ad4" stroke-miterlimit="10" stroke-width="6" fill="url(#snow-a)"/>
        </symbol>
        <symbol id="snow-f" viewBox="0 0 156.2 49" overflow="visible">
            <!-- snowflake-1 -->
            <g>
                <path d="M41.67,31l-5.78-3.3a13.74,13.74,0,0,0,0-6.47L41.67,18a4,4,0,0,0,1.49-5.46A4.08,4.08,0,0,0,37.62,11l-5.79,3.3a13.61,13.61,0,0,0-2.64-2,13.84,13.84,0,0,0-3-1.28V4.5a4.05,4.05,0,0,0-8.1,0v6.6a14.25,14.25,0,0,0-5.69,3.23L6.58,11A4.08,4.08,0,0,0,1,12.5,4,4,0,0,0,2.53,18l5.78,3.3a13.74,13.74,0,0,0,0,6.47L2.53,31A4,4,0,0,0,1,36.5a4.08,4.08,0,0,0,3.52,2,4,4,0,0,0,2-.54l5.79-3.3a13.61,13.61,0,0,0,2.64,2,13.8,13.8,0,0,0,3,1.27V44.5a4.05,4.05,0,0,0,8.1,0V37.89a14.22,14.22,0,0,0,5.68-3.23L37.62,38a4,4,0,0,0,2,.54,4.08,4.08,0,0,0,3.52-2A4,4,0,0,0,41.67,31ZM19.06,29.7a6,6,0,0,1-2.22-8.2,6.1,6.1,0,0,1,5.27-3,6.16,6.16,0,0,1,3,.8,6,6,0,0,1,2.22,8.2A6.12,6.12,0,0,1,19.06,29.7Z" stroke="#86c3db" stroke-miterlimit="10" fill="url(#snow-b)" opacity="0">
                    <animateTransform
                        attributeName="transform"
                        additive="sum"
                        type="rotate"
                        values="0 24 24; 360 24 24"
                        dur="6s"
                        repeatCount="indefinite"/>

                    <animate
                        id="snow-t1"
                        attributeName="opacity"
                        values="0; 1; 1; 0"
                        begin="0s; snow-t1.end+1s"
                        dur="2s"
                        keyTimes="0; .17; .83; 1"/>
                </path>

                <animateTransform
                    id="snow-s1"
                    attributeName="transform"
                    additive="sum"
                    type="translate"
                    values="0 -36; 0 92;"
                    begin="0s; snow-s1.end+1s"
                    dur="2s"/>
            </g>

            <!-- snowflake-2 -->
            <g>
                <path d="M97.67,31l-5.78-3.3a13.74,13.74,0,0,0,0-6.47L97.67,18a4,4,0,0,0,1.49-5.46A4.08,4.08,0,0,0,93.62,11l-5.79,3.3a13.61,13.61,0,0,0-2.64-2,13.84,13.84,0,0,0-3-1.28V4.5a4.05,4.05,0,0,0-8.1,0v6.6a14.25,14.25,0,0,0-5.69,3.23L62.58,11A4.08,4.08,0,0,0,57,12.5,4,4,0,0,0,58.53,18l5.78,3.3a13.74,13.74,0,0,0,0,6.47L58.53,31A4,4,0,0,0,57,36.5a4.08,4.08,0,0,0,3.52,2,4,4,0,0,0,2-.54l5.79-3.3a13.61,13.61,0,0,0,2.64,2,13.8,13.8,0,0,0,3,1.27V44.5a4.05,4.05,0,0,0,8.1,0V37.89a14.22,14.22,0,0,0,5.68-3.23L93.62,38a4,4,0,0,0,2,.54,4.08,4.08,0,0,0,3.52-2A4,4,0,0,0,97.67,31ZM75.06,29.7a6,6,0,0,1-2.22-8.2,6.1,6.1,0,0,1,5.27-3,6.16,6.16,0,0,1,3,.8,6,6,0,0,1,2.22,8.2A6.12,6.12,0,0,1,75.06,29.7Z" stroke="#86c3db" stroke-miterlimit="10" fill="url(#snow-c)" opacity="0">
                    <animateTransform
                        attributeName="transform"
                        additive="sum"
                        type="rotate"
                        values="0 80 24; 360 80 24"
                        dur="6s"
                        repeatCount="indefinite"/>

                    <animate
                        id="snow-t2"
                        attributeName="opacity"
                        values="0; 1; 1; 0"
                        begin="-.83s; snow-t2.end+1s"
                        dur="2s"
                        keyTimes="0; .17; .83; 1"/>
                </path>

                <animateTransform
                    id="snow-s2"
                    attributeName="transform"
                    additive="sum"
                    type="translate"
                    values="0 -36; 0 92;"
                    begin="-.83s; snow-s2.end+1s"
                    dur="2s"/>
            </g>

            <!-- snowflake-3 -->
            <g>
                <path d="M153.67,31l-5.78-3.3a13.74,13.74,0,0,0,0-6.47L153.67,18a4,4,0,0,0,1.49-5.46A4.08,4.08,0,0,0,149.62,11l-5.79,3.3a13.61,13.61,0,0,0-2.64-2,13.84,13.84,0,0,0-3-1.28V4.5a4.05,4.05,0,0,0-8.1,0v6.6a14.25,14.25,0,0,0-5.69,3.23L118.58,11A4.08,4.08,0,0,0,113,12.5,4,4,0,0,0,114.53,18l5.78,3.3a13.74,13.74,0,0,0,0,6.47L114.53,31A4,4,0,0,0,113,36.5a4.08,4.08,0,0,0,3.52,2,4,4,0,0,0,2-.54l5.79-3.3a13.61,13.61,0,0,0,2.64,2,13.8,13.8,0,0,0,3,1.27V44.5a4.05,4.05,0,0,0,8.1,0V37.89a14.22,14.22,0,0,0,5.68-3.23l5.79,3.3a4,4,0,0,0,2,.54,4.08,4.08,0,0,0,3.52-2A4,4,0,0,0,153.67,31ZM131.06,29.7a6,6,0,0,1-2.22-8.2,6.1,6.1,0,0,1,5.27-3,6.16,6.16,0,0,1,3,.8,6,6,0,0,1,2.22,8.2A6.12,6.12,0,0,1,131.06,29.7Z" stroke="#86c3db" stroke-miterlimit="10" fill="url(#snow-d)" opacity="0">
                    <animateTransform
                        attributeName="transform"
                        additive="sum"
                        type="rotate"
                        values="0 136 24; 360 136 24"
                        dur="6s"
                        repeatCount="indefinite"/>

                    <animate
                        id="snow-t3"
                        attributeName="opacity"
                        values="0; 1; 1; 0"
                        begin=".83s; snow-t3.end+1s"
                        dur="2s"
                        keyTimes="0; .17; .83; 1"/>
                </path>

                <animateTransform
                    id="snow-s3"
                    attributeName="transform"
                    additive="sum"
                    type="translate"
                    values="0 -36; 0 92;"
                    begin=".83s; snow-s3.end+1s"
                    dur="2s"/>
            </g>
        </symbol>
    </defs>
    <use width="350" height="222" transform="translate(81 145)" xlink:href="#snow-e"/>
    <use width="156.2" height="49" transform="translate(177.9 337.5)" xlink:href="#snow-f"/>
</svg>
  </div>`;
};
/**
 * the animated freezing rain svg for popups.
 * @returns the freezing rain svg for popups.
 */
const createFreezingRainPopup = () => {
  return ` 
  <div style = "display:inline-block;width:50px; height:50px; vertical-align:middle; margin-left:4px;">
  <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">
    <defs>
        <linearGradient id="freezing-rain-a" x1="14.85" y1="42.34" x2="124.18" y2="231.72" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="#3392d6"/>
            <stop offset="0.45" stop-color="#3392d6"/>
            <stop offset="1" stop-color="#2477b2"/>
        </linearGradient>
        <linearGradient id="freezing-rain-b" x1="-7.17" y1="36.31" x2="116.44" y2="250.4" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="#515a69" stop-opacity="0.05"/>
            <stop offset="0.45" stop-color="#6b7280" stop-opacity="0.05"/>
            <stop offset="1" stop-color="#384354" stop-opacity="0.1"/>
        </linearGradient>
        <linearGradient id="freezing-rain-c" x1="-8.67" y1="33.71" x2="117.94" y2="253" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="#d4d7dd"/>
            <stop offset="0.45" stop-color="#d4d7dd"/>
            <stop offset="1" stop-color="#bec1c6"/>
        </linearGradient>
        <clipPath id="freezing-rain-d">
            <path d="M333.92,392c-30.93,0-56-25.45-56-56.84a57,57,0,0,1,24-46.6V152.46a32.23,32.23,0,0,1,32-32.47H167.4V392Zm4-192h28m-28-32h28m-28,64h28" fill="none"/>
        </clipPath>
        <symbol id="freezing-rain-e" viewBox="0 0 164 245.57">
            <path d="M82,3.57c-48.7,72-80,117-80,160.75s35.79,79.25,80,79.25,80-35.47,80-79.25S130.7,75.54,82,3.57Z" stroke="#2885c7" stroke-miterlimit="10" stroke-width="4" fill="url(#freezing-rain-a)"/>
        </symbol>
        <symbol id="freezing-rain-g" viewBox="0 0 72 168">
            <circle cx="36" cy="132" r="36" fill="#ef4444"/>
            <path d="M36,12V132" fill="none" stroke="#ef4444" stroke-linecap="round" stroke-miterlimit="10" stroke-width="24">
                <animateTransform
                    attributeName="transform"
                    type="translate"
                    values="0 0; 0 18; 0 0"
                    dur="1s"
                    calcMode="spline"
                    keySplines=".42, 0, .58, 1; .42, 0, .58, 1"
                    repeatCount="indefinite"/>
            </path>
        </symbol>
        <symbol id="freezing-rain-h" viewBox="0 0 118 278">
            <path d="M115,218.16C115,249.55,89.93,275,59,275S3,249.55,3,218.16a57,57,0,0,1,24-46.6V35.48a32,32,0,1,1,64,0V171.56A57,57,0,0,1,115,218.16ZM63,83H91M63,51H91M63,115H91" stroke-linecap="round" stroke-linejoin="round" stroke-width="6" fill="url(#freezing-rain-b)" stroke="url(#freezing-rain-c)"/>
        </symbol>
        <symbol id="freezing-rain-f" viewBox="0 0 118 278">
            <use width="72" height="168" transform="translate(23 87)" xlink:href="#freezing-rain-g"/>
            <use width="118" height="278" xlink:href="#freezing-rain-h"/>
        </symbol>
    </defs>
    <g clip-path="url(#freezing-rain-d)">
        <use width="164" height="245.57" transform="translate(173.93 133.01)" xlink:href="#freezing-rain-e"/>
    </g>
    <use width="118" height="278" transform="translate(275 117)" xlink:href="#freezing-rain-f"/>
</svg>
  </div>`;
};
/**
 * The animated thunderstorm svg for popups.
 * @returns the animated thunderstorm svg for popups
 */
const createThunderstormPopup = () => {
  return `
  <div style = "display:inline-block;width:50px; height:50px; vertical-align:middle; margin-left:4px;">
  <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">
    <defs>
        <linearGradient id="thunderstorm-a" x1="52.74" y1="9.62" x2="133.36" y2="149.27" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="#9ca3af"/>
            <stop offset="0.45" stop-color="#9ca3af"/>
            <stop offset="1" stop-color="#6b7280"/>
        </linearGradient>
        <linearGradient id="thunderstorm-b" x1="99.45" y1="30.68" x2="232.64" y2="261.37" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="#6b7280"/>
            <stop offset="0.45" stop-color="#6b7280"/>
            <stop offset="1" stop-color="#4b5563"/>
        </linearGradient>
        <linearGradient id="thunderstorm-c" x1="8.67" y1="17.07" x2="80.88" y2="142.14" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="#f7b23b"/>
            <stop offset="0.45" stop-color="#f7b23b"/>
            <stop offset="1" stop-color="#f59e0b"/>
        </linearGradient>
        <symbol id="thunderstorm-e" viewBox="0 0 200.26 126.12">
            <path d="M.5,93.18a32.44,32.44,0,0,0,32.44,32.44H162.69v-.12c.77,0,1.53.12,2.31.12a34.75,34.75,0,0,0,6.49-68.89A32.38,32.38,0,0,0,123,23.62,48.58,48.58,0,0,0,34.4,60.81c-.49,0-1-.07-1.46-.07A32.44,32.44,0,0,0,.5,93.18Z" stroke="#848b98" stroke-miterlimit="10" fill="url(#thunderstorm-a)"/>
        </symbol>
        <symbol id="thunderstorm-f" viewBox="0 0 350 222">
            <path d="M291,107c-.85,0-1.68.09-2.53.13A83.9,83.9,0,0,0,135.6,42.92,55.91,55.91,0,0,0,51,91a56.56,56.56,0,0,0,.8,9.08A60,60,0,0,0,63,219c1.35,0,2.67-.11,4-.2v.2H291a56,56,0,0,0,0-112Z" stroke="#5b6472" stroke-miterlimit="10" stroke-width="6" fill="url(#thunderstorm-b)"/>
        </symbol>
        <symbol id="thunderstorm-d" viewBox="0 0 398 222" overflow="visible">
            <!-- dark-cloud -->
            <use width="200.26" height="126.12" transform="translate(198 27)" xlink:href="#thunderstorm-e">
                <animateTransform
                    attributeName="transform"
                    additive="sum"
                    type="translate"
                    values="-9 0; 9 0; -9 0"
                    dur="6s"
                    repeatCount="indefinite"/>
            </use>

            <!-- black-cloud -->
            <use width="350" height="222" xlink:href="#thunderstorm-f">
                <animateTransform
                    attributeName="transform"
                    additive="sum"
                    type="translate"
                    values="-18 0; 18 0; -18 0"
                    dur="6s"
                    repeatCount="indefinite"/>
            </use>
        </symbol>
        <symbol id="thunderstorm-g" viewBox="0 0 102.66 186.75">
            <!-- lightning-bolt -->
            <polygon points="34.77 2 2.77 98 34.77 98 18.77 178 98.78 66 50.77 66 82.78 2 34.77 2" stroke="#f6a823" stroke-miterlimit="10" stroke-width="4" fill="url(#thunderstorm-c)">
                <animate
                    id="thunderstorm-x1"
                    attributeName="opacity"
                    values="1; 1; 0; 1; 0; 1; 0; 1"
                    begin="0s; thunderstorm-x1.end+.67s"
                    dur="1.33s"
                    keyTimes="0; .38; .5; .63; .75; .86; .94; 1"/>
            </polygon>
        </symbol>
    </defs>
    <use width="398" height="222" transform="translate(68.84 145)" xlink:href="#thunderstorm-d"/>
    <use width="102.66" height="186.74" transform="translate(205.23 291)" xlink:href="#thunderstorm-g"/>
</svg>
  </div>`;
};
/**
 * The animated tornado svg for popups
 * @returns the tornado svg
 */
const createTornadoPopup = () => {
  return `
  <div style = "display:inline-block;width:50px; height:50px; vertical-align:middle; margin-left:4px;">
  <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">
    <defs>
        <linearGradient id="tornado-a" x1="220" y1="97.65" x2="292" y2="222.35" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="#d4d7dd"/>
            <stop offset="0.45" stop-color="#d4d7dd"/>
            <stop offset="1" stop-color="#bec1c6"/>
        </linearGradient>
        <linearGradient id="tornado-b" x1="224" y1="152.57" x2="288" y2="263.43" xlink:href="#tornado-a"/>
        <linearGradient id="tornado-c" x1="229" y1="209.23" x2="283" y2="302.77" xlink:href="#tornado-a"/>
        <linearGradient id="tornado-d" x1="234" y1="265.89" x2="278" y2="342.11" xlink:href="#tornado-a"/>
        <linearGradient id="tornado-e" x1="242" y1="327.75" x2="270" y2="376.25" xlink:href="#tornado-a"/>
    </defs>

    <!-- layer-1 -->
    <line x1="136" y1="160" x2="376" y2="160" fill="none" stroke-linecap="round" stroke-miterlimit="10" stroke-width="24" stroke="url(#tornado-a)">
        <animateTransform
            id="tornado-x2"
            attributeName="transform"
            additive="sum"
            type="translate"
            values="-12 0; 12 0; -12 0"
            dur="3s"
            calcMode="spline"
            keySplines=".42, 0, .58, 1; .42, 0, .58, 1"
            repeatCount="indefinite"/>
    </line>

    <!-- layer-2 -->
    <line x1="152" y1="208" x2="360" y2="208" fill="none" stroke-linecap="round" stroke-miterlimit="10" stroke-width="24" stroke="url(#tornado-b)">
        <animateTransform
            id="tornado-x2"
            attributeName="transform"
            additive="sum"
            type="translate"
            values="-24 0; 24 0; -24 0"
            dur="3s"
            calcMode="spline"
            keySplines=".42, 0, .58, 1; .42, 0, .58, 1"
            repeatCount="indefinite"/>
    </line>

    <!-- layer-3 -->
    <line x1="172" y1="256" x2="340" y2="256" fill="none" stroke-linecap="round" stroke-miterlimit="10" stroke-width="24" stroke="url(#tornado-c)">
        <animateTransform
            id="tornado-x2"
            attributeName="transform"
            additive="sum"
            type="translate"
            values="-36 0; 36 0; -36 0"
            dur="3s"
            calcMode="spline"
            keySplines=".42, 0, .58, 1; .42, 0, .58, 1"
            repeatCount="indefinite"/>
    </line>

    <!-- layer-4 -->
    <line x1="192" y1="304" x2="320" y2="304" fill="none" stroke-linecap="round" stroke-miterlimit="10" stroke-width="24" stroke="url(#tornado-d)">
        <animateTransform
            id="tornado-x2"
            attributeName="transform"
            additive="sum"
            type="translate"
            values="-48 0; 48 0; -48 0"
            dur="3s"
            calcMode="spline"
            keySplines=".42, 0, .58, 1; .42, 0, .58, 1"
            repeatCount="indefinite"/>
    </line>

    <!-- layer-5 -->
    <line x1="224" y1="352" x2="288" y2="352" fill="none" stroke-linecap="round" stroke-miterlimit="10" stroke-width="24" stroke="url(#tornado-e)">
        <animateTransform
            id="tornado-x2"
            attributeName="transform"
            additive="sum"
            type="translate"
            values="-60 0; 60 0; -60 0"
            dur="3s"
            calcMode="spline"
            keySplines=".42, 0, .58, 1; .42, 0, .58, 1"
            repeatCount="indefinite"/>
    </line>
</svg>
</div>`;
};
/**
 * The animated svg for when there is a squall.
 * @returns the animated umbrella svg for popups
 */
const createSquallPopup = () => {
  return `
  <div style = "display:inline-block;width:50px; height:50px; vertical-align:middle; margin-left:4px;">
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">
    <defs>
        <linearGradient id="squall-a" x1="54.52" y1="2.17" x2="89.18" y2="62.19" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="#d4d7dd"/>
            <stop offset="0.45" stop-color="#d4d7dd"/>
            <stop offset="1" stop-color="#bec1c6"/>
        </linearGradient>
        <linearGradient id="squall-b" x1="31.42" y1="37.6" x2="68.27" y2="101.43" xlink:href="#squall-a"/>
        <linearGradient id="squall-c" x1="-2350.61" y1="4798.1" x2="-2230.48" y2="5006.17" gradientTransform="translate(5344.26 -1582.19) rotate(45)" xlink:href="#squall-a"/>
        <linearGradient id="squall-d" x1="-2191.36" y1="5157.82" x2="-2110.09" y2="5298.58" gradientTransform="translate(5497.74 -1952.71) rotate(45)" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="#f87171"/>
            <stop offset="0.45" stop-color="#f87171"/>
            <stop offset="1" stop-color="#dc2626"/>
        </linearGradient>
        <symbol id="squall-e" viewBox="0 0 138 96">
            <!-- blow-1 -->
            <path d="M105.23,10.78a15.55,15.55,0,1,1,11.21,26.33H6" fill="none" stroke-dasharray="58" stroke-linecap="round" stroke-miterlimit="10" stroke-width="12" stroke="url(#squall-a)">
                <animate attributeName="stroke-dashoffset" values="0; 1274" dur="6s" repeatCount="indefinite"/>
            </path>

            <!-- blow-2 -->
            <path d="M60.67,85.22A15.55,15.55,0,1,0,71.89,58.89H6.56" fill="none" stroke-dasharray="43" stroke-linecap="round" stroke-miterlimit="10" stroke-width="12" stroke="url(#squall-b)">
                <animate attributeName="stroke-dashoffset" values="0; 857" dur="6s" repeatCount="indefinite"/>
            </path>
        </symbol>
    </defs>

    <!-- umbrella -->
    <g transform="rotate(45 256 256)">
        <!-- handle -->
        <path d="M304,355a24,24,0,0,1-48,0V133" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="12" stroke="url(#squall-c)"/>

        <!-- cloth -->
        <g transform="rotate(180 256 175)">
            <path d="M376,237c0-53-53.73-96-120-96s-120,43-120,96l12.74-5.85c17.9-8.23,40.88-8,58.49.52l11,5.33,6.81-3.5c18.53-9.51,43.41-9.51,61.94,0l6.81,3.5,11-5.33c17.61-8.54,40.59-8.75,58.49-.52Z" stroke="#ef4444" stroke-miterlimit="10" stroke-width="4" fill="url(#squall-d)"/>
            <path d="M293.78,237c6.66-53.6-37.78-96-37.78-96s-44.44,42.4-37.78,96" fill="none" stroke="#ef4444" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/>

            <animateTransform
                attributeName="transform"
                additive="sum"
                type="scale"
                values="1 1; .9 1.1; 1 1"
                dur="6s"
                calcMode="spline"
                keySplines=".42, 0, .58, 1; .42, 0, .58, 1"
                repeatCount="indefinite"/>

            <animateTransform
                attributeName="transform"
                additive="sum"
                type="translate"
                values="0 0; 29 -14; 0 0"
                dur="6s"
                calcMode="spline"
                keySplines=".42, 0, .58, 1; .42, 0, .58, 1"
                repeatCount="indefinite"/>
        </g>
    </g>

    <!--wind -->
    <use width="138" height="96" transform="translate(62.5 201)" xlink:href="#squall-e"/>
</svg>
  </div>`;
};
/**
 * the Main map component displaying aircraft and weather data.
 * @returns the main map
 */
export default function MyMap({
  filters = {},
  onZoomToPlane,
  onPlanesUpdate,
  filterIcao24 = "",
  filterRiskZone = "all",
  riskSettings,
  satelliteEnabled = false,
}) {
  const { flight = "" } = filters;

  const [isOpen, setIsOpen] = useState(false);
  const [mapType, setMapType] = useState("zone");
  const [activeWeatherLayers, setActiveWeatherLayers] = useState([]);
  const [hasRisky, setHasRisky] = useState(false);
  const [riskyPlanes, setRiskyPlanes] = useState([]);
  const [showRiskPanel, setShowRiskPanel] = useState(false);
  const [riskyAirports, setRiskyAirports] = useState([]);
  const [panelTab, setPanelTab] = useState("all");
  const [flightFilter, setFlightFilter] = useState("all");
  const [zoneArea, setZoneArea] = useState("None");
  const [planesData, setPlanesData] = useState([]);
  const [activeWeatherLegend, setActiveWeatherLegend] = useState(null);
  const [latestPlanes, setLatestPlanes] = useState([]);
  const [verifiedAirports, setVerifiedAirports] = useState(new Map()); // Map of ICAO code -> airport data
  const [AlternativeRoutes, setAlternativeRoutes] = useState(new Map()); // Map of ICAO code -> airport data
  const [riskSearch, setRiskSearch] = useState("");

  const mapDivRef = useRef(null);
  const mapRef = useRef(null);
  const baseRef = useRef(null);
  const weatherLayersRef = useRef({});
  const zoneLayersRef = useRef(null);
  const maxImageLayerRef = useRef(null);
  const markersRef = useRef({}); // icao24 -> marker
  const pathsRef = useRef({}); // icao24 -> polyline
  const timerRef = useRef(null);
  const airportsLayerRef = useRef(null);
  const destinationPathRef = useRef({});
  const midpointsRef = useRef([]); //list of midpoints for zone route zone matrix
  const planesDataRef = useRef([]);
  const verifiedAirportMarkersRef = useRef({}); // ICAO code -> marker for verified airports
  const verifiedAirportDataRef = useRef({});
  const verificationInProgressRef = useRef(new Set());
  const mapTransitioningRef = useRef(false);
  const planeStateRef = useRef({});
  const verifiedDestinationsRef = useRef({});

  // Function to zoom to a specific plane by ICAO24
  const zoomToPlane = async (icao24) => {
    console.log("zoomToPlane called with ICAO24:", icao24);

    // First, try to find the plane in current markers
    const marker = markersRef.current[icao24];
    if (marker) {
      const position = marker.getLatLng();
      console.log("Found plane in markers, zooming to:", position);

      const map = mapRef.current;
      // First zoom to the plane normally
      map.setView([position.lat, position.lng], 15, { animate: true });

      // Then pan to offset for the drawer (200px right to account for 400px drawer)
      setTimeout(() => {
        map.panBy([200, 0], { animate: true, duration: 0.5 });
        marker.openPopup(); // Open the popup to highlight the plane
      }, 300); // Wait for zoom animation to mostly complete
      return;
    }

    // If not found in current markers, fetch fresh data
    console.log("Plane not found in markers, fetching fresh data...");
    try {
      const res = await fetch(PROXY_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const states = data.states || [];

      // Find the specific plane in the fresh data
      const planeState = states.find((state) => state[0] === icao24);
      if (
        planeState &&
        typeof planeState[6] === "number" &&
        typeof planeState[7] === "number"
      ) {
        const [, , , , , longitude, latitude] = planeState;
        console.log(
          "Found plane in fresh data, zooming to:",
          latitude,
          longitude
        );

        const map = mapRef.current;
        // First zoom to the plane normally
        map.setView([latitude, longitude], 15, { animate: true });

        // Update the aircraft display with fresh data to ensure the marker appears
        await zoomToPlane.updateAircraft(states);

        // Then pan to offset for the drawer (200px right to account for 400px drawer)
        setTimeout(() => {
          map.panBy([200, 0], { animate: true, duration: 0.5 });

          // Try to open popup after update and pan
          setTimeout(() => {
            const updatedMarker = markersRef.current[icao24];
            if (updatedMarker) {
              updatedMarker.openPopup();
            }
          }, 200);
        }, 300); // Wait for zoom animation to mostly complete
      } else {
        console.log("Plane not found in fresh data");
        alert("Plane not found or location unavailable");
      }
    } catch (error) {
      console.error("Error fetching fresh plane data:", error);
      alert("Error loading plane location");
    }
  };

  const fetchAllTiles = async (layer) => {
    try {
      const res = await fetch(
        `https://qja07quu3g.execute-api.us-east-2.amazonaws.com/tile?layer=${layer}`
      );
      if (!res.ok) throw new Error(`Failed to fetch tiles for ${layer}`);
      const data = await res.json();
      return data.url;
    } catch (err) {
      console.error(err);
    }
  };
  /**
   * Zooms to an airport in the alert panel.
   * @param {*} code the ICAO of the airport
   * @returns A comand to zoom into the airport location.
   */
  const zoomToAirport = (code) => {
    const ap = DEMO_AIRPORTS.find((a) => a.code === code);
    if (!ap) return;
    const map = mapRef.current;
    if (map) map.setView([ap.lat, ap.lon], 8, { animate: true });
  };

  /**
   * Adds the airports on the map.
   * @param {*} icaoCode the ICAO code of the airport
   * @param {*} icao24 the transponder hex of the flight impbound on the airport
   * @returns a circle icon with risk color, info, and stats, and imbound flights.
   */
  const addVerifiedAirport = async (icaoCode, icao24 = null) => {
    if (!icaoCode) {
      return;
    }

    const map = mapRef.current;
    if (!map) {
      return;
    }

    if (verifiedAirportMarkersRef.current[icaoCode]) {
      return verifiedAirportDataRef.current[icaoCode];
    }

    const isDemoAirport = DEMO_AIRPORTS.some((ap) => ap.code === icaoCode);
    if (isDemoAirport) {
      return;
    }

    try {
      const airportData = await getAirportByICAO(icaoCode);
      if (!airportData) {
        return;
      }

      const { color, band, points } = await getRiskAtPoint(
        airportData.lat,
        airportData.lon
      );

      const popupContent = `
      <div style="font-family:Arial, sans-serif; line-height:1.4;">
        <strong>${airportData.code}</strong><br>
        ${airportData.name}<br>
        <div style="margin-top:6px;">
          <strong>Risk:</strong> ${band} (score: ${points})
          <span style="
            display:inline-block;width:12px;height:12px;border-radius:50%;
            background-color:${color};border:1px solid #000;margin-left:6px;
            vertical-align:middle;
          "></span>
        </div>
        <div style="margin-top:6px;font-size:12px;color:#666;">
          <em>Verified destination airport</em>
        </div>
      </div>
    `;

      const marker = L.marker([airportData.lat, airportData.lon], {
        icon: makeairportIcon(color),
        zIndexOffset: 100,
        interactive: true,
        bubblingMouseEvents: false,
      });

      marker.bindPopup(popupContent);

      marker.on("click", (e) => {
        try {
          L.DomEvent.stopPropagation(e);
          if (map.hasLayer(marker)) {
            marker.openPopup();
          }
        } catch (error) {
          console.warn("Error opening airport popup:", error);
        }
      });

      marker.addTo(map);

      verifiedAirportMarkersRef.current[icaoCode] = marker;
      verifiedAirportDataRef.current[icaoCode] = airportData;

      setVerifiedAirports((prev) => {
        const next = new Map(prev);
        next.set(icaoCode, {
          ...airportData,
          riskColor: color,
          riskBand: band,
          riskPoints: points,
        });
        return next;
      });

      if (icao24 && destinationPathRef.current[icao24]) {
        const planeMarker = markersRef.current[icao24];
        if (planeMarker) {
          const planePos = planeMarker.getLatLng();
          destinationPathRef.current[icao24].setLatLngs([
            [planePos.lat, planePos.lng],
            [airportData.lat, airportData.lon],
          ]);
        }
      }

      return airportData;
    } catch (error) {
      console.error(`Error adding verified airport ${icaoCode}:`, error);
      return null;
    }
  };

  const recalculateRiskForVerifiedRoute = async (
    icao24,
    planeData,
    verifiedDestination
  ) => {
    try {
      const { lat: destLat, lon: destLon } = verifiedDestination;
      const planeMarker = markersRef.current[icao24];
      if (!planeMarker) return null;

      const planePos = planeMarker.getLatLng();
      const pathPoints = routePointRead(
        [planePos.lat, planePos.lng],
        [destLat, destLon],
        planeData.velocity || 0
      );

      const riskPromises = pathPoints.map(([lat, lon]) =>
        getRiskAtPoint(lat, lon)
      );
      const riskResults = await Promise.all(riskPromises);

      let routeTable = [];
      let points = -1;
      let band, color;
      let worstWindDirection = null;
      let worstTempC = null;
      let worstWindSpeed = null;
      let worstWindGust = null;
      let worstPrecipitation = null;

      const currentRisk = riskResults[0];
      routeTable.push({
        label: "Current",
        riskPoints: currentRisk.points,
        color: currentRisk.color,
        temp: (currentRisk.tempK - 273.15).toFixed(2),
        speed: currentRisk.wind,
        direction: currentRisk.windDirection,
        gust: currentRisk.gust,
        precip: currentRisk.precip,
      });

      for (let i = 0; i < riskResults.length; i++) {
        if (riskResults[i].points > points) {
          points = riskResults[i].points;
          band = riskResults[i].band;
          color = riskResults[i].color;
          worstWindDirection = riskResults[i].windDirection;
          worstTempC = (riskResults[i].tempK - 273.15).toFixed(2);
          worstWindSpeed = riskResults[i].wind;
          worstWindGust = riskResults[i].gust;
          worstPrecipitation = riskResults[i].precip;
        }

        if (i !== 0 && i !== riskResults.length - 1) {
          routeTable.push({
            label: `Midpoint ${i}`,
            riskPoints: riskResults[i].points,
            color: riskResults[i].color,
            temp: (riskResults[i].tempK - 273.15).toFixed(2),
            speed: riskResults[i].wind,
            direction: riskResults[i].windDirection,
            gust: riskResults[i].gust,
            precip: riskResults[i].precip,
          });
        }

        if (i === riskResults.length - 1) {
          routeTable.push({
            label: "Destination",
            riskPoints: riskResults[i].points,
            color: riskResults[i].color,
            temp: (riskResults[i].tempK - 273.15).toFixed(2),
            speed: riskResults[i].wind,
            direction: riskResults[i].windDirection,
            gust: riskResults[i].gust,
            precip: riskResults[i].precip,
          });
        }
      }

      return {
        routeTable,
        worstRisk: {
          points,
          band,
          color,
          worstWindDirection,
          worstTempC,
          worstWindSpeed,
          worstWindGust,
          worstPrecipitation,
        },
        currentRisk,
      };
    } catch (error) {
      console.error("Error recalculating risk:", error);
      return null;
    }
  };

  const updatePopupWithVerifiedRisk = (icao24, riskData, verifiedDest) => {
    if (!riskData) return;

    const { routeTable, worstRisk } = riskData;
    const safeId = icao24.replace(/[^a-zA-Z0-9]/g, "_");
    const worstWindArrowHtml = createWindArrowHTML(
      worstRisk.worstWindSpeed,
      worstRisk.worstWindGust,
      worstRisk.worstWindDirection
    );

    const tableHeaderHtml =
      `<th style="padding:4px 6px;border:5px solid #ddd;background:#f5f5f5;font-weight:bold;text-align:left;"></th>` +
      routeTable
        .map(
          (col) =>
            `<th style="padding:6px 8px; border:5px solid #ddd; background:#f5f5f5;font-weight:bold; min-width:80px; text-align:center;">${col.label}</th>`
        )
        .join("");
    const tableScoreRow =
      `<th style="padding:4px 6px;border:5px solid #ddd;background:#f5f5f5;font-weight:bold;text-align:left;">Risk Score</th>` +
      routeTable
        .map(
          (col) =>
            `<td style="padding:6px 8px;border:5px solid #ddd;text-align:center;">${col.riskPoints}<span style="display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;background-color:${col.color};margin:0 2px;vertical-align:middle;"></span></td>`
        )
        .join("");
    const tableTempRow =
      `<th style="padding:4px 6px;border:5px solid #ddd;background:#f5f5f5;font-weight:bold;text-align:left;">Temperature</th>` +
      routeTable
        .map(
          (col) =>
            `<td style="padding:6px 8px;border:5px solid #ddd;text-align:center;">${
              col.temp
            } °C<span style="display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;background-color:${setTempRiskColor(
              col.temp
            )};margin:0 2px;vertical-align:middle;"></span></td>`
        )
        .join("");
    const tableSpeedRow =
      `<th style="padding:4px 6px;border:5px solid #ddd;background:#f5f5f5;font-weight:bold;text-align:left;">Wind Speed</th>` +
      routeTable
        .map(
          (col) =>
            `<td style="padding:6px 8px;border:5px solid #ddd;text-align:center;">${
              col.speed
            } m/s<span style="display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;background-color:${setWindSpeedRiskColor(
              col.speed
            )};margin:0 2px;vertical-align:middle;"></span></td>`
        )
        .join("");
    const tableDirectionRow =
      `<th style="padding:4px 6px;border:5px solid #ddd;background:#f5f5f5;font-weight:bold;text-align:left;">Wind Direction</th>` +
      routeTable
        .map((col) => {
          const arrow = createWindArrowHTML(col.speed, col.gust, col.direction);
          return `<td style="padding:6px 8px;border:5px solid #ddd;text-align:center;">${col.direction}° ${arrow}</td>`;
        })
        .join("");
    const tableGustRow =
      `<th style="padding:4px 6px;border:5px solid #ddd;background:#f5f5f5;font-weight:bold;text-align:left;">Wind Gust</th>` +
      routeTable
        .map(
          (col) =>
            `<td style="padding:6px 8px;border:5px solid #ddd;text-align:center;">${
              col.gust
            } m/s<span style="display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;background-color:${setWindGustRiskColor(
              col.gust
            )};margin:0 2px;vertical-align:middle;"></span></td>`
        )
        .join("");
    const tablePrecipRow =
      `<th style="padding:4px 6px;border:5px solid #ddd;background:#f5f5f5;font-weight:bold;text-align:left;">Precipitation</th>` +
      routeTable
        .map(
          (col) =>
            `<td style="padding:6px 8px;border:5px solid #ddd;text-align:center;">${
              col.precip || "None"
            }</td>`
        )
        .join("");

    const tableDiv = document.getElementById(`${safeId}-table`);
    if (tableDiv) {
      tableDiv.innerHTML = `
        <table style="width:100%;border-collapse:collapse;font-size:10px;">
          <thead><tr>${tableHeaderHtml}</tr></thead>
          <tbody>
            <tr>${tableScoreRow}</tr>
            <tr>${tableTempRow}</tr>
            <tr>${tableSpeedRow}</tr>
            <tr>${tableDirectionRow}</tr>
            <tr>${tableGustRow}</tr>
            <tr>${tablePrecipRow}</tr>
          </tbody>
        </table>
      `;
    }

    const worstRiskDiv = document.getElementById(`${safeId}-worst-risk`);
    if (worstRiskDiv) {
      worstRiskDiv.innerHTML = `<strong> Route Risk: ${worstRisk.band} (Score: ${worstRisk.points}) </strong><span style="display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid black;background-color:${worstRisk.color};margin:0 5px;vertical-align:middle;"></span>`;
    }

    const worstWeatherDiv = document.getElementById(`${safeId}-worst-weather`);
    if (worstWeatherDiv) {
      worstWeatherDiv.innerHTML = `
        <div class = "Worst-Weather-Graphic" style="text-align:center;font-size:12px;">${createPrecipitationGraphicHTML(
          worstRisk.worstPrecipitation
        )}<br>${worstRisk.worstPrecipitation}</div>
        <div class = "Worst-Temperature-Stats" style="text-align:center;font-size:14px;">${
          worstRisk.worstTempC
        } °C<span style="display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid black;background-color:${setTempRiskColor(
        worstRisk.worstTempC
      )};margin:0 5px;vertical-align:middle;"></span></div>
        <div class = "Worst-Wind-Stats" style="display: flex; justify-content: space-between;font-size:12px">
          <span>Wind Speed: <br>${
            worstRisk.worstWindSpeed
          } m/s<span style="display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;background-color:${setWindSpeedRiskColor(
        worstRisk.worstWindSpeed
      )};margin:0 5px;vertical-align:middle;"></span></span>
          <span>Wind Direction :<br>${
            worstRisk.worstWindDirection
          }° ${worstWindArrowHtml}</span>
          <span>Wind Gust :<br>${
            worstRisk.worstWindGust
          } m/s<span style="display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;background-color:${setWindGustRiskColor(
        worstRisk.worstWindGust
      )};margin:0 5px;vertical-align:middle;"></span></span>
        </div>
      `;
    }

    const destDiv = document.getElementById(`${safeId}-destination`);
    if (destDiv && verifiedDest) {
      destDiv.innerHTML = `<strong>Verified Destination:</strong> ${verifiedDest.name} (${verifiedDest.code})`;
      verifiedDestinationsRef.current[icao24] = verifiedDest;
    }
  };

  // Expose zoomToPlane function to parent component
  useEffect(() => {
    if (onZoomToPlane) {
      onZoomToPlane.current = zoomToPlane;
    }
  }, [onZoomToPlane]);

  const buildBaseLayer = (useSatellite) => {
    if (useSatellite) {
      return L.tileLayer(TILE_URLS.satellite, {
        attribution:
          '&copy; <a href="https://www.maptiler.com/">MapTiler</a> | &copy; OpenStreetMap',
        maxZoom: 18,
        noWrap: true,
      });
    }
    return L.tileLayer(TILE_URLS.osm, {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
      noWrap: true,
    });
  };

  // Init map once
  useEffect(() => {
    const map = L.map(mapDivRef.current, {
      center: [39.998, -82.891], // Columbus, OH
      zoom: 4,
      minZoom: 2,
      maxZoom: 18,
      maxBounds: [
        [-85, -180],
        [85, 180],
      ],
      maxBoundsViscosity: 1.0,
      worldCopyJump: false,
      zoomControl: false,
    });
    mapRef.current = map;

    L.control
      .zoom({
        position: "topright",
      })
      .addTo(map);

    baseRef.current = buildBaseLayer(satelliteEnabled).addTo(map);

    const apPane = map.createPane("apPane");
    apPane.style.zIndex = 650;

    // Prints the map that is currently displayed in different sizes and formats
    L.easyPrint({
      title: "Print Map Buttons",
      position: "topright",
      sizeModes: ["Current", "A4Portrait", "A4Landscape"],
      fileName: "map-print",
      exportOnly: true,
      hideControlContainer: true,
    }).addTo(map);

    let airportTimer = null;

    // Show demo airports under planes
    // Airport markers with risk popups
    if (SHOW_DEMO_AIRPORTS) {
      const demoAirportsLayer = L.layerGroup().addTo(map);
      airportsLayerRef.current = demoAirportsLayer;

      async function renderAirports() {
        demoAirportsLayer.clearLayers();
        let temp = [];

        for (const airport of DEMO_AIRPORTS) {
          const {
            color,
            band,
            points,
            tempK,
            wind,
            gust,
            precip,
            windDirection,
          } = await getRiskAtPoint(airport.lat, airport.lon);

          const windArrow = createWindArrowHTML(wind, gust, windDirection);

          if (color === "#ff8c00" || color === "#ff0000") {
            temp.push({
              code: airport.code,
              name: airport.name,
              riskColor: color,
              riskBand: band,
              riskPoints: points,
            });
          }

          const marker = L.marker([airport.lat, airport.lon], {
            icon: makeairportIcon(color),
            zIndexOffset: 100,
            pane: "apPane",
            interactive: true,
            bubblingMouseEvents: false,
          }).addTo(demoAirportsLayer);

          marker.bindPopup(
            '<div style="font-size:12px;color:#666;">Loading…</div>'
          );

          marker.on("popupopen", () => {
            const allInbound =
              planesDataRef.current?.filter((p) => {
                if (!p.destination) return false;
                if (
                  p.destination
                    .toLowerCase()
                    .includes(airport.code.toLowerCase())
                )
                  return true;

                const airportCity = airport.name
                  .split("(")[0]
                  .trim()
                  .toLowerCase();
                return p.destination.toLowerCase().includes(airportCity);
              }) || [];

            const maxToShow = 3;
            const initialFlights = allInbound.slice(0, maxToShow);

            const renderFlightRow = (f) => {
              const displayCallsign =
                (f.callsign || "").toString().trim().replace(/\s+/g, "") ||
                (f.icao24 ? f.icao24.toUpperCase() : "Unknown");

              const etaText = f.isAirborne
                ? formatEtaHM(f.etaMinutes)
                : "On Ground";

              return `
          <div style="display:flex;align-items:center;margin:4px 0;font-size:13px;">
            <strong style="margin-left:4px;">${displayCallsign}</strong>
            <span style="
              background:${f.riskColor};
              width:10px;height:10px;border-radius:50%;
              border:1px solid #000;margin-left:6px;
            "></span>
            <span style="margin-left:8px;color:#666;">${etaText}</span>
          </div>
       `;
            };

            const container = document.createElement("div");
            container.style.fontFamily = "Arial, sans-serif";
            container.style.lineHeight = "1.4";
            container.innerHTML = `
            <div class = "airport-popup" 
              style="text-align:center;">
              <div class ="Airport-Identification"
                style ="text-align:center;font-size:14px;">
                <strong>${airport.code}</strong><br>
                <strong> ${airport.name}</strong>
              </div>
              <div class = "Risk label"
                style="margin-top:6px;text-align:center;font-size:14px;">
                <strong>Risk:</strong> ${band} (score: ${points})
                <span style="
                  display:inline-block;width:12px;height:12px;border-radius:50%;
                  background-color:${color};border:1px solid #000;margin-left:6px;
                  vertical-align:middle;
              "></span>
              <br>
              </div>
              <div class =" Percipitation Graphics"
                  style= "text-align:center;font-size:12px;" >
                  ${createPrecipitationGraphicHTML(precip)} 
                  <br>
                  ${precip}
              </div>
              <div class = "Current-Temperature-Stats"
                  style="text-align:center;font-size:14px;">
                  ${(tempK - 273.15).toFixed(2)} °C
                  <span style="
                          display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid black;
                          background-color:${setTempRiskColor(
                            tempK - 273.15
                          )};margin:0 5px;vertical-align:middle;
                          ">
                    </span> 
              </div>
              <div class = "Current-Wind-Stats"
                  style= "display: flex; justify-content: space-between;font-size:12px">
                  <span> Wind Speed: <br>
                        ${wind} m/s 
                    <span style="
                        display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                        background-color:${setWindSpeedRiskColor(
                          wind
                        )};margin:0 5px;vertical-align:middle;
                        ">
                    </span> 
                  </span>

                  <span> Wind Direction :<br> 
                        ${windDirection}° ${windArrow} </span>
                  <span> Wind Gust :<br> 
                        ${gust} m/s
                    <span style="
                          display:inline-block;width:8px;height:8px;;border-radius:50%;border:1px solid black;
                          background-color:${setWindGustRiskColor(
                            gust
                          )};margin:0 5px;vertical-align:middle;
                          ">
                    </span> 
                  </span>
              </div>
            

          <div style="margin-top:10px;">
            <strong>Inbound Flights:</strong><br>
          <div class="airport-inbound-list">
            ${
              initialFlights.length
                ? initialFlights.map(renderFlightRow).join("")
                : `<div style="font-size:13px;color:#666;">None</div>`
            }
          </div>

            ${
              allInbound.length > maxToShow
                ? `<div style="margin-top:4px;">
                    <a href="#" class="airport-more-link" style="font-size:12px;color:#007bff;text-decoration:none;">
                      Show all (${allInbound.length})
                    </a>
                  </div>`
                : ""
            }
            </div>
          </div>
        `;

            marker.setPopupContent(container);

            // Show all or Show less
            if (allInbound.length > maxToShow) {
              const listEl = container.querySelector(".airport-inbound-list");
              const linkEl = container.querySelector(".airport-more-link");
              let expanded = false;

              linkEl.addEventListener("click", (e) => {
                e.preventDefault();
                expanded = !expanded;

                const flightsToRender = expanded
                  ? allInbound
                  : allInbound.slice(0, maxToShow);

                listEl.innerHTML = flightsToRender
                  .map(renderFlightRow)
                  .join("");

                linkEl.textContent = expanded
                  ? "Show less"
                  : `Show all (${allInbound.length})`;
              });
            }
          });
        }
        setRiskyAirports(temp);
      }

      renderAirports();
      airportTimer = setInterval(renderAirports, 90_000); // refresh every 90sec
    }

    const updateAircraft = async (states) => {
      const current = new Set();
      const markers = markersRef.current;
      const paths = pathsRef.current;
      const planesData = [];

      for (const s of states) {
        const [
          icao24,
          callsign,
          origin_country,
          time_position,
          last_contact,
          longitude,
          latitude,
          baro_altitude,
          on_ground,
          velocity,
          true_track,
          vertical_rate,
        ] = s;

        if (!callsign) continue;
        const cs = callsign.trim().toUpperCase();
        const isNJ = ["EJA", "NJE", "NJU", "NEJ"].some((p) => cs.startsWith(p));
        if (!isNJ) continue;

        if (flight && !cs.includes(String(flight).trim().toUpperCase()))
          continue;
        if (typeof latitude !== "number" || typeof longitude !== "number")
          continue;

        //color planes by max risk along the route (current, mid, and destination)
        const heading = true_track || 0;
        const destination = await setDestination(
          heading,
          latitude,
          longitude,
          on_ground
        );
        /**
         * A helper function to ensure that grounded flights always have a altitude of 0
         * @param {*} on_ground a boolean on whether the plane is grounded
         * @param {*} baro_altitude the barometric altitude of a flight
         * @returns the altitude after the check;
         */
        const checkedAltitude = (on_ground, baro_altitude) => {
          if (on_ground) return 0;
          else return baro_altitude;
        };
        let altitude = checkedAltitude(on_ground, baro_altitude);

        // const angleToDest = bearingBetween(
        //   latitude,
        //   longitude,
        //   destination[0][0],
        //   destination[0][1]
        // );
        const [destLat, destLon] = destination[0];
        //the code of the airport the flight is heading too.
        const ICAOcode = destination[2];

        const routeDistanceKm = distanceKmBetween(
          latitude,
          longitude,
          destLat,
          destLon
        );

        const etaRisk = await estimateRiskETA(
          latitude,
          longitude,
          destLat,
          destLon,
          velocity || 0
        );

        //Implementation of a flights risk level based off of its hourly distance.
        const pathPoints = routePointRead(
          [latitude, longitude],
          destination[0],
          velocity
        );
        // const numPathPoints = pathPoints.length;
        // console.log("number of path points from function", numPathPoints);
        let points = -1;
        let riskTs; //???
        let band;
        let color;
        let worstWindDirection = null;
        let worstTempC = null;
        let worstWindSpeed = null;
        let worstWindGust = null;
        let worstPrecipitation = null;
        let precipitationSet = new Set();
        let tempList = [];
        let windSpeedList = [];
        let windGustList = [];
        let windDirectionList = [];
        let currentTemp = null;
        let currentWindSpeed = null;
        let currentWindGust = null;
        let currentWindDirection = null;
        let currentPrecip = null;
        let routeTable = [];

        midpointsRef.current.push(pathPoints); //passed for current zone map.

        //get the risk at each path point
        const riskPromises = pathPoints.map(([lat, lon]) =>
          getRiskAtPoint(lat, lon)
        );
        const riskResults = await Promise.all(riskPromises);

        //risk read at the planes location for current weather status
        const currentRisk = riskResults[0];
        const currentRiskPoints = currentRisk.points;
        const currentRiskBand = currentRisk.band;
        const currentRiskColor = currentRisk.color;
        currentTemp = (currentRisk.tempK - 273.15).toFixed(2);
        currentWindSpeed = currentRisk.wind;
        currentWindGust = currentRisk.gust;
        currentWindDirection = currentRisk.windDirection;
        currentPrecip = currentRisk.precip;
        //store the current values as a column in the route table
        routeTable.push({
          label: "Current",
          riskPoints: currentRiskPoints,
          color: currentRiskColor,
          temp: currentTemp,
          speed: currentWindSpeed,
          direction: currentWindDirection,
          gust: currentWindGust,
          precip: currentPrecip,
        });

        //iterate each risk to find and store critical values:
        for (let i = 0; i < riskResults.length; i++) {
          if (riskResults[i].points > points) {
            points = riskResults[i].points;
            riskTs = riskResults[i].ts;
            band = riskResults[i].band;
            color = riskResults[i].color;
            worstWindDirection = riskResults[i].windDirection;
            worstTempC = (riskResults[i].tempK - 273.15).toFixed(2);
            worstWindSpeed = riskResults[i].wind;
            worstWindGust = riskResults[i].gust;
            worstPrecipitation = riskResults[i].precip;
          }
          //store the middle values into the table
          if (i !== 0 && i !== riskResults.length - 1) {
            routeTable.push({
              label: `Midpoint ${i}`,
              riskPoints: riskResults[i].points,
              color: riskResults[i].color,
              temp: (riskResults[i].tempK - 273.15).toFixed(2),
              speed: riskResults[i].wind,
              direction: riskResults[i].windDirection,
              gust: riskResults[i].gust,
              precip: riskResults[i].precip,
            });
          }
          //store the destination values into the table
          if (i === riskResults.length - 1) {
            routeTable.push({
              label: "Destination",
              riskPoints: riskResults[i].points,
              color: riskResults[i].color,
              temp: (riskResults[i].tempK - 273.15).toFixed(2),
              speed: riskResults[i].wind,
              direction: riskResults[i].windDirection,
              gust: riskResults[i].gust,
              precip: riskResults[i].precip,
            });
          }
          //store these values for finding the critical factors
          tempList.push(riskResults[i].tempK - 273.15);
          windSpeedList.push(riskResults[i].wind);
          windGustList.push(riskResults[i].gust);
          windDirectionList.push(riskResults[i].windDirection);
          //windDirectionList.push(risk.windDirection);
          if (riskResults[i].precip)
            precipitationSet.add(riskResults[i].precip); //What weather will the flight encounter (no repeats)
        }

        //store the middle values of the risks into the risk table

        //determine the critical weather factors based off of the storage
        //const worstTempC = determineWorstTemperature(tempList);
        //const worstWindSpeed = Math.max(...windSpeedList);
        //const worstWindGust = Math.max(...windGustList);
        //const worstWindDirection = Math.max(...windDirectionList );
        const precipitationEncountered = [...precipitationSet]; //an array of percipitation encountered.

        const isAirborne = !on_ground && (velocity ?? 0) > 10; // simple threshold
        const speedKts = velocity ? msToKnots(velocity) : 0;
        const speedKmH = speedKts * 1.852;

        let etaMinutes = null;
        if (isAirborne && routeDistanceKm > 2 && speedKmH > 30) {
          const etaHours = routeDistanceKm / speedKmH;
          etaMinutes = Math.round(etaHours * 60);
        }

        current.add(icao24);
        const pos = [latitude, longitude];

        planesData.push({
          icao24,
          ICAO: ICAOcode,
          callsign: cs,
          origin_country: origin_country || "Unknown",
          region: getNetJetsRegion(cs),
          status: on_ground ? "On Ground" : "Airborne",
          altitude_ft:
            altitude !== null && altitude !== undefined
              ? metersToFeet(altitude) + " ft"
              : "Unknown",
          speed_kts: velocity ? msToKnots(velocity) : null,
          heading: Math.round(heading),
          latitude,
          longitude,
          last_contact,
          riskPoints: points,
          riskBand: band,
          riskColor: color,
          riskTs,
          riskEtaTs: etaRisk?.ts || null,
          riskEtaKm: etaRisk?.atKm || null,
          riskEtaBand: etaRisk?.band || null,
          destination: destination[1],
          etaMinutes,
          isAirborne,
        });

        planeStateRef.current[icao24] = {
          callsign: cs,
          velocity,
          baro_altitude,
          on_ground,
          heading,
          latitude,
          longitude,
          destination: destination[1],
        };

        const formatUTC = (ts) =>
          new Date(ts).toLocalTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
            timezone: "UTC",
          }) + " UTC";

        const safeId = icao24.replace(/[^a-zA-Z0-9]/g, "_");
        const currentWindArrowHtml = createWindArrowHTML(
          currentWindSpeed,
          currentWindGust,
          currentWindDirection
        );
        const worstWindArrowHtml = createWindArrowHTML(
          worstWindSpeed,
          worstWindGust,
          worstWindDirection
        );
        const tableHeaderHtml =
          `<th style="padding:4px 6px;border:5px solid #ddd;background:#f5f5f5;font-weight:bold;text-align:left;"></th>` +
          routeTable
            .map(
              (col) =>
                `<th style="padding:6px 8px; border:5px solid #ddd; background:#f5f5f5;font-weight:bold; min-width:80px; text-align:center;">
            ${col.label}
          </th>`
            )
            .join("");
        const tableScoreRow =
          `<th style="padding:4px 6px;border:5px solid #ddd;background:#f5f5f5;font-weight:bold;text-align:left;">Risk Score</th>` +
          routeTable
            .map(
              (col) =>
                `<td style="padding:6px 8px;border:5px solid #ddd;text-align:center;">${col.riskPoints}
              <span style="display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;background-color:${col.color};margin:0 2px;vertical-align:middle;">
              </span>
          </td>`
            )
            .join("");

        const tableTempRow =
          `<th style="padding:4px 6px;border:5px solid #ddd;background:#f5f5f5;font-weight:bold;text-align:left;">Temperature</th>` +
          routeTable
            .map(
              (col) =>
                `<td style="padding:6px 8px;border:5px solid #ddd;text-align:center;">
            ${col.temp} °C
            <span style="display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;background-color:${setTempRiskColor(
              col.temp
            )};margin:0 2px;vertical-align:middle;"></span>
          </td>`
            )
            .join("");

        const tableSpeedRow =
          `<th style="padding:4px 6px;border:5px solid #ddd;background:#f5f5f5;font-weight:bold;text-align:left;">Wind Speed</th>` +
          routeTable
            .map((col) => {
              return `<td style="padding:6px 8px;border:5px solid #ddd;text-align:center;">
            ${col.speed} m/s
            <span style="display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;background-color:${setWindSpeedRiskColor(
              col.speed
            )};margin:0 2px;vertical-align:middle;"></span>
          </td>`;
            })
            .join("");

        const tableDirectionRow =
          `<th style="padding:4px 6px;border:5px solid #ddd;background:#f5f5f5;font-weight:bold;text-align:left;">Wind Direction</th>` +
          routeTable
            .map((col) => {
              const arrow = createWindArrowHTML(
                col.speed,
                col.gust,
                col.direction
              );
              return `<td style="padding:6px 8px;border:5px solid #ddd;text-align:center;">
            ${col.direction}° ${arrow}
          </td>`;
            })
            .join("");

        const tableGustRow =
          `<th style="padding:4px 6px;border:5px solid #ddd;background:#f5f5f5;font-weight:bold;text-align:left;">Wind Gust</th>` +
          routeTable
            .map(
              (col) =>
                `<td style="padding:6px 8px;border:5px solid #ddd;text-align:center;">
            ${col.gust} m/s
            <span style="display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;background-color:${setWindGustRiskColor(
              col.gust
            )};margin:0 2px;vertical-align:middle;"></span>
          </td>`
            )
            .join("");

        const tablePrecipRow =
          `<th style="padding:4px 6px;border:5px solid #ddd;background:#f5f5f5;font-weight:bold;text-align:left;">Precipitation</th>` +
          routeTable
            .map(
              (col) =>
                `<td style="padding:6px 8px;border:5px solid #ddd;text-align:center;">${
                  col.precip || "None"
                }
          </td>`
            )
            .join("");

        const popup = `
          <div class="flight-info" style="background-color=black">
            <div class="popup-header" 
              style="display:flex; justify-content:flex-end; font-size:12px; margin-bottom:4px;">
              <strong>${on_ground ? "On Ground" : "Airborne"}</strong>
            </div>
            <div class="flight-Identification"
                  style="display: flex; justify-content: space-between;white-space: nowrap;">
                  <span><strong>${cs} </strong> </span>
                  <span><strong>ICAO24:</strong> ${icao24}  </span>
                  <span><strong>Region:</strong> ${getNetJetsRegion(cs)} </span>
            </div>
            <div class="Current-Weather-Section-Header"
                  style="text-align:center;font-size:14px;">
                  <strong> Current Risk: ${currentRiskBand} (Score: ${currentRiskPoints}) </strong>
                  <span style="
                  display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid black;
                  background-color:${currentRiskColor};margin:0 5px;vertical-align:middle;
                "></span>
            </div>
            <div class = "Current-Weather-Graphic"
                style="text-align:center;font-size:12px;">
                ${createPrecipitationGraphicHTML(currentPrecip)} 
                <br>
                ${currentPrecip}
            </div>
           

            <div class = "Current-Temperature-Stats"
                style="text-align:center;font-size:14px;">
                ${currentTemp} °C
                <span style="
                        display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid black;
                        background-color:${setTempRiskColor(
                          currentTemp
                        )};margin:0 5px;vertical-align:middle;
                        ">
                 </span> 
            </div>
            <div class = "Current-Wind-Stats"
                style= "display: flex; justify-content: space-between;font-size:12px">
                <span> Wind Speed: <br>
                      ${currentWindSpeed} m/s 
                  <span style="
                      display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                      background-color:${setWindSpeedRiskColor(
                        currentWindSpeed
                      )};margin:0 5px;vertical-align:middle;
                      ">
                  </span> 
                </span>

                <span> Wind Direction :<br> 
                      ${currentWindDirection}° ${currentWindArrowHtml} </span>
                <span> Wind Gust :<br> 
                      ${currentWindGust} m/s
                  <span style="
                        display:inline-block;width:8px;height:8px;;border-radius:50%;border:1px solid black;
                        background-color:${setWindGustRiskColor(
                          currentWindGust
                        )};margin:0 5px;vertical-align:middle;
                        ">
                  </span> 
                </span>
            </div>
            <div class ="Flight-Stats"
              style="display: flex; justify-content: space-between;">
              <span>  <strong> Altitude: </strong> ${
                altitude !== null && altitude !== undefined
                  ? metersToFeet(altitude) + " ft"
                  : "Unknown"
              }
                </span>
              <span>  <strong>Heading:</strong> ${Math.round(heading)}°</span>
              <span> <strong>Speed:</strong> ${
                velocity ? msToKnots(velocity) + " kts" : "Unknown"
              } </span> 
            </div>
            <div id="${safeId}-worst-risk" class="Worst-Weather-Section-Header"
                  style="text-align:center;font-size:14px;">
                  <strong> Route Risk: ${band} (Score: ${points}) </strong>
                  <span style="
                  display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid black;
                  background-color:${color};margin:0 5px;vertical-align:middle;
                "></span>
            </div>
            <div id="${safeId}-destination" class = "Predicted Destination"
              style = ""text-align:center;font-size:12px;">
              ${
                verifiedDestinationsRef.current[icao24]
                  ? `<strong>Verified Destination:</strong> ${verifiedDestinationsRef.current[icao24].name} (${verifiedDestinationsRef.current[icao24].code})`
                  : `<strong>Predicted Destination:</strong> ${destination[1]}`
              }
            </div>
            <div id="${safeId}-worst-weather" class = "Worst-Weather-Section">
              <div class = "Worst-Weather-Graphic"
                  style="text-align:center;font-size:12px;">
                  
                  ${createPrecipitationGraphicHTML(worstPrecipitation)} 
                  <br>

                  ${worstPrecipitation}
              </div>
              <div class = "Worst-Temperature-Stats"
                  style="text-align:center;font-size:14px;">
                  ${worstTempC} °C
                  <span style="
                          display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid black;
                          background-color:${setTempRiskColor(
                            worstTempC
                          )};margin:0 5px;vertical-align:middle;
                          ">
                  </span> 
              </div>
              <div class = "Worst-Wind-Stats"
                  style= "display: flex; justify-content: space-between;font-size:12px">
                  <span> Wind Speed: <br>
                        ${worstWindSpeed} m/s 
                    <span style="
                        display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                        background-color:${setWindSpeedRiskColor(
                          worstWindSpeed
                        )};margin:0 5px;vertical-align:middle;
                        ">
                    </span> 
                  </span>

                  <span> Wind Direction :<br> 
                        ${worstWindDirection}° ${worstWindArrowHtml} </span>
                  <span> Wind Gust :<br> 
                        ${worstWindGust} m/s
                    <span style="
                          display:inline-block;width:8px;height:8px;;border-radius:50%;border:1px solid black;
                          background-color:${setWindGustRiskColor(
                            worstWindGust
                          )};margin:0 5px;vertical-align:middle;
                          ">
                    </span> 
                  </span>
                </div>
            </div>
            <div id="${safeId}-table" class="route-weather-table" style="margin-top:10px;overflow-x:auto;">
              <table style="width:100%;border-collapse:collapse;font-size:10px;">
                <thead>
                  <tr>
                    ${tableHeaderHtml}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    ${tableScoreRow}
                  </tr>
                  <tr>
                    ${tableTempRow}
                  </tr>
                  <tr>
                    ${tableSpeedRow}
                  </tr>
                  <tr>
                    ${tableDirectionRow}
                  </tr>
                  <tr>
                    ${tableGustRow}
                  </tr>
                  <tr>
                    ${tablePrecipRow}
                  </tr>
                </tbody>
              </table>
            </div>
              <button 
                onclick="window.verifyFlightInfo_${icao24}()" 
                style="
                  margin-top: 8px;
                  padding: 6px 12px;
                  background: #4CAF50;
                  color: white;
                  border: none;
                  border-radius: 4px;
                  cursor: pointer;
                  font-size: 13px;
                "
              >
                Verify Flight Information
              </button>
              
              <button 
                onclick="window.AlternativeRoutes_${icao24}()" 
                style="
                  margin-top: 8px;
                  padding: 6px 12px;
                  background: #110b8bff;
                  color: white;
                  border: none;
                  border-radius: 4px;
                  cursor: pointer;
                  font-size: 13px;
                "
              >
                Alternative Routes
              </button>

              <div id="verified-info-${icao24}" style="display:none; margin-top:10px; padding:8px; background:#f0f0f0; border-radius:4px;">
                <strong>Loading...</strong>
              </div>

               <div id="alternativeRouteInfo-${icao24}" style="display:none; margin-top:10px; padding:8px; background:#f0f0f0; border-radius:4px;">
                <strong>Loading...</strong>
              </div>

            </div>
          </div>
        `;

        if (markers[icao24]) {
          const m = markers[icao24];
          m.setLatLng(pos);
          m.setIcon(createAircraftIcon(heading, color));

          if (!m.getPopup() || !m.getPopup().isOpen()) {
            m.setPopupContent(popup);
          }

          // Apply filter visibility
          const planeRiskZone = getRiskZoneForPoints(points);
          const matchesIcaoFilter =
            !filterIcao24 ||
            icao24.toLowerCase().includes(filterIcao24.toLowerCase()) ||
            cs.toLowerCase().includes(filterIcao24.toLowerCase());
          const matchesRiskFilter =
            filterRiskZone === "all" || planeRiskZone === filterRiskZone;
          const shouldShow = matchesIcaoFilter && matchesRiskFilter;

          if (shouldShow) {
            if (!map.hasLayer(m)) map.addLayer(m);
          } else {
            if (map.hasLayer(m)) map.removeLayer(m);
          }

          if (!window[`verifyFlightInfo_${icao24}`]) {
            window[`verifyFlightInfo_${icao24}`] = async () => {
              if (verificationInProgressRef.current.has(icao24)) {
                return;
              }

              const verifiedDiv = document.getElementById(
                `verified-info-${icao24}`
              );
              if (!verifiedDiv || !verifiedDiv.isConnected) {
                verificationInProgressRef.current.delete(icao24);
                return;
              }

              verificationInProgressRef.current.add(icao24);
              verifiedDiv.style.display = "block";
              verifiedDiv.innerHTML = "<strong>Loading...</strong>";

              try {
                const flight = await getFlightByCallsign(cs);
                const airports = getAirportInfo(flight);

                if (!verifiedDiv.isConnected) {
                  verificationInProgressRef.current.delete(icao24);
                  return;
                }

                if (airports) {
                  verifiedDiv.innerHTML = `
                    <div style="font-size: 13px;">
                      <strong style="color: #4CAF50;">✓ Verified Flight Route</strong><br>
                      <strong>Origin:</strong> ${airports.departure.airport} ${
                    airports.departure.icao
                      ? `(${airports.departure.icao})`
                      : ""
                  }<br>
                      <strong>Destination:</strong> ${
                        airports.arrival.airport
                      } ${
                    airports.arrival.icao ? `(${airports.arrival.icao})` : ""
                  }
                    </div>
                  `;

                  if (airports.departure.icao) {
                    await addVerifiedAirport(airports.departure.icao);
                    await new Promise((resolve) => setTimeout(resolve, 150));
                  }
                  if (airports.arrival.icao) {
                    const verifiedDest = await addVerifiedAirport(
                      airports.arrival.icao,
                      icao24
                    );

                    if (verifiedDest) {
                      const planeState = planeStateRef.current[icao24];
                      if (planeState) {
                        const riskData = await recalculateRiskForVerifiedRoute(
                          icao24,
                          planeState,
                          verifiedDest
                        );
                        updatePopupWithVerifiedRisk(
                          icao24,
                          riskData,
                          verifiedDest
                        );
                      }
                    }
                  }
                } else {
                  verifiedDiv.innerHTML =
                    '<div style="color: #f44336;">Unable to verify flight information</div>';
                }
              } catch (error) {
                console.error("Verification error:", error);
                if (verifiedDiv.isConnected) {
                  verifiedDiv.innerHTML =
                    '<div style="color: #f44336;">Error verifying flight information</div>';
                }
              } finally {
                verificationInProgressRef.current.delete(icao24);
              }
            };
          }

          const path = paths[icao24];
          if (path) {
            const latLngs = path.getLatLngs();
            if (latLngs.length > 30) latLngs.shift();
            latLngs.push(pos);
            path.setLatLngs(latLngs);

            if (shouldShow) {
              if (!map.hasLayer(path)) map.addLayer(path);
            } else {
              if (map.hasLayer(path)) map.removeLayer(path);
            }
          }

          const destPaths = destinationPathRef.current;
          if (destPaths[icao24]) {
            destPaths[icao24].setLatLngs([pos, destinationPos]);
            //const distance = distanceKmBetween(originLat, originLon, destLat, destLon);

            if (shouldShow) {
              if (!map.hasLayer(destPaths[icao24]))
                map.addLayer(destPaths[icao24]);
            } else {
              if (map.hasLayer(destPaths[icao24]))
                map.removeLayer(destPaths[icao24]);
            }
          } else {
            //const pathPoints = routePointRead([latitude, longitude], destination[0], velocity);
            const destPath = L.geodesic([pathPoints], {
              color: "black",
              dashArray: "5,5",
              weight: 2,
              opacity: 0.7,
            });

            if (shouldShow) {
              destPath.addTo(map);
            }

            destPaths[icao24] = destPath;
          }
        } else {
          // Apply filter visibility
          const planeRiskZone = getRiskZoneForPoints(points);
          const matchesIcaoFilter =
            !filterIcao24 ||
            icao24.toLowerCase().includes(filterIcao24.toLowerCase()) ||
            cs.toLowerCase().includes(filterIcao24.toLowerCase());
          const matchesRiskFilter =
            filterRiskZone === "all" || planeRiskZone === filterRiskZone;
          const shouldShow = matchesIcaoFilter && matchesRiskFilter;

          const m = L.marker(pos, {
            icon: createAircraftIcon(heading, color),
          }).bindPopup(popup);

          if (shouldShow) {
            m.addTo(map);
          }

          markers[icao24] = m;

          if (!window[`verifyFlightInfo_${icao24}`]) {
            window[`verifyFlightInfo_${icao24}`] = async () => {
              if (verificationInProgressRef.current.has(icao24)) {
                return;
              }

              const verifiedDiv = document.getElementById(
                `verified-info-${icao24}`
              );
              if (!verifiedDiv || !verifiedDiv.isConnected) {
                verificationInProgressRef.current.delete(icao24);
                return;
              }

              verificationInProgressRef.current.add(icao24);
              verifiedDiv.style.display = "block";
              verifiedDiv.innerHTML = "<strong>Loading...</strong>";

              try {
                const flight = await getFlightByCallsign(cs);
                const airports = getAirportInfo(flight);

                if (!verifiedDiv.isConnected) {
                  verificationInProgressRef.current.delete(icao24);
                  return;
                }

                if (airports) {
                  verifiedDiv.innerHTML = `
                    <div style="font-size: 13px;">
                      <strong style="color: #4CAF50;">✓ Verified Flight Route</strong><br>
                      <strong>Origin:</strong> ${airports.departure.airport} ${
                    airports.departure.icao
                      ? `(${airports.departure.icao})`
                      : ""
                  }<br>
                      <strong>Destination:</strong> ${
                        airports.arrival.airport
                      } ${
                    airports.arrival.icao ? `(${airports.arrival.icao})` : ""
                  }
                    </div>
                  `;

                  if (airports.departure.icao) {
                    await addVerifiedAirport(airports.departure.icao);
                    await new Promise((resolve) => setTimeout(resolve, 150));
                  }
                  if (airports.arrival.icao) {
                    const verifiedDest = await addVerifiedAirport(
                      airports.arrival.icao,
                      icao24
                    );

                    if (verifiedDest) {
                      const planeState = planeStateRef.current[icao24];
                      if (planeState) {
                        const riskData = await recalculateRiskForVerifiedRoute(
                          icao24,
                          planeState,
                          verifiedDest
                        );
                        updatePopupWithVerifiedRisk(
                          icao24,
                          riskData,
                          verifiedDest
                        );
                      }
                    }
                  }
                } else {
                  verifiedDiv.innerHTML =
                    '<div style="color: #f44336;">Unable to verify flight information</div>';
                }
              } catch (error) {
                console.error("Verification error:", error);
                if (verifiedDiv.isConnected) {
                  verifiedDiv.innerHTML =
                    '<div style="color: #f44336;">Error verifying flight information</div>';
                }
              } finally {
                verificationInProgressRef.current.delete(icao24);
              }
            };
          }
          //What happens when you click the button for Alternative routes for a given flight
          if (!window[`AlternativeRoutes_${icao24}`]) {
            window[`AlternativeRoutes_${icao24}`] = async () => {
              const AlternativeRoutesDiv = document.getElementById(
                `alternativeRouteInfo-${icao24}`
              );

              if (!AlternativeRoutesDiv) return;
              AlternativeRoutesDiv.style.display = "block";
              AlternativeRoutesDiv.innerHTML = "<strong>Loading...</strong>";

              //implementation
              //search for nearby airports within a radius
              const searchRadiusMiles = 20; // 50 miles
              //convert miles to km
              const searchRadiusKm = searchRadiusMiles * 1.60934;
              //A storage of results containg the airport name, risk band, and risk score. Displayed on button click
              let displayAlternativeRisks = [];
              //iterate through all airports to find this within the search radius.
              try {
                const nearbyAirports = await getAirportsByDist(
                  latitude,
                  longitude,
                  searchRadiusKm
                );
                if (!nearbyAirports) {
                  return;
                }
                //if the flight is grounded, do not call the function and end. (div by 0)
                if (on_ground) {
                  AlternativeRoutesDiv.innerHTML = `
                <div style="font-size: 13px;">
                  <strong>This flight is grounded </strong><br>
                </div>
              `;
                  return;
                }
                //iterate through each of the valid airports:
                for (const validAirport of nearbyAirports) {
                  //search for the risk level if the plane were flying to this airport instead.
                  //read the points along the points (determine where and how many)

                  const alternativePathPoints = routePointRead(
                    [latitude, longitude],
                    [validAirport[0].lat, validAirport[0].lon],
                    velocity
                  );
                  //determine the risk at each each airport
                  const alternativeRiskPromises = alternativePathPoints.map(
                    ([lat, lon]) => getRiskAtPoint(lat, lon)
                  );
                  const alternativeRiskResults = await Promise.all(
                    alternativeRiskPromises
                  );
                  //determine which point had the worst risk for calulating the flights risk level
                  let riskScore = -1; //will be changed later
                  let riskBand;
                  let riskColor; //may not need
                  alternativeRiskResults.forEach((riskPoint) => {
                    if (riskPoint.points > riskScore) {
                      riskScore = riskPoint.points;
                      riskBand = riskPoint.band;
                      riskColor = riskPoint.color; //may not need
                    }
                  });
                  //push the results to the list
                  displayAlternativeRisks.push({
                    name: validAirport[0].name,
                    score: riskScore,
                    band: riskBand,
                    color: riskColor,
                    distance: validAirport[1].toFixed(2),
                  });
                }
              } catch (error) {
                console.error(
                  `Error adding verified airport ${icao24}:`,
                  error
                );
                return null;
              }

              // //if there are valid entries, display them in the html
              if (displayAlternativeRisks.length > 0) {
                const displayHtml = displayAlternativeRisks
                  .map(
                    (entry) => `
                <div style="font-size: 13px; margin-bottom: 8px; display: flex; align-items: center;">
                  <span style="
                    display: inline-block;
                    width: 12px;
                    height: 12px;
                    border-radius: 50%;
                    background-color: ${entry.color};
                    border: 1px solid #000;
                    margin-right: 6px;
                  "></span>
                  <div style="display: flex; justify-content: space-between; width: 100%;">
                    <span style="flex: 1;">
                      <strong>${entry.name}</strong> <br>${entry.band} Risk
                    </span>
                    <span style="flex: 1; text-align: right;">
                      Score: ${entry.score}<br>${(
                      entry.distance / 1.609
                    ).toFixed(2)} Mi away
                    </span>
                  </div>
                </div>
              `
                  )
                  .join("");

                AlternativeRoutesDiv.innerHTML = `
                <div style="font-size: 13px;">
                  <strong>Alternative Routes within ${searchRadiusMiles} miles:</strong><br>
                  ${displayHtml}
                </div>
              `;
              } else {
                AlternativeRoutesDiv.innerHTML =
                  '<div style="color: #f44336;">No alternative routes found within search radius</div>';
              }
            };
          }

          const path = L.polyline([pos], {
            color: "#7cc7ff",
            weight: 2,
            opacity: 0.6,
          });

          if (shouldShow) {
            path.addTo(map);
          }

          paths[icao24] = path;

          const destPath = L.geodesic([[pos, destination[0]]], {
            color: "black",
            dashArray: "5,5",
            weight: 2,
            opacity: 0.7,
          });

          if (shouldShow) {
            destPath.addTo(map);
          }

          destinationPathRef.current[icao24] = destPath;
        }
      }

      Object.keys(markers).forEach((id) => {
        if (!current.has(id)) {
          map.removeLayer(markers[id]);
          map.removeLayer(paths[id]);
          if (destinationPathRef.current[id]) {
            map.removeLayer(destinationPathRef.current[id]);
            delete destinationPathRef.current[id];
          }
          if (window[`verifyFlightInfo_${id}`]) {
            delete window[`verifyFlightInfo_${id}`];
          }
          if (window[`AlternativeRoutes_${id}`]) {
            delete window[`AlternativeRoutes_${id}`];
          }
          if (verifiedDestinationsRef.current[id]) {
            delete verifiedDestinationsRef.current[id];
          }
          delete markers[id];
          delete paths[id];
        }
      });

      // Alert if planes are orange or red
      const risky = planesData.filter(
        (p) => p.riskColor === "#ff8c00" || p.riskColor === "#ff0000"
      );
      setHasRisky(risky.length > 0 || riskyAirports.length > 0);
      setRiskyPlanes(risky);
      setPlanesData(planesData);
      planesDataRef.current = planesData;

      if (onPlanesUpdate) {
        onPlanesUpdate(planesData);
      }
    };

    // Store updateAircraft function so zoomToPlane can access it
    zoomToPlane.updateAircraft = updateAircraft;

    // Fetch + draw planes
    const fetchFlightData = async () => {
      try {
        const res = await fetch(PROXY_URL);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        await updateAircraft(data.states || []);
      } catch (e) {
        console.error("flight fetch error:", e);
      }
    };

    // initial + interval
    fetchFlightData();
    timerRef.current = setInterval(fetchFlightData, 90000);

    return () => {
      clearInterval(timerRef.current);
      if (airportTimer) clearInterval(airportTimer);
      Object.values(markersRef.current).forEach((m) => map.removeLayer(m));
      Object.values(pathsRef.current).forEach((p) => map.removeLayer(p));
      Object.values(destinationPathRef.current).forEach((p) =>
        map.removeLayer(p)
      );
      Object.values(verifiedAirportMarkersRef.current).forEach((m) =>
        map.removeLayer(m)
      );
      Object.keys(markersRef.current).forEach((id) => {
        if (window[`verifyFlightInfo_${id}`]) {
          delete window[`verifyFlightInfo_${id}`];
        }
        if (window[`AlternativeRoutes_${id}`]) {
          delete window[`AlternativeRoutes_${id}`];
        }
      });
      markersRef.current = {};
      pathsRef.current = {};
      destinationPathRef.current = {};
      verifiedAirportMarkersRef.current = {};
      verifiedAirportDataRef.current = {};
      verifiedDestinationsRef.current = {};
      map.remove();
    };
  }, []); // init once

  const COLOR_PRIORITY = {
    "#ff0000": 3, // Red
    "#ff8c00": 2, // Orange
    "#ffff00": 1, // Yellow
    "#00ff00": 0, // Green
  };

  const colorPriority = (c) => COLOR_PRIORITY[(c || "").toLowerCase()] ?? -1;
  const compareAirport = (a, b) => {
    const c = colorPriority(b.riskColor) - colorPriority(a.riskColor);
    if (c) return c;
    const p = (b.riskPoints ?? 0) - (a.riskPoints ?? 0);
    if (p) return p;
    return (a.name || "").localeCompare(b.name || "");
  };

  const comparePlane = (a, b) => {
    const c = colorPriority(b.riskColor) - colorPriority(a.riskColor);
    if (c) return c;
    const p = (b.riskPoints ?? 0) - (a.riskPoints ?? 0);
    if (p) return p;
    const akm = a.riskEtaKm ?? Number.POSITIVE_INFINITY;
    const bkm = b.riskEtaKm ?? Number.POSITIVE_INFINITY;
    return akm - bkm;
  };

  // Apply filter visibility when filters change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const markers = markersRef.current;
    const paths = pathsRef.current;
    const destPaths = destinationPathRef.current;

    Object.keys(markers).forEach((icao24) => {
      const marker = markers[icao24];
      const path = paths[icao24];
      const destPath = destPaths[icao24];

      // Get plane data to check filters
      const planeData = planesData.find((p) => p.icao24 === icao24);
      if (!planeData) return;

      const planeRiskZone = getRiskZoneForPoints(planeData.riskPoints);
      const matchesIcaoFilter =
        !filterIcao24 ||
        icao24.toLowerCase().includes(filterIcao24.toLowerCase()) ||
        (planeData.callsign &&
          planeData.callsign
            .toLowerCase()
            .includes(filterIcao24.toLowerCase()));
      const matchesRiskFilter =
        filterRiskZone === "all" || planeRiskZone === filterRiskZone;
      const shouldShow = matchesIcaoFilter && matchesRiskFilter;

      // Show or hide marker
      if (shouldShow) {
        if (!map.hasLayer(marker)) map.addLayer(marker);
        if (path && !map.hasLayer(path)) map.addLayer(path);
        if (destPath && !map.hasLayer(destPath)) map.addLayer(destPath);
      } else {
        if (map.hasLayer(marker)) map.removeLayer(marker);
        if (path && map.hasLayer(path)) map.removeLayer(path);
        if (destPath && map.hasLayer(destPath)) map.removeLayer(destPath);
      }
    });
  }, [filterIcao24, filterRiskZone, planesData]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    mapTransitioningRef.current = true;

    try {
      if (baseRef.current) {
        map.removeLayer(baseRef.current);
      }
    } catch (e) {
      console.warn("Error removing base layer:", e);
    }

    baseRef.current = buildBaseLayer(satelliteEnabled).addTo(map);

    setTimeout(() => {
      mapTransitioningRef.current = false;
    }, 500);
  }, [satelliteEnabled]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    mapTransitioningRef.current = true;

    setTimeout(() => {
      mapTransitioningRef.current = false;
    }, 500);

    if (mapType !== "zone") {
      const layers = Object.values(weatherLayersRef.current);
      if (layers.length) {
        layers.forEach((lyr) => {
          try {
            if (map.hasLayer(lyr)) {
              map.removeLayer(lyr);
            }
          } catch (e) {
            console.warn("Error removing weather layer:", e);
          }
        });
      }
      weatherLayersRef.current = {};
      setActiveWeatherLayers((prev) => (prev.length ? [] : prev));
    }
    if (mapType !== "zone" && zoneLayersRef.current) {
      try {
        if (map.hasLayer(zoneLayersRef.current)) {
          map.removeLayer(zoneLayersRef.current);
        }
      } catch (e) {
        console.warn("Error removing zone layer:", e);
      }
      zoneLayersRef.current = null;
    }
    if (mapType !== "max" && maxImageLayerRef.current) {
      try {
        if (map.hasLayer(maxImageLayerRef.current)) {
          map.removeLayer(maxImageLayerRef.current);
        }
      } catch (e) {
        console.warn("Error removing max layer:", e);
      }
      maxImageLayerRef.current = null;
    }

    const refreshWeatherLayers = async () => {
      for (const name of Object.keys(WEATHER_LAYERS)) {
        try {
          const url = await fetchAllTiles(name);

          if (!url) {
            continue;
          }

          const cleanUrl = url.replace(/^'|'$/g, "");

          if (weatherLayersRef.current[name]) {
            weatherLayersRef.current[name].setUrl(cleanUrl);
          }

          WEATHER_LAYERS[name] = cleanUrl;
        } catch (err) {
          console.error(`Could not fetch layer: ${layer}`, err);
        }
      }
    };

    refreshWeatherLayers();

    const interval = setInterval(refreshWeatherLayers, 60000);

    return () => clearInterval(interval);
  }, [mapType]);

  // Apply/remove weather overlays when the set changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapType !== "zone") return;

    // remove unchecked layers
    Object.keys(weatherLayersRef.current).forEach((name) => {
      if (!activeWeatherLayers.includes(name)) {
        map.removeLayer(weatherLayersRef.current[name]);
        delete weatherLayersRef.current[name];
      }
    });

    // add newly checked layers
    activeWeatherLayers.forEach((name) => {
      if (!weatherLayersRef.current[name] && WEATHER_LAYERS[name]) {
        (async () => {
          try {
            const url = WEATHER_LAYERS[name];
            if (!url) return;

            const cleanUrl = url.replace(/^'|'$/g, "");

            const overlay = L.imageOverlay(
              cleanUrl,
              [
                [-90, -180],
                [90, 180],
              ],
              {
                opacity: 0.65,
              }
            ).addTo(map);

            weatherLayersRef.current[name] = overlay;
          } catch (err) {
            console.error(`Failed to add weather layer ${name}:`, err);
          }
        })();
      }
    });
  }, [activeWeatherLayers, mapType]);

  const toggleLayer = (layerName) => {
    setActiveWeatherLegend(layerName);
  };

  const toggleWeatherLayer = (name) => {
    setActiveWeatherLayers((prev) => {
      const next = prev.includes(name)
        ? prev.filter((n) => n !== name)
        : [...prev, name];

      if (next.length === 0) setActiveWeatherLegend(null);
      else if (!prev.includes(name)) setActiveWeatherLegend(name);

      return next;
    });
  };

  // zone map implementation:
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapType !== "zone") return;

    // Update zone sizes from riskSettings to apply changes instantly
    if (riskSettings) {
      ZONE_SIZE_US = riskSettings.zones.us;
      ZONE_SIZE_EUROPE = riskSettings.zones.europe;
      ZONE_SIZE_ALASKA = riskSettings.zones.alaska;
      ZONE_SIZE_HAWAII = riskSettings.zones.hawaii;
      ZONE_SIZE_NORTH_AFRICA = riskSettings.zones.northAfrica;
      ZONE_SIZE_SOUTH_AMERICA = riskSettings.zones.southAmerica;
      ZONE_SIZE_TRANS_ATLANTIC = riskSettings.zones.transatlantic;
    }

    // remove weather layer in zone
    const layers = Object.values(weatherLayersRef.current);
    if (layers.length) layers.forEach((layer) => map.removeLayer(layer));
    weatherLayersRef.current = {};
    setActiveWeatherLayers((prev) => (prev.length ? [] : prev));

    if (zoneLayersRef.current) {
      map.removeLayer(zoneLayersRef.current);
    }
    const zoneLayer = L.layerGroup().addTo(map);
    zoneLayersRef.current = zoneLayer;

    /**
     * Builds the zones that read the current weather risk at that point
     * @param {*} listofPoints a precomputed list of points to build the polygons off of
     * @param {*} degreeDistance How big the polygons should be. The higher the more coverage, but less accuracy
     */
    const zonePointMatrix = async (listofPoints, degreeDistance) => {
      zoneLayer.clearLayers();
      const radius = degreeDistance / 2; // Calculate the radius based off the degree of distance

      // Check for cached values first
      const riskPoints = listofPoints.map((point) => {
        return getRiskAtPoint(point[0], point[1]);
      });
      const riskResult = await Promise.all(riskPoints);

      listofPoints.forEach((point, index) => {
        const { color, points, tempK, wind, gust, precip } = riskResult[index];

        L.polygon(
          [
            [point[0] - radius, point[1] + radius],
            [point[0] + radius, point[1] + radius],
            [point[0] + radius, point[1] - radius],
            [point[0] - radius, point[1] - radius],
          ],
          {
            fillColor: color,
            fillOpacity: 0.25,
          }
        )
          .bindPopup(
            `
          <strong> Risk Score: </strong> ${points}
          <span style="
                      display:inline-block;width:10px;height:10px;border-radius:50%;border:1px solid black;
                      background-color:${setRiskColor(
                        points
                      )};margin:0 5px;vertical-align:middle;
                      ">
          </span> 
          <br>
          Temperature: ${(tempK - 273.15).toFixed(2)} °C
            <span style="
                      display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                      background-color:${setTempRiskColor(
                        (tempK - 273.15)
                      )};margin:0 5px;vertical-align:middle;
                      ">
              </span> 
          <br>
          Wind Speed: ${wind}
            <span style="
                      display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                      background-color:${setWindSpeedRiskColor(
                        wind
                      )};margin:0 5px;vertical-align:middle;
                      ">
            </span> 
          <br>
          Wind Gust: ${gust}
            <span style="
                      display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                      background-color:${setWindGustRiskColor(
                        gust
                      )};margin:0 5px;vertical-align:middle;
                      ">
            </span> 
          <br>
          Precipitation: ${precip}<br>
        `
          )
          .addTo(zoneLayer);
      });
    };

    /**
     * Helper function to build the route point matrix. Determines if a point is within a
     * circle
     * @param {*} lat the lattiude of a point a circle is about to made
     * @param {*} lon the longitude of a point a circle is about to made
     * @param {*} listofCircles the current list of circles that existed up to this point.
     * @param {*} radius the radius of circles being built (determined by isPointWithinCircle)
     * @returns a boolean if the circle is considered within another
     */
    const isPointWithinCircle = (lat, lon, listofCircles, radius) => {
      const radiusKm = radius / 1000; //convert m to km
      return listofCircles.some(([cLat, cLon]) => {
        const distance = distanceKmBetween(lat, lon, cLat, cLon);
        return distance <= radiusKm;
      });
    };

    //console.log("midpointsforZones:", midpointsRef);
    /**
     * Implements the current flight zone option. Builds risk zones along a flight route. 
     * @param {*} routePointsDict a dictionary of route points to build circles along
     * @param {*} circleRadius the desired radius of the circles to be built
     */
    const routePointMatrix = async (routePointsDict, circleRadius) => {
      let currentCircles = [];

      // Filter valid points (not within existing circles)
      const validPoints = Object.values(routePointsDict).filter(
        (routepoint) => {
          const lat = routepoint[0];
          const lon = routepoint[1];

          if (!isPointWithinCircle(lat, lon, currentCircles, circleRadius)) {
            currentCircles.push(routepoint);
            return true;
          }
          return false;
        }
      );

      // Use cached values if available
      const riskPromises = validPoints.map((point) =>
        getRiskAtPoint(point[0], point[1])
      );
      const riskResult = await Promise.all(riskPromises);

      // Draw all circles
      validPoints.forEach((point, index) => {
        const { color, points, tempK, wind, gust, precip } = riskResult[index];

        L.circle(point, {
          radius: circleRadius,
          fillColor: color,
          color: color,
        })
          .bindPopup(
            `
          <strong> Risk Score: </strong> ${points}
           <span style="
                      display:inline-block;width:10px;height:10px;border-radius:50%;border:1px solid black;
                      background-color:${setRiskColor(
                        points
                      )};margin:0 5px;vertical-align:middle;
                      ">
                  </span> 
          <br>
          Temperature: ${(tempK - 273.15).toFixed(2)} °C
           <span style="
                      display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                      background-color:${setTempRiskColor(
                        (tempK - 273.15)
                      )};margin:0 5px;vertical-align:middle;
                      ">
            </span>
          <br> 
          Wind Speed: ${wind}
          <span style="
                      display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                      background-color:${setWindSpeedRiskColor(
                        wind
                      )};margin:0 5px;vertical-align:middle;
                      ">
          </span> 
          <br>
          Wind Gust: ${gust}
          <span style="
                      display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                      background-color:${setWindGustRiskColor(
                        gust
                      )};margin:0 5px;vertical-align:middle;
                      ">
          </span> 
          <br>
          Precipitation: ${precip}<br>
        `
          )
          .addTo(zoneLayer);
      });
    };

    const allRoutePoints = midpointsRef.current.flat();
    if (zoneArea == "None") {
      zoneLayer.clearLayers();
    }

    if (zoneArea == "US") {
      zoneLayer.clearLayers();
      if (ZONE_SIZE_US == 1) {
        zonePointMatrix(Zones.US_MAINLAND_LAND_POINTS_1_DEGREE, ZONE_SIZE_US);
        zonePointMatrix(Zones.ALASKA_LAND_POINTS_1_DEGREE, ZONE_SIZE_ALASKA);
        zonePointMatrix(Zones.HAWAII_LAND_POINTS_1_DEGREE, ZONE_SIZE_HAWAII);
      }
      if (ZONE_SIZE_US == 3) {
        zonePointMatrix(Zones.US_MAINLAND_LAND_POINTS_3_DEGREE, ZONE_SIZE_US);
        zonePointMatrix(Zones.ALASKA_LAND_POINTS_3_DEGREE, ZONE_SIZE_ALASKA);
        zonePointMatrix(Zones.HAWAII_LAND_POINTS_3_DEGREE, ZONE_SIZE_HAWAII);
      }
      if (ZONE_SIZE_US == 5) {
        zonePointMatrix(Zones.US_MAINLAND_LAND_POINTS_5_DEGREE, ZONE_SIZE_US);
        zonePointMatrix(Zones.ALASKA_LAND_POINTS_5_DEGREE, ZONE_SIZE_ALASKA);
        zonePointMatrix(Zones.HAWAII_LAND_POINTS_5_DEGREE, ZONE_SIZE_HAWAII);
      }
      if (ZONE_SIZE_US == 10) {
        zonePointMatrix(Zones.US_MAINLAND_LAND_POINTS_10_DEGREE, ZONE_SIZE_US);
        zonePointMatrix(Zones.ALASKA_LAND_POINTS_10_DEGREE, ZONE_SIZE_ALASKA);
        zonePointMatrix(Zones.HAWAII_LAND_POINTS_10_DEGREE, ZONE_SIZE_HAWAII);
      }
    }

    if (zoneArea == "Europe") {
      zoneLayer.clearLayers();
      if (ZONE_SIZE_EUROPE == 1) {
        zonePointMatrix(Zones.EUROPE_LAND_POINTS_1_DEGREE, ZONE_SIZE_EUROPE);
      }
      if (ZONE_SIZE_EUROPE == 3) {
        zonePointMatrix(Zones.EUROPE_LAND_POINTS_3_DEGREE, ZONE_SIZE_EUROPE);
      }
      if (ZONE_SIZE_EUROPE == 5) {
        zonePointMatrix(Zones.EUROPE_LAND_POINTS_5_DEGREE, ZONE_SIZE_EUROPE);
      }
      if (ZONE_SIZE_EUROPE == 10) {
        zonePointMatrix(Zones.EUROPE_LAND_POINTS_10_DEGREE, ZONE_SIZE_EUROPE);
      }
    }

    if (zoneArea == "Current Flights") {
      zoneLayer.clearLayers();
      routePointMatrix(allRoutePoints, 50000);
    }
    if (zoneArea == "North Africa") {
      zoneLayer.clearLayers();
      if (ZONE_SIZE_NORTH_AFRICA == 3) {
        zonePointMatrix(
          Zones.NORTH_AFRICA_LAND_POINTS_3_DEGREE,
          ZONE_SIZE_NORTH_AFRICA
        );
      }
      if (ZONE_SIZE_NORTH_AFRICA == 5) {
        zonePointMatrix(
          Zones.NORTH_AFRICA_LAND_POINTS_5_DEGREE,
          ZONE_SIZE_NORTH_AFRICA
        );
      }
      if (ZONE_SIZE_NORTH_AFRICA == 10) {
        zonePointMatrix(
          Zones.NORTH_AFRICA_LAND_POINTS_10_DEGREE,
          ZONE_SIZE_NORTH_AFRICA
        );
      }
    }

    if (zoneArea == "South America") {
      zoneLayer.clearLayers();
      if (ZONE_SIZE_SOUTH_AMERICA == 1) {
        zonePointMatrix(
          Zones.SOUTH_AMERICA_LAND_POINTS_1_DEGREE,
          ZONE_SIZE_SOUTH_AMERICA
        );
      }
      if (ZONE_SIZE_SOUTH_AMERICA == 3) {
        zonePointMatrix(
          Zones.SOUTH_AMERICA_LAND_POINTS_3_DEGREE,
          ZONE_SIZE_SOUTH_AMERICA
        );
      }
      if (ZONE_SIZE_SOUTH_AMERICA == 5) {
        zonePointMatrix(
          Zones.SOUTH_AMERICA_LAND_POINTS_5_DEGREE,
          ZONE_SIZE_SOUTH_AMERICA
        );
      }
      if (ZONE_SIZE_SOUTH_AMERICA == 10) {
        zonePointMatrix(
          Zones.SOUTH_AMERICA_LAND_POINTS_10_DEGREE,
          ZONE_SIZE_SOUTH_AMERICA
        );
      }
    }

    if (zoneArea == "Trans-Atlantic") {
      zoneLayer.clearLayers();
      if (ZONE_SIZE_TRANS_ATLANTIC == 1) {
        zonePointMatrix(
          Zones.TRANS_ATLANTIC_LAND_POINTS_1_DEGREE,
          ZONE_SIZE_TRANS_ATLANTIC
        );
      }
      if (ZONE_SIZE_TRANS_ATLANTIC == 3) {
        zonePointMatrix(
          Zones.TRANS_ATLANTIC_LAND_POINTS_3_DEGREE,
          ZONE_SIZE_TRANS_ATLANTIC
        );
      }
      if (ZONE_SIZE_TRANS_ATLANTIC == 5) {
        zonePointMatrix(
          Zones.TRANS_ATLANTIC_LAND_POINTS_5_DEGREE,
          ZONE_SIZE_TRANS_ATLANTIC
        );
      }
      if (ZONE_SIZE_TRANS_ATLANTIC == 10) {
        zonePointMatrix(
          Zones.TRANS_ATLANTIC_LAND_POINTS_10_DEGREE,
          ZONE_SIZE_TRANS_ATLANTIC
        );
      }
    }

    const interval = setInterval(() => {
      if (zoneArea == "None") {
        zoneLayer.clearLayers();
      }
      if (zoneArea == "US") {
        zoneLayer.clearLayers();
        if (ZONE_SIZE_US == 1) {
          zonePointMatrix(Zones.US_MAINLAND_LAND_POINTS_1_DEGREE, ZONE_SIZE_US);
          zonePointMatrix(Zones.ALASKA_LAND_POINTS_1_DEGREE, ZONE_SIZE_ALASKA);
          zonePointMatrix(Zones.HAWAII_LAND_POINTS_1_DEGREE, ZONE_SIZE_HAWAII);
        }
        if (ZONE_SIZE_US == 3) {
          zonePointMatrix(Zones.US_MAINLAND_LAND_POINTS_3_DEGREE, ZONE_SIZE_US);
          zonePointMatrix(Zones.ALASKA_LAND_POINTS_3_DEGREE, ZONE_SIZE_ALASKA);
          zonePointMatrix(Zones.HAWAII_LAND_POINTS_3_DEGREE, ZONE_SIZE_HAWAII);
        }
        if (ZONE_SIZE_US == 5) {
          zonePointMatrix(Zones.US_MAINLAND_LAND_POINTS_5_DEGREE, ZONE_SIZE_US);
          zonePointMatrix(Zones.ALASKA_LAND_POINTS_5_DEGREE, ZONE_SIZE_ALASKA);
          zonePointMatrix(Zones.HAWAII_LAND_POINTS_5_DEGREE, ZONE_SIZE_HAWAII);
        }
        if (ZONE_SIZE_US == 10) {
          zonePointMatrix(
            Zones.US_MAINLAND_LAND_POINTS_10_DEGREE,
            ZONE_SIZE_US
          );
          zonePointMatrix(Zones.ALASKA_LAND_POINTS_10_DEGREE, ZONE_SIZE_ALASKA);
          zonePointMatrix(Zones.HAWAII_LAND_POINTS_10_DEGREE, ZONE_SIZE_HAWAII);
        }
      }

      if (zoneArea == "Europe") {
        zoneLayer.clearLayers();
        if (ZONE_SIZE_EUROPE == 1) {
          zonePointMatrix(Zones.EUROPE_LAND_POINTS_1_DEGREE, ZONE_SIZE_EUROPE);
        }
        if (ZONE_SIZE_EUROPE == 3) {
          zonePointMatrix(Zones.EUROPE_LAND_POINTS_3_DEGREE, ZONE_SIZE_EUROPE);
        }
        if (ZONE_SIZE_EUROPE == 5) {
          zonePointMatrix(Zones.EUROPE_LAND_POINTS_5_DEGREE, ZONE_SIZE_EUROPE);
        }
        if (ZONE_SIZE_EUROPE == 10) {
          zonePointMatrix(Zones.EUROPE_LAND_POINTS_10_DEGREE, ZONE_SIZE_EUROPE);
        }
      }

      if (zoneArea == "Current Flights") {
        zoneLayer.clearLayers();
        routePointMatrix(allRoutePoints, 50000);
      }
      if (zoneArea == "North Africa") {
        zoneLayer.clearLayers();
        if (ZONE_SIZE_NORTH_AFRICA == 3) {
          zonePointMatrix(
            Zones.NORTH_AFRICA_LAND_POINTS_3_DEGREE,
            ZONE_SIZE_NORTH_AFRICA
          );
        }
        if (ZONE_SIZE_NORTH_AFRICA == 5) {
          zonePointMatrix(
            Zones.NORTH_AFRICA_LAND_POINTS_5_DEGREE,
            ZONE_SIZE_NORTH_AFRICA
          );
        }
        if (ZONE_SIZE_NORTH_AFRICA == 10) {
          zonePointMatrix(
            Zones.NORTH_AFRICA_LAND_POINTS_10_DEGREE,
            ZONE_SIZE_NORTH_AFRICA
          );
        }
      }

      if (zoneArea == "South America") {
        zoneLayer.clearLayers();
        if (ZONE_SIZE_SOUTH_AMERICA == 1) {
          zonePointMatrix(
            Zones.SOUTH_AMERICA_LAND_POINTS_1_DEGREE,
            ZONE_SIZE_SOUTH_AMERICA
          );
        }
        if (ZONE_SIZE_SOUTH_AMERICA == 3) {
          zonePointMatrix(
            Zones.SOUTH_AMERICA_LAND_POINTS_3_DEGREE,
            ZONE_SIZE_SOUTH_AMERICA
          );
        }
        if (ZONE_SIZE_SOUTH_AMERICA == 5) {
          zonePointMatrix(
            Zones.SOUTH_AMERICA_LAND_POINTS_5_DEGREE,
            ZONE_SIZE_SOUTH_AMERICA
          );
        }
        if (ZONE_SIZE_SOUTH_AMERICA == 10) {
          zonePointMatrix(
            Zones.SOUTH_AMERICA_LAND_POINTS_10_DEGREE,
            ZONE_SIZE_SOUTH_AMERICA
          );
        }
      }

      if (zoneArea == "Trans-Atlantic") {
        zoneLayer.clearLayers();
        if (ZONE_SIZE_TRANS_ATLANTIC == 1) {
          zonePointMatrix(
            Zones.TRANS_ATLANTIC_LAND_POINTS_1_DEGREE,
            ZONE_SIZE_TRANS_ATLANTIC
          );
        }
        if (ZONE_SIZE_TRANS_ATLANTIC == 3) {
          zonePointMatrix(
            Zones.TRANS_ATLANTIC_LAND_POINTS_3_DEGREE,
            ZONE_SIZE_TRANS_ATLANTIC
          );
        }
        if (ZONE_SIZE_TRANS_ATLANTIC == 5) {
          zonePointMatrix(
            Zones.TRANS_ATLANTIC_LAND_POINTS_5_DEGREE,
            ZONE_SIZE_TRANS_ATLANTIC
          );
        }
        if (ZONE_SIZE_TRANS_ATLANTIC == 10) {
          zonePointMatrix(
            Zones.TRANS_ATLANTIC_LAND_POINTS_10_DEGREE,
            ZONE_SIZE_TRANS_ATLANTIC
          );
        }
      }
    }, 300_000); // every 5 minutes

    const currentFlightZoneInterval = setInterval(() => {
      if (zoneArea == "Current Flights") {
        zoneLayer.clearLayers();
        routePointMatrix(allRoutePoints, 50000);
      }
    }, 93_000); //the filghts need to update first, then the zones should be built

    return () => {
      clearInterval(interval);
      clearInterval(currentFlightZoneInterval);
    };
  }, [mapType, zoneArea, riskSettings]);

  // max map implementation
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapType !== "max") return;
    // remove weather layers
    const weatherLayers = Object.values(weatherLayersRef.current);
    if (weatherLayers.length)
      weatherLayers.forEach((layer) => map.removeLayer(layer));
    weatherLayersRef.current = {};
    setActiveWeatherLayers((prev) => (prev.length ? [] : prev));

    if (zoneLayersRef.current) {
      map.removeLayer(zoneLayersRef.current);
      zoneLayersRef.current = null;
    }

    const MaxMapReloadTime = 86400_000; //time for the map to reload data. Set to 24hours later
    let listofGridReadings = {}; //{point, risk color}
    const size = 1;
    //implement a zone point matrix that reads the daily weather and adds it to maxImageLayer:
    const maxLayer = L.layerGroup().addTo(map);
    maxImageLayerRef.current = maxLayer;
    /**
     * builds risks zones for demo(maximized calls map) based on the daily weather readings on the US
     * @param {*} listofPoints a precomputed list of points around the US that will read the weather and assign its zone a risk color
     * @param {*} size the difference in degrees on lattitdue and longitude of how far apart the points are, Determines how big the zones are
     */
    const zonePointMatrix = (listofPoints, size) => {
      maxLayer.clearLayers();
      const radius = size / 2.0;
      //iterate throught the listofPoints
      listofPoints.forEach((point) => {
        //using open Weather's One call instead of the other call. Gives daily reads instead of current
        const weatherCall = `https://api.openweathermap.org/data/3.0/onecall?lat=${point[0]}&lon=${point[1]}&exclude=minutely,hourly,alerts&appid=${OPENWEATHER_API_KEY}`;
        fetch(weatherCall)
          .then((res) => res.json())
          .then((data) => {
            //Ensure handling if values are null.
            //Takes the average of all 4 temperature calculated byt the weather call
            const temperatureK =
              (data.daily?.[0]?.temp?.morn +
                data.daily?.[0]?.temp?.day +
                data.daily?.[0]?.temp?.eve +
                data.daily?.[0]?.temp?.night) /
              4;

            const windSpeed = data.daily?.[0].wind_speed;
            const windGust = data.daily?.[0].wind_gust;
            const precipitationType = data.daily?.[0]?.weather?.[0]?.main; //no daily precipitation. Instead use condition

            const riskCount = setRiskCounter(
              temperatureK, //converted to Celsius in the function
              windSpeed,
              windGust,
              precipitationType
            );
            const riskColor = setRiskColor(riskCount);
            const riskBand =
              riskCount > 11
                ? "High"
                : riskCount >= 8
                ? "High/Medium"
                : riskCount >= 4
                ? "Medium"
                : "Low/No";
            //store the readings in the dictionary associated with the point so that it can be accessed through the cache.
            //each element is {[lat, lon], risk color}
            listofGridReadings[`${point[0]},${point[1]}`] = [
              riskColor,
              riskBand,
              riskCount,
              (data.daily?.[0]?.temp?.morn - 273.15).toFixed(2),
              (data.daily?.[0]?.temp?.day - 273.15).toFixed(2),
              (data.daily?.[0]?.temp?.eve - 273.15).toFixed(2),
              (data.daily?.[0]?.temp?.night - 273.15).toFixed(2),
              windSpeed,
              windGust,
              precipitationType,
            ];
            L.polygon(
              [
                [point[0] - radius, point[1] + radius],
                [point[0] + radius, point[1] + radius],
                [point[0] + radius, point[1] - radius],
                [point[0] - radius, point[1] - radius],
              ],
              {
                fillColor: riskColor,
                fillOpacity: 0.25,
                //stroke: false,
              }
            )
              .bindPopup(
                `   
                          <span style="display:inline-block;background:${riskColor};width:10px;height:10px;border-radius:50%;
                                      border:1px solid #000;margin-left:6px;"
                          ></span>
                          <strong>Risk :</strong> ${riskBand} (score: ${riskCount})<br>
                          Morning Temperature: ${(
                            data.daily?.[0]?.temp?.morn - 273.15
                          ).toFixed(2)} °C
                           <span style="
                                display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                                background-color:${setTempRiskColor(
                                  data.daily?.[0]?.temp?.morn - 273.15
                                )};margin:0 5px;vertical-align:middle;
                                ">
                            </span>  
                          <br>
                          Day Temperature: ${(
                            data.daily?.[0]?.temp?.day - 273.15
                          ).toFixed(2)} °C
                            <span style="
                                display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                                background-color:${setTempRiskColor(
                                  data.daily?.[0]?.temp?.day - 273.15
                                )};margin:0 5px;vertical-align:middle;
                                ">
                            </span>  
                          <br>
                          Evening Temperature: ${(
                            data.daily?.[0]?.temp?.eve - 273.15
                          ).toFixed(2)} °C
                            <span style="
                              display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                              background-color:${setTempRiskColor(
                                data.daily?.[0]?.temp?.eve - 273.15
                              )};margin:0 5px;vertical-align:middle;
                              ">
                            </span>  
                          <br>
                          Night Temperature: ${(
                            data.daily?.[0]?.temp?.night - 273.15
                          ).toFixed(2)} °C
                            <span style="
                              display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                              background-color:${setTempRiskColor(
                                data.daily?.[0]?.temp?.night - 273.15
                              )};margin:0 5px;vertical-align:middle;
                              ">
                            </span>      
                          <br>
                          Wind Speed: ${windSpeed}
                            <span style="
                            display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                            background-color:${setWindSpeedRiskColor(
                              windSpeed
                            )};margin:0 5px;vertical-align:middle;
                            ">
                            </span>        
                          <br>
                          Wind Gust: ${windGust}
                            <span style="
                              display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                              background-color:${setWindGustRiskColor(
                                windGust
                              )};margin:0 5px;vertical-align:middle;
                              ">
                            </span>  
                          <br>
                          Precipitation: ${precipitationType}<br>`
              )
              .addTo(maxLayer);
          });
      });
      setTimeout(() => {
        if (Object.keys(listofGridReadings).length > 0) {
          localStorage.setItem(
            "latest layer",
            JSON.stringify(listofGridReadings)
          );
          console.log("Max map layer saved to cache");
        }
      }, 5000);
    };

    //helper function to create the grid from Cache
    const CacheGridMaker = (listofGridReadings, size) => {
      //check if the grid exists
      if (listofGridReadings) {
        //grid is reread as a json after it was stringified in local storage
        let grid = JSON.parse(listofGridReadings);
        Object.entries(grid).forEach(
          ([
            point,
            [
              color,
              riskBand,
              riskCount,
              mornTemp,
              dayTemp,
              eveTemp,
              nightTemp,
              windSpeed,
              windGusts,
              precipType,
            ],
          ]) => {
            const [lat, lon] = point.split(",").map(Number);

            const radius = size / 2.0;
            L.polygon(
              [
                [lat - radius, lon + radius],
                [lat + radius, lon + radius],
                [lat + radius, lon - radius],
                [lat - radius, lon - radius],
              ],
              {
                fillColor: color,
                fillOpacity: 0.25,
                //stroke: false,
              }
            )
              .bindPopup(
                `   
                        <span style="display:inline-block;background:${color};width:10px;height:10px;border-radius:50%;
                                    border:1px solid #000;margin-left:6px;"
                        ></span>
                        <strong>Risk :</strong> ${riskBand} (score: ${riskCount})<br>
                        Morning Temperature: ${mornTemp} °C
                          <span style="
                                display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                                background-color:${setTempRiskColor(
                                  mornTemp
                                )};margin:0 5px;vertical-align:middle;
                                ">
                          </span>  
                        <br>
                        Day Temperature: ${dayTemp} °C
                          <span style="
                                display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                                background-color:${setTempRiskColor(
                                  dayTemp
                                )};margin:0 5px;vertical-align:middle;
                                ">
                          </span>  
                        <br>
                        Evening Temperature: ${eveTemp} °C
                          <span style="
                                display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                                background-color:${setTempRiskColor(
                                  eveTemp
                                )};margin:0 5px;vertical-align:middle;
                                ">
                          </span>  
                        <br>
                        Night Temperature: ${nightTemp} °C
                          <span style="
                                display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                                background-color:${setTempRiskColor(
                                  nightTemp
                                )};margin:0 5px;vertical-align:middle;
                                ">
                          </span>  
                        <br>
                        Wind Speed: ${windSpeed}
                          <span style="
                                display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                                background-color:${setWindSpeedRiskColor(
                                  windSpeed
                                )};margin:0 5px;vertical-align:middle;
                                ">
                          </span>  
                        <br>
                        Wind Gust: ${windGusts}
                          <span style="
                                display:inline-block;width:8px;height:8px;border-radius:50%;border:1px solid black;
                                background-color:${setWindGustRiskColor(
                                  windGusts
                                )};margin:0 5px;vertical-align:middle;
                                ">
                          </span>  
                        <br>
                        Precipitation: ${precipType}<br>`
              )
              .addTo(maxLayer);
          }
        );
        console.log("Grid created from cache");
      } else {
        console.log("list of points read from function call not found");
      }
    };

    //Put a layer in storage
    const lastUpdate = Number(localStorage.getItem("maxMapLastUpdate"));
    const now = Date.now();
    // const maxLayerInStorage= localStorage.setItem("layer", JSON.stringify(maxLayer));
    //if 24 hours past, or first time openeing, load the graph
    if (!lastUpdate || now - lastUpdate > MaxMapReloadTime) {
      listofGridReadings = {}; //reset the dictionary for a new layer
      zonePointMatrix(Zones.US_MAINLAND_MAX_POINTS_1_DEGREE, size);
      maxImageLayerRef.current = null;
      console.log("Grid created from function call");
      localStorage.setItem("maxMapLastUpdate", now);
    } else {
      const cachedMaxMap = localStorage.getItem("latest layer");
      CacheGridMaker(cachedMaxMap, size);
    }

    return () => {
      map.removeLayer(maxLayer);
      if (maxImageLayerRef.current) {
        map.removeLayer(maxImageLayerRef.current);
        maxImageLayerRef.current = null;
        //console.log("Grid from functiopn call removed");
      }
    };
  }, [mapType]);

  const filteredPlanes = riskyPlanes.filter((p) =>
    flightFilter === "all"
      ? true
      : flightFilter === "air"
      ? p.status === "Airborne"
      : p.status === "On Ground"
  );

  const sortedPlanes = [...filteredPlanes].sort(comparePlane);
  const sortedAirports = [...riskyAirports].sort(compareAirport);

  const search = riskSearch.toLowerCase();

  const displayedPlanes = !search
    ? sortedPlanes
    : sortedPlanes.filter((p) => {
        const cs = (p.callsign || "").toString().toLowerCase();
        const region = (p.region || "").toString().toLowerCase();
        const dest = (p.destination || "").toString().toLowerCase();
        return (
          cs.includes(search) ||
          region.includes(search) ||
          dest.includes(search)
        );
      });

  const displayedAirports = !search
    ? sortedAirports
    : sortedAirports.filter((ap) => {
        const code = (ap.code || "").toString().toLowerCase();
        const name = (ap.name || "").toString().toLowerCase();
        return code.includes(search) || name.includes(search);
      });

  // Apply risk settings when they change
  useEffect(() => {
    if (!riskSettings) return;

    // Update global variables from settings
    TEMP_SAFE_MIN = riskSettings.temperature.safeMin;
    TEMP_SAFE_MAX = riskSettings.temperature.safeMax;
    TEMP_MEDIUM_MAX = riskSettings.temperature.mediumMax;
    TEMP_HIGH_COLD = riskSettings.temperature.high_cold;
    TEMP_HIGH_HOT = riskSettings.temperature.high_hot;

    WIND_LOW = riskSettings.wind.low;
    WIND_MEDIUM = riskSettings.wind.medium;
    WIND_HIGH = riskSettings.wind.mediumHigh;

    GUST_LOW = riskSettings.gust.low;
    GUST_MEDIUM = riskSettings.gust.medium;
    GUST_HIGH = riskSettings.gust.mediumHigh;

    RISK_WEIGHT_LOW = riskSettings.weights.low;
    RISK_WEIGHT_MEDIUM = riskSettings.weights.medium;
    RISK_WEIGHT_MEDIUM_HIGH = riskSettings.weights.mediumHigh;
    RISK_WEIGHT_HIGH = riskSettings.weights.high;

    // IN CASE NETJETS WANT TO EDIT THRESHOLD VALUES IN THE FUTURE
    //RISK_THRESHOLD_MEDIUM = riskSettings.thresholds.medium;
    //RISK_THRESHOLD_MEDIUM_HIGH = riskSettings.thresholds.mediumHigh;
    //RISK_THRESHOLD_HIGH = riskSettings.thresholds.high;

    ZONE_SIZE_US = riskSettings.zones.us;
    ZONE_SIZE_EUROPE = riskSettings.zones.europe;
    ZONE_SIZE_ALASKA = riskSettings.zones.alaska;
    ZONE_SIZE_HAWAII = riskSettings.zones.hawaii;
    ZONE_SIZE_SOUTH_AMERICA = riskSettings.zones.southAmerica;
    ZONE_SIZE_NORTH_AFRICA = riskSettings.zones.northAfrica;
    ZONE_SIZE_TRANS_ATLANTIC = riskSettings.zones.transAtlantic;

    aheadRiskCache.clear();

    console.log("Risk settings updated:", riskSettings);
  }, [riskSettings]);

  // Update verified airports' risk data periodically
  useEffect(() => {
    const updateVerifiedAirportsRisk = async () => {
      if (mapTransitioningRef.current) return;

      const markers = verifiedAirportMarkersRef.current;
      const map = mapRef.current;

      if (!map || Object.keys(markers).length === 0) return;

      for (const [icaoCode, marker] of Object.entries(markers)) {
        try {
          if (!map.hasLayer(marker)) continue;

          const pos = marker.getLatLng();
          const { color, band, points } = await getRiskAtPoint(
            pos.lat,
            pos.lng
          );

          marker.setIcon(makeairportIcon(color));

          setVerifiedAirports((prev) => {
            const next = new Map(prev);
            const existing = next.get(icaoCode);
            if (existing) {
              next.set(icaoCode, {
                ...existing,
                riskColor: color,
                riskBand: band,
                riskPoints: points,
              });
            }
            return next;
          });

          const airport = verifiedAirports.get(icaoCode);
          if (airport) {
            const popupContent = `
              <div style="font-family:Arial, sans-serif; line-height:1.4;">
                <strong>${airport.code}</strong><br>
                ${airport.name}<br>
                <div style="margin-top:6px;">
                  <strong>Risk:</strong> ${band} (score: ${points})
                  <span style="
                    display:inline-block;width:12px;height:12px;border-radius:50%;
                    background-color:${color};border:1px solid #000;margin-left:6px;
                    vertical-align:middle;
                  "></span>
                </div>
                <div style="margin-top:6px;font-size:12px;color:#666;">
                  <em>Verified destination airport</em>
                </div>
              </div>
            `;
            marker.setPopupContent(popupContent);
          }
        } catch (error) {
          console.warn(`Error updating verified airport ${icaoCode}:`, error);
        }
      }
    };

    if (Object.keys(verifiedAirportMarkersRef.current).length > 0) {
      updateVerifiedAirportsRisk();
    }

    const interval = setInterval(updateVerifiedAirportsRisk, 90_000);

    return () => clearInterval(interval);
  }, []);

  // HTML for the entire map and all buttons and overlays
  return (
    <div className="map-container">
      <div id="map" ref={mapDivRef} />

      {/* Map type buttons */}
      <div className="map-type-buttons">
        <button
          className={`map-type-button ${mapType === "zone" ? "active" : ""}`}
          onClick={() => setMapType("zone")}
        >
          Zone
        </button>
        <button
          className={`map-type-button ${mapType === "max" ? "active" : ""}`}
          onClick={() => setMapType("max")}
        >
          Demo (Maximized Calls)
        </button>
      </div>

      {/* Risk alert */}
      {hasRisky && (
        <div
          className="risk-alert"
          title="Click to view risky flights"
          onClick={() => setShowRiskPanel(true)}
        >
          ⚠️ Weather risk detected
        </div>
      )}

      {/* Zone map with weather controls added */}
      {mapType === "zone" && (
        <div className="zone-controls">
          <label>
            <div className="filter-label">Select the area to build a zone</div>
            <select
              value={zoneArea}
              onChange={(selected) => setZoneArea(selected.target.value)}
            >
              <option value="None">None</option>
              <option value="US">United States</option>
              <option value="Europe">Europe</option>
              <option value="North Africa">North Africa</option>
              <option value="Trans-Atlantic">Trans Atlantic Ocean</option>
              <option value="South America"> South America</option>
              <option value="Current Flights">Current Flights</option>
            </select>
          </label>

          {/* Weather layer toggles */}
          <div className="weather-controls-inline">
            <div
              className="filter-label"
              style={{ marginTop: "16px", marginBottom: "8px" }}
            >
              Weather Overlays
            </div>
            <div className="weather-control-item">
              <label>
                <input
                  type="checkbox"
                  checked={activeWeatherLayers.includes("precipitation")}
                  onChange={() => toggleWeatherLayer("precipitation")}
                />
                Precipitation
              </label>
            </div>
            <div className="weather-control-item">
              <label>
                <input
                  type="checkbox"
                  checked={activeWeatherLayers.includes("clouds")}
                  onChange={() => toggleWeatherLayer("clouds")}
                />
                Clouds
              </label>
            </div>
            <div className="weather-control-item">
              <label>
                <input
                  type="checkbox"
                  checked={activeWeatherLayers.includes("wind")}
                  onChange={() => toggleWeatherLayer("wind")}
                />
                Wind
              </label>
            </div>
            <div className="weather-control-item">
              <label>
                <input
                  type="checkbox"
                  checked={activeWeatherLayers.includes("temp")}
                  onChange={() => toggleWeatherLayer("temp")}
                />
                Temperature
              </label>
            </div>
            <div className="weather-control-item">
              <label>
                <input
                  type="checkbox"
                  checked={activeWeatherLayers.includes("pressure")}
                  onChange={() => toggleWeatherLayer("pressure")}
                />
                Pressure
              </label>
            </div>
          </div>
        </div>
      )}

      {showRiskPanel && (
        <div className="risk-panel">
          <div className="risk-panel-header">
            <strong>Risk Alerts</strong>
            <button
              className="risk-close"
              onClick={() => setShowRiskPanel(false)}
            >
              ✕
            </button>
          </div>

          <div className="risk-search-wrapper">
            <input
              type="text"
              className="risk-search-input"
              placeholder="Search"
              value={riskSearch}
              onChange={(e) => setRiskSearch(e.target.value)}
            />
          </div>

          {/* Tabs */}
          <div className="risk-tabs">
            <button
              className={panelTab === "all" ? "tab active" : "tab"}
              onClick={() => setPanelTab("all")}
            >
              All
            </button>
            <button
              className={panelTab === "planes" ? "tab active" : "tab"}
              onClick={() => setPanelTab("planes")}
            >
              Aircrafts
            </button>
            <button
              className={panelTab === "airports" ? "tab active" : "tab"}
              onClick={() => setPanelTab("airports")}
            >
              Airports
            </button>
          </div>

          {panelTab === "planes" && (
            <div className="risk-subtabs">
              <button
                className={flightFilter === "all" ? "chip active" : "chip"}
                onClick={() => setFlightFilter("all")}
              >
                All
              </button>
              <button
                className={flightFilter === "air" ? "chip active" : "chip"}
                onClick={() => setFlightFilter("air")}
              >
                Airborne
              </button>
              <button
                className={flightFilter === "ground" ? "chip active" : "chip"}
                onClick={() => setFlightFilter("ground")}
              >
                On Ground
              </button>
            </div>
          )}

          <div className="risk-list">
            {/* Flights */}
            {(panelTab === "all" || panelTab === "planes") &&
              (displayedPlanes.length ? (
                displayedPlanes.map((p) => (
                  <div key={p.icao24} className="risk-card">
                    <div
                      className="risk-chip"
                      style={{ backgroundColor: p.riskColor }}
                    />
                    <div className="risk-info">
                      <div className="risk-line-1">
                        <strong>{p.callsign}</strong> • {p.riskBand} (score{" "}
                        {p.riskPoints})
                      </div>
                      <div className="risk-line-2">
                        Dest: {p.destination} • {p.status} • Alt:{" "}
                        {p.altitude_ft ? `${p.altitude_ft} ft` : "—"} • Speed:{" "}
                        {p.speed_kts ? `${p.speed_kts} kts` : "—"}
                      </div>
                      <div className="risk-line-3">
                        {p.riskEtaTs ? (
                          <>
                            Weather risk estimated at{" "}
                            {new Date(p.riskEtaTs).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: false,
                            })}
                            {p.riskEtaKm ? (
                              <> (≈{p.riskEtaKm} km ahead)</>
                            ) : null}
                          </>
                        ) : (
                          <>
                            Weather risk estimated at{" "}
                            {new Date(p.riskTs).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: false,
                            })}{" "}
                            (current)
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      className="zoom-btn"
                      onClick={() => {
                        setShowRiskPanel(false);
                        zoomToPlane(p.icao24);
                      }}
                    >
                      Zoom
                    </button>
                  </div>
                ))
              ) : (
                <div className="risk-empty">No risky flights.</div>
              ))}

            {/* Airports */}
            {(panelTab === "all" || panelTab === "airports") &&
              (displayedAirports.length ? (
                displayedAirports.map((a) => (
                  <div key={a.code} className="risk-card">
                    <div
                      className="risk-chip"
                      style={{ backgroundColor: a.riskColor }}
                    />
                    <div className="risk-info">
                      <div className="risk-line-1">
                        <strong>{a.code}</strong> • {a.riskBand} (score{" "}
                        {a.riskPoints})
                      </div>
                      <div className="risk-line-2">{a.name}</div>
                      <div className="risk-line-3">
                        Airport risk — updated from live weather
                      </div>
                    </div>
                    <button
                      className="zoom-btn"
                      onClick={() => zoomToAirport(a.code)}
                    >
                      Zoom
                    </button>
                  </div>
                ))
              ) : (
                <div className="risk-empty">No risky airports.</div>
              ))}
          </div>
        </div>
      )}

      {/* Weather legend */}
      {activeWeatherLegend && (
        <div className="weather-legend">
          <strong style={{ fontSize: "14px" }}>
            {activeWeatherLegend.charAt(0).toUpperCase() +
              activeWeatherLegend.slice(1)}{" "}
            Legend
          </strong>

          {activeWeatherLegend === "precipitation" && (
            <>
              <div className="legend-row">
                <span className="box precip-strong"></span> Heavy
              </div>
              <div className="legend-row">
                <span className="box precip-medium"></span> Moderate
              </div>
              <div className="legend-row">
                <span className="box precip-light"></span> Light
              </div>
            </>
          )}

          {activeWeatherLegend === "clouds" && (
            <>
              <div className="legend-row">
                <span className="box cloud-thick"></span> Thick Clouds
              </div>
              <div className="legend-row">
                <span className="box cloud-light"></span> Light Clouds
              </div>
            </>
          )}

          {activeWeatherLegend === "wind" && (
            <>
              <div className="legend-row">
                <span className="box wind-strong"></span> Strong
              </div>
              <div className="legend-row">
                <span className="box wind-moderate"></span> Moderate
              </div>
              <div className="legend-row">
                <span className="box wind-light"></span> Light
              </div>
            </>
          )}

          {activeWeatherLegend === "temp" && (
            <>
              <div className="legend-row">
                <span className="box temp-hot"></span> Hot
              </div>
              <div className="legend-row">
                <span className="box temp-warm"></span> Warm
              </div>
              <div className="legend-row">
                <span className="box temp-cold"></span> Cold
              </div>
            </>
          )}

          {activeWeatherLegend === "pressure" && (
            <>
              <div className="legend-row">
                <span className="box pressure-high"></span> High
              </div>
              <div className="legend-row">
                <span className="box pressure-low"></span> Low
              </div>
            </>
          )}
        </div>
      )}

      {/* Atlas drawer (static legend for now) */}
      <div className={`atlas ${isOpen ? "open" : ""}`}>
        <div className="atlas-content">
          <h3 className="atlas-title">Atlas</h3>
          <div className="risk-levels">
            <div className="risk-item">
              <div className="risk-color high"></div>
              <span className="risk-label">High Risk</span>
            </div>
            <div className="risk-item">
              <div className="risk-color high-medium"></div>
              <span className="risk-label">High/Medium Risk</span>
            </div>
            <div className="risk-item">
              <div className="risk-color medium"></div>
              <span className="risk-label">Medium Risk</span>
            </div>
            <div className="risk-item">
              <div className="risk-color low"></div>
              <span className="risk-label">Low/No Risk</span>
            </div>
          </div>
        </div>
        <div className="toggle-handle" onClick={() => setIsOpen(!isOpen)}>
          <span className="arrow">{isOpen ? "‹" : "›"}</span>
        </div>
      </div>
    </div>
  );
}
