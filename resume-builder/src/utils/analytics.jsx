export function buildResumeText(resume) {
  const basicsText = Object.values(resume.basics || {})
    .filter(Boolean)
    .join("\n");

  const skillsText = (resume.skills || []).join("\n");

  const experienceText = (resume.experience || [])
    .map((entry) =>
      [entry.role, entry.company, entry.location, entry.startDate, entry.endDate, entry.description]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n\n");

  const educationText = (resume.education || [])
    .map((entry) =>
      [
        entry.degree,
        entry.institution,
        entry.location,
        entry.startDate,
        entry.endDate,
        entry.description,
      ]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n\n");

  const projectsText = (resume.projects || [])
    .map((entry) => [entry.name, entry.link, entry.techStack, entry.description].filter(Boolean).join("\n"))
    .join("\n\n");

  return [basicsText, resume.summary, skillsText, experienceText, educationText, projectsText]
    .filter(Boolean)
    .join("\n\n")
    .trim();
}

export function getResumeAnalytics(text) {
  const safeText = text || "";
  const wordMatches = safeText.match(/\b[\w'-]+\b/g) || [];
  const words = wordMatches.length;
  const characters = safeText.replace(/\s+/g, "").length;
  const lettersIncludingSpaces = safeText.length;

  const paragraphCount = safeText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean).length;

  return {
    words,
    characters,
    lettersIncludingSpaces,
    paragraphs: paragraphCount,
    estimatedReadingTimeMinutes: words === 0 ? 0 : Math.max(1, Math.ceil(words / 200)),
  };
}

export function getResumeLengthStatus(words) {
  if (words > 700) {
    return "over";
  }
  if (words < 300) {
    return "under";
  }
  return "ideal";
}
