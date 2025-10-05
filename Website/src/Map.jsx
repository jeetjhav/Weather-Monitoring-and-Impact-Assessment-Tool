// Website/src/Map.jsx
import "./Map.css";
import { useEffect, useRef, useState } from "react";
import L, { latLng } from "leaflet";
import "leaflet/dist/leaflet.css";
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";
L.Marker.prototype.options.icon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

// --- Demo airports (hardcoded) ---
const SHOW_DEMO_AIRPORTS = true;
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
];

// Small orange dot for airports
const airportIcon = L.divIcon({
  className: "airport-dot",
  html: `<div style="
    width:12px;height:12px;border-radius:50%;
    background:#ff8c00;border:2px solid #000;box-shadow:0 0 2px rgba(0,0,0,.4);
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

// helpers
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

function scoreToBand(points) {
  if (points >= 70) return { band: "High Risk", color: "#E53935" }; // red
  if (points >= 50) return { band: "High/Medium Risk", color: "#FB8C00" }; // orange
  if (points >= 35) return { band: "Medium Risk", color: "#FFEB3B" }; // yellow
  return { band: "Low/No Risk", color: "#43A047" }; // green
}

async function fetchRiskForCallsign(cs) {
  const url = `${API}/api/flight-risk?callsign=${encodeURIComponent(
    cs.trim().toUpperCase()
  )}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`risk ${r.status}`);
  const j = await r.json();
  const points = j?.overall?.max_points ?? 0;
  return { points, ...scoreToBand(points) }; // {points, band, color}
}

// simple client cache (1 minute)
function makeRiskGetter() {
  const cache = new Map(); // callsign -> {points, band, color, ts}
  return async (cs) => {
    const key = cs.trim().toUpperCase();
    const hit = cache.get(key);
    if (hit && Date.now() - hit.ts < 60_000) return hit;
    try {
      const info = await fetchRiskForCallsign(key);
      const val = { ...info, ts: Date.now() };
      cache.set(key, val);
      return val;
    } catch {
      const fallback = {
        points: 0,
        band: "Low/No Risk",
        color: "#43A047",
        ts: Date.now(),
      };
      cache.set(key, fallback);
      return fallback;
    }
  };
}
const getRiskInfo = makeRiskGetter();

// (kept for fallback, unused now)
// const setRiskColor = (altitude) => {
//   if (altitude < 1000) return "#ff0000";
//   if (altitude < 2000) return "#ff8c00";
//   if (altitude < 3000) return "#ffff00";
//   return "#00ff00";
//};
const setRiskCounter = (
  temperature,
  windSpeed,
  windGusts,
  precipitationType
) => {
  const tempCelsius = temperature - 273.15;
  let points = 0; // more points --> more risks

  // temperature handling
  if (tempCelsius >= 5 && tempCelsius <= 36) {
    points++;
  } else if (tempCelsius > 36 && tempCelsius <= 41) {
    points += 3; // moderate risk
  } else if (
    (tempCelsius >= 41 && tempCelsius <= 48) ||
    (tempCelsius >= -20 && tempCelsius <= 5)
  ) {
    points += 5; // high risk
  } else if (tempCelsius < -20 || tempCelsius > 48) {
    points += 8; // critical risk
  }

  // wind speed handling
  if (windSpeed < 8) {
    points++;
  } else if (windSpeed < 13 && windSpeed >= 8) {
    points += 3; // moderate risk
  } else if (windSpeed >= 13 && windSpeed < 18) {
    points += 5; // high risk
  } else if (windSpeed >= 18) {
    points += 8; // critical risk
  }

  // wind gusts handling
  if (windGusts < 5) {
    points++;
  } else if (windGusts > 5 && windGusts <= 8) {
    points += 3; // moderate risk
  } else if (windGusts > 8 && windGusts <= 13) {
    points += 5; // high risk
  } else if (windGusts > 13) {
    points += 8; // critical risk
  }

  // precipitation handling
  if (precipitationType === "rain") {
    points++;
  } else if (precipitationType === "Heavy rain") {
    points += 3;
  } else if (["Sleet", "Snow", "Freezing Rain"].includes(precipitationType)) {
    points += 5;
  } else if (precipitationType === "Hail") {
    points += 8;
  }

  return points;
};

// color scale function
const setRiskColor = (riskCount) => {
  if (riskCount > 11) {
    return "#ff0000"; // red
  } else if (riskCount >= 8 && riskCount <= 11) {
    return "#ff8c00"; // orange
  } else if (riskCount >= 4 && riskCount <= 7) {
    return "#ffff00"; // yellow
  } else {
    return "#00ff00"; // green
  }
};

const setDestination = (heading, latitude, longitude) => {
  let setdest = [[39.998, -82.891], "columbus"]; // default
  let dist = 1000000000;
  DEMO_AIRPORTS.forEach((airport) => {
    const d = Math.sqrt(
      (latitude - airport.lat) ** 2 + (longitude - airport.lon) ** 2
    );
    if (d < dist) {
      dist = d;
      setdest = [[airport.lat, airport.lon], airport.name];
    }
  });
  return setdest;
};

