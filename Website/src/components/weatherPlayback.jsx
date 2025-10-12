import React, { useState, useEffect, useRef } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export default function App() {
  const [TIMESTAMPS, setTIMESTAMPS] = useState([]);
  const [tilesData, setTilesData] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedTime, setSelectedTime] = useState("");
  const intervalRef = useRef(null);

  const parseTimestamp = (str) => {
    const year = parseInt(str.slice(0, 4));
    const month = parseInt(str.slice(4, 6)) - 1;
    const day = parseInt(str.slice(6, 8));
    const hour = parseInt(str.slice(9, 11));
    const minute = parseInt(str.slice(11, 13));
    return new Date(year, month, day, hour, minute);
  };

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

  const generateNextTimestamps = (baseTimestamp) => {
    const result = [];
    const base = parseTimestamp(baseTimestamp);
    for (let i = 0; i < 10; i++) {
      const next = new Date(base.getTime() + i * 30 * 60 * 1000);
      result.push(formatTimestamp(next));
    }
    return result;
  };

  const fetchAllTiles = async (timestamps) => {
    try {
      setLoading(true);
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
      setError("");
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % TIMESTAMPS.length);
      }, 1500);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isPlaying, TIMESTAMPS]);

  const handlePlayPause = () => setIsPlaying((prev) => !prev);

  const handleSubmit = () => {
    if (!selectedTime) return alert("Please select a date and time first!");
    const baseTimestamp = selectedTime.replace(/[-:]/g, "").slice(0, 13);
    const newTimestamps = generateNextTimestamps(baseTimestamp);
    setTIMESTAMPS(newTimestamps);
    fetchAllTiles(newTimestamps);
    setIsPlaying(false);
    setCurrentIndex(0);
  };

  const currentTimestamp = TIMESTAMPS[currentIndex];
  const currentTiles = tilesData ? tilesData[currentTimestamp] : null;

  return (
    <div>
      <div style={{ padding: "1rem", background: "#eee" }}>
        <h1>Weather Tile Playback</h1>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <input
            type="datetime-local"
            step="1800"
            onChange={(e) => setSelectedTime(e.target.value)}
          />
          <button onClick={handleSubmit}>Load Tiles</button>
          <button onClick={handlePlayPause} disabled={!tilesData || loading}>
            {isPlaying ? "Pause" : "Play"}
          </button>
        </div>

        {currentTimestamp && <p>Current timestamp: {currentTimestamp}</p>}
        {loading && <p>Loading tiles...</p>}
        {error && <p style={{ color: "red" }}>Error: {error}</p>}
      </div>

      <MapContainer
        center={[37.8, -96]}
        zoom={2}
        minZoom={3}
        maxZoom={5}
        style={{ height: "90vh", width: "100%" }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
        />
        {currentTiles && (
          <WeatherTiles key={currentTimestamp} tilesData={currentTiles} />
        )}
      </MapContainer>
    </div>
  );
}

function WeatherTiles({ tilesData }) {
  const map = useMap();
  const { tiles } = tilesData;

  useEffect(() => {
    if (!tiles || tiles.length === 0) return;
    const overlays = [];

    tiles.forEach((tile) => {
      const { x, y, zoom, url } = tile;
      const nw = tile2latlng(x, y, zoom);
      const se = tile2latlng(x + 1, y + 1, zoom);
      const overlay = L.imageOverlay(url, [nw, se]).addTo(map);
      overlays.push(overlay);
    });

    const xs = tiles.map((t) => t.x);
    const ys = tiles.map((t) => t.y);
    const z = tiles[0].zoom;
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const nw = tile2latlng(minX, minY, z);
    const se = tile2latlng(maxX + 1, maxY + 1, z);
    map.fitBounds([nw, se]);

    return () => overlays.forEach((o) => map.removeLayer(o));
  }, [tiles, map]);

  return null;
}

function tile2latlng(x, y, z) {
  const n = Math.pow(2, z);
  const lon_deg = (x / n) * 360 - 180;
  const lat_rad = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n)));
  const lat_deg = (lat_rad * 180) / Math.PI;
  return [lat_deg, lon_deg];
}

