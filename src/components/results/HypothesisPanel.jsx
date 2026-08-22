import { FlaskConical, Loader2 } from "lucide-react";
import EmptyState from "../EmptyState";
import ErrorAlert from "../ErrorAlert";

function formatNumber(value, unit) {
  if (value == null || value === "") return "—";
  const n = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(n)) return String(value);
  const text = Number.isInteger(n)
    ? n.toLocaleString()
    : n.toLocaleString(undefined, { maximumFractionDigits: 4 });
  if (unit === "%") return `${text}%`;
  if (unit === "min") return `${text} min`;
  return text;
}

function formatPValue(value) {
  if (value == null || value === "") return "—";
  const n = Number(value);
  if (Number.isNaN(n)) return "—";
  if (n < 0.0001) return "<0.0001";
  return n.toFixed(4);
}

function formatStatistic(value) {
  if (value == null || value === "") return "—";
  const n = Number(value);
  if (Number.isNaN(n)) return "—";
  return n.toFixed(4);
}

function testRows(data) {
  if (Array.isArray(data?.tests) && data.tests.length) return data.tests;
  const fallback = [
    { key: "workload", metric: "Workload" },
    { key: "workload_equity", metric: "Workload Equity" },
    { key: "potential", metric: "Sales Potential" },
    { key: "travel", metric: "Travel Time", unit: "min" },
    { key: "medicine_alignment", metric: "Specialty-Medicine Match", unit: "%" },
  ];
  return fallback
    .filter((item) => data?.[item.key])
    .map((item) => ({
      metric: item.metric,
      unit: item.unit || "",
      ...data[item.key],
      current: data[item.key].mean_before ?? data[item.key].current,
      optimized: data[item.key].mean_after ?? data[item.key].optimized,
    }));
}

export default function HypothesisPanel({ hypothesis, onRun, disabled }) {
  const { data, loading, error } = hypothesis || {};
  const rows = data ? testRows(data) : [];

  return (
    <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-[14.5px] font-bold text-ink-900 leading-tight">Hypothesis Testing</h3>
          <p className="text-[12px] text-ink-500 mt-0.5">
            Paired tests on the same current vs optimized values shown in Results & Insights.
          </p>
        </div>
        <button
          type="button"
          onClick={onRun}
          disabled={disabled || loading}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-semibold ${
            disabled || loading
              ? "bg-surface-alt text-ink-400 border border-border cursor-not-allowed"
              : "bg-accent-blue text-white hover:bg-accent-blue-dark cursor-pointer"
          }`}
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <FlaskConical size={14} />}
          <span>{loading ? "Running tests..." : "Run Hypothesis Tests"}</span>
        </button>
      </div>

      {error && <ErrorAlert error={error} className="mb-4" />}

      {loading && (
        <div className="flex items-center justify-center py-10 text-[13px] text-ink-500 gap-2">
          <Loader2 size={16} className="animate-spin text-accent-blue" />
          Calculating statistical results from MILP Results & Insights...
        </div>
      )}

      {!loading && !data && !error && (
        <EmptyState
          icon={FlaskConical}
          title="No hypothesis results yet"
          description="Run hypothesis tests after optimization to display p-values and significance."
        />
      )}

      {!loading && data && (
        <div className="space-y-3">
          <p className="text-[12px] text-ink-500">
            Source: {data.source || "MILP Results & Insights"}
            {data.n_representatives != null ? ` · ${data.n_representatives} representatives` : ""}
            {data.n_doctors != null ? ` · ${data.n_doctors} doctors` : ""}
            . Significance at α = 0.05.
          </p>
          <div className="overflow-x-auto border border-border rounded-xl">
            <table className="w-full text-[13px] text-left min-w-[860px]">
              <thead className="bg-surface border-b border-border text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Metric</th>
                  <th className="px-4 py-3 text-right">Current</th>
                  <th className="px-4 py-3 text-right">Optimized</th>
                  <th className="px-4 py-3">Test</th>
                  <th className="px-4 py-3 text-right">N</th>
                  <th className="px-4 py-3 text-right">Statistic</th>
                  <th className="px-4 py-3 text-right">P-value</th>
                  <th className="px-4 py-3">Significant</th>
                  <th className="px-4 py-3">Interpretation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => {
                  const significant = Boolean(row.significant);
                  return (
                    <tr key={row.metric} className="hover:bg-surface/60 transition-colors align-top">
                      <td className="px-4 py-3 font-semibold text-ink-900">{row.metric}</td>
                      <td className="px-4 py-3 text-right font-mono-num text-ink-600">
                        {formatNumber(row.current ?? row.mean_before, row.unit)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num font-bold text-ink-900">
                        {formatNumber(row.optimized ?? row.mean_after, row.unit)}
                      </td>
                      <td className="px-4 py-3 text-ink-700">{row.test || "—"}</td>
                      <td className="px-4 py-3 text-right font-mono-num text-ink-700">{row.n ?? "—"}</td>
                      <td className="px-4 py-3 text-right font-mono-num text-ink-700">
                        {formatStatistic(row.statistic)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-ink-700">
                        {formatPValue(row.p_value)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center text-[11.5px] font-semibold border px-2.5 py-1 rounded-full ${
                            significant
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-slate-100 text-slate-700 border-slate-300"
                          }`}
                        >
                          {significant ? "Yes" : "No"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[12.5px] text-ink-600 max-w-[280px]">
                        {row.interpretation || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