// Plane icon (SVG), rotated by heading
const createAircraftIcon = (heading, color = "#43A047") =>
  L.divIcon({
    className: "aircraft-marker",
    html: `
      <div style="transform: rotate(${
        heading || 0
      }deg); width: 25px; height: 25px;">
        <svg width="25" height="25" viewBox="0 0 25 25" fill="${color}" xmlns="http://www.w3.org/2000/svg">
          <path d="M9.02999 21.69L11.36 19.73C11.71 19.43 12.29 19.43 12.64 19.73L14.97 21.69C15.51 21.96 16.17 21.69 16.37 21.11L16.81 19.78C16.92 19.46 16.81 18.99 16.57 18.75L14.3 16.47C14.13 16.31 14 15.99 14 15.76V12.91C14 12.49 14.31 12.29 14.7 12.45L19.61 14.57C20.38 14.9 21.01 14.49 21.01 13.65V12.36C21.01 11.69 20.51 10.92 19.89 10.66L14.3 8.25C14.14 8.18 14 7.97 14 7.79V4.79C14 3.85 13.31 2.74 12.47 2.31c-.3-.15-.65-.15-.95 0-.84.43-1.53 1.55-1.53 2.49V7.8c0 .18-.14.39-.3.46L4.11 10.67C3.49 10.92 2.99 11.69 2.99 12.36v1.29c0 .84.63 1.25 1.4.92l4.91-2.12c.38-.17.7.04.7.47v2.85c0 .23-.13.55-.29.71l-2.27 2.28c-.24.24-.35.71-.24 1.02l.44 1.33c.18.58.84.85 1.35.58Z"/>
        </svg>
      </div>
    `,
    iconSize: [25, 25],
    iconAnchor: [10, 10],
  });

