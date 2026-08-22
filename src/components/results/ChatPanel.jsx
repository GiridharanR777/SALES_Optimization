import { useState } from "react";
import { MessageCircle, Send, Loader2, Bot, User } from "lucide-react";
import EmptyState from "../EmptyState";
import ErrorAlert from "../ErrorAlert";

export default function ChatPanel({ messages = [], loading, error, onSend, disabled }) {
  const [draft, setDraft] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!draft.trim() || loading || disabled) return;
    const value = draft;
    setDraft("");
    try {
      await onSend(value);
    } catch {
      setDraft(value);
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-xs">
      <div className="mb-4">
        <h3 className="text-[14.5px] font-bold text-ink-900 leading-tight">Optimization Chatbot</h3>
        <p className="text-[12px] text-ink-500 mt-0.5">
          Ask questions about the current session, assignments, and optimization outcome
        </p>
      </div>

      <div className="border border-border rounded-xl bg-surface min-h-[220px] max-h-[360px] overflow-y-auto p-3 space-y-2.5 mb-3">
        {messages.length === 0 && !loading ? (
          <EmptyState
            icon={MessageCircle}
            title="No conversation yet"
            description="Ask a question about workload, reassignments, or why a territory changed."
          />
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex items-start gap-2 ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {message.role !== "user" && (
                <span className="w-7 h-7 rounded-lg bg-navy-900 text-white flex items-center justify-center shrink-0">
                  <Bot size={13} />
                </span>
              )}
              <div
                className={`max-w-[80%] rounded-xl px-3 py-2 text-[12.5px] leading-relaxed ${
                  message.role === "user"
                    ? "bg-accent-blue text-white"
                    : "bg-card border border-border text-ink-800"
                }`}
              >
                {message.content}
              </div>
              {message.role === "user" && (
                <span className="w-7 h-7 rounded-lg bg-accent-blue/10 text-accent-blue flex items-center justify-center shrink-0">
                  <User size={13} />
                </span>
              )}
            </div>
          ))
        )}
        {loading && (
          <div className="flex items-center gap-2 text-[12px] text-ink-500">
            <Loader2 size={13} className="animate-spin" />
            Thinking...
          </div>
        )}
      </div>

      {error && <ErrorAlert error={error} className="mb-3" />}

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={disabled || loading}
          placeholder={disabled ? "Run an optimization first" : "Ask a question about this session..."}
          className="flex-1 bg-surface border border-border rounded-lg px-3 py-2.5 text-[13px] focus:outline-none focus:border-accent-blue disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={disabled || loading || !draft.trim()}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-[13px] font-semibold ${
            disabled || loading || !draft.trim()
              ? "bg-surface-alt text-ink-400 border border-border cursor-not-allowed"
              : "bg-accent-blue text-white hover:bg-accent-blue-dark cursor-pointer"
          }`}
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          Send
        </button>
      </form>
    </div>
  );
}
