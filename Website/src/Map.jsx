// Website/src/Map.jsx
import "./Map.css";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// leaflet marker icons for Vite
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";
L.Marker.prototype.options.icon = L.icon({
  iconUrl, iconRetinaUrl, shadowUrl, iconSize: [25,41], iconAnchor: [12,41],
});

const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
const PROXY_URL = `${API}/api/flights`;

// base-map URLs
const TILE_URLS = {
  satellite: "https://api.maptiler.com/maps/satellite/{z}/{x}/{y}.jpg?key=3VvJutzcnzqzLuFD42EP",
  weather:   "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  zone:      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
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
const createAircraftIcon = (heading) =>
  L.divIcon({
    className: "aircraft-marker",
    html: `<div style="transform: rotate(${heading || 0}deg); font-size: 18px;">✈️</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });

export default function MyMap({ filters = {} }) {
  const { flight = "" } = filters;           // use flight filter now; date/time later
  const [isOpen, setIsOpen] = useState(false);
  const [mapType, setMapType] = useState("satellite");

  const mapDivRef   = useRef(null);
  const mapRef      = useRef(null);
  const baseRef     = useRef(null);
  const markersRef  = useRef({});  // icao24 -> marker
  const pathsRef    = useRef({});  // icao24 -> polyline
  const timerRef    = useRef(null);

  // init map
  useEffect(() => {
    const map = L.map(mapDivRef.current).setView([30, 0], 2);
    mapRef.current = map;

    baseRef.current = L.tileLayer(TILE_URLS[mapType], {
      attribution:
        mapType === "satellite"
          ? '&copy; <a href="https://www.maptiler.com/">MapTiler</a> | &copy; OpenStreetMap'
          : '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    // fetch + draw
    const fetchFlightData = async () => {
      try {
        const res = await fetch(PROXY_URL);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        updateAircraft(data.states || []);
      } catch (e) {
        console.error("flight fetch error:", e);
      }
    };

    const updateAircraft = (states) => {
      const current = new Set();
      const markers = markersRef.current;
      const paths = pathsRef.current;

      states.forEach((s) => {
        const [
          icao24, callsign, origin_country, time_position, last_contact,
          longitude, latitude, baro_altitude, on_ground, velocity,
          true_track, vertical_rate,
        ] = s;

        if (!callsign) return;
        const cs = callsign.trim().toUpperCase();
        // NetJets only
        const isNJ = ["EJA","NJE","NJU","NEJ"].some((p) => cs.startsWith(p));
        if (!isNJ) return;

        // apply flight filter if provided
        if (flight && !cs.includes(String(flight).trim().toUpperCase())) return;

        if (typeof latitude !== "number" || typeof longitude !== "number") return;

        current.add(icao24);
        const pos = [latitude, longitude];
        const heading = true_track || 0;

        const popup = `
          <div class="flight-info">
            <div class="flight-callsign">${cs}</div>
            <div class="flight-details">
              <strong>ICAO24:</strong> ${icao24}<br>
              <strong>Country:</strong> ${origin_country || "Unknown"}<br>
              <strong>Region:</strong> ${getNetJetsRegion(cs)}<br>
              <strong>Status:</strong> ${on_ground ? "On Ground" : "Airborne"}<br>
              <strong>Altitude:</strong> ${baro_altitude ? metersToFeet(baro_altitude) + " ft" : "Unknown"}<br>
              <strong>Speed:</strong> ${velocity ? msToKnots(velocity) + " kts" : "Unknown"}<br>
              <strong>Heading:</strong> ${Math.round(heading)}°
            </div>
          </div>
        `;

        if (markers[icao24]) {
          const m = markers[icao24];
          m.setLatLng(pos);
          m.setIcon(createAircraftIcon(heading));
          m.setPopupContent(popup);

          const path = paths[icao24];
          if (path) {
            const latLngs = path.getLatLngs();
            if (latLngs.length > 30) latLngs.shift();
            latLngs.push(pos);
            path.setLatLngs(latLngs);
          }
        } else {
          const m = L.marker(pos, { icon: createAircraftIcon(heading) })
            .addTo(map)
            .bindPopup(popup);
          markers[icao24] = m;

          const path = L.polyline([pos], { color: "#7cc7ff", weight: 2, opacity: 0.6 })
            .addTo(map);
          paths[icao24] = path;
        }
      });

      // remove stale
      Object.keys(markers).forEach((id) => {
        if (!current.has(id)) {
          map.removeLayer(markers[id]);
          map.removeLayer(paths[id]);
          delete markers[id];
          delete paths[id];
        }
      });
    };

    fetchFlightData();
    timerRef.current = setInterval(fetchFlightData, 90000);

    return () => {
      clearInterval(timerRef.current);
      Object.values(markersRef.current).forEach((m) => map.removeLayer(m));
      Object.values(pathsRef.current).forEach((p) => map.removeLayer(p));
      markersRef.current = {};
      pathsRef.current = {};
      map.remove();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);  // init once

  // switch base layer when mapType changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (baseRef.current) map.removeLayer(baseRef.current);
    baseRef.current = L.tileLayer(TILE_URLS[mapType], {
      attribution:
        mapType === "satellite"
          ? '&copy; <a href="https://www.maptiler.com/">MapTiler</a> | &copy; OpenStreetMap'
          : '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);
  }, [mapType]);

  return (
    <div className="map-container">
      <div id="map" ref={mapDivRef} />

      {/* Map type buttons */}
      <div className="map-type-buttons">
        <button
          className={`map-type-button ${mapType === "satellite" ? "active" : ""}`}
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

      {/* Atlas drawer */}
      <div className={`atlas ${isOpen ? "open" : ""}`}>
        <div className="atlas-content">
          <h3 className="atlas-title">Atlas</h3>
          <div className="risk-levels">
            <div className="risk-item"><div className="risk-color high"></div><span className="risk-label">High Risk</span></div>
            <div className="risk-item"><div className="risk-color high-medium"></div><span className="risk-label">High/Medium Risk</span></div>
            <div className="risk-item"><div className="risk-color medium"></div><span className="risk-label">Medium Risk</span></div>
            <div className="risk-item"><div className="risk-color low"></div><span className="risk-label">Low/No Risk</span></div>
          </div>
        </div>
        <div className="toggle-handle" onClick={() => setIsOpen(!isOpen)}>
          <span className="arrow">{isOpen ? "‹" : "›"}</span>
        </div>
      </div>
    </div>
  );
}
