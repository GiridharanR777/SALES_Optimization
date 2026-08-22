export default function WeightSlider({ label, value, onChange, color = "var(--color-accent-blue)" }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[13px] font-medium text-ink-700">{label}</span>
        <span className="text-[13px] font-semibold font-mono-num text-ink-900">{value}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--color-accent-blue)] h-1.5 cursor-pointer"
        style={{ accentColor: color }}
      />
    </div>
  );
}
