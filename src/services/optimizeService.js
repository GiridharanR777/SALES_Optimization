import { api } from "./apiClient";
import { mapOptimizeResult } from "./resultMapper";

export async function runOptimization(payload, context = {}) {
  const data = await api("/api/optimize", {
    method: "POST",
    timeoutMs: 180000,
    json: {
      city: payload.city,
      region: payload.region,
      priority: payload.priority,
      capacity: payload.capacity,
      capacity_mode: payload.capacity,
      workload_tolerance: payload.workload_tolerance,
      potential_tolerance: payload.potential_tolerance,
      max_reassignment: payload.max_reassignment,
      prompt: payload.prompt || undefined,
      ...(payload.session_id ? { session_id: payload.session_id } : {}),
    },
  });

  return mapOptimizeResult(data, context);
}

export async function acceptOptimization(sessionId) {
  return api("/api/optimize/accept", {
    method: "POST",
    json: sessionId ? { session_id: sessionId } : {},
  });
}

export async function rejectOptimization(sessionId) {
  return api("/api/optimize/reject", {
    method: "POST",
    json: sessionId ? { session_id: sessionId } : {},
  });
}
