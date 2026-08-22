import { api } from "./apiClient";

export async function extractIntent(prompt, sessionId) {
  if (!prompt?.trim()) {
    throw { detail: "Enter a natural language prompt before extracting intent." };
  }

  const data = await api("/api/extract-intent", {
    method: "POST",
    timeoutMs: 60000,
    json: {
      prompt: prompt.trim(),
      ...(sessionId ? { session_id: sessionId } : {}),
    },
  });

    return {
        priority: data?.priority ?? data?.business_goal ?? data?.goal ?? "",
        capacity: data?.capacity ?? data?.capacity_mode ?? data?.mode ?? "",
        workload_tolerance: data?.workload_tolerance ?? data?.workloadTolerance ?? null,
        potential_tolerance: data?.potential_tolerance ?? data?.potentialTolerance ?? null,
        max_reassignment: data?.max_reassignment ?? data?.maxReassignment ?? data?.max_reassignment_pct ?? null,
        explanation: data?.explanation ?? data?.reason ?? data?.summary ?? "",
        detected_city: data?.detected_city ?? data?.detectedCity ?? "",
        detected_region: data?.detected_region ?? data?.detectedRegion ?? "",
        raw: data,
    };
}

export async function lockAssignment({ hcpId, repId, sessionId }) {
  if (!hcpId) {
    throw { detail: "HCP ID is required to lock an assignment." };
  }

  return api("/api/lock", {
    method: "POST",
    json: {
      hcp_id: hcpId,
      ...(repId ? { rep_id: repId } : {}),
      ...(sessionId ? { session_id: sessionId } : {}),
    },
  });
}

export async function unlockAssignment(hcpId, sessionId) {
  if (!hcpId) {
    throw { detail: "HCP ID is required to unlock an assignment." };
  }

  return api(`/api/lock/${encodeURIComponent(hcpId)}`, {
    method: "DELETE",
    query: sessionId ? { session_id: sessionId } : {},
  });
}
