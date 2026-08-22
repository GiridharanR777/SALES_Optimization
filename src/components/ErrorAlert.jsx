import { AlertCircle } from "lucide-react";

export default function ErrorAlert({ error, title, className = "" }) {
  if (!error && !title) return null;

  const resolvedTitle = title || error?.title || "Request failed";
  const message =
    typeof error === "string"
      ? error
      : error?.message || error?.detail || "An unexpected error occurred.";

  return (
    <div className={`flex items-start gap-2.5 bg-danger-bg text-danger border border-danger/20 rounded-lg p-3 text-[12.5px] ${className}`}>
      <AlertCircle size={16} className="shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <p className="font-semibold">{resolvedTitle}</p>
        <p className="opacity-90 break-words">{message}</p>
      </div>
    </div>
  );
}
