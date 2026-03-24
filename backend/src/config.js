const path = require("path");
require("dotenv").config();

const rootDir = path.resolve(__dirname, "..");
const dataDir = path.join(rootDir, "data");
const storageDir = path.join(rootDir, "storage", "pdfs");

function toBoolean(value, defaultValue = false) {
  if (value === undefined || value === null || value === "") {
    return defaultValue;
  }
  return ["1", "true", "yes", "on"].includes(String(value).trim().toLowerCase());
}

function resolveDatabaseUrl() {
  const rawUrl = process.env.DATABASE_URL || "";
  if (!rawUrl) {
    return "";
  }

  try {
    const parsed = new URL(rawUrl);
    if (process.env.DB_PASSWORD && (!parsed.password || parsed.password === "yourpassword")) {
      parsed.password = process.env.DB_PASSWORD;
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

module.exports = {
  port: Number(process.env.PORT || 5000),
  host: process.env.HOST || "0.0.0.0",
  frontendOrigin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
  baseUrl: process.env.BASE_URL || `http://localhost:${process.env.PORT || 5000}`,
  formAccessMinutes: 20,
  enforceTimeLimit: toBoolean(process.env.ENFORCE_TIME_LIMIT, false),
  downloadLinkHours: 24,
  databaseUrl: resolveDatabaseUrl(),
  dbSchema: process.env.DB_SCHEMA || "crccf",
  dbPath: path.join(dataDir, "resume-builder.db"),
  dataDir,
  storageDir,
  smtp: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.SMTP_FROM || "",
  },
  twilio: {
    sid: process.env.TWILIO_ACCOUNT_SID || "",
    token: process.env.TWILIO_AUTH_TOKEN || "",
    from: process.env.TWILIO_WHATSAPP_FROM || "",
  },
};
