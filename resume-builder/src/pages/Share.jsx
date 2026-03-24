import { Link } from "react-router-dom";

export default function Share() {
  return (
    <section className="panel-card">
      <h2>Share Resume</h2>
      <p className="hint">Email and WhatsApp sharing is available inside Builder page actions.</p>
      <Link className="nav-link-btn" to="/builder">
        Go To Builder
      </Link>
    </section>
  );
}
