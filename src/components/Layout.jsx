import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import ErrorAlert from "./ErrorAlert";
import { useWorkflow } from "../context/WorkflowContext";

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { apiHealth } = useWorkflow();

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="md:ml-64 flex flex-col flex-1 min-w-0">
        <Header onToggleMobile={() => setMobileOpen(true)} />
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {apiHealth?.status === "error" && (
            <div className="mb-5">
              <ErrorAlert
                error={apiHealth.error}
                title="Cannot reach FastAPI backend"
              />
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
