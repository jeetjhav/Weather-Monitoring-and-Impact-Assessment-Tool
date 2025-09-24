import { useState } from "react";
import "./filter-drawer.css";

export default function FilterDrawer({ onApply }) {
  const [open, setOpen] = useState(false);
  const [date, setDate]   = useState("");
  const [time, setTime]   = useState("");
  const [flight, setFlight] = useState("");

  const apply = () => {
    onApply?.({ date, time, flight });
    setOpen(false);
  };

  const reset = () => {
    setDate(""); setTime(""); setFlight("");
    onApply?.({ date: "", time: "", flight: "" });
  };

  return (
    <>
      {/* Floating action button */}
      <button
        className="filter-fab"
        aria-label="Open filters"
        onClick={() => setOpen(true)}
      >
        +
      </button>

      {/* Right drawer */}
      <div className={`filter-drawer ${open ? "open" : ""}`} role="dialog" aria-modal="true">
        <div className="filter-header">
          <span>Records Filter</span>
          <button className="filter-close" onClick={() => setOpen(false)}>✕</button>
        </div>

        <div className="filter-body">
          <label>
            <div className="filter-label">Date</div>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          <label>
            <div className="filter-label">Time</div>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>

          <label>
            <div className="filter-label">Flight #</div>
            <input
              type="text"
              placeholder="e.g. EJA123"
              value={flight}
              onChange={(e) => setFlight(e.target.value)}
            />
          </label>
        </div>

        <div className="filter-footer">
          <button className="btn" onClick={reset}>Reset</button>
          <button className="btn primary" onClick={apply}>Apply</button>
        </div>
      </div>

      {/* click-away backdrop */}
      {open && <div className="filter-backdrop" onClick={() => setOpen(false)} />}
    </>
  );
}
