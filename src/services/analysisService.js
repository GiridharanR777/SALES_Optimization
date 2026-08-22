import { api } from "./apiClient";

function pickSeriesPayload(result) {
  if (!result) return null;
  const raw = result.raw && typeof result.raw === "object" ? result.raw : result;
  const assignments = (raw.assignments || result.assignments || []).map((row) => ({
    travel_before: row.travel_before ?? row.travelBefore,
    travel_after: row.travel_after ?? row.travelAfter,
    medicine_matched_before: row.medicine_matched_before ?? row.medicineMatchedBefore,
    medicine_matched: row.medicine_matched ?? row.medicineMatched,
  }));
  const chart = raw.chart_data && !Array.isArray(raw.chart_data) ? raw.chart_data : result.chart_data?.raw;
  return {
    dashboard_summary: raw.dashboard_summary || result.dashboard_summary,
    business_impact: raw.business_impact || result.business_impact,
    target_metrics: raw.target_metrics || result.target_metrics,
    rep_comparison: raw.rep_comparison || result.rep_comparison || result.salesRepChanges,
    chart_data: chart || {
      workload: result.chart_data?.workload,
      potential: result.chart_data?.potential,
    },
    assignments,
    before_metrics: raw.before_metrics,
    after_metrics: raw.after_metrics,
  };
}

export async function getHypothesisTest(sessionId, result) {
  const payload = pickSeriesPayload(result);
  return api("/api/hypothesis-test", {
    method: "POST",
    json: {
      session_id: sessionId,
      result: payload,
    },
    attachSession: Boolean(sessionId),
  });
}
