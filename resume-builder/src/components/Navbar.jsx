export default function Navbar({ resumeId }) {
  return (
    <header className="navbar">
      <div>
        <p className="eyebrow">Dynamic Resume Builder</p>
        <h1>CRCCF Resume Studio</h1>
        <p className="muted-text">Resume ID: {resumeId}</p>
      </div>
    </header>
  );
}
