export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 border border-dashed border-border rounded-xl bg-surface/40">
      {Icon && (
        <div className="w-12 h-12 rounded-full bg-surface-alt flex items-center justify-center mb-4">
          <Icon size={22} className="text-ink-400" />
        </div>
      )}
      <h4 className="text-[14px] font-semibold text-ink-900 mb-1">{title}</h4>
      {description && <p className="text-[12.5px] text-ink-500 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
