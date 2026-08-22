import { api } from "./apiClient";

export async function exportExcel(sessionId) {
  const { blob, filename } = await api("/api/export", {
    query: sessionId ? { session_id: sessionId } : {},
    blob: true,
    timeoutMs: 60000,
  });

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename || "territoryiq-export.xlsx";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);

  return { filename };
}
