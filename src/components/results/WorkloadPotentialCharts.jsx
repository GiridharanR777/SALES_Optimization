import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import ChartCard from "../ChartCard";
import EmptyState from "../EmptyState";
import { BarChart3, PieChart as PieChartIcon, ArrowRightLeft } from "lucide-react";

const COLORS = {
  before: "#94A3B8",
  after: "#1E50D8",
  target: "#0D9488",
  under: "#38BDF8",
  balanced: "#0D9488",
  over: "#F97316",
};

const UTIL_COLORS = {
  "Under Utilized": COLORS.under,
  Balanced: COLORS.balanced,
  "Over Utilized": COLORS.over,
};

const tooltipStyle = {
  fontSize: 12,
  borderRadius: 8,
  border: "1px solid #E2E8F0",
  boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
};

function asNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function normalizeWorkload(rows = []) {
  return rows.map((row, index) => ({
    name: String(row.name ?? row.rep ?? row.rep_id ?? row.repId ?? `Rep ${index + 1}`),
    Before: asNumber(row.Before ?? row.before ?? row.current ?? row.workload_before),
    After: asNumber(row.After ?? row.after ?? row.optimized ?? row.workload_after),
    Target: asNumber(row.Target ?? row.target ?? row.target_capacity ?? row.capacity),
  }));
}

function normalizePotential(rows = []) {
  return rows.map((row, index) => ({
    name: String(row.name ?? row.rep ?? row.rep_id ?? row.repId ?? `Rep ${index + 1}`),
    Before: asNumber(row.Before ?? row.before ?? row.current ?? row.potential_before),
    After: asNumber(row.After ?? row.after ?? row.optimized ?? row.potential_after),
  }));
}

function utilizationFromWorkload(rows = [], key = "After") {
  const counts = { "Under Utilized": 0, Balanced: 0, "Over Utilized": 0 };
  let used = 0;
  rows.forEach((row) => {
    const target = asNumber(row.Target);
    if (!target) return;
    used += 1;
    const actual = asNumber(row[key]);
    const pct = (actual / target) * 100;
    if (pct < 80) counts["Under Utilized"] += 1;
    else if (pct <= 120) counts.Balanced += 1;
    else counts["Over Utilized"] += 1;
  });
  if (!used) return [];
  return Object.entries(counts).map(([name, value]) => ({ name, value }));
}

function normalizeUtilization(series) {
  if (Array.isArray(series) && series.length) {
    return series.map((row) => ({
      name: row.name ?? row.label ?? row.bucket,
      value: asNumber(row.value ?? row.count),
    }));
  }
  if (series && typeof series === "object") {
    return [
      { name: "Under Utilized", value: asNumber(series.under ?? series.under_utilized) },
      { name: "Balanced", value: asNumber(series.balanced) },
      { name: "Over Utilized", value: asNumber(series.over ?? series.over_utilized) },
    ];
  }
  return [];
}

