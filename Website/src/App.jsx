// Website/src/App.jsx
import { useState, useRef } from "react";
import "./App.css";
import NavBar from "./Nav.jsx";
import MyMap from "./Map.jsx";
import FilterDrawer from "./components/FilterDrawer.jsx";
import PlaneCardsDrawer from "./components/PlaneCardsDrawer.jsx";
import WeatherPlayBack from "./components/weatherPlayback.jsx";

export default function App() {
  const [filters, setFilters] = useState({ date: "", time: "", icao24: "" });
  const [showPlaneCards, setShowPlaneCards] = useState(false);
  const [targetIcao24, setTargetIcao24] = useState("");
  const [riskZone, setRiskZone] = useState("all");
  const [planesData, setPlanesData] = useState([]);
  const [activePage, setActivePage] = useState("map");
  
  const zoomToPlaneRef = useRef(null);

  const handlePlanesUpdate = (planes) => {
    setPlanesData(planes);
  };

  const handleTodayDateSelected = (isToday, icao24, riskZoneFilter) => {
    setShowPlaneCards(isToday);
    setTargetIcao24(icao24 || "");
    setRiskZone(riskZoneFilter || "all");
  };

  const handlePlaneCardClick = (icao24) => {
    if (zoomToPlaneRef.current) {
      zoomToPlaneRef.current(icao24);
    } else {
      console.error("zoomToPlane function not available");
    }
  };

  return (
    <div className="App">
      <NavBar />
      <MyMap 
        filters={filters} 
        onZoomToPlane={zoomToPlaneRef}
        onPlanesUpdate={handlePlanesUpdate}
      />
      <FilterDrawer 
        onApply={(f) => setFilters(f)} 
        onTodayDateSelected={handleTodayDateSelected}
      />
      <PlaneCardsDrawer 
        isOpen={showPlaneCards} 
        onClose={() => setShowPlaneCards(false)}
        targetIcao24={targetIcao24}
        riskZone={riskZone}
        planesData={planesData}
        onPlaneCardClick={handlePlaneCardClick}
      />

      <div style={{ padding: "1rem", background: "#eee", display: "flex", gap: "1rem" }}>
        <button onClick={() => setActivePage("map")}>Map View</button>
        <button onClick={() => setActivePage("weather")}>Weather Playback</button>
      </div>

      {activePage === "map" ? (
        <>
          <MyMap filters={filters} onZoomToPlane={zoomToPlaneRef} />
          <FilterDrawer 
            onApply={(f) => setFilters(f)} 
            onTodayDateSelected={handleTodayDateSelected}
          />
          <PlaneCardsDrawer 
            isOpen={showPlaneCards} 
            onClose={() => setShowPlaneCards(false)}
            targetIcao24={targetIcao24}
            onPlaneCardClick={handlePlaneCardClick}
          />
        </>

      ) : 
      //Weather play back component
      (
        <WeatherPlayBack />
      )
      }

    </div>
  );
}

