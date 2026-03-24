const fs = require("fs");
const { Pool } = require("pg");
const config = require("./config");

fs.mkdirSync(config.dataDir, { recursive: true });
fs.mkdirSync(config.storageDir, { recursive: true });

if (!config.databaseUrl) {
  throw new Error("DATABASE_URL is required. Set it in backend/.env");
}

if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(config.dbSchema)) {
  throw new Error(`Invalid DB_SCHEMA: ${config.dbSchema}`);
}

const schema = config.dbSchema;
const table = (name) => `"${schema}"."${name}"`;

const pool = new Pool({
  connectionString: config.databaseUrl,
});

function nowIso() {
  return new Date().toISOString();
}

async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function ensureSchema() {
  await pool.query(`CREATE SCHEMA IF NOT EXISTS "${schema}"`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS ${table("settings")} (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ${table("feature_flags")} (
      key TEXT PRIMARY KEY,
      enabled BOOLEAN NOT NULL DEFAULT TRUE
    );

    CREATE TABLE IF NOT EXISTS ${table("resumes")} (
      id BIGSERIAL PRIMARY KEY,
      resume_id TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      dob TEXT,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      data_json JSONB NOT NULL,
      download_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ${table("generated_pdfs")} (
      id BIGSERIAL PRIMARY KEY,
      resume_id TEXT NOT NULL REFERENCES ${table("resumes")}(resume_id) ON DELETE CASCADE,
      file_path TEXT NOT NULL,
      password TEXT,
      generated_at TIMESTAMPTZ NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ${table("download_tokens")} (
      token TEXT PRIMARY KEY,
      resume_id TEXT NOT NULL REFERENCES ${table("resumes")}(resume_id) ON DELETE CASCADE,
      pdf_id BIGINT NOT NULL REFERENCES ${table("generated_pdfs")}(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL,
      download_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS ${table("share_history")} (
      id BIGSERIAL PRIMARY KEY,
      resume_id TEXT NOT NULL REFERENCES ${table("resumes")}(resume_id) ON DELETE CASCADE,
      method TEXT NOT NULL,
      recipient TEXT NOT NULL,
      status TEXT NOT NULL,
      timestamp TIMESTAMPTZ NOT NULL,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS ${table("activity_logs")} (
      id BIGSERIAL PRIMARY KEY,
      resume_id TEXT,
      action TEXT NOT NULL,
      details TEXT,
      created_at TIMESTAMPTZ NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_resumes_resume_id ON ${table("resumes")}(resume_id);
    CREATE INDEX IF NOT EXISTS idx_share_history_resume_id ON ${table("share_history")}(resume_id);
    CREATE INDEX IF NOT EXISTS idx_activity_logs_resume_id ON ${table("activity_logs")}(resume_id);
    CREATE INDEX IF NOT EXISTS idx_download_tokens_resume_id ON ${table("download_tokens")}(resume_id);
  `);

  const keys = ["download", "print", "email", "whatsapp", "passwordProtection"];
  await Promise.all(
    keys.map((key) =>
      pool.query(
        `
          INSERT INTO ${table("feature_flags")} (key, enabled)
          VALUES ($1, $2)
          ON CONFLICT (key) DO NOTHING
        `,
        [key, true],
      ),
    ),
  );

  const deployment = await getSetting("deployment_started_at");
  if (!deployment) {
    await setSetting("deployment_started_at", nowIso());
  }
}

async function initDb() {
  await ensureSchema();
}

async function getSetting(key) {
  const row = await pool.query(`SELECT value FROM ${table("settings")} WHERE key = $1`, [key]);
  return row.rows[0] ? row.rows[0].value : null;
}

async function setSetting(key, value) {
  await pool.query(
    `
      INSERT INTO ${table("settings")} (key, value)
      VALUES ($1, $2)
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
    `,
    [key, value],
  );
}

async function getDeploymentInfo() {
  if (!config.enforceTimeLimit) {
    const startedAt = (await getSetting("deployment_started_at")) || nowIso();
    return {
      startedAt,
      expiresAt: null,
      hasExpired: false,
      timeLeftSeconds: null,
      isTimeLimitEnabled: false,
    };
  }

  const startedAt = await getSetting("deployment_started_at");
  const startedAtMs = startedAt ? new Date(startedAt).getTime() : Date.now();
  const expiresAtMs = startedAtMs + config.formAccessMinutes * 60_000;
  const nowMs = Date.now();

  return {
    startedAt: new Date(startedAtMs).toISOString(),
    expiresAt: new Date(expiresAtMs).toISOString(),
    hasExpired: nowMs > expiresAtMs,
    timeLeftSeconds: Math.max(0, Math.floor((expiresAtMs - nowMs) / 1000)),
    isTimeLimitEnabled: true,
  };
}

async function getFeatureFlags() {
  const rows = await pool.query(`SELECT key, enabled FROM ${table("feature_flags")}`);
  return rows.rows.reduce((acc, row) => {
    acc[row.key] = Boolean(row.enabled);
    return acc;
  }, {});
}

async function setFeatureFlags(flags) {
  await withTransaction(async (client) => {
    const entries = Object.entries(flags);
    for (const [key, enabled] of entries) {
      await client.query(
        `
          INSERT INTO ${table("feature_flags")} (key, enabled)
          VALUES ($1, $2)
          ON CONFLICT (key) DO UPDATE SET enabled = EXCLUDED.enabled
        `,
        [key, Boolean(enabled)],
      );
    }
  });
}

async function isFeatureEnabled(featureKey) {
  const row = await pool.query(`SELECT enabled FROM ${table("feature_flags")} WHERE key = $1`, [
    featureKey,
  ]);
  return Boolean(row.rows[0] && row.rows[0].enabled);
}

async function nextResumeId() {
  const year = new Date().getFullYear();
  const serialKey = `resume_serial_${year}`;

  return withTransaction(async (client) => {
    await client.query(
      `
        INSERT INTO ${table("settings")} (key, value)
        VALUES ($1, $2)
        ON CONFLICT (key) DO NOTHING
      `,
      [serialKey, "1000"],
    );

    const current = await client.query(
      `SELECT value FROM ${table("settings")} WHERE key = $1 FOR UPDATE`,
      [serialKey],
    );
    const currentValue = Number(current.rows[0]?.value || 1000);
    const nextValue = currentValue + 1;

    await client.query(`UPDATE ${table("settings")} SET value = $1 WHERE key = $2`, [
      String(nextValue),
      serialKey,
    ]);

    return `RES-${year}-${nextValue}`;
  });
}

async function createActivityLog(resumeId, action, details = "") {
  await pool.query(
    `
      INSERT INTO ${table("activity_logs")} (resume_id, action, details, created_at)
      VALUES ($1, $2, $3, $4)
    `,
    [resumeId || null, action, details, nowIso()],
  );
}

function safeParseJson(value) {
  try {
    if (value && typeof value === "object") {
      return value;
    }
    return JSON.parse(value);
  } catch {
    return {};
  }
}

function parseResumeRow(row) {
  if (!row) {
    return null;
  }
  return {
    resumeId: row.resume_id,
    fullName: row.full_name,
    dob: row.dob,
    email: row.email,
    phone: row.phone,
    title: row.title,
    summary: row.summary,
    downloadCount: row.download_count,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    resume: safeParseJson(row.data_json),
  };
}

async function getResumeById(resumeId) {
  const row = await pool.query(`SELECT * FROM ${table("resumes")} WHERE resume_id = $1`, [resumeId]);
  return parseResumeRow(row.rows[0]);
}

async function listResumes() {
  const rows = await pool.query(`SELECT * FROM ${table("resumes")} ORDER BY created_at DESC`);
  return rows.rows.map(parseResumeRow);
}

async function createResume({ resumeId, resume, basics, summary }) {
  const now = nowIso();
  await pool.query(
    `
      INSERT INTO ${table("resumes")} (
        resume_id, full_name, dob, email, phone, title, summary, data_json, created_at, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10)
    `,
    [
      resumeId,
      basics.fullName,
      basics.dob || "",
      basics.email,
      basics.phone,
      basics.title,
      summary,
      JSON.stringify(resume),
      now,
      now,
    ],
  );
}

async function updateResume(resumeId, { resume, basics, summary }) {
  await pool.query(
    `
      UPDATE ${table("resumes")}
      SET full_name = $1, dob = $2, email = $3, phone = $4, title = $5, summary = $6, data_json = $7::jsonb, updated_at = $8
      WHERE resume_id = $9
    `,
    [
      basics.fullName,
      basics.dob || "",
      basics.email,
      basics.phone,
      basics.title,
      summary,
      JSON.stringify(resume),
      nowIso(),
      resumeId,
    ],
  );
}

async function deleteResume(resumeId) {
  await pool.query(`DELETE FROM ${table("resumes")} WHERE resume_id = $1`, [resumeId]);
}

async function addGeneratedPdf({ resumeId, filePath, password }) {
  const result = await pool.query(
    `
      INSERT INTO ${table("generated_pdfs")} (resume_id, file_path, password, generated_at)
      VALUES ($1, $2, $3, $4)
      RETURNING id
    `,
    [resumeId, filePath, password || null, nowIso()],
  );
  return Number(result.rows[0].id);
}

async function getLatestPdfByResumeId(resumeId) {
  const row = await pool.query(
    `
      SELECT * FROM ${table("generated_pdfs")}
      WHERE resume_id = $1
      ORDER BY generated_at DESC
      LIMIT 1
    `,
    [resumeId],
  );
  return row.rows[0] || null;
}

async function addDownloadToken({ token, resumeId, pdfId, expiresAt }) {
  await pool.query(
    `
      INSERT INTO ${table("download_tokens")} (token, resume_id, pdf_id, expires_at, created_at)
      VALUES ($1, $2, $3, $4, $5)
    `,
    [token, resumeId, pdfId, expiresAt, nowIso()],
  );
}

async function getDownloadByToken(token) {
  const row = await pool.query(
    `
      SELECT
        dt.token,
        dt.resume_id,
        dt.expires_at,
        dt.download_count,
        gp.file_path,
        gp.password,
        gp.id AS pdf_id
      FROM ${table("download_tokens")} dt
      JOIN ${table("generated_pdfs")} gp ON gp.id = dt.pdf_id
      WHERE dt.token = $1
    `,
    [token],
  );
  return row.rows[0] || null;
}

async function incrementDownloadCounters(token, resumeId) {
  await withTransaction(async (client) => {
    await client.query(
      `UPDATE ${table("download_tokens")} SET download_count = download_count + 1 WHERE token = $1`,
      [token],
    );
    await client.query(
      `UPDATE ${table("resumes")} SET download_count = download_count + 1 WHERE resume_id = $1`,
      [resumeId],
    );
  });
}

async function addShareHistory({ resumeId, method, recipient, status, notes = "" }) {
  await pool.query(
    `
      INSERT INTO ${table("share_history")} (resume_id, method, recipient, status, timestamp, notes)
      VALUES ($1, $2, $3, $4, $5, $6)
    `,
    [resumeId, method, recipient, status, nowIso(), notes],
  );
}

async function listShareHistory(resumeId) {
  if (resumeId) {
    const rows = await pool.query(
      `SELECT * FROM ${table("share_history")} WHERE resume_id = $1 ORDER BY timestamp DESC`,
      [resumeId],
    );
    return rows.rows;
  }
  const rows = await pool.query(`SELECT * FROM ${table("share_history")} ORDER BY timestamp DESC`);
  return rows.rows;
}

async function hasWhatsAppShare(resumeId) {
  const row = await pool.query(
    `SELECT id FROM ${table("share_history")} WHERE resume_id = $1 AND method = 'WhatsApp' LIMIT 1`,
    [resumeId],
  );
  return Boolean(row.rows[0]);
}

async function listActivityLogs({ resumeId, limit = 100 }) {
  const safeLimit = Number.isFinite(Number(limit)) ? Number(limit) : 100;
  if (resumeId) {
    const rows = await pool.query(
      `
        SELECT * FROM ${table("activity_logs")}
        WHERE resume_id = $1
        ORDER BY created_at DESC
        LIMIT $2
      `,
      [resumeId, safeLimit],
    );
    return rows.rows;
  }
  const rows = await pool.query(
    `
      SELECT * FROM ${table("activity_logs")}
      ORDER BY created_at DESC
      LIMIT $1
    `,
    [safeLimit],
  );
  return rows.rows;
}

async function getAdminResumeDetail(resumeId) {
  const resume = await getResumeById(resumeId);
  if (!resume) {
    return null;
  }

  const [shareHistory, activityLogs, generatedPdfs] = await Promise.all([
    listShareHistory(resumeId),
    listActivityLogs({ resumeId, limit: 500 }),
    pool.query(
      `
        SELECT id, file_path, password, generated_at
        FROM ${table("generated_pdfs")}
        WHERE resume_id = $1
        ORDER BY generated_at DESC
      `,
      [resumeId],
    ),
  ]);

  return {
    resume,
    shareHistory,
    activityLogs,
    generatedPdfs: generatedPdfs.rows,
  };
}

module.exports = {
  pool,
  initDb,
  nowIso,
  getDeploymentInfo,
  getFeatureFlags,
  setFeatureFlags,
  isFeatureEnabled,
  nextResumeId,
  createActivityLog,
  getResumeById,
  listResumes,
  createResume,
  updateResume,
  deleteResume,
  addGeneratedPdf,
  getLatestPdfByResumeId,
  addDownloadToken,
  getDownloadByToken,
  incrementDownloadCounters,
  addShareHistory,
  listShareHistory,
  hasWhatsAppShare,
  listActivityLogs,
  getAdminResumeDetail,
};
