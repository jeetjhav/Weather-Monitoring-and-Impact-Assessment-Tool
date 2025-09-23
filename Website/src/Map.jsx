import "./Map.css";
import { useEffect, useLayoutEffect, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export default function MyMap({ filters = {} }) {
  const [isOpen, setIsOpen] = useState(false);
  const [mapType, setMapType] = useState("satellite");
  const { date, time, flight } = filters;
  const hasAny = Boolean(date || time || flight);

  {
    /* Function for using leaflet map */
  }
  useEffect(() => {
    const map = L.map("map").setView([37.8, -96], 4);

    {
      /* URL's per map type */
    }
    const tileUrls = {
      satellite:
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      weather: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      zone: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    };

    {
      /* Adding trademark to bottom right of map */
    }
    const tileLayer = L.tileLayer(tileUrls[mapType], {
      attribution:
        mapType === "satellite"
          ? '&copy; <a href="https://www.arcgis.com/">ESRI</a>'
          : '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
    }).addTo(map);

    return () => {
      map.remove(); // Clear previous map instance
    };
  }, [mapType]); // Function takes map type as dependency

  return (
    <>
      <div className="map-container">
        <div id="map"></div>

        {/* Buttons for selecting map type */}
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
            className={`map-type-button ${
              mapType === "weather" ? "active" : ""
            }`}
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

        {/* Overlay for active filters */}
        <div className="map-overlay">
          <div className="overlay-title">Active Filters</div>
          {!hasAny ? (
            <div className="overlay-empty">No filters applied</div>
          ) : (
            <ul className="overlay-list">
              {date && (
                <li>
                  <strong>Date:</strong> {date}
                </li>
              )}
              {time && (
                <li>
                  <strong>Time:</strong> {time}
                </li>
              )}
              {flight && (
                <li>
                  <strong>Flight #:</strong> {flight}
                </li>
              )}
            </ul>
          )}
        </div>

        {/* Pull out Atlas */}
        <div className={`atlas ${isOpen ? "open" : ""}`}>
          <div className="atlas-content">
            <div className="atlas-title">Atlas</div>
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
    </>
  );
}
