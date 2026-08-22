function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function pick(source, ...keys) {
  if (!isPlainObject(source)) return undefined;
  for (const key of keys) {
    if (source[key] !== undefined && source[key] !== null) return source[key];
  }
  return undefined;
}

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  if (isPlainObject(value)) {
    if (Array.isArray(value.items)) return value.items;
    if (Array.isArray(value.data)) return value.data;
    if (Array.isArray(value.rows)) return value.rows;
  }
  return [];
}

function formatNumber(value) {
  if (value == null || value === "") return "—";
  if (typeof value === "number") return value.toLocaleString();
  return String(value);
}

function formatPercent(value) {
  if (value == null || value === "") return "—";
  if (typeof value === "number") {
    const n = Math.abs(value) <= 1 ? value * 100 : value;
    return `${n.toFixed(1)}%`;
  }
  return String(value);
}

function formatDelta(value) {
  if (value == null || value === "") return "—";
  const raw = typeof value === "number" ? value : String(value);
  if (typeof raw === "number") {
    const n = Math.abs(raw) <= 1 ? raw * 100 : raw;
    const arrow = n < 0 || Object.is(n, -0) ? "↓" : n > 0 ? "↑" : "";
    return `${arrow} ${Math.abs(n).toFixed(1)}%`.trim();
  }
  return String(raw);
}

function mapDashboardSummary(raw, context = {}) {
  const summary = pick(raw, "dashboard_summary", "dashboardSummary", "summary") || {};
  return {
    city: pick(summary, "city") || context.city || "",
    region: pick(summary, "region") || context.region || "",
    hcpCount: pick(summary, "hcp_count", "hcpCount", "total_hcps", "hcps") ?? context.hcpCount ?? 0,
    salesRepCount: pick(summary, "rep_count", "repCount", "sales_rep_count", "reps") ?? context.repCount ?? 0,
    rxPotential: pick(summary, "rx_potential", "rxPotential", "potential", "total_potential") ?? "—",
    status: pick(summary, "status", "solver_status") || "Optimal",
    medicineMatchBefore: pick(summary, "medicine_match_before", "medicineMatchBefore"),
    medicineMatchAfter: pick(summary, "medicine_match_after", "medicineMatchAfter"),
    raw: summary,
  };
}

function inferUnit(kpi) {
  const name = String(kpi || "").toLowerCase();
  if (name.includes("imbalance") || name.includes("match") || name.includes("percent")) return "%";
  if (name.includes("travel") || name.includes("time")) return "min";
  return "";
}

