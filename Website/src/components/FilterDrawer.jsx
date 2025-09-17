import React, { useState, useRef, useEffect } from "react";
import "./filter-drawer.css"; 

const FilterDrawer = ({ onApply }) => {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [flight, setFlight] = useState("");
  const firstFieldRef = useRef(null);

  useEffect(() => {
    if (open && firstFieldRef.current) {
      firstFieldRef.current.focus();
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const reset = () => {
    setDate("");
    setTime("");
    setFlight("");
  };

  const apply = () => {
    onApply?.({ date, time, flight });
    setOpen(false);
  };

  return (
    <>
      <button className="filter-fab" onClick={() => setOpen(true)}>+</button>
      {open && <div className="filter-backdrop" onClick={() => setOpen(false)} />}
      <aside className={`filter-drawer ${open ? "open" : ""}`}>
        <div className="filter-header">
          <h2>Records Filter</h2>
          <button className="icon-btn" onClick={() => setOpen(false)}>×</button>
        </div>

        <div className="filter-body">
          <label className="field">
            <span>Date</span>
            <input
              ref={firstFieldRef}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Time</span>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Flight #</span>
            <input
              type="text"
              inputMode="numeric"
              value={flight}
              onChange={(e) => setFlight(e.target.value)}
            />
          </label>
        </div>

        <div className="filter-footer">
          <button className="btn btn-secondary" onClick={reset}>Reset</button>
          <button className="btn btn-primary" onClick={apply}>Apply</button>
        </div>
      </aside>
    </>
  );
};

export default FilterDrawer;
