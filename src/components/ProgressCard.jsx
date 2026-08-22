import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";

/**
 * Simulates a multi-step process (K-Means / preprocessing / MILP run) purely
 * on the frontend using timers. No real computation happens here.
 */
export default function ProgressCard({ steps, running, onComplete, stepDurationMs = 550 }) {
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    if (!running) {
      setActiveIndex(-1);
      return;
    }
    setActiveIndex(0);
    let i = 0;
    const interval = setInterval(() => {
      i += 1;
      if (i >= steps.length) {
        clearInterval(interval);
        setActiveIndex(steps.length);
        onComplete?.();
      } else {
        setActiveIndex(i);
      }
    }, stepDurationMs);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const percent = running ? Math.min(100, Math.round(((activeIndex + 1) / steps.length) * 100)) : 0;

  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <div className="w-full h-2 bg-surface-alt rounded-full overflow-hidden mb-5">
        <div
          className="h-full bg-gradient-to-r from-accent-blue to-accent-teal rounded-full transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ul className="space-y-2.5">
        {steps.map((step, idx) => {
          const isDone = activeIndex > idx || activeIndex >= steps.length;
          const isActive = activeIndex === idx && idx < steps.length;
          return (
            <li key={step} className="flex items-center gap-2.5 text-[13px]">
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                  isDone ? "bg-accent-teal/15 text-accent-teal-dark" : isActive ? "bg-accent-blue/15 text-accent-blue" : "bg-surface-alt text-ink-400"
                }`}
              >
                {isDone ? <Check size={12} strokeWidth={3} /> : isActive ? <Loader2 size={12} className="animate-spin" /> : <span className="w-1 h-1 rounded-full bg-current" />}
              </span>
              <span className={isDone ? "text-ink-700" : isActive ? "text-ink-900 font-medium" : "text-ink-400"}>
                {step}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
