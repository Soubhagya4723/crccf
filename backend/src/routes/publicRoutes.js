const fs = require("fs");
const path = require("path");
const express = require("express");
const { nanoid } = require("nanoid");
const config = require("../config");
const {
  nowIso,
  getDeploymentInfo,
  getFeatureFlags,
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
} = require("../db");
const { extractResumePayload, buildPassword } = require("../utils/resume");
const { validateResume, isValidEmail, isValidPhone } = require("../utils/validators");
const { generateResumePdf } = require("../utils/pdfGenerator");
const { sendResumeEmail } = require("../services/mailer");
const { sendWhatsAppMessage } = require("../services/whatsapp");

const router = express.Router();

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function getDownloadExpiryIso() {
  return new Date(Date.now() + config.downloadLinkHours * 60 * 60 * 1000).toISOString();
}

async function generatePdfAndToken(resumeRow, forceGenerate = true) {
  const flags = await getFeatureFlags();
  const password = flags.passwordProtection ? buildPassword(resumeRow.fullName, resumeRow.dob) : null;

  let pdfRecord = null;
  if (!forceGenerate) {
    const latest = await getLatestPdfByResumeId(resumeRow.resumeId);
    if (latest) {
      pdfRecord = latest;
    }
  }

  if (!pdfRecord) {
    const fileName = `${resumeRow.resumeId}-${Date.now()}.pdf`;
    const filePath = path.join(config.storageDir, fileName);
    await generateResumePdf({
      resumeId: resumeRow.resumeId,
      resume: resumeRow.resume,
      filePath,
      password,
    });
    const pdfId = await addGeneratedPdf({
      resumeId: resumeRow.resumeId,
      filePath,
      password,
    });
    pdfRecord = {
      id: pdfId,
      file_path: filePath,
      password,
    };
    await createActivityLog(resumeRow.resumeId, "PDF generated", `PDF created: ${fileName}`);
  }

  const token = nanoid(40);
  const expiresAt = getDownloadExpiryIso();
  await addDownloadToken({
    token,
    resumeId: resumeRow.resumeId,
    pdfId: pdfRecord.id,
    expiresAt,
  });

  return {
    token,
    expiresAt,
    password: pdfRecord.password || password || null,
    filePath: pdfRecord.file_path,
  };
}

router.get(
  "/health",
  asyncHandler(async (_req, res) => {
    res.json({
      ok: true,
      message: "Resume Builder backend is running.",
      timestamp: nowIso(),
    });
  }),
);

router.get(
  "/access-status",
  asyncHandler(async (_req, res) => {
    const deployment = await getDeploymentInfo();
    res.json({
      ...deployment,
      message: !deployment.isTimeLimitEnabled
        ? "Time limit is disabled."
        : deployment.hasExpired
          ? "Resume submission time has expired."
          : "Form submission is active.",
    });
  }),
);

router.post(
  "/resumes",
  asyncHandler(async (req, res) => {
    const deployment = await getDeploymentInfo();
    if (deployment.hasExpired) {
      return res.status(403).json({
        message: "Resume submission time has expired.",
        deployment,
      });
    }

    const resume = extractResumePayload(req.body);
    const validation = validateResume(resume);
    if (!validation.isValid) {
      return res.status(400).json({
        message: "Validation failed.",
        errors: validation.errors,
      });
    }

    const resumeId = await nextResumeId();
    await createResume({
      resumeId,
      resume,
      basics: resume.basics,
      summary: resume.summary || "",
    });
    await createActivityLog(resumeId, "Resume created", "Resume record created.");

    return res.status(201).json({
      message: "Resume created successfully.",
      resumeId,
    });
  }),
);

router.get(
  "/resumes",
  asyncHandler(async (_req, res) => {
    const resumes = await listResumes();
    res.json({
      total: resumes.length,
      resumes,
    });
  }),
);

router.get(
  "/resumes/:resumeId",
  asyncHandler(async (req, res) => {
    const resume = await getResumeById(req.params.resumeId);
    if (!resume) {
      return res.status(404).json({ message: "Resume not found." });
    }
    return res.json(resume);
  }),
);

router.put(
  "/resumes/:resumeId",
  asyncHandler(async (req, res) => {
    const deployment = await getDeploymentInfo();
    if (deployment.hasExpired) {
      return res.status(403).json({
        message: "Resume submission time has expired.",
        deployment,
      });
    }

    const existing = await getResumeById(req.params.resumeId);
    if (!existing) {
      return res.status(404).json({ message: "Resume not found." });
    }

    const resume = extractResumePayload(req.body);
    const validation = validateResume(resume);
    if (!validation.isValid) {
      return res.status(400).json({
        message: "Validation failed.",
        errors: validation.errors,
      });
    }

    await updateResume(req.params.resumeId, {
      resume,
      basics: resume.basics,
      summary: resume.summary || "",
    });
    await createActivityLog(req.params.resumeId, "Resume updated", "Resume record updated.");

    return res.json({
      message: "Resume updated successfully.",
      resumeId: req.params.resumeId,
    });
  }),
);

router.delete(
  "/resumes/:resumeId",
  asyncHandler(async (req, res) => {
    const existing = await getResumeById(req.params.resumeId);
    if (!existing) {
      return res.status(404).json({ message: "Resume not found." });
    }

    await deleteResume(req.params.resumeId);
    await createActivityLog(req.params.resumeId, "Resume deleted", "Resume record deleted.");
    return res.json({ message: "Resume deleted successfully." });
  }),
);

