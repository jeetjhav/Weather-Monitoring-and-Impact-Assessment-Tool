import { useState } from "react";
import "./filter-drawer.css";

export default function FilterDrawer({ onApply, onTodayDateSelected }) {
  const [open, setOpen] = useState(false);
  const [date, setDate]   = useState("");
  const [time, setTime]   = useState("");
  const [icao24, setIcao24] = useState("");

  // Helper function to get today's date in YYYY-MM-DD format (local timezone)
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const apply = () => {
    // Check if the selected date is today's date when Apply is clicked
    const todayDate = getTodayDate();
    const isToday = date === todayDate;
    
    onApply?.({ date, time, icao24 });
    onTodayDateSelected?.(isToday, icao24); // Pass both isToday and icao24
    setOpen(false);
  };

  const reset = () => {
    setDate(""); setTime(""); setIcao24("");
    onApply?.({ date: "", time: "", icao24: "" });
    onTodayDateSelected?.(false, ""); // Close plane cards drawer when resetting
  };

  return (
    <>
      {/* Right drawer */}
      <div className={`filter-drawer ${open ? "open" : ""}`} role="dialog" aria-modal="true">
        <div className="filter-header">
          <span>Records Filter</span>
          <button className="filter-close" onClick={() => setOpen(false)}>✕</button>
        </div>

        <div className="filter-body">
          <label>
            <div className="filter-label">
              Date 
              <button 
                type="button" 
                onClick={() => setDate(getTodayDate())} 
                style={{marginLeft: '8px', fontSize: '12px', padding: '2px 6px', background: '#333', color: '#e0e0e0', border: '1px solid #555', borderRadius: '3px', cursor: 'pointer'}}
              >
                Today
              </button>
            </div>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          <label>
            <div className="filter-label">Time</div>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>

          <label>
            <div className="filter-label">ICAO 24 #</div>
            <input
              type="text"
              placeholder="e.g. a1b2c3"
              value={icao24}
              onChange={(e) => setIcao24(e.target.value)}
            />
          </label>
        </div>

        <div className="filter-footer">
          <button className="btn" onClick={reset}>Reset</button>
          <button className="btn primary" onClick={apply}>Apply</button>
        </div>
      </div>

      {/* Floating action button */}
      <button
        className={`filter-fab ${open ? "hidden" : ""}`}
        aria-label="Open filters"
        onClick={() => setOpen(true)}
      >
        +
      </button>

      {/* click-away backdrop */}
      {open && <div className="filter-backdrop" onClick={() => setOpen(false)} />}
    </>
  );
}
