import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="builder-shell">
      <header className="navbar">
        <div>
          <p className="eyebrow">Dynamic Resume Builder</p>
          <h1>CRCCF Resume Studio</h1>
          <p className="muted-text">Build, analyze, share, and manage resumes with backend controls.</p>
        </div>
      </header>

      <section className="panel-card">
        <h2>Get Started</h2>
        <p className="hint">Choose your workspace.</p>
        <div className="action-grid">
          <Link className="nav-link-btn" to="/builder">
            Open Builder
          </Link>
          <Link className="nav-link-btn" to="/admin">
            Open Admin Panel
          </Link>
        </div>
      </section>
    </div>
  );
}
