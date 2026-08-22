const TOKEN_KEY = "territoryiq_token";

let sessionId = null;
let authToken = localStorage.getItem(TOKEN_KEY);

export function getApiBase() {
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0") {
      return "http://127.0.0.1:8000";
    }
  }
  return (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
}

export function getSessionId() {
  return sessionId;
}

export function setSessionId(id) {
  sessionId = id || null;
}

export function clearSessionId() {
  sessionId = null;
}

export function getAuthToken() {
  return authToken;
}

export function setAuthToken(token) {
  authToken = token || null;
  if (authToken) localStorage.setItem(TOKEN_KEY, authToken);
  else localStorage.removeItem(TOKEN_KEY);
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function extractErrorMessage(error) {
  if (!error) return "An unexpected error occurred.";
  if (typeof error === "string") return error;
  if (typeof error.detail === "string") return error.detail;
  if (Array.isArray(error.detail)) {
    return error.detail
      .map((item) => {
        if (typeof item === "string") return item;
        if (item?.msg) {
          const loc = Array.isArray(item.loc) ? item.loc.filter((p) => p !== "body").join(".") : "";
          return loc ? `${loc}: ${item.msg}` : item.msg;
        }
        return JSON.stringify(item);
      })
      .join("; ");
  }
  if (isPlainObject(error.detail)) {
    return error.detail.message || error.detail.error || JSON.stringify(error.detail);
  }
  if (error.message) return error.message;
  if (error.error) return typeof error.error === "string" ? error.error : JSON.stringify(error.error);
  try {
    return JSON.stringify(error);
  } catch {
    return "Request failed.";
  }
}

export function formatApiError(error) {
  const message = extractErrorMessage(error);
  const lower = message.toLowerCase();

  if (lower.includes("infeasible") || lower.includes("milp infeasible")) {
    return {
      title: "MILP infeasible",
      message,
      kind: "milp",
    };
  }
  if (lower.includes("groq")) {
    return {
      title: "Groq unavailable",
      message,
      kind: "groq",
    };
  }
  if (error?.code === "TIMEOUT" || lower.includes("did not respond in time")) {
    return {
      title: "Request timed out",
      message,
      kind: "timeout",
    };
  }
  if (
    error?.code === "MISSING_SESSION" ||
    lower.includes("missing session") ||
    lower.includes("session_id") ||
    lower.includes("no session")
  ) {
    return {
      title: "Missing session",
      message,
      kind: "session",
    };
  }
  if (lower.includes("sign in") || lower.includes("invalid email") || error?.status === 401) {
    return {
      title: "Authentication required",
      message,
      kind: "auth",
    };
  }
  if (Array.isArray(error?.detail) || lower.includes("validation") || error?.status === 422) {
    return {
      title: "Validation error",
      message,
      kind: "validation",
    };
  }
  return {
    title: "Request failed",
    message,
    kind: "generic",
  };
}

async function parseErrorBody(response) {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      const body = await response.json();
      if (isPlainObject(body)) {
        return { ...body, status: response.status };
      }
      return { detail: body, status: response.status };
    } catch {
      return { detail: `Request failed (${response.status})`, status: response.status };
    }
  }
  const text = await response.text();
  return { detail: text || `Request failed (${response.status})`, status: response.status };
}

function buildUrl(path, query = {}) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    params.set(key, String(value));
  });
  const qs = params.toString();
  return `${getApiBase()}${path}${qs ? `?${qs}` : ""}`;
}

function requireConfiguredApi() {
  if (!getApiBase()) {
    throw { detail: "VITE_API_URL is not configured for production environment.", code: "CONFIG" };
  }
}

function requireSessionIfNeeded(attachSession) {
  if (attachSession && !sessionId) {
    throw {
      detail: "Missing session. Upload the HCP and sales representative datasets first.",
      code: "MISSING_SESSION",
    };
  }
}

