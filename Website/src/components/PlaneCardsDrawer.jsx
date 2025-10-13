import { useState, useEffect } from "react";
import "./plane-cards-drawer.css";

// Helper functions (same as in Map.jsx)
const msToKnots = (ms) => Math.round(ms * 1.94384);
const metersToFeet = (m) => Math.round(m * 3.28084);

const getNetJetsRegion = (cs) => {
  if (!cs) return "NetJets (Unknown Region)";
  if (cs.startsWith("EJA")) return "NetJets US";
  if (cs.startsWith("NJE")) return "NetJets Europe";
  if (cs.startsWith("NJU")) return "NetJets UK";
  if (cs.startsWith("NEJ")) return "NetJets China";
  return "NetJets (Unknown Region)";
};

const OPENWEATHER_API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;

const DEMO_AIRPORTS = [
  { code: "KCMH", name: "Columbus (NetJets HQ)", lat: 39.998, lon: -82.891 },
  { code: "KTEB", name: "Teterboro (NYC Biz Aviation)", lat: 40.85, lon: -74.06 },
  { code: "KAPA", name: "Centennial (Denver)", lat: 39.57, lon: -104.849 },
  { code: "KDAL", name: "Dallas Love Field", lat: 32.847, lon: -96.851 },
  { code: "KLAS", name: "Las Vegas", lat: 36.084, lon: -115.153 },
  { code: "EGGW", name: "London Luton", lat: 51.874, lon: -0.368 },
  { code: "KHPN", name: "Westchester County Airport", lat: 41.0683, lon: -73.7087 },
  { code: "KPBI", name: "Palm Beach Airport", lat: 26.6857, lon: -80.0928 },
  { code: "KBOS", name: "Boston Logon Airport", lat: 42.3656, lon: -71.0096 },
  { code: "KJAC", name: "Jackson Hole Airport", lat: 43.6088, lon: -110.7376 },
  { code: "KMDW", name: "Chicago Midway Airport", lat: 41.7868, lon: -87.7522 },
  { code: "KSDL", name: "Scottsdale Airport", lat: 33.6204, lon: -111.9153 },
  { code: "KEGE", name: "Eagle County Airport", lat: 39.6423, lon: -106.9170 },
  { code: "LFPG", name: "Paris Charles de Gaulle Airport", lat: 49.0079, lon: 2.5508 },
  { code: "LPPT", name: "Lisbon Humberto Delgado Airport", lat: 38.7742, lon: -9.1342 },
  { code: "LIMC", name: "Milan Malpensa Airport", lat: 45.6301, lon: 8.7231 }
];

const setRiskCounter = (temperature, windSpeed, windGusts, precipitationType) => {
  const tempCelsius = temperature - 273.15;
  let count = 0;
  if (tempCelsius >= 5 && tempCelsius <= 36) count++;
  else if (tempCelsius > 36 && tempCelsius <= 41) count += 3;
  else if ((tempCelsius >= 41 && tempCelsius <= 48) || (tempCelsius >= -20 && tempCelsius <= 5)) count += 5;
  else if (tempCelsius < -20 || tempCelsius > 48) count += 8;

  if (windSpeed < 8) count++;
  else if (windSpeed < 13) count += 3;
  else if (windSpeed < 18) count += 5;
  else count += 8;

  if (windGusts < 5) count++;
  else if (windGusts <= 8) count += 3;
  else if (windGusts <= 13) count += 5;
  else count += 8;

  if (["Rain", "drizzle"].includes(precipitationType)) count++;
  else if (precipitationType === "Heavy rain") count += 3;
  else if (["Sleet", "Snow", "Freezing Rain", "Thunderstorm", "Tornado", "Squall"].includes(precipitationType)) count += 5;
  else if (precipitationType === "Hail") count += 8;

  return count;
};

const setRiskColor = (riskCount) => {
  if (riskCount > 11) return "#ff0000";
  if (riskCount >= 8 && riskCount <= 11) return "#ff8c00";
  if (riskCount >= 4 && riskCount <= 7) return "#ffff00";
  return "#00ff00";
};

const getRiskZone = (riskCount) => {
  if (riskCount > 11) return "red";
  if (riskCount >= 8 && riskCount <= 11) return "orange";
  if (riskCount >= 4 && riskCount <= 7) return "yellow";
  return "green";
};

function regionForPoint(lat, lon) {
  if (lat >= 35 && lat <= 57 && lon >= -11 && lon <= 50) {
    return { minLat: 35, minLon: -11, size: 10 };
  }
  if (lat >= 26 && lat <= 49 && lon >= -124 && lon <= -67) {
    return { minLat: 26, minLon: -124, size: 5 };
  }
  if (lat >= 51 && lat <= 71 && lon >= -188 && lon <= -129) {
    return { minLat: 51, minLon: -188, size: 5 };
  }
  if (lat >= 17 && lat <= 29 && lon >= -179 && lon <= -153) {
    return { minLat: 17, minLon: -179, size: 5 };
  }
  return { minLat: 0, minLon: 0, size: 5 };
}

