// Website/src/Map.jsx
import "./Map.css";
import { useEffect, useRef, useState } from "react";
import L, { latLng } from "leaflet";
import "leaflet/dist/leaflet.css";

// leaflet marker icons for Vite
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";
L.Marker.prototype.options.icon = L.icon({
  iconUrl, iconRetinaUrl, shadowUrl, iconSize: [25,41], iconAnchor: [12,41],
});
//access the API and proxy server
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
//default risk color that is reset to different colors
//const riskColor = "#ff0000"; //later on add further implementation to change this value to other colors 

const setRiskColor =(altitude)=>{
  if (altitude <1000) {
    return "#ff0000"; //red "
  }
  else if (altitude < 2000){
    return "#ff8c00"; //orange
  }
  else if (altitude < 3000){
    return "#ffff00"; //yellow
  }
  else{
    return "#00ff00";   //green 
  }
}

//implement later SVG Link: <svg width="64px" height="64px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round" stroke="#CCCCCC" stroke-width="0.048"></g><g id="SVGRepo_iconCarrier"> <path d="M9.02999 21.69L11.36 19.73C11.71 19.43 12.29 19.43 12.64 19.73L14.97 21.69C15.51 21.96 16.17 21.69 16.37 21.11L16.81 19.78C16.92 19.46 16.81 18.99 16.57 18.75L14.3 16.47C14.13 16.31 14 15.99 14 15.76V12.91C14 12.49 14.31 12.29 14.7 12.45L19.61 14.57C20.38 14.9 21.01 14.49 21.01 13.65V12.36C21.01 11.69 20.51 10.92 19.89 10.66L14.3 8.25001C14.14 8.18001 14 7.97001 14 7.79001V4.79001C14 3.85001 13.31 2.74001 12.47 2.31001C12.17 2.16001 11.82 2.16001 11.52 2.31001C10.68 2.74001 9.98999 3.86001 9.98999 4.80001V7.80001C9.98999 7.98001 9.84999 8.19001 9.68999 8.26001L4.10999 10.67C3.48999 10.92 2.98999 11.69 2.98999 12.36V13.65C2.98999 14.49 3.61999 14.9 4.38999 14.57L9.29999 12.45C9.67999 12.28 9.99999 12.49 9.99999 12.91V15.76C9.99999 15.99 9.86999 16.31 9.70999 16.47L7.43999 18.75C7.19999 18.99 7.08999 19.45 7.19999 19.78L7.63999 21.11C7.81999 21.69 8.47999 21.97 9.02999 21.69Z" stroke="#292D32" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path> </g></svg>
//Create the plane icon
const createAircraftIcon = (heading, riskColor) =>
  L.divIcon({
    className: "aircraft-marker",
    html: `
      <div style="transform: rotate(${heading || 0}deg); width: 25px; height: 25px;">
        <svg width="25" height="25" viewBox="0 0 25 25" fill="${riskColor}"
             xmlns="http://www.w3.org/2000/svg">
          <path d="M9.02999 21.69L11.36 19.73C11.71 19.43 12.29 19.43 12.64 19.73L14.97 21.69C15.51 21.96 16.17 21.69 16.37 21.11L16.81 19.78C16.92 19.46 16.81 18.99 16.57 18.75L14.3 16.47C14.13 16.31 14 15.99 14 15.76V12.91C14 12.49 14.31 12.29 14.7 12.45L19.61 14.57C20.38 14.9 21.01 14.49 21.01 13.65V12.36C21.01 11.69 20.51 10.92 19.89 10.66L14.3 8.25001C14.14 8.18001 14 7.97001 14 7.79001V4.79001C14 3.85001 13.31 2.74001 12.47 2.31001C12.17 2.16001 11.82 2.16001 11.52 2.31001C10.68 2.74001 9.98999 3.86001 9.98999 4.80001V7.80001C9.98999 7.98001 9.84999 8.19001 9.68999 8.26001L4.10999 10.67C3.48999 10.92 2.98999 11.69 2.98999 12.36V13.65C2.98999 14.49 3.61999 14.9 4.38999 14.57L9.29999 12.45C9.67999 12.28 9.99999 12.49 9.99999 12.91V15.76C9.99999 15.99 9.86999 16.31 9.70999 16.47L7.43999 18.75C7.19999 18.99 7.08999 19.45 7.19999 19.78L7.63999 21.11C7.81999 21.69 8.47999 21.97 9.02999 21.69Z" 
            />
        </svg>
      </div>
    `,
    iconSize: [25, 25],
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
  //const destinationPathRef = useRef({});

    //Creates a marker at an airport to
  const fakeAirportMarker=()=>{
    const fakeColumbus=L.marker([39.99695, -82.89216]).addTo(mapRef.current);
    return fakeColumbus;
  };

  // init map 
  useEffect(() => {
    const map = L.map(mapDivRef.current).setView([30, 0], 2); //controls innitial zoom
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
    // How aircrafts are see if the user will filter. 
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
        // If the filter of Open sky flights are shown, it will only retun valid NetJets flights
        const riskColor = setRiskColor(baro_altitude);
        if (!callsign) return;
        const cs = callsign.trim().toUpperCase();
        const isNJ = ["EJA","NJE","NJU","NEJ"].some((p) => cs.startsWith(p));
        if (!isNJ) return;

        // apply flight filter if provided
        if (flight && !cs.includes(String(flight).trim().toUpperCase())) return;
        //flights with unregisted lat and longitude will not show up.
        if (typeof latitude !== "number" || typeof longitude !== "number") return;
        
        //add these flights from filter to the map
        current.add(icao24);
        const pos = [latitude, longitude];
        const heading = true_track || 0;
        //html div class for the popup
        const popup = `
          <div class="flight-info">
            <div class="flight-callsign"><strong>${cs}</strong></div>
            <div class="flight-details">
              <strong>ICAO24:</strong> ${icao24}<br>
              <strong>Country:</strong> ${origin_country || "Unknown"}<br>
              <strong>Region:</strong> ${getNetJetsRegion(cs)}<br>
              <strong>Status:</strong> ${on_ground ? "On Ground" : "Airborne"}<br>
              <strong>Altitude:</strong> ${baro_altitude ? metersToFeet(baro_altitude) + " ft" : "Unknown"}<br>
              <strong>Speed:</strong> ${velocity ? msToKnots(velocity) + " kts" : "Unknown"}<br>
              <strong>Heading:</strong> ${Math.round(heading)}°
              <div class="Risk-Flight-Details">
                <strong>Risk Status:</strong> 
                  <span style="
                  display:inline-block;
                  width:12px;
                  height:12px;
                  border-radius:50%;    
                  background-color:${riskColor};
                  margin:0 5px;
                  "></span>
              </div>
            </div>
          </div>
        `;
        //Handling for aircrafts when they update
        if (markers[icao24]) {
          const m = markers[icao24];
          m.setLatLng(pos);
          m.setIcon(createAircraftIcon(heading,riskColor));
          m.setPopupContent(popup);

          const path = paths[icao24];
          if (path) {
            const latLngs = path.getLatLngs();
            if (latLngs.length > 30) latLngs.shift();     //Limits the length of the path
            latLngs.push(pos);
            path.setLatLngs(latLngs);
          }
          // const destPaths = destinationPathRef.current;
          // if (destPaths[icao24]) {
          //   destPaths[icao24].setLatLngs([pos, [39.99695, -82.89216]]);   //updated line
          // } 
          // else {  //new line
          //   destPaths[icao24] = L.polyline([pos, [39.99695, -82.89216]], {
          //     color: "black",
          //     dashArray: "5,5",
          //     weight: 2,
          //     opacity: 0.7,
          //   }).addTo(map);
          // }
        }
        //handling for when new aircrafts are made 
        else {
          const m = L.marker(pos, { icon: createAircraftIcon(heading,riskColor) })
            .addTo(map)
            .bindPopup(popup);
          markers[icao24] = m;
        //was map drawn here?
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

    //call fake airport
    fakeAirportMarker();

    return () => {
      clearInterval(timerRef.current);
      Object.values(markersRef.current).forEach((m) => map.removeLayer(m));
      Object.values(pathsRef.current).forEach((p) => map.removeLayer(p));
      markersRef.current = {};
      pathsRef.current = {};
      //destinationPathRef.current = {};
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

