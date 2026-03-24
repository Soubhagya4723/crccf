import { Link } from "react-router-dom";

export default function Preview() {
  return (
    <section className="panel-card">
      <h2>Live Preview</h2>
      <p className="hint">Resume preview is available inside Builder page.</p>
      <Link className="nav-link-btn" to="/builder">
        Go To Builder
      </Link>
    </section>
  );
}
