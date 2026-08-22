import { Menu, ShieldCheck, LogOut } from "lucide-react";
import { useWorkflow } from "../context/WorkflowContext";
import { useAuth } from "../context/AuthContext";

export default function Header({ onToggleMobile, title = "Sales Territory Optimization & Alignment" }) {
  const { apiHealth } = useWorkflow();
  const { user, logout } = useAuth();
  const healthy = apiHealth?.status === "ok" || apiHealth?.data?.database === "ok";
  const checking = apiHealth?.status === "checking";
  const initials = (user?.name || user?.email || "U")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-md border-b border-border flex items-center justify-between px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onToggleMobile}
          className="md:hidden p-2 rounded-lg text-ink-500 hover:bg-surface hover:text-ink-700 transition-colors cursor-pointer"
          aria-label="Open Navigation Menu"
        >
          <Menu size={20} />
        </button>
        <div className="min-w-0">
          <h2 className="text-[14.5px] sm:text-[15.5px] font-bold text-ink-900 truncate tracking-tight">
            {title}
          </h2>
          <p className="text-[11.5px] text-ink-500 hidden sm:block">
            Pharmaceutical &amp; Life Sciences Commercial Operations
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div className="hidden lg:flex items-center gap-1.5 text-[11.5px] font-medium text-ink-600 bg-surface border border-border px-3 py-1.5 rounded-lg">
          <ShieldCheck size={14} className={healthy ? "text-accent-teal" : checking ? "text-ink-400" : "text-danger"} />
          <span>
            {checking ? "Checking API..." : healthy ? "API connected" : "API unreachable"}
          </span>
        </div>

        <div className="flex items-center gap-2.5 pl-2 border-l border-border">
          <div className="w-8 h-8 rounded-full bg-navy-900 text-white text-[12px] font-bold flex items-center justify-center shadow-xs">
            {initials}
          </div>
          <div className="hidden md:block text-left">
            <p className="text-[12px] font-semibold text-ink-900 leading-none">{user?.name || "Signed in"}</p>
            <p className="text-[10.5px] text-ink-400 leading-none mt-1">{user?.email || ""}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="p-2 rounded-lg text-ink-500 hover:bg-surface hover:text-ink-800"
            title="Sign out"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </header>
  );
}
