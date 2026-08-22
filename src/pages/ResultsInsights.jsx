import { AlertTriangle, ArrowDown, ArrowUp, Sparkles } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import PageHeader from "../components/PageHeader";
import DataTable from "../components/DataTable";
import { useWorkflow } from "../context/WorkflowContext";
import { BEFORE_AFTER_METRICS, KEY_IMPROVEMENTS, EXECUTIVE_SUMMARY } from "../data/mockData";

export default function ResultsInsights() {
  const { optimizationComplete } = useWorkflow();

  if (!optimizationComplete) {
    return (
      <div>
        <PageHeader title="Optimization Results &amp; Insights" description="Compare the current territory structure with the recommended alignment." />
        <div className="flex items-center gap-2 bg-warning-bg text-warning rounded-lg px-3 py-2.5 text-[13px] font-medium">
          <AlertTriangle size={15} />
          Run the MILP optimization first to view results and insights.
        </div>
      </div>
    );
  }

  const chartData = BEFORE_AFTER_METRICS.map((m) => ({ name: m.metric, Before: m.before, After: m.after }));

  return (
    <div>
      <PageHeader title="Optimization Results & Insights" description="Compare the current territory structure with the recommended alignment." />

      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full mb-5">
        Demo Result — Real K-Means + MILP integration will be connected later.
      </span>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {BEFORE_AFTER_METRICS.map((m) => (
          <div key={m.metric} className="bg-card border border-border rounded-xl p-4">
            <p className="text-[11.5px] font-medium text-ink-500 mb-2">{m.metric}</p>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[11px] text-ink-400">Before</p>
                <p className="text-[15px] font-bold font-mono-num text-ink-500">{m.before}{m.unit}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-ink-400">After</p>
                <p className={`text-[17px] font-bold font-mono-num ${m.improved === "up" ? "text-success" : "text-accent-blue"}`}>{m.after}{m.unit}</p>
              </div>
            </div>
            <div className={`mt-2 inline-flex items-center gap-1 text-[11px] font-semibold ${m.improved === "up" ? "text-success" : "text-success"}`}>
              {m.improved === "up" ? <ArrowUp size={11} /> : <ArrowDown size={11} />}
              {Math.abs(Math.round(((m.after - m.before) / m.before) * 100))}%
            </div>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-xl p-5 mb-6">
        <h3 className="text-[14px] font-semibold text-ink-900 mb-4">Before vs. After Comparison</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E3E8EF" />
            <XAxis dataKey="name" tick={{ fontSize: 10.5, fill: "#64748B" }} axisLine={{ stroke: "#E3E8EF" }} tickLine={false} interval={0} angle={-12} textAnchor="end" height={60} />
            <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #E3E8EF" }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="Before" fill="#94A3B8" radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar dataKey="After" fill="#0FA8A0" radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 mb-6">
        <div className="lg:col-span-3 bg-gradient-to-br from-navy-900 to-navy-800 rounded-xl p-6 text-white">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={16} className="text-accent-teal" />
            <h3 className="text-[14px] font-semibold">Executive Summary</h3>
          </div>
          <p className="text-[13.5px] leading-relaxed text-slate-200">{EXECUTIVE_SUMMARY}</p>
        </div>

        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5">
          <h3 className="text-[14px] font-semibold text-ink-900 mb-4">Key Improvements</h3>
          <ul className="space-y-3">
            {KEY_IMPROVEMENTS.map((k) => (
              <li key={k.label} className="flex items-start gap-2.5">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${k.direction === "up" ? "bg-success-bg text-success" : "bg-accent-blue/10 text-accent-blue"}`}>
                  {k.direction === "up" ? <ArrowUp size={13} /> : <ArrowDown size={13} />}
                </span>
                <div>
                  <p className="text-[13px] font-medium text-ink-900">{k.label}</p>
                  <p className="text-[12px] text-ink-500">{k.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-[14px] font-semibold text-ink-900 mb-4">Summary Table</h3>
        <DataTable
          columns={[
            { key: "metric", header: "Metric" },
            { key: "before", header: "Before", render: (r) => `${r.before}${r.unit}` },
            { key: "after", header: "After", render: (r) => `${r.after}${r.unit}` },
            {
              key: "change", header: "Change", render: (r) => {
                const diff = Math.round(((r.after - r.before) / r.before) * 100);
                return <span className={diff < 0 ? "text-success font-medium" : "text-success font-medium"}>{diff > 0 ? "+" : ""}{diff}%</span>;
              },
            },
          ]}
          rows={BEFORE_AFTER_METRICS}
        />
        <p className="text-[11.5px] text-ink-400 mt-4">
          All results shown are demo / mock values used to illustrate the workflow, until the real K-Means + MILP backend is connected.
        </p>
      </div>
    </div>
  );
}
