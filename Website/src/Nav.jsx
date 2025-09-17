import { Color } from "maplibre-gl";
import "./Nav.css";

export default function NavBar() {
  return (
    <>
      <nav className="nav">
        <div className="page-title">
          Net
          <span style={{ color: "gray" }}>Jets</span>
        </div>
      </nav>
    </>
  );
}
