import { useState } from "react";
import "./App.css";
import NavBar from "./Nav.jsx";
import MyMap from "./Map.jsx";
import FilterDrawer from "./components/FilterDrawer";

export default function App() {
  const [filters, setFilters] = useState({ date: "", time: "", flight: "" });

  const handleApplyFilters = (f) => {
    setFilters(f);
    console.log("Filters applied:", f);
  };

  return (
    <div className="App">
      <NavBar />
      {/* pass filters to the map (optional but useful) */}
      <MyMap filters={filters} />
      <FilterDrawer onApply={handleApplyFilters} />
    </div>
  );
}
