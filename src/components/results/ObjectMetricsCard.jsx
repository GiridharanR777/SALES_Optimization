function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function formatValue(value) {
  if (value == null || value === "") return "—";
  if (typeof value === "number") return value.toLocaleString();
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    if (value.every((item) => !isPlainObject(item))) return value.join(", ");
    return null;
  }
  if (isPlainObject(value)) return null;
  return String(value);
}

const HIDDEN_METRIC_KEYS = new Set([
  "average_speed_kmh",
  "averageSpeedKmh",
  "circuity_factor",
  "circuityFactor",
  "circuity",
  "speed_kmh",
]);

function MetricGrid({ data }) {
  const entries = Object.entries(data || {}).filter(([key]) => !HIDDEN_METRIC_KEYS.has(key));
  if (!entries.length) {
    return <p className="text-[12.5px] text-ink-500">No values returned for this section.</p>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {entries.map(([key, value]) => {
        const display = formatValue(value);
        if (display == null) {
          return (
            <div key={key} className="sm:col-span-2 lg:col-span-3 bg-surface border border-border rounded-xl p-3">
              <p className="text-[11px] font-semibold text-ink-500 uppercase tracking-wider mb-2">
                {key.replace(/_/g, " ")}
              </p>
              {Array.isArray(value) ? (
                <pre className="text-[11px] text-ink-700 overflow-x-auto whitespace-pre-wrap font-mono">
                  {JSON.stringify(value, null, 2)}
                </pre>
              ) : (
                <MetricGrid data={value} />
              )}
            </div>
          );
        }
        return (
          <div key={key} className="bg-surface border border-border rounded-xl p-3">
            <p className="text-[11px] font-semibold text-ink-500 uppercase tracking-wider">
              {key.replace(/_/g, " ")}
            </p>
            <p className="text-[15px] font-bold text-ink-900 font-mono-num mt-1 break-words">{display}</p>
          </div>
        );
      })}
    </div>
  );
}

export default function ObjectMetricsCard({ title, description, data, nested = false }) {
  if (data == null || data === "") {
    const empty = <p className="text-[12.5px] text-ink-500">No values returned for this section.</p>;
    if (nested) return empty;
    return (
      <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
        <h3 className="text-[14.5px] font-bold text-ink-900 mb-3">{title}</h3>
        {empty}
      </div>
    );
  }

  if (typeof data === "string" || typeof data === "number" || typeof data === "boolean") {
    const value = <p className="text-[13.5px] font-medium text-ink-800">{String(data)}</p>;
    if (nested) return value;
    return (
      <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
        <h3 className="text-[14.5px] font-bold text-ink-900 mb-3">{title}</h3>
        {value}
      </div>
    );
  }

  const body = Array.isArray(data) ? { items: data } : data;

  if (nested) {
    return <MetricGrid data={body} />;
  }

  return (
    <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="mb-4">
        <h3 className="text-[14.5px] font-bold text-ink-900 leading-tight">{title}</h3>
        {description && <p className="text-[12px] text-ink-500 mt-0.5">{description}</p>}
      </div>
      <MetricGrid data={body} />
    </div>
  );
}