export default function MyMap({ filters = {}, onZoomToPlane }) {
  const { flight = "" } = filters;

  const [isOpen, setIsOpen] = useState(false);
  const [mapType, setMapType] = useState("satellite"); // 'satellite' | 'weather' | 'zone'
  const [activeWeatherLayers, setActiveWeatherLayers] = useState([]);

  const mapDivRef = useRef(null);
  const mapRef = useRef(null);
  const baseRef = useRef(null);
  const weatherLayersRef = useRef({});
  const markersRef = useRef({}); // icao24 -> marker
  const pathsRef = useRef({}); // icao24 -> polyline
  const timerRef = useRef(null);
  const airportsLayerRef = useRef(null);
  const destinationPathRef = useRef({});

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

  // Expose zoomToPlane function to parent component
  useEffect(() => {
    if (onZoomToPlane) {
      onZoomToPlane.current = zoomToPlane;
    }
  }, [onZoomToPlane]);

  // Build a base layer for the selected map type
  const buildBaseLayer = (type) => {
    if (type === "satellite") {
      return L.tileLayer(TILE_URLS.satellite, {
        attribution:
          '&copy; <a href="https://www.maptiler.com/">MapTiler</a> | &copy; OpenStreetMap',
        maxZoom: 18,
      });
    }
    // both "weather" and "zone" use OSM as a base
    return L.tileLayer(TILE_URLS.osm, {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    });
  };

  // Init map once
  useEffect(() => {
    const map = L.map(mapDivRef.current).setView([39.8283, -98.5795], 4); // US-centered
    mapRef.current = map;

    baseRef.current = buildBaseLayer(mapType).addTo(map);

    // Show demo airports under planes
    if (SHOW_DEMO_AIRPORTS) {
      const demoAirportsLayer = L.layerGroup();
      DEMO_AIRPORTS.forEach((a) => {
        L.marker([a.lat, a.lon], { icon: airportIcon, zIndexOffset: -50 })
          .addTo(demoAirportsLayer)
          .bindPopup(`<b>${a.code}</b><br>${a.name}`);
      });
      demoAirportsLayer.addTo(map);
      airportsLayerRef.current = demoAirportsLayer;
    }

    const fakeRiskZone = () => {
      return L.circle([24.245086, -74.936753], {
        color: "red",
        fillColor: "#f03",
        fillOpacity: 0.5,
        radius: 500000,
      });
    };

    // make async so we can await risk per callsign
    const updateAircraft = async (states) => {
      const current = new Set();
      const markers = markersRef.current;
      const paths = pathsRef.current;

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

        const { points, band, color } = await getRiskInfo(cs);

        current.add(icao24);
        const pos = [latitude, longitude];
        const heading = true_track || 0;
        const destination = setDestination(heading, latitude, longitude); // returns [[lat,lon], name]
        const popup = `
          <div class="flight-info">
            <div class="flight-callsign"><strong>${cs}</strong></div>
            <div class="flight-details">
              <strong>ICAO24:</strong> ${icao24}<br>
              <strong>Destination:</strong> ${destination[1]}<br>
              <strong>Country:</strong> ${origin_country || "Unknown"}<br>
              <strong>Region:</strong> ${getNetJetsRegion(cs)}<br>
              <strong>Status:</strong> ${
                on_ground ? "On Ground" : "Airborne"
              }<br>
              <strong>Altitude:</strong> ${
                baro_altitude ? metersToFeet(baro_altitude) + " ft" : "Unknown"
              }<br>
              <strong>Speed:</strong> ${
                velocity ? msToKnots(velocity) + " kts" : "Unknown"
              }<br>
              <strong>Heading:</strong> ${Math.round(heading)}°<br>
              <div class="Risk-Flight-Details" style="margin-top:4px;">
                <strong>Risk:</strong> ${band} (score: ${points})
                <span style="
                  display:inline-block;width:12px;height:12px;border-radius:50%;
                  background-color:${color};margin:0 5px;vertical-align:middle;
                "></span>
              </div>
            </div>
          </div>
        `;

        if (markers[icao24]) {
          const m = markers[icao24];
          m.setLatLng(pos);
          m.setIcon(createAircraftIcon(heading, color));
          m.setPopupContent(popup);

          const path = paths[icao24];
          if (path) {
            const latLngs = path.getLatLngs();
            if (latLngs.length > 30) latLngs.shift();
            latLngs.push(pos);
            path.setLatLngs(latLngs);
          }
          const destPaths = destinationPathRef.current;
          if (destPaths[icao24]) {
            destPaths[icao24].setLatLngs([pos, destination[0]]);
          } else {
            destPaths[icao24] = L.polyline([pos, destination[0]], {
              color: "black",
              dashArray: "5,5",
              weight: 2,
              opacity: 0.7,
            }).addTo(map);
          }
        } else {
          // new marker
          const m = L.marker(pos, { icon: createAircraftIcon(heading, color) })
            .addTo(map)
            .bindPopup(popup);
          markers[icao24] = m;

          const path = L.polyline([pos], {
            color: "#7cc7ff",
            weight: 2,
            opacity: 0.6,
          }).addTo(map);
          paths[icao24] = path;
        }
      }

      // Remove stale
      Object.keys(markers).forEach((id) => {
        if (!current.has(id)) {
          map.removeLayer(markers[id]);
          map.removeLayer(paths[id]);
          delete markers[id];
          delete paths[id];
        }
      });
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
      Object.values(markersRef.current).forEach((m) => map.removeLayer(m));
      Object.values(pathsRef.current).forEach((p) => map.removeLayer(p));
      markersRef.current = {};
      pathsRef.current = {};
      destinationPathRef.current = {};
      map.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // init once

  // Swap basemap when mapType changes (and clear weather if leaving it)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (baseRef.current) map.removeLayer(baseRef.current);
    baseRef.current = buildBaseLayer(mapType).addTo(map);

    if (mapType !== "weather") {
      const layers = Object.values(weatherLayersRef.current);
      if (layers.length) layers.forEach((lyr) => map.removeLayer(lyr));
      weatherLayersRef.current = {};
      setActiveWeatherLayers((prev) => (prev.length ? [] : prev));
    }
  }, [mapType]);

  // Apply/remove weather overlays when the set changes (only on weather map)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapType !== "weather") return;

    // remove unchecked
    Object.keys(weatherLayersRef.current).forEach((name) => {
      if (!activeWeatherLayers.includes(name)) {
        map.removeLayer(weatherLayersRef.current[name]);
        delete weatherLayersRef.current[name];
      }
    });

    // add newly checked
    activeWeatherLayers.forEach((name) => {
      if (!weatherLayersRef.current[name] && WEATHER_LAYERS[name]) {
        weatherLayersRef.current[name] = L.tileLayer(WEATHER_LAYERS[name], {
          opacity: 0.65,
        }).addTo(map);
      }
    });
  }, [activeWeatherLayers, mapType]);

  const toggleWeatherLayer = (name) => {
    setActiveWeatherLayers((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  return (
    <div className="map-container">
      <div id="map" ref={mapDivRef} />

      {/* Map type buttons */}
      <div className="map-type-buttons">
        <button
          className={`map-type-button ${
            mapType === "satellite" ? "active" : ""
          }`}
          onClick={() => setMapType("satellite")}
        >
          Satellite
        </button>
        <button
          className={`map-type-button ${mapType === "weather" ? "active" : ""}`}
          onClick={() => setMapType("weather")}
        >
          Weather
        </button>
        <button
          className={`map-type-button ${mapType === "zone" ? "active" : ""}`}
          onClick={() => setMapType("zone")}
        >
          Zone
        </button>
      </div>

      {/* Weather controls only on Weather map */}
      {mapType === "weather" && (
        <div className="weather-controls">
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
