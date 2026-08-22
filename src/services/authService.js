import { api, setAuthToken, getAuthToken } from "./apiClient";

export async function signup({ name, email, password }) {
  const data = await api("/api/auth/signup", {
    method: "POST",
    json: { name, email, password },
    attachSession: false,
    attachAuth: false,
  });
  if (data?.token) setAuthToken(data.token);
  return data;
}

export async function login({ email, password }) {
  const data = await api("/api/auth/login", {
    method: "POST",
    json: { email, password },
    attachSession: false,
    attachAuth: false,
    timeoutMs: 45000,
  });
  if (data?.token) setAuthToken(data.token);
  return data;
}

export async function fetchCurrentUser() {
  if (!getAuthToken()) return null;
  const data = await api("/api/auth/me", { attachSession: false });
  return data?.user || null;
}

export function logout() {
  setAuthToken(null);
}

export async function listUploads() {
  const data = await api("/api/uploads", { attachSession: false });
  return data?.uploads || [];
}

export async function getLatestUpload() {
  const data = await api("/api/uploads/latest", { attachSession: false });
  return data?.upload || null;
}

export async function activateUpload(uploadId) {
  if (!uploadId) {
    throw { detail: "Upload id is required." };
  }
  return api(`/api/uploads/${uploadId}/activate`, {
    method: "POST",
    json: {},
    attachSession: false,
  });
}

export async function listUploadHcps(uploadId, limit = 50) {
  const data = await api(`/api/uploads/${uploadId}/hcps`, {
    attachSession: false,
    query: { limit },
  });
  return data?.rows || [];
}

export async function listUploadReps(uploadId, limit = 50) {
  const data = await api(`/api/uploads/${uploadId}/reps`, {
    attachSession: false,
    query: { limit },
  });
  return data?.rows || [];
}

export async function listHistory() {
  const data = await api("/api/history", { attachSession: false });
  return data?.history || [];
}

export async function getHistoryRun(runId) {
  return api(`/api/history/${runId}`, { attachSession: false });
}
