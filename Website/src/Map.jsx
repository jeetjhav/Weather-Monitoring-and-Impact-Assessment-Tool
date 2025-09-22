import "./Map.css";
import { useEffect, useLayoutEffect, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export default function MyMap({ filters = {} }) {
  const [isOpen, setIsOpen] = useState(false);
  const { date, time, flight } = filters;
  const hasAny = Boolean(date || time || flight);

  {
    /* Function to create map */
  }
  useEffect(() => {
    const map = L.map("map").setView([37.8, -96], 4);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
    }).addTo(map);

    return () => {
      map.remove();
    };
  }, []);

  return (
    <>
      <div className="map-container">
        {/* Map div */}
        <div id="map"></div>

        {/* Example overlay UI (top-left): shows active filters */}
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

        {/* Collapsable Atlas */}
        <div className={`mini-atlas ${isOpen ? "open" : ""}`}>
          {/* Button to toggle the Atlas */}
          <button className="toggle-atlas" onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? "‹" : "›"}
          </button>
        </div>
      </div>
    </>
  );
}
