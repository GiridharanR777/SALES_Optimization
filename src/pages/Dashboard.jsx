import { useNavigate } from "react-router-dom";
import {
  Users,
  Building,
  MapPin,
  Building2,
  Gauge,
  Clock,
  TrendingUp,
  Sparkles,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import PageHeader from "../components/PageHeader";
import KPICard from "../components/KPICard";
import ChartCard from "../components/ChartCard";
import EmptyState from "../components/EmptyState";
import { useWorkflow } from "../context/WorkflowContext";

const PIE_COLORS = ["#1E50D8", "#0D9488", "#6366F1", "#D97706", "#0284C7", "#7C3AED"];

export default function Dashboard() {
  const navigate = useNavigate();
  const {
    optimizationHistory,
    viewHistoricalResult,
    currentDataset,
    cities,
    latestOptimizationResult,
  } = useWorkflow();

  const handleViewHistoryRun = async (id) => {
    await viewHistoricalResult(id);
    navigate("/results");
  };

  const storedResult = latestOptimizationResult?.accepted ? latestOptimizationResult : null;
  const summary = storedResult?.regionSummary;
  const chartData = storedResult?.chart_data;
  const workloadSeries = (chartData?.workload || []).map((row, i) => ({
    territory: String(row.name ?? row.rep ?? row.rep_id ?? row.territory ?? `T-${i + 1}`),
    workload: Number(row.After ?? row.after ?? row.workload ?? row.value ?? 0),
  }));
  const cityDistribution = (cities || []).map((city, i) => ({
    name: city,
    count: 1,
    color: PIE_COLORS[i % PIE_COLORS.length],
  }));

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <PageHeader
        title="Commercial Operations Overview"
        description="Territory alignment baseline, workload distribution, and regional sales operational equity."
        actions={
          <button
            type="button"
            onClick={() => navigate("/new-optimization")}
            className="inline-flex items-center gap-2 bg-accent-blue hover:bg-accent-blue-dark text-white text-[13px] font-semibold px-4 py-2 rounded-lg transition-all shadow-xs cursor-pointer"
          >
            <Sparkles size={14} />
            <span>New Optimization</span>
            <ArrowRight size={13} />
          </button>
        }
      />

      {/* 1. Overview KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        <KPICard
          label="Total HCPs"
          value={currentDataset?.hcp_count?.toLocaleString() || summary?.hcpCount?.toLocaleString() || "—"}
          icon={Users}
          accent="blue"
        />
        <KPICard
          label="Sales Reps"
          value={currentDataset?.rep_count ?? summary?.salesRepCount ?? "—"}
          icon={Building}
          accent="teal"
        />
        <KPICard
          label="Operating Cities"
          value={cities?.length || "—"}
          icon={MapPin}
          accent="blue"
        />
        <KPICard
          label="Territories"
          value={storedResult?.salesRepChanges?.length || currentDataset?.rep_count || "—"}
          icon={Building2}
          accent="teal"
        />
        <KPICard
          label="Avg Workload"
          value={storedResult?.optimizationImpact?.workloadImprovement || "—"}
          icon={Gauge}
          accent="blue"
        />
        <KPICard
          label="Travel Impact"
          value={storedResult?.optimizationImpact?.travelImprovement || "—"}
          icon={Clock}
          accent="warning"
        />
        <KPICard
          label="Rx Potential"
          value={
            typeof summary?.rxPotential === "number"
              ? summary.rxPotential.toLocaleString()
              : summary?.rxPotential || "—"
          }
          icon={TrendingUp}
          accent="teal"
        />
      </div>

      {/* 2. Performance & Regional Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Workload Distribution Chart */}
        <div className="lg:col-span-7">
          <ChartCard
            title="Workload Variance Across Baseline Territories"
            description="Baseline representative effort index prior to optimization"
          >
            <div className="h-[260px] w-full">
              {workloadSeries.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={workloadSeries}
                  margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="territory"
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    axisLine={{ stroke: "#E2E8F0" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 8,
                      border: "1px solid #E2E8F0",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                    }}
                  />
                  <Bar dataKey="workload" fill="#1E50D8" radius={[3, 3, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
              ) : (
                <EmptyState
                  icon={Gauge}
                  title="No workload chart yet"
                  description="Run an optimization to populate chart_data.workload."
                />
              )}
            </div>
          </ChartCard>
        </div>

        {/* Regional HCP Distribution */}
        <div className="lg:col-span-5">
          <ChartCard
            title="HCP Distribution by Market City"
            description="Commercial prescriber share across urban markets"
          >
            <div className="h-[260px] w-full">
              {cityDistribution.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={cityDistribution}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={85}
                    paddingAngle={2}
                  >
                    {cityDistribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 8,
                      border: "1px solid #E2E8F0",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 2 }} />
                </PieChart>
              </ResponsiveContainer>
              ) : (
                <EmptyState
                  icon={MapPin}
                  title="No city distribution yet"
                  description="Upload datasets to populate cities from the backend."
                />
              )}
            </div>
          </ChartCard>
        </div>
      </div>

      {/* 3. Recent Optimization Activity Table */}
      <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-[14.5px] font-bold text-ink-900 leading-tight">
              Recent Territory Optimization Activity
            </h3>
            <p className="text-[12px] text-ink-500 mt-0.5">
              Historical optimization and realignment records across regional divisions
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/history")}
            className="text-[12px] font-semibold text-accent-blue hover:text-accent-blue-dark transition-colors self-start sm:self-center cursor-pointer"
          >
            View All History →
          </button>
        </div>

        <div className="overflow-x-auto border border-border rounded-xl">
          <table className="w-full text-[13px] text-left min-w-[650px]">
            <thead className="bg-surface border-b border-border text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Date &amp; Scope</th>
                <th className="px-4 py-3">City &amp; Region</th>
                <th className="px-4 py-3 text-center">HCPs</th>
                <th className="px-4 py-3 text-center">Sales Reps</th>
                <th className="px-4 py-3">Optimization Impact</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {optimizationHistory.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink-400 text-[13px]">
                    No optimization runs yet. Start a new optimization to see activity here.
                  </td>
                </tr>
              )}
              {optimizationHistory.slice(0, 4).map((run) => (
                <tr key={run.id} className="hover:bg-surface/60 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-bold text-ink-900 leading-none">{run.date}</p>
                    <p className="text-[10.5px] text-ink-400 font-mono mt-0.5">{run.time}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 font-semibold text-ink-800">
                      <span>{run.city}</span>
                      <span className="text-ink-400 font-normal">→</span>
                      <span className="text-accent-blue font-bold">{run.region}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center font-mono-num font-medium text-ink-700">
                    {run.hcps}
                  </td>
                  <td className="px-4 py-3 text-center font-mono-num font-medium text-ink-700">
                    {run.salesReps}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      <CheckCircle2 size={11} />
                      {run.improvement}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleViewHistoryRun(run.id)}
                      className="text-[12px] font-semibold text-accent-blue hover:text-accent-blue-dark bg-accent-blue-light/50 hover:bg-accent-blue-light px-3 py-1 rounded-md border border-accent-blue/20 transition-colors cursor-pointer"
                    >
                      View Results
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
