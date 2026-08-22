import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { WorkflowProvider } from "./context/WorkflowContext";
import Layout from "./components/Layout";

import Dashboard from "./pages/Dashboard";
import NewOptimization from "./pages/NewOptimization";
import OptimizationHistory from "./pages/OptimizationHistory";
import ResultsDashboard from "./pages/ResultsDashboard";
import VisualizationPage from "./pages/VisualizationPage";
import ValidationMetricsPage from "./pages/ValidationMetricsPage";
import Datasets from "./pages/Datasets";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center text-[13px] text-ink-500">
        Loading account...
      </div>
    );
  }
  if (user) return <Navigate to="/" replace />;
  return children;
}

function ProtectedApp() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center text-[13px] text-ink-500">
        Loading account...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <WorkflowProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/new-optimization" element={<NewOptimization />} />
          <Route path="/history" element={<OptimizationHistory />} />
          <Route path="/datasets" element={<Datasets />} />
          <Route path="/results" element={<ResultsDashboard />} />
          <Route path="/visualization" element={<VisualizationPage />} />
          <Route path="/validation-metrics" element={<ValidationMetricsPage />} />
          <Route path="/results/:chartKey" element={<Navigate to="/visualization" replace />} />
          <Route path="/upload" element={<Navigate to="/new-optimization" replace />} />
          <Route path="/preprocessing" element={<Navigate to="/new-optimization" replace />} />
          <Route path="/clustering" element={<Navigate to="/new-optimization" replace />} />
          <Route path="/requirements" element={<Navigate to="/new-optimization" replace />} />
          <Route path="/validation" element={<Navigate to="/validation-metrics" replace />} />
          <Route path="/milp-config" element={<Navigate to="/new-optimization" replace />} />
          <Route path="/optimization" element={<Navigate to="/new-optimization" replace />} />
          <Route path="/territories" element={<Navigate to="/results" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </WorkflowProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
          <Route path="/signup" element={<GuestOnly><Signup /></GuestOnly>} />
          <Route path="/*" element={<ProtectedApp />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
