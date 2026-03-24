import { useEffect, useMemo, useState } from "react";
import AnalyticsPanel from "../components/AnalyticsPanel";
import Navbar from "../components/Navbar";
import ResumeForm from "../components/ResumeForm";
import ResumePreview from "../components/ResumePreview";
import useResume from "../hooks/useResume";
import {
  DEFAULT_FEATURE_FLAGS,
  createResume,
  fetchFeatureFlags,
  generatePrintUrl,
  generateResumePdf,
  getApiError,
  isApiConfigured,
  shareResumeByEmail,
  updateResume,
} from "../services/api";
import { isValidEmail, validateResumeInput } from "../utils/validation";

function formatLastEdited(date) {
  const datePart = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  return `${datePart} - ${timePart}`;
}

function buildPassword(fullName, dob) {
  const safeName = String(fullName || "User").replace(/\s+/g, "") || "User";
  const safeDob = dob || "DOB";
  return `${safeName}-${safeDob}`;
}

function formatExpiry(expiresAt) {
  if (!expiresAt) {
    return "";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(expiresAt));
}

function triggerBrowserDownload(url) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export default function Builder() {
  const {
    resumeId: localResumeId,
    resume,
    cleanResume,
    lastEdited,
    analytics,
    lengthStatus,
    duplicateSkills,
    capitalizationSuggestions,
    updateBasicField,
    updateSummary,
    updateSkill,
    applySkillSuggestion,
    addSkill,
    removeSkill,
    addEntry,
    removeEntry,
    updateEntry,
  } = useResume();

  const [featureFlags, setFeatureFlags] = useState(DEFAULT_FEATURE_FLAGS);
  const [savedResumeId, setSavedResumeId] = useState(null);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [emailRecipient, setEmailRecipient] = useState("");

  useEffect(() => {
    let active = true;

    const loadInitialData = async () => {
      const flags = await fetchFeatureFlags();

      if (!active) {
        return;
      }

      setFeatureFlags(flags);
    };

    loadInitialData();

    return () => {
      active = false;
    };
  }, []);

  const resumeId = savedResumeId || localResumeId;

  const password = useMemo(
    () => buildPassword(resume.basics.fullName, resume.basics.dob),
    [resume.basics.dob, resume.basics.fullName],
  );

  const runPreActionChecks = async () => {
    const validation = validateResumeInput(cleanResume);
    if (!validation.isValid) {
      setActionMessage(validation.errors.join(" "));
      return false;
    }

    return true;
  };

  const ensureResumeSaved = async () => {
    if (!isApiConfigured()) {
      return resumeId;
    }

    if (savedResumeId) {
      await updateResume(savedResumeId, cleanResume);
      return savedResumeId;
    }

    const created = await createResume(cleanResume);
    setSavedResumeId(created.resumeId);
    return created.resumeId;
  };

  const handleDownload = async () => {
    if (isActionLoading) {
      return;
    }

    if (!featureFlags.download) {
      setActionMessage("Download is disabled by admin.");
      return;
    }

    setIsActionLoading(true);
    try {
      if (!(await runPreActionChecks())) {
        return;
      }

      if (!isApiConfigured()) {
        if (featureFlags.passwordProtection) {
          setActionMessage(`PDF password: ${password}. Use browser print to save as PDF.`);
        } else {
          setActionMessage("Use browser print to save resume as PDF.");
        }
        window.print();
        return;
      }

      setActionMessage("Saving resume and generating PDF...");
      const persistedResumeId = await ensureResumeSaved();
      const result = await generateResumePdf(persistedResumeId);
      if (result.downloadUrl) {
        triggerBrowserDownload(result.downloadUrl);
      }

      const passwordText = result.password ? ` Password: ${result.password}.` : "";
      const expiryText = result.expiresAt ? ` Link expires on ${formatExpiry(result.expiresAt)}.` : "";
      setActionMessage(`${result.message}${passwordText}${expiryText}`.trim());
    } catch (error) {
      setActionMessage(getApiError(error, "Unable to download resume right now.").message);
    } finally {
      setIsActionLoading(false);
    }
  };

  const handlePrint = async () => {
    if (isActionLoading) {
      return;
    }

    if (!featureFlags.print) {
      setActionMessage("Print is disabled by admin.");
      return;
    }

    setIsActionLoading(true);
    try {
      if (!(await runPreActionChecks())) {
        return;
      }

      if (!isApiConfigured()) {
        setActionMessage("Opening print dialog.");
        window.print();
        return;
      }

      setActionMessage("Saving resume and generating print link...");
      const persistedResumeId = await ensureResumeSaved();
      const result = await generatePrintUrl(persistedResumeId);
      if (result.printUrl) {
        window.open(result.printUrl, "_blank", "noopener,noreferrer");
      }

      const passwordText = result.password ? ` Password: ${result.password}.` : "";
      const expiryText = result.expiresAt ? ` Link expires on ${formatExpiry(result.expiresAt)}.` : "";
      setActionMessage(`${result.message}${passwordText}${expiryText}`.trim());
    } catch (error) {
      setActionMessage(getApiError(error, "Unable to generate print link right now.").message);
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleEmailShare = async () => {
    if (isActionLoading) {
      return;
    }

    if (!featureFlags.email) {
      setActionMessage("Email sharing is disabled by admin.");
      return;
    }

    if (!isValidEmail(emailRecipient)) {
      setActionMessage("Enter a valid email recipient.");
      return;
    }

    setIsActionLoading(true);
    try {
      if (!(await runPreActionChecks())) {
        return;
      }

      if (!isApiConfigured()) {
        setActionMessage("Backend API is not configured. Set VITE_API_BASE_URL in frontend .env.");
        return;
      }

      setActionMessage("Saving resume and sharing by email...");
      const persistedResumeId = await ensureResumeSaved();
      const result = await shareResumeByEmail(persistedResumeId, emailRecipient.trim());
      const mockedText = result.mocked ? " (Mock mode)." : "";
      const passwordText = result.password ? ` Password: ${result.password}.` : "";
      setActionMessage(`${result.message}${passwordText}${mockedText}`.trim());
    } catch (error) {
      setActionMessage(getApiError(error, "Unable to share resume by email right now.").message);
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <div className="builder-shell">
      <Navbar resumeId={resumeId} />

      <div className="status-row">
        <p>Last Edited: {formatLastEdited(lastEdited)}</p>
        {featureFlags.passwordProtection && <p>Current PDF Password: {password}</p>}
      </div>

      <div className="builder-layout">
        <div className="left-column">
          <ResumeForm
            resume={resume}
            onBasicFieldChange={updateBasicField}
            onSummaryChange={updateSummary}
            onExperienceChange={(id, field, value) => updateEntry("experience", id, field, value)}
            onEducationChange={(id, field, value) => updateEntry("education", id, field, value)}
            onProjectChange={(id, field, value) => updateEntry("projects", id, field, value)}
            onAddEntry={addEntry}
            onRemoveEntry={removeEntry}
            duplicateSkills={duplicateSkills}
            capitalizationSuggestions={capitalizationSuggestions}
            onSkillChange={updateSkill}
            onAddSkill={addSkill}
            onRemoveSkill={removeSkill}
            onApplySkillSuggestion={applySkillSuggestion}
            disabled={false}
          />
        </div>

        <aside className="right-column">
          <AnalyticsPanel
            analytics={analytics}
            lengthStatus={lengthStatus}
            duplicateSkills={duplicateSkills}
          />

          <section className="panel-card action-panel">
            <h2>Resume Actions</h2>
            <div className="action-grid">
              <button
                type="button"
                onClick={handleDownload}
                disabled={!featureFlags.download || isActionLoading}
              >
                Download PDF
              </button>
              <button
                type="button"
                onClick={handlePrint}
                disabled={!featureFlags.print || isActionLoading}
              >
                Print Resume
              </button>
            </div>

            <label>
              Share via Email
              <div className="inline-row">
                <input
                  type="email"
                  value={emailRecipient}
                  placeholder="recipient@email.com"
                  onChange={(event) => setEmailRecipient(event.target.value)}
                  disabled={!featureFlags.email || isActionLoading}
                />
                <button
                  type="button"
                  onClick={handleEmailShare}
                  disabled={!featureFlags.email || isActionLoading}
                >
                  Share
                </button>
              </div>
            </label>

            {actionMessage && <p className="hint">{actionMessage}</p>}
          </section>
        </aside>
      </div>

      <ResumePreview resume={cleanResume} />
    </div>
  );
}
