export default function PageHeader({ title, description, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1 border-b border-border/60 mb-6">
      <div className="min-w-0">
        <h1 className="text-[20px] sm:text-[22px] font-bold text-ink-900 tracking-tight leading-tight">
          {title}
        </h1>
        {description && (
          <p className="text-[13px] text-ink-500 mt-1 max-w-3xl leading-normal">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">{actions}</div>}
    </div>
  );
}
