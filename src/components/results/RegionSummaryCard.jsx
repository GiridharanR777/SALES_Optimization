import { MapPin, Users, UserCheck, TrendingUp, CheckCircle2 } from "lucide-react";

export default function RegionSummaryCard({ regionSummary }) {
  if (!regionSummary) return null;

  const { city, region, hcpCount, salesRepCount, rxPotential } = regionSummary;

  const metrics = [
    {
      key: "hcps",
      label: "Total HCPs",
      value: hcpCount?.toLocaleString() || "—",
      icon: Users,
      iconClass: "text-accent-teal",
    },
    {
      key: "reps",
      label: "Sales Reps",
      value: salesRepCount || "—",
      icon: UserCheck,
      iconClass: "text-accent-blue",
    },
    {
      key: "rx",
      label: "Rx Potential",
      value: typeof rxPotential === "number" ? rxPotential.toLocaleString() : rxPotential || "—",
      icon: TrendingUp,
      iconClass: "text-warning",
    },
    {
      key: "match",
      label: "Medicine Match",
      value:
        regionSummary.medicineMatchAfter != null
          ? `${regionSummary.medicineMatchBefore ?? "—"}% → ${regionSummary.medicineMatchAfter}%`
          : "—",
      icon: CheckCircle2,
      iconClass: "text-emerald-400",
    },
  ];

  return (
    <div className="bg-navy-950 text-white rounded-2xl p-5 sm:p-6 shadow-xs border border-navy-800 overflow-hidden">
      <div className="flex flex-col xl:flex-row xl:items-stretch gap-5 min-w-0">
        <div className="min-w-0 xl:max-w-sm xl:shrink-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 bg-emerald-950/80 border border-emerald-700/50 px-2.5 py-0.5 rounded-full">
              <CheckCircle2 size={11} />
              Optimization Scope
            </span>
            <span className="text-[11.5px] text-slate-400">Final Alignment Generated</span>
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <MapPin size={20} className="text-accent-teal shrink-0" />
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2 min-w-0">
              <span className="truncate">{city}</span>
              <span className="text-accent-teal shrink-0">→</span>
              <span className="truncate">{region}</span>
            </h1>
          </div>
          <p className="text-[12px] text-slate-300 mt-1">
            Optimized sales territory structure and representative assignments ready for commercial field deployment.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 min-w-0 w-full xl:flex-1">
          {metrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <div
                key={metric.key}
                className="bg-navy-900 border border-navy-800 rounded-xl px-3.5 py-3 min-w-0 text-left"
              >
                <div className="flex items-center gap-1 text-slate-400 mb-1 min-w-0">
                  <Icon size={12} className={`${metric.iconClass} shrink-0`} />
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider truncate">
                    {metric.label}
                  </span>
                </div>
                <p className="text-lg sm:text-xl font-bold text-white font-mono-num leading-tight break-words">
                  {metric.value}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