function normalizeReassignments(rows = [], flows = []) {
  if (Array.isArray(rows) && rows.length) {
    return rows.map((row, index) => ({
      label: row.label ?? `${row.from ?? row.previous_rep ?? "Rep"} → ${row.to ?? row.new_rep ?? "Rep"}`,
      count: asNumber(row.count ?? row.value ?? 1),
      key: `${row.label ?? index}`,
    }));
  }
  const counts = new Map();
  (flows || []).forEach((row) => {
    const from = row.previous_rep ?? row.from_rep ?? row.from;
    const to = row.new_rep ?? row.to_rep ?? row.to;
    if (!from || !to || String(from) === String(to)) return;
    const label = `${from} → ${to}`;
    counts.set(label, (counts.get(label) || 0) + 1);
  });
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

function GroupedBarChart({ data, keys, colors, emptyLabel, title, description, heightClass = "h-[280px]" }) {
  if (!data.length) {
    return (
      <ChartCard title={title} description={description}>
        <EmptyState icon={BarChart3} title="No chart data" description={emptyLabel} />
      </ChartCard>
    );
  }

  return (
    <ChartCard title={title} description={description}>
      <div className={`${heightClass} w-full`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={{ stroke: "#E2E8F0" }} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {keys.map((key) => (
              <Bar key={key} dataKey={key} fill={colors[key]} radius={[3, 3, 0, 0]} maxBarSize={18} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

function UtilizationDonut({ title, data, large = false }) {
  const total = data.reduce((sum, row) => sum + row.value, 0);
  return (
    <div className="flex flex-col h-full">
      <p className="text-[12px] font-bold text-ink-800 mb-1">{title}</p>
      {total ? (
        <div className={`${large ? "h-[340px]" : "h-[210px]"} w-full`}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="46%"
                innerRadius={large ? 72 : 48}
                outerRadius={large ? 118 : 78}
                paddingAngle={2}
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={UTIL_COLORS[entry.name] || COLORS.after} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState icon={PieChartIcon} title="No utilization data" description="Target capacity was not available for this run." />
      )}
    </div>
  );
}

export default function WorkloadPotentialCharts({ chartData, flows = [], view = "all" }) {
  const workload = normalizeWorkload(chartData?.workload);
  const potential = normalizePotential(chartData?.potential);
  const utilization = chartData?.utilization || chartData?.raw?.utilization || {};
  const utilBefore = normalizeUtilization(utilization.before).length
    ? normalizeUtilization(utilization.before)
    : utilizationFromWorkload(workload, "Before");
  const utilAfter = normalizeUtilization(utilization.after).length
    ? normalizeUtilization(utilization.after)
    : utilizationFromWorkload(workload, "After");
  const reassignments = normalizeReassignments(chartData?.reassignments || chartData?.raw?.reassignments, flows);
  const single = view !== "all";
  const chartHeight = single ? "h-[420px]" : "h-[280px]";

  const workloadChart = (
    <GroupedBarChart
      title="Workload by Representative"
      description="Before optimization, after optimization, and target capacity"
      data={workload}
      keys={["Before", "After", "Target"]}
      colors={{ Before: COLORS.before, After: COLORS.after, Target: COLORS.target }}
      emptyLabel="The backend did not return chart_data.workload."
      heightClass={chartHeight}
    />
  );
  const potentialChart = (
    <GroupedBarChart
      title="Sales Potential by Representative"
      description="Rx potential before and after optimization"
      data={potential}
      keys={["Before", "After"]}
      colors={{ Before: COLORS.before, After: COLORS.after }}
      emptyLabel="The backend did not return chart_data.potential."
      heightClass={chartHeight}
    />
  );
  const balanceChart = (
    <ChartCard
      title="Territory Balance"
      description="Share of representatives that are under, balanced, or over utilized"
    >
      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${single ? "min-h-[380px]" : ""}`}>
        <UtilizationDonut title="Before Optimization" data={utilBefore} large={single} />
        <UtilizationDonut title="After Optimization" data={utilAfter} large={single} />
      </div>
    </ChartCard>
  );
  const reassignmentChart = (
    <ChartCard
      title="Reassignment Distribution"
      description="Number of doctors moved between representatives"
    >
      {reassignments.length ? (
        <div className={`${chartHeight} w-full`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={reassignments}
              layout="vertical"
              margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="label"
                width={110}
                tick={{ fontSize: 11, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="count" name="Doctors moved" fill={COLORS.after} radius={[0, 3, 3, 0]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState
          icon={ArrowRightLeft}
          title="No reassignments"
          description="No doctors were moved between representatives in this run."
        />
      )}
    </ChartCard>
  );

  const charts = {
    workload: workloadChart,
    potential: potentialChart,
    balance: balanceChart,
    reassignment: reassignmentChart,
  };

  if (single && charts[view]) {
    return <section>{charts[view]}</section>;
  }

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-[14.5px] font-bold text-ink-900 leading-tight">Visualization</h3>
        <p className="text-[12px] text-ink-500 mt-0.5">
          Interactive workload, potential, utilization, and reassignment charts
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {workloadChart}
        {potentialChart}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {balanceChart}
        {reassignmentChart}
      </div>
    </section>
  );
}