function snapToZoneGridCenter(lat, lon, { minLat, minLon, size }) {
  const latIdx = Math.round((lat - minLat) / size);
  const lonIdx = Math.round((lon - minLon) / size);
  return { lat: minLat + latIdx * size, lon: minLon + lonIdx * size };
}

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

function bearingBetween(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δλ = toRad(lon2 - lon1);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const θ = Math.atan2(y, x);
  return (toDeg(θ) + 360) % 360;
}

function projectPoint(latDeg, lonDeg, bearingDeg, distanceKm) {
  const R = 6371;
  const brng = (bearingDeg * Math.PI) / 180;
  const lat1 = (latDeg * Math.PI) / 180;
  const lon1 = (lonDeg * Math.PI) / 180;
  const dR = distanceKm / R;

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(dR) + Math.cos(lat1) * Math.sin(dR) * Math.cos(brng)
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(brng) * Math.sin(dR) * Math.cos(lat1),
      Math.cos(dR) - Math.sin(lat1) * Math.sin(lat2)
    );

  return { lat: (lat2 * 180) / Math.PI, lon: ((lon2 * 180) / Math.PI + 540) % 360 - 180 };
}

const setDestination = (heading, latitude, longitude, groundedStatus) => {
  let setdest = [[39.998, -82.891], "columbus"];
  let dist = 1e9;
  if (groundedStatus === true) {
    return [[latitude, longitude], "Grounded Area"];
  }
  DEMO_AIRPORTS.forEach((airport) => {
    const d = (latitude - airport.lat) ** 2 + (longitude - airport.lon) ** 2;
    if (d < dist) {
      dist = d;
      setdest = [[airport.lat, airport.lon], airport.name];
    }
  });
  return setdest;
};

const aheadRiskCache = new Map();
const CACHE_TTL_MS = 120000;

