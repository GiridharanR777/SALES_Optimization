import { HelpCircle } from "lucide-react";

export default function Tooltip({ text, className = "" }) {
  return (
    <span className={`relative inline-flex group ${className}`}>
      <HelpCircle size={14} className="text-ink-400 hover:text-ink-600 cursor-help" />
      <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 rounded-lg bg-navy-900 text-white text-[11.5px] leading-snug px-3 py-2 opacity-0 group-hover:opacity-100 transition-opacity z-50 shadow-lg">
        {text}
        <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-navy-900" />
      </span>
    </span>
  );
}
