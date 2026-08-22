import { useMemo, useState } from "react";
import { ArrowUpDown } from "lucide-react";

const STATUS_STYLES = {
  Achieved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Unchanged: "bg-slate-100 text-slate-700 border-slate-300",
  "Needs Improvement": "bg-rose-50 text-rose-800 border-rose-200",
};

const STATUS_ICON = {
  Achieved: "✅",
  Unchanged: "⚪",
  "Needs Improvement": "❌",
};

function numericValue(value) {
  if (typeof value === "number") return value;
  const n = Number(String(value ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isNaN(n) ? null : n;
}

function formatCell(value, unit) {
  if (value == null || value === "") return "—";
  const suffix = unit ? (unit === "%" ? "%" : ` ${unit}`) : "";
  if (typeof value === "number") {
    const formatted = Number.isInteger(value)
      ? value.toLocaleString()
      : value.toLocaleString(undefined, { maximumFractionDigits: 1 });
    return `${formatted}${suffix}`;
  }
  const text = String(value);
  if (unit && !text.includes(unit)) return `${text}${suffix}`;
  return text;
}

function improvementValue(row) {
  if (row?.improvementPct != null && row.improvementPct !== "") {
    const n = numericValue(row.improvementPct);
    if (n != null) return n;
  }
  const before = numericValue(row?.before);
  const after = numericValue(row?.after);
  if (before == null || after == null) return null;
  if (before === 0) {
    if (after === 0) return 0;
    return row?.lowerIsBetter ? (after > 0 ? -100 : 100) : after > 0 ? 100 : 0;
  }
  if (row?.lowerIsBetter) return Number((((before - after) / Math.abs(before)) * 100).toFixed(1));
  return Number((((after - before) / Math.abs(before)) * 100).toFixed(1));
}

function formatImprovement(pct) {
  if (pct == null) return "—";
  const abs = Math.abs(pct).toFixed(1);
  if (pct > 0.05) return `+${abs}%`;
  if (pct < -0.05) return `-${abs}%`;
  return "0%";
}

function improvementClass(pct) {
  if (pct == null) return "text-ink-400";
  if (pct > 0.05) return "text-emerald-700";
  if (pct < -0.05) return "text-rose-700";
  return "text-ink-500";
}

function statusFromImprovement(_row, pct) {
  if (pct == null) return "Unchanged";
  if (pct > 0.5) return "Achieved";
  if (pct >= -0.5) return "Unchanged";
  return "Needs Improvement";
}

function compareValues(a, b) {
  const na = Number(String(a).replace(/[^0-9.-]/g, ""));
  const nb = Number(String(b).replace(/[^0-9.-]/g, ""));
  if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
  return String(a ?? "").localeCompare(String(b ?? ""), undefined, { numeric: true, sensitivity: "base" });
}

export default function TargetMetricsTable({ metrics = [] }) {
  const [sortKey, setSortKey] = useState("kpi");
  const [sortDir, setSortDir] = useState("asc");

  const decorated = useMemo(
    () =>
      (metrics || []).map((row) => {
        const improvementPct = improvementValue(row);
        return {
          ...row,
          improvementPct,
          status: statusFromImprovement(row, improvementPct),
        };
      }),
    [metrics]
  );

  const rows = useMemo(() => {
    const next = [...decorated];
    next.sort((a, b) => {
      const left = sortKey === "improvementPct" ? a.improvementPct : a?.[sortKey];
      const right = sortKey === "improvementPct" ? b.improvementPct : b?.[sortKey];
      const delta = compareValues(left, right);
      return sortDir === "asc" ? delta : -delta;
    });
    return next;
  }, [decorated, sortKey, sortDir]);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((dir) => (dir === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDir(key === "kpi" || key === "status" ? "asc" : "desc");
  };

  const columns = [
    { key: "kpi", header: "Metric", align: "text-left" },
    { key: "before", header: "Current", align: "text-right" },
    { key: "after", header: "Optimized", align: "text-right" },
    { key: "improvementPct", header: "Improvement", align: "text-right" },
    { key: "status", header: "Status", align: "text-left" },
  ];

  return (
    <section className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="mb-4">
        <h3 className="text-[14.5px] font-bold text-ink-900 leading-tight">Target Metrics</h3>
        <p className="text-[12px] text-ink-500 mt-0.5">
          Current vs optimized values with percentage improvement. Positive percentages mean the metric got better.
        </p>
      </div>

      <div className="overflow-x-auto border border-border rounded-xl">
        <table className="w-full text-[13px] text-left min-w-[640px]">
          <thead className="bg-surface border-b border-border text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={`px-4 py-3 ${col.align}`}>
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className="inline-flex items-center gap-1.5 cursor-pointer hover:text-ink-900"
                  >
                    {col.header}
                    <ArrowUpDown size={11} className={sortKey === col.key ? "text-accent-blue" : "text-ink-400"} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-ink-400 text-[13px]">
                  No target metrics were returned by the optimizer.
                </td>
              </tr>
            )}
            {rows.map((row) => {
              const status = row.status || "Unchanged";
              return (
                <tr key={row.kpi} className="hover:bg-surface/60 transition-colors">
                  <td className="px-4 py-3 font-semibold text-ink-900">{row.kpi}</td>
                  <td className="px-4 py-3 text-right font-mono-num text-ink-600">{formatCell(row.before, row.unit)}</td>
                  <td className="px-4 py-3 text-right font-mono-num font-bold text-ink-900">{formatCell(row.after, row.unit)}</td>
                  <td className={`px-4 py-3 text-right font-mono-num font-bold ${improvementClass(row.improvementPct)}`}>
                    {formatImprovement(row.improvementPct)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11.5px] font-semibold border px-2.5 py-1 rounded-full ${
                        STATUS_STYLES[status] || STATUS_STYLES.Unchanged
                      }`}
                    >
                      <span>{STATUS_ICON[status] || "⚪"}</span>
                      {status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
