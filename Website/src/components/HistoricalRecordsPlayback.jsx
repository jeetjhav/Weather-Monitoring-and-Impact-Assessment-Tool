import React, { useState, useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./HistoricalRecordsPlayback.css";
import ChatBot from "./chatBot.jsx"

// This draws the plane icon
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

function WeatherTiles({ tilesData }) {
    const map = useMap();
    const overlaysRef = useRef([]);

    useEffect(() => {
        //remove any existing weather layers on the map
        overlaysRef.current.forEach((o) => map.removeLayer(o));
        overlaysRef.current = [];

        //if there are no tiles passed in return
        if (!tilesData || !tilesData.tiles || tilesData.tiles.length === 0) return;

        const { tiles } = tilesData;

        //for each tile set bounds according to the x, y, zoom coords for the tile
        tiles.forEach((tile) => {
            const { x, y, zoom, url } = tile;
            const nw = tile2latlng(x, y, zoom);
            const se = tile2latlng(x + 1, y + 1, zoom);
            const overlay = L.imageOverlay(url, [nw, se], { opacity: 0.6 }).addTo(map);
            overlaysRef.current.push(overlay); //add the tile to the resulting image
        });

        return () => {
            overlaysRef.current.forEach((o) => map.removeLayer(o));
            overlaysRef.current = [];
        };
    }, [tilesData, map]);

    return null;
}

//convert the x, y, and zoom coords for the tile so it can go onto the leaflet map
function tile2latlng(x, y, z) {
    const n = Math.pow(2, z);
    const lon_deg = (x / n) * 360 - 180;
    const lat_rad = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n)));
    const lat_deg = (lat_rad * 180) / Math.PI;
    return [lat_deg, lon_deg];
}

// Auto fit bounds for flight data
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

function useMarkerTransition(markerRef) {
    useEffect(() => {
        if (markerRef.current) {
            const element = markerRef.current._icon;
            if (element) {
                element.style.transition = 'transform 0.5s linear';
            }
        }
    });
}

