function extractResumePayload(body) {
  return body?.resume || body || {};
}

function buildPassword(fullName, dob) {
  const name = String(fullName || "User").replace(/\s+/g, "");
  const safeDob = String(dob || "DOB");
  return `${name}-${safeDob}`;
}

function resumeToText(resume) {
  const basics = Object.values(resume?.basics || {}).join(" ");
  const sections = [resume?.summary || ""];

  ["skills", "experience", "education", "projects"].forEach((section) => {
    const value = resume?.[section];
    if (Array.isArray(value)) {
      value.forEach((entry) => {
        if (typeof entry === "string") {
          sections.push(entry);
          return;
        }
        sections.push(Object.values(entry || {}).join(" "));
      });
    }
  });

  return `${basics} ${sections.join(" ")}`.trim();
}

function countWords(text) {
  if (!text) {
    return 0;
  }
  const matches = String(text).match(/\b[\w'-]+\b/g);
  return matches ? matches.length : 0;
}

function getResumeWordCount(resume) {
  return countWords(resumeToText(resume));
}

module.exports = {
  extractResumePayload,
  buildPassword,
  getResumeWordCount,
};

