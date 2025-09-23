import { Color } from "maplibre-gl";
import "./Nav.css";

export default function NavBar() {
  return (
    <>
      <nav className="nav">
        <div className="page-title">
          <span className="first-word">Net</span>
          <span className="second-word">Jets</span> Weather Monitoring and
          Impact Assessment
        </div>
      </nav>
    </>
  );
}
