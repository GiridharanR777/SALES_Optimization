import { BarChart3 } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";

function parseNumeric(value) {
  if (typeof value === "number") return value;
  if (value == null) return 0;
  const n = Number(String(value).replace(/[^0-9.-]/g, ""));
  return Number.isNaN(n) ? 0 : n;
}

export default function BeforeAfterComparison({ beforeAfter = [] }) {
  const comparisonChartData = beforeAfter.slice(0, 6).map((row) => ({
    metric: row.kpi,
    Before: parseNumeric(row.before),
    After: parseNumeric(row.after),
  }));

  return (
    <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs mb-6">
      <div className="mb-4">
        <h3 className="text-[14.5px] font-bold text-ink-900 leading-tight">
          Before vs After Optimization
        </h3>
        <p className="text-[12px] text-ink-500 mt-0.5">
          Key operational metrics comparing pre-existing commercial baseline to post-optimization alignment
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Comparison Table */}
        <div className="lg:col-span-7 overflow-x-auto border border-border rounded-xl">
          <table className="w-full text-[13px] text-left">
            <thead className="bg-surface border-b border-border text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Metric KPI</th>
                <th className="px-4 py-3 text-right">Baseline (Before)</th>
                <th className="px-4 py-3 text-right">Optimized (After)</th>
                <th className="px-4 py-3 text-right">Change / Delta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {beforeAfter.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-ink-400 text-[13px]">
                    No target metrics were returned by the optimizer.
                  </td>
                </tr>
              )}
              {beforeAfter.map((row) => (
                <tr
                  key={row.kpi}
                  className={`transition-colors hover:bg-surface/60 ${
                    row.highlight ? "bg-accent-blue-light/30" : ""
                  }`}
                >
                  <td className="px-4 py-3 font-semibold text-ink-900">
                    <div className="flex items-center gap-2">
                      <span>{row.kpi}</span>
                      {row.highlight && (
                        <span className="text-[10px] font-bold bg-accent-blue/10 text-accent-blue px-1.5 py-0.5 rounded">
                          Key Focus
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono-num text-ink-600 font-medium">
                    {row.before}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-num text-ink-900 font-bold">
                    {row.after}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-num">
                    {row.change === "—" ? (
                      <span className="text-ink-400 font-normal">—</span>
                    ) : (
                      <span
                        className={`inline-flex items-center font-bold ${
                          row.isImproved ? "text-emerald-700" : "text-ink-700"
                        }`}
                      >
                        {row.change}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Visual Benchmark Bar Chart */}
        <div className="lg:col-span-5 bg-surface border border-border rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 mb-2">
            <BarChart3 size={14} className="text-accent-blue" />
            <h4 className="text-[12.5px] font-bold text-ink-900">Variance &amp; Travel Delta Benchmark</h4>
          </div>
          <div className="h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonChartData} margin={{ top: 10, right: 10, left: -25, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="metric"
                  tick={{ fontSize: 10, fill: "#64748B" }}
                  axisLine={{ stroke: "#E2E8F0" }}
                  tickLine={false}
                  interval={0}
                  angle={-10}
                  textAnchor="end"
                />
                <YAxis tick={{ fontSize: 10, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    fontSize: 12,
                    borderRadius: 8,
                    border: "1px solid #E2E8F0",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
                <Bar dataKey="Before" fill="#94A3B8" radius={[3, 3, 0, 0]} maxBarSize={18} />
                <Bar dataKey="After" fill="#0D9488" radius={[3, 3, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
