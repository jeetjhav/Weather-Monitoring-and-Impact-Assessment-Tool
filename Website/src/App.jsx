// Website/src/App.jsx
import { useState } from "react";
import "./App.css";
import NavBar from "./Nav.jsx";
import MyMap from "./Map.jsx";
import FilterDrawer from "./components/FilterDrawer.jsx";
import PlaneCardsDrawer from "./components/PlaneCardsDrawer.jsx";

export default function App() {
  const [filters, setFilters] = useState({ date: "", time: "", icao24: "" });
  const [showPlaneCards, setShowPlaneCards] = useState(false);
  const [targetIcao24, setTargetIcao24] = useState("");

  const handleTodayDateSelected = (isToday, icao24) => {
    setShowPlaneCards(isToday);
    setTargetIcao24(icao24 || "");
  };

  return (
    <div className="App">
      <NavBar />
      <MyMap filters={filters} />
      <FilterDrawer 
        onApply={(f) => setFilters(f)} 
        onTodayDateSelected={handleTodayDateSelected}
      />
      <PlaneCardsDrawer 
        isOpen={showPlaneCards} 
        onClose={() => setShowPlaneCards(false)}
        targetIcao24={targetIcao24}
      />
    </div>
  );
}









