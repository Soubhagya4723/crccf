import axios from "axios";

export const DEFAULT_FEATURE_FLAGS = {
  download: true,
  print: true,
  email: true,
  whatsapp: true,
  passwordProtection: true,
};

const API_BASE_URL = String(import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
const apiClient = API_BASE_URL
  ? axios.create({
      baseURL: API_BASE_URL,
      timeout: 15_000,
    })
  : null;

function getClient() {
  if (!apiClient) {
    throw new Error("VITE_API_BASE_URL is not configured.");
  }
  return apiClient;
}

export function isApiConfigured() {
  return Boolean(apiClient);
}

export function getApiError(error, fallbackMessage = "Request failed.") {
  if (axios.isAxiosError(error)) {
    const response = error.response;
    const payload = response?.data || {};
    const validationErrors = Array.isArray(payload.errors) ? payload.errors.join(" ") : "";
    return {
      status: response?.status || null,
      message: payload.message || validationErrors || fallbackMessage,
    };
  }

  if (error instanceof Error) {
    return {
      status: null,
      message: error.message || fallbackMessage,
    };
  }

  return {
    status: null,
    message: fallbackMessage,
  };
}

export async function fetchFeatureFlags() {
  if (!apiClient) {
    return DEFAULT_FEATURE_FLAGS;
  }

  try {
    const response = await apiClient.get("/admin/feature-flags");
    return {
      ...DEFAULT_FEATURE_FLAGS,
      ...(response.data || {}),
    };
  } catch {
    return DEFAULT_FEATURE_FLAGS;
  }
}

export async function fetchAccessStatus() {
  if (!apiClient) {
    return {
      hasExpired: false,
      timeLeftSeconds: null,
      startedAt: null,
      expiresAt: null,
    };
  }

  const response = await apiClient.get("/access-status");
  return response.data;
}

export async function createResume(resume) {
  const response = await getClient().post("/resumes", { resume });
  return response.data;
}

export async function updateResume(resumeId, resume) {
  const response = await getClient().put(`/resumes/${resumeId}`, { resume });
  return response.data;
}

export async function generateResumePdf(resumeId) {
  const response = await getClient().post(`/resumes/${resumeId}/pdf`);
  return response.data;
}

export async function generatePrintUrl(resumeId) {
  const response = await getClient().post(`/resumes/${resumeId}/print`);
  return response.data;
}

export async function shareResumeByEmail(resumeId, recipient) {
  const response = await getClient().post(`/resumes/${resumeId}/share/email`, { recipient });
  return response.data;
}

export async function shareResumeByWhatsApp(resumeId, recipient) {
  const response = await getClient().post(`/resumes/${resumeId}/share/whatsapp`, { recipient });
  return response.data;
}

export async function fetchResumes() {
  const response = await getClient().get("/resumes");
  return response.data;
}

export async function fetchResumeById(resumeId) {
  const response = await getClient().get(`/resumes/${resumeId}`);
  return response.data;
}

export async function fetchResumeDownloadCount(resumeId) {
  const response = await getClient().get(`/resumes/${resumeId}/download-count`);
  return response.data;
}

export async function fetchResumeShareHistory(resumeId) {
  const response = await getClient().get(`/resumes/${resumeId}/share-history`);
  return response.data;
}

export async function fetchAdminResumes() {
  const response = await getClient().get("/admin/resumes");
  return response.data;
}

export async function fetchAdminResumeDetail(resumeId) {
  const response = await getClient().get(`/admin/resumes/${resumeId}`);
  return response.data;
}

export async function updateAdminResume(resumeId, resume) {
  const response = await getClient().put(`/admin/resumes/${resumeId}`, { resume });
  return response.data;
}

export async function deleteAdminResume(resumeId) {
  const response = await getClient().delete(`/admin/resumes/${resumeId}`);
  return response.data;
}

export async function updateFeatureFlags(flags) {
  const response = await getClient().put("/admin/feature-flags", flags);
  return response.data;
}

export async function fetchAdminShareHistory(resumeId) {
  const response = await getClient().get("/admin/share-history", {
    params: resumeId ? { resumeId } : undefined,
  });
  return response.data;
}

export async function fetchAdminActivityLogs(resumeId, limit = 100) {
  const response = await getClient().get("/admin/activity-logs", {
    params: {
      ...(resumeId ? { resumeId } : {}),
      limit,
    },
  });
  return response.data;
}
