const express = require("express");
const {
  getFeatureFlags,
  setFeatureFlags,
  listResumes,
  getResumeById,
  updateResume,
  deleteResume,
  createActivityLog,
  listActivityLogs,
  listShareHistory,
  getAdminResumeDetail,
} = require("../db");
const { extractResumePayload } = require("../utils/resume");
const { validateResume } = require("../utils/validators");

const router = express.Router();
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.get(
  "/feature-flags",
  asyncHandler(async (_req, res) => {
    res.json(await getFeatureFlags());
  }),
);

router.put(
  "/feature-flags",
  asyncHandler(async (req, res) => {
    const allowedKeys = ["download", "print", "email", "whatsapp", "passwordProtection"];
    const payload = {};

    allowedKeys.forEach((key) => {
      if (typeof req.body?.[key] === "boolean") {
        payload[key] = req.body[key];
      }
    });

    if (Object.keys(payload).length === 0) {
      return res.status(400).json({
        message: "At least one valid feature flag boolean is required.",
      });
    }

    await setFeatureFlags(payload);
    await createActivityLog(null, "Feature toggles updated", JSON.stringify(payload));

    return res.json({
      message: "Feature toggles updated successfully.",
      flags: await getFeatureFlags(),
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
    const detail = await getAdminResumeDetail(req.params.resumeId);
    if (!detail) {
      return res.status(404).json({ message: "Resume not found." });
    }

    return res.json(detail);
  }),
);

router.put(
  "/resumes/:resumeId",
  asyncHandler(async (req, res) => {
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
    await createActivityLog(
      req.params.resumeId,
      "Admin edited resume",
      "Resume updated from admin endpoint.",
    );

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
    await createActivityLog(
      req.params.resumeId,
      "Admin deleted resume",
      "Resume deleted from admin endpoint.",
    );
    return res.json({ message: "Resume deleted successfully." });
  }),
);

router.get(
  "/share-history",
  asyncHandler(async (req, res) => {
    const resumeId = req.query.resumeId ? String(req.query.resumeId) : null;
    const rows = await listShareHistory(resumeId);
    res.json({
      total: rows.length,
      history: rows,
    });
  }),
);

router.get(
  "/activity-logs",
  asyncHandler(async (req, res) => {
    const resumeId = req.query.resumeId ? String(req.query.resumeId) : null;
    const limit = req.query.limit ? Number(req.query.limit) : 100;
    const rows = await listActivityLogs({ resumeId, limit });
    res.json({
      total: rows.length,
      logs: rows,
    });
  }),
);

module.exports = router;
