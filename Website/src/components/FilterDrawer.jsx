import { useState } from "react";
import "./filter-drawer.css";

export default function FilterDrawer({ onApply, onTodayDateSelected }) {
  const [open, setOpen] = useState(false);
  const [realtimeIcao24, setRealtimeIcao24] = useState("");
  const [riskZone, setRiskZone] = useState("all");

  const apply = () => {
    onTodayDateSelected?.(true, realtimeIcao24, riskZone);
    setOpen(false);
  };

  const reset = () => {
    setRealtimeIcao24("");
    setRiskZone("all");
    onTodayDateSelected?.(false, "", "all");
  };

  return (
    <>
      <div className={`filter-drawer ${open ? "open" : ""}`} role="dialog" aria-modal="true">
        <div className="filter-header">
          <span>Filter Active Flights</span>
          <button className="filter-close" onClick={() => setOpen(false)}>✕</button>
        </div>

        <div className="filter-body">
          <div className="filter-section selected">
            <div className="section-content">
              <label>
                <div className="filter-label">Callsign / ICAO 24 #</div>
                <input
                  type="text"
                  placeholder="e.g. EJA123 or a1b2c3"
                  value={realtimeIcao24}
                  onChange={(e) => setRealtimeIcao24(e.target.value)}
                />
              </label>

              <label>
                <div className="filter-label">Route Risk</div>
                <select
                  value={riskZone}
                  onChange={(e) => setRiskZone(e.target.value)}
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
