import { useState } from "react";
import "./filter-drawer.css";

export default function FilterDrawer({ onApply, onTodayDateSelected }) {
  const [open, setOpen] = useState(false);
  const [selectedSection, setSelectedSection] = useState("realtime");
  
  const [realtimeIcao24, setRealtimeIcao24] = useState("");
  const [riskZone, setRiskZone] = useState("all");
  
  const [historicalDate, setHistoricalDate] = useState("");
  const [historicalTime, setHistoricalTime] = useState("");
  const [historicalIcao24, setHistoricalIcao24] = useState("");

  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const apply = () => {
    if (selectedSection === "realtime") {
      onTodayDateSelected?.(true, realtimeIcao24, riskZone);
    } else {
      onTodayDateSelected?.(false, "", "all");
    }
    setOpen(false);
  };

  const reset = () => {
    setRealtimeIcao24("");
    setRiskZone("all");
    setHistoricalDate("");
    setHistoricalTime("");
    setHistoricalIcao24("");
    setSelectedSection("realtime");
    onTodayDateSelected?.(false, "", "all");
  };

  return (
    <>
      <div className={`filter-drawer ${open ? "open" : ""}`} role="dialog" aria-modal="true">
        <div className="filter-header">
          <span>Records Filter</span>
          <button className="filter-close" onClick={() => setOpen(false)}>✕</button>
        </div>

        <div className="filter-body">
          <div 
            className={`filter-section ${selectedSection === "realtime" ? "selected" : ""}`}
            onClick={() => setSelectedSection("realtime")}
          >
            <div className="section-header">Real-Time Plane Data</div>
            <div className="section-content">
              <label>
                <div className="filter-label">Callsign / ICAO 24 #</div>
                <input
                  type="text"
                  placeholder="e.g. EJA123 or a1b2c3"
                  value={realtimeIcao24}
                  onChange={(e) => setRealtimeIcao24(e.target.value)}
                  disabled={selectedSection !== "realtime"}
                />
              </label>

              <label>
                <div className="filter-label">Risk Zone</div>
                <select
                  value={riskZone}
                  onChange={(e) => setRiskZone(e.target.value)}
                  disabled={selectedSection !== "realtime"}
                >
                  <option value="all">All</option>
                  <option value="green">Green (Low/No Risk)</option>
                  <option value="yellow">Yellow (Medium Risk)</option>
                  <option value="orange">Orange (High/Medium Risk)</option>
                  <option value="red">Red (High Risk)</option>
                </select>
              </label>
            </div>
          </div>

          <div className="section-divider"></div>

          <div 
            className={`filter-section ${selectedSection === "historical" ? "selected" : ""}`}
            onClick={() => setSelectedSection("historical")}
          >
            <div className="section-header">Historical Plane Data</div>
            <div className="section-content">
              <label>
                <div className="filter-label">Date</div>
                <input 
                  type="date" 
                  value={historicalDate} 
                  onChange={(e) => setHistoricalDate(e.target.value)} 
                  disabled={selectedSection !== "historical"}
                />
              </label>

              <label>
                <div className="filter-label">Time</div>
                <input 
                  type="time" 
                  value={historicalTime} 
                  onChange={(e) => setHistoricalTime(e.target.value)} 
                  disabled={selectedSection !== "historical"}
                />
              </label>

              <label>
                <div className="filter-label">Callsign / ICAO 24 #</div>
                <input
                  type="text"
                  placeholder="e.g. EJA123 or a1b2c3"
                  value={historicalIcao24}
                  onChange={(e) => setHistoricalIcao24(e.target.value)}
                  disabled={selectedSection !== "historical"}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="filter-footer">
          <button className="btn" onClick={reset}>Reset</button>
          <button className="btn primary" onClick={apply}>Apply</button>
        </div>
      </div>

      <button
        className={`filter-fab ${open ? "hidden" : ""}`}
        aria-label="Open filters"
        onClick={() => setOpen(true)}
      >
        +
      </button>

      {open && <div className="filter-backdrop" onClick={() => setOpen(false)} />}
    </>
  );
}
