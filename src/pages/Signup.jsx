import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Waypoints, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ErrorAlert from "../components/ErrorAlert";

export default function Signup() {
  const navigate = useNavigate();
  const { signup, error } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await signup({ name, email, password });
      navigate("/");
    } catch {
      setSubmitting(false);
      return;
    }
    setSubmitting(false);
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 justify-center mb-6">
          <div className="w-10 h-10 rounded-lg bg-accent-blue flex items-center justify-center shadow-sm shadow-accent-blue/30">
            <Waypoints size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-[18px] font-bold text-ink-900 leading-tight">TerritoryIQ</h1>
            <p className="text-[12px] text-ink-500">Create a commercial operations account</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-[16px] font-bold text-ink-900">Sign up</h2>
            <p className="text-[12.5px] text-ink-500 mt-1">Your uploads and optimization runs will be stored in Neon.</p>
          </div>

          {error && <ErrorAlert error={error} />}

          <label className="block space-y-1.5">
            <span className="text-[12px] font-bold text-ink-700 uppercase tracking-wide">Full name</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-surface border border-border rounded-lg text-[13.5px] focus:outline-none focus:border-accent-blue"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[12px] font-bold text-ink-700 uppercase tracking-wide">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-surface border border-border rounded-lg text-[13.5px] focus:outline-none focus:border-accent-blue"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[12px] font-bold text-ink-700 uppercase tracking-wide">Password</span>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-surface border border-border rounded-lg text-[13.5px] focus:outline-none focus:border-accent-blue"
            />
            <span className="text-[11px] text-ink-400">At least 8 characters.</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 bg-accent-blue hover:bg-accent-blue-dark text-white text-[13.5px] font-semibold py-2.5 rounded-lg disabled:opacity-60"
          >
            <UserPlus size={15} />
            {submitting ? "Creating account..." : "Create account"}
          </button>

          <p className="text-[12.5px] text-ink-500 text-center">
            Already have an account?{" "}
            <Link to="/login" className="text-accent-blue font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