async function getRiskAtPoint(lat, lon) {
  const cfg = regionForPoint(lat, lon);
  const { lat: gLat, lon: gLon } = snapToZoneGridCenter(lat, lon, cfg);
  const key = `${gLat.toFixed(2)},${gLon.toFixed(2)},${cfg.size}`;
  const hit = aheadRiskCache.get(key);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) return hit;

  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${gLat}&lon=${gLon}&appid=${OPENWEATHER_API_KEY}`;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`owm ${r.status}`);
    const j = await r.json();

    const tempK = j?.main?.temp;
    const wind = j?.wind?.speed;
    const gust = j?.wind?.gust;
    const precip = j?.weather?.[0]?.main;

    const points = setRiskCounter(tempK, wind, gust, precip);
    const color = setRiskColor(points);
    const band = points > 11 ? "High" : points >= 8 ? "High/Medium" : points >= 4 ? "Medium" : "Low/No";

    const val = { color, band, points, ts: Date.now(), gLat, gLon };
    aheadRiskCache.set(key, val);
    return val;
  } catch {
    const val = { color: "#00ff00", band: "Low/No", points: 0, ts: Date.now() };
    aheadRiskCache.set(key, val);
    return val;
  }
}

export default function PlaneCardsDrawer({ isOpen, onClose, targetIcao24, riskZone, onPlaneCardClick }) {
  const [planes, setPlanes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [icaoError, setIcaoError] = useState(false);

  const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
  const PROXY_URL = `${API}/api/flights`;

  useEffect(() => {
    if (isOpen) {
      fetchPlaneData();
    }
  }, [isOpen, targetIcao24, riskZone]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchPlaneData = async () => {
    setLoading(true);
    setError(null);
    setIcaoError(false);
    
    try {
      const response = await fetch(PROXY_URL);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      
      const data = await response.json();
      const states = data.states || [];
      
      let netJetsPlanes = states
        .filter(state => {
          const callsign = state[1];
          if (!callsign) return false;
          const cs = callsign.trim().toUpperCase();
          return ["EJA", "NJE", "NJU", "NEJ"].some(prefix => cs.startsWith(prefix));
        })
        .map(state => {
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
          ] = state;

          return {
            icao24,
            callsign: callsign?.trim() || "Unknown",
            origin_country: origin_country || "Unknown",
            region: getNetJetsRegion(callsign?.trim()),
            status: on_ground ? "On Ground" : "Airborne",
            altitude_ft: baro_altitude ? metersToFeet(baro_altitude) : null,
            speed_kts: velocity ? msToKnots(velocity) : null,
            heading: true_track ? Math.round(true_track) : 0,
            latitude,
            longitude,
            last_contact,
          };
        })
        .filter(plane => plane.latitude && plane.longitude);

      if (targetIcao24 && targetIcao24.trim() !== "") {
        const targetIcao = targetIcao24.trim().toLowerCase();
        const filteredPlanes = netJetsPlanes.filter(plane => 
          plane.icao24 && plane.icao24.toLowerCase() === targetIcao
        );
        
        if (filteredPlanes.length === 0) {
          setIcaoError(true);
          setPlanes([]);
        } else {
          setPlanes(filteredPlanes);
        }
      } else if (riskZone && riskZone !== "all") {
        const planesWithRisk = await Promise.all(
          netJetsPlanes.map(async (plane) => {
            try {
              const heading = plane.heading || 0;
              const destination = setDestination(heading, plane.latitude, plane.longitude, plane.status === "On Ground");
              const [destLat, destLon] = destination[0];

              const routeBearing = bearingBetween(plane.latitude, plane.longitude, destLat, destLon);
              const routeDistanceKm = distanceKmBetween(plane.latitude, plane.longitude, destLat, destLon);
              const midPt = projectPoint(plane.latitude, plane.longitude, routeBearing, routeDistanceKm / 2);

              const [hereRisk, midRisk, destRisk] = await Promise.all([
                getRiskAtPoint(plane.latitude, plane.longitude),
                getRiskAtPoint(midPt.lat, midPt.lon),
                getRiskAtPoint(destLat, destLon),
              ]);

              const worst = [hereRisk, midRisk, destRisk].reduce((a, b) =>
                b.points >= a.points ? b : a
              );

              const planeRiskZone = getRiskZone(worst.points);
              
              return { ...plane, riskZone: planeRiskZone };
            } catch {
              return { ...plane, riskZone: "green" };
            }
          })
        );
        
        const filteredByRisk = planesWithRisk.filter(plane => plane.riskZone === riskZone);
        setPlanes(filteredByRisk);
      } else {
        setPlanes(netJetsPlanes);
      }
    } catch (err) {
      setError(err.message);
      console.error("Error fetching plane data:", err);
    } finally {
      setLoading(false);
    }
  };

  const PlaneCard = ({ plane }) => (
    <div 
      className="plane-card" 
      onClick={() => onPlaneCardClick?.(plane.icao24)}
      style={{ cursor: 'pointer' }}
      title="Click to zoom to this plane on the map"
    >
      <div className="plane-card-header">
        <div className="plane-icao">{plane.icao24}</div>
        <div className="plane-status">
          <span className={`status-indicator ${plane.status.toLowerCase().replace(' ', '-')}`}></span>
          {plane.status}
        </div>
      </div>
      
      <div className="plane-card-body">
        <div className="plane-callsign">{plane.callsign}</div>
        <div className="plane-region">{plane.region}</div>
        
        <div className="plane-details">
          <div className="detail-row">
            <span className="detail-label">Country:</span>
            <span className="detail-value">{plane.origin_country}</span>
          </div>
          
          {plane.altitude_ft && (
            <div className="detail-row">
              <span className="detail-label">Altitude:</span>
              <span className="detail-value">{plane.altitude_ft.toLocaleString()} ft</span>
            </div>
          )}
          
          {plane.speed_kts && (
            <div className="detail-row">
              <span className="detail-label">Speed:</span>
              <span className="detail-value">{plane.speed_kts} kts</span>
            </div>
          )}
          
          <div className="detail-row">
            <span className="detail-label">Heading:</span>
            <span className="detail-value">{plane.heading}°</span>
          </div>
          
          {plane.latitude && plane.longitude && (
            <div className="detail-row">
              <span className="detail-label">Position:</span>
              <span className="detail-value">
                {plane.latitude.toFixed(4)}, {plane.longitude.toFixed(4)}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className={`plane-cards-drawer ${isOpen ? "open" : ""}`} role="dialog" aria-modal="true">
        <div className="plane-cards-header">
          <span>
            {targetIcao24 && targetIcao24.trim() !== "" 
              ? "Real-Time Plane Data" 
              : riskZone && riskZone !== "all"
              ? `Real-Time Plane Data (${riskZone === "orange" ? "Orange" : riskZone.charAt(0).toUpperCase() + riskZone.slice(1)} Zone)`
              : "Today's NetJets Flights"}
          </span>
          <button className="plane-cards-close" onClick={onClose}>✕</button>
        </div>

        <div className="plane-cards-body">
          {loading && (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              <p>Loading flight data...</p>
            </div>
          )}

          {error && (
            <div className="error-state">
              <p>Error loading flights: {error}</p>
              <button onClick={fetchPlaneData} className="retry-button">
                Retry
              </button>
            </div>
          )}

          {!loading && !error && icaoError && (
            <div className="icao-error-state">
              <div className="error-icon">⚠️</div>
              <p className="error-text">Incorrect ICAO 24</p>
              <p className="error-subtext">
                The ICAO 24 "{targetIcao24}" was not found among current NetJets flights.
              </p>
            </div>
          )}

          {!loading && !error && !icaoError && planes.length === 0 && (
            <div className="empty-state">
              <p>No NetJets flights found for today.</p>
            </div>
          )}

          {!loading && !error && !icaoError && planes.length > 0 && (
            <>
              <div className="planes-count">
                {targetIcao24 && targetIcao24.trim() !== "" ? (
                  <>Flight found for ICAO 24: {targetIcao24}</>
                ) : (
                  <>{planes.length} NetJets flight{planes.length !== 1 ? 's' : ''} found</>
                )}
              </div>
              <div className="plane-cards-list">
                {planes.map((plane) => (
                  <PlaneCard key={plane.icao24} plane={plane} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Removed backdrop to allow map interaction */}
    </>
  );
}
