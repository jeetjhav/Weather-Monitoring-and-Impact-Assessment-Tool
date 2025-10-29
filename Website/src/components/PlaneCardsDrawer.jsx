import { useState, useEffect } from "react";
import "./plane-cards-drawer.css";
import { getFlightByCallsign, getAirportInfo } from "../services/flightVerificationService";

const getRiskZone = (riskPoints) => {
  if (riskPoints > 11) return "red";
  if (riskPoints >= 8 && riskPoints <= 11) return "orange";
  if (riskPoints >= 4 && riskPoints <= 7) return "yellow";
  return "green";
};

export default function PlaneCardsDrawer({ isOpen, onClose, targetIcao24, riskZone, planesData, onPlaneCardClick }) {
  const [planes, setPlanes] = useState([]);
  const [icaoError, setIcaoError] = useState(false);

  useEffect(() => {
    if (!isOpen || !planesData) {
      return;
    }

    filterPlanes();
  }, [isOpen, targetIcao24, riskZone, planesData]); // eslint-disable-line react-hooks/exhaustive-deps

  const filterPlanes = () => {
    setIcaoError(false);
    
    let filteredPlanes = [...planesData];

    if (targetIcao24 && targetIcao24.trim() !== "") {
      const searchTerm = targetIcao24.trim().toLowerCase();
      filteredPlanes = filteredPlanes.filter(plane => 
        (plane.icao24 && plane.icao24.toLowerCase() === searchTerm) ||
        (plane.callsign && plane.callsign.toLowerCase().includes(searchTerm))
      );
      
      if (filteredPlanes.length === 0) {
        setIcaoError(true);
        setPlanes([]);
        return;
      }
    } else if (riskZone && riskZone !== "all") {
      filteredPlanes = filteredPlanes.filter(plane => {
        const planeRiskZone = getRiskZone(plane.riskPoints);
        return planeRiskZone === riskZone;
      });
    }

    setPlanes(filteredPlanes);
  };

  const PlaneCard = ({ plane }) => {
    const [verifiedInfo, setVerifiedInfo] = useState(null);
    const [isVerifying, setIsVerifying] = useState(false);

    const handleVerify = async (e) => {
      e.stopPropagation();
      
      if (verifiedInfo) {
        setVerifiedInfo(null);
        return;
      }

      setIsVerifying(true);
      
      const flight = await getFlightByCallsign(plane.callsign);
      const airports = getAirportInfo(flight);
      
      setVerifiedInfo(airports);
      setIsVerifying(false);
    };

    return (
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

            {plane.destination && (
              <div className="detail-row">
                <span className="detail-label">Predicted Destination:</span>
                <span className="detail-value">{plane.destination}</span>
              </div>
            )}
            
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

            {plane.riskBand && plane.riskColor && (
              <div className="detail-row" style={{ marginTop: '8px' }}>
                <span className="detail-label">Route risk:</span>
                <span className="detail-value">
                  {plane.riskBand} (score: {plane.riskPoints})
                  <span style={{
                    display: 'inline-block',
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    backgroundColor: plane.riskColor,
                    margin: '0 5px',
                    verticalAlign: 'middle'
                  }}></span>
                </span>
              </div>
            )}

            <button 
              onClick={handleVerify}
              style={{
                marginTop: '10px',
                padding: '6px 12px',
                background: verifiedInfo ? '#666' : '#4CAF50',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px',
                width: '100%'
              }}
            >
              {isVerifying ? 'Loading...' : verifiedInfo ? 'Hide Verified Info' : 'Verify Flight Information'}
            </button>

            {verifiedInfo && (
              <div style={{
                marginTop: '10px',
                padding: '8px',
                background: '#2a2a2a',
                borderRadius: '4px',
                fontSize: '12px',
                color: '#e0e0e0'
              }}>
                <div style={{ color: '#4CAF50', fontWeight: 'bold', marginBottom: '4px' }}>
                  ✓ Verified Flight Route
                </div>
                <div style={{ marginBottom: '2px' }}>
                  <strong>Origin:</strong> {verifiedInfo.departure.airport} 
                  {verifiedInfo.departure.icao && ` (${verifiedInfo.departure.icao})`}
                </div>
                <div>
                  <strong>Destination:</strong> {verifiedInfo.arrival.airport}
                  {verifiedInfo.arrival.icao && ` (${verifiedInfo.arrival.icao})`}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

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
          {icaoError && (
            <div className="icao-error-state">
              <div className="error-icon">⚠️</div>
              <p className="error-text">Plane Not Found</p>
              <p className="error-subtext">
                No plane matching "{targetIcao24}" was found among current NetJets flights.
              </p>
            </div>
          )}

          {!icaoError && planes.length === 0 && (
            <div className="empty-state">
              <p>No NetJets flights found.</p>
            </div>
          )}

          {!icaoError && planes.length > 0 && (
            <>
              <div className="planes-count">
                {targetIcao24 && targetIcao24.trim() !== "" ? (
                  <>{planes.length} flight{planes.length !== 1 ? 's' : ''} found for: {targetIcao24}</>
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
