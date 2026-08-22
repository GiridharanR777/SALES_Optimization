export default function KPICard({
  label,
  value,
  unit,
  icon: Icon,
  trend,
  trendLabel,
  accent = "blue",
}) {
  const accentIconMap = {
    blue: "text-accent-blue bg-accent-blue/10",
    teal: "text-accent-teal bg-accent-teal/10",
    warning: "text-warning bg-warning-bg",
    danger: "text-danger bg-danger-bg",
    neutral: "text-ink-600 bg-surface-alt",
  };

  return (
    <div className="bg-card border border-border rounded-xl p-4.5 flex flex-col justify-between h-full shadow-xs hover:border-ink-300 transition-colors">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-[11.5px] font-semibold text-ink-500 uppercase tracking-wider truncate">
          {label}
        </span>
        {Icon && (
          <span
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
              accentIconMap[accent] || accentIconMap.blue
            }`}
          >
            <Icon size={14} strokeWidth={2.2} />
          </span>
        )}
      </div>

      <div>
        <div className="flex items-baseline gap-1">
          <span className="text-[22px] sm:text-2xl font-bold text-ink-900 font-mono-num leading-tight">
            {value}
          </span>
          {unit && (
            <span className="text-[12px] font-medium text-ink-500">{unit}</span>
          )}
        </div>

        {trendLabel && (
          <div className="mt-1.5 flex items-center gap-1">
            <span
              className={`text-[11.5px] font-semibold ${
                trend === "up"
                  ? "text-success"
                  : trend === "down"
                  ? "text-success"
                  : "text-ink-500"
              }`}
            >
              {trendLabel}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