export default function HistoricalRecordPlayback() {
    // Flight Data
    const [icao24, setIcao24] = useState("");
    const [flightData, setFlightData] = useState([]);
    const [flightLoading, setFlightLoading] = useState(false);
    const [flightError, setFlightError] = useState("");

    // Weather Data
    const [weatherTimestamps, setWeatherTimestamps] = useState([]);
    const [tilesData, setTilesData] = useState(null);
    const [weatherLoading, setWeatherLoading] = useState(false);
    const [weatherError, setWeatherError] = useState("");
    const [selectedTime, setSelectedTime] = useState("");

    // Combined Playback Controls
    const [playbackIndex, setPlaybackIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [playbackSpeed, setPlaybackSpeed] = useState(1000);
    const playbackIntervalRef = useRef(null);

    // Resizer state
    const [headerHeight, setHeaderHeight] = useState(30);
    const [isResizing, setIsResizing] = useState(false);
    const containerRef = useRef(null);

    //function takes a string timestamp and makes a new date object
    const parseTimestamp = (str) => { 
        const year = parseInt(str.slice(0, 4));
        const month = parseInt(str.slice(4, 6)) - 1;
        const day = parseInt(str.slice(6, 8));
        const hour = parseInt(str.slice(9, 11));
        const minute = parseInt(str.slice(11, 13));
        return new Date(year, month, day, hour, minute);
    };

    //format timestamp so it can be used to acsess the s3 bucket correctly
    const formatTimestamp = (d) => {
        const pad = (n) => String(n).padStart(2, "0");
        return (
            d.getFullYear() +
            pad(d.getMonth() + 1) +
            pad(d.getDate()) +
            "T" +
            pad(d.getHours()) +
            pad(d.getMinutes())
        );
    };

    // Round time to nearest 30-minute interval
    const roundToNearest30Minutes = (dateString) => {
        if (!dateString) return "";
        const date = new Date(dateString);
        const minutes = date.getMinutes();

        let roundedMinutes = 0;
        if (minutes < 15) {
            roundedMinutes = 0;
        } else if (minutes < 45) {
            roundedMinutes = 30;
        } else {
            roundedMinutes = 0;
        }

        if (roundedMinutes === 0 && minutes >= 45) {
            date.setHours(date.getHours() + 1);
        }

        date.setMinutes(roundedMinutes);
        date.setSeconds(0);
        date.setMilliseconds(0);

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const mins = String(date.getMinutes()).padStart(2, '0');

        return `${year}-${month}-${day}T${hours}:${mins}`;
    };
    //generate 10 consecutive timestamps in intervals of 30 minutes
    const generateNextTimestamps = (baseTimestamp) => {
        const result = [];
        const base = parseTimestamp(baseTimestamp);
        for (let i = 0; i < 10; i++) {
            const next = new Date(base.getTime() + i * 30 * 60 * 1000);
            result.push(formatTimestamp(next));
        }
        return result;
    };

    const fetchFlightData = async () => {

        if (!icao24.trim()) {
            return;
        }

        setFlightLoading(true);
        setFlightError("");

        try {
            console.log(`Fetching data for ICAO24: ${icao24}`);
            const response = await fetch(`http://localhost:3002/api/flight-data/${icao24.toLowerCase()}`);

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to fetch flight data');
            }

            const result = await response.json();
            console.log(`Loaded ${result.count} records from API`);
            setFlightData(result.data);
            setPlaybackIndex(0);
            setIsPlaying(false);

            if (result.data.length === 0) {
                setFlightError("No flight data found for this aircraft");
            }

        } catch (err) {
            console.error(err);
            setFlightError(err.message);
            setFlightData([]);
        } finally {
            setFlightLoading(false);
        }
    };

    const clearFlightData = () => {
        setFlightData([]);
        setFlightError("");
        setPlaybackIndex(0);
        setIsPlaying(false);
    };

    //get all tiles for a timestamp from s3 histoical precipitation folder
    const fetchAllPrecipitationTiles = async (timestamps) => {
        try {
            setWeatherLoading(true);
            const allData = {};
            for (const ts of timestamps) {
                const res = await fetch(
                    `https://a95scbudnj.execute-api.us-east-2.amazonaws.com/getWeatherTiles?timestamp=${ts}`
                );
                if (!res.ok) throw new Error(`Failed to fetch tiles for ${ts}`);
                const data = await res.json();
                allData[ts] = data;
            }
            setTilesData(allData);
            setWeatherError("");
        } catch (err) {
            console.error(err);
            setWeatherError(err.message);
        } finally {
            setWeatherLoading(false);
        }
    };

    //get all tiles for a timestamp from s3 histoical wind folder
    const fetchAllWindTiles = async (timestamps) => {
        try {
            setWeatherLoading(true);
            const allData = {};
            for (const ts of timestamps) {
                const res = await fetch(
                    `https://asckj8hmgk.execute-api.us-east-2.amazonaws.com/default/GetHistoricalWind?timestamp=${ts}`
                );
                if (!res.ok) throw new Error(`Failed to fetch tiles for ${ts}`);
                const data = await res.json();
                allData[ts] = data;
            }
            setTilesData(allData);
            setWeatherError("");
        } catch (err) {
            console.error(err);
            setWeatherError(err.message);
        } finally {
            setWeatherLoading(false);
        }
    };

    //handling precipitation submit by the calendar
    const handleWeatherSubmit = () => {
        const ts = selectedTime; // use passed timestamp if given
        if (!ts) return alert("Please select a date and time first!");
        const baseTimestamp = ts.replace(/[-:]/g, "").slice(0, 13);
        const newTimestamps = generateNextTimestamps(baseTimestamp);
        setWeatherTimestamps(newTimestamps);
        fetchAllPrecipitationTiles(newTimestamps); 
        setIsPlaying(false);
        setPlaybackIndex(0);
    };
    //handling wind submit by the calendar
    const handleWindSubmit = () => {
        const ts = selectedTime; // use passed timestamp if given
        if (!ts) return alert("Please select a date and time first!");
        const baseTimestamp = ts.replace(/[-:]/g, "").slice(0, 13);
        const newTimestamps = generateNextTimestamps(baseTimestamp);
        setWeatherTimestamps(newTimestamps);
        fetchAllWindTiles(newTimestamps);
        setIsPlaying(false);
        setPlaybackIndex(0);
    };



    //handling precipitation submit by the chat bot 
    const handleChatBotWeatherSubmit = (timestamp) => {
        if (!timestamp){
            return;
        }
        const ts = timestamp;
        const newTimestamps = generateNextTimestamps(ts);
        setWeatherTimestamps(newTimestamps);
        fetchAllPrecipitationTiles(newTimestamps);
        setIsPlaying(false);
        setPlaybackIndex(0); 
    };
    //handling wind submit by the calendar
    const handleChatBotWindSubmit = (timestamp) => {
        if (!timestamp){
            return;
        }
        const ts = timestamp;
        const newTimestamps = generateNextTimestamps(ts);
        setWeatherTimestamps(newTimestamps);
        fetchAllWindTiles(newTimestamps); //Fetch wind tiles
        setIsPlaying(false);
        setPlaybackIndex(0); 
    };

    // Combined playback controls
    const handlePlayPause = () => {
        setIsPlaying(!isPlaying);
    };

    const handleReset = () => {
        setPlaybackIndex(0);
        setIsPlaying(false);
    };

    // Combined playback effect
    useEffect(() => {
        if (isPlaying) {
            playbackIntervalRef.current = setInterval(() => {
                setPlaybackIndex((prev) => {
                    const maxIndex = Math.max(
                        flightData.length - 1,
                        weatherTimestamps.length - 1
                    );
                    if (prev >= maxIndex) {
                        setIsPlaying(false);
                        return maxIndex;
                    }
                    return prev + 1;
                });
            }, playbackSpeed);
        } else {
            if (playbackIntervalRef.current) {
                clearInterval(playbackIntervalRef.current);
            }
        }

        return () => {
            if (playbackIntervalRef.current) {
                clearInterval(playbackIntervalRef.current);
            }
        };
    }, [isPlaying, playbackSpeed, flightData.length, weatherTimestamps.length]);

    const calculateHeading = (index) => {
        if (index >= flightData.length - 1) return 0;
        const current = flightData[index];
        const next = flightData[index + 1];
        const lat1 = current.latitude * Math.PI / 180;
        const lat2 = next.latitude * Math.PI / 180;
        const dLon = (next.longitude - current.longitude) * Math.PI / 180;
        const y = Math.sin(dLon) * Math.cos(lat2);
        const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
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
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    // Get current data points
    const currentPoint = flightData[playbackIndex] || null;
    const currentWeatherTimestamp = weatherTimestamps[playbackIndex] || "";
    const currentTiles = tilesData && currentWeatherTimestamp ? tilesData[currentWeatherTimestamp] : null;

    const pathUpToNow = flightData
        .slice(0, playbackIndex + 1)
        .map((p) => [p.latitude, p.longitude]);

    const heading = calculateHeading(playbackIndex);

    const maxIndex = Math.max(flightData.length - 1, weatherTimestamps.length - 1);
    const hasData = flightData.length > 0 || weatherTimestamps.length > 0;

    const exportFlightDataToCSV = () => {
        if (flightData.length === 0) {
            alert("No flight data to export");
            return;
        }

        const headers = [
            "Timestamp",
            "Altitude (m)",
            "Latitude",
            "Longitude",
            "Risk",
            "Temperature (°C)",
            "Precipitation Type",
            "Wind Gust (m/s)",
            "Wind Speed (m/s)"
        ];

        const rows = flightData.map(point => [
            point.timestamp,
            point.altitude || "",
            point.latitude || "",
            point.longitude || "",
            point.risk || "",
            point.temperature_c || "",
            point.weather_precipitation_type || "",
            point.wind_gust_ms || "",
            point.wind_speed_ms || ""
        ]);

        const csvContent = [
            headers.join(","),
            ...rows.map(row => row.join(","))
        ].join("\n");

        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `flight_data_${icao24}_${new Date().toISOString().slice(0, 10)}.csv`);
        link.style.visibility = "hidden";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Resizer handlers
    const handleMouseDown = (e) => {
        e.preventDefault();
        setIsResizing(true);
    };

    useEffect(() => {
        const handleMouseMove = (e) => {
            if (!isResizing || !containerRef.current) return;

            const container = containerRef.current;
            const containerRect = container.getBoundingClientRect();
            const newHeight = ((e.clientY - containerRect.top) / containerRect.height) * 100;

            if (newHeight >= 10 && newHeight <= 90) {
                setHeaderHeight(newHeight);
            }
        };

        const handleMouseUp = () => {
            setIsResizing(false);
        };

        if (isResizing) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isResizing]);

    return (
        <div className="combined-playback-container" ref={containerRef}>
            <div
                className="combined-playback-header"
                style={{
                    height: `${headerHeight}vh`,
                    maxHeight: `${headerHeight}vh`
                }}
            >
                {/*<h2>Historical Records Playback</h2>*/}

                {/* Flight and Weather Controls - Side by Side */}
                <div className="controls-row">
                    {/* Flight Controls */}
                    <div className="control-section">
                        <h3>Flight Selector</h3>
                        <div className="flight-controls">
                            <input
                                type="text"
                                value={icao24}
                                onChange={(e) => setIcao24(e.target.value)}
                                placeholder="Enter ICAO24"
                                className="flight-input"
                            />
                            <button
                                onClick={fetchFlightData}
                                disabled={flightLoading}
                                className="btn btn-primary"
                            >
                                {flightLoading ? "Loading..." : "Load Flight"}
                            </button>
                            <button
                                onClick={clearFlightData}
                                disabled={flightData.length === 0}
                                className="btn btn-secondary"
                            >
                                Remove Flight
                            </button>
                            <button
                                onClick={exportFlightDataToCSV}
                                disabled={flightData.length === 0}
                                className="btn btn-secondary"
                            >
                                Export CSV
                            </button>
                        </div>
                        {flightError && <div className="error-message">Error: {flightError}</div>}
                    </div>

                    {/* Weather Controls */}
                    <div className="control-section">
                        <h3>Weather Radar Controls</h3>

                        <div className="flight-controls">
                            <input
                                type="datetime-local"
                                step="1800"
                                value={selectedTime}
                                onChange={(e) => setSelectedTime(roundToNearest30Minutes(e.target.value))}
                                className="flight-input"
                            />
                            <button
                                onClick={handleWeatherSubmit}
                                disabled={weatherLoading}
                                className="btn btn-primary"
                            >
                                {weatherLoading ? "Loading..." : "Load Precipitation"}
                            </button>

                            <button
                                onClick={handleWindSubmit}
                                disabled={weatherLoading}
                                className="btn btn-primary"
                            >
                                {weatherLoading ? "Loading..." : "Load Wind"}
                            </button>
                        </div>
                        {weatherLoading && <p>Loading weather tiles...</p>}
                        {weatherError && <div className="error-message">Error: {weatherError}</div>}
                    </div>
                </div>

                {/* Combined Playback Controls */}
                {hasData && (
                    <div className="control-section full-width">
                        <h3>Playback Controls</h3>
                        <div className="playback-controls">
                            <div className="playback-buttons">
                                <button onClick={handlePlayPause} className="btn btn-success">
                                    {isPlaying ? "⏸ Pause" : "▶ Play"}
                                </button>
                                <button onClick={handleReset} className="btn btn-secondary">
                                    ⏮ Reset
                                </button>
                                <select
                                    value={playbackSpeed}
                                    onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
                                    className="speed-select"
                                >
                                    <option value={2000}>0.5x Speed</option>
                                    <option value={1000}>1x Speed</option>
                                    <option value={500}>2x Speed</option>
                                    <option value={250}>4x Speed</option>
                                </select>
                                <span className="playback-counter">
                                    Frame {playbackIndex + 1} of {maxIndex + 1}
                                    {flightData.length > 0 && ` | Flight: ${playbackIndex + 1}/${flightData.length}`}
                                    {weatherTimestamps.length > 0 && ` | Weather: ${playbackIndex + 1}/${weatherTimestamps.length}`}
                                </span>
                            </div>
                            <input
                                type="range"
                                min="0"
                                max={maxIndex}
                                value={playbackIndex}
                                onChange={(e) => {
                                    setPlaybackIndex(parseInt(e.target.value));
                                    setIsPlaying(false);
                                }}
                                className="playback-slider"
                            />
                        </div>
                    </div>
                )}

                {/* Flight Info Panel */}
                {currentPoint && (
                    <div className="info-panel">
                        <div className="info-section">
                            <strong>Time:</strong> {formatTime(currentPoint.timestamp)}
                            <br />
                            <strong>Date:</strong> {formatDate(currentPoint.timestamp)}
                        </div>
                        <div className="info-section">
                            <strong>Altitude:</strong> {currentPoint.altitude?.toLocaleString() || 0}m
                            <br />
                            <strong>Position:</strong> {currentPoint.latitude.toFixed(4)}, {currentPoint.longitude.toFixed(4)}
                        </div>
                        <div className="info-section">
                            <strong>Temperature:</strong> {currentPoint.temperature_c?.toFixed(1) || 0}°C
                            <br />
                            <strong>Wind:</strong> {currentPoint.wind_speed_ms?.toFixed(1) || 0} m/s
                        </div>
                        <div className="info-section">
                            <strong>Precipitation:</strong> {currentPoint.weather_precipitation_type || "none"}
                            <br />
                            <strong>Risk:</strong>
                            <span
                                className="risk-indicator"
                                style={{ backgroundColor: getRiskColor(currentPoint.risk) }}
                            ></span>{" "}
                            {currentPoint.risk}
                        </div>
                    </div>
                )}

                {currentWeatherTimestamp && (
                    <div className="info-section" style={{ marginTop: "1rem", padding: "0.5rem", background: "#34495e", borderRadius: "4px" }}>
                        <strong>Weather Timestamp:</strong> {currentWeatherTimestamp}
                    </div>
                )}
            </div>

            {/* Resizer/Slider */}
            <div
                className={`resizer ${isResizing ? 'resizing' : ''}`}
                onMouseDown={handleMouseDown}
            />

            <div className="map-container">
                <MapContainer
                    center={[37.8, -96]}
                    zoom={4}
                    style={{ height: "100%", width: "100%" }}
                >
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution="&copy; OpenStreetMap contributors"
                    />

                    {/* Weather tiles layer */}
                    {currentTiles && <WeatherTiles tilesData={currentTiles} />}

                    {/* Flight path and aircraft */}
                    {flightData.length > 0 && <AutoFitBounds positions={flightData} />}

                    {pathUpToNow.length > 1 && (
                        <Polyline
                            positions={pathUpToNow}
                            color="#3498db"
                            weight={3}
                            opacity={0.9}
                        />
                    )}

                    {currentPoint && (
                        <Marker
                            key="aircraft-marker"
                            position={[currentPoint.latitude, currentPoint.longitude]}
                            icon={createAircraftIcon(heading, getRiskColor(currentPoint.risk))}
                        >
                            <Popup>
                                <div className="flight-popup">
                                    <strong>ICAO24:</strong> {icao24}
                                    <br />
                                    <strong>Time:</strong> {formatTime(currentPoint.timestamp)}
                                    <br />
                                    <strong>Altitude:</strong> {currentPoint.altitude?.toLocaleString() || 0}m
                                    <br />
                                    <strong>Temp:</strong> {currentPoint.temperature_c?.toFixed(1)}°C
                                    <br />
                                    <strong>Wind:</strong> {currentPoint.wind_speed_ms?.toFixed(1)} m/s
                                    <br />
                                    <strong>Precipitation:</strong> {currentPoint.weather_precipitation_type}
                                    <br />
                                    <strong>Risk Score:</strong> {currentPoint.risk}
                                </div>
                            </Popup>
                        </Marker>
                    )}
                </MapContainer>
            </div>
            <ChatBot
                onTimeStampchat={(timestamp, typeOfWeather="precipitation", plane=null) => {
                // Update the input first
                if (typeOfWeather === "precipitation"){
                    setSelectedTime(timestamp);
                    handleChatBotWeatherSubmit(timestamp);
                }
                else if (typeOfWeather === "wind"){
                    handleChatBotWindSubmit(timestamp)
                }

                if (plane){
                    setIcao24(plane);
                    console.log("submitted")
                    fetchFlightData();
                }
            }}
            />
        </div>
    );
}