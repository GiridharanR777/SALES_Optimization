const STYLES = {
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
  danger: "bg-danger-bg text-danger",
  info: "bg-accent-blue/10 text-accent-blue",
  neutral: "bg-surface-alt text-ink-500",
};

export default function StatusBadge({ label, tone = "neutral" }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${STYLES[tone]}`}>
      {label}
    </span>
  );
}
