// Website/src/App.jsx
import { useState, useRef } from "react";
import "./App.css";
import NavBar from "./Nav.jsx";
import MyMap from "./Map.jsx";
import FilterDrawer from "./components/FilterDrawer.jsx";
import PlaneCardsDrawer from "./components/PlaneCardsDrawer.jsx";
import WeatherPlayBack from "./components/weatherPlayback.jsx";
import HistoricalFlightPlayback from "./components/HistoricalFlightsPlayback.jsx";
import HistoricalRecordsPlayback from "./components/HistoricalRecordsPlayback.jsx"

export default function App() {
  const [filters, setFilters] = useState({ date: "", time: "", icao24: "" });
  const [showPlaneCards, setShowPlaneCards] = useState(false);
  const [targetIcao24, setTargetIcao24] = useState("");
  const [riskZone, setRiskZone] = useState("all");
  const [planesData, setPlanesData] = useState([]);
  const [activePage, setActivePage] = useState("map");
  const [menuOpen, setMenuOpen] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);
  
  const zoomToPlaneRef = useRef(null);

  const handlePlanesUpdate = (planes) => {
    setPlanesData(planes);
  };

  const handleTodayDateSelected = (isToday, icao24, riskZoneFilter) => {
    setShowPlaneCards(isToday);
    setTargetIcao24(icao24 || "");
    setRiskZone(riskZoneFilter || "all");
    setIsFiltering(isToday && (icao24 || riskZoneFilter !== "all"));
  };

  const handlePlaneCardsClose = () => {
    setShowPlaneCards(false);
    setIsFiltering(false);
  };

  const handlePlaneCardClick = (icao24) => {
    if (zoomToPlaneRef.current) {
      zoomToPlaneRef.current(icao24);
    } else {
      console.error("zoomToPlane function not available");
    }
  };

  const handlePageChange = (page) => {
    setActivePage(page);
    setMenuOpen(false);
  };

  return (
    <div className="App">
      {/* adding hamburger menu to navbar for changing screens */}
      <NavBar 
        onMenuToggle={() => setMenuOpen(!menuOpen)} 
        menuOpen={menuOpen}
      />

      <div className={`navigation-menu ${menuOpen ? 'open' : ''}`}>
        <div className="menu-header">
          <h3>Navigation</h3>
          <button 
            className="close-menu-button" 
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            ×
          </button>
        </div>

        <div className="menu-section">
          <button
              className={`nav-menu-button ${activePage === "map" ? "active" : ""}`}
              onClick={() => handlePageChange("map")}
          >
            Map View
          </button>
          <button
              className={`nav-menu-button ${activePage === "weather" ? "active" : ""}`}
              onClick={() => handlePageChange("weather")}
          >
            Weather Playback [TEST ONLY]
          </button>
          <button
              className={`nav-menu-button ${activePage === "historical" ? "active" : ""}`}
              onClick={() => handlePageChange("historical")}
          >
            Historical Flight [TEST ONLY]
          </button>
          <button
              className={`nav-menu-button ${activePage === "combined" ? "active" : ""}`}
              onClick={() => handlePageChange("combined")}
          >
            Historical Records
          </button>
        </div>
      </div>

      {activePage === "map" ? (
        <>
          <MyMap 
            filters={filters} 
            onZoomToPlane={zoomToPlaneRef}
            onPlanesUpdate={handlePlanesUpdate}
            filterIcao24={isFiltering ? targetIcao24 : ""}
            filterRiskZone={isFiltering ? riskZone : "all"}
          />
          <FilterDrawer 
            onApply={(f) => setFilters(f)} 
            onTodayDateSelected={handleTodayDateSelected}
          />
          <PlaneCardsDrawer 
            isOpen={showPlaneCards} 
            onClose={handlePlaneCardsClose}
            targetIcao24={targetIcao24}
            riskZone={riskZone}
            planesData={planesData}
            onPlaneCardClick={handlePlaneCardClick}
          />
        </>
      ) : activePage === "weather" ? (
          <WeatherPlayBack />
      ) : activePage === "historical" ? (
          <HistoricalFlightPlayback />
      ) : activePage === "combined" ? (
          <HistoricalRecordsPlayback />
      ) : null}
    </div>
  );
}