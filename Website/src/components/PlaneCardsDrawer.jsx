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

export default function PlaneCardsDrawer({ isOpen, onClose, targetIcao24, onPlaneCardClick }) {
  const [planes, setPlanes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [icaoError, setIcaoError] = useState(false);

  // API endpoint (same as Map.jsx)
  const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
  const PROXY_URL = `${API}/api/flights`;

  // Fetch plane data when drawer opens or targetIcao24 changes
  useEffect(() => {
    if (isOpen) {
      fetchPlaneData();
    }
  }, [isOpen, targetIcao24]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchPlaneData = async () => {
    setLoading(true);
    setError(null);
    setIcaoError(false);
    
    try {
      const response = await fetch(PROXY_URL);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      
      const data = await response.json();
      const states = data.states || [];
      
      // Filter and process NetJets planes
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
        .filter(plane => plane.latitude && plane.longitude); // Only include planes with valid coordinates

      // Handle ICAO 24 filtering
      if (targetIcao24 && targetIcao24.trim() !== "") {
        const targetIcao = targetIcao24.trim().toLowerCase();
        const filteredPlanes = netJetsPlanes.filter(plane => 
          plane.icao24 && plane.icao24.toLowerCase() === targetIcao
        );
        
        if (filteredPlanes.length === 0) {
          // ICAO 24 not found - show error
          setIcaoError(true);
          setPlanes([]);
        } else {
          // ICAO 24 found - show only that plane
          setPlanes(filteredPlanes);
        }
      } else {
        // No ICAO 24 filter - show all planes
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
      {/* Left drawer */}
      <div className={`plane-cards-drawer ${isOpen ? "open" : ""}`} role="dialog" aria-modal="true">
        <div className="plane-cards-header">
          <span>Today's NetJets Flights</span>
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
