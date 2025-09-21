import "./Map.css";

export default function MyMap({ filters = {} }) {
  const { date, time, flight } = filters;

  const hasAny = Boolean(date || time || flight);

  return (
    <>
      <div className="map-container">
        {/* Static image */}
        <img src="/us-map.gif" alt="image of U.S. map" />

        {/* Example overlay UI (top-left): shows active filters */}
        <div className="map-overlay">
          <div className="overlay-title">Active Filters</div>
          {!hasAny ? (
            <div className="overlay-empty">No filters applied</div>
          ) : (
            <ul className="overlay-list">
              {date && <li><strong>Date:</strong> {date}</li>}
              {time && <li><strong>Time:</strong> {time}</li>}
              {flight && <li><strong>Flight #:</strong> {flight}</li>}
            </ul>
          )}
        </div>

        {/* Existing Atlas box as a sample layer */}
        <div className="atlas">
          <div>Atlas</div>
        </div>
      </div>
    </>
  );
}

import "./Map.css";

export default function MyMap({ filters = {} }) {
  const { date, time, flight } = filters;

  const hasAny = Boolean(date || time || flight);

  return (
    <>
      <div className="map-container">
        {/* Static image for now */}
        <img src="/us-map.gif" alt="image of U.S. map" />

        {/* Example overlay UI (top-left): shows active filters */}
        <div className="map-overlay">
          <div className="overlay-title">Active Filters</div>
          {!hasAny ? (
            <div className="overlay-empty">No filters applied</div>
          ) : (
            <ul className="overlay-list">
              {date && (
                <li>
                  <strong>Date:</strong> {date}
                </li>
              )}
              {time && (
                <li>
                  <strong>Time:</strong> {time}
                </li>
              )}
              {flight && (
                <li>
                  <strong>Flight #:</strong> {flight}
                </li>
              )}
            </ul>
          )}
        </div>

        {/* Keep your existing Atlas box as a sample layer */}
        <div className="atlas">
          <div className="atlas-row">
            <div className="high-risk"></div>
            <span>High Risk</span>
          </div>
          <div className="atlas-row">
            <div className="med-risk"></div>
            <span>Medium Risk</span>
          </div>
          <div className="atlas-row">
            <div className="low-risk"></div>
            <span>Low / No Risk</span>
          </div>
        </div>
      </div>
    </>
  );
}
