function getLengthMessage(status) {
  if (status === "over") {
    return "Warning: The recommended resume length is under 700 words.";
  }
  if (status === "under") {
    return "Tip: Resume content is currently below 300 words.";
  }
  return "Great: Resume length is within the recommended range (300-700 words).";
}

export default function AnalyticsPanel({ analytics, lengthStatus, duplicateSkills }) {
  return (
    <section className="panel-card analytics-panel">
      <h2>Resume Content Analysis</h2>
      <ul>
        <li>
          <span>Words</span>
          <strong>{analytics.words}</strong>
        </li>
        <li>
          <span>Characters</span>
          <strong>{analytics.characters}</strong>
        </li>
        <li>
          <span>Letters (Including Spaces)</span>
          <strong>{analytics.lettersIncludingSpaces}</strong>
        </li>
        <li>
          <span>Paragraphs</span>
          <strong>{analytics.paragraphs}</strong>
        </li>
        <li>
          <span>Estimated Reading Time</span>
          <strong>{analytics.estimatedReadingTimeMinutes} minute(s)</strong>
        </li>
      </ul>

      <p className={`hint ${lengthStatus === "over" ? "warning" : ""}`}>{getLengthMessage(lengthStatus)}</p>

      {duplicateSkills.length > 0 && (
        <div className="warning-block">
          {duplicateSkills.map((skill) => (
            <p key={skill}>Duplicate skill detected: {skill}</p>
          ))}
        </div>
      )}
    </section>
  );
}