router.post(
  "/resumes/:resumeId/pdf",
  asyncHandler(async (req, res) => {
    const resume = await getResumeById(req.params.resumeId);
    if (!resume) {
      return res.status(404).json({ message: "Resume not found." });
    }

    const generated = await generatePdfAndToken(resume, true);
    return res.json({
      message: "PDF generated successfully.",
      resumeId: resume.resumeId,
      password: generated.password,
      downloadUrl: `${config.baseUrl}/api/download/${generated.token}`,
      expiresAt: generated.expiresAt,
    });
  }),
);

router.post(
  "/resumes/:resumeId/print",
  asyncHandler(async (req, res) => {
    if (!(await isFeatureEnabled("print"))) {
      return res.status(403).json({ message: "Print is disabled by admin." });
    }

    const resume = await getResumeById(req.params.resumeId);
    if (!resume) {
      return res.status(404).json({ message: "Resume not found." });
    }

    const generated = await generatePdfAndToken(resume, false);
    await createActivityLog(resume.resumeId, "Print requested", "Printable URL generated.");
    return res.json({
      message: "Print URL generated successfully.",
      printUrl: `${config.baseUrl}/api/download/${generated.token}`,
      password: generated.password,
      expiresAt: generated.expiresAt,
    });
  }),
);

router.get(
  "/download/:token",
  asyncHandler(async (req, res) => {
    if (!(await isFeatureEnabled("download"))) {
      return res.status(403).json({ message: "Download is disabled by admin." });
    }

    const payload = await getDownloadByToken(req.params.token);
    if (!payload) {
      return res.status(404).json({ message: "Download link not found." });
    }

    if (new Date(payload.expires_at).getTime() < Date.now()) {
      return res.status(410).json({
        message: "This resume link has expired. Please generate again.",
      });
    }

    if (!fs.existsSync(payload.file_path)) {
      return res.status(404).json({ message: "PDF file not found on server." });
    }

    await incrementDownloadCounters(payload.token, payload.resume_id);
    await createActivityLog(payload.resume_id, "Downloaded", `Download token: ${payload.token}`);
    return res.download(payload.file_path, `${payload.resume_id}.pdf`);
  }),
);

router.get(
  "/resumes/:resumeId/download-count",
  asyncHandler(async (req, res) => {
    const resume = await getResumeById(req.params.resumeId);
    if (!resume) {
      return res.status(404).json({ message: "Resume not found." });
    }
    return res.json({
      resumeId: resume.resumeId,
      totalDownloads: resume.downloadCount,
    });
  }),
);

router.post(
  "/resumes/:resumeId/share/email",
  asyncHandler(async (req, res) => {
    if (!(await isFeatureEnabled("email"))) {
      return res.status(403).json({ message: "Email is disabled by admin." });
    }

    const recipient = String(req.body?.recipient || "").trim();
    if (!isValidEmail(recipient)) {
      return res.status(400).json({ message: "Valid email recipient is required." });
    }

    const resume = await getResumeById(req.params.resumeId);
    if (!resume) {
      return res.status(404).json({ message: "Resume not found." });
    }

    const generated = await generatePdfAndToken(resume, false);
    const result = await sendResumeEmail({
      to: recipient,
      resumeId: resume.resumeId,
      password: generated.password || "N/A",
      pdfPath: generated.filePath,
    });

    await addShareHistory({
      resumeId: resume.resumeId,
      method: "Email",
      recipient,
      status: result.mocked ? "MOCKED" : "SENT",
      notes: result.message,
    });
    await createActivityLog(resume.resumeId, "Shared via Email", `Recipient: ${recipient}`);

    return res.json({
      message: result.message,
      recipient,
      password: generated.password,
      mocked: result.mocked,
    });
  }),
);

router.post(
  "/resumes/:resumeId/share/whatsapp",
  asyncHandler(async (req, res) => {
    if (!(await isFeatureEnabled("whatsapp"))) {
      return res.status(403).json({ message: "WhatsApp is disabled by admin." });
    }

    const recipient = String(req.body?.recipient || "").trim();
    if (!isValidPhone(recipient)) {
      return res.status(400).json({ message: "Valid phone recipient is required." });
    }

    const resume = await getResumeById(req.params.resumeId);
    if (!resume) {
      return res.status(404).json({ message: "Resume not found." });
    }

    if (await hasWhatsAppShare(resume.resumeId)) {
      return res.status(409).json({ message: "WhatsApp resend is disabled for this resume." });
    }

    const generated = await generatePdfAndToken(resume, false);
    const downloadUrl = `${config.baseUrl}/api/download/${generated.token}`;
    const message = `Resume ID: ${resume.resumeId}\nPassword: ${generated.password || "N/A"}\nDownload: ${downloadUrl}`;

    const result = await sendWhatsAppMessage({
      to: recipient,
      message,
    });

    await addShareHistory({
      resumeId: resume.resumeId,
      method: "WhatsApp",
      recipient,
      status: result.mocked ? "MOCKED" : "SENT",
      notes: result.shareUrl || "",
    });
    await createActivityLog(resume.resumeId, "Shared via WhatsApp", `Recipient: ${recipient}`);

    return res.json({
      message: result.mocked
        ? "WhatsApp mocked because provider is not configured."
        : "WhatsApp sent successfully.",
      recipient,
      password: generated.password,
      mocked: result.mocked,
      shareUrl: result.shareUrl || null,
    });
  }),
);

router.get(
  "/resumes/:resumeId/share-history",
  asyncHandler(async (req, res) => {
    const resume = await getResumeById(req.params.resumeId);
    if (!resume) {
      return res.status(404).json({ message: "Resume not found." });
    }
    const history = await listShareHistory(req.params.resumeId);
    return res.json({
      resumeId: req.params.resumeId,
      total: history.length,
      history,
    });
  }),
);

module.exports = router;
