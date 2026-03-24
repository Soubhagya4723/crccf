const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s-]{7,15}$/;

export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || "").trim());
}

export function isValidPhone(phone) {
  return PHONE_REGEX.test(String(phone || "").trim());
}

export function validateResumeInput(resume) {
  const errors = [];
  const basics = resume.basics || {};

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
    errors.push("Phone number format is invalid.");
  }

  const summaryWords = (resume.summary || "").trim().split(/\s+/).filter(Boolean).length;
  if (summaryWords > 180) {
    errors.push("Summary is too long. Keep it under 180 words.");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}
