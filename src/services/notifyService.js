import { api } from "./apiClient";

export async function notifyRepresentatives(sessionId, repIds) {
  return api("/api/notify-reps", {
    method: "POST",
    json: {
      session_id: sessionId,
      rep_ids: repIds,
    },
    timeoutMs: 120000,
  });
}
