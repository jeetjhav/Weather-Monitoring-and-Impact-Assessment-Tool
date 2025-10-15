import React, { useState, useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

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
    iconAnchor: [12, 12],
  });

const getRiskColor = (riskPoints) => {
  if (riskPoints > 11) return "#ff0000";
  if (riskPoints >= 8) return "#ff8c00";
  if (riskPoints >= 4) return "#ffff00";
  return "#00ff00";
};

function AutoFitBounds({ positions }) {
  const map = useMap();
  
  useEffect(() => {
    if (positions && positions.length > 0) {
      const bounds = L.latLngBounds(positions.map(p => [p.latitude, p.longitude]));
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [positions, map]);
  
  return null;
}

export default function HistoricalFlightPlayback() {
  const [icao24, setIcao24] = useState("aae34c");
  const [flightData, setFlightData] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [playbackSpeed, setPlaybackSpeed] = useState(1000);
  const intervalRef = useRef(null);

  const fetchFlightData = async () => {
    if (!icao24.trim()) {
      alert("Please enter an ICAO24 identifier");
      return;
    }

    setLoading(true);
    setError("");
    
    try {
      // DynamoDB call
      /*
      const API_ENDPOINT = `https://YOUR-API-GATEWAY.execute-api.us-east-2.amazonaws.com/prod/getFlightHistory?icao24=${icao24}`;
      const response = await fetch(API_ENDPOINT);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      */
      // MOCK DATA for testing (comment out the API call above and uncomment below to use mock data)
      const data = [
        {
          timestamp: "2025-10-04T18:06:58.000Z",
          altitude: 7620,
          latitude: 36.7423,
          longitude: -121.3615,
          risk: 4,
          temperature_c: 15.56,
          weather_precipitation_type: "none",
          wind_gust_ms: 20.372,
          wind_speed_ms: 12.964
        },
        {
          timestamp: "2025-10-04T18:14:46.000Z",
          altitude: 7620,
          latitude: 35.8261,
          longitude: -120.8256,
          risk: 4,
          temperature_c: 16.11,
          weather_precipitation_type: "none",
          wind_gust_ms: 48.152,
          wind_speed_ms: 25.928
        },
        {
          timestamp: "2025-10-04T18:21:11.000Z",
          altitude: 6355.08,
          latitude: 35.0873,
          longitude: -120.4033,
          risk: 4,
          temperature_c: 8.89,
          weather_precipitation_type: "none",
          wind_gust_ms: 11.112,
          wind_speed_ms: 9.26
        },
        {
          timestamp: "2025-10-04T18:26:50.000Z",
          altitude: 2621.28,
          latitude: 34.5272,
          longitude: -120.1391,
          risk: 4,
          temperature_c: 12.22,
          weather_precipitation_type: "none",
          wind_gust_ms: 29.632,
          wind_speed_ms: 22.224
        },
        {
          timestamp: "2025-10-04T18:56:00.000Z",
          altitude: 2500,
          latitude: 34,
          longitude: -120,
          risk: 4,
          temperature_c: 15,
          weather_precipitation_type: "none",
          wind_gust_ms: 25,
          wind_speed_ms: 10
        },
        {
          timestamp: "2025-10-04T19:26:50.000Z",
          altitude: 2500,
          latitude: 30,
          longitude: -117,
          risk: 4,
          temperature_c: 15,
          weather_precipitation_type: "none",
          wind_gust_ms: 25,
          wind_speed_ms: 10
        }
      ];
      
      //Make it in order
      const sortedData = data.sort((a, b) => 
        new Date(a.timestamp) - new Date(b.timestamp)
      );
      
      setFlightData(sortedData);
      setCurrentIndex(0);
      setIsPlaying(false);
      
      if (sortedData.length === 0) {
        setError("No flight data found for this aircraft");
      }
    } catch (err) {
      console.error("Error fetching flight data:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Playback control
  useEffect(() => {
    if (isPlaying && flightData.length > 0) {
      intervalRef.current = setInterval(() => {
        setCurrentIndex((prev) => {
          if (prev >= flightData.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, playbackSpeed);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isPlaying, flightData.length, playbackSpeed]);

  const handlePlayPause = () => {
    if (flightData.length === 0) return;
    
    if (currentIndex >= flightData.length - 1) {
      setCurrentIndex(0);
    }
    
    setIsPlaying(!isPlaying);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentIndex(0);
  };

  const handleSliderChange = (e) => {
    setCurrentIndex(parseInt(e.target.value));
    setIsPlaying(false);
  };

  const calculateHeading = (index) => {
    if (index >= flightData.length - 1) return 0;
    
    const current = flightData[index];
    const next = flightData[index + 1];
    
    const lat1 = current.latitude * Math.PI / 180;
    const lat2 = next.latitude * Math.PI / 180;
    const dLon = (next.longitude - current.longitude) * Math.PI / 180;
    
    const y = Math.sin(dLon) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - 
              Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
    const heading = Math.atan2(y, x) * 180 / Math.PI;
    
    return (heading + 360) % 360;
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit',
      hour12: false 
    });
  };

  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  const currentPoint = flightData[currentIndex];
  const heading = currentPoint ? calculateHeading(currentIndex) : 0;
  const pathUpToNow = flightData.slice(0, currentIndex + 1).map(p => [p.latitude, p.longitude]);

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      <div style={{ 
        padding: "1rem", 
        background: "#2c3e50", 
        color: "white",
        boxShadow: "0 2px 4px rgba(0,0,0,0.2)"
      }}>
        <h2 style={{ margin: "0 0 1rem 0" }}>Historical Flight Playback</h2>
        
        <div style={{ 
          display: "flex", 
          gap: "0.5rem", 
          alignItems: "center",
          marginBottom: "1rem",
          flexWrap: "wrap"
        }}>
          <input
            type="text"
            value={icao24}
            onChange={(e) => setIcao24(e.target.value)}
            placeholder="Enter ICAO24 (e.g., aae34c)"
            style={{
              padding: "0.5rem",
              borderRadius: "4px",
              border: "none",
              minWidth: "200px"
            }}
          />
          <button 
            onClick={fetchFlightData}
            disabled={loading}
            style={{
              padding: "0.5rem 1rem",
              borderRadius: "4px",
              border: "none",
              background: "#3498db",
              color: "white",
              cursor: loading ? "not-allowed" : "pointer",
              fontWeight: "bold"
            }}
          >
            {loading ? "Loading..." : "Load Flight Data"}
          </button>
          
          <select
            value={playbackSpeed}
            onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
            style={{
              padding: "0.5rem",
              borderRadius: "4px",
              border: "none"
            }}
          >
            <option value={2000}>0.5x Speed</option>
            <option value={1000}>1x Speed</option>
            <option value={500}>2x Speed</option>
            <option value={250}>4x Speed</option>
          </select>
        </div>

        {flightData.length > 0 && (
          <div style={{ marginBottom: "1rem" }}>
            <div style={{ 
              display: "flex", 
              gap: "0.5rem", 
              alignItems: "center",
              marginBottom: "0.5rem"
            }}>
              <button
                onClick={handlePlayPause}
                style={{
                  padding: "0.5rem 1.5rem",
                  borderRadius: "4px",
                  border: "none",
                  background: "#27ae60",
                  color: "white",
                  cursor: "pointer",
                  fontWeight: "bold",
                  minWidth: "100px"
                }}
              >
                {isPlaying ? "⏸ Pause" : "▶ Play"}
              </button>
              <button
                onClick={handleReset}
                style={{
                  padding: "0.5rem 1rem",
                  borderRadius: "4px",
                  border: "none",
                  background: "#95a5a6",
                  color: "white",
                  cursor: "pointer",
                  fontWeight: "bold"
                }}
              >
                ⏮ Reset
              </button>
              
              <span style={{ marginLeft: "1rem" }}>
                Point {currentIndex + 1} of {flightData.length}
              </span>
            </div>
            
            <input
              type="range"
              min="0"
              max={flightData.length - 1}
              value={currentIndex}
              onChange={handleSliderChange}
              style={{
                width: "100%",
                cursor: "pointer"
              }}
            />
          </div>
        )}

        {currentPoint && (
          <div style={{ 
            display: "grid", 
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "1rem",
            background: "#34495e",
            padding: "1rem",
            borderRadius: "4px"
          }}>
            <div>
              <strong>Time:</strong> {formatTime(currentPoint.timestamp)}
              <br />
              <strong>Date:</strong> {formatDate(currentPoint.timestamp)}
            </div>
            <div>
              <strong>Altitude:</strong> {currentPoint.altitude?.toLocaleString() || 0}m
              <br />
              <strong>Position:</strong> {currentPoint.latitude.toFixed(4)}, {currentPoint.longitude.toFixed(4)}
            </div>
            <div>
              <strong>Temperature:</strong> {currentPoint.temperature_c?.toFixed(1) || 0}°C
              <br />
              <strong>Wind:</strong> {currentPoint.wind_speed_ms?.toFixed(1) || 0} m/s
            </div>
            <div>
              <strong>Precipitation:</strong> {currentPoint.weather_precipitation_type || "none"}
              <br />
              <strong>Risk:</strong> <span style={{
                display: "inline-block",
                width: "12px",
                height: "12px",
                borderRadius: "50%",
                backgroundColor: getRiskColor(currentPoint.risk),
                marginLeft: "5px",
                verticalAlign: "middle"
              }}></span> {currentPoint.risk}
            </div>
          </div>
        )}

        {error && (
          <div style={{ 
            color: "#e74c3c", 
            background: "#fadbd8",
            padding: "0.5rem",
            borderRadius: "4px",
            marginTop: "0.5rem"
          }}>
            Error: {error}
          </div>
        )}
      </div>

      <div style={{ flex: 1 }}>
        <MapContainer
          center={[39.8283, -98.5795]}
          zoom={5}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />
          
          {flightData.length > 0 && <AutoFitBounds positions={flightData} />}
          
          {pathUpToNow.length > 1 && (
            <Polyline
              positions={pathUpToNow}
              color="#3498db"
              weight={3}
              opacity={0.7}
            />
          )}
          
          {currentPoint && (
            <Marker
              position={[currentPoint.latitude, currentPoint.longitude]}
              icon={createAircraftIcon(heading, getRiskColor(currentPoint.risk))}
            >
              <Popup>
                <div style={{ minWidth: "200px" }}>
                  <strong>ICAO24:</strong> {icao24}<br />
                  <strong>Time:</strong> {formatTime(currentPoint.timestamp)}<br />
                  <strong>Altitude:</strong> {currentPoint.altitude?.toLocaleString() || 0}m<br />
                  <strong>Temp:</strong> {currentPoint.temperature_c?.toFixed(1)}°C<br />
                  <strong>Wind:</strong> {currentPoint.wind_speed_ms?.toFixed(1)} m/s<br />
                  <strong>Precipitation:</strong> {currentPoint.weather_precipitation_type}<br />
                  <strong>Risk Score:</strong> {currentPoint.risk}
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>
      </div>
    </div>
  );
}