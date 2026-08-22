export default function ChartCard({ title, description, children, actions, className = "" }) {
  return (
    <div className={`bg-card border border-border rounded-xl p-5 sm:p-6 flex flex-col h-full shadow-xs ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-[14.5px] font-bold text-ink-900 leading-tight">{title}</h3>
          {description && <p className="text-[12px] text-ink-500 mt-0.5">{description}</p>}
        </div>
        {actions}
      </div>
      <div className="flex-1 min-h-0 flex flex-col justify-center">{children}</div>
    </div>
  );
}
