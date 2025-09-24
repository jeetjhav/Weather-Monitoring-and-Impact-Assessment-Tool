// Website/src/App.jsx
import { useState } from "react";
import "./App.css";
import NavBar from "./Nav.jsx";
import MyMap from "./Map.jsx";
import FilterDrawer from "./components/FilterDrawer.jsx"; 

export default function App() {
  const [filters, setFilters] = useState({ date: "", time: "", flight: "" });

  return (
    <div className="App">
      <NavBar />
      <MyMap filters={filters} />
      <FilterDrawer onApply={(f) => setFilters(f)} />
    </div>
  );
}