function numericValue(value) {
  if (typeof value === "number") return value;
  const n = Number(String(value ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isNaN(n) ? null : n;
}

function isLowerBetter(row, kpi = "") {
  return (
    Boolean(pick(row, "lower_is_better", "lowerIsBetter")) ||
    String(kpi || pick(row, "kpi", "metric") || "").toLowerCase().includes("imbalance") ||
    String(kpi || pick(row, "kpi", "metric") || "").toLowerCase().includes("travel")
  );
}

function improvementPctFromRow(row, before, after, lowerIsBetter) {
  const explicit = numericValue(pick(row, "improvement_pct", "improvementPct"));
  if (explicit != null) return explicit;
  if (before == null || after == null) return 0;
  if (before === 0) {
    if (after === 0) return 0;
    return lowerIsBetter ? (after > 0 ? -100 : 100) : after > 0 ? 100 : 0;
  }
  if (lowerIsBetter) return Number((((before - after) / Math.abs(before)) * 100).toFixed(1));
  return Number((((after - before) / Math.abs(before)) * 100).toFixed(1));
}

function deriveMetricStatus(_row, improvementPct) {
  if (improvementPct > 0.5) return "Achieved";
  if (improvementPct >= -0.5) return "Unchanged";
  return "Needs Improvement";
}

function mapBusinessImpact(raw) {
  const impact = pick(raw, "business_impact", "businessImpact", "impact") || {};
  return {
    travelImprovement: formatPercent(
      pick(impact, "travel_reduced_pct", "travel_improvement", "travelImprovement", "travel_reduction", "travel")
    ),
    workloadImprovement: formatPercent(
      pick(
        impact,
        "workload_imbalance_reduced_pct",
        "workload_improvement",
        "workloadImprovement",
        "workload_cv_reduction",
        "workload"
      )
    ),
    potentialImprovement: formatPercent(
      pick(impact, "potential_imbalance_reduced_pct", "potential_improvement", "potentialImprovement")
    ),
    accountContinuity: formatPercent(
      pick(impact, "relationship_stability_pct", "account_continuity", "continuity", "relationship_continuity")
    ),
    reassignedHCPs: pick(impact, "reassigned_hcps", "reassignedHCPs", "reassignments") ?? 0,
    medicineAlignment: formatPercent(
      pick(impact, "medicine_alignment_improvement", "medicineAlignment", "medicine_match_improvement")
    ),
    workloadImbalanceReducedPct: formatPercent(
      pick(impact, "workload_imbalance_reduced_pct", "workload_improvement")
    ),
    potentialImbalanceReducedPct: formatPercent(
      pick(impact, "potential_imbalance_reduced_pct", "potential_improvement")
    ),
    travelReducedPct: formatPercent(pick(impact, "travel_reduced_pct", "travel_improvement")),
    relationshipStabilityPct: formatPercent(
      pick(impact, "relationship_stability_pct", "account_continuity")
    ),
    optimizationImprovementPct: formatPercent(
      pick(impact, "optimization_improvement_pct", "optimizationImprovement")
    ),
    raw: impact,
  };
}

function mapTargetMetrics(raw) {
  const metrics = pick(raw, "target_metrics", "targetMetrics", "before_after", "beforeAfter") || {};
  const rows = asArray(metrics);

  if (rows.length > 0) {
    return rows.map((row, index) => {
      const kpi = pick(row, "kpi", "metric", "name", "label") || `Metric ${index + 1}`;
      const before = pick(row, "before", "baseline", "current");
      const after = pick(row, "after", "optimized");
      const lowerIsBetter = isLowerBetter(row, kpi);
      const improvementPct = improvementPctFromRow(row, numericValue(before), numericValue(after), lowerIsBetter);
      return {
        kpi,
        before,
        after,
        improvementPct,
        status: deriveMetricStatus(row, improvementPct),
        unit: pick(row, "unit") || inferUnit(kpi),
        change: formatDelta(pick(row, "change", "delta", "improvement")),
        trend: pick(row, "trend") || "neutral",
        isImproved: improvementPct >= 0,
        highlight: Boolean(pick(row, "highlight")),
        lowerIsBetter,
      };
    });
  }

  if (isPlainObject(metrics) && Object.keys(metrics).length > 0) {
    return Object.entries(metrics).map(([key, value]) => {
      if (isPlainObject(value)) {
        return {
          kpi: key.replace(/_/g, " "),
          before: formatNumber(pick(value, "before", "baseline", "current")),
          after: formatNumber(pick(value, "after", "optimized")),
          change: formatDelta(pick(value, "change", "delta")),
          trend: "neutral",
          isImproved: true,
        };
      }
      return {
        kpi: key.replace(/_/g, " "),
        before: "—",
        after: formatNumber(value),
        change: "—",
        trend: "neutral",
        isImproved: null,
      };
    });
  }

  return [];
}

function mapRepComparison(raw) {
  const rows = asArray(pick(raw, "rep_comparison", "repComparison", "salesRepChanges", "reps"));
  return rows.map((row, index) => ({
    repId: String(pick(row, "rep_id", "repId", "id", "sales_rep") || `REP-${index + 1}`),
    repName: pick(row, "rep_name", "repName", "name") || `Sales Rep ${index + 1}`,
    hcpsBefore: pick(row, "hcps_before", "hcpsBefore", "hcp_before") ?? "—",
    hcpsAfter: pick(row, "hcps_after", "hcpsAfter", "hcp_after") ?? "—",
    workloadBefore: pick(row, "workload_before", "workloadBefore") ?? "—",
    workloadAfter: pick(row, "workload_after", "workloadAfter") ?? "—",
    travelBefore: pick(row, "travel_before", "travelBefore") ?? "—",
    travelAfter: pick(row, "travel_after", "travelAfter") ?? "—",
    medicineType: pick(row, "medicine_type", "medicineType", "therapy") || "—",
    medicine: pick(row, "medicine", "product") || "—",
    status: pick(row, "status") || "Optimized",
    raw: row,
  }));
}

function mapAssignments(raw) {
  return asArray(pick(raw, "assignments", "assignment_table", "hcp_assignments"));
}

function mapFlows(raw) {
  return asArray(pick(raw, "flows", "reassignments", "hcp_flows"));
}

function mapHcpReassignment(raw, summary) {
  const flows = mapFlows(raw);
  const assignments = mapAssignments(raw);
  const impact = pick(raw, "business_impact", "businessImpact") || {};
  const total = summary.hcpCount || assignments.length || 0;
  const reassignedCount =
    pick(impact, "reassigned_hcps", "reassignedHCPs") ??
    flows.length ??
    0;
  const continuityValue = pick(impact, "account_continuity", "continuity", "relationship_continuity");
  const continuity =
    typeof continuityValue === "number"
      ? Math.abs(continuityValue) <= 1
        ? Number((continuityValue * 100).toFixed(1))
        : Number(continuityValue)
      : Number.parseFloat(continuityValue) || (total ? Number((((total - reassignedCount) / total) * 100).toFixed(1)) : 0);

  const sampleReassignments = (flows.length ? flows : assignments.filter((row) => {
    const from = pick(row, "previous_rep", "from_rep", "old_rep");
    const to = pick(row, "new_rep", "to_rep", "rep_id");
    return from && to && String(from) !== String(to);
  })).slice(0, 25).map((row, index) => ({
    hcpId: String(pick(row, "hcp_id", "hcpId", "id") || `HCP-${index + 1}`),
    hcpName: pick(row, "hcp_name", "hcpName", "name") || pick(row, "hcp_id", "hcpId") || "HCP",
    specialty: pick(row, "specialty", "speciality") || "—",
    previousRep: pick(row, "previous_rep", "from_rep", "old_rep", "current_rep") || "—",
    newRep: pick(row, "new_rep", "to_rep", "rep_id", "optimized_rep") || "—",
    reason: pick(row, "reason", "rationale", "explanation") || "Optimization reassignment",
    rxPotential: formatNumber(pick(row, "rx_potential", "potential", "rxPotential")),
    medicineMatched: pick(row, "medicine_matched", "medicineMatched"),
  }));

  return {
    reassignedCount,
    totalHCPs: total,
    relationshipContinuity: continuity,
    continuityPreservedCount: Math.max(total - reassignedCount, 0),
    sampleReassignments,
  };
}

export function mapChartData(raw) {
  const chartData = pick(raw, "chart_data", "chartData") || {};
  return {
    workload: asArray(pick(chartData, "workload", "workloads")),
    potential: asArray(pick(chartData, "potential", "rx_potential", "potentials")),
    utilization: pick(chartData, "utilization", "balance", "territory_balance") || {},
    reassignments: asArray(pick(chartData, "reassignments", "reassignment_flows")),
    raw: chartData,
  };
}

export function mapMapData(raw) {
  const mapData = pick(raw, "map_data", "mapData") || {};
  return {
    current: asArray(
      pick(mapData, "current", "current_territory", "currentTerritory", "before", "baseline")
    ),
    optimized: asArray(
      pick(mapData, "optimized", "optimized_territory", "optimizedTerritory", "after")
    ),
    raw: mapData,
  };
}

export function mapOptimizeResult(raw = {}, context = {}) {
  const regionSummary = mapDashboardSummary(raw, context);
  const optimizationImpact = mapBusinessImpact(raw);
  const chartData = mapChartData(raw);
  const mapData = mapMapData(raw);

  const accepted = Boolean(pick(raw, "accepted"));
  const decision = pick(raw, "decision") || (accepted ? "accepted" : "pending");

  return {
    id: pick(raw, "id", "job_id", "run_id") || `OPT-${Date.now()}`,
    createdAt: pick(raw, "created_at", "createdAt") || new Date().toISOString(),
    status: pick(raw, "status") || regionSummary.status || "Completed",
    accepted,
    decision,
    regionSummary,
    optimizationImpact,
    beforeAfter: mapTargetMetrics(raw),
    salesRepChanges: mapRepComparison(raw),
    hcpReassignment: mapHcpReassignment(raw, regionSummary),
    dashboard_summary: regionSummary.raw,
    business_impact: optimizationImpact.raw,
    target_metrics: pick(raw, "target_metrics", "targetMetrics") || {},
    rep_comparison: pick(raw, "rep_comparison", "repComparison") || [],
    flows: mapFlows(raw),
    proof_metrics: pick(raw, "proof_metrics", "proofMetrics") || {},
    audit_results: pick(raw, "audit_results", "auditResults") || {},
    assignments: mapAssignments(raw),
    map_data: mapData,
    chart_data: chartData,
    completionMessage: {
      title: "Optimization Completed Successfully",
      description:
        pick(raw, "message", "completion_message") ||
        "Hybrid MILP optimization finished. Review dashboard metrics, charts, map, and assignments below.",
    },
    raw,
  };
}

export function buildHistoryEntry(result) {
  const summary = result.regionSummary || {};
  const impact = result.optimizationImpact || {};
  const created = result.createdAt ? new Date(result.createdAt) : new Date();
  return {
    id: result.id,
    date: created.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }),
    time: created.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
    city: summary.city,
    region: summary.region,
    status: result.status || "Completed",
    hcps: summary.hcpCount,
    salesReps: summary.salesRepCount,
    rxPotential: formatNumber(summary.rxPotential),
    improvement: `${impact.workloadImprovement || "—"} workload improvement`,
    travelReduction: impact.travelImprovement || "—",
    continuity: impact.accountContinuity || "—",
    result,
  };
}

export { formatNumber, formatPercent };
