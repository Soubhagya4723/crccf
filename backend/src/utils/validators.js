const { getResumeWordCount } = require("./resume");

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^\+?[0-9\s-]{7,15}$/;

function isValidEmail(email) {
  return emailRegex.test(String(email || "").trim());
}

function isValidPhone(phone) {
  return phoneRegex.test(String(phone || "").trim());
}

function validateResume(resume) {
  const errors = [];
  const basics = resume?.basics || {};

  if (!basics.fullName?.trim()) {
    errors.push("Full name is required.");
  }
  if (!basics.title?.trim()) {
    errors.push("Professional title is required.");
  }
  if (!basics.email?.trim() || !isValidEmail(basics.email)) {
    errors.push("Valid email is required.");
  }
  if (basics.phone?.trim() && !isValidPhone(basics.phone)) {
    errors.push("Valid phone format is required.");
  }

  const words = getResumeWordCount(resume);
  if (words > 1500) {
    errors.push("Resume content exceeds maximum allowed size (1500 words).");
  }

  return { isValid: errors.length === 0, errors };
}

module.exports = {
  isValidEmail,
  isValidPhone,
  validateResume,
};
