import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_FEATURE_FLAGS,
  deleteAdminResume,
  fetchAdminActivityLogs,
  fetchAdminResumeDetail,
  fetchAdminResumes,
  fetchAdminShareHistory,
  fetchFeatureFlags,
  getApiError,
  isApiConfigured,
  updateAdminResume,
  updateFeatureFlags,
} from "../services/api";

const FLAG_LABELS = {
  download: "Download",
  print: "Print",
  email: "Email",
  whatsapp: "WhatsApp",
  passwordProtection: "Password Protection",
};

function formatDateTime(value) {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(value));
}

function copyResumeForEdit(detail) {
  return JSON.parse(JSON.stringify(detail?.resume?.resume || {}));
}

export default function Admin() {
  const [featureFlags, setFeatureFlags] = useState(DEFAULT_FEATURE_FLAGS);
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [editableResume, setEditableResume] = useState(null);
  const [globalShareHistory, setGlobalShareHistory] = useState([]);
  const [globalActivityLogs, setGlobalActivityLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSavingFeatureFlags, setIsSavingFeatureFlags] = useState(false);
  const [isSavingResume, setIsSavingResume] = useState(false);
  const [isDeletingResume, setIsDeletingResume] = useState(false);
  const [message, setMessage] = useState("");

  const selectedBasics = editableResume?.basics || {};

  const currentShareHistory = useMemo(() => {
    if (selectedDetail?.shareHistory) {
      return selectedDetail.shareHistory;
    }
    return globalShareHistory;
  }, [globalShareHistory, selectedDetail?.shareHistory]);

  const currentActivityLogs = useMemo(() => {
    if (selectedDetail?.activityLogs) {
      return selectedDetail.activityLogs;
    }
    return globalActivityLogs;
  }, [globalActivityLogs, selectedDetail?.activityLogs]);

  const refreshDashboard = async () => {
    if (!isApiConfigured()) {
      return;
    }

    const [flags, resumeRows, shareRows, activityRows] = await Promise.all([
      fetchFeatureFlags(),
      fetchAdminResumes(),
      fetchAdminShareHistory(),
      fetchAdminActivityLogs(null, 200),
    ]);

    setFeatureFlags(flags);
    setResumes(resumeRows.resumes || []);
    setGlobalShareHistory(shareRows.history || []);
    setGlobalActivityLogs(activityRows.logs || []);
  };

  const loadResumeDetail = async (resumeId) => {
    if (!resumeId || !isApiConfigured()) {
      setSelectedDetail(null);
      setEditableResume(null);
      return;
    }

    const detail = await fetchAdminResumeDetail(resumeId);
    setSelectedDetail(detail);
    setEditableResume(copyResumeForEdit(detail));
  };

  useEffect(() => {
    let active = true;
    if (!isApiConfigured()) {
      setMessage("VITE_API_BASE_URL is not configured. Admin data is unavailable.");
      return () => {
        active = false;
      };
    }

    const load = async () => {
      setIsLoading(true);
      try {
        await refreshDashboard();
      } catch (error) {
        if (active) {
          setMessage(getApiError(error, "Unable to load admin dashboard.").message);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    load();

    return () => {
      active = false;
    };
  }, []);

  const handleSelectResume = async (resumeId) => {
    setSelectedResumeId(resumeId);
    if (!resumeId) {
      setSelectedDetail(null);
      setEditableResume(null);
      return;
    }

    try {
      setMessage("");
      await loadResumeDetail(resumeId);
    } catch (error) {
      setMessage(getApiError(error, "Unable to load resume detail.").message);
    }
  };

  const handleToggleFlag = (key, value) => {
    setFeatureFlags((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSaveFeatureFlags = async () => {
    if (!isApiConfigured()) {
      return;
    }

    try {
      setIsSavingFeatureFlags(true);
      setMessage("");
      const response = await updateFeatureFlags(featureFlags);
      setFeatureFlags((prev) => ({
        ...prev,
        ...(response.flags || {}),
      }));
      setMessage("Feature toggles updated successfully.");
    } catch (error) {
      setMessage(getApiError(error, "Unable to update feature toggles.").message);
    } finally {
      setIsSavingFeatureFlags(false);
    }
  };

  const handleResumeBasicChange = (field, value) => {
    setEditableResume((prev) => ({
      ...(prev || {}),
      basics: {
        ...(prev?.basics || {}),
        [field]: value,
      },
    }));
  };

  const handleSummaryChange = (value) => {
    setEditableResume((prev) => ({
      ...(prev || {}),
      summary: value,
    }));
  };

  const handleSaveResume = async () => {
    if (!selectedResumeId || !editableResume || !isApiConfigured()) {
      return;
    }

    try {
      setIsSavingResume(true);
      setMessage("");
      await updateAdminResume(selectedResumeId, editableResume);
      await Promise.all([refreshDashboard(), loadResumeDetail(selectedResumeId)]);
      setMessage(`Resume ${selectedResumeId} updated successfully.`);
    } catch (error) {
      setMessage(getApiError(error, "Unable to update resume.").message);
    } finally {
      setIsSavingResume(false);
    }
  };

  const handleDeleteResume = async () => {
    if (!selectedResumeId || !isApiConfigured()) {
      return;
    }

    const confirmed = window.confirm(`Delete resume ${selectedResumeId}? This action cannot be undone.`);
    if (!confirmed) {
      return;
    }

    try {
      setIsDeletingResume(true);
      setMessage("");
      await deleteAdminResume(selectedResumeId);
      await refreshDashboard();
      setSelectedResumeId("");
      setSelectedDetail(null);
      setEditableResume(null);
      setMessage(`Resume ${selectedResumeId} deleted successfully.`);
    } catch (error) {
      setMessage(getApiError(error, "Unable to delete resume.").message);
    } finally {
      setIsDeletingResume(false);
    }
  };

  return (
    <div className="builder-shell">
      <header className="navbar">
        <div>
          <p className="eyebrow">Admin Panel</p>
          <h1>Resume Management Console</h1>
          <p className="muted-text">Manage resumes, toggles, logs, and share history.</p>
        </div>
      </header>

      {message && <p className="hint">{message}</p>}

      <div className="builder-layout">
        <section className="left-column">
          <section className="panel-card">
            <h2>Feature Controls</h2>
            <div className="admin-toggle-grid">
              {Object.keys(FLAG_LABELS).map((key) => (
                <label key={key} className="admin-toggle-item">
                  <span>{FLAG_LABELS[key]}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(featureFlags[key])}
                    onChange={(event) => handleToggleFlag(key, event.target.checked)}
                    disabled={isSavingFeatureFlags || isLoading || !isApiConfigured()}
                  />
                </label>
              ))}
            </div>
            <button
              type="button"
              onClick={handleSaveFeatureFlags}
              disabled={isSavingFeatureFlags || isLoading || !isApiConfigured()}
            >
              {isSavingFeatureFlags ? "Saving..." : "Save Toggles"}
            </button>
          </section>

          <section className="panel-card">
            <h2>All Resumes</h2>
            <label>
              Select Resume
              <select
                value={selectedResumeId}
                onChange={(event) => handleSelectResume(event.target.value)}
                disabled={isLoading || !isApiConfigured()}
              >
                <option value="">All Resume Data</option>
                {(resumes || []).map((resume) => (
                  <option key={resume.resumeId} value={resume.resumeId}>
                    {resume.resumeId} - {resume.fullName}
                  </option>
                ))}
              </select>
            </label>

            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Resume ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Downloads</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {(resumes || []).map((resume) => (
                    <tr
                      key={resume.resumeId}
                      className={resume.resumeId === selectedResumeId ? "active-row" : ""}
                    >
                      <td>{resume.resumeId}</td>
                      <td>{resume.fullName}</td>
                      <td>{resume.email}</td>
                      <td>{resume.downloadCount}</td>
                      <td>{formatDateTime(resume.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </section>

        <aside className="right-column">
          <section className="panel-card">
            <h2>Resume Editor</h2>
            {!selectedResumeId && <p className="hint">Select a resume to edit or delete.</p>}
            {selectedResumeId && editableResume && (
              <>
                <div className="grid-two">
                  <label>
                    Full Name
                    <input
                      type="text"
                      value={selectedBasics.fullName || ""}
                      onChange={(event) => handleResumeBasicChange("fullName", event.target.value)}
                    />
                  </label>
                  <label>
                    Title
                    <input
                      type="text"
                      value={selectedBasics.title || ""}
                      onChange={(event) => handleResumeBasicChange("title", event.target.value)}
                    />
                  </label>
                  <label>
                    Email
                    <input
                      type="email"
                      value={selectedBasics.email || ""}
                      onChange={(event) => handleResumeBasicChange("email", event.target.value)}
                    />
                  </label>
                  <label>
                    Phone
                    <input
                      type="tel"
                      value={selectedBasics.phone || ""}
                      onChange={(event) => handleResumeBasicChange("phone", event.target.value)}
                    />
                  </label>
                  <label>
                    Date Of Birth
                    <input
                      type="date"
                      value={selectedBasics.dob || ""}
                      onChange={(event) => handleResumeBasicChange("dob", event.target.value)}
                    />
                  </label>
                </div>

                <label>
                  Summary
                  <textarea
                    rows={4}
                    value={editableResume.summary || ""}
                    onChange={(event) => handleSummaryChange(event.target.value)}
                  />
                </label>

                <p className="hint">
                  Downloads: {selectedDetail?.resume?.downloadCount ?? 0} | Created:{" "}
                  {formatDateTime(selectedDetail?.resume?.createdAt)} | Updated:{" "}
                  {formatDateTime(selectedDetail?.resume?.updatedAt)}
                </p>

                <div className="action-grid">
                  <button type="button" onClick={handleSaveResume} disabled={isSavingResume || isDeletingResume}>
                    {isSavingResume ? "Saving..." : "Update Resume"}
                  </button>
                  <button
                    type="button"
                    className="remove-btn"
                    onClick={handleDeleteResume}
                    disabled={isDeletingResume || isSavingResume}
                  >
                    {isDeletingResume ? "Deleting..." : "Delete Resume"}
                  </button>
                </div>
              </>
            )}
          </section>

          <section className="panel-card">
            <h2>Share History</h2>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Resume ID</th>
                    <th>Method</th>
                    <th>Recipient</th>
                    <th>Status</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {currentShareHistory.map((row) => (
                    <tr key={row.id}>
                      <td>{row.resume_id}</td>
                      <td>{row.method}</td>
                      <td>{row.recipient}</td>
                      <td>{row.status}</td>
                      <td>{formatDateTime(row.timestamp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel-card">
            <h2>Activity Logs</h2>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Resume ID</th>
                    <th>Action</th>
                    <th>Details</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {currentActivityLogs.map((log) => (
                    <tr key={log.id}>
                      <td>{log.resume_id || "GLOBAL"}</td>
                      <td>{log.action}</td>
                      <td>{log.details || "-"}</td>
                      <td>{formatDateTime(log.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
