import "./Nav.css";

export default function NavBar({ onMenuToggle, menuOpen }) {
  return (
    <nav className="nav">
      <div className="page-title">
        <span className="first-word">Net</span>
        <span className="second-word">Jets</span> Weather Monitoring and
        Impact Assessment
      </div>
      
      {/* hamburger button on the navbar */}
      <button 
        className="hamburger-button" 
        onClick={onMenuToggle}
        aria-label="Toggle menu"
      >
        <div className={`hamburger-icon ${menuOpen ? 'open' : ''}`}>
          <span></span>
          <span></span>
          <span></span>
        </div>
      </button>
    </nav>
  );
}