export async function api(path, options = {}) {
  const {
    method = "GET",
    query = {},
    json,
    formData,
    headers = {},
    attachSession = true,
    attachAuth = true,
    blob = false,
    signal,
    timeoutMs = 60000,
  } = options;

  requireConfiguredApi();
  requireSessionIfNeeded(attachSession);

  const queryWithSession = { ...query };
  if (attachSession && sessionId && method === "GET" && queryWithSession.session_id == null) {
    queryWithSession.session_id = sessionId;
  }

  const url = buildUrl(path, queryWithSession);
  const requestHeaders = {
    "bypass-tunnel-reminder": "true",
    ...headers
  };
  if (attachAuth && authToken) {
    requestHeaders.Authorization = `Bearer ${authToken}`;
  }

  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", onAbort, { once: true });
  }
  const timer = timeoutMs > 0 ? setTimeout(() => controller.abort(), timeoutMs) : null;
  const fetchOptions = { method, headers: requestHeaders, signal: controller.signal };

  if (formData) {
    if (attachSession && sessionId && !formData.has("session_id")) {
      formData.append("session_id", sessionId);
    }
    fetchOptions.body = formData;
  } else if (json !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
    const payload = attachSession && sessionId ? { session_id: sessionId, ...json } : json;
    fetchOptions.body = JSON.stringify(payload);
  }

  let response;
  try {
    response = await fetch(url, fetchOptions);
  } catch (firstError) {
    try {
      response = await fetch(url, fetchOptions);
    } catch (error) {
      const activeBase = getApiBase();
      const isBrowsingLocally = typeof window !== "undefined" && (
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1"
      );
      if (isBrowsingLocally && activeBase && !activeBase.includes("127.0.0.1") && !activeBase.includes("localhost")) {
        try {
          const fallbackParams = new URLSearchParams();
          Object.entries(queryWithSession).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== "") fallbackParams.set(k, String(v));
          });
          const fallbackQs = fallbackParams.toString();
          const fallbackUrl = `http://127.0.0.1:8000${path}${fallbackQs ? `?${fallbackQs}` : ""}`;
          response = await fetch(fallbackUrl, fetchOptions);
        } catch {
          // Ignore fallback error and throw formatted primary error below
        }
      }
      if (!response) {
        if (error?.name === "AbortError") {
          throw {
            detail: `The FastAPI backend at ${activeBase || "http://127.0.0.1:8000"} did not respond in time. Confirm the server is running, then try again.`,
            code: "TIMEOUT",
          };
        }
        throw {
          detail: `Cannot reach the FastAPI backend at ${activeBase || "http://127.0.0.1:8000"}. ${error?.message || "Network error"}`,
          code: "NETWORK",
        };
      }
    }
  } finally {
    if (timer) clearTimeout(timer);
    if (signal) signal.removeEventListener("abort", onAbort);
  }

  if (!response.ok) {
    throw await parseErrorBody(response);
  }

  if (blob) {
    const fileBlob = await response.blob();
    const disposition = response.headers.get("content-disposition") || "";
    const match = disposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
    const filename = match ? decodeURIComponent(match[1].replace(/"/g, "")) : "territoryiq-export.xlsx";
    return { blob: fileBlob, filename };
  }

  if (response.status === 204) return null;

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  return text ? { detail: text } : null;
}

export async function checkHealth() {
  return api("/api/health", { attachSession: false });
}

export function asList(payload, keys = []) {
  if (Array.isArray(payload)) return payload;
  if (!isPlainObject(payload)) return [];
  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
}

export function optionValue(item) {
  if (item == null) return "";
  if (typeof item === "string" || typeof item === "number") return String(item);
  return String(item.value ?? item.id ?? item.key ?? item.code ?? item.name ?? item.label ?? "");
}

export function optionLabel(item) {
  if (item == null) return "";
  if (typeof item === "string" || typeof item === "number") return String(item);
  return String(item.label ?? item.name ?? item.title ?? item.value ?? item.id ?? item.key ?? "");
}
